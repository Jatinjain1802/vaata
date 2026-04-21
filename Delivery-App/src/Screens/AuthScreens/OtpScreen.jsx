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
} from 'react-native';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { API } from '../../Config/api';
import AuthFooter from '../../Components/Common/AuthFooter';

const OtpScreen = ({ navigation, route }) => {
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
  const email = route?.params?.email || '';

  // Timer for resend
  useEffect(() => {
    let interval;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  // Handle input change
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
    if (nativeEvent.key === 'Backspace') {
      const newOtp = [...otp];

      if (otp[index] !== '') {
        newOtp[index] = '';
        setOtp(newOtp);
        setIsOtpComplete(newOtp.every(d => d !== ''));
      } else if (index > 0) {
        inputs.current[index - 1].focus();
        newOtp[index - 1] = '';
        setOtp(newOtp);
        setIsOtpComplete(newOtp.every(d => d !== ''));
      }
    }
  };


  const handleServerMessage = serverMessage => {
    switch (serverMessage) {
      case 'Email not found':
        return t('forgotPassword.emailNotFound');
      case 'OTP sent to your email':
        return t('forgotPassword.OTPsend');
      case 'Internal server error':
        return t('forgotPassword.InternalError');
      case 'Invalid or expired OTP':
        return t('otpScreen.expiryOTP');
      case 'Invalid email':
        return t('otpScreen.invalidEmail');
      default:
        return t('login.defaultError');
    }
  };
  // Resend OTP
  const handleResendOTP = async () => {
    if (!email) return;

    try {
      setLoadingResend(true);
      await axios.post(API.RESEND_OTP, {
        email,
      });

      setOtpSent(true);
      setTimer(60);
      setOtp(['', '', '', '', '', '']);
      setIsOtpComplete(false);
      setErrorMessage('');
      inputs.current[0]?.focus();
    } catch (error) {
      if (error.response?.data?.message) {
        setErrorMessage(handleServerMessage(error.response.data.message));
      } else {
        setErrorMessage(t('otpScreen.resendFailed'));
      }
    } finally {
      setLoadingResend(false);
    }
  };

  // Verify OTP
  const handleVerify = async () => {
    const enteredOTP = otp.join('');
    if (!email) return;

    // Validation
    if (enteredOTP.length !== 6 || otp.some(d => d === '')) {
      setErrorMessage(t('otpScreen.incomplete'));
      return;
    }

    try {
      setLoadingVerify(true);
      const response = await axios.post(
        API.VERIFY_OTP,
        {
          email,
          otp: enteredOTP,
        },
      );

      if (response.data.message === 'OTP verified successfully') {
        setErrorMessage('');
        navigation.navigate('NewPassword', { email, otp: enteredOTP });
      }
    } catch (error) {
      if (error.response?.data?.message) {
        setErrorMessage(handleServerMessage(error.response.data.message));
      } else {
        setErrorMessage(t('otpScreen.internalError'));
      }
    } finally {
      setLoadingVerify(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Text style={styles.instructionText}>
        {t('otpScreen.instruction')}
      </Text>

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
          <Text style={styles.bannerText}>{t('otpScreen.otpSent', { timer })}</Text>
        </View>
      )}

      {/* Resend Button */}
      {(!otpSent || timer === 0) && (
        <TouchableOpacity
          onPress={handleResendOTP}
          style={[styles.resendButton, loadingResend && { opacity: 0.6 }]}
          disabled={loadingResend}>
          {loadingResend ? (
            <ActivityIndicator color="#E06C0E" />
          ) : (
            <Text style={styles.resendText}>{t('otpScreen.resend')}</Text>
          )}
        </TouchableOpacity>
      )}

      {/* Verify Button */}
      <TouchableOpacity
        style={[
          styles.continueButton,
          (loadingVerify || !isOtpComplete) && { opacity: 0.6 },
        ]}
        onPress={handleVerify}
        disabled={loadingVerify || !isOtpComplete}>
        {loadingVerify ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>{t('otpScreen.verify')}</Text>
        )}
      </TouchableOpacity>
      <View style={{ position: 'absolute', bottom: 5, width: '100%' }}>
        <AuthFooter />
      </View>
    </KeyboardAvoidingView>
  );
};

export default OtpScreen;

//  Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: 150,
  },
  instructionText: {
    fontSize: 16,
    color: '#000',
    textAlign: 'center',
    marginBottom: 40,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 15,
    marginBottom: 20,
  },
  otpInput: {
    width: 48,
    height: 55,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    backgroundColor: '#f6f7f9',
    textAlign: 'center',
    fontSize: 20,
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
    fontSize: 16,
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
    bottom: 80,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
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
