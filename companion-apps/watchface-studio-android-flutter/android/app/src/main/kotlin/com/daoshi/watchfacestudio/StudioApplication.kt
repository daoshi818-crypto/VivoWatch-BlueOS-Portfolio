package com.daoshi.watchfacestudio

import android.app.Application
import android.os.Handler
import android.os.Looper

class StudioApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        WatchRpcManager.start(this)
        DietBridgeClient.observe(this, Handler(Looper.getMainLooper()))
    }
}
