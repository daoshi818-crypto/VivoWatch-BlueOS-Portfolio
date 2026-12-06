package com.daoshi.watchfacestudio

import android.Manifest
import android.content.Intent
import android.os.Build
import android.provider.Settings
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import org.json.JSONObject

class MainActivity : FlutterActivity() {
    private lateinit var channel: MethodChannel
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        channel = MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "com.daoshi.watchfacestudio/rpc")
        WatchRpcManager.events = { method, args -> channel.invokeMethod(method, args) }
        channel.setMethodCallHandler { call, result ->
            when (call.method) {
                "openNotificationListenerSettings" -> {
                    startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)); result.success(null)
                }
                "requestRuntimePermissions" -> {
                    val permissions = mutableListOf(Manifest.permission.READ_CALENDAR)
                    if (Build.VERSION.SDK_INT >= 33) permissions += Manifest.permission.POST_NOTIFICATIONS
                    requestPermissions(permissions.toTypedArray(), 200); result.success(null)
                }
                "getStatus", "pushWatchfaceConfig", "pushCardData", "pushLiveActivity", "clearLiveActivity", "triggerDietCrossAppSync" -> WatchRpcManager.work {
                    try {
                        fun data() = JSONObject(call.arguments as Map<*, *>)
                        val value: Any? = when (call.method) {
                            "getStatus" -> WatchRpcManager.status()
                            "pushWatchfaceConfig" -> WatchRpcManager.config(data())
                            "pushCardData" -> WatchRpcManager.cards(data())
                            "pushLiveActivity" -> WatchRpcManager.live(data())
                            "clearLiveActivity" -> WatchRpcManager.live(null)
                            else -> { WatchRpcManager.diet(); null }
                        }
                        runOnUiThread { result.success(value) }
                    } catch (e: Exception) { runOnUiThread { result.error("STUDIO_RPC", e.javaClass.simpleName, null) } }
                }
                else -> result.notImplemented()
            }
        }
    }
    override fun onResume() {
        super.onResume()
        CalendarSyncHelper.observe(this)
        WatchRpcManager.refreshCalendar()
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == 200) {
            CalendarSyncHelper.observe(this)
            WatchRpcManager.refreshCalendar()
        }
    }

    override fun cleanUpFlutterEngine(flutterEngine: FlutterEngine) {
        channel.setMethodCallHandler(null)
        WatchRpcManager.events = null
        super.cleanUpFlutterEngine(flutterEngine)
    }
}
