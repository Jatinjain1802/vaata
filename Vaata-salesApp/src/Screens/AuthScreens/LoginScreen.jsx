import {
    StyleSheet,
    Text,
    View,
    TextInput,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Alert,
    Dimensions,
    KeyboardAvoidingView,
    Platform,
    RefreshControl,
} from 'react-native';
import { useState, useEffect } from 'react';
import Icon from 'react-native-vector-icons/FontAwesome';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import { getUniqueId } from 'react-native-device-info';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactNativeBiometrics from 'react-native-biometrics';
import Toast from 'react-native-toast-message';
import { useTranslation } from 'react-i18next';
import { API } from '../../Config/api';
import AttendancePopup from '../../Components/Attendance/AttendancePopup';
import LeaveForm from '../../Components/Attendance/LeaveForm';
import { useNotification } from '../../Context/NotificationContext';
import AuthFooter from '../../Components/Common/AuthFooter';
import CustomAlert from '../../Components/Common/CustomAlert';

const { width, height } = Dimensions.get('window');
const rnBiometrics = new ReactNativeBiometrics();

const LoginScreen = () => {
    const navigation = useNavigation();
    const { t } = useTranslation();
    const { loginUser } = useNotification();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showAttendanceModal, setShowAttendanceModal] = useState(false);
    const [error, setError] = useState('');
    const [isEmailFocused, setIsEmailFocused] = useState(false);
    const [isPasswordFocused, setIsPasswordFocused] = useState(false);
    const [loading, setLoading] = useState(false);
    const [emailError, setEmailError] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [showAttendancePopup, setShowAttendancePopup] = useState(false);
    const [showLeaveFormPopup, setShowLeaveFormPopup] = useState(false);
    const [userId, setUserId] = useState(null);
    const [refreshing, setRefreshing] = useState(false);
    const [alertConfig, setAlertConfig] = useState({
        visible: false,
        title: '',
        message: '',
        type: 'info',
        onConfirm: null,
    });
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);

    const onRefresh = async () => {
        setRefreshing(true);
        // Clear fields on refresh
        setEmail('');
        setPassword('');
        setEmailError('');
        setPasswordError('');
        setError('');

        try {
            await checkBiometricLogin();
            await loadRememberedCredentials();
        } catch (error) {
            console.log("Refresh error:", error);
        } finally {
            setRefreshing(false);
        }
    };

    useEffect(() => {
        const initializeScreen = async () => {
            try {
                // Perform initial checks before showing the login form
                await checkBiometricLogin();
                await loadRememberedCredentials();
            } catch (err) {
                console.error('Initialization error:', err);
            } finally {
                // Ensure checking flag is off so UI can render
                setIsCheckingAuth(false);
            }
        };

        initializeScreen();
    }, []);

    const handleServerError = serverMessage => {
        switch (serverMessage) {
            case 'Invalid email':
                return t('login.invalidCredentials');
            case 'Invalid email or password':
                return t('login.invalid');
            case 'Device ID required for first login':
                return t('login.deviceIdLock');
            case 'Login not allowed from this device':
                return t('login.deviceIdBlock');
            default:
                return serverMessage || t('login.defaultError');
        }
    };

    const loadRememberedCredentials = async () => {
        try {
            const savedRememberMe = await AsyncStorage.getItem('rememberMe');
            if (savedRememberMe === 'true') {
                const savedEmail = await AsyncStorage.getItem('savedEmail');
                const savedPassword = await AsyncStorage.getItem('savedPassword');
                if (savedEmail) setEmail(savedEmail);
                if (savedPassword) setPassword(savedPassword);
                setRememberMe(true);
            }
        } catch (error) {
            console.log('Error loading saved credentials:', error);
        }
    };

    const handleSignIn = async () => {
        let valid = true;
        setEmailError('');
        setPasswordError('');

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!email) {
            setEmailError(t('login.requiredEmail'));
            valid = false;
        } else if (!emailRegex.test(email)) {
            setEmailError(t('login.validEmail'));
            valid = false;
        }

        if (!password) {
            setPasswordError(t('login.requiredPassword'));
            valid = false;
        } else if (password.length < 6) {
            setPasswordError(t('login.validPassword'));
            valid = false;
        }

        if (!valid) return;

        try {
            setLoading(true);
            const deviceId = await getUniqueId();

            const response = await axios.post(
                API.LOGIN,
                { email, password },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'x-device-id': deviceId,
                    },
                },
            );

            if (response.data.twoFactorRequired) {
                navigation.navigate('Verify', { email });
            } else if (response.data.user && response.data.user.token) {
                const user = response.data.user;
                await AsyncStorage.setItem('authToken', user.token);
                await AsyncStorage.setItem('userId', String(user.id));
                await AsyncStorage.setItem('userEmail', user.email);
                await AsyncStorage.setItem('userName', user.name);
                await AsyncStorage.setItem('userRole', user.role);
                await AsyncStorage.setItem(
                    'useBiometric',
                    user.biometric === 1 ? 'true' : 'false',
                );
                await AsyncStorage.setItem(
                    'useTwoFactor',
                    user.twoFA === 1 ? 'true' : 'false',
                );

                if (rememberMe) {
                    await AsyncStorage.setItem('rememberMe', 'true');
                    await AsyncStorage.setItem('savedEmail', email);
                    await AsyncStorage.setItem('savedPassword', password);
                } else {
                    await AsyncStorage.removeItem('rememberMe');
                    await AsyncStorage.removeItem('savedEmail');
                    await AsyncStorage.removeItem('savedPassword');
                }
                console.log("User from token:", user);
                Toast.show({
                    type: 'success',
                    text1: t('login.text1'),
                    text2: t('login.text2'),
                    position: 'top',
                    visibilityTime: 2000,
                    topOffset: 50,
                });

                // Set userId and show attendance popup
                setUserId(user.id);
                loginUser(user.id); // Update Notification Context

                // Check prior attendance
                const lastAttendanceDate = await AsyncStorage.getItem('lastAttendanceDate');
                const today = new Date().toDateString();

                if (lastAttendanceDate !== today) {
                    setShowAttendancePopup(true);
                } else {
                    navigation.replace('MainTabs', { screen: 'Home' });
                }
            } else {
                setPasswordError(
                    handleServerError(response.data.message) ||
                    t('login.defaultError'),
                );
            }
        } catch (error) {
            setError(
                handleServerError(error.response?.data?.message) ||
                t('login.defaultError'),
            );
        } finally {
            setLoading(false);
        }
    };

    const checkBiometricLogin = async () => {
        try {
            const token = await AsyncStorage.getItem('authToken');
            const useBiometric = await AsyncStorage.getItem('useBiometric');

            if (token && useBiometric === 'true') {
                const { available } = await rnBiometrics.isSensorAvailable();

                if (available) {
                    rnBiometrics
                        .simplePrompt({ promptMessage: t('login.fingerPrintText') })
                        .then(async result => {
                            if (result.success) {
                                // DEBUG: Log all AsyncStorage content
                                const allKeys = await AsyncStorage.getAllKeys();
                                const allData = await AsyncStorage.multiGet(allKeys);
                                console.log('DEBUG: AsyncStorage Content after Biometric Login:', JSON.stringify(allData, null, 2));
                                console.log('DEBUG: Auth Token:', token);

                                // After successful biometric login, get all user data from AsyncStorage
                                try {
                                    const savedUserId = await AsyncStorage.getItem('userId');
                                    const savedEmail = await AsyncStorage.getItem('userEmail');
                                    const savedName = await AsyncStorage.getItem('userName');
                                    const savedRole = await AsyncStorage.getItem('userRole');

                                    console.log('Biometric login - Retrieved from AsyncStorage:', {
                                        userId: savedUserId,
                                        email: savedEmail,
                                        name: savedName,
                                        role: savedRole,
                                    });

                                    if (savedUserId) {
                                        // Convert to number if it's a numeric string, otherwise keep as string
                                        const userIdNum = savedUserId && !isNaN(savedUserId) ? Number(savedUserId) : savedUserId;
                                        setUserId(userIdNum);
                                        loginUser(userIdNum); // Update Notification Context

                                        const lastAttendanceDate = await AsyncStorage.getItem('lastAttendanceDate');
                                        const today = new Date().toDateString();

                                        if (lastAttendanceDate !== today) {
                                            console.log('Showing attendance popup (not marked today)');
                                            setShowAttendancePopup(true);
                                        } else {
                                            console.log('Attendance already marked today, navigating home');
                                            navigation.replace('MainTabs', { screen: 'Home' });
                                        }
                                    } else {
                                        console.log('No userId found in AsyncStorage, navigating to home');
                                        navigation.replace('MainTabs', { screen: 'Home' });
                                    }
                                } catch (storageError) {
                                    console.error('Error retrieving user data from AsyncStorage:', storageError);
                                    navigation.replace('MainTabs', { screen: 'Home' });
                                }
                            }
                        })
                        .catch(() => {
                            setAlertConfig({
                                visible: true,
                                title: t('login.biometricError'),
                                message: t('login.manuallyLogin'),
                                type: 'error',
                            });
                        });
                }
            } else if (token && useBiometric !== 'true') {
                // If user has token but no biometrics, get userId and show attendance popup
                try {
                    const savedUserId = await AsyncStorage.getItem('userId');
                    const savedEmail = await AsyncStorage.getItem('userEmail');
                    const savedName = await AsyncStorage.getItem('userName');
                    const savedRole = await AsyncStorage.getItem('userRole');

                    console.log('Token login (no biometric) - Retrieved from AsyncStorage:', {
                        userId: savedUserId,
                        email: savedEmail,
                        name: savedName,
                        role: savedRole,
                    });

                    if (savedUserId) {
                        // Convert to number if it's a numeric string, otherwise keep as string
                        const userIdNum = savedUserId && !isNaN(savedUserId) ? Number(savedUserId) : savedUserId;
                        setUserId(userIdNum);
                        loginUser(userIdNum); // Update Notification Context

                        const lastAttendanceDate = await AsyncStorage.getItem('lastAttendanceDate');
                        const today = new Date().toDateString();

                        if (lastAttendanceDate !== today) {
                            console.log('Showing attendance popup (not marked today)');
                            setShowAttendancePopup(true);
                        } else {
                            console.log('Attendance already marked today, navigating home');
                            navigation.replace('MainTabs', { screen: 'Home' });
                        }
                    } else {
                        console.log('No userId found in AsyncStorage, navigating to home');
                        navigation.replace('MainTabs', { screen: 'Home' });
                    }
                } catch (storageError) {
                    console.error('Error retrieving user data from AsyncStorage:', storageError);
                    navigation.replace('MainTabs', { screen: 'Home' });
                }
            } else {
                // Token is missing. Only clean up secondary keys if they exist.
                // This prevents redundant clearing during normal app usage.
                const currentUserId = await AsyncStorage.getItem('userId');
                if (currentUserId) {
                    console.log('DEBUG: Token is missing but userId persists. Clearing residual auth data.');
                    const keysToRemove = [
                        'authToken',
                        'userId',
                        'userEmail',
                        'userName',
                        'userRole',
                        'useBiometric',
                        'useTwoFactor'
                    ];
                    await AsyncStorage.multiRemove(keysToRemove);
                } else {
                    console.log('DEBUG: No active session found. Ready for login.');
                }
            }
        } catch (error) {
            console.log('Error checking biometric login:', error);
        }
    };

    // Handler for AttendancePopup close with LeaveForm trigger
    const handleAttendancePopupClose = action => {
        setShowAttendancePopup(false);
        console.log(
            'Attendance popup closed',
            action ? `with action: ${action}` : '',
        );

        // Check if we need to open LeaveForm
        if (action === 'openLeaveForm' || action === 'LeaveForm') {
            // Small delay to ensure smooth modal transition
            setTimeout(() => {
                setShowLeaveFormPopup(true);
                console.log('Opening LeaveForm modal');
            }, 300);
        } else {
            // Navigate to home after attendance popup closes
            navigation.replace('MainTabs', { screen: 'Home' });
        }
    };

    // Handler for LeaveForm close
    const handleLeaveFormClose = () => {
        setShowLeaveFormPopup(false);
        console.log('LeaveForm popup closed');
        // Navigate to home after leave form closes
        navigation.replace('MainTabs', { screen: 'Home' });
    };

    if (isCheckingAuth) {
        return (
            <View style={[styles.scrollContainer, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#E06C0E" />
                <Text style={{ marginTop: 10, color: '#666' }}>{t('login.pleaseWait') || "Checking session..."}</Text>
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
        >
            <ScrollView
                contentContainerStyle={styles.scrollContainer}
                keyboardShouldPersistTaps="handled"
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={['#E06C0E']}
                        tintColor="#E06C0E"
                    />
                }
            >
                <View style={styles.container}>
                    <View style={styles.headerContainer}>
                        <View style={styles.logoWrapper}>
                            <Icon name="user" size={70} color="#E06C0E" />
                        </View>
                        <Text style={styles.welcomeText}>{t('login.title1') || "Welcome Back!"}</Text>
                    </View>

                    <View style={styles.formContainer}>
                        {/* Email */}
                        <View
                            style={[
                                styles.inputContainer,
                                isEmailFocused && styles.inputFocused,
                                emailError && styles.inputError,
                            ]}>
                            <Icon name="envelope" size={18} color={isEmailFocused ? "#E06C0E" : "#999"} style={styles.inputIcon} />
                            <TextInput
                                style={styles.textInput}
                                placeholder={t('login.email')}
                                placeholderTextColor="#A0A0A0"
                                value={email}
                                onChangeText={text => {
                                    setEmail(text);
                                    if (emailError) setEmailError('');
                                    setError('');
                                }}
                                onFocus={() => setIsEmailFocused(true)}
                                onBlur={() => setIsEmailFocused(false)}
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                        </View>
                        {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}

                        {/* Password */}
                        <View
                            style={[
                                styles.inputContainer,
                                isPasswordFocused && styles.inputFocused,
                                passwordError && styles.inputError,
                            ]}>
                            <Icon name="lock" size={22} color={isPasswordFocused ? "#E06C0E" : "#999"} style={[styles.inputIcon, { marginLeft: 2 }]} />
                            <TextInput
                                style={styles.textInput}
                                placeholder={t('login.password')}
                                placeholderTextColor="#A0A0A0"
                                value={password}
                                onChangeText={text => {
                                    setPassword(text);
                                    if (passwordError) setPasswordError('');
                                    setError('');
                                }}
                                secureTextEntry={!showPassword}
                                onFocus={() => setIsPasswordFocused(true)}
                                onBlur={() => setIsPasswordFocused(false)}
                            />
                            <TouchableOpacity
                                style={styles.eyeIcon}
                                onPress={() => setShowPassword(!showPassword)}>
                                <Icon
                                    name={showPassword ? 'eye' : 'eye-slash'}
                                    size={18}
                                    color="#999"
                                />
                            </TouchableOpacity>
                        </View>
                        {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}

                        {error ? <Text style={styles.errorTextMain}>{error}</Text> : null}

                        {/* Remember Me & Forgot Password - In one row */}
                        <View style={styles.optionsRow}>
                            <TouchableOpacity
                                style={styles.rememberContainer}
                                activeOpacity={0.7}
                                onPress={() => setRememberMe(!rememberMe)}>
                                <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                                    {rememberMe && <Icon name="check" size={10} color="#fff" />}
                                </View>
                                <Text style={styles.rememberText} numberOfLines={1} adjustsFontSizeToFit>{t('login.rememberMe')}</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.forgotPassword}
                                onPress={() => navigation.navigate('Forgotpassword', { email })}>
                                <Text style={styles.forgotPasswordText} numberOfLines={1} adjustsFontSizeToFit>
                                    {t('login.forgotPassword')}
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {/* Sign In Button */}
                        <TouchableOpacity
                            style={[styles.signInButton, loading && styles.signInButtonDisabled]}
                            onPress={handleSignIn}
                            disabled={loading}
                            activeOpacity={0.8}
                        >
                            {loading ? (
                                <View style={styles.loadingContainer}>
                                    <ActivityIndicator size="small" color="#fff" />
                                    <Text style={styles.signInButtonText}>{t('login.pleaseWait')}</Text>
                                </View>
                            ) : (
                                <Text style={styles.signInButtonText}>{t('login.signIn')}</Text>
                            )}
                        </TouchableOpacity>

                    </View>
                </View>

                {/* Attendance Popup Modal */}
                {
                    showAttendancePopup && userId && (
                        <AttendancePopup
                            visible={showAttendancePopup}
                            onClose={handleAttendancePopupClose}
                            onSubmit={response => {
                                console.log('Attendance response:', response);
                            }}
                            userId={userId}
                            navigation={navigation}
                        />
                    )
                }

                {/* Leave Form Modal */}
                <LeaveForm
                    visible={showLeaveFormPopup}
                    onClose={handleLeaveFormClose}
                    userId={userId}
                    navigation={navigation}
                />
                <AuthFooter />
                <CustomAlert
                    visible={alertConfig.visible}
                    title={alertConfig.title}
                    message={alertConfig.message}
                    type={alertConfig.type}
                    onClose={() => setAlertConfig({ ...alertConfig, visible: false })}
                    onConfirm={alertConfig.onConfirm}
                />
            </ScrollView >
        </KeyboardAvoidingView >
    );
};

