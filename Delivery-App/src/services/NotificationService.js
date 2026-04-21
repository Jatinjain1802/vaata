import PushNotification from 'react-native-push-notification';
import { Platform } from 'react-native';

class NotificationServiceClass {
    constructor() {
        this.isConfigured = false;
    }

    /**
     * Configure local notifications (for showing notifications when app is in foreground)
     */
    configure() {
        if (this.isConfigured) return;

        PushNotification.configure({
            onRegister: function (token) {
                console.log('Local Notification TOKEN:', token);
            },
            onNotification: function (notification) {
                console.log('Local NOTIFICATION:', notification);
                
                // Handle notification tap - emit event to navigate to notification screen
                if (notification.userInfo || notification.data) {
                    const data = notification.userInfo || notification.data || {};
                    const entityType = data.entity_type;
                    const entityId = data.entity_id;
                    
                    // Emit event for navigation (will be handled in App.jsx)
                    const AppEventEmitter = require('../utils/EventEmitter').default;
                    AppEventEmitter.emit('notificationTapped', { 
                        entityType, 
                        entityId, 
                        data 
                    });
                }
            },
            onRegistrationError: function (err) {
                console.error('Local Notification Error:', err.message, err);
            },
            permissions: {
                alert: true,
                badge: true,
                sound: true,
            },
            popInitialNotification: true,
            requestPermissions: Platform.OS === 'ios',
        });

        // Create notification channels for Android
        this.createChannels();
        this.isConfigured = true;
    }

    /**
     * Create notification channels for Android
     */
    createChannels() {
        const channels = [
            {
                channelId: 'default-channel-id',
                channelName: 'Default Channel',
                channelDescription: 'Default notification channel',
                playSound: true,
                soundName: 'default',
                importance: 4,
                vibrate: true,
            },
            {
                channelId: 'expense-channel',
                channelName: 'Expense Notifications',
                channelDescription: 'Notifications for expense approvals and rejections',
                playSound: true,
                soundName: 'default',
                importance: 4,
                vibrate: true,
            },
            {
                channelId: 'leave-channel',
                channelName: 'Leave Notifications',
                channelDescription: 'Notifications for leave approvals and rejections',
                playSound: true,
                soundName: 'default',
                importance: 4,
                vibrate: true,
            },
        ];

        channels.forEach(channel => {
            PushNotification.createChannel(channel, created =>
                console.log(`Channel ${channel.channelId} created: ${created}`)
            );
        });
    }

    /**
     * Show local notification
     */
    showLocalNotification({ title, message, data = {}, channelId = 'default-channel-id' }) {
        // Get notification color based on type
        const getNotificationColor = (type) => {
            switch (type) {
                case 'success':
                case 'stock_approved':
                    return '#10B981'; // Green
                case 'danger':
                case 'stock_rejected':
                    return '#EF4444'; // Red
                default:
                    return '#E06C0E'; // Orange
            }
        };

        PushNotification.localNotification({
            channelId,
            title: title || 'New Notification',
            message: message || 'You have a new notification',
            playSound: true,
            soundName: 'default',
            importance: 'high',
            vibrate: true,
            vibration: 300,
            priority: 'high',
            autoCancel: true,
            userInfo: data,
            // Add icons - matches PushNotificationService design
            largeIcon: 'ic_launcher', // Vaata logo
            smallIcon: 'ic_notification', // Small notification icon
            bigText: message || 'You have a new notification', // Expandable text
            color: getNotificationColor(data.type), // Notification accent color
            visibility: 'private',
        });
    }

    /**
     * Cancel all notifications
     */
    cancelAll() {
        PushNotification.cancelAllLocalNotifications();
    }

    /**
     * Cancel notification by ID
     */
    cancelNotification(id) {
        PushNotification.cancelLocalNotifications({ id });
    }
}

const NotificationService = new NotificationServiceClass();

export default NotificationService;

