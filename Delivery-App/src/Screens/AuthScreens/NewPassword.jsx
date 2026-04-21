import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  Modal,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { API } from '../../Config/api';
import AuthFooter from '../../Components/Common/AuthFooter';


const ResetPasswordScreen = ({ navigation, route }) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmFocused, setConfirmFocused] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  // Error states
  const [passwordError, setPasswordError] = useState('');
  const [confirmError, setConfirmError] = useState('');

  // Email and OTP from navigation
  const { email = '', otp = '' } = route.params || {};

  const handleContinue = async () => {
    let valid = true;

    // Reset errors
    setPasswordError('');
    setConfirmError('');

    if (!password) {
      setPasswordError(t('newPassword.passwordRequired'));
      valid = false;
    } else if (password.length < 6) {
      setPasswordError(t('newPassword.passwordMinLength'));
      valid = false;
    }

    if (!confirmPassword) {
      setConfirmError(t('newPassword.confirmRequired'));
      valid = false;
    } else if (password !== confirmPassword) {
      setConfirmError(t('newPassword.passwordMismatch'));
      valid = false;
    }

    if (!valid) return;

    try {
      setLoading(true);

      const response = await axios.post(
        API.RESET_PASSWORD,
        {
          email,
          otp,
          newPassword: password,
        },
      );

      if (response.data.message.toLowerCase().includes('password reset')) {
        setModalVisible(true);
        setTimeout(() => {
          setModalVisible(false);
          navigation.navigate('Login');
        }, 3000);
      }
    } catch (error) {
      setPasswordError(
        error.response?.data?.message || `${t('newPassword.internalError')}`,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Image
          source={require('../../Images/confirmation.webp')}
          style={styles.image}
        />

        <Text style={styles.heading}>Create Your New Password</Text>

        {/* Password Field */}
        <View>
          <View
            style={[
              styles.inputContainer,
              passwordFocused && styles.inputFocused,
              passwordError && { borderColor: 'red' },
            ]}>
            <Icon name="lock" size={18} color="#888" style={styles.icon} />
            <TextInput
              placeholder={t('newPassword.passwordPlaceholder')}
              placeholderTextColor="#888"
              secureTextEntry={!showPassword}
              style={styles.input}
              value={password}
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
              onChangeText={text => {
                setPassword(text);
                if (passwordError) setPasswordError('');
              }}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Icon
                name={showPassword ? 'eye' : 'eye-off'}
                size={20}
                color="#888"
                style={styles.icon}
              />
            </TouchableOpacity>
          </View>
          {passwordError ? (
            <Text style={styles.errorText}>{passwordError}</Text>
          ) : null}
        </View>

        {/* Confirm Password Field */}
        <View>
          <View
            style={[
              styles.inputContainer,
              confirmFocused && styles.inputFocused,
              confirmError && { borderColor: 'red' },
            ]}>
            <Icon name="lock" size={18} color="#888" style={styles.icon} />
            <TextInput
              placeholder={t('newPassword.confirmPasswordPlaceholder')}
              placeholderTextColor="#888"
              secureTextEntry={!showConfirmPassword}
              style={styles.input}
              value={confirmPassword}
              onFocus={() => setConfirmFocused(true)}
              onBlur={() => setConfirmFocused(false)}
              onChangeText={text => {
                setConfirmPassword(text);
                if (confirmError) setConfirmError('');
              }}
            />
            <TouchableOpacity
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
              <Icon
                name={showConfirmPassword ? 'eye' : 'eye-off'}
                size={20}
                color="#888"
                style={styles.icon}
              />
            </TouchableOpacity>
          </View>
          {confirmError ? (
            <Text style={styles.errorText}>{confirmError}</Text>
          ) : null}
        </View>

        {/* Continue Button */}
        <TouchableOpacity
          style={[styles.continueButton, loading && { opacity: 0.6 }]}
          onPress={handleContinue}
          disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>{t('newPassword.button')}</Text>
          )}
        </TouchableOpacity>
        <View style={{ position: 'absolute', bottom: 5, width: '100%' }}>
          <AuthFooter />
        </View>
      </ScrollView>

      {/* Congratulations Modal */}
      <Modal transparent visible={modalVisible} animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modalContainer}>
            <View style={styles.iconCircle}>
              <MaterialCommunityIcons
                name="shield-check"
                size={42}
                color="#fff"
              />
            </View>
            <Text style={styles.modalTitle}>{t('newPassword.successTitle')}</Text>
            <Text style={styles.modalMessage}>
              {t('newPassword.successMessage')}
            </Text>
            <ActivityIndicator
              size="large"
              color="#E06C0E"
              style={{ marginTop: 40 }}
            />
          </View>
        </View>
      </Modal>
    </>
  );
};

export default ResetPasswordScreen;

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  image: {
    width: 450,
    height: 350,
    resizeMode: 'contain',
    marginBottom: 20,
  },
  heading: {
    fontSize: 16,
    color: '#000',
    marginBottom: 20,
    alignSelf: 'flex-start',
  },
  inputContainer: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 15,
    paddingHorizontal: 10,
    alignItems: 'center',
    marginBottom: 6,
    width: '100%',
    height: 55,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#000',
  },
  inputFocused: {
    borderColor: '#E06C0E',
    backgroundColor: '#FFF2E8',
  },
  icon: {
    marginHorizontal: 6,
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
  },
  errorText: {
    color: 'red',
    fontSize: 12,
    marginBottom: 10,
    marginLeft: 5,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    padding: 30,
    backgroundColor: '#fff',
    borderRadius: 20,
    alignItems: 'center',
    minHeight: 350,
  },
  iconCircle: {
    backgroundColor: '#E06C0E',
    borderRadius: 50,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 20,
    color: '#E06C0E',
    fontWeight: 'bold',
    marginBottom: 10,
  },
  modalMessage: {
    fontSize: 14,
    color: '#444',
    textAlign: 'center',
    lineHeight: 20,
  },
});
