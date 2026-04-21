package com.Vaata

import android.app.*
import android.content.Context
import android.content.Intent
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Binder
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.ReactApplication
import android.util.Log

import android.os.PowerManager

class LocationForegroundService : Service(), LocationListener {
    private val binder = LocalBinder()
    private var locationManager: LocationManager? = null
    private var isTracking = false
    private var notificationManager: NotificationManager? = null
    private val CHANNEL_ID = "location_tracking_channel"
    private val NOTIFICATION_ID = 1001
    private var wakeLock: PowerManager.WakeLock? = null

    inner class LocalBinder : Binder() {
        fun getService(): LocationForegroundService = this@LocationForegroundService
    }

    override fun onBind(intent: Intent?): IBinder {
        return binder
    }

    override fun onCreate() {
        super.onCreate()
        
        // Acquire WakeLock
        val powerManager = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = powerManager.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Vaata::LocationTrackingWakeLock")
        wakeLock?.acquire()
        Log.d("LocationService", "⚡ WakeLock acquired")

        notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        createNotificationChannel()
        startForeground(NOTIFICATION_ID, createNotification("Location tracking active"))
        locationManager = getSystemService(Context.LOCATION_SERVICE) as LocationManager
        Log.d("LocationService", "✅ Foreground service created")
        
        // Start location tracking automatically when service is created
        // This ensures tracking starts even if intent action is null
        startLocationTracking()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START_TRACKING -> {
                Log.d("LocationService", "🚀 Starting location tracking from intent")
                startLocationTracking()
            }
            ACTION_STOP_TRACKING -> {
                Log.d("LocationService", "🛑 Stopping location tracking")
                stopLocationTracking()
                stopForeground(true)
                stopSelf()
            }
            null -> {
                // Service started without explicit action - start tracking automatically
                Log.d("LocationService", "🚀 Service started without action - starting tracking automatically")
                startLocationTracking()
            }
        }
        return START_STICKY // Restart if killed by system
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Location Tracking",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Tracks your location in the background"
                setShowBadge(false)
            }
            notificationManager?.createNotificationChannel(channel)
        }
    }

    private fun createNotification(text: String): Notification {
        val intent = Intent(this, MainActivity::class.java)
        val pendingIntent = PendingIntent.getActivity(
            this,
            0,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Vaata Location Tracking")
            .setContentText(text)
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .build()
    }

    private fun startLocationTracking() {
        if (isTracking) {
            Log.d("LocationService", "Already tracking")
            return
        }

        val locationManager = this.locationManager ?: return

        try {
            // Check permissions
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                if (checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) != 
                    android.content.pm.PackageManager.PERMISSION_GRANTED &&
                    checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION) != 
                    android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    Log.e("LocationService", "Location permission not granted")
                    return
                }
            }

            // Request location updates with more frequent updates
            val hasFineLocation = locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)
            val hasCoarseLocation = locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)

            Log.d("LocationService", "GPS Provider enabled: $hasFineLocation, Network Provider enabled: $hasCoarseLocation")

            if (hasFineLocation) {
                locationManager.requestLocationUpdates(
                    LocationManager.GPS_PROVIDER,
                    3000L, // 3 seconds (more frequent)
                    3f, // 3 meters (more sensitive)
                    this,
                    Looper.getMainLooper()
                )
                Log.d("LocationService", "GPS location updates requested")
            }

            if (hasCoarseLocation) {
                locationManager.requestLocationUpdates(
                    LocationManager.NETWORK_PROVIDER,
                    5000L, // 5 seconds
                    5f, // 5 meters
                    this,
                    Looper.getMainLooper()
                )
                Log.d("LocationService", "Network location updates requested")
            }

            isTracking = true
            updateNotification("Tracking location...")
            Log.d("LocationService", "✅ Location tracking started successfully")
        } catch (e: SecurityException) {
            Log.e("LocationService", "Security exception: ${e.message}")
        } catch (e: Exception) {
            Log.e("LocationService", "Error starting location tracking: ${e.message}")
        }
    }

    private fun stopLocationTracking() {
        if (!isTracking) return

        locationManager?.removeUpdates(this)
        isTracking = false
        Log.d("LocationService", "Location tracking stopped")
    }

    private fun updateNotification(text: String) {
        val notification = createNotification(text)
        notificationManager?.notify(NOTIFICATION_ID, notification)
    }

    override fun onLocationChanged(location: Location) {
        Log.d("LocationService", "📍 Location updated: ${location.latitude}, ${location.longitude}, Accuracy: ${location.accuracy}m")
        
        // Update notification with latest location
        updateNotification("Tracking: ${String.format("%.6f", location.latitude)}, ${String.format("%.6f", location.longitude)}")
        
        // Send location to React Native
        sendLocationToReactNative(location)
    }

    override fun onLocationChanged(locations: MutableList<Location>) {
        for (location in locations) {
            onLocationChanged(location)
        }
    }

    override fun onProviderEnabled(provider: String) {
        Log.d("LocationService", "Provider enabled: $provider")
    }

    override fun onProviderDisabled(provider: String) {
        Log.d("LocationService", "Provider disabled: $provider")
    }

    override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {
        Log.d("LocationService", "Status changed: $provider, status: $status")
    }

    private fun sendLocationToReactNative(location: Location) {
        try {
            val app = applicationContext as? ReactApplication
            val reactInstanceManager = app?.reactNativeHost?.reactInstanceManager
            val reactContext = reactInstanceManager?.currentReactContext
            
            if (reactContext == null) {
                Log.w("LocationService", "⚠️ React context not available - will retry on next update")
                return
            }
            
            val params = Arguments.createMap().apply {
                putDouble("latitude", location.latitude)
                putDouble("longitude", location.longitude)
                putDouble("accuracy", location.accuracy.toDouble())
                putDouble("altitude", location.altitude)
                putDouble("heading", location.bearing.toDouble())
                putDouble("speed", location.speed.toDouble())
                putDouble("timestamp", location.time.toDouble())
            }
            
            val eventEmitter = reactContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            eventEmitter.emit("backgroundLocationUpdate", params)
            
            Log.d("LocationService", "✅ Location sent to React Native: ${location.latitude}, ${location.longitude}")
        } catch (e: Exception) {
            Log.e("LocationService", "Error sending location to React Native: ${e.message}")
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        stopLocationTracking()
        
        // Release WakeLock
        if (wakeLock?.isHeld == true) {
            wakeLock?.release()
            Log.d("LocationService", "⚡ WakeLock released")
        }
        
        Log.d("LocationService", "Foreground service destroyed")
    }

    companion object {
        const val ACTION_START_TRACKING = "com.Vaata.START_TRACKING"
        const val ACTION_STOP_TRACKING = "com.Vaata.STOP_TRACKING"
    }
}

