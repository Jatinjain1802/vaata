const admin = require('firebase-admin');
const path = require('path');

// Initialize Firebase Admin SDK
let isInitialized = false;

const initializeFirebase = () => {
    if (isInitialized) {
        return;
    }

    try {
        // Check if Firebase Admin is already initialized
        if (admin.apps.length === 0) {
            // For production, use service account key from environment variable or file
            // You need to download service account key from Firebase Console
            // and place it in the server directory or use environment variable
            
            const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || 
                path.join(__dirname, '../config/firebase-service-account.json');
            
            // Try to initialize with service account file
            try {
                const serviceAccount = require(serviceAccountPath);
                admin.initializeApp({
                    credential: admin.credential.cert(serviceAccount),
                });
                console.log('✅ Firebase Admin initialized with service account file');
            } catch (error) {
                // If file doesn't exist, try with environment variable
                if (process.env.FIREBASE_SERVICE_ACCOUNT) {
                    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
                    admin.initializeApp({
                        credential: admin.credential.cert(serviceAccount),
                    });
                    console.log('✅ Firebase Admin initialized with environment variable');
                } else {
                    console.error('❌ Firebase service account not found. Please configure FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT');
                    console.error('📝 To get service account:');
                    console.error('   1. Go to Firebase Console > Project Settings > Service Accounts');
                    console.error('   2. Click "Generate New Private Key"');
                    console.error('   3. Save the JSON file and set FIREBASE_SERVICE_ACCOUNT_PATH');
                }
            }
        }
        
        isInitialized = true;
    } catch (error) {
        console.error('❌ Error initializing Firebase Admin:', error);
    }
};

// Initialize on module load
initializeFirebase();

/**
 * Send FCM notification to a single device
 * @param {string} fcmToken - FCM token of the device
 * @param {object} notification - Notification data
 * @param {object} data - Additional data payload
 */
const sendNotification = async (fcmToken, notification, data = {}) => {
    if (!isInitialized || admin.apps.length === 0) {
        console.error('❌ Firebase Admin not initialized. Cannot send FCM notification.');
        return { success: false, error: 'Firebase not initialized' };
    }

    if (!fcmToken) {
        console.error('❌ FCM token is required');
        return { success: false, error: 'FCM token required' };
    }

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

    const message = {
        token: fcmToken,
        notification: {
            title: notification.title || 'New Notification',
            body: notification.body || notification.message || 'You have a new notification',
        },
        data: {
            ...data,
            // Convert all values to strings (FCM requirement)
            entity_type: String(data.entity_type || ''),
            entity_id: String(data.entity_id || ''),
            notification_id: String(data.notification_id || ''),
        },
        android: {
            priority: 'high',
            notification: {
                channelId: 'default-channel-id',
                sound: 'default',
                priority: 'high',
                // Add icon (small icon) - matches local notification design
                icon: 'ic_notification',
                // Add color - matches local notification design
                color: getNotificationColor(data.type || notification.type),
                // Add visibility - matches local notification
                visibility: 'private',
                // Note: Android automatically uses app's launcher icon (ic_launcher) as large icon
                // Android also automatically expands notifications with long text
            },
        },
        apns: {
            payload: {
                aps: {
                    sound: 'default',
                    badge: 1,
                },
            },
        },
    };

    try {
        const response = await admin.messaging().send(message);
        console.log('✅ FCM notification sent successfully:', response);
        return { success: true, messageId: response };
    } catch (error) {
        console.error('❌ Error sending FCM notification:', error);
        
        // Handle invalid token
        if (error.code === 'messaging/invalid-registration-token' || 
            error.code === 'messaging/registration-token-not-registered') {
            console.log('⚠️ Invalid or unregistered FCM token, should be removed from database');
            return { success: false, error: 'Invalid token', shouldRemove: true };
        }
        
        return { success: false, error: error.message };
    }
};

/**
 * Send FCM notification to multiple devices
 * @param {Array<string>} fcmTokens - Array of FCM tokens
 * @param {object} notification - Notification data
 * @param {object} data - Additional data payload
 */
