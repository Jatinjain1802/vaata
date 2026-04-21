import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  BackHandler,
} from 'react-native';
import CustomAlert from '../Common/CustomAlert';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { API } from '../../Config/api';
import Icon from 'react-native-vector-icons/FontAwesome';
import Icon2 from 'react-native-vector-icons/FontAwesome5';
import Material from 'react-native-vector-icons/MaterialCommunityIcons';
import { activityLogger } from '../../utils/activityLogger';

import { useTranslation } from 'react-i18next';

export default function DashboardScreen() {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const [attendance, setAttendance] = useState(null);
  const [checkoutModalVisible, setCheckoutModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successAlertVisible, setSuccessAlertVisible] = useState(false);
  const [errorAlertConfig, setErrorAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
  });

  const fetchAttendance = useCallback(async () => {
    try {
      const userId = await AsyncStorage.getItem('userId');
      if (userId) {
        const response = await fetch(API.ATTENDANCE_BY_EMPLOYEE(userId));
        const data = await response.json();
        if (response.ok && Array.isArray(data)) {
          // Find today's record
          const today = new Date();
          const localDate = today.getFullYear() + '-' +
            String(today.getMonth() + 1).padStart(2, '0') + '-' +
            String(today.getDate()).padStart(2, '0');

          const record = data.find(item => item.date === localDate || item.date.startsWith(localDate));
          setAttendance(record || null);
        }
      }
    } catch (error) {
      console.error('Error fetching attendance:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchAttendance();
    }, [fetchAttendance]),
  );

  const handleCheckoutClick = () => {
    setCheckoutModalVisible(true);
  };

  const confirmCheckout = async () => {
    if (!attendance?.id) return;
    setLoading(true);
    try {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const checkOutTime = `${hours}:${minutes}`;

      const response = await fetch(API.ATTENDANCE_UPDATE(attendance.id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          check_out_time: checkOutTime,
        }),
      });

      if (response.ok) {
        setCheckoutModalVisible(false);
        fetchAttendance();
        // Format times for log (12h format)
        const formattedCheckIn = formatTime(attendance.check_in_time);
        const formattedCheckOut = formatTime(checkOutTime);
        activityLogger.logCheckOut(formattedCheckIn, formattedCheckOut);
        setSuccessAlertVisible(true);
      } else {
        const errorData = await response.json();
        setErrorAlertConfig({
          visible: true,
          title: 'Error',
          message: errorData.message || 'Failed to checkout',
        });
      }
    } catch (error) {
      console.error('Checkout error:', error);
      setErrorAlertConfig({
        visible: true,
        title: 'Error',
        message: 'An error occurred',
      });
    } finally {
      setLoading(false);
    }
  };

  const formatTime = time24 => {
    if (!time24 || time24 === 'N/A') return 'N/A';

    if (time24.includes('T')) {
      const date = new Date(time24);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    const [hours, minutes] = time24.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const hours12 = hours % 12 || 12;
    return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
  };

  return (
    <ScrollView style={styles.container}>
      {attendance?.check_in_time && (
        <View style={styles.attendanceCard}>
          {/* Header Row */}
          <View style={styles.attendanceHeader}>
            <View style={styles.attendanceHeaderLeft}>
              <View style={styles.attendanceIconWrapper}>
                <Material name="clock-check" size={28} color="#fff" />
              </View>
              <View style={styles.attendanceHeaderTextContainer}>
                <Text style={styles.attendanceHeaderTitle} numberOfLines={1} adjustsFontSizeToFit>{t('attendance.today')}</Text>
                <Text style={styles.attendanceHeaderSubtitle} numberOfLines={1}>
                  {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </Text>
              </View>
            </View>
            {!attendance.check_out_time ? (
              <View style={styles.activeStatusBadge}>
                <View style={styles.activeDot} />
                <Text style={styles.activeStatusText}>{t('attendance.active')}</Text>
              </View>
            ) : (
              <View style={styles.completedBadge}>
                <Material name="check-circle" size={14} color="#2E7D32" />
                <Text style={styles.completedBadgeText}>{t('attendance.done')}</Text>
              </View>
            )}
          </View>

          <View style={styles.attendanceTimeContainer}>
            {/* Check-in Time */}
            <View style={styles.attendanceTimeBlock}>
              <View style={styles.timeBlockIcon}>
                <Material name="login" size={18} color="#2E7D32" />
              </View>
              <View style={styles.timeBlockContent}>
                <Text style={styles.timeBlockLabel}>{t('attendance.checkIn')}</Text>
                <Text style={styles.timeBlockValue} numberOfLines={1} adjustsFontSizeToFit>
                  {formatTime(attendance.check_in_time)}
                </Text>
              </View>
            </View>

            {/* Arrow Divider */}
            <View style={styles.timeDivider}>
              <View style={styles.timeDividerLine} />
              <Material name="arrow-right" size={16} color="#E06C0E" />
              <View style={styles.timeDividerLine} />
            </View>

            {/* Check-out Time */}
            <View style={styles.attendanceTimeBlock}>
              <View style={[styles.timeBlockIcon, !attendance.check_out_time && styles.timeBlockIconPending]}>
                <Material
                  name="logout"
                  size={18}
                  color={attendance.check_out_time ? "#D32F2F" : "#999"}
                />
              </View>
              <View style={styles.timeBlockContent}>
                <Text style={styles.timeBlockLabel}>{t('attendance.checkOut')}</Text>
                {attendance.check_out_time ? (
                  <Text style={styles.timeBlockValue} numberOfLines={1} adjustsFontSizeToFit>
                    {formatTime(attendance.check_out_time)}
                  </Text>
                ) : (
                  <Text style={styles.timeBlockPending}>{t('attendance.pending')}</Text>
                )}
              </View>
            </View>
          </View>

          {/* Checkout Button */}
          {!attendance.check_out_time && (
            <TouchableOpacity
              style={styles.checkoutBtn}
              onPress={handleCheckoutClick}
              activeOpacity={0.8}>
              <Material name="clock-end" size={18} color="#fff" />
              <Text style={styles.checkoutBtnText}>{t('attendance.endShift')}</Text>
              <Material name="chevron-right" size={18} color="#fff" />
            </TouchableOpacity>
          )}
        </View>
      )}
      {/* Day Plan Banner Card */}
      <TouchableOpacity
        style={styles.productCatalogCard}
        onPress={() => navigation.navigate('DayPlan')}
        activeOpacity={0.8}>
        <View style={styles.productCatalogContent}>
          <View style={styles.productCatalogLeft}>
            <View style={styles.productCatalogIconContainer}>
              <Material name="calendar-month" size={32} color="#fff" />
            </View>
            <View style={styles.productCatalogTextContainer}>
              <Text style={styles.productCatalogTitle}>{t('dayplan.title')}</Text>
              <Text style={styles.productCatalogSubtitle}>
                {t('dayplan.subtitle')}
              </Text>
            </View>
          </View>
          <Material
            name="chevron-right"
            size={28}
            color="#E06C0E"
            style={styles.chevronIcon}
          />
        </View>
      </TouchableOpacity>
      <View style={styles.buttonGrid}>

        <MaterialButton
          // label={t('home.expense')}
          label={t('drawer.orders')}
          icon="clipboard-text"
          onPress={() => navigation.navigate('Orders')}
        />
        <FeatureButton
          label={t('home.forms')}
          icon="file-text"
          onPress={() => navigation.navigate('Forms')}
        />
        <MaterialButton
          label={t('home.expense')}
          icon="wallet"
          onPress={() => navigation.navigate('ExpenseClaims')}
        />
        <FeatureButton2
          label={t('home.stockOnHand')}
          icon="box-open"
          onPress={() => navigation.navigate('StockScreens')}
        />
        <MaterialButton
          label={t('home.attendance')}
          icon="clipboard-check"
          onPress={() => navigation.navigate('AttendaceScreen')}
        />
        <MaterialButton
          // label={t('home.expense')}
          label={t('home.salesTarget')}
          icon="target"
          onPress={() => navigation.navigate('SalesTarget')}
        />

      </View>



      <Modal
        visible={checkoutModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCheckoutModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.warningIconContainer}>
                <Material name="alert" size={32} color="#E06C0E" />
              </View>
              <Text style={styles.modalTitle}>{t('attendance.confirmTitle')}</Text>
            </View>
            <Text style={styles.modalMessage}>
              {t('attendance.confirmMessage')}
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setCheckoutModalVisible(false)}>
                <Text style={styles.cancelButtonText}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={confirmCheckout}>
                <Text style={styles.confirmButtonText}>
                  {loading ? t('login.pleaseWait') : t('attendance.yesCheckOut')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Success Alert - exits app on OK */}
      <CustomAlert
        visible={successAlertVisible}
        type="success"
        title={t('attendance.completedTitle')}
        message={t('attendance.completedMessage')}
        confirmText="OK"
        onClose={() => {
          setSuccessAlertVisible(false);
          BackHandler.exitApp();
        }}
      />

      {/* Error Alert */}
      <CustomAlert
        visible={errorAlertConfig.visible}
        type="error"
        title={errorAlertConfig.title}
        message={errorAlertConfig.message}
        confirmText="OK"
        onClose={() => setErrorAlertConfig(prev => ({ ...prev, visible: false }))}
      />
    </ScrollView>
  );
}

