import { Platform, Alert, Linking } from 'react-native';
import {
  check,
  request,
  PERMISSIONS,
  RESULTS,
  openSettings,
} from 'react-native-permissions';

/**
 * Comprehensive Permission Service
 * Requests all app permissions on first launch
 */

/**
 * Get all required permissions based on platform and Android version
 */
const getAllPermissions = () => {
  const permissions = [];

  if (Platform.OS === 'ios') {
    // iOS permissions
    permissions.push({
      key: 'location',
      permission: PERMISSIONS.IOS.LOCATION_WHEN_IN_USE,
      name: 'Location',
      description: 'Location access is required for live tracking and route planning',
    });
    permissions.push({
      key: 'camera',
      permission: PERMISSIONS.IOS.CAMERA,
      name: 'Camera',
      description: 'Camera access is required to capture photos for expenses and reports',
    });
    permissions.push({
      key: 'photos',
      permission: PERMISSIONS.IOS.PHOTO_LIBRARY,
      name: 'Photos',
      description: 'Photo library access is required to select images',
    });
    // iOS notification permission (handled separately via FCM)
    // Note: iOS notification permission is requested through FCMService.initialize()
  } else {
    // Android permissions
    const androidVersion = Platform.Version;

    // Location permission
    permissions.push({
      key: 'location',
      permission: PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
      name: 'Location',
      description: 'Location access is required for live tracking and route planning',
    });

    // Camera permission
    permissions.push({
      key: 'camera',
      permission: PERMISSIONS.ANDROID.CAMERA,
      name: 'Camera',
      description: 'Camera access is required to capture photos for expenses and reports',
    });

    // Storage permissions based on Android version
    if (androidVersion >= 33) {
      // Android 13+ uses granular media permissions
      permissions.push({
        key: 'media_images',
        permission: PERMISSIONS.ANDROID.READ_MEDIA_IMAGES,
        name: 'Photos & Media',
        description: 'Media access is required to select images from gallery',
      });
      // Android 13+ requires explicit notification permission
      // Check if POST_NOTIFICATIONS is available in react-native-permissions
      // Note: This permission might not be available in older versions of react-native-permissions
      try {
        if (PERMISSIONS.ANDROID && PERMISSIONS.ANDROID.POST_NOTIFICATIONS) {
          permissions.push({
            key: 'notifications',
            permission: PERMISSIONS.ANDROID.POST_NOTIFICATIONS,
            name: 'Notifications',
            description: 'Notification permission is required to receive important updates and alerts',
          });
        } else {
          console.log('⚠️ [PERMISSIONS] POST_NOTIFICATIONS not available in react-native-permissions, will use alternative method');
        }
      } catch (error) {
        console.log('⚠️ [PERMISSIONS] Error checking POST_NOTIFICATIONS:', error);
      }
    } else if (androidVersion >= 29) {
      // Android 10-12 uses scoped storage
      permissions.push({
        key: 'storage',
        permission: PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE,
        name: 'Storage',
        description: 'Storage access is required to select images from gallery',
      });
    } else {
      // Android 9 and below
      permissions.push({
        key: 'storage',
        permission: PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE,
        name: 'Storage',
        description: 'Storage access is required to select images from gallery',
      });
      permissions.push({
        key: 'write_storage',
        permission: PERMISSIONS.ANDROID.WRITE_EXTERNAL_STORAGE,
        name: 'Storage Write',
        description: 'Storage write access is required to save images',
      });
    }

  }

  return permissions;
};

/**
 * Check if a permission is already granted
 */
const checkPermissionStatus = async (permission) => {
  try {
    const result = await check(permission);
    return result;
  } catch (error) {
    console.error('Error checking permission:', error);
    return RESULTS.DENIED;
  }
};

/**
 * Request a single permission
 */
const requestSinglePermission = async (permission) => {
  try {
    const result = await request(permission);
    return result;
  } catch (error) {
    console.error('Error requesting permission:', error);
    return RESULTS.DENIED;
  }
};

/**
 * Request all app permissions sequentially
 * @returns {Promise<Object>} Object with permission statuses
 */
