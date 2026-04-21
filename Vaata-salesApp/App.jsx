import { useState, useEffect, useRef } from 'react';
import { StatusBar, AppState, Platform } from 'react-native';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ActivityIndicator,
  Animated,
  Easing,
  TouchableOpacity,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast, { BaseToast } from 'react-native-toast-message';
import { HeaderBackButton } from '@react-navigation/elements';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Profile from './src/Screens/ProfileScreens/ProfileMainScreen';
import Home from './src/Screens/HomeScreens/Home';
import Reports from './src/Screens/ReportsScreens/ReportsScreen';
import ReportDetailScreen from './src/Screens/ReportsScreens/ReportDetailScreen';
import RecentHistory from './src/Components/RecentHistory';
import LoginScreen from './src/Screens/AuthScreens/LoginScreen';
import EditProfile from './src/Screens/ProfileScreens/EditProfile';
import LanguageSelection from './src/Screens/ProfileScreens/LanguageSelection';
import SecurityScreen from './src/Screens/ProfileScreens/SecurityScreen';
import Forgotpassword from './src/Screens/AuthScreens/Forgotpassword';
import OtpScreen from './src/Screens/AuthScreens/OtpScreen';
import NewPassword from './src/Screens/AuthScreens/NewPassword';

import WelcomeScreen from './src/Screens/SplashScreens/WelcomeScreen';
import ContentScreen from './src/Screens/SplashScreens/ContentScreen';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Bandage from 'react-native-vector-icons/SimpleLineIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import NotificationTwo from './src/Screens/NotificationScreen/NotificationTwo';
import DayPlan from './src/Screens/DayPlan/DayPlan';
import ShopDetailScreen from './src/Screens/DayPlan/ShopDetailScreen';
import ViewRouteMapScreen from './src/Screens/DayPlan/ViewRouteMapScreen';
import RequestHistoryScreen from './src/Screens/DayPlan/RequestHistoryScreen';
import HelpCenterScreen from './src/Screens/HelpCenterScreens/HelpCenterScreen';
import PrivacyScreen from './src/Screens/ProfileScreens/PrivacyScreen';
import ReportAnIssue from './src/Screens/ProfileScreens/ReportAnIssue';
import PreviousReports from './src/Screens/ProfileScreens/PreviousReports';
import TrackPerformance from './src/Screens/ProfileScreens/TrackPerformance';
import VerifyScreen from './src/Screens/AuthScreens/VerifyScreen';
import ExpenseClaims from './src/Screens/ExpenseClaims/ExpenseClaims';
import './src/utils/i18n';
import { useTranslation } from 'react-i18next';
import Attendances from './src/Screens/AttendanceScreens/Attendances';
import Stock from './src/Screens/StockScreens/Stock';
import { getUserInfo } from './src/utils/getUserInfo';
import DrawerModal from './src/Components/Common/DrawerModal';
import InternetCheck from './src/Components/Common/InternetCheck';
import LocationPermissionGuard from './src/Components/Common/LocationPermissionGuard';
import BatteryWarning from './src/Components/Common/BatteryWarning';
import ErrorBoundary from './src/Components/Common/ErrorBoundary';
import { DrawerProvider } from './src/Context/DrawerContext';
import { NotificationProvider, useNotification } from './src/Context/NotificationContext';
import { CartProvider } from './src/Context/CartContext';
import { requestAllPermissions } from './src/utils/permissionService';
import Forms from './src/Screens/FormsScreens/Forms';
import LiveTrackingEmitter from './src/Components/Common/LiveTrackingEmitter';
import { setupAxiosInterceptors } from './src/utils/axiosInterceptor';
import { isTokenExpired, performAutoLogout } from './src/utils/authUtils';
import PaymentCollections from './src/Screens/FormsScreens/PaymentCollections';
import PaymentDetailScreen from './src/Screens/FormsScreens/PaymentDetailScreen';
import LeadsGeneration from './src/Screens/FormsScreens/LeadsGeneration';
import LeadDetailScreen from './src/Screens/FormsScreens/LeadDetailScreen';
import MarketingCollaterals from './src/Screens/FormsScreens/MarketingCollaterals';
import ProductCatalog from './src/Screens/ProductScreens/ProductCatalog';
import ProductDetail from './src/Screens/ProductScreens/ProductDetail';
import CartScreen from './src/Screens/ProductScreens/CartScreen';