const FeatureButton = ({ label, icon, onPress }) => {
  return (
    <TouchableOpacity style={styles.featureButton} onPress={onPress}>
      <View style={styles.circle}>
        <Icon name={icon} size={28} color="#E06C0E" />
      </View>
      <Text style={styles.featureText}>{label}</Text>
    </TouchableOpacity>
  );
};

const FeatureButton2 = ({ label, icon, onPress }) => {
  return (
    <TouchableOpacity style={styles.featureButton} onPress={onPress}>
      <View style={styles.circle}>
        <Icon2 name={icon} size={28} color="#E06C0E" />
      </View>
      <Text style={styles.featureText}>{label}</Text>
    </TouchableOpacity>
  );
};

const MaterialButton = ({ label, icon, onPress }) => {
  return (
    <TouchableOpacity style={styles.featureButton} onPress={onPress}>
      <View style={styles.circle}>
        <Material name={icon} size={28} color="#E06C0E" />
      </View>
      <Text style={styles.featureText}>{label}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    padding: 20,
  },
  // Product Catalog Banner Card
  productCatalogCard: {
    borderWidth: 1,
    borderColor: '#E06C0E',
    backgroundColor: '#FFF7F2',
    borderRadius: 16,
    padding: 15,
    marginBottom: 13,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  productCatalogContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productCatalogLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  productCatalogIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E06C0E',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  productCatalogTextContainer: {
    flex: 1,
  },
  productCatalogTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#E06C0E',
    marginBottom: 4,
  },
  productCatalogSubtitle: {
    fontSize: 13,
    color: '#666',

  },
  // Attendance Card Styles - Matching Day Plan card
  attendanceCard: {
    borderWidth: 1,
    borderColor: '#E06C0E',
    backgroundColor: '#FFF7F2',
    borderRadius: 16,
    padding: 15,
    marginBottom: 13,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  attendanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  attendanceHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  attendanceHeaderTextContainer: {
    flex: 1,
  },
  attendanceIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E06C0E',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  attendanceHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#E06C0E',
    marginBottom: 2,
    flex: 1,
  },
  attendanceHeaderSubtitle: {
    fontSize: 12,
    color: '#888',
  },
  activeStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    flexShrink: 0,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4CAF50',
    marginRight: 5,
  },
  activeStatusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#2E7D32',
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    flexShrink: 0,
  },
  completedBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#2E7D32',
    marginLeft: 4,
  },
  attendanceTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 8,
    backgroundColor: '#FFFBF8',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e4e2e2ff'
  },
  attendanceTimeBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  timeBlockIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  timeBlockIconPending: {
    backgroundColor: '#F5F5F5',
  },
  timeBlockContent: {
    flex: 1,
  },
  timeBlockLabel: {
    fontSize: 10,
    color: '#888',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  timeBlockValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    flexShrink: 1,
  },
  timeBlockPending: {
    fontSize: 14,
    fontWeight: '600',
    color: '#BDBDBD',
    fontStyle: 'italic',
  },
  timeDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 6,
  },
  timeDividerLine: {
    flex: 1,
    width: 8,
    maxWidth: 12,
    height: 2,
    backgroundColor: '#FFE0C9',
    borderRadius: 1,
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E06C0E',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
    minHeight: 48,
  },
  checkoutBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    // elevation: 5,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  warningIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFF3E0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
  },
  modalMessage: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    flexWrap: 'wrap',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '45%',
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
  },
  confirmButton: {
    backgroundColor: '#E06C0E',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666',
  },
  confirmButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },

  chevronIcon: {
    marginLeft: 8,
  },
  // Card Section
  card: {
    backgroundColor: '#FFAD6A',
    borderRadius: 22,
    padding: 24,
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  name: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  cardNumber: {
    color: '#fff',
    marginTop: 6,
    marginBottom: 14,
  },
  balanceLabel: {
    color: '#d2fef7',
    fontSize: 14,
  },
  cardBrands: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  balance: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 4,
  },
  topUpButton: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  topUpText: {
    color: '#E06C0E',
    fontWeight: 'bold',
    fontSize: 14,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  // Feature Buttons
  buttonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  featureButton: {
    width: '47%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },

  circle: {
    width: 45,
    height: 45,
    borderRadius: 20,
    backgroundColor: '#FFF2E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  featureText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
    lineHeight: 18,
  },
});
