import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Image,
  TouchableOpacity,
  BackHandler,
  Platform,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { useTranslation } from 'react-i18next';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const InternetCheck = ({ children }) => {
  const [isConnected, setIsConnected] = useState(true);
  const [isChecking, setIsChecking] = useState(true);
  const { t } = useTranslation();

  const handleExitApp = () => {
    if (Platform.OS === 'android') {
      BackHandler.exitApp();
    }
  };

  useEffect(() => {
    // Initial check
    const checkConnection = async () => {
      const state = await NetInfo.fetch();
      setIsConnected(state.isConnected && state.isInternetReachable);
      setIsChecking(false);
    };

    checkConnection();

    // Subscribe to network state updates
    const unsubscribe = NetInfo.addEventListener(state => {
      const connected = state.isConnected && state.isInternetReachable;
      setIsConnected(connected);
      if (connected) {
        setIsChecking(false);
      }
    });

    // Cleanup subscription on unmount
    return () => {
      unsubscribe();
    };
  }, []);

  // Show loading while checking initial connection
  if (isChecking) {
    return (
      <View style={styles.container}>
        <Image source={require('../../Images/Vaata_logo.webp')} style={styles.logo} />
        <ActivityIndicator size="large" color="#E06C0E" />
        <Text style={styles.checkingText}>{t('internetCheck.checking')}</Text>
      </View>
    );
  }

  // Show offline screen if no internet
  if (!isConnected) {
    return (
      <View style={styles.container}>
        <Image source={require('../../Images/Vaata_logo.webp')} style={styles.logo} />
        <View style={styles.offlineContainer}>
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons name="wifi-off" size={50} color="#E06C0E" />
          </View>
          <Text style={styles.titleOops}>{t('internetCheck.oops')}</Text>
          <Text style={styles.title}>{t('internetCheck.noConnection')}</Text>
          <Text style={styles.message}>
            {t('internetCheck.message')}
          </Text>
          <Text style={styles.subMessage}>
            {t('internetCheck.subMessage')}
          </Text>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#E06C0E" />
            <Text style={styles.waitingText}>{t('internetCheck.waiting')}</Text>
          </View>
        </View>
        <View style={styles.footerContainer}>
          <View style={styles.divider} />
          <Text style={styles.copyrightText}>
            © {new Date().getFullYear()} {t('common.copyright')}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.exitButton}
          onPress={handleExitApp}
        >

          <Text style={styles.exitButtonText}>{t('internetCheck.exitApp')}</Text>
          <MaterialCommunityIcons name="exit-to-app" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    );
  }

  // Render children when connected
  return children;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 30,
  },
  offlineContainer: {
    alignItems: 'center',
    padding: 30,
    width: '90%',
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FFF2E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  logo: {
    width: 180,
    height: 80,
    marginBottom: 40,
    alignSelf: 'center',
  },
  titleOops: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#E06C0E',
    marginBottom: 8,
    textAlign: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#E06C0E',
    marginBottom: 15,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 24,
    paddingHorizontal: 10,
  },
  subMessage: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 20,
    fontStyle: 'italic',
    paddingHorizontal: 10,
  },
  loadingContainer: {
    marginTop: 30,
    alignItems: 'center',
  },
  waitingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#999',
  },
  checkingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#666',
  },
  exitButton: {
    marginHorizontal: 10,
    position: 'absolute',
    bottom: 65,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E06C0E',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 20,
    gap: 8,
  },
  exitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  footerContainer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  divider: {
    width: '80%',
    height: 1,
    backgroundColor: '#E0E0E0',
    marginBottom: 12,
  },
  copyrightText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
});

export default InternetCheck;


