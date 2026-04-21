import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, StatusBar, Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import Modal from 'react-native-modal';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

// TESTING VARIABLE: Set to 0.10 to test. Set to null for production.
const TEST_BATTERY_LEVEL = null;

const BatteryWarning = ({ children }) => {
    const [isModalVisible, setModalVisible] = useState(false);
    const [batteryLevel, setBatteryLevel] = useState(0);

    // Animation values
    const scaleValue = useRef(new Animated.Value(0)).current;
    const opacityValue = useRef(new Animated.Value(0)).current;

    // Pulse animation for the glow
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        if (isModalVisible) {
            // Entrance animation
            Animated.parallel([
                Animated.spring(scaleValue, {
                    toValue: 1,
                    friction: 6,
                    tension: 50,
                    useNativeDriver: true,
                }),
                Animated.timing(opacityValue, {
                    toValue: 1,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.loop(
                    Animated.sequence([
                        Animated.timing(pulseAnim, {
                            toValue: 1.2,
                            duration: 1500,
                            useNativeDriver: true,
                        }),
                        Animated.timing(pulseAnim, {
                            toValue: 1,
                            duration: 1500,
                            useNativeDriver: true,
                        }),
                    ])
                ),
            ]).start();
        } else {
            scaleValue.setValue(0);
            opacityValue.setValue(0);
            pulseAnim.setValue(1);
        }
    }, [isModalVisible]);

    const checkBattery = async () => {
        try {
            let level = await DeviceInfo.getBatteryLevel();
            // eslint-disable-next-line no-unused-vars
            let isCharging = await DeviceInfo.isBatteryCharging();

            // If testing variable is set, use it.
            if (TEST_BATTERY_LEVEL !== null) {
                level = TEST_BATTERY_LEVEL;
                // Note: We are using the REAL charging status here to test the auto-dismiss feature.
                // If you want to force the popup to appear even while charging, uncomment the line below:
                // isCharging = false; 
            }

            // Logic:
            // 1. If charging -> Dismiss popup immediately
            if (isCharging) {
                setModalVisible(false);
            }
            // 2. If NOT charging AND battery is low -> Show popup
            else if (level !== -1 && level < 0.20) {
                setBatteryLevel(Math.floor(level * 100));
                setModalVisible(true);
            }
        } catch (error) {
            console.log('Battery check error:', error);
        }
    };

    useEffect(() => {
        checkBattery();
        // Check every 1 minute
        const interval = setInterval(() => {
            checkBattery();
        }, 1 * 60 * 1000);

        return () => clearInterval(interval);
    }, []);

    return (
        <>
            {children}
            <Modal
                isVisible={isModalVisible}
                onBackdropPress={() => setModalVisible(false)}
                backdropOpacity={0.8}
                backdropColor="#000"
                animationIn="fadeIn"
                animationOut="fadeOut"
                useNativeDriver={true}
                style={styles.modal}
                statusBarTranslucent
            >
                <Animated.View
                    style={[
                        styles.card,
                        {
                            opacity: opacityValue,
                            transform: [{ scale: scaleValue }]
                        }
                    ]}
                >
                    {/* Top Decorative Line */}
                    <LinearGradient
                        colors={['#FF3B30', '#FF9500']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.gradientLine}
                    />

                    <View style={styles.cardContent}>

                        {/* Icon Group */}
                        <View style={styles.iconWrapper}>
                            {/* Pulsing Glow Background */}
                            <Animated.View style={[
                                styles.glowRing,
                                {
                                    transform: [{ scale: pulseAnim }],
                                    opacity: pulseAnim.interpolate({
                                        inputRange: [1, 1.2],
                                        outputRange: [0.3, 0]
                                    })
                                }
                            ]}
                            />
                            <View style={styles.iconCircle}>
                                <MaterialCommunityIcons name="battery-alert" size={36} color="#FF3B30" />
                            </View>
                        </View>

                        <Text style={styles.title}>Battery Critical</Text>

                        <View style={styles.percentageContainer}>
                            <Text style={styles.percentageText}>{batteryLevel}%</Text>
                            <Text style={styles.percentageLabel}>REMAINING</Text>
                        </View>

                        <Text style={styles.description}>
                            Tracking services may stop soon. Please plug in your charger to maintain connection.
                        </Text>

                        <TouchableOpacity
                            onPress={() => setModalVisible(false)}
                            activeOpacity={0.8}
                            style={{ width: '100%' }}
                        >
                            <LinearGradient
                                colors={['#E06C0E', '#F58836']} // App Theme Color
                                style={styles.button}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                            >
                                <Text style={styles.buttonText}>Dismiss</Text>
                            </LinearGradient>
                        </TouchableOpacity>

                    </View>
                </Animated.View>
            </Modal>
        </>
    );
};

const styles = StyleSheet.create({
    modal: {
        margin: 0,
        justifyContent: 'center',
        alignItems: 'center',
    },
    card: {
        width: '80%',
        maxWidth: 340,
        backgroundColor: '#fff',
        borderRadius: 28,
        overflow: 'hidden',
        elevation: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
    },
    gradientLine: {
        height: 4,
        width: '100%',
    },
    cardContent: {
        padding: 32,
        alignItems: 'center',
    },
    iconWrapper: {
        marginBottom: 20,
        justifyContent: 'center',
        alignItems: 'center',
        width: 80,
        height: 80,
    },
    iconCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#FFF5F5',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
    },
    glowRing: {
        position: 'absolute',
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#FF3B30',
        zIndex: 1,
    },
    title: {
        fontSize: 20,
        fontWeight: '800',
        color: '#000',
        marginBottom: 8,
        letterSpacing: 0.5,
    },
    percentageContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginBottom: 16,
        gap: 6,
    },
    percentageText: {
        fontSize: 32,
        fontWeight: '900',
        color: '#FF3B30',
        includeFontPadding: false,
    },
    percentageLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: '#8E8E93',
        letterSpacing: 1,
    },
    description: {
        fontSize: 15,
        color: '#636366',
        textAlign: 'center',
        marginBottom: 28,
        lineHeight: 22,
        fontWeight: '500',
    },
    button: {
        paddingVertical: 16,
        borderRadius: 14,
        width: '100%',
        alignItems: 'center',
    },
    buttonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
    },
});

export default BatteryWarning;
