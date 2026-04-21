import { Platform, Linking, Alert } from 'react-native';
import {
  check,
  request,
  PERMISSIONS,
  RESULTS,
  openSettings,
} from 'react-native-permissions';
import Geolocation from '@react-native-community/geolocation';

/**
 * Get the appropriate location permission based on platform
 */
const getLocationPermission = () => {
  if (Platform.OS === 'ios') {
    return PERMISSIONS.IOS.LOCATION_WHEN_IN_USE;
  } else {
    // Android 12+ (API 31+) uses ACCESS_FINE_LOCATION
    if (Platform.Version >= 31) {
      return PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
    }
    return PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
  }
};

/**
 * Check current location permission status
 * @returns {Promise<string>} Permission status (granted, denied, blocked, unavailable)
 */
export const checkLocationPermission = async () => {
  try {
    const permission = getLocationPermission();
    const result = await check(permission);
    return result;
  } catch (error) {
    console.error('Error checking location permission:', error);
    return RESULTS.DENIED;
  }
};

/**
 * Request location permission
 * @returns {Promise<string>} Permission status after request
 */
export const requestLocationPermission = async () => {
  try {
    const permission = getLocationPermission();
    const result = await request(permission);
    return result;
  } catch (error) {
    console.error('Error requesting location permission:', error);
    return RESULTS.DENIED;
  }
};

/**
 * Check if location permission is granted
 * @returns {Promise<boolean>} True if permission is granted
 */
export const isLocationPermissionGranted = async () => {
  const status = await checkLocationPermission();
  return status === RESULTS.GRANTED;
};

/**
 * Open device settings for the app
 */
export const openAppSettings = async () => {
  try {
    if (Platform.OS === 'ios') {
      await openSettings();
    } else {
      await Linking.openSettings();
    }
  } catch (error) {
    console.error('Error opening settings:', error);
    Alert.alert(
      'Error',
      'Unable to open settings. Please manually enable location permission in your device settings.',
    );
  }
};

/**
 * Check if location services are enabled on the device
 * @returns {Promise<boolean>} True if location services are enabled
 */
export const isLocationServicesEnabled = async () => {
  try {
    // Try to get current position with a short timeout
    // If location services are disabled, this will fail
    return new Promise((resolve) => {
      // If we timeout, we assume location services are enabled but we can't get a fix yet.
      // Returning false would block the user falsely claiming GPS is off.
      const timeout = setTimeout(() => {
        console.log('Location check timed out, assuming services are enabled');
        resolve(true);
      }, 3000);

      Geolocation.getCurrentPosition(
        () => {
          clearTimeout(timeout);
          resolve(true);
        },
        (error) => {
          clearTimeout(timeout);
          // Error codes:
          // 1: PERMISSION_DENIED
          // 2: POSITION_UNAVAILABLE (location services disabled)
          // 3: TIMEOUT
          if (error.code === 2) {
            // Location services are disabled
            console.log('Location services confirmed disabled (error code 2)');
            resolve(false);
          } else {
            // Permission denied (1), Timeout (3), or others -> Assume services are enabled
            // We only want to block if we match code 2 specifically
            resolve(true);
          }
        },
        {
          enableHighAccuracy: false, // Use low accuracy for faster check
          timeout: 4000,
          maximumAge: 10000, // Accept cached location to speed up check
        },
      );
    });
  } catch (error) {
    console.error('Error checking location services:', error);
    // On error, assume location services are disabled to be safe
    return false;
  }
};

/**
 * Get user-friendly message based on permission status
 * @param {string} status - Permission status
 * @returns {string} User-friendly message
 */
export const getPermissionStatusMessage = status => {
  switch (status) {
    case RESULTS.GRANTED:
      return 'Location permission is granted';
    case RESULTS.DENIED:
      return 'Location permission is required to use this app';
    case RESULTS.BLOCKED:
      return 'Location permission is blocked. Please enable it in settings';
    case RESULTS.UNAVAILABLE:
      return 'Location services are not available on this device';
    default:
      return 'Location permission status is unknown';
  }
};

