/**
 * Test FCM Configuration
 * Run this file to test if FCM is properly configured
 * Usage: node utils/testFCM.js [employee_id] [fcm_token]
 */

const fcmService = require('../services/fcmService');
const Notification = require('../models/notification.model');

async function testFCM() {
    console.log('🧪 Testing FCM Configuration...\n');

    // Check if Firebase is initialized
    const admin = require('firebase-admin');
    if (admin.apps.length === 0) {
        console.error('❌ Firebase Admin is NOT initialized!');
        console.error('📝 Please configure Firebase service account first.');
        process.exit(1);
    }

    console.log('✅ Firebase Admin is initialized\n');

    // Get command line arguments
    const args = process.argv.slice(2);
    const employeeId = args[0];
    const fcmToken = args[1];

    if (!employeeId || !fcmToken) {
        console.log('📝 Usage: node utils/testFCM.js <employee_id> <fcm_token>');
        console.log('📝 Example: node utils/testFCM.js EMP001 abc123...\n');

        // Just check configuration
        console.log('✅ FCM Service is ready to send notifications');
        process.exit(0);
    }

    console.log(`📱 Testing with Employee ID: ${employeeId}`);
    console.log(`📱 FCM Token: ${fcmToken.substring(0, 20)}...\n`);

    try {
        // Save token
        console.log('1️⃣ Saving FCM token...');
        await Notification.saveFCMToken(employeeId, fcmToken, 'android');
        console.log('✅ Token saved\n');

        // Get tokens
        console.log('2️⃣ Retrieving FCM tokens...');
        const tokens = await Notification.getFCMTokens(employeeId);
        console.log(`✅ Found ${tokens.length} token(s)\n`);

        // Send test notification
        console.log('3️⃣ Sending test notification...');
        const result = await fcmService.sendMulticastNotification(
            tokens,
            {
                title: 'Test Notification',
                body: 'This is a test notification from FCM service',
            },
            {
                entity_type: 'test',
                entity_id: '123',
                type: 'info',
            }
        );

        console.log('\n📊 Result:');
        console.log(`   Success: ${result.success}`);
        console.log(`   Success Count: ${result.successCount || 0}`);
        console.log(`   Failure Count: ${result.failureCount || 0}`);

        if (result.error) {
            console.log(`   Error: ${result.error}`);
        }

        if (result.success) {
            console.log('\n✅ Test notification sent successfully!');
            console.log('📱 Check your mobile device for the notification.');
        } else {
            console.log('\n❌ Failed to send test notification');
            console.log('📝 Check server logs for more details');
        }
    } catch (error) {
        console.error('\n❌ Error during test:', error);
        console.error('Stack:', error.stack);
    }

    process.exit(0);
}

testFCM();

