package com.daoshi.watchfacestudio

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import androidx.core.app.NotificationManagerCompat
import com.vivo.health.deviceRpcSdk.Constant
import com.vivo.health.deviceRpcSdk.DeviceRpcManager
import com.vivo.health.deviceRpcSdk.client.RpcClient
import com.vivo.health.deviceRpcSdk.data.Notification
import com.vivo.health.deviceRpcSdk.data.Request
import com.vivo.health.deviceRpcSdk.data.Response
import com.vivo.health.deviceRpcSdk.service.IDataReceiver
import com.vivo.health.deviceRpcSdk.util.Util
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject
import java.util.UUID
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.coroutines.resume

object WatchRpcManager {
    const val TAG = "StudioRPC"
    private const val HEALTH = "com.vivo.health"
    private lateinit var app: Context
    private val prefs by lazy { app.getSharedPreferences("studio_rpc", Context.MODE_PRIVATE) }
    private val sdk get() = DeviceRpcManager.getInstance()
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val mutex = Mutex()
    private val dietRefreshPending = AtomicBoolean()
    private val main = Handler(Looper.getMainLooper())
    @Volatile private var ready = false
    private var initializing = false
    private var lastAttempt = 0L
    @Volatile private var connected = false
    private val configDelivery = WatchConfigDelivery()
    private const val FACE_ACTIVITY_MS = 60_000L
    @Volatile private var lastFaceMessage: Long? = null
    @Volatile private var initStatus = "正在连接 vivo 健康"
    var events: ((String, Map<String, Any>) -> Unit)? = null // main thread only

    fun start(context: Context) {
        app = context.applicationContext
        initialize()
    }

    private fun initialize() {
        val now = SystemClock.elapsedRealtime()
        if (ready || initializing || (lastAttempt != 0L && now - lastAttempt < 10000)) return
        lastAttempt = now
        if (BuildConfig.VIVO_RPC_ENCRY_STR.isBlank()) { initStatus = "缺少 RPC SDK 配置"; return }
        initializing = true
        try {
            sdk.init(app, HEALTH, BuildConfig.VIVO_RPC_ENCRY_STR) { success, _ ->
                main.post {
                    initializing = false
                    if (success) {
                        try {
                            // The SDK needs the Context set by init before registering broadcasts.
                            sdk.registerDataReceiver(receiver)
                            ready = true
                            initStatus = "vivo 健康已就绪"
                            CalendarSyncHelper.observe(app)
                            work {
                                val activity = cached("live")
                                if (activity?.optString("source") == "meituan-island" &&
                                    activity.optLong("expiresAt") > System.currentTimeMillis()) {
                                    send("liveActivity", activity)
                                }
                                syncCalendar(replayLive = false)
                            }
                        } catch (e: Exception) {
                            initStatus = "vivo 健康接收器注册失败"
                            Log.w(TAG, "register receiver: ${e.javaClass.simpleName}")
                        }
                    } else {
                        initStatus = "vivo 健康鉴权失败"
                    }
                    Log.i(TAG, "SDK init=$success receiverReady=$ready")
                    notifyStatus(initStatus)
                }
            }
        } catch (e: Exception) {
            initializing = false
            initStatus = "vivo 健康初始化失败"
            Log.w(TAG, "init: ${e.javaClass.simpleName}")
        }
    }

    private fun event(name: String, args: Map<String, Any>) { main.post { events?.invoke(name, args) } }
    private fun notifyStatus(text: String) = event("onWatchSyncStatus", mapOf("status" to text))
    fun work(block: suspend () -> Unit) = scope.launch {
        try { mutex.withLock { block() } } catch (e: Exception) { Log.w(TAG, "background: ${e.javaClass.simpleName}") }
    }

    private suspend fun call(action: String, data: JSONObject): Response? {
        if (!ready) { main.post { initialize() }; return null }
        val request = Request.Builder().action(action).pkgName(HEALTH).data(data.toString())
            .timeout(Constant.DEFAULT_TIMEOUT).build()
        return withTimeoutOrNull(6500) {
            suspendCancellableCoroutine { continuation ->
                RpcClient.getInstance().callAsync(request) { response -> if (continuation.isActive) continuation.resume(response) }
            }
        }
    }

    private fun cached(key: String): JSONObject? = prefs.getString(key, null)?.let { JSONObject(it) }
    private fun save(key: String, value: JSONObject?) { prefs.edit().putString(key, value?.toString()).apply() }
    private suspend fun send(type: String, data: JSONObject? = null, requestId: String? = null): Boolean {
        val packet = JSONObject().put("type", type).put("data", data)
        if (requestId != null) packet.put("requestId", requestId)
        val response = call(Constant.Action.ACTION_DEVICE_BUSINESS_DATA, packet)
        val source = if (type == "liveActivity") " source=${liveSource(data)}" else ""
        Log.i(TAG, "TX $type code=${response?.code}$source")
        return response?.code == 0
    }
    private fun scheduleStatusRefresh(delay: Long) {
        main.postDelayed({ notifyStatus(syncStatusText()) }, delay)
    }

