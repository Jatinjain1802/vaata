import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Image,
    TouchableOpacity,
    SafeAreaView,
    StatusBar,
    Dimensions,
    Animated,
    Platform,
    PixelRatio
} from 'react-native';
import { CommonActions } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');

// Responsive utility
const scale = width / 375;
const normalize = (size) => {
    const newSize = size * scale;
    if (Platform.OS === 'ios') {
        return Math.round(PixelRatio.roundToNearestPixel(newSize));
    } else {
        // Android sometimes scales a bit larger, so deduct slightly
        return Math.round(PixelRatio.roundToNearestPixel(newSize)) - 1;
    }
};

const SLIDES = [
    {
        id: 1,
        image: require('../../Images/second.webp'),
        title: 'The best app for shipping & delivery in this century',
        subtitle: 'Efficiency and speed at your fingertips.'
    },
    {
        id: 2,
        image: require('../../Images/2247717.webp'),
        title: 'You are our priority.\nShipping fast, easy and safe',
        subtitle: 'We ensure your goods arrive safely and on time.'
    },
    {
        id: 3,
        image: require('../../Images/29.webp'),
        title: 'Welcome to VAATA\nand enjoy our service',
        subtitle: 'Let’s get started with your journey.'
    }
];

const ContentScreen = ({ navigation }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const fadeAnim = useRef(new Animated.Value(0)).current;

    const handleLogin = async () => {
        // Mark onboarding as seen
        await AsyncStorage.setItem('hasLaunched', 'true');

        // Reset the navigation state to prevent going back
        navigation.dispatch(
            CommonActions.reset({
                index: 0,
                routes: [{ name: 'Login' }],
            })
        );
    };

    useEffect(() => {
        // Fade in
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
        }).start();

        return () => {
            fadeAnim.stopAnimation();
        };
    }, [currentIndex]);

    const currentSlide = SLIDES[currentIndex];

    const handleManualNext = () => {
        // Allow user to manually skip ahead
        if (currentIndex < SLIDES.length - 1) {
            setCurrentIndex(prev => prev + 1);
            fadeAnim.setValue(0);
        } else {
            handleLogin();
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#fff" />

            {/* Main Content */}
            <Animated.View style={[styles.contentWrapper, { opacity: fadeAnim }]}>
                <View style={styles.imageContainer}>
                    <Image
                        source={currentSlide.image}
                        style={styles.image}
                        resizeMode="contain"
                    />
                </View>

                <View style={styles.textContainer}>
                    <Text style={styles.title}>
                        {currentSlide.title}
                    </Text>
                </View>
            </Animated.View>

            {/* Bottom Controls */}
            <View style={styles.bottomControls}>
                <View style={styles.dotsContainer}>
                    {SLIDES.map((_, index) => (
                        <View
                            key={index}
                            style={[
                                styles.dot,
                                currentIndex === index ? styles.activeDot : styles.inactiveDot
                            ]}
                        />
                    ))}
                </View>

                <TouchableOpacity
                    style={styles.button}
                    onPress={handleManualNext}
                    activeOpacity={0.8}
                >
                    <Text style={styles.buttonText}>
                        {currentIndex === SLIDES.length - 1 ? 'Get Started' : 'Next'}
                    </Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        width: '100%',
        paddingHorizontal: width * 0.05,
        paddingTop: Platform.OS === 'android' ? 20 : 0, // Extra top padding for Android
        alignItems: 'flex-end',
        zIndex: 10,
    },
    skipButton: {
        padding: 8,
    },
    skipText: {
        color: '#888',
        fontSize: normalize(15),
        fontWeight: '600',
    },
    contentWrapper: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: width * 0.06,
        justifyContent: 'center', // Center vertically
        marginTop: -height * 0.05, // Slightly shift up to balance visual weight
    },
    imageContainer: {
        width: '100%',
        height: height * 0.42, // Dynamic height based on screen height
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: height * 0.03,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    textContainer: {
        alignItems: 'center',
        width: '100%',
        // Minimum height to prevents jumps, based on font scale
        minHeight: normalize(100),
    },
    title: {
        fontSize: normalize(24),
        fontWeight: '700',
        textAlign: 'center',
        color: '#1A1A1A',
        lineHeight: normalize(32),
        marginBottom: normalize(10),
    },
    description: {
        fontSize: normalize(15),
        color: '#666',
        textAlign: 'center',
        lineHeight: normalize(22),
    },
    bottomControls: {
        paddingHorizontal: width * 0.06,
        paddingBottom: height * 0.05, // Responsive bottom padding
        width: '100%',
        alignItems: 'center',
    },
    dotsContainer: {
        flexDirection: 'row',
        marginBottom: height * 0.03,
        gap: 8,
    },
    dot: {
        borderRadius: 5,
        height: 8,
    },
    activeDot: {
        width: 24,
        backgroundColor: '#E06C0E',
    },
    inactiveDot: {
        width: 8,
        backgroundColor: '#DDDDDD',
    },
    button: {
        backgroundColor: '#E06C0E',
        width: '100%',
        paddingVertical: height * 0.02, // Responsive padding
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#E06C0E',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    buttonText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: normalize(17),
        letterSpacing: 0.5,
    },
});

export default ContentScreen;