export const requestAllPermissions = async () => {
  const permissions = getAllPermissions();
  const results = {};

  console.log('🔐 [PERMISSIONS] Starting to request all permissions...');

  // Request each permission one by one
  for (const perm of permissions) {
    try {
      // Validate permission exists and is not null/undefined
      if (!perm.permission || perm.permission === null || perm.permission === undefined) {
        console.error(`❌ [PERMISSIONS] ${perm.name} permission is null or undefined. Skipping...`);
        results[perm.key] = {
          status: RESULTS.DENIED,
          granted: false,
          error: 'Permission constant is null or undefined',
        };
        continue;
      }

      // Check current status first
      const currentStatus = await checkPermissionStatus(perm.permission);

      if (currentStatus === RESULTS.GRANTED) {
        console.log(`✅ [PERMISSIONS] ${perm.name} already granted`);
        results[perm.key] = {
          status: RESULTS.GRANTED,
          granted: true,
        };
        continue;
      }

      if (currentStatus === RESULTS.BLOCKED) {
        console.log(`⚠️ [PERMISSIONS] ${perm.name} is blocked`);
        results[perm.key] = {
          status: RESULTS.BLOCKED,
          granted: false,
        };
        continue;
      }

      // Request permission
      console.log(`📱 [PERMISSIONS] Requesting ${perm.name}...`);
      const result = await requestSinglePermission(perm.permission);

      results[perm.key] = {
        status: result,
        granted: result === RESULTS.GRANTED,
      };

      if (result === RESULTS.GRANTED) {
        console.log(`✅ [PERMISSIONS] ${perm.name} granted`);
      } else {
        console.log(`❌ [PERMISSIONS] ${perm.name} denied: ${result}`);
      }

      // Small delay between requests to avoid overwhelming the user
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      console.error(`❌ [PERMISSIONS] Error requesting ${perm.name}:`, error);
      results[perm.key] = {
        status: RESULTS.DENIED,
        granted: false,
        error: error.message,
      };
    }
  }

  // Handle Android notification permission separately if POST_NOTIFICATIONS is not available
  // For Android 13+, we need to request notification permission using native Android API
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    // Check if notification permission was already handled via react-native-permissions
    if (!results['notifications']) {
      try {
        console.log('📱 [PERMISSIONS] Requesting Android notification permission via native method...');
        
        // Try to use react-native-permissions with direct permission string if POST_NOTIFICATIONS constant doesn't exist
        try {
          // Use the permission string directly for Android 13+
          const notificationPermission = 'android.permission.POST_NOTIFICATIONS';
          const status = await checkPermissionStatus(notificationPermission);
          
          if (status === RESULTS.GRANTED) {
            console.log('✅ [PERMISSIONS] Android notification permission already granted');
            results['notifications'] = {
              status: RESULTS.GRANTED,
              granted: true,
            };
          } else if (status !== RESULTS.BLOCKED) {
            // Request permission using the string directly
            const result = await request(notificationPermission);
            results['notifications'] = {
              status: result,
              granted: result === RESULTS.GRANTED,
            };
            if (result === RESULTS.GRANTED) {
              console.log('✅ [PERMISSIONS] Android notification permission granted');
            } else {
              console.log(`⚠️ [PERMISSIONS] Android notification permission ${result}`);
            }
          } else {
            console.log('⚠️ [PERMISSIONS] Android notification permission is blocked');
            results['notifications'] = {
              status: RESULTS.BLOCKED,
              granted: false,
            };
          }
        } catch (directError) {
          console.log('⚠️ [PERMISSIONS] Direct permission string failed, trying FCM...', directError.message);
          // Fallback: Initialize FCM which will trigger permission request on Android 13+
          const FCMService = require('../services/FCMService').default;
          await FCMService.initialize();
          results['notifications'] = {
            status: 'requested',
            granted: true,
          };
          console.log('✅ [PERMISSIONS] Android notification permission requested via FCM');
        }
      } catch (error) {
        console.error('❌ [PERMISSIONS] Error requesting Android notification permission:', error);
        results['notifications'] = {
          status: RESULTS.DENIED,
          granted: false,
          error: error.message,
        };
      }
    }
  }

  // Handle iOS notification permission separately (via FCM)
  if (Platform.OS === 'ios') {
    try {
      console.log('📱 [PERMISSIONS] Requesting iOS notification permission...');
      const FCMService = require('../services/FCMService').default;
      await FCMService.initialize();
      results['notifications'] = {
        status: 'requested',
        granted: true,
      };
      console.log('✅ [PERMISSIONS] iOS notification permission requested');
    } catch (error) {
      console.error('❌ [PERMISSIONS] Error requesting iOS notification permission:', error);
      results['notifications'] = {
        status: RESULTS.DENIED,
        granted: false,
        error: error.message,
      };
    }
  }

  return results;
};

/**
 * Check all permission statuses without requesting
 * @returns {Promise<Object>} Object with permission statuses
 */
export const checkAllPermissions = async () => {
  const permissions = getAllPermissions();
  const results = {};

  for (const perm of permissions) {
    try {
      const status = await checkPermissionStatus(perm.permission);
      results[perm.key] = {
        status,
        granted: status === RESULTS.GRANTED,
      };
    } catch (error) {
      results[perm.key] = {
        status: RESULTS.DENIED,
        granted: false,
      };
    }
  }

  return results;
};

/**
 * Show alert for blocked permissions with option to open settings
 */
export const showBlockedPermissionsAlert = (blockedPermissions = []) => {
  if (blockedPermissions.length === 0) return;

  const permissionNames = blockedPermissions.join(', ');

  Alert.alert(
    'Permissions Required',
    `The following permissions are required for the app to function properly: ${permissionNames}. Please enable them in your device settings.`,
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Open Settings',
        onPress: async () => {
          try {
            if (Platform.OS === 'ios') {
              await openSettings();
            } else {
              await Linking.openSettings();
            }
          } catch (error) {
            console.error('Error opening settings:', error);
          }
        },
      },
    ],
  );
};

/**
 * Get summary of permission statuses
 */
export const getPermissionSummary = (results) => {
  const granted = [];
  const denied = [];
  const blocked = [];

  Object.keys(results).forEach(key => {
    const result = results[key];
    if (result.granted) {
      granted.push(key);
    } else if (result.status === RESULTS.BLOCKED) {
      blocked.push(key);
    } else {
      denied.push(key);
    }
  });

  return {
    granted,
    denied,
    blocked,
    allGranted: denied.length === 0 && blocked.length === 0,
  };
};