    private fun faceRespondedRecently(now: Long): Boolean = lastFaceMessage?.let { now - it < FACE_ACTIVITY_MS } ?: false

    private fun syncStatusText(): String {
        val now = SystemClock.elapsedRealtime()
        if (!ready) return initStatus
        return configDelivery.snapshot(now).message ?: when {
            faceRespondedRecently(now) -> "表盘近期已响应"
            connected -> "等待表盘响应"
            else -> "等待设备连接"
        }
    }

    suspend fun config(data: JSONObject): Boolean {
        save("config", data)
        val id = UUID.randomUUID().toString()
        configDelivery.begin(id, SystemClock.elapsedRealtime())
        scheduleStatusRefresh(WatchConfigDelivery.ACK_TIMEOUT_MS)
        scheduleStatusRefresh(WatchConfigDelivery.ACK_TIMEOUT_MS + WatchConfigDelivery.RESULT_VISIBLE_MS)
        var accepted = false
        try {
            accepted = send("watchfaceConfig", data, id)
            return accepted
        } finally {
            configDelivery.transportResult(id, accepted, SystemClock.elapsedRealtime())
            notifyStatus(syncStatusText())
            if (!accepted) scheduleStatusRefresh(WatchConfigDelivery.RESULT_VISIBLE_MS)
        }
    }
    suspend fun cards(data: JSONObject): Boolean { save("cards", data); return sendCardData(data) }
    private suspend fun sendCardData(data: JSONObject) = send("cardData", data.put("waterDeltaAck", true))
    suspend fun live(data: JSONObject?): Boolean {
        save("live", data)
        return if (data == null) send("clearLiveActivity") else send("liveActivity", data)
    }
    private fun liveSource(data: JSONObject?): String = when (data?.optString("source")) {
        "meituan-island" -> "meituan-island"
        "android-notification" -> "android-notification"
        else -> "other"
    }

    suspend fun removeNotification(key: String) { if (cached("live")?.optString("id") == key) live(null) }
    fun requestDietRefresh(onDone: () -> Unit = {}): Boolean {
        if (!dietRefreshPending.compareAndSet(false, true)) return false
        work {
            // Combine notifications queued while the worker was busy. A later change can queue again.
            dietRefreshPending.set(false)
            diet()
        }.invokeOnCompletion { onDone() }
        return true
    }

    suspend fun diet() {
        when (val result = DietBridgeClient.today(app)) {
            is DietBridgeClient.Snapshot.Data -> send("dietSnapshot", result.value)
            DietBridgeClient.Snapshot.Empty -> send("clearDietSnapshot")
            DietBridgeClient.Snapshot.Unavailable -> Log.w(TAG, "Diet lookup unavailable; snapshot retained")
        }
    }

    fun refreshCalendar() = work { syncCalendar(replayLive = false) }

    private suspend fun syncCalendar(replayLive: Boolean) {
        val now = System.currentTimeMillis()
        val meeting = CalendarSyncHelper.next(app)
        val alreadyReminded = meeting != null && prefs.getLong("meeting", -1) == meeting.start
        CalendarReminder.schedule(app, meeting, alreadyReminded, now)

        val cachedLive = cached("live")
        val oldMeeting = cachedLive?.optString("id")?.startsWith("meeting_") == true &&
            (cachedLive.optString("id") != meeting?.activityId || cachedLive.optLong("expiresAt") <= now)
        if (oldMeeting) save("live", null)
        if (meeting != null && !alreadyReminded && meeting.imminent(System.currentTimeMillis())) {
            if (live(meeting.activity())) {
                prefs.edit().putLong("meeting", meeting.start).apply()
                CalendarReminder.schedule(app, meeting, true, System.currentTimeMillis())
            }
        } else if (replayLive) {
            val activity = cachedLive?.takeIf { !oldMeeting && it.optLong("expiresAt") > now }
            if (activity != null) send("liveActivity", activity) else send("clearLiveActivity")
        } else if (oldMeeting) {
            send("clearLiveActivity")
        }
        val data = cardState()
            .put("calendarTitle", meeting?.title ?: "暂无日程")
            .put("calendarTime", meeting?.time ?: "—")
        sendCardData(data)
    }
    private suspend fun sync() {
        cached("config")?.let { send("watchfaceConfig", it, configDelivery.pendingId(SystemClock.elapsedRealtime())) }
        diet()
        syncCalendar(replayLive = true)
    }
    private fun cardState() = cached("cards") ?: JSONObject().put("waterMl", 1250)

