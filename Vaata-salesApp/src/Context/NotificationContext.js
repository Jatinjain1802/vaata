
import React, { createContext, useState, useEffect, useContext, useRef } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API, BASE_URL } from '../Config/api';
import { Platform, AppState } from 'react-native';
import FCMService from '../services/FCMService';
import NotificationService from '../services/NotificationService';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [currentUserId, setCurrentUserId] = useState(null);
    const appStateRef = useRef(AppState.currentState);

    // Initialize FCM and Local Notifications
    useEffect(() => {
        const initializeNotifications = async () => {
            try {
                // Configure local notifications (for foreground display)
                NotificationService.configure();

                // Initialize FCM (handles background/quit state)
                await FCMService.initialize();

                console.log('✅ Notifications initialized successfully');
            } catch (error) {
                console.error('❌ Error initializing notifications:', error);
            }
        };

        initializeNotifications();
    }, []);

    // Track app state to prevent duplicate notifications
    useEffect(() => {
        const subscription = AppState.addEventListener('change', nextAppState => {
            appStateRef.current = nextAppState;
            console.log('📱 App state changed:', nextAppState);
        });

        return () => {
            subscription?.remove();
        };
    }, []);

    // Initial load from storage
    useEffect(() => {
        const loadUser = async () => {
            try {
                const storedId = await AsyncStorage.getItem('userId');
                if (storedId) setCurrentUserId(storedId);
            } catch (e) {
                console.error("Failed to load user ID in context", e);
            }
        };
        loadUser();
    }, []);

    const fetchNotifications = async (id) => {
        try {
            if (!id) return;

            const res = await axios.get(API.GET_DEVICE_NOTIFICATIONS(id));

            // Paranoid filtering: Ensure we only keep notifications for this user
            const validNotifications = res.data.filter(n => String(n.employee_id) === String(id));

            setNotifications(validNotifications);

            // Effective unread count
            const count = validNotifications.filter(n => n.is_read === false || n.is_read === 0).length;
            setUnreadCount(count);

        } catch (error) {
            console.error("Error fetching notifications context:", error);
        }
    };

    const markAllAsRead = async () => {
        try {
            if (!currentUserId) return;

            await axios.put(API.MARK_ALL_DEVICE_NOTIFICATIONS_READ(currentUserId));

            // Optimistically update
            setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
            setUnreadCount(0);
        } catch (error) {
            console.error("Error marking all as read:", error);
        }
    };

    // Public methods to update user context
    const loginUser = async (id) => {
        setCurrentUserId(id);
        // Important: Re-initialize and sync token when user logs in
        // This handles cases where user logs in from a previously logged-out state
        try {
            console.log('👤 User logged in, syncing FCM token...');
            // Force fetch/refresh token to ensure server has valid mapping
            await FCMService.getFCMToken();
        } catch (error) {
            console.error('Error syncing FCM token on login:', error);
        }
    };

    const logoutUser = async () => {
        setCurrentUserId(null);
        setNotifications([]);
        setUnreadCount(0);
        // Delete FCM token on logout
        try {
            await FCMService.deleteToken();
        } catch (error) {
            console.error('Error deleting FCM token on logout:', error);
        }
    };

    // Socket Effect
    useEffect(() => {
        let socket;

        const setupSocket = async () => {
            if (currentUserId) {
                console.log("✅ Setting up notification socket for user:", currentUserId);
                // Initial fetch
                fetchNotifications(currentUserId);

                socket = io(BASE_URL);

                socket.on('connect', () => {
                    console.log('✅ Socket connected successfully');
                });

                socket.on('disconnect', () => {
                    console.log('❌ Socket disconnected');
                });

                const eventName = `device_notification_${currentUserId}`;
                console.log(`📡 Listening for socket event: ${eventName}`);

                socket.on(eventName, (data) => {
                    console.log("📱 ========== NOTIFICATION RECEIVED ==========");
                    console.log("📱 Full notification data:", JSON.stringify(data, null, 2));

                    // Strict check: Ensure the notification is meant for this user
                    if (data.employee_id && String(data.employee_id) !== String(currentUserId)) {
                        console.log("⚠️ Ignoring notification for different user:", data.employee_id);
                        return;
                    }

                    // Only show local notification when app is in FOREGROUND (active state)
                    // When app is in background, FCM will handle the notification automatically
                    // This prevents duplicate notifications
                    const isAppActive = appStateRef.current === 'active';

                    if (isAppActive) {
                        // App is in foreground - show local notification
                        try {
                            console.log("🔔 Showing local notification (app in foreground)...");
                            NotificationService.showLocalNotification({
                                title: data.title || 'New Notification',
                                message: data.message || 'You have a new notification',
                                data: {
                                    id: data.id,
                                    entity_type: data.entity_type,
                                    entity_id: data.entity_id,
                                },
                            });
                            console.log('✅ Local notification shown successfully!');
                        } catch (error) {
                            console.error('❌ Error showing local notification:', error);
                        }
                    } else {
                        // App is in background - FCM will handle notification
                        // Don't show local notification to avoid duplicates
                        console.log("📱 App is in background - FCM will handle notification, skipping local notification");
                    }

                    fetchNotifications(currentUserId);
                    console.log("📱 ========================================");
                });
            } else {
                console.log("⚠️ No user ID, clearing notifications");
                setNotifications([]);
                setUnreadCount(0);
            }
        };

        setupSocket();

        return () => {
            if (socket) socket.disconnect();
        }
    }, [currentUserId]);

    return (
        <NotificationContext.Provider value={{ notifications, unreadCount, fetchNotifications, markAllAsRead, loginUser, logoutUser }}>
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotification = () => useContext(NotificationContext);
