package com.daoshi.watchfacestudio

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.database.ContentObserver
import org.json.JSONObject

object DietBridgeClient {
    private const val providerPackage = "com.opennutritracker.ont.opennutritracker"
    private const val authority = "$providerPackage.dietprovider"
    private val uri = Uri.parse("content://$authority/today")

    sealed interface Snapshot {
        data class Data(val value: JSONObject) : Snapshot
        data object Empty : Snapshot
        data object Unavailable : Snapshot
    }

    fun available(ctx: Context) = ctx.packageManager.resolveContentProvider(authority, 0)?.packageName == providerPackage

    fun observe(ctx: Context, handler: Handler) {
        // Separately signed providers can signal changes with notifyChange(todayUri).
        runCatching {
            ctx.contentResolver.registerContentObserver(uri, false, object : ContentObserver(handler) {
                override fun onChange(selfChange: Boolean) { WatchRpcManager.requestDietRefresh() }
            })
        }
    }

    fun today(ctx: Context): Snapshot {
        if (!available(ctx)) return Snapshot.Unavailable
        return try {
            ctx.contentResolver.query(uri, null, null, null, null)?.use { c ->
                if (!c.moveToFirst()) return@use Snapshot.Empty
                fun column(name: String) = c.getColumnIndex(name).takeIf { it >= 0 && !c.isNull(it) }?.let(c::getString)
                fun number(name: String) = column(name)?.toDoubleOrNull() ?: 0.0
                val day = column("dayId") ?: return@use Snapshot.Unavailable
                val macros = JSONObject()
                for (name in listOf("carbs", "protein", "fat")) macros.put(name, JSONObject().put("g", number("${name}G")).put("goalG", number("${name}GoalG")))
                Snapshot.Data(JSONObject().put("hasData", true).put("day", day).put("offsetMinutes", number("dayOffsetMinutes"))
                    .put("consumed", number("consumed")).put("goal", number("goal")).put("macros", macros)
                    .put("updatedAt", column("updatedAt")?.toLongOrNull() ?: System.currentTimeMillis()))
            } ?: Snapshot.Unavailable
        } catch (_: RuntimeException) { Snapshot.Unavailable }
    }
}

class DietUpdateReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != "com.opennutritracker.action.DIET_UPDATED") return
        val pending = goAsync()
        if (!WatchRpcManager.requestDietRefresh { pending.finish() }) pending.finish()
    }
}
