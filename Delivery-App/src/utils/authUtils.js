// authUtils.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CommonActions } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { useTranslation } from 'react-i18next';

/**
 * Base64 decode function for React Native (atob alternative)
 * @param {string} str - Base64 encoded string
 * @returns {string} - Decoded string
 */
const base64Decode = (str) => {
  try {
    // Replace URL-safe base64 characters
    str = str.replace(/-/g, '+').replace(/_/g, '/');

    // Add padding if needed
    while (str.length % 4) {
      str += '=';
    }

    // Decode base64
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    let result = '';
    let i = 0;

    while (i < str.length) {
      const encoded1 = chars.indexOf(str.charAt(i++));
      const encoded2 = chars.indexOf(str.charAt(i++));
      const encoded3 = chars.indexOf(str.charAt(i++));
      const encoded4 = chars.indexOf(str.charAt(i++));

      const bitmap = (encoded1 << 18) | (encoded2 << 12) | (encoded3 << 6) | encoded4;

      if (encoded3 === 64) {
        result += String.fromCharCode((bitmap >> 16) & 255);
      } else if (encoded4 === 64) {
        result += String.fromCharCode((bitmap >> 16) & 255, (bitmap >> 8) & 255);
      } else {
        result += String.fromCharCode((bitmap >> 16) & 255, (bitmap >> 8) & 255, bitmap & 255);
      }
    }

    return result;
  } catch (error) {
    console.error('Error decoding base64:', error);
    throw error;
  }
};

/**
 * Check if JWT token is expired
 * @param {string} token - JWT token string
 * @returns {boolean} - true if token is expired or invalid
 */
export const isTokenExpired = (token) => {
  if (!token) return true;

  try {
    // JWT token has 3 parts separated by dots: header.payload.signature
    const parts = token.split('.');
    if (parts.length !== 3) return true;

    // Decode the payload (second part)
    const decodedPayload = base64Decode(parts[1]);
    const payload = JSON.parse(decodedPayload);

    // Check if token has expiration claim
    if (!payload.exp) return false; // If no exp claim, assume token is valid

    // Check if token is expired (exp is in seconds, Date.now() is in milliseconds)
    const currentTime = Math.floor(Date.now() / 1000);
    return payload.exp < currentTime;
  } catch (error) {
    console.error('Error checking token expiration:', error);
    return true; // If we can't parse, assume expired
  }
};

/**
 * Perform automatic logout when token expires
 * This function clears all auth data and navigates to login
 */
export const performAutoLogout = async (navigationRef, logoutUserCallback) => {
  try {
    console.log('🔄 [AUTO LOGOUT] Token expired - performing automatic logout...');

    // Clear notification context first
    if (logoutUserCallback) {
      logoutUserCallback();
    }

    // Clear AsyncStorage
    await AsyncStorage.removeItem('authToken');
    await AsyncStorage.removeItem('userId');
    await AsyncStorage.removeItem('userEmail');
    await AsyncStorage.removeItem('userName');
    await AsyncStorage.removeItem('userRole');
    await AsyncStorage.removeItem('useBiometric');
    await AsyncStorage.removeItem('useTwoFactor');

    console.log('✅ [AUTO LOGOUT] Storage cleared');

    // Show toast message
    Toast.show({
      type: 'error',
      text1: 'Session Expired',
      text2: 'Your session has expired. Please login again.',
      position: 'top',
      visibilityTime: 3000,
      topOffset: 50,
    });

    // Navigate to login screen - only if not already there to prevent flicker
    if (navigationRef?.current) {
      const currentRoute = navigationRef.current.getCurrentRoute();
      if (currentRoute?.name !== 'Login') {
        console.log('👉 [AUTO LOGOUT] Navigating to Login screen');
        navigationRef.current.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'Login' }],
          })
        );
      } else {
        console.log('ℹ️ [AUTO LOGOUT] Already on Login screen, skipping navigation reset');
      }
    }
  } catch (error) {
    console.error('❌ [AUTO LOGOUT] Error during automatic logout:', error);
  }
};

