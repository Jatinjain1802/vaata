import { Platform, AppState } from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import { isLocationPermissionGranted } from '../utils/locationPermission';
import locationServiceBridge from './locationServiceBridge';

/**
 * Location Service
 * 
 * This service handles continuous location tracking both in foreground and background.
 * It uses foreground service on Android for background tracking.
 * It ensures location permission is granted before attempting to track.
 */
class LocationService {
  constructor() {
    this.watchId = null;
    this.isTracking = false;
    this.currentLocation = null;
    this.listeners = new Set();
    this.updateInterval = 5000; // Update every 5 seconds
    this.backgroundListenerRef = null;
    this.appStateSubscription = null;
    this.isInBackground = false;
  }

  /**
   * Add a listener for location updates
   * @param {Function} callback - Function to call with location updates
   * @returns {Function} Unsubscribe function
   */
  addListener(callback) {
    this.listeners.add(callback);

    // If we have a current location, immediately notify the new listener
    if (this.currentLocation) {
      callback(this.currentLocation);
    }

    // Return unsubscribe function
    return () => {
      this.listeners.delete(callback);
    };
  }

  /**
   * Notify all listeners of location update
   * @param {Object} location - Location data
   */
  notifyListeners(location) {
    this.currentLocation = location;
    this.listeners.forEach(callback => {
      try {
        callback(location);
      } catch (error) {
        console.error('Error in location listener:', error);
      }
    });
  }

  /**
   * Start location tracking with industry-level optimizations
   * Supports both foreground and background tracking
   * @param {Object} options - Tracking options
   * @returns {Promise<boolean>} True if tracking started successfully
   */
  async startTracking(options = {}) {
    if (this.isTracking) {
      console.log('Location tracking already started');
      return true;
    }

    // Check permission first
    const hasPermission = await isLocationPermissionGranted();
    if (!hasPermission) {
      console.warn('Location permission not granted. Cannot start tracking.');
      return false;
    }

    // Start foreground service for background tracking (Android only)
    if (Platform.OS === 'android' && locationServiceBridge.isAvailable()) {
      try {
        console.log('🚀 [TRACKING] Starting foreground service for background tracking...');
        locationServiceBridge.startForegroundService();
        console.log('✅ [TRACKING] Foreground service started');
        
        // Listen for background location updates
        this.backgroundListenerRef = locationServiceBridge.addListener((location) => {
          console.log('📍 [SERVICE] Background location update received - Lat:', location.latitude, 'Lng:', location.longitude);
          this.notifyListeners(location);
        });
        console.log('✅ [TRACKING] Background location listener registered in locationService');
      } catch (error) {
        console.error('❌ [TRACKING] Could not start foreground service:', error);
      }
    } else {
      console.warn('⚠️ [TRACKING] Foreground service not available (Platform:', Platform.OS, ', Available:', locationServiceBridge.isAvailable(), ')');
    }

    // Subscribe to app state changes
    this.appStateSubscription = AppState.addEventListener('change', (nextAppState) => {
      const wasInBackground = this.isInBackground;
      this.isInBackground = nextAppState === 'background' || nextAppState === 'inactive';
      
      if (wasInBackground && !this.isInBackground) {
        // App came to foreground
        console.log('📱 [TRACKING] App moved to foreground');
      } else if (!wasInBackground && this.isInBackground) {
        // App went to background
        console.log('📱 [TRACKING] App moved to background - foreground service will handle tracking');
      }
    });

    try {
      // Industry-level location tracking options
      // Optimized for real-time tracking with battery efficiency
      const defaultOptions = {
        enableHighAccuracy: true, // Use GPS for accurate tracking
        timeout: 30000, // Increased timeout for better reliability (30 seconds)
        maximumAge: 10000, // Accept location up to 10 seconds old (more lenient)
        distanceFilter: 0, // Update on ANY movement (0 = no filter, ensures we get updates)
        // Android-specific options for better background tracking
        ...(Platform.OS === 'android' && {
          forceRequestLocation: true,
          forceLocationManager: false, // Use both GPS and network
          showLocationDialog: true,
        }),
        ...options,
      };

      // Start watching position with improved error handling
      this.watchId = Geolocation.watchPosition(
        position => {
          // Validate location data before processing
          if (!position || !position.coords) {
            console.warn('Invalid position data received');
            return;
          }

          const { latitude, longitude, accuracy } = position.coords;

          // Validate coordinates
          if (
            typeof latitude !== 'number' ||
            typeof longitude !== 'number' ||
            isNaN(latitude) ||
            isNaN(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180
          ) {
            console.warn('Invalid coordinates received:', { latitude, longitude });
            return;
          }

          // Filter out extremely inaccurate locations (accuracy > 500 meters is unreliable)
          // But allow less accurate locations if they're the best we can get
          if (accuracy && accuracy > 500) {
            console.warn(`Location accuracy very low: ${accuracy}m, but accepting anyway`);
            // Don't return - accept even low accuracy locations
          }

          const location = {
            latitude,
            longitude,
            accuracy: accuracy || null,
            altitude: position.coords.altitude || null,
            heading: position.coords.heading || null,
            speed: position.coords.speed || null,
            timestamp: position.timestamp,
          };

          console.log(`📍 [Location Update] Lat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)}, Accuracy: ${accuracy ? accuracy.toFixed(1) + 'm' : 'N/A'}`);
          this.notifyListeners(location);
        },
        error => {
          console.error('❌ Location tracking error:', error.code, error.message);
          
          // Detailed error handling
          let errorMessage = 'Location services unavailable';
          let shouldRetry = false;

          switch (error.code) {
            case 1: // PERMISSION_DENIED
              errorMessage = 'Location permission denied';
              break;
            case 2: // POSITION_UNAVAILABLE
              errorMessage = 'Position unavailable - check GPS signal';
              shouldRetry = true;
              break;
            case 3: // TIMEOUT
              errorMessage = 'Location request timeout - retrying...';
              shouldRetry = true;
              break;
            default:
              errorMessage = error.message || 'Unknown location error';
          }

          // Notify listeners of error
          this.notifyListeners({
            error: errorMessage,
            code: error.code,
            locationServicesEnabled: error.code !== 1,
            shouldRetry,
          });

          // Auto-retry on timeout or position unavailable
          if (shouldRetry && this.isTracking) {
            console.log('🔄 Retrying location tracking...');
            // Clear current watch before retrying
            if (this.watchId !== null) {
              Geolocation.clearWatch(this.watchId);
              this.watchId = null;
            }
            
            setTimeout(() => {
              if (this.isTracking) {
                this.startTracking(defaultOptions).catch(err => {
                  console.error('Failed to retry location tracking:', err);
                });
              }
            }, 3000);
          }
        },
        defaultOptions,
      );

      this.isTracking = true;
      console.log('✅ Location tracking started with high accuracy');
      return true;
    } catch (error) {
      console.error('❌ Error starting location tracking:', error);
      this.isTracking = false;
      return false;
    }
  }

  /**
   * Stop location tracking
   */
  stopTracking() {
    if (this.watchId !== null) {
      Geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }

    // Stop foreground service (Android)
    if (Platform.OS === 'android' && locationServiceBridge.isAvailable()) {
      try {
        locationServiceBridge.stopForegroundService();
      } catch (error) {
        console.warn('⚠️ [TRACKING] Error stopping foreground service:', error);
      }
    }

    // Remove background listener
    if (this.backgroundListenerRef) {
      this.backgroundListenerRef();
      this.backgroundListenerRef = null;
    }

    // Remove app state subscription
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }

    this.isTracking = false;
    this.isInBackground = false;
    console.log('Location tracking stopped');
  }

