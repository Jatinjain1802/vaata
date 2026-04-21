package com.Vaata

import android.content.Intent
import android.os.Build
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule

class LocationServiceModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    
    override fun getName(): String {
        return "LocationServiceModule"
    }

    @ReactMethod
    fun startForegroundService() {
        val intent = Intent(reactApplicationContext, LocationForegroundService::class.java).apply {
            action = LocationForegroundService.ACTION_START_TRACKING
        }
        
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            reactApplicationContext.startForegroundService(intent)
        } else {
            reactApplicationContext.startService(intent)
        }
    }

    @ReactMethod
    fun stopForegroundService() {
        val intent = Intent(reactApplicationContext, LocationForegroundService::class.java).apply {
            action = LocationForegroundService.ACTION_STOP_TRACKING
        }
        reactApplicationContext.stopService(intent)
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // Keep: Required for RN built-in Event Emitter
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Keep: Required for RN built-in Event Emitter
    }
}

