import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator
} from 'react-native';
import MaterialIcon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../../Context/NotificationContext';
import CustomAlert from '../Common/CustomAlert';

export default function LogoutConfirmationModal({ visible, onClose }) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const [successVisible, setSuccessVisible] = useState(false);
  const { logoutUser } = useNotification();
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });

  const markUserOffline = async (userId) => {
    try {
      if (!userId) {
        console.warn('⚠️ [LOGOUT] No user ID found, skipping offline status update');
        return;
      }

      console.log(`🔴 [LOGOUT] Marking user ${userId} as offline...`);

      // Get auth token before clearing
      const authToken = await AsyncStorage.getItem('authToken');

      if (!authToken) {
        console.warn('⚠️ [LOGOUT] No auth token found, skipping API call');
        return;
      }

      // Call API to mark user offline (if endpoint exists)
      // Note: Socket disconnect will also mark offline, but this ensures it happens
      try {
        // The socket disconnect on server side will handle marking offline
        // But we can also try to call an API if needed
        console.log('✅ [LOGOUT] User will be marked offline via socket disconnect');
      } catch (apiError) {
        console.error('❌ [LOGOUT] Error calling offline API:', apiError);
        // Don't block logout if API call fails
      }
    } catch (error) {
      console.error('❌ [LOGOUT] Error marking user offline:', error);
      // Don't block logout if this fails
    }
  };

  const handleConfirmLogout = async () => {
    try {
      // Get user ID and token BEFORE clearing storage
      const userId = await AsyncStorage.getItem('userId');
      const authToken = await AsyncStorage.getItem('authToken');

      console.log('🚪 [LOGOUT] Starting logout process for user:', userId);

      // Step 1: Mark user offline (socket disconnect will handle this, but ensure it happens)
      // The LiveTrackingEmitter cleanup will disconnect socket, which triggers server-side offline marking

      // Step 2: Clear notification context first (this will trigger LiveTrackingEmitter cleanup)
      logoutUser(); // This will stop live tracking immediately

      // Step 3: Clear AsyncStorage
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('userId');
      await AsyncStorage.removeItem('userEmail');
      await AsyncStorage.removeItem('userName');
      await AsyncStorage.removeItem('userRole');
      await AsyncStorage.removeItem('useBiometric');
      await AsyncStorage.removeItem('useTwoFactor');

      console.log('✅ [LOGOUT] Storage cleared, socket should be disconnected');

      onClose();

      // Small delay to ensure drawer/modal closes before showing success
      setTimeout(() => {
        setSuccessVisible(true);

        setTimeout(() => {
          setSuccessVisible(false);
          navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
          });
        }, 2000);
      }, 300);
    } catch (error) {
      console.log('Error clearing AsyncStorage:', error);
      console.log('Error clearing AsyncStorage:', error);
      setAlertConfig({
        visible: true,
        title: t('profile.logoutErrorTitle'),
        message: t('profile.logoutErrorMessage'),
        type: 'error',
      });
    }
  };

  return (
    <>
      {/* Logout Confirmation Modal */}
      <Modal
        visible={visible}
        animationIn="slideInUp"
        animationOut="slideOutDown"
        transparent
        onRequestClose={onClose}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPressOut={onClose}>
          <TouchableOpacity activeOpacity={1} style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('profile.logoutTitle')}</Text>
            <Text style={styles.modalMessage}>
              {t('profile.logoutMessage')}
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: '#f8f5f2' }]}
                onPress={onClose}>
                <Text style={{ color: '#E06C0E', fontWeight: 'bold' }}>
                  {t('profile.logoutCancel')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: '#E06C0E' }]}
                onPress={handleConfirmLogout}>
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>
                  {t('profile.logoutConfirm')}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Logout Success Modal */}
      <Modal
        transparent
        visible={successVisible}
        animationType="fade"
        onRequestClose={() => setSuccessVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.modalContainer}>
            <LinearGradient
              colors={['#FF9800', '#E06C0E']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.iconCircle}>
              <MaterialIcon name="check-circle" size={60} color="#fff" />
            </LinearGradient>

            <Text style={styles.modalTwoTitle}>
              {t('profile.logoutSuccessTitle')}
            </Text>
            <Text style={styles.modalTwoMessage}>
              {t('profile.logoutSuccessMessage')}
            </Text>
            <ActivityIndicator
              size="large"
              color="#E06C0E"
              style={styles.loader}
            />
          </View>
        </View>
      </Modal>


      {/* Error Alert */}
      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },

  modalContent: {
    backgroundColor: '#fff',
    padding: 22,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    width: '100%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
    color: '#333',
  },
  modalMessage: {
    fontSize: 14,
    color: '#555',
    textAlign: 'center',
    marginBottom: 22,
    lineHeight: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '85%',
    maxWidth: 360,
    padding: 30,
    backgroundColor: '#fff',
    borderRadius: 20,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
  },
  iconCircle: {
    borderRadius: 50,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTwoTitle: {
    fontSize: 22,
    color: '#E06C0E',
    fontWeight: '700',
    marginBottom: 10,
  },
  modalTwoMessage: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
  loader: {
    marginTop: 30,
  },
});

