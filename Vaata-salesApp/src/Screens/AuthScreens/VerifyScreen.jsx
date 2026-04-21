import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import { useTranslation } from 'react-i18next';
import { API } from '../../Config/api';
import AuthFooter from '../../Components/Common/AuthFooter';

const { width, height } = Dimensions.get('window');
const OTP_GAP = 10; // Reduced gap
const HORIZONTAL_PADDING = 24;
const TOTAL_GAPS = OTP_GAP * 5;
const AVAILABLE_WIDTH = width - (HORIZONTAL_PADDING * 2) - TOTAL_GAPS;
const INPUT_WIDTH = Math.floor(AVAILABLE_WIDTH / 6);
const INPUT_HEIGHT = Math.floor(INPUT_WIDTH * 1.2);

const VerifyScreen = ({ navigation, route }) => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [focusedIndex, setFocusedIndex] = useState(null);
  const [isOtpComplete, setIsOtpComplete] = useState(false);
  const [loadingVerify, setLoadingVerify] = useState(false);
  const [loadingResend, setLoadingResend] = useState(false);
  const [timer, setTimer] = useState(0);
  const [otpSent, setOtpSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const { t } = useTranslation();
  const inputs = useRef([]);
  const { email } = route.params;

  //  Timer effect
  useEffect(() => {
    let interval;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleChange = (text, index) => {
    const numericText = text.replace(/[^0-9]/g, '');
    const newOtp = [...otp];

    if (numericText) {
      newOtp[index] = numericText;
      setOtp(newOtp);
      if (index < 5) inputs.current[index + 1].focus();
    } else {
      newOtp[index] = '';
      setOtp(newOtp);
    }

    setIsOtpComplete(newOtp.every(d => d !== ''));
    setErrorMessage('');
  };

  const handleKeyPress = ({ nativeEvent }, index) => {
    if (nativeEvent.key === 'Backspace' && otp[index] === '') {
      if (index > 0) inputs.current[index - 1].focus();
    }
  };

  const handleResendOTP = async () => {
    if (!email) return;

    try {
      setLoadingResend(true);
      const response = await axios.post(
        API.RESEND_OTP,
        { email },
      );

      setOtpSent(true);
      setTimer(60);
      setOtp(['', '', '', '', '', '']);
      setIsOtpComplete(false);
      setErrorMessage('');
      inputs.current[0]?.focus();
    } catch (error) {
      if (error.response?.data?.message) {
        setErrorMessage(error.response.data.message);
      } else {
        setErrorMessage('Failed to resend OTP');
      }
    } finally {
      setLoadingResend(false);
    }
  };

  // Verify OTP
  const handleVerify = async () => {
    try {
      setLoadingVerify(true);

      const otpString = otp.join('');
      console.log('OTP entered:', otpString);

      const res = await axios.post(
        API.VERIFY_2FA,
        {
          email,
          otp: otpString,
        },
      );

      console.log('Verify API Response:', res.data);

      const { token, ...user } = res.data.user;

      // Save in AsyncStorage
      await AsyncStorage.setItem('authToken', token);
      await AsyncStorage.setItem('user', JSON.stringify(user));
      await AsyncStorage.setItem('userId', String(user.id));
      await AsyncStorage.setItem('userName', user.name);
      await AsyncStorage.setItem('userEmail', user.email);
      await AsyncStorage.setItem('userRole', user.role);
      await AsyncStorage.setItem(
        'useBiometric',
        user.biometric === 1 ? 'true' : 'false',
      );
      await AsyncStorage.setItem(
        'useTwoFactor',
        user.twoFA === 1 ? 'true' : 'false',
      );

      Toast.show({
        type: 'success',
        text1: 'Login Successful 🎉',
        text2: 'Welcome back!',
        position: 'top',
        visibilityTime: 2000,
        topOffset: 50,
      });

      navigation.replace('MainTabs', { screen: 'Home' });
    } catch (err) {
      console.log('Verify Error:', err.response?.data || err.message);
      setErrorMessage(err.response?.data?.message || 'Verification failed');
    } finally {
      setLoadingVerify(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Text style={styles.instructionText}>{t('verify.verify')}</Text>

      <View style={styles.otpContainer}>
        {otp.map((digit, index) => (
          <TextInput
            key={index}
            ref={ref => (inputs.current[index] = ref)}
            style={[
              styles.otpInput,
              focusedIndex === index &&
              !isOtpComplete &&
              styles.focusedOtpInput,
              isOtpComplete && styles.completedOtpInput,
            ]}
            value={digit}
            onChangeText={text => handleChange(text, index)}
            onKeyPress={e => handleKeyPress(e, index)}
            keyboardType="numeric"
            maxLength={1}
            onFocus={() => setFocusedIndex(index)}
            onBlur={() => setFocusedIndex(null)}
          />
        ))}
      </View>

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}

      {/* Banner with Timer */}
      {otpSent && timer > 0 && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>OTP sent ({timer}s)</Text>
        </View>
      )}

      {/* Resend Button tabhi dikhe jab timer 0 ho */}
      {(!otpSent || timer === 0) && (
        <TouchableOpacity
          onPress={handleResendOTP}
          style={[styles.resendButton, loadingResend && { opacity: 0.6 }]}
          disabled={loadingResend}>
          {loadingResend ? (
            <ActivityIndicator color="#E06C0E" />
          ) : (
            <Text style={styles.resendText}>Resend OTP</Text>
          )}
        </TouchableOpacity>
      )}

      {/* Verify Button */}
      <TouchableOpacity
        style={[styles.continueButton, loadingVerify && { opacity: 0.6 }]}
        onPress={handleVerify}
        disabled={loadingVerify}>
        {loadingVerify ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Verify</Text>
        )}
      </TouchableOpacity>
      <View style={{ position: 'absolute', bottom: 5, width: '100%' }}>
        <AuthFooter />
      </View>
    </KeyboardAvoidingView>
  );
};

export default VerifyScreen;

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: HORIZONTAL_PADDING,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: height * 0.15, // Responsive padding top
  },
  instructionText: {
    fontSize: width * 0.045, // Responsive text size
    color: '#000',
    textAlign: 'center',
    marginBottom: height * 0.05,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: OTP_GAP,
    marginBottom: 20,
  },
  otpInput: {
    width: INPUT_WIDTH,
    height: INPUT_HEIGHT,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    backgroundColor: '#f6f7f9',
    textAlign: 'center',
    fontSize: width * 0.05,
    color: '#000',
    fontWeight: '600',
  },
  focusedOtpInput: {
    borderColor: '#E06C0E',
    borderWidth: 2,
  },
  resendButton: {
    marginTop: 10,
    marginBottom: 40,
  },
  resendText: {
    color: '#E06C0E',
    fontSize: width * 0.04,
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  continueButton: {
    backgroundColor: '#E06C0E',
    paddingVertical: 14,
    borderRadius: 25,
    width: '100%',
    alignItems: 'center',
    position: 'absolute',
    bottom: height * 0.1, // Responsive bottom position
  },
  buttonText: {
    color: '#fff',
    fontSize: width * 0.045,
    fontWeight: '600',
  },
  completedOtpInput: {
    borderColor: '#E5E5E5',
    borderWidth: 1,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  banner: {
    backgroundColor: '#E06C0E',
    padding: 10,
    borderRadius: 8,
    marginBottom: 15,
    marginTop: 15,
  },
  bannerText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  errorText: {
    color: 'red',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});