    private fun inbound(raw: String?, request: Request?) {
        // Acknowledgments must be evaluated when received, independent of outbound I/O.
        val now = SystemClock.elapsedRealtime()
        val message = runCatching { JSONObject(raw ?: "") }.getOrNull()
        val type = message?.optString("type").orEmpty()
        val body = message?.optJSONObject("data") ?: message ?: JSONObject()
        val known = type in setOf("ping", "getAllSync", "waterDelta", "watchfaceConfigAck", "liveActivityAck")
        if (type == "watchfaceConfigAck") {
            val matched = body.opt("ok") is Boolean &&
                configDelivery.acknowledge(body.optString("requestId"), body.optBoolean("ok"), now)
            Log.i(TAG, "Config ACK matched=$matched")
            if (matched) {
                notifyStatus(syncStatusText())
                scheduleStatusRefresh(WatchConfigDelivery.RESULT_VISIBLE_MS)
            }
        }
        if (known) {
            val wasRecent = faceRespondedRecently(now)
            lastFaceMessage = now
            if (!wasRecent) notifyStatus(syncStatusText())
            scheduleStatusRefresh(FACE_ACTIVITY_MS)
        }
        if (type == "liveActivityAck" && body.opt("id") is String && body.opt("displayed") is Boolean) {
            val id = body.getString("id")
            val displayed = body.getBoolean("displayed")
            val current = cached("live")?.takeIf { it.optString("id") == id }
            Log.i(TAG, "Live ACK displayed=$displayed source=${if (current == null) "unmatched" else liveSource(current)}")
            event("onLiveActivityAck", mapOf("id" to id, "displayed" to displayed))
        }
        fun reply(ok: Boolean = known) {
            if (request == null) return
            try {
                val response = JSONObject().put("ok", ok).put("code", if (ok) 0 else 1)
                sdk.onResponse(Util.responseData(request, response.toString()))
            } catch (e: Exception) {
                Log.w(TAG, "reply: ${e.javaClass.simpleName}")
            }
        }
        if (type == "waterDelta") {
            work {
                val card = cardState()
                val clientId = body.optString("clientId")
                if (body.has("clientId") || body.has("seq")) {
                    val seq = body.optLong("seq", -1)
                    val delta = body.optInt("deltaMl")
                    if (!clientId.matches(Regex("[a-z0-9-]{1,64}")) || seq !in 1L..9_007_199_254_740_991L || (delta != -250 && delta != 250)) {
                        reply(false)
                        return@work
                    }
                    val key = "waterSeq:$clientId"
                    val lastSeq = prefs.getLong(key, 0)
                    if (seq > lastSeq) {
                        val total = (card.optInt("waterMl").toLong() + delta).coerceIn(0, Int.MAX_VALUE.toLong()).toInt()
                        val saved = prefs.edit().putString("cards", card.put("waterMl", total).toString()).putLong(key, seq).commit()
                        if (!saved) { reply(false); return@work }
                        event("onWaterUpdated", mapOf("waterMl" to total))
                    }
                    reply()
                    send("waterDeltaAck", JSONObject().put("clientId", clientId).put("seq", seq).put("waterMl", card.optInt("waterMl")))
                } else {
                    val total = body.optInt("totalMl", body.optInt("newTotalMl", card.optInt("waterMl") + body.optInt("deltaMl"))).coerceAtLeast(0)
                    save("cards", card.put("waterMl", total))
                    event("onWaterUpdated", mapOf("waterMl" to total))
                    reply()
                }
            }
        } else {
            reply()
            if (type == "getAllSync") work { sync() }
        }
        if (known) Log.i(TAG, "RX $type")
    }
    private fun deviceState(raw: String?) {
        val device = runCatching { JSONObject(raw.orEmpty()).optJSONObject("device") }.getOrNull() ?: return
        if (device.has("connected")) {
            val current = device.optBoolean("connected")
            if (connected != current) {
                connected = current
                if (!current) {
                    lastFaceMessage = null
                    configDelivery.reset()
                }
                notifyStatus(syncStatusText())
            }
        }
    }
    private val receiver = object : IDataReceiver {
        override fun onReceiveRequest(request: Request?) {
            if (request?.action == Constant.Action.ACTION_DEVICE_BUSINESS_DATA) inbound(request.data, request)
            else if (request?.action == Constant.Action.ACTION_DEVICE_DYNAMIC) {
                deviceState(request.data); sdk.onResponse(Util.responseData(request, "{\"code\":0}"))
            }
        }
        override fun onReceiveNotification(notification: Notification?) {
            when (notification?.action) {
                Constant.Action.ACTION_DEVICE_BUSINESS_DATA -> inbound(notification.data, null)
                Constant.Action.ACTION_DEVICE_DYNAMIC -> deviceState(notification.data)
            }
        }
    }
    suspend fun status(): Map<String, Any?> {
        val result = call(Constant.Action.ACTION_DEVICE_INFO, JSONObject())
        if (result?.code == 0) deviceState(result.data)
        val faceRecent = faceRespondedRecently(SystemClock.elapsedRealtime())
        return mapOf("watchConnected" to (if (result?.code == 0) connected else null), "watchAppInstalled" to faceRecent, "watchFaceRecentlyResponded" to faceRecent,
            "notificationPermission" to NotificationManagerCompat.getEnabledListenerPackages(app).contains(app.packageName),
            "calendarPermission" to (app.checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED),
            "dietBridgeConnected" to DietBridgeClient.available(app), "waterMl" to cardState().optInt("waterMl"),
            "lastSyncText" to syncStatusText())
    }
}