export default LoginScreen;

const styles = StyleSheet.create({
    scrollContainer: {
        flexGrow: 1,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
    },
    container: {
        flex: 1,
        paddingHorizontal: 30,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        paddingBottom: 40,
    },
    headerContainer: {
        alignItems: 'center',
        marginBottom: 40,
    },
    logoWrapper: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#E06C0E',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        padding: 10,
    },
    logo: {
        width: '80%',
        height: '80%',
    },
    welcomeText: {
        fontSize: 28,
        fontWeight: '800',
        color: '#1A1A1A',
        marginBottom: 8,
        textAlign: 'center',
    },
    subText: {
        fontSize: 16,
        color: '#666666',
        textAlign: 'center',
    },
    formContainer: {
        width: '100%',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 56,
        marginBottom: 16,
        backgroundColor: '#F7F9FC',
        borderWidth: 1.5,
        borderColor: '#EFEFEF',
    },
    inputFocused: {
        borderColor: '#E06C0E',
        backgroundColor: '#FFF8F4',
    },
    inputError: {
        borderColor: '#FF4D4F',
        backgroundColor: '#FFF1F0',
    },
    inputIcon: {
        marginRight: 14,
        width: 22,
        textAlign: 'center',
    },
    textInput: {
        flex: 1,
        fontSize: 16,
        color: '#333',
        height: '100%',
    },
    eyeIcon: {
        padding: 8,
    },
    optionsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 30,
        marginTop: 5,
        flexWrap: 'wrap',
        gap: 10,
    },
    rememberContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        flexShrink: 1,
        marginRight: 10,
    },
    checkbox: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: '#E06C0E',
        marginRight: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fff',
    },
    checkboxChecked: {
        backgroundColor: '#E06C0E',
        borderColor: '#E06C0E',
    },
    rememberText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '500',
        flexShrink: 1,
    },
    forgotPassword: {
        paddingVertical: 4,
        flexShrink: 0,
    },
    forgotPasswordText: {
        color: '#E06C0E',
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'right',
    },
    signInButton: {
        marginTop: 20,
        backgroundColor: '#E06C0E',
        borderRadius: 30,
        height: 56,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#E06C0E',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    signInButtonDisabled: {
        opacity: 0.7,
    },
    loadingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    signInButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
        letterSpacing: 0.5,
    },
    errorText: {
        color: '#FF4D4F',
        fontSize: 12,
        marginTop: -12,
        marginBottom: 12,
        marginLeft: 5,
        textAlign: 'left',
    },
    errorTextMain: {
        color: '#FF4D4F',
        fontSize: 14,
        marginBottom: 16,
        textAlign: 'left',
        marginLeft: 5,
    },
});
