import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Animated,
  Dimensions,
  Platform,
  Vibration,
  AppState,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  checkLocationPermission,
  requestLocationPermission,
  openAppSettings,
  getPermissionStatusMessage,
  isLocationServicesEnabled,
} from '../../utils/locationPermission';
import { RESULTS } from 'react-native-permissions';
import { useTranslation } from 'react-i18next';
import locationService from '../../services/locationService';
import Sound from 'react-native-sound';
import PushNotification from 'react-native-push-notification';
import CustomAlert from '../Common/CustomAlert';

const { width, height } = Dimensions.get('window');

/**
 * LocationPermissionGuard Component
 * 
 * This component blocks all app access until location permission is granted.
 * It continuously monitors permission status and prevents any app functionality
 * until location services are enabled.
 */
const LocationPermissionGuard = ({ children }) => {
  const { t } = useTranslation();
  const [permissionStatus, setPermissionStatus] = useState(null);
  const [isLocationServicesOn, setIsLocationServicesOn] = useState(true);
  const [isChecking, setIsChecking] = useState(true);
  const [isRequesting, setIsRequesting] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    onConfirm: null,
    confirmText: 'OK',
    cancelText: 'Cancel'
  });
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const checkIntervalRef = useRef(null);
  const beepSoundRef = useRef(null);
  const hasPlayedBeepRef = useRef(false);
  const beepIntervalRef = useRef(null);

  // Initialize beep sound using react-native-sound
  useEffect(() => {
    // Enable playback in silence mode (iOS) and mix with other audio (Android)
    Sound.setCategory('Playback', true);

    // Initialize sound using react-native-sound
    if (Platform.OS === 'android') {
      // Android: Try to load beep sound from raw folder
      // If file doesn't exist, beepSoundRef.current will be null and we'll use fallback
      try {
        // Try loading beep.mp3 from raw folder
        // Note: To add a beep file, place it in android/app/src/main/res/raw/beep.mp3
        beepSoundRef.current = new Sound(
          'beep.mp3',
          Sound.MAIN_BUNDLE,
          (error) => {
            if (error) {
              console.log('Beep sound file not found in raw folder, using system notification sound');
              console.log('To use react-native-sound: Add beep.mp3 to android/app/src/main/res/raw/');
              beepSoundRef.current = null;
            } else {
              console.log('✅ Beep sound loaded successfully using react-native-sound');
              // Set volume to maximum
              beepSoundRef.current.setVolume(1.0);
            }
          }
        );
      } catch (error) {
        console.log('Error initializing Android sound:', error);
        beepSoundRef.current = null;
      }
    } else {
      // iOS: Use default system sound or custom sound file
      try {
        // Try default system sound first
        beepSoundRef.current = new Sound(
          'default',
          Sound.MAIN_BUNDLE,
          (error) => {
            if (error) {
              console.log('iOS default sound failed, trying beep.mp3');
              // Try custom beep file
              beepSoundRef.current = new Sound(
                'beep.mp3',
                Sound.MAIN_BUNDLE,
                (error2) => {
                  if (error2) {
                    console.log('iOS sound initialization error:', error2);
                    beepSoundRef.current = null;
                  } else {
                    console.log('✅ iOS beep sound loaded successfully');
                    beepSoundRef.current.setVolume(1.0);
                  }
                }
              );
            } else {
              console.log('✅ iOS default sound loaded successfully');
              beepSoundRef.current.setVolume(1.0);
            }
          }
        );
      } catch (error) {
        console.log('Error initializing iOS sound:', error);
        beepSoundRef.current = null;
      }
    }

    return () => {
      if (beepSoundRef.current) {
        beepSoundRef.current.stop();
        beepSoundRef.current.release();
        beepSoundRef.current = null;
      }
    };
  }, []);

  // Setup dynamic permission checking based on permission status
  useEffect(() => {
    checkPermission();

    // Function to setup interval based on current permission status
    const setupInterval = () => {
      // Clear existing interval
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
        checkIntervalRef.current = null;
      }

      // Determine interval based on permission status
      // When guard is showing (permission not granted): check every 3 seconds
      // When permission is granted: check every 10 seconds (monitor if user disables)
      const isPermissionGranted = permissionStatus === RESULTS.GRANTED && isLocationServicesOn;
      const intervalTime = isPermissionGranted ? 10000 : 3000; // 10s when granted, 3s when not

      checkIntervalRef.current = setInterval(() => {
        checkPermission();
      }, intervalTime);
    };

    // Setup initial interval
    setupInterval();

    // Listen for app state changes (when app comes to foreground)
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        // Immediately check when app becomes active
        checkPermission();
        // Reset interval with correct timing
        setupInterval();
      }
    });

    return () => {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
        checkIntervalRef.current = null;
      }
      subscription?.remove();
      // Stop continuous beep when component unmounts
      stopContinuousBeep();
      // Stop location tracking when component unmounts
      locationService.stopTracking();
    };
  }, [permissionStatus, isLocationServicesOn]);

  // Play continuous beep sound when location permission guard UI appears
  useEffect(() => {
    // Play continuous beep when location is disabled or permission is not granted
    if (!isChecking && permissionStatus !== null) {
      const shouldShowGuard = !(permissionStatus === RESULTS.GRANTED && isLocationServicesOn);

      if (shouldShowGuard) {
        // Start continuous beep sound
        startContinuousBeep();
      } else {
        // Stop beep when permission is granted and location is enabled
        stopContinuousBeep();
      }
    }

    return () => {
      // Cleanup: stop beep when component unmounts or dependencies change
      stopContinuousBeep();
    };
  }, [permissionStatus, isLocationServicesOn, isChecking]);

  // Start location tracking when permission is granted and location services are enabled
  useEffect(() => {
    if (permissionStatus === RESULTS.GRANTED && isLocationServicesOn && !isChecking) {
      // Start continuous location tracking
      locationService.startTracking().catch(error => {
        console.error('Failed to start location tracking:', error);
      });
    } else {
      // Stop tracking if permission is not granted or location services are disabled
      locationService.stopTracking();
    }
  }, [permissionStatus, isLocationServicesOn, isChecking]);

  // Animate UI when permission status changes
  useEffect(() => {
    if (permissionStatus !== null) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [permissionStatus]);

  // Define beep sound functions using react-native-sound
  const playBeepSound = () => {
    try {
      // Vibrate for immediate haptic feedback (only on first beep)
      if (!hasPlayedBeepRef.current) {
        Vibration.vibrate(200);
        hasPlayedBeepRef.current = true;
      }

      // Try to use react-native-sound first (if initialized successfully)
      if (beepSoundRef.current) {
        beepSoundRef.current.stop(() => {
          beepSoundRef.current.setCurrentTime(0);
          beepSoundRef.current.setVolume(1.0); // Ensure maximum volume
          beepSoundRef.current.play((success) => {
            if (success) {
              console.log('✅ Beep sound played successfully using react-native-sound');
            } else {
              console.log('Beep sound playback failed, using notification fallback');
              playNotificationBeep();
            }
          });
        });
      } else {
        // Fallback: Use notification sound (works reliably on both platforms)
        playNotificationBeep();
      }
    } catch (error) {
      console.log('Error playing beep sound:', error);
      // Fallback: Use notification sound
      playNotificationBeep();
    }
  };

  const playNotificationBeep = () => {
    // Use local notification with sound as a beep - works reliably on both platforms
    try {
      const notificationId = `location_beep_${Date.now()}`;
      PushNotification.localNotification({
        channelId: 'default-channel-id',
        title: 'Location Disabled',
        message: 'Please enable location services',
        playSound: true,
        soundName: 'default',
        vibrate: false, // Already vibrated above
        autoCancel: true,
        userInfo: { id: notificationId, type: 'location_beep' },
      });
      // Cancel the notification after sound plays (so it doesn't show in notification bar)
      setTimeout(() => {
        try {
          PushNotification.cancelLocalNotifications({ id: notificationId });
        } catch (e) {
          // Ignore cancellation errors
        }
      }, 300);
    } catch (error) {
      console.log('Error playing notification beep:', error);
    }
  };

  const stopContinuousBeep = () => {
    // Clear the beep interval
    if (beepIntervalRef.current) {
      clearInterval(beepIntervalRef.current);
      beepIntervalRef.current = null;
    }
    // Reset the flag
    hasPlayedBeepRef.current = false;
  };

  const startContinuousBeep = () => {
    // Stop any existing beep interval
    stopContinuousBeep();

    // Play beep immediately
    playBeepSound();

    // Set up interval to play beep every 2 seconds
    beepIntervalRef.current = setInterval(() => {
      playBeepSound();
    }, 2000); // Beep every 2 seconds
  };

  const checkPermission = async () => {
    try {
      const status = await checkLocationPermission();
      setPermissionStatus(status);

      // Also check if location services are enabled
      const servicesEnabled = await isLocationServicesEnabled();
      setIsLocationServicesOn(servicesEnabled);

      setIsChecking(false);
    } catch (error) {
      console.error('Error checking permission:', error);
      setPermissionStatus(RESULTS.DENIED);
      setIsLocationServicesOn(false);
      setIsChecking(false);
    }
  };


  const handleRequestPermission = async () => {
    setIsRequesting(true);
    try {
      const status = await requestLocationPermission();
      setPermissionStatus(status);

      if (status === RESULTS.BLOCKED) {
        // Permission was blocked, need to open settings
        setAlertConfig({
          visible: true,
          title: 'Permission Required',
          message: 'Location permission has been blocked. Please enable it in your device settings to continue using the app.',
          type: 'warning',
          confirmText: 'Open Settings',
          cancelText: 'Cancel',
          onConfirm: () => {
            openAppSettings();
            setAlertConfig(prev => ({ ...prev, visible: false }));
          }
        });
      }
    } catch (error) {
      console.error('Error requesting permission:', error);
    } finally {
      setIsRequesting(false);
    }
  };

  const handleOpenSettings = () => {
    openAppSettings();
  };

  // If permission is granted AND location services are enabled, render children
  if (permissionStatus === RESULTS.GRANTED && isLocationServicesOn && !isChecking) {
    return <>{children}</>;
  }

  // Show loading state while checking
  if (isChecking) {
    return (

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <Image source={require('../../Images/Vaata_logo.webp')} style={styles.logo} />
          <ActivityIndicator size="large" color="#E06C0E" />
          <Text style={styles.loadingText}>Checking location permission...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Show permission request UI
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.mainContainer}>
        <Animated.View
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}>
          <Image source={require('../../Images/Vaata_logo.webp')} style={styles.logo} />

          {/* Icon */}
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons
              name="map-marker-off"
              size={60}
              color="#E06C0E"
            />
          </View>

          <Text style={styles.title}>Enable Location</Text>

          <Text style={styles.description}>
            Vaata needs GPS for real-time tracking, attendance & check-ins.
          </Text>

          {/* Features List - Compact */}
          <View style={styles.featuresList}>
            <View style={styles.featureItem}>
              <Icon name="checkmark-circle" size={18} color="#4CAF50" />
              <Text style={styles.featureText}>Real-time location tracking</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="checkmark-circle" size={18} color="#4CAF50" />
              <Text style={styles.featureText}>Attendance & Site Visits</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="checkmark-circle" size={18} color="#4CAF50" />
              <Text style={styles.featureText}>Route Verification</Text>
            </View>
          </View>

          {/* Status Message */}
          {permissionStatus && (
            <View style={styles.statusContainer}>
              <Icon
                name={permissionStatus === RESULTS.GRANTED && isLocationServicesOn ? 'information-circle' : 'warning'}
                size={16}
                color={permissionStatus === RESULTS.GRANTED && isLocationServicesOn ? '#2196F3' : '#FF9800'}
              />
              <Text style={styles.statusText}>
                {!isLocationServicesOn
                  ? 'Enable GPS in Settings'
                  : getPermissionStatusMessage(permissionStatus)}
              </Text>
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            {!isLocationServicesOn ? (
              <TouchableOpacity
                style={[styles.button, styles.primaryButton]}
                onPress={handleOpenSettings}
                activeOpacity={0.8}>
                <Icon name="settings-outline" size={18} color="#fff" />
                <Text style={styles.buttonText}>Open Settings</Text>
              </TouchableOpacity>
            ) : permissionStatus === RESULTS.BLOCKED ? (
              <TouchableOpacity
                style={[styles.button, styles.primaryButton]}
                onPress={handleOpenSettings}
                activeOpacity={0.8}>
                <Icon name="settings-outline" size={18} color="#fff" />
                <Text style={styles.buttonText}>Settings</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.button, styles.primaryButton]}
                onPress={handleRequestPermission}
                disabled={isRequesting}
                activeOpacity={0.8}>
                {isRequesting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Icon name="location-outline" size={18} color="#fff" />
                    <Text style={styles.buttonText}>Allow Location</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </View>

      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
        onConfirm={alertConfig.onConfirm}
        onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
      />
    </SafeAreaView >
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F9FB', // Light premium background
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  mainContainer: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    borderColor: '#7c7c7c33',
    borderWidth: 1,// Card shadow
  },
  logo: {
    width: 140,
    height: 50,
    marginBottom: 20,
    alignSelf: 'center',
    resizeMode: 'contain',
  },
  iconContainer: {
    marginBottom: 20,
    padding: 20,
    backgroundColor: '#FFF5EB', // Softer lighter orange
    borderRadius: 60,
    borderWidth: 1,
    borderColor: '#FFE0CC',
  },
  title: {
    fontSize: 22,
    fontWeight: '800', // Extra bold
    color: '#0F172A', // Darker navy-black
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  description: {
    fontSize: 15,
    color: '#64748B', // Slate gray
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
    paddingHorizontal: 10,
  },
  featuresList: {
    width: '100%',
    marginBottom: 24,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  featureText: {
    fontSize: 14,
    color: '#334155',
    marginLeft: 12,
    flex: 1,
    fontWeight: '500',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF', // Light Blue background for info
    padding: 12,
    borderRadius: 12,
    marginBottom: 20,
    width: '100%',
    borderLeftWidth: 4,
    borderLeftColor: '#f97316', // Orange accent
  },
  statusText: {
    fontSize: 13,
    color: '#1E293B',
    marginLeft: 10,
    flex: 1,
    fontWeight: '500',
  },
  buttonContainer: {
    width: '100%',
    marginBottom: 10,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16, // Rounder buttons
    gap: 8,
  },
  primaryButton: {
    backgroundColor: '#E06C0E',
    shadowColor: '#E06C0E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  footerNote: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 16,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748B',
    fontWeight: '500',
  },
});

export default LocationPermissionGuard;
