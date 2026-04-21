import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import axios from 'axios';
import Icon from 'react-native-vector-icons/FontAwesome';
import { useTranslation } from 'react-i18next';
import { API } from '../../Config/api';
import AuthFooter from '../../Components/Common/AuthFooter';
import CustomAlert from '../../Components/Common/CustomAlert';



export default function ResetContactScreen({ route, navigation }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isEmailFocused, setIsEmailFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });
  const { t } = useTranslation();

  const handleServerMessage = serverMessage => {
    switch (serverMessage) {
      case 'Email not found':
        return t('forgotPassword.emailNotFound');
      case 'OTP sent to your email':
        return t('forgotPassword.OTPsend');
      case 'Internal server error':
        return t('forgotPassword.InternalError');
      default:
        return t('login.defaultError');
    }
  };

  useEffect(() => {
    if (route.params?.email) {
      setEmail(route.params.email);
    }
  }, [route.params?.email]);

  const handleSendOTP = async () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let valid = true;

    if (!email) {
      setError(t('login.requiredEmail'));
      valid = false;
    } else if (!emailRegex.test(email)) {
      setError(t('login.validEmail'));
      valid = false;
    } else {
      setError('');
    }

    if (!valid) return;

    try {
      setLoading(true);
      const res = await axios.post(
        API.FORGOT_PASSWORD,
        { email },
      );

      navigation.navigate('Otp', { email });
    } catch (err) {
      console.log('Error: ', err?.message || JSON.stringify(err));
      setAlertConfig({
        visible: true,
        title: t('login.error'),
        message: handleServerMessage(err.response?.data?.message) || t('login.defaultError'),
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <View style={styles.container}>
        <View style={styles.topSection}>
          <Image
            source={require('../../Images/6225077.webp')}
            style={styles.topImage}
            resizeMode="contain"
          />
          <Text style={styles.description}>
            {t("forgotPassword.description")}
          </Text>

          {/* Email Input */}
          <View
            style={[
              styles.inputWrapper,
              { borderColor: isEmailFocused ? '#E06C0E' : '#ddd' },
            ]}>
            <Icon
              name="envelope"
              size={18}
              color={isEmailFocused ? '#E06C0E' : '#888'}
              style={{ marginRight: 10 }}
            />
            <TextInput
              style={styles.input}
              placeholder={t("login.email")}
              placeholderTextColor="#888"
              value={email}
              onChangeText={text => {
                setEmail(text);
                if (error) setError('');
              }}
              keyboardType="email-address"
              onFocus={() => setIsEmailFocused(true)}
              onBlur={() => setIsEmailFocused(false)}
            />
          </View>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>

        <View style={styles.bottomSection}>
          {/* Continue Button */}
          <TouchableOpacity
            style={[styles.continueBtn, loading && { opacity: 0.6 }]}
            onPress={handleSendOTP}
            disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.continueText}>{t("forgotPassword.sendText")}</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
      <View style={{ backgroundColor: '#fff' }}>
        <AuthFooter />
      </View>
      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setAlertConfig({ ...alertConfig, visible: false })}
      />
    </>
  );

}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    paddingBottom: 20,
  },
  bottomSection: {
    width: '100%',
    alignItems: 'center',
  },
  topSection: {
    alignItems: 'center',
  },
  topImage: {
    width: 380,
    height: 190,
    marginTop: 40,
    marginBottom: 20,
  },
  description: {
    fontSize: 14,
    color: '#444',
    textAlign: 'center',
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 6,
    width: '100%',
    backgroundColor: '#fff',
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#000',
  },
  continueBtn: {
    backgroundColor: '#E06C0E',
    borderRadius: 25,
    paddingVertical: 14,
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
  },
  continueText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorText: {
    color: 'red',
    fontSize: 12,
    marginTop: 5,
    alignSelf: 'flex-start',
    marginLeft: 5,
  },
});
