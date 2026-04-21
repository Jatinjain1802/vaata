// axiosInterceptor.js
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isTokenExpired, performAutoLogout } from './authUtils';

let navigationRef = null;
let logoutUserCallback = null;
let isLoggingOut = false; // Prevent multiple simultaneous logouts

/**
 * Setup axios interceptors for token handling
 * @param {Object} navRef - Navigation reference from NavigationContainer
 * @param {Function} logoutCallback - Callback function to logout from NotificationContext
 */
export const setupAxiosInterceptors = (navRef, logoutCallback) => {
  navigationRef = navRef;
  logoutUserCallback = logoutCallback;

  // Request interceptor - Add auth token to requests
  axios.interceptors.request.use(
    async (config) => {
      try {
        const token = await AsyncStorage.getItem('authToken');
        
        // Check if token is expired before making request
        if (token && isTokenExpired(token)) {
          console.log('⚠️ [INTERCEPTOR] Token expired before request');
          if (!isLoggingOut) {
            isLoggingOut = true;
            await performAutoLogout(navigationRef, logoutUserCallback);
            isLoggingOut = false;
          }
          return Promise.reject(new Error('Token expired'));
        }
        
        // Add token to request headers
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch (error) {
        console.error('Error in request interceptor:', error);
      }
      
      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  // Response interceptor - Handle 401 errors (token expired)
  axios.interceptors.response.use(
    (response) => {
      return response;
    },
    async (error) => {
      const originalRequest = error.config;

      // Check if error is 401 (Unauthorized) and not already retried
      if (error.response?.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;

        console.log('⚠️ [INTERCEPTOR] Received 401 Unauthorized - Token expired');

        // Check if token exists and is expired
        try {
          const token = await AsyncStorage.getItem('authToken');
          
          if (!token || isTokenExpired(token)) {
            // Token is expired or missing - perform automatic logout
            if (!isLoggingOut) {
              isLoggingOut = true;
              await performAutoLogout(navigationRef, logoutUserCallback);
              isLoggingOut = false;
            }
          }
        } catch (err) {
          console.error('Error checking token in response interceptor:', err);
          if (!isLoggingOut) {
            isLoggingOut = true;
            await performAutoLogout(navigationRef, logoutUserCallback);
            isLoggingOut = false;
          }
        }

        return Promise.reject(error);
      }

      return Promise.reject(error);
    }
  );
};

