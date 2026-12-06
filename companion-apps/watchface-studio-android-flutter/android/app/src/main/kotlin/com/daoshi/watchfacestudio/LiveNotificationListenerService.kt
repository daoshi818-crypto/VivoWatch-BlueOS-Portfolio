package com.daoshi.watchfacestudio

import android.app.Notification
import android.os.Bundle
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import org.json.JSONObject

class LiveNotificationListenerService : NotificationListenerService() {
    private val packages = setOf(LiveNotificationContent.MEITUAN, "me.ele", "com.sdu.didi.psnger", "com.didapinche.booking", "com.sf.activity", "com.cainiao.wireless", "com.MobileTicket", "ctrip.android.view")

    override fun onListenerConnected() {
        super.onListenerConnected()
        val activeIsland = runCatching { activeNotifications.orEmpty() }.getOrElse { return }
            .asSequence().filter {
                it.packageName == LiveNotificationContent.MEITUAN && it.tag == LiveNotificationContent.ISLAND_TAG
            }.sortedByDescending { it.postTime }
            .mapNotNull { activity(it) }.firstOrNull()
        if (activeIsland != null) forward(activeIsland, "catch-up")
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        activity(sbn)?.let { forward(it, "posted") }
    }

    private fun activity(sbn: StatusBarNotification): JSONObject? {
        if (sbn.packageName !in packages) return null
        val extras = sbn.notification.extras ?: return null
        val title = extras.readText(Notification.EXTRA_TITLE)
        val text = extras.readText(Notification.EXTRA_BIG_TEXT).ifBlank { extras.readText(Notification.EXTRA_TEXT) }
        val content = LiveNotificationContent.parse(sbn.packageName, sbn.tag, title, text) { section, field ->
            val prefix = "notification.superx.$section"
            val fullKey = "$prefix.$field"
            val bundle = runCatching { extras.getBundle(prefix) }.getOrNull()
            bundle?.readText(fullKey).orEmpty().ifBlank { bundle?.readText(field).orEmpty() }
                .ifBlank { extras.readText(fullKey) }
        } ?: return null
        return JSONObject().put("active", true).put("id", sbn.key).put("badge", content.badge).put("tag", "即时活动")
            .put("title", content.title.take(48)).put("subtitle", content.subtitle.take(96))
            .put("accent", "#FF9F0A").put("expiresAt", System.currentTimeMillis() + 25 * 60000)
            .put("source", if (content.meituanIsland) "meituan-island" else "android-notification")
    }

    private fun Bundle.readText(key: String): String = runCatching {
        getCharSequence(key)?.toString()?.trim().orEmpty()
    }.getOrDefault("")

    private fun forward(activity: JSONObject, reason: String) {
        Log.i(WatchRpcManager.TAG, "Notification $reason source=${activity.optString("source")}")
        WatchRpcManager.work { WatchRpcManager.live(activity) }
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification) {
        if (sbn.packageName in packages) WatchRpcManager.work { WatchRpcManager.removeNotification(sbn.key) }
    }
}
