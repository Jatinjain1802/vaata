import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Switch,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  TouchableWithoutFeedback,
  Dimensions,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import { useTranslation } from 'react-i18next';
import { API } from '../../Config/api';
import CustomAlert from '../../Components/Common/CustomAlert';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const SecurityScreen = ({ navigation }) => {
  const { t } = useTranslation();

  const [enabled, setEnabled] = useState(false);
  const [twoFactor, setTwoFactor] = useState(false);

  // Change Password Modal States
  const [modalVisible, setModalVisible] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [oldPasswordFocused, setOldPasswordFocused] = useState(false);
  const [newPasswordFocused, setNewPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);
  const [oldPasswordError, setOldPasswordError] = useState('');
  const [newPasswordError, setNewPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    onConfirm: null,
  });

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const biometricValue = await AsyncStorage.getItem('useBiometric');
        const twoFactorValue = await AsyncStorage.getItem('useTwoFactor');
        setEnabled(biometricValue === 'true');
        setTwoFactor(twoFactorValue === 'true');
      } catch (err) {
        console.error('Error loading settings:', err);
      }
    };
    loadSettings();
  }, []);

  const toggleBiometric = async () => {
    const newValue = !enabled;

    if (newValue && twoFactor) {
      Toast.show({
        type: 'conflict',
        text1: t('security.conflictTitle'),
        text2: t('security.turnOffAuth'),
        position: 'top',
        visibilityTime: 3000,
      });
      return;
    }

    setEnabled(newValue);

    try {
      const token = await AsyncStorage.getItem('authToken');
      await axios.put(
        API.BIOMETRIC,
        { status: newValue },
        { headers: { Authorization: `Bearer ${token}` } },
      );

      await AsyncStorage.setItem('useBiometric', newValue ? 'true' : 'false');
    } catch (err) {
      setAlertConfig({
        visible: true,
        title: t('security.error'),
        message: t('security.biometricFail'),
        type: 'error',
      });
      setEnabled(!newValue);
    }
  };

  const handleTwoFactorToggle = async (value) => {
    if (value && enabled) {
      Toast.show({
        type: 'conflict',
        text1: t('security.conflictTitle'),
        text2: t('security.turnOffBio'),
        position: 'top',
        visibilityTime: 3000,
      });
      return;
    }

    setTwoFactor(value);

    try {
      const token = await AsyncStorage.getItem('authToken');
      await axios.put(
        API.TWO_fACTOR,
        { status: value },
        { headers: { Authorization: `Bearer ${token}` } },
      );

      await AsyncStorage.setItem('useTwoFactor', value ? 'true' : 'false');
    } catch (err) {
      setAlertConfig({
        visible: true,
        title: t('security.error'),
        message: t('security.twoFactorFail'),
        type: 'error',
      });
      setTwoFactor(!value);
    }
  };

  const openChangePasswordModal = () => {
    setModalVisible(true);
  };

  const closeChangePasswordModal = () => {
    setModalVisible(false);
    // Reset form
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setOldPasswordError('');
    setNewPasswordError('');
    setConfirmPasswordError('');
    setApiError('');
    setShowOldPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  const handleChangePassword = async () => {
    let valid = true;

    // Reset errors
    setOldPasswordError('');
    setNewPasswordError('');
    setConfirmPasswordError('');
    setApiError('');

    // Validate old password
    if (!oldPassword) {
      setOldPasswordError(t('security.oldPasswordRequired'));
      valid = false;
    }

    // Validate new password
    if (!newPassword) {
      setNewPasswordError(t('security.newPasswordRequired'));
      valid = false;
    } else if (newPassword.length < 6) {
      setNewPasswordError(t('security.passwordMinLength'));
      valid = false;
    }

    // Validate confirm password
    if (!confirmPassword) {
      setConfirmPasswordError(t('security.confirmPasswordRequired'));
      valid = false;
    } else if (newPassword !== confirmPassword) {
      setConfirmPasswordError(t('security.passwordMismatch'));
      valid = false;
    }

    if (!valid) return;

    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('authToken');
      const email = await AsyncStorage.getItem('userEmail');

      if (!email) {
        setApiError(t('security.emailNotFound'));
        setLoading(false);
        return;
      }

      await axios.post(
        API.CHANGE_PASSWORD,
        {
          email,
          oldPassword,
          newPassword,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );

      Toast.show({
        type: 'success',
        text1: t('security.changePasswordSuccess'),
        position: 'top',
        visibilityTime: 3000,
      });

      closeChangePasswordModal();
    } catch (err) {
      const errorMessage = err.response?.data?.message || t('security.changePasswordError');
      setApiError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('security.biometric')}</Text>
          <Switch
            value={enabled}
            onValueChange={toggleBiometric}
            trackColor={{ false: '#ccc', true: '#E06C0E' }}
            thumbColor={'#fff'}
          />
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>{t('security.twoFactor')}</Text>
          <Switch
            value={twoFactor}
            onValueChange={handleTwoFactorToggle}
            trackColor={{ false: '#ccc', true: '#E06C0E' }}
            thumbColor={'#fff'}
          />
        </View>
      </View>

      <View style={styles.bottomButtons}>
        <TouchableOpacity style={styles.button} onPress={openChangePasswordModal}>
          <Text style={styles.buttonText}>{t('security.changePassword')}</Text>
        </TouchableOpacity>
      </View>

      {/* Change Password Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationIn="slideInUp"
        animationOut="slideOutDown"
        onRequestClose={closeChangePasswordModal}>
        <TouchableWithoutFeedback onPress={closeChangePasswordModal}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContainer}>
                {/* Header Section */}
                <View style={styles.modalHeader}>
                  <View style={styles.handleBar} />
                  <View style={styles.headerContent}>
                    <View style={styles.iconCircle}>
                      <MaterialCommunityIcons
                        name="lock-reset"
                        size={28}
                        color="#E06C0E"
                      />
                    </View>
                    <Text style={styles.modalTitle}>{t('security.changePassword')}</Text>
                    <Text style={styles.modalSubtitle}>
                      {t('security.changePasswordSubtitle')}
                    </Text>
                  </View>
                </View>

                <ScrollView
                  style={styles.scrollContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled">
                  {/* Old Password Field */}
                  <View style={styles.fieldContainer}>
                    <Text style={styles.fieldLabel}>{t('security.oldPassword')}</Text>
                    <View
                      style={[
                        styles.inputContainer,
                        oldPasswordFocused && styles.inputFocused,
                        oldPasswordError && styles.inputError,
                      ]}>
                      <View style={styles.iconWrapper}>
                        <MaterialCommunityIcons
                          name="key-outline"
                          size={22}
                          color={oldPasswordFocused ? '#E06C0E' : '#888'}
                        />
                      </View>
                      <TextInput
                        placeholder={t('security.oldPasswordPlaceholder')}
                        placeholderTextColor="#999"
                        secureTextEntry={!showOldPassword}
                        style={styles.input}
                        value={oldPassword}
                        onFocus={() => setOldPasswordFocused(true)}
                        onBlur={() => setOldPasswordFocused(false)}
                        onChangeText={text => {
                          setOldPassword(text);
                          if (oldPasswordError) setOldPasswordError('');
                        }}
                      />
                      <TouchableOpacity
                        style={styles.eyeIcon}
                        onPress={() => setShowOldPassword(!showOldPassword)}
                        activeOpacity={0.7}>
                        <Icon
                          name={showOldPassword ? 'eye' : 'eye-off'}
                          size={22}
                          color={oldPasswordFocused ? '#E06C0E' : '#888'}
                        />
                      </TouchableOpacity>
                    </View>
                    {oldPasswordError ? (
                      <View style={styles.errorContainer}>
                        <Text style={styles.errorText}>{oldPasswordError}</Text>
                      </View>
                    ) : null}
                  </View>

                  {/* New Password Field */}
                  <View style={styles.fieldContainer}>
                    <Text style={styles.fieldLabel}>{t('security.newPassword')}</Text>
                    <View
                      style={[
                        styles.inputContainer,
                        newPasswordFocused && styles.inputFocused,
                        newPasswordError && styles.inputError,
                      ]}>
                      <View style={styles.iconWrapper}>
                        <MaterialCommunityIcons
                          name="lock-plus-outline"
                          size={22}
                          color={newPasswordFocused ? '#E06C0E' : '#888'}
                        />
                      </View>
                      <TextInput
                        placeholder={t('security.newPasswordPlaceholder')}
                        placeholderTextColor="#999"
                        secureTextEntry={!showNewPassword}
                        style={styles.input}
                        value={newPassword}
                        onFocus={() => setNewPasswordFocused(true)}
                        onBlur={() => setNewPasswordFocused(false)}
                        onChangeText={text => {
                          setNewPassword(text);
                          if (newPasswordError) setNewPasswordError('');
                        }}
                      />
                      <TouchableOpacity
                        style={styles.eyeIcon}
                        onPress={() => setShowNewPassword(!showNewPassword)}
                        activeOpacity={0.7}>
                        <Icon
                          name={showNewPassword ? 'eye' : 'eye-off'}
                          size={22}
                          color={newPasswordFocused ? '#E06C0E' : '#888'}
                        />
                      </TouchableOpacity>
                    </View>
                    {newPasswordError ? (
                      <View style={styles.errorContainer}>

                        <Text style={styles.errorText}>{newPasswordError}</Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Confirm Password Field */}
                  <View style={styles.fieldContainer}>
                    <Text style={styles.fieldLabel}>{t('security.confirmNewPassword')}</Text>
                    <View
                      style={[
                        styles.inputContainer,
                        confirmPasswordFocused && styles.inputFocused,
                        confirmPasswordError && styles.inputError,
                      ]}>
                      <View style={styles.iconWrapper}>
                        <MaterialCommunityIcons
                          name="shield-check-outline"
                          size={22}
                          color={confirmPasswordFocused ? '#E06C0E' : '#888'}
                        />
                      </View>
                      <TextInput
                        placeholder={t('security.confirmPasswordPlaceholder')}
                        placeholderTextColor="#999"
                        secureTextEntry={!showConfirmPassword}
                        style={styles.input}
                        value={confirmPassword}
                        onFocus={() => setConfirmPasswordFocused(true)}
                        onBlur={() => setConfirmPasswordFocused(false)}
                        onChangeText={text => {
                          setConfirmPassword(text);
                          if (confirmPasswordError) setConfirmPasswordError('');
                          if (apiError) setApiError('');
                        }}
                      />
                      <TouchableOpacity
                        style={styles.eyeIcon}
                        onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                        activeOpacity={0.7}>
                        <Icon
                          name={showConfirmPassword ? 'eye' : 'eye-off'}
                          size={22}
                          color={confirmPasswordFocused ? '#E06C0E' : '#888'}
                        />
                      </TouchableOpacity>
                    </View>
                    {confirmPasswordError ? (
                      <View style={styles.errorContainer}>
                        <Text style={styles.errorText}>{confirmPasswordError}</Text>
                      </View>
                    ) : null}
                    {apiError ? (
                      <View style={styles.errorContainer}>
                        <Text style={styles.errorText}>{apiError}</Text>
                      </View>
                    ) : null}
                  </View>
                </ScrollView>

                {/* Change Password Button */}
                <View style={styles.buttonContainer}>
                  <TouchableOpacity
                    style={[
                      styles.changePasswordButton,
                      loading && styles.buttonDisabled,
                    ]}
                    onPress={handleChangePassword}
                    disabled={loading}
                    activeOpacity={0.8}>
                    {loading ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <>
                        <Icon name="check-circle" size={20} color="#fff" />
                        <Text style={styles.changePasswordButtonText}>
                          {t('security.changePassword')}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setAlertConfig({ ...alertConfig, visible: false })}
        onConfirm={alertConfig.onConfirm}
      />
    </View>
  );
};

export default SecurityScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 35,
  },
  label: {
    fontSize: 16,
    color: '#000',
  },
  bottomButtons: {
    marginBottom: 40,
  },
  button: {
    backgroundColor: '#FAF1E6',
    borderRadius: 25,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonText: {
    color: '#E06C0E',
    fontSize: 16,
    fontWeight: '600',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    height: SCREEN_HEIGHT * 0.76,
    maxHeight: 1000,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -3,
    },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  modalHeader: {
    paddingTop: 12,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  handleBar: {
    width: 50,
    height: 5,
    backgroundColor: '#D0D0D0',
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 20,
  },
  headerContent: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#FFF5EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#FFE8D1',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 6,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 4,
  },
  scrollContent: {
    flex: 1,
    paddingHorizontal: 20,
  },
  fieldContainer: {
    marginBottom: 20,
    marginTop: 8,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
    marginLeft: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    borderWidth: 1.5,
    borderColor: '#E8E8E8',
    borderRadius: 16,
    paddingHorizontal: 16,
    alignItems: 'center',
    height: 58,
    backgroundColor: '#FAFAFA',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#1A1A1A',
    paddingVertical: 0,
    marginLeft: 8,
  },
  inputFocused: {
    borderColor: '#E06C0E',
    backgroundColor: '#FFF9F5',
    borderWidth: 2,
    shadowColor: '#E06C0E',
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  inputError: {
    borderColor: '#FF3B30',
    backgroundColor: '#FFF5F5',
    borderWidth: 2,
  },
  iconWrapper: {
    width: 24,
    alignItems: 'center',
  },
  eyeIcon: {
    padding: 4,
    marginLeft: 8,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginLeft: 4,
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 13,
    marginLeft: 6,
    fontWeight: '500',
  },
  buttonContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 30,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#F5F5F5',
  },
  changePasswordButton: {
    backgroundColor: '#E06C0E',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    shadowColor: '#E06C0E',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  changePasswordButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    marginLeft: 8,
    letterSpacing: 0.5,
  },
});