  /**
   * Get current location (one-time)
   * @param {Object} options - Location options
   * @returns {Promise<Object>} Current location
   */
  async getCurrentLocation(options = {}) {
    const hasPermission = await isLocationPermissionGranted();
    if (!hasPermission) {
      throw new Error('Location permission not granted');
    }

    const getLocationPromise = (opts) => {
      return new Promise((resolve, reject) => {
        Geolocation.getCurrentPosition(
          position => {
            const location = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              altitude: position.coords.altitude,
              heading: position.coords.heading,
              speed: position.coords.speed,
              timestamp: position.timestamp,
            };
            resolve(location);
          },
          error => {
            reject(error);
          },
          opts,
        );
      });
    };

    try {
      // 1. First Pass: Try High Accuracy but with a SHORT timeout (5s)
      // and accept a cached location from the last minute (fastest).
      return await getLocationPromise({
        enableHighAccuracy: true,
        timeout: 5000,       // Reduced from 20s to 5s
        maximumAge: 60000,   // Accept location from last 60s (was 10s)
        ...options,
      });
    } catch (error) {
      console.log('High accuracy location timed out (5s), switching to low accuracy...', error);

      // 2. Fallback: Low Accuracy (Wifi/Cell)
      // This is usually much faster indoors
      return await getLocationPromise({
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 60000,
        ...options,
      });
    }
  }

  /**
   * Get the last known location
   * @returns {Object|null} Last known location or null
   */
  getLastKnownLocation() {
    return this.currentLocation;
  }

  /**
   * Check if tracking is active
   * @returns {boolean} True if tracking is active
   */
  isActive() {
    return this.isTracking;
  }

  /**
   * Clear all listeners
   */
  clearListeners() {
    this.listeners.clear();
  }
}

// Export singleton instance
const locationService = new LocationService();
export default locationService;