import Orders from './src/Screens/OrdersScreens/Orders';
import SalesTarget from './src/Screens/HomeScreens/SalesTarget';
import CustomerRegistration from './src/Screens/FormsScreens/CustomerRegistration';
import CustomerDetailScreen from './src/Screens/FormsScreens/CustomerDetailScreen';
import OrderDetailScreen from './src/Screens/OrdersScreens/OrderDetailScreen';
import OrderReportScreen from './src/Screens/ReportsScreens/OrderReport/OrderReportScreen';
import LeadsReportScreen from './src/Screens/ReportsScreens/LeadsReport/LeadsReportScreen';
import AttendanceReportScreen from './src/Screens/ReportsScreens/AttendanceReport/AttendanceReportScreen';
import ExpenseReportScreen from './src/Screens/ReportsScreens/ExpenseReport/ExpenseReportScreen';
import StockReportScreen from './src/Screens/ReportsScreens/StockReport/StockReportScreen';
import PaymentReportScreen from './src/Screens/ReportsScreens/PaymentReport/PaymentReportScreen';
import DayPlanReportScreen from './src/Screens/ReportsScreens/DayPlanReport/DayPlanReportScreen';
import PerformanceReportScreen from './src/Screens/ReportsScreens/PerformanceReport/PerformanceReportScreen';
import DemoProductHandover from './src/Screens/FormsScreens/DemoProductHandover';
import DemoHandoverReportScreen from './src/Screens/ReportsScreens/DemoHandoverReport/DemoHandoverReportScreen';
import MarketingCollateralReportScreen from './src/Screens/ReportsScreens/MarketingCollateralReport/MarketingCollateralReportScreen';
import CustomerRegistrationReportScreen from './src/Screens/ReportsScreens/CustomerRegistrationReport/CustomerRegistrationReportScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();


function AppContent({ navigationRef, user, setIsDrawerOpen, isDrawerOpen, toggleDrawer, isFirstLaunch, children }) {
  const { logoutUser, loginUser } = useNotification();

  useEffect(() => {
    setupAxiosInterceptors(navigationRef, logoutUser);
    console.log('✅ [APP] Axios interceptors setup complete');
  }, []);


  useEffect(() => {
    const checkTokenExpiration = async () => {
      try {
        const token = await AsyncStorage.getItem('authToken');

        if (token && isTokenExpired(token)) {
          console.log('⚠️ [APP] Token expired detected in periodic check');
          await performAutoLogout(navigationRef, logoutUser);
        }
      } catch (error) {
        console.error('Error checking token expiration:', error);
      }
    };

    const interval = setInterval(checkTokenExpiration, 5 * 60 * 1000); // 5 minutes periodic check

    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState === 'active') {
        await checkTokenExpiration();
      }
    });


    checkTokenExpiration();

    return () => {
      clearInterval(interval);
      subscription?.remove();
    };
  }, [logoutUser]);
  // Sync user login with Notification Context to ensure FCM token is synced
  useEffect(() => {
    if (user && user.id && user.id !== 'N/A') {
      loginUser(user.id);
    }
  }, [user.id, loginUser]);

  return children;
}

const toastConfig = {
  success: props => (
    <BaseToast
      {...props}
      style={{
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#E06C0E',
        borderRadius: 10,
        elevation: 5,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 4,
        alignSelf: 'flex-end',
        marginRight: 10,
        width: 220,
      }}
      contentContainerStyle={{ paddingHorizontal: 15 }}
      text1Style={{
        fontSize: 16,
        fontWeight: 'bold',
        color: '#E06C0E',
      }}
      text2Style={{
        fontSize: 14,
        color: '#333',
      }}
    />
  ),

  conflict: props => <ConflictToast {...props} />,
};

