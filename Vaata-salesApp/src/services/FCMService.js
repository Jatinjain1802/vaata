import messaging, { firebase } from '@react-native-firebase/messaging';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../Config/api';
import axios from 'axios';

class FCMService {
    constructor() {
        this.isInitialized = false;
        this.fcmToken = null;
    }

    /**
     * Initialize FCM and request permissions
     */
    async initialize() {
        if (this.isInitialized) {
            console.log('FCM already initialized');
            return;
        }

        try {
            // Request permission
            const authStatus = await messaging().requestPermission();
            const enabled =
                authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
                authStatus === messaging.AuthorizationStatus.PROVISIONAL;

            if (enabled) {
                console.log('✅ FCM Authorization status:', authStatus);

                // Get FCM token
                await this.getFCMToken();

                // Set up message handlers
                this.setupMessageHandlers();

                this.isInitialized = true;
            } else {
                console.log('❌ FCM Permission denied');
            }
        } catch (error) {
            console.error('❌ Error initializing FCM:', error);
        }
    }

    /**
     * Get FCM token and save to server
     */
    /**
     * Get FCM token and save to server
     * MODIFIED: Always check for fresh token or validate current one
     */
    async getFCMToken() {
        try {
            // Get messaging instance
            const messagingInstance = messaging();

            // Get current token from Firebase
            const token = await messagingInstance.getToken();

            if (token) {
                // Check if this token is different from what we have stored
                const storedToken = await AsyncStorage.getItem('fcmToken');

                if (token !== storedToken) {
                    console.log('🔄 New FCM Token detected:', token);
                    // Update storage
                    await AsyncStorage.setItem('fcmToken', token);
                    this.fcmToken = token;

                    // Force send to server since it's new
                    await this.sendTokenToServer(token);
                } else {
                    console.log('✅ Using existing validated FCM token');
                    this.fcmToken = token;
                    // Still try to sync with server to ensure it has latest mapping for this user
                    // This handles the "login on new device" scenario nicely
                    await this.sendTokenToServer(token);
                }
            } else {
                console.log('❌ No FCM token returned from Firebase');
            }
        } catch (error) {
            console.error('❌ Error getting FCM token:', error);
        }
    }

    /**
     * Send FCM token to server
     */
    async sendTokenToServer(token, employeeId = null) {
        try {
            // Get employee ID from storage if not provided
            if (!employeeId) {
                employeeId = await AsyncStorage.getItem('userId');
            }

            if (!employeeId) {
                console.log('⚠️ No employee ID, skipping token save');
                return;
            }

            const authToken = await AsyncStorage.getItem('authToken');
            if (!authToken) {
                console.log('⚠️ No auth token, skipping token save');
                return;
            }

            // Send to server
            await axios.post(
                API.SAVE_FCM_TOKEN,
                {
                    fcm_token: token,
                    employee_id: employeeId,
                    platform: Platform.OS,
                },
                {
                    headers: {
                        Authorization: `Bearer ${authToken}`,
                    },
                }
            );

            console.log('✅ FCM token saved to server');
        } catch (error) {
            console.error('❌ Error sending FCM token to server:', error.response?.data || error.message);
        }
    }

    /**
     * Set up message handlers for foreground, background, and quit state
     */
    setupMessageHandlers() {
        // Get messaging instance (suppress warnings by using direct import)
        const messagingInstance = messaging();

        // Handle foreground messages (app is open)
        // Note: We don't show local notification here because Socket.IO already handles it
        // FCM foreground notifications are handled by Socket.IO in NotificationContext
        const unsubscribeForeground = messagingInstance.onMessage(async remoteMessage => {
            console.log('📱 FCM Message received in FOREGROUND (handled by Socket.IO):', remoteMessage);
            // Don't show local notification here - Socket.IO will handle it
            // This prevents duplicate notifications when app is open
        });

        // Note: setBackgroundMessageHandler should only be registered in index.js (top level)
        // It's already registered there, so we don't call it here

        // Handle notification opened (app was closed or in background)
        const unsubscribeNotificationOpened = messagingInstance.onNotificationOpenedApp(remoteMessage => {
            console.log('📱 Notification opened app from BACKGROUND:', remoteMessage);
            this.handleNotificationTap(remoteMessage);
        });

        // Check if app was opened from a notification (app was closed)
        // This should be called once when app starts
        // Note: Warning about deprecation is a false positive - method is correct
        (async () => {
            try {
                const remoteMessage = await messagingInstance.getInitialNotification();
                if (remoteMessage) {
                    console.log('📱 Notification opened app from QUIT state:', remoteMessage);
                    this.handleNotificationTap(remoteMessage);
                }
            } catch (error) {
                console.error('Error getting initial notification:', error);
            }
        })();

        // Store unsubscribe functions for cleanup if needed
        this.unsubscribeForeground = unsubscribeForeground;
        this.unsubscribeNotificationOpened = unsubscribeNotificationOpened;
    }

    /**
     * Handle notification tap - navigate to appropriate screen
     */
    handleNotificationTap(remoteMessage) {
        const data = remoteMessage.data || {};
        const entityType = data.entity_type;
        const entityId = data.entity_id;

        // Store notification data for navigation
        AsyncStorage.setItem('pendingNotification', JSON.stringify({
            entityType,
            entityId,
            data,
        }));

        // Emit event for navigation (will be handled in App.jsx)
        const AppEventEmitter = require('../utils/EventEmitter').default;
        AppEventEmitter.emit('notificationTapped', { entityType, entityId, data });
    }

    /**
     * Delete FCM token (on logout)
     */
    async deleteToken() {
        try {
            console.log('🗑️ Deleting FCM token...');
            // First try to delete from Firebase
            try {
                const messagingInstance = messaging();
                await messagingInstance.deleteToken();
            } catch (fbError) {
                console.warn('⚠️ Firebase deleteToken error (non-fatal):', fbError);
            }

            // Then clear from our local storage
            await AsyncStorage.removeItem('fcmToken');
            this.fcmToken = null;
            this.isInitialized = false; // Reset initialization state so we re-init on next login
            console.log('✅ FCM token deleted and state reset');
        } catch (error) {
            console.error('❌ Error deleting FCM token:', error);
        }
    }

    /**
     * Refresh FCM token
     */
    async refreshToken() {
        try {
            await messaging().deleteToken();
            await this.getFCMToken();
        } catch (error) {
            console.error('❌ Error refreshing FCM token:', error);
        }
    }
}

export default new FCMService();

