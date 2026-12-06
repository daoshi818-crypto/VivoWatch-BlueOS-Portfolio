package com.daoshi.watchfacestudio

import android.Manifest
import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import java.time.Instant
import java.time.ZoneId

internal object CalendarReminder {
    fun schedule(context: Context, meeting: CalendarSyncHelper.Meeting?, reminded: Boolean, now: Long) {
        val alarms = context.getSystemService(AlarmManager::class.java)
        val intent = Intent(context, CalendarRefreshReceiver::class.java)
        val alarm = PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE)
        if (context.checkSelfPermission(Manifest.permission.READ_CALENDAR) != PackageManager.PERMISSION_GRANTED) {
            alarms.cancel(alarm)
            return
        }
        val next = when {
            meeting == null -> {
                val zone = ZoneId.systemDefault()
                Instant.ofEpochMilli(now).atZone(zone).toLocalDate().plusDays(1)
                    .atStartOfDay(zone).toInstant().toEpochMilli()
            }
            now < meeting.remindAt && !reminded -> meeting.remindAt
            now < meeting.start && !reminded -> minOf(now + 60_000L, meeting.start + 1_000L)
            else -> meeting.start + 1_000L
        }
        if (next > now) alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, alarm)
    }
}

class CalendarRefreshReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        // Keep the alarm callback short. The worker bounds its network calls separately.
        val pending = goAsync()
        WatchRpcManager.refreshCalendar().invokeOnCompletion { pending.finish() }
    }
}
