// services/activityLogsService.js
// Service layer for activity logs API calls
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../Config/api';

/**
 * Fetch activity logs for the current user
 * @returns {Promise<Array>} Array of activity logs
 */
export const fetchMyActivityLogs = async () => {
  try {
    const authToken = await AsyncStorage.getItem('authToken');

    if (!authToken) {
      throw new Error('Authentication required');
    }

    const response = await axios.get(`${BASE_URL}/api/activity-logs/my`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.data && response.data.success) {
      const logs = response.data.data || [];
      // Sanitize logs: transform '?' to '₹' if it looks like a currency amount (followed by a digit or negative sign)
      return logs.map(log => ({
        ...log,
        title: log.title ? log.title.replace(/\?(\s*-?\d)/g, '₹$1') : log.title,
        subtitle: log.subtitle ? log.subtitle.replace(/\?(\s*-?\d)/g, '₹$1') : log.subtitle
      }));
    } else {
      throw new Error(response.data?.message || 'Failed to fetch activity logs');
    }
  } catch (error) {
    // Re-throw with more context
    if (error.response) {
      // Server responded with error status
      throw new Error(error.response.data?.message || `Server error: ${error.response.status}`);
    } else if (error.request) {
      // Request made but no response
      throw new Error('Network error: Please check your internet connection');
    } else {
      // Something else happened
      throw new Error(error.message || 'Unknown error occurred');
    }
  }
};

/**
 * Create a new activity log
 * @param {Object} activityData - Activity data to log
 * @returns {Promise<Object>} Created activity log
 */
export const createActivityLog = async (activityData) => {
  try {
    const authToken = await AsyncStorage.getItem('authToken');

    if (!authToken) {
      throw new Error('Authentication required');
    }

    const response = await axios.post(`${BASE_URL}/api/activity-logs/create`, activityData, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.data && response.data.success) {
      return response.data.data;
    } else {
      throw new Error(response.data?.message || 'Failed to create activity log');
    }
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data?.message || `Server error: ${error.response.status}`);
    } else if (error.request) {
      throw new Error('Network error: Please check your internet connection');
    } else {
      throw new Error(error.message || 'Unknown error occurred');
    }
  }
};

