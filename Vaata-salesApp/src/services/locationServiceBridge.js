import { NativeModules, NativeEventEmitter, Platform } from 'react-native';

const { LocationServiceModule } = NativeModules;

class LocationServiceBridge {
  constructor() {
    this.eventEmitter = LocationServiceModule ? new NativeEventEmitter(LocationServiceModule) : null;
    this.listeners = new Set();
  }

  /**
   * Start foreground service for background location tracking
   */
  startForegroundService() {
    if (Platform.OS !== 'android') {
      console.warn('⚠️ [BRIDGE] Foreground service only available on Android');
      return;
    }

    if (!LocationServiceModule) {
      console.error('❌ [BRIDGE] LocationServiceModule not available - check native module registration');
      return;
    }

    try {
      console.log('🚀 [BRIDGE] Starting foreground service...');
      LocationServiceModule.startForegroundService();
      console.log('✅ [BRIDGE] Foreground service start command sent');
    } catch (error) {
      console.error('❌ [BRIDGE] Error starting foreground service:', error);
      console.error('❌ [BRIDGE] Error details:', error.message, error.stack);
    }
  }

  /**
   * Stop foreground service
   */
  stopForegroundService() {
    if (Platform.OS !== 'android') {
      return;
    }

    if (!LocationServiceModule) {
      return;
    }

    try {
      LocationServiceModule.stopForegroundService();
      console.log('✅ [BRIDGE] Foreground service stopped');
    } catch (error) {
      console.error('❌ [BRIDGE] Error stopping foreground service:', error);
    }
  }

  /**
   * Add listener for background location updates
   * @param {Function} callback - Function to call with location updates
   * @returns {Function} Unsubscribe function
   */
  addListener(callback) {
    if (!this.eventEmitter) {
      console.warn('⚠️ [BRIDGE] Event emitter not available');
      return () => {};
    }

    console.log('🔧 [BRIDGE] Adding listener for backgroundLocationUpdate events');
    
    const subscription = this.eventEmitter.addListener('backgroundLocationUpdate', (location) => {
      console.log('📡 [BRIDGE] Received backgroundLocationUpdate event:', {
        lat: location.latitude,
        lng: location.longitude,
        accuracy: location.accuracy
      });
      
      // Convert to same format as Geolocation API
      const formattedLocation = {
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
        altitude: location.altitude,
        heading: location.heading,
        speed: location.speed,
        timestamp: location.timestamp,
      };
      
      try {
        callback(formattedLocation);
      } catch (error) {
        console.error('❌ [BRIDGE] Error in callback:', error);
      }
    });

    this.listeners.add(subscription);
    console.log('✅ [BRIDGE] Listener added successfully, total listeners:', this.listeners.size);

    return () => {
      console.log('🛑 [BRIDGE] Removing background location listener');
      subscription.remove();
      this.listeners.delete(subscription);
    };
  }

  /**
   * Check if module is available
   */
  isAvailable() {
    return Platform.OS === 'android' && LocationServiceModule !== null;
  }
}

export default new LocationServiceBridge();