const sendMulticastNotification = async (fcmTokens, notification, data = {}) => {
    if (!isInitialized || admin.apps.length === 0) {
        console.error('❌ Firebase Admin not initialized. Cannot send FCM notification.');
        return { success: false, error: 'Firebase not initialized' };
    }

    if (!fcmTokens || fcmTokens.length === 0) {
        console.error('❌ FCM tokens array is required');
        return { success: false, error: 'FCM tokens required' };
    }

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

    const message = {
        tokens: fcmTokens,
        notification: {
            title: notification.title || 'New Notification',
            body: notification.body || notification.message || 'You have a new notification',
        },
        data: {
            ...data,
            entity_type: String(data.entity_type || ''),
            entity_id: String(data.entity_id || ''),
            notification_id: String(data.notification_id || ''),
        },
        android: {
            priority: 'high',
            notification: {
                channelId: 'default-channel-id',
                sound: 'default',
                priority: 'high',
                // Add icon (small icon) - matches local notification design
                icon: 'ic_notification',
                // Add color - matches local notification design
                color: getNotificationColor(data.type || notification.type),
                // Add visibility - matches local notification
                visibility: 'private',
                // Note: Android automatically uses app's launcher icon (ic_launcher) as large icon
                // Android also automatically expands notifications with long text
            },
        },
        apns: {
            payload: {
                aps: {
                    sound: 'default',
                    badge: 1,
                },
            },
        },
    };

    try {
        console.log(`📤 [FCM] Sending notification to ${fcmTokens.length} device(s)`);
        console.log(`📤 [FCM] Notification title: ${message.notification.title}`);
        console.log(`📤 [FCM] Notification body: ${message.notification.body}`);
        
        // Check if sendMulticast is available (Firebase Admin SDK v9+)
        const messaging = admin.messaging();
        let response;
        let successCount = 0;
        let failureCount = 0;
        const invalidTokens = [];

        if (typeof messaging.sendMulticast === 'function') {
            // Use sendMulticast if available (newer SDK)
            console.log('📤 [FCM] Using sendMulticast method');
            response = await messaging.sendMulticast(message);
            successCount = response.successCount;
            failureCount = response.failureCount;
            
            // Handle invalid tokens
            if (response.failureCount > 0) {
                response.responses.forEach((resp, idx) => {
                    if (!resp.success) {
                        console.error(`❌ [FCM] Failed to send to token ${idx}:`, resp.error?.code, resp.error?.message);
                        if (resp.error?.code === 'messaging/invalid-registration-token' ||
                            resp.error?.code === 'messaging/registration-token-not-registered') {
                            invalidTokens.push(fcmTokens[idx]);
                        }
                    }
                });
            }
        } else {
            // Fallback: Send individual notifications (for older SDK versions)
            console.log('📤 [FCM] Using individual send method (sendMulticast not available)');
            const sendPromises = fcmTokens.map(async (token, idx) => {
                try {
                    const singleMessage = {
                        token: token,
                        notification: message.notification,
                        data: message.data,
                        android: message.android,
                        apns: message.apns,
                    };
                    await messaging.send(singleMessage);
                    successCount++;
                    return { success: true, token };
                } catch (error) {
                    failureCount++;
                    console.error(`❌ [FCM] Failed to send to token ${idx}:`, error.code, error.message);
                    if (error.code === 'messaging/invalid-registration-token' ||
                        error.code === 'messaging/registration-token-not-registered') {
                        invalidTokens.push(token);
                    }
                    return { success: false, token, error };
                }
            });
            
            await Promise.all(sendPromises);
        }
        
        console.log(`✅ [FCM] Notifications sent: ${successCount} successful, ${failureCount} failed`);
        
        if (invalidTokens.length > 0) {
            console.log(`⚠️ [FCM] Invalid tokens found: ${invalidTokens.length}`);
        }
        
        return { 
            success: true, 
            successCount: successCount,
            failureCount: failureCount,
            invalidTokens: invalidTokens.length > 0 ? invalidTokens : undefined
        };
    } catch (error) {
        console.error('❌ [FCM] Error sending notification:', error);
        console.error('❌ [FCM] Error details:', {
            code: error.code,
            message: error.message,
            stack: error.stack
        });
        return { success: false, error: error.message, code: error.code };
    }
};

module.exports = {
    sendNotification,
    sendMulticastNotification,
    initializeFirebase,
};

