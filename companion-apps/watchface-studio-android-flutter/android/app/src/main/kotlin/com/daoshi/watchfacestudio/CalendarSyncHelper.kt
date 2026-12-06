package com.daoshi.watchfacestudio

import android.Manifest
import android.content.ContentUris
import android.content.Context
import android.content.pm.PackageManager
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.CalendarContract
import android.provider.CalendarContract.Instances
import org.json.JSONObject
import java.time.*
import java.time.format.DateTimeFormatter

object CalendarSyncHelper {
    private val handler = Handler(Looper.getMainLooper())
    private var observing = false
    private val refresh = Runnable { WatchRpcManager.refreshCalendar() }

    fun observe(context: Context) {
        if (observing || context.checkSelfPermission(Manifest.permission.READ_CALENDAR) != PackageManager.PERMISSION_GRANTED) return
        try {
            context.applicationContext.contentResolver.registerContentObserver(
                CalendarContract.CONTENT_URI, true, object : ContentObserver(handler) {
                    override fun onChange(selfChange: Boolean) {
                        handler.removeCallbacks(refresh)
                        handler.postDelayed(refresh, 500L)
                    }
                }
            )
            observing = true
        } catch (_: SecurityException) { /* permission changed during registration */ }
    }

    data class Meeting(val title: String, val start: Long, val time: String) {
        val activityId get() = "meeting_$start"
        val remindAt get() = start - 15 * 60_000L
        fun imminent(now: Long) = now in remindAt until start

        fun activity(now: Long = System.currentTimeMillis()): JSONObject {
            val minutes = ((start - now + 59_999L) / 60_000L).coerceAtLeast(0)
            return JSONObject().put("id", activityId).put("active", true).put("tag", "日程即将开始")
                .put("title", title).put("subtitle", time).put("badge", "${minutes}m")
                .put("accent", "#FF3B30").put("expiresAt", start + 60_000L)
        }
    }
    fun next(ctx: Context): Meeting? {
        if (ctx.checkSelfPermission(Manifest.permission.READ_CALENDAR) != PackageManager.PERMISSION_GRANTED) return null
        val now = System.currentTimeMillis()
        val zone = ZoneId.systemDefault()
        val end = LocalDate.now(zone).plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli()
        val uri = Instances.CONTENT_URI.buildUpon().apply { ContentUris.appendId(this, now); ContentUris.appendId(this, end) }.build()
        return try {
            ctx.contentResolver.query(uri, arrayOf(Instances.TITLE, Instances.BEGIN), "${Instances.BEGIN} >= ? AND ${Instances.ALL_DAY}=0 AND ${Instances.VISIBLE}=1", arrayOf(now.toString()), "${Instances.BEGIN} ASC")?.use { c ->
                if (!c.moveToFirst()) return@use null
                val start = c.getLong(1)
                Meeting(c.getString(0) ?: "日程", start, Instant.ofEpochMilli(start).atZone(zone).format(DateTimeFormatter.ofPattern("HH:mm")))
            }
        } catch (_: RuntimeException) { null }
    }
}
