import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Dimensions,
  StatusBar,
  Platform,
  PixelRatio
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

const { width, height } = Dimensions.get('window');

// Responsive utility
const scale = width / 375; // Base width of standard iPhone
const normalize = (size) => {
  const newSize = size * scale;
  if (Platform.OS === 'ios') {
    return Math.round(PixelRatio.roundToNearestPixel(newSize));
  } else {
    return Math.round(PixelRatio.roundToNearestPixel(newSize)) - 2;
  }
};

const WelcomeScreen = () => {
  const navigation = useNavigation();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('ContentScreen');
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <ImageBackground
        source={require('../../Images/WescareTower.webp')}
        style={styles.backgroundImage}
        resizeMode="stretch"
      >
        <View style={styles.overlay}>
          <Text style={styles.welcomeText}>
            Welcome to <Text style={styles.wave}>👋</Text>
          </Text>
          <Text style={styles.title}>VAATA ERP</Text>
          <Text style={styles.subtitle}>
            The best app for shipping and delivery{'\n'}in this century
          </Text>
        </View>
      </ImageBackground>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  backgroundImage: {
    height: '100%',
    width: '100%',
    justifyContent: 'flex-end', // Aligns content to bottom
    alignItems: 'center',
  },
  overlay: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    width: '100%',
    // Responsive Padding
    paddingVertical: height * 0.04,
    paddingHorizontal: width * 0.05,
    alignItems: 'flex-start',
    paddingBottom: height * 0.08, // Extra bottom padding for safe area/aesthetics
  },
  welcomeText: {
    fontSize: normalize(28),
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: height * 0.01,
  },
  wave: {
    fontSize: normalize(28),
  },
  title: {
    fontSize: normalize(52), // Slightly smaller than 60 to fit smaller screens
    fontWeight: 'bold',
    color: '#f97316',
    marginBottom: height * 0.015,
  },
  subtitle: {
    fontSize: normalize(16),
    color: '#fff',
    lineHeight: normalize(22),
    fontWeight: '600',
    opacity: 0.9,
  },
});

export default WelcomeScreen;
