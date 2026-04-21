import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Animated,
  TouchableWithoutFeedback,
  ScrollView,
  Image,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import LogoutConfirmationModal from './LogoutConfirmationModal';

export default function DrawerModal({ visible, onClose }) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const DRAWER_WIDTH = 260;
  const drawerAnimation = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const [currentRoute, setCurrentRoute] = useState('Home'); // Default to Home
  const [logoutVisible, setLogoutVisible] = useState(false);

  // Get current route name safely
  useEffect(() => {
    const getCurrentRoute = () => {
      try {
        const state = navigation.getState();
        if (!state) return 'Home'; // Default to Home if state is not available

        const route = state.routes[state.index];
        if (route.state) {
          // Handle nested navigators (like MainTabs)
          const nestedRoute = route.state.routes[route.state.index];
          // If we're on MainTabs but nested route is not detected, default to Home
          if (route.name === 'MainTabs' && !nestedRoute?.name) {
            return 'Home';
          }
          return nestedRoute?.name || route.name;
        }
        // If we're on MainTabs but no nested state, default to Home
        if (route.name === 'MainTabs') {
          return 'Home';
        }
        return route.name;
      } catch (error) {
        console.log('Error getting navigation state:', error);
        return 'Home'; // Default to Home on error
      }
    };

    // Get initial route
    setCurrentRoute(getCurrentRoute());

    // Listen to navigation state changes
    const unsubscribe = navigation.addListener('state', () => {
      setCurrentRoute(getCurrentRoute());
    });

    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    if (visible) {
      Animated.timing(drawerAnimation, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(drawerAnimation, {
        toValue: -DRAWER_WIDTH,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  const closeDrawer = () => {
    Animated.timing(drawerAnimation, {
      toValue: -DRAWER_WIDTH,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
  };

  const handleNavigation = (screen, params = {}) => {
    closeDrawer();
    setTimeout(() => {
      if (screen === 'MainTabs') {
        navigation.navigate('MainTabs', params);
      } else {
        navigation.navigate(screen, params);
      }
    }, 250);
  };

  const handleLogout = () => {
    setLogoutVisible(true);
  };

  const handleLogoutClose = () => {
    setLogoutVisible(false);
    closeDrawer();
  };

  // Helper function to check if a route is active
  const isActive = (screenName) => {
    // If currentRoute is null, default to Home being active
    if (!currentRoute) {
      return screenName === 'Home';
    }
    return currentRoute === screenName;
  };

  return (
    <>
      <Modal
        transparent
        visible={visible}
        animationType="fade"
        onRequestClose={closeDrawer}>
        <View style={styles.drawerOverlay}>
          <TouchableWithoutFeedback onPress={closeDrawer}>
            <View style={styles.drawerBackdrop} />
          </TouchableWithoutFeedback>
          <Animated.View
            style={[
              styles.drawerContainer,
              { transform: [{ translateX: drawerAnimation }] },
            ]}>
            <Image
              source={require('../../Images/Vaata_logo.webp')}
              style={styles.drawerLogo}
              resizeMode="contain"
            />
            <View style={styles.divider2} />
            <ScrollView style={styles.drawerContent} showsVerticalScrollIndicator={false}>
              <TouchableOpacity
                style={[
                  styles.drawerItem,
                  isActive('Home') && styles.drawerItemActive,
                ]}
                onPress={() => handleNavigation('MainTabs', { screen: 'Home' })}>
                <Icon
                  name={isActive('Home') ? 'home' : 'home-outline'}
                  size={22}
                  color={isActive('Home') ? '#E06C0E' : '#666'}
                />
                <Text
                  style={[
                    styles.drawerItemText,
                    isActive('Home') && styles.drawerItemTextActive,
                  ]}>
                  {t('home.title')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.drawerItem,
                  isActive('Product Catalog') && styles.drawerItemActive,
                ]}
                onPress={() => handleNavigation('MainTabs', { screen: 'Product Catalog' })}>
                <Icon
                  name={isActive('Product Catalog') ? 'cube' : 'cube-outline'}
                  size={22}
                  color={isActive('Product Catalog') ? '#E06C0E' : '#666'}
                />
                <Text
                  style={[
                    styles.drawerItemText,
                    isActive('Product Catalog') && styles.drawerItemTextActive,
                  ]}>
                  {t('ProductCatalog.title')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.drawerItem,
                  isActive('Reports') && styles.drawerItemActive,
                ]}
                onPress={() => handleNavigation('MainTabs', { screen: 'Reports' })}>
                <Icon
                  name={isActive('Reports') ? 'document-text' : 'document-text-outline'}
                  size={22}
                  color={isActive('Reports') ? '#E06C0E' : '#666'}
                />
                <Text
                  style={[
                    styles.drawerItemText,
                    isActive('Reports') && styles.drawerItemTextActive,
                  ]}>
                  {t('reports.title')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.drawerItem,
                  isActive('Profile') && styles.drawerItemActive,
                ]}
                onPress={() => handleNavigation('MainTabs', { screen: 'Profile' })}>
                <Icon
                  name={isActive('Profile') ? 'person' : 'person-outline'}
                  size={22}
                  color={isActive('Profile') ? '#E06C0E' : '#666'}
                />
                <Text
                  style={[
                    styles.drawerItemText,
                    isActive('Profile') && styles.drawerItemTextActive,
                  ]}>
                  {t('profile.profile')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.drawerItem,
                  isActive('Orders') && styles.drawerItemActive,
                ]}
                onPress={() => handleNavigation('Orders')}>
                <Icon
                  name={isActive('Orders') ? 'receipt' : 'receipt-outline'}
                  size={22}
                  color={isActive('Orders') ? '#E06C0E' : '#666'}
                />
                <Text
                  style={[
                    styles.drawerItemText,
                    isActive('Orders') && styles.drawerItemTextActive,
                  ]}>
                  {t('drawer.orders')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.drawerItem,
                  isActive('ExpenseClaims') && styles.drawerItemActive,
                ]}
                onPress={() => handleNavigation('ExpenseClaims')}>
                <Icon
                  name={isActive('ExpenseClaims') ? 'wallet' : 'wallet-outline'}
                  size={22}
                  color={isActive('ExpenseClaims') ? '#E06C0E' : '#666'}
                />
                <Text
                  style={[
                    styles.drawerItemText,
                    isActive('ExpenseClaims') && styles.drawerItemTextActive,
                  ]}>
                  {t('home.expense')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.drawerItem,
                  isActive('AttendaceScreen') && styles.drawerItemActive,
                ]}
                onPress={() => handleNavigation('AttendaceScreen')}>
                <Icon
                  name={isActive('AttendaceScreen') ? 'calendar' : 'calendar-outline'}
                  size={22}
                  color={isActive('AttendaceScreen') ? '#E06C0E' : '#666'}
                />
                <Text
                  style={[
                    styles.drawerItemText,
                    isActive('AttendaceScreen') && styles.drawerItemTextActive,
                  ]}>
                  {t('home.attendance')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.drawerItem,
                  isActive('MarketingCollaterals') && styles.drawerItemActive,
                ]}
                onPress={() => handleNavigation('MarketingCollaterals')}>
                <Icon
                  name={isActive('MarketingCollaterals') ? 'megaphone' : 'megaphone-outline'}
                  size={22}
                  color={isActive('MarketingCollaterals') ? '#E06C0E' : '#666'}
                />
                <Text
                  style={[
                    styles.drawerItemText,
                    isActive('MarketingCollaterals') && styles.drawerItemTextActive,
                  ]}>
                  {t('drawer.marketingCollaterals')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.drawerItem,
                  isActive('StockScreens') && styles.drawerItemActive,
                ]}
                onPress={() => handleNavigation('StockScreens')}>
                <Icon
                  name={isActive('StockScreens') ? 'archive' : 'archive-outline'}
                  size={22}
                  color={isActive('StockScreens') ? '#E06C0E' : '#666'}
                />
                <Text
                  style={[
                    styles.drawerItemText,
                    isActive('StockScreens') && styles.drawerItemTextActive,
                  ]}>
                  {t('drawer.stockManagement')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.drawerItem,
                  isActive('SalesTarget') && styles.drawerItemActive,
                ]}
                onPress={() => handleNavigation('SalesTarget')}>
                <Icon
                  name={isActive('SalesTarget') ? 'trending-up' : 'trending-up-outline'}
                  size={22}
                  color={isActive('SalesTarget') ? '#E06C0E' : '#666'}
                />
                <Text
                  style={[
                    styles.drawerItemText,
                    isActive('SalesTarget') && styles.drawerItemTextActive,
                  ]}>
                  {t('drawer.salesTarget')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.drawerItem,
                  isActive('HelpCenterScreen') && styles.drawerItemActive,
                ]}
                onPress={() => handleNavigation('HelpCenterScreen')}>
                <Icon
                  name={isActive('HelpCenterScreen') ? 'help-circle' : 'help-circle-outline'}
                  size={22}
                  color={isActive('HelpCenterScreen') ? '#E06C0E' : '#666'}
                />
                <Text
                  style={[
                    styles.drawerItemText,
                    isActive('HelpCenterScreen') && styles.drawerItemTextActive,
                  ]}>
                  {t('profile.HelpCenter')}
                </Text>
              </TouchableOpacity>
            </ScrollView>
            <View style={styles.drawerFooter}>
              <TouchableOpacity
                style={styles.logoutButton}
                onPress={handleLogout}>

                <Text style={styles.logoutButtonText}>
                  {t('profile.logout')}
                </Text>
                <Icon name="log-out-outline" size={22} color="#fff" />
              </TouchableOpacity>
              <View style={styles.divider} />
              <Text style={styles.copyrightText}>
                © {new Date().getFullYear()} {t('common.copyright')}
              </Text>
            </View>
          </Animated.View>
        </View>
      </Modal>

      <LogoutConfirmationModal
        visible={logoutVisible}
        onClose={handleLogoutClose}
      />
    </>
  );
}

const styles = StyleSheet.create({
  drawerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
    justifyContent: 'flex-start',
  },
  drawerBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  drawerContainer: {
    width: 260,
    height: '100%',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  drawerLogo: {
    width: 160,
    height: 100,
    alignSelf: 'center',
  },
  drawerContent: {
    flex: 1,
    paddingTop: 10,
  },
  divider2: {
    width: '100%',
    height: 1,
    backgroundColor: '#E0E0E0',
    marginBottom: 12,
    marginTop: -10,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginVertical: 3,
    backgroundColor: 'transparent',
  },
  drawerItemActive: {
    backgroundColor: '#FFF2E8',
    borderLeftWidth: 3,
    borderLeftColor: '#E06C0E',
  },
  drawerItemText: {
    fontSize: 15,
    color: '#666',
    marginLeft: 15,
    fontWeight: '500',
  },
  drawerItemTextActive: {
    color: '#E06C0E',
    fontWeight: '600',
  },
  drawerFooter: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 20,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 10,
    width: '100%',
    justifyContent: 'center',
    backgroundColor: '#E06C0E',
  },
  logoutButtonText: {
    fontSize: 15,
    color: '#fff',
    marginRight: 15,
    fontWeight: '600',
  },
  divider: {
    width: '100%',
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

