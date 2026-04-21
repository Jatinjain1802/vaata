import PushNotification from 'react-native-push-notification';
import { Platform } from 'react-native';

class PushNotificationService {
    constructor() {
        this.isInitialized = false;
    }

    initialize = () => {
        if (this.isInitialized) return;

        this.configure();
        this.createDefaultChannels();
        this.isInitialized = true;
        console.log('PushNotificationService initialized');
    };

    configure = () => {
        PushNotification.configure({
            // (optional) Called when Token is generated (iOS and Android)
            onRegister: function (token) {
                console.log('TOKEN:', token);
            },

            // (required) Called when a remote or local notification is opened or received
            onNotification: function (notification) {
                console.log('NOTIFICATION:', notification);

                // You can handle notification tap here
                // notification.finish(PushNotificationIOS.FetchResult.NoData);
            },

            // (optional) Called when the user fails to register for remote notifications
            onRegistrationError: function (err) {
                console.error(err.message, err);
            },

            // IOS ONLY (optional): default: all - Permissions to register.
            permissions: {
                alert: true,
                badge: true,
                sound: true,
            },

            // Should the initial notification be popped automatically
            popInitialNotification: true,

            /**
             * (optional) default: true
             * - Specified if permissions (ios) and token (android and ios) will requested or not,
             * - if not, you must call PushNotificationsHandler.requestPermissions() later
             */
            requestPermissions: Platform.OS === 'ios',
        });
    };

    createDefaultChannels = () => {
        PushNotification.createChannel(
            {
                channelId: 'default-channel-id',
                channelName: 'Default Channel',
                channelDescription: 'A default channel for notifications',
                playSound: true,
                soundName: 'default',
                importance: 4,
                vibrate: true,
            },
            (created) => console.log(`Default channel created: ${created}`)
        );

        PushNotification.createChannel(
            {
                channelId: 'stock-channel-id',
                channelName: 'Stock Notifications',
                channelDescription: 'Notifications for stock requests',
                playSound: true,
                soundName: 'default',
                importance: 4,
                vibrate: true,
            },
            (created) => console.log(`Stock channel created: ${created}`)
        );

        PushNotification.createChannel(
            {
                channelId: 'expense-channel-id',
                channelName: 'Expense Notifications',
                channelDescription: 'Notifications for expense claims',
                playSound: true,
                soundName: 'default',
                importance: 4,
                vibrate: true,
            },
            (created) => console.log(`Expense channel created: ${created}`)
        );

        PushNotification.createChannel(
            {
                channelId: 'collateral-channel-id',
                channelName: 'Collateral Notifications',
                channelDescription: 'Notifications for marketing collaterals',
                playSound: true,
                soundName: 'default',
                importance: 4,
                vibrate: true,
            },
            (created) => console.log(`Collateral channel created: ${created}`)
        );

        PushNotification.createChannel(
            {
                channelId: 'target-channel-id',
                channelName: 'Target Notifications',
                channelDescription: 'Notifications for sales targets',
                playSound: true,
                soundName: 'default',
                importance: 4,
                vibrate: true,
            },
            (created) => console.log(`Target channel created: ${created}`)
        );
    };

    // Get the appropriate channel ID based on notification type
    getChannelId = (entityType) => {
        switch (entityType) {
            case 'stock':
                return 'stock-channel-id';
            case 'expense':
                return 'expense-channel-id';
            case 'collateral':
                return 'collateral-channel-id';
            case 'target':
                return 'target-channel-id';
            default:
                return 'default-channel-id';
        }
    };

    // Show a local notification
    showNotification = (notification) => {
        // Initialize if not already done
        if (!this.isInitialized) {
            this.initialize();
        }

        const channelId = this.getChannelId(notification.entity_type);

        PushNotification.localNotification({
            /* Android Only Properties */
            channelId: channelId,
            ticker: notification.title,
            autoCancel: true,
            largeIcon: 'ic_launcher',
            smallIcon: 'ic_notification',
            bigText: notification.message,
            subText: 'Tap to view details',
            color: this.getColorForType(notification.type),
            vibrate: true,
            vibration: 300,
            priority: 'high',
            visibility: 'private',
            importance: 'high',

            /* iOS and Android properties */
            title: notification.title,
            message: notification.message,
            playSound: true,
            soundName: 'default',
            number: 1,

            /* User info for handling tap */
            userInfo: {
                id: notification.id,
                entity_type: notification.entity_type,
                entity_id: notification.entity_id,
            },
        });
    };

    // Get color based on notification type
    getColorForType = (type) => {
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

    // Cancel all local notifications
    cancelAllLocalNotifications = () => {
        PushNotification.cancelAllLocalNotifications();
    };

    // Request permissions (mainly for iOS)
    requestPermissions = () => {
        PushNotification.requestPermissions();
    };

    // Check notification permission status
    checkPermissions = (callback) => {
        PushNotification.checkPermissions(callback);
    };
}

export default new PushNotificationService();