const ConflictToast = ({ text1, text2 }) => {
  const slideAnim = useRef(new Animated.Value(300)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 450,
        easing: Easing.out(Easing.exp),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={{
        transform: [{ translateX: slideAnim }],
        opacity: fadeAnim,
        backgroundColor: '#fff',
        borderLeftWidth: 6,
        borderLeftColor: '#E06C0E',
        padding: 12,
        borderRadius: 14,
        marginVertical: 6,
        marginHorizontal: 10,
        alignSelf: 'flex-end',
        width: 280,
        elevation: 8,
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        flexDirection: 'row',
        alignItems: 'center',
      }}>
      <View
        style={{
          backgroundColor: '#F8F1E8',
          padding: 8,
          borderRadius: 30,
          marginRight: 10,
        }}>
        <Text style={{ fontSize: 20 }}>⚠️</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#E06C0E', fontWeight: '700', fontSize: 15 }}>
          {text1}
        </Text>
        {text2 ? (
          <Text
            style={{
              color: '#444',
              marginTop: 3,
              fontSize: 13,
              lineHeight: 18,
            }}>
            {text2}
          </Text>
        ) : null}
      </View>
    </Animated.View>
  );
};

function MyTabs({ navigation, user, openDrawer, isDrawerOpen, toggleDrawer }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const createDrawerHeaderButton = () => (
    <TouchableOpacity
      onPress={toggleDrawer}
      style={{ padding: 4, marginLeft: 15 }}>
      <Ionicons name={isDrawerOpen ? "close" : "menu"} size={24} color="#000" />
    </TouchableOpacity>
  );

  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => {
        let label;
        if (route.name === 'Home') label = t('home.title');
        else if (route.name === 'Product Catalog') label = t('ProductCatalog.title');
        else if (route.name === 'Reports') label = t('reports.title');
        else if (route.name === 'Profile') label = t('profile.profile');

        return {
          tabBarActiveTintColor: '#E06C0E',
          tabBarInactiveTintColor: '#555',
          tabBarStyle: {
            height: Platform.OS === 'android' ? 70 : 60 + insets.bottom,
            paddingBottom: Platform.OS === 'android' ? 12 : insets.bottom,
            paddingTop: 10,
            backgroundColor: '#fff',
            borderTopWidth: 1,
            borderTopColor: '#eee',
            elevation: 10,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.1,
            shadowRadius: 3,
          },
          tabBarLabel: ({ focused, color }) => (
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={{
                fontSize: 10,
                color: color,
                fontWeight: focused ? 'bold' : 'normal',
                marginBottom: Platform.OS === 'android' ? 0 : 0,
                paddingHorizontal: 2,
              }}>
              {label}
            </Text>
          ),
          tabBarIcon: ({ color }) => {
            const iconSize = 22;
            if (route.name === 'Home') {
              return <Feather name="home" size={iconSize} color={color} />;
            } else if (route.name === 'Product Catalog') {
              return (
                <MaterialCommunityIcons
                  name="shopping-outline"
                  size={iconSize}
                  color={color}
                />
              );
            } else if (route.name === 'Reports') {
              return (
                <Feather
                  name="file-text"
                  size={iconSize}
                  color={color}
                />
              );
            } else if (route.name === 'Profile') {
              return (
                <MaterialCommunityIcons
                  name="account-outline"
                  size={iconSize}
                  color={color}
                />
              );
            }
          },
        };
      }}>
      <Tab.Screen name="Home" component={Home} options={{ headerShown: false }} />
      <Tab.Screen
        name="Product Catalog"
        component={ProductCatalog}
        options={{
          headerShown: true,
          headerTitle: t('ProductCatalog.title'),
          headerLeft: createDrawerHeaderButton,
          headerTitleAlign: 'center',
        }}
      />
      <Tab.Screen
        name="Reports"
        component={Reports}
        options={{
          headerTitle: t('reports.title'),
          headerLeft: createDrawerHeaderButton,
          headerTitleAlign: 'center',
        }}
      />
      <Tab.Screen
        name="Profile"
        options={{
          headerLeft: createDrawerHeaderButton,
          headerTitle: () => (
            <View
              style={{
                width: '100%',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingHorizontal: 10,
              }}>
              <View
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Bandage name="badge" size={15} color="#000" />
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#000' }}>
                  {user.id}
                </Text>
              </View>
              <View style={styles.roleBadge}>
                <Text style={styles.roleText}>{user.role}</Text>
              </View>
            </View>
          ),
        }}
        children={props => <Profile {...props} navigation={navigation} />}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  const [isFirstLaunch, setIsFirstLaunch] = useState(null);
  const { t } = useTranslation();
  const [user, setUser] = useState({
    name: 'Guest',
    email: 'guest@example.com',
    role: 'Visitor',
    id: null,
  });
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const navigationRef = useRef(null);
  useEffect(() => {
    const EventEmitter = require('./src/utils/EventEmitter').default;

    const handleNotificationTap = async ({ entityType, entityId }) => {
      if (!navigationRef.current) return;

      // Check if user is logged in
      const authToken = await AsyncStorage.getItem('authToken');

      // We can also check current user state if needed, but authToken is a quick check
      // For robustness, verify we are not on Login/Welcome screens in navigation state if possible,
      // but authToken check is the standard "is logged in" verify.

      if (authToken) {
        console.log('📱 Logged in user tapped notification - Navigate to Notifications');
        navigationRef.current.navigate('NotificationTwo');
      } else {
        console.log('🚫 Guest/Logged-out user tapped notification - Ignoring navigation');
        // Optional: You could navigate to Login here if you wanted
        // navigationRef.current.navigate('Login');
      }
    };

    EventEmitter.on('notificationTapped', handleNotificationTap);

    return () => {
      EventEmitter.removeListener('notificationTapped', handleNotificationTap);
    };
  }, []);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await getUserInfo();
        if (userData && userData.id !== 'N/A' && userData.id !== null) {
          setUser(userData);
          console.log('✅ [APP] User loaded:', userData.id);
        } else {
          setUser({
            name: 'Guest',
            email: 'guest@example.com',
            role: 'Visitor',
            id: null,
          });
        }
      } catch (error) {
        console.log('Error fetching user data:', error);
      }
    };
    loadUser();
  }, []);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState === 'active') {
        // Reload user data when app becomes active (after login or app resume)
        try {
          const authToken = await AsyncStorage.getItem('authToken');
          const userData = await getUserInfo();

          // Only update if we have a valid token and user data
          if (authToken && userData && userData.id !== 'N/A' && userData.id !== null) {
            // Only update if user ID changed (to avoid unnecessary re-renders)
            if (user.id !== userData.id) {
              setUser(userData);
              console.log('✅ [APP] User state updated after app became active:', userData.id);
            }
          } else if (!authToken) {
            // If no token, reset to guest
            if (user.id !== null) {
              setUser({
                name: 'Guest',
                email: 'guest@example.com',
                role: 'Visitor',
                id: null,
              });
              console.log('🔄 [APP] No auth token - reset to guest');
            }
          }
        } catch (error) {
          console.log('Error reloading user data:', error);
        }
      }
    });

    return () => subscription?.remove();
  }, [user.id]);

  // Also reload user when navigation container is ready and state changes
  useEffect(() => {
    if (!navigationRef.current) return;

    const unsubscribe = navigationRef.current.addListener('state', async (e) => {
      // Check if we're navigating to MainTabs (which happens after login)
      const state = e.data?.state;
      const routes = state?.routes;
      const currentRoute = routes?.[routes.length - 1];

      if (currentRoute?.name === 'MainTabs') {
        // User just logged in and navigated to MainTabs - reload user data
        try {
          const authToken = await AsyncStorage.getItem('authToken');
          const userData = await getUserInfo();

          if (authToken && userData && userData.id !== 'N/A' && userData.id !== null) {
            if (user.id !== userData.id) {
              setUser(userData);
              console.log('✅ [APP] User state updated after login navigation:', userData.id);
            }
          }
        } catch (error) {
          console.log('Error reloading user data after navigation:', error);
        }
      }
    });

    return unsubscribe;
  }, [user.id]);

  useEffect(() => {
    const checkFirstLaunch = async () => {
      try {
        // Date-based Storage Cleanup Logic (24 Hours)
        const currentDate = new Date().toDateString();
        const lastCleanupDate = await AsyncStorage.getItem('lastCleanupDate');

        if (lastCleanupDate !== currentDate) {
          console.log(`🧹 [APP] Date change detected (Last: ${lastCleanupDate}, Current: ${currentDate}). Performing daily cleanup...`);

          const allKeys = await AsyncStorage.getAllKeys();
          // Keep 'hasLaunched' and login preferences for "Remember Me"
          const keysToKeep = [
            'hasLaunched',
            'lastCleanupDate',
            'rememberMe',
            'savedEmail',
            'savedPassword'
          ];
          const keysToRemove = allKeys.filter(key => !keysToKeep.includes(key));

          if (keysToRemove.length > 0) {
            await AsyncStorage.multiRemove(keysToRemove);
            console.log('🧹 [APP] Cleared keys:', keysToRemove);
          }

          // Update the last cleanup date to today
          await AsyncStorage.setItem('lastCleanupDate', currentDate);
        }

        const hasLaunched = await AsyncStorage.getItem('hasLaunched');

        if (hasLaunched === null) {
          // First launch - request all permissions
          console.log('🚀 [APP] First launch detected - requesting all permissions...');
          await requestAllPermissions();
          // Show onboarding
          setIsFirstLaunch(true);
        } else {
          // Already launched before -> Go to Login
          setIsFirstLaunch(false);
        }

      } catch (err) {
        console.log('Error checking first launch:', err);
        setIsFirstLaunch(false);
      }
    };

    checkFirstLaunch();
  }, []);

  // Helper function to create headerRight button for drawer
  const createDrawerHeaderButton = () => (
    <TouchableOpacity
      onPress={() => setIsDrawerOpen(!isDrawerOpen)}
      style={{ padding: 4 }}>
      <Ionicons name={isDrawerOpen ? "close" : "menu"} size={24} color="#000" />
    </TouchableOpacity>
  );

  const createBackHeaderButton = (navigation) => (
    <TouchableOpacity
      onPress={() => navigation.goBack()}
      style={{ padding: 4, marginLeft: 0 }}>
      <Ionicons name="arrow-back" size={24} color="#000" />
    </TouchableOpacity>
  );

  if (isFirstLaunch === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#E06C0E" />
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <SafeAreaView
          style={{ flex: 1, backgroundColor: '#fff' }}
          edges={['bottom']}>
          <StatusBar barStyle="dark-content" backgroundColor="#fff" />
          <InternetCheck>
            <BatteryWarning>
              <LocationPermissionGuard>
                <DrawerProvider openDrawer={() => setIsDrawerOpen(true)}>
                  <CartProvider>
                    <NotificationProvider userId={user.id}>
                      <AppContent
                        navigationRef={navigationRef}
                        user={user}
                        setIsDrawerOpen={setIsDrawerOpen}
                        isDrawerOpen={isDrawerOpen}
                        toggleDrawer={() => setIsDrawerOpen(!isDrawerOpen)}
                        isFirstLaunch={isFirstLaunch}
                      >
                        <LiveTrackingEmitter user={user} />
                        <NavigationContainer ref={navigationRef}>
                          <Stack.Navigator
                            initialRouteName={isFirstLaunch ? 'WelcomeScreen' : 'Login'}>
                            <Stack.Screen
                              name="WelcomeScreen"
                              component={WelcomeScreen}
                              options={{ headerShown: false }}
                            />

                            <Stack.Screen
                              name="ContentScreen"
                              component={ContentScreen}
                              options={{ headerShown: false }}
                            />



                            <Stack.Screen
                              name="Login"
                              component={LoginScreen}
                              options={{
                                headerShown: true,
                                headerBackVisible: false,
                                title: '',
                                headerLeft: () => (
                                  <Image
                                    source={require('./src/Images/Vaata_logo.webp')}
                                    style={{ width: 80, height: 60, marginLeft: 0 }}
                                    resizeMode="contain"
                                  />
                                ),
                              }}
                            />

                            <Stack.Screen
                              name="Forgotpassword"
                              component={Forgotpassword}
                              options={({ navigation }) => ({
                                title: t('forgotPassword.title'),
                                headerTintColor: 'black',
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: null,
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 18,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                              })}
                            />
                            <Stack.Screen
                              name="Otp"
                              component={OtpScreen}
                              options={({ navigation }) => ({
                                title: t('forgotPassword.title'),
                                headerTintColor: 'black',
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: null,
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 16,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                              })}
                            />

                            <Stack.Screen
                              name="Verify"
                              component={VerifyScreen}
                              options={({ navigation }) => ({
                                title: t('verify.verify'),
                                headerTintColor: 'black',
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 16,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                              })}
                            />
                            <Stack.Screen
                              name="NewPassword"
                              component={NewPassword}
                              options={({ navigation }) => ({
                                title: t('newPassword.title'),
                                headerTintColor: 'black',
                                headerBackTitleVisible: false,
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 16,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                                headerLeft: () => (
                                  <TouchableOpacity
                                    onPress={() => navigation.navigate('Login')}
                                    style={{ padding: 0, marginLeft: 0 }}>
                                    <Ionicons name="arrow-back" size={24} color="#000" />
                                  </TouchableOpacity>
                                ),
                              })}
                            />

                            <Stack.Screen
                              name="Forms"
                              component={Forms}
                              options={({ navigation }) => ({
                                title: t('forms.title'),
                                headerShown: true,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                            />
                            <Stack.Screen
                              name="PaymentCollections"
                              component={PaymentCollections}
                              options={({ navigation }) => ({
                                title: t('paymentCollections.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 18,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                              })}
                            />
                            <Stack.Screen
                              name="LeadsGeneration"
                              component={LeadsGeneration}
                              options={({ navigation }) => ({
                                title: t('leadsGeneration.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 18,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                              })}
                            />

                            <Stack.Screen
                              name="CustomerRegistration"
                              component={CustomerRegistration}
                              options={({ navigation }) => ({
                                title: t('customerManagement.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 18,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                              })}
                            />

                            <Stack.Screen
                              name="CustomerDetail"
                              component={CustomerDetailScreen}
                              options={({ navigation }) => ({
                                title: t('customerDetails.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 18,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                              })}
                            />

                            <Stack.Screen
                              name="NotificationTwo"
                              component={NotificationTwo}
                              options={({ navigation }) => ({
                                title: t('notifications.title'),
                                headerTintColor: 'black',
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 16,
                                  fontWeight: '500',
                                  color: '#101010',
                                },

                                headerRight: () => (
                                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    {createDrawerHeaderButton()}
                                  </View>
                                ),
                              })}
                            />

                            {/* Main Tabs */}
                            <Stack.Screen name="MainTabs" options={{ headerShown: false }}>
                              {props => <MyTabs {...props} user={user} openDrawer={() => setIsDrawerOpen(true)} isDrawerOpen={isDrawerOpen} toggleDrawer={() => setIsDrawerOpen(!isDrawerOpen)} />}
                            </Stack.Screen>

                            {/* Other Screens */}
                            <Stack.Screen
                              name="RecentHistory"
                              component={RecentHistory}
                              options={({ navigation }) => ({
                                title: t('activities.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 17,
                                  fontWeight: '300',
                                },
                                headerRight: () => (
                                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    {createDrawerHeaderButton()}
                                  </View>
                                ),
                              })}
                            />

                            <Stack.Screen
                              name="HelpCenterScreen"
                              component={HelpCenterScreen}
                              options={({ navigation }) => ({
                                title: t('helpCenter.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 16,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                              })}
                            />

                            <Stack.Screen
                              name="Edit Profile"
                              options={({ navigation }) => ({
                                title: t('profile.editProfile'),
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                              component={EditProfile}
                            />

                            <Stack.Screen
                              name="Security"
                              options={({ navigation }) => ({
                                title: t('profile.security'),
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                              component={SecurityScreen}
                            />
                            <Stack.Screen
                              name="Language"
                              options={({ navigation }) => ({
                                title: t('profile.language'),
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                              component={LanguageSelection}
                            />
                            <Stack.Screen
                              name="Privacy"
                              options={({ navigation }) => ({
                                title: t('profile.privacyPolicy'),
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                              component={PrivacyScreen}
                            />
                            <Stack.Screen
                              name="ReportAnIssue"
                              options={({ navigation }) => ({
                                title: t('profile.ReportAnIssue'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                              })}
                              component={ReportAnIssue}
                            />

                            <Stack.Screen
                              name="PreviousReports"
                              options={({ navigation }) => ({
                                title: t('reports.previousReports.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                              })}
                              component={PreviousReports}
                            />

                            <Stack.Screen
                              name="TrackPerformance"
                              options={({ navigation }) => ({
                                title: t('trackPerformanceScreen.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: { fontSize: 18, fontWeight: '600', color: '#000' },
                              })}
                              component={TrackPerformance}
                            />

                            <Stack.Screen
                              name="ExpenseClaims"
                              options={({ navigation }) => ({
                                title: t('home.expense'),
                                headerLeft: () => <HeaderBackButton tintColor="black" onPress={() => navigation.goBack()} />,
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                              component={ExpenseClaims}
                            />

                            <Stack.Screen
                              name="AttendaceScreen"
                              options={({ navigation }) => ({
                                title: t('home.attendance'),
                                headerLeft: () => <HeaderBackButton tintColor="black" onPress={() => navigation.goBack()} />,
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                              component={Attendances}
                            />

                            <Stack.Screen
                              name="Orders"
                              options={({ navigation }) => ({
                                title: t('orders.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => <HeaderBackButton tintColor="black" onPress={() => navigation.goBack()} />,
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 18,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                              })}
                              component={Orders}
                            />

                            <Stack.Screen
                              name="OrderDetail"
                              component={OrderDetailScreen}
                              options={({ navigation }) => ({
                                title: t('orders.details.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => <HeaderBackButton tintColor="black" onPress={() => navigation.goBack()} />,
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 18,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                              })}
                            />

                            <Stack.Screen
                              name="MarketingCollaterals"
                              options={({ navigation }) => ({
                                title: t('marketingCollaterals.title'),
                                headerLeft: () => <HeaderBackButton tintColor="black" onPress={() => navigation.goBack()} />,
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                              component={MarketingCollaterals}
                            />

                            <Stack.Screen
                              name="ProductCatalog"
                              options={({ navigation }) => ({
                                title: t('ProductCatalog.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => <HeaderBackButton tintColor="black" onPress={() => navigation.goBack()} />,
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                              component={ProductCatalog}
                            />

                            <Stack.Screen
                              name="ProductDetail"
                              options={({ navigation }) => ({
                                title: t('productScreens.detail.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => <HeaderBackButton tintColor="black" onPress={() => navigation.goBack()} />,
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 18,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                              })}
                              component={ProductDetail}
                            />

                            <Stack.Screen
                              name="Cart"
                              options={({ navigation }) => ({
                                title: t('productScreens.cart.screenTitle'),
                                headerBackTitleVisible: false,
                                headerLeft: () => <HeaderBackButton tintColor="black" onPress={() => navigation.goBack()} />,
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                              component={CartScreen}
                            />

                            <Stack.Screen
                              name="ShopDetail"
                              options={({ navigation }) => ({
                                title: t('dayplan.shopDetails'),
                                headerBackTitleVisible: false,
                                headerLeft: () => <HeaderBackButton tintColor="black" onPress={() => navigation.goBack()} />,
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                              component={ShopDetailScreen}
                            />

                            <Stack.Screen
                              name="ViewRouteMap"
                              options={({ navigation }) => ({
                                title: t('dayplan.routeMap'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                              component={ViewRouteMapScreen}
                            />

                            <Stack.Screen
                              name="StockScreens"
                              options={({ navigation }) => ({
                                title: t('stockManagement.stocksOnHand'),
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                              children={props => <Stock {...props} user={user} />}
                            />

                            <Stack.Screen
                              name="ReportDetail"
                              component={ReportDetailScreen}
                              options={({ navigation }) => ({
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 18,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                              })}
                            />

                            <Stack.Screen
                              name="LeadDetail"
                              component={LeadDetailScreen}
                              options={({ navigation }) => ({
                                title: t('leads.detail.leadDetails'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 18,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                              })}
                            />

                            <Stack.Screen
                              name="PaymentDetail"
                              component={PaymentDetailScreen}
                              options={({ navigation }) => ({
                                title: t('paymentDetails.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: {
                                  fontSize: 18,
                                  fontWeight: '600',
                                  color: '#000',
                                },
                              })}
                            />

                            <Stack.Screen
                              name="SalesTarget"
                              component={SalesTarget}
                              options={({ navigation }) => ({
                                title: t('home.salesTarget'),
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                            />
                            <Stack.Screen
                              name="DayPlan"
                              component={DayPlan}
                              options={({ navigation }) => ({
                                title: t('dayplan.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                            />
                            <Stack.Screen
                              name="RequestHistory"
                              component={RequestHistoryScreen}
                              options={({ navigation }) => ({
                                title: t('dayplan.requestHistory'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                              })}
                            />
                            <Stack.Screen
                              name="OrderReport"
                              component={OrderReportScreen}
                              options={({ navigation }) => ({
                                title: t('reports.orderReport.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: { fontSize: 18, fontWeight: '600', color: '#000' },
                              })}
                            />

                            <Stack.Screen
                              name="LeadsReport"
                              component={LeadsReportScreen}
                              options={({ navigation }) => ({
                                title: t('reports.leadsReport.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: { fontSize: 18, fontWeight: '600', color: '#000' },
                              })}
                            />

                            <Stack.Screen
                              name="AttendanceReport"
                              component={AttendanceReportScreen}
                              options={({ navigation }) => ({
                                title: t('reports.attendanceReport.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: { fontSize: 18, fontWeight: '600', color: '#000' },
                              })}
                            />

                            <Stack.Screen
                              name="ExpenseReport"
                              component={ExpenseReportScreen}
                              options={({ navigation }) => ({
                                title: t('reports.expenseReport.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: { fontSize: 18, fontWeight: '600', color: '#000' },
                              })}
                            />

                            <Stack.Screen
                              name="StockReport"
                              component={StockReportScreen}
                              options={({ navigation }) => ({
                                title: t('reports.stockReport.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: { fontSize: 18, fontWeight: '600', color: '#000' },
                              })}
                            />

                            <Stack.Screen
                              name="DemoProductHandover"
                              component={DemoProductHandover}
                              options={({ navigation }) => ({
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                title: t('forms.cards.demoProductHandover.title'),
                                headerTitleStyle: { fontSize: 18, fontWeight: '600', color: '#000' },
                              })}
                            />
                            <Stack.Screen
                              name="DemoHandoverReport"
                              component={DemoHandoverReportScreen}
                              options={({ navigation }) => ({
                                title: t('reports.demoProductHandoverReport.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: { fontSize: 18, fontWeight: '600', color: '#000' },
                              })}
                            />
                            <Stack.Screen
                              name="MarketingCollateralReport"
                              component={MarketingCollateralReportScreen}
                              options={({ navigation }) => ({
                                title: t('reports.marketingCollateralReport.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: { fontSize: 18, fontWeight: '600', color: '#000' },
                              })}
                            />

                            <Stack.Screen
                              name="PaymentReport"
                              component={PaymentReportScreen}
                              options={({ navigation }) => ({
                                title: t('reports.paymentReport.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: { fontSize: 18, fontWeight: '600', color: '#000' },
                              })}
                            />
                            <Stack.Screen
                              name="DayPlanReport"
                              component={DayPlanReportScreen}
                              options={({ navigation }) => ({
                                title: t('reports.dayPlanReport.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: { fontSize: 18, fontWeight: '600', color: '#000' },
                              })}
                            />

                            <Stack.Screen
                              name="PerformanceReport"
                              component={PerformanceReportScreen}
                              options={({ navigation }) => ({
                                title: t('reports.performanceReport.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: { fontSize: 18, fontWeight: '600', color: '#000' },
                              })}
                            />

                            <Stack.Screen
                              name="CustomerRegistrationReport"
                              component={CustomerRegistrationReportScreen}
                              options={({ navigation }) => ({
                                title: t('reports.customerRegistrationReport.title'),
                                headerBackTitleVisible: false,
                                headerLeft: () => createBackHeaderButton(navigation),
                                headerRight: createDrawerHeaderButton,
                                headerTitleAlign: 'center',
                                headerTitleStyle: { fontSize: 18, fontWeight: '600', color: '#000' },
                              })}
                            />

                          </Stack.Navigator>

                          <Toast config={toastConfig} />

                          {/* Drawer Modal */}
                          <DrawerModal visible={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
                        </NavigationContainer>
                      </AppContent>
                    </NotificationProvider>
                  </CartProvider>
                </DrawerProvider>
              </LocationPermissionGuard>
            </BatteryWarning>
          </InternetCheck>
        </SafeAreaView>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  roleBadge: {
    backgroundColor: '#FFF2E8',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'center',
  },
  roleText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#E06C0E',
    fontWeight: '600',
  },
});
