import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Platform,
  ActivityIndicator,
  Linking,
  FloatingAction,
  RefreshControl,
  Modal,
  TouchableWithoutFeedback,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import Share from 'react-native-share';
import RNFS from 'react-native-fs';
import { useNavigation, useRoute } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as ImagePicker from 'react-native-image-picker';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import PermissionModal from '../../Components/ExpenseClaims/PermissionModal';
import CustomAlert from '../../Components/Common/CustomAlert';
import AsyncStorage from '@react-native-async-storage/async-storage';
import locationService from '../../services/locationService';
import { API } from '../../Config/api';
import { getUserInfo } from '../../utils/getUserInfo';
import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import DeviceInfo from 'react-native-device-info';
import { createPaymentRequest } from '../../services/paymentService';

export default function DeliveryDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const queryClient = useQueryClient();
  const {
    shop: delivery,
    activeShopId,
    activeShopName,
    selectedDate,
  } = route.params || {};

  // Flow State: 'PENDING' | 'CHECKING_IN' | 'CHECKED_IN' | 'STATUS_SELECTED' | 'DELIVERING' | 'COMPLETED'
  const [visitStep, setVisitStep] = useState('PENDING'); // 'PENDING' | 'CHECKING_IN' | 'CHECKED_IN' | 'SEND_OTP' | 'COMPLETED'
  const [otp, setOtp] = useState('');
  const [isOtpVerifying, setIsOtpVerifying] = useState(false);
  const [checkInImage, setCheckInImage] = useState(null);
  const [podImage, setPodImage] = useState(null);
  const [checkInBattery, setCheckInBattery] = useState(null);
  const [checkInLocation, setCheckInLocation] = useState(null);
  const [permissionModalVisible, setPermissionModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deliveryStatus, setDeliveryStatus] = useState(
    delivery?.status || 'Pending',
  );
  const [orderDetails, setOrderDetails] = useState(delivery);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [invoiceModalVisible, setInvoiceModalVisible] = useState(false);
  const [visitId, setVisitId] = useState(null);
  const [closedReason, setClosedReason] = useState(''); // 'CLOSED' or 'OTHER'
  const [otherReasonText, setOtherReasonText] = useState('');
  const [verifiedItems, setVerifiedItems] = useState({}); // Track verified items in open box delivery
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [paymentProofUri, setPaymentProofUri] = useState(null);

  // Custom Alert State
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    onConfirm: null,
    confirmText: 'OK',
    showCancel: false,
  });

  const [activeCameraType, setActiveCameraType] = useState('CHECK_IN'); // 'CHECK_IN' or 'POD'

  useEffect(() => {
    if (delivery?.orderId) {
      fetchOrderDetails();
    }
  }, [delivery?.orderId]);

  useEffect(() => {
    loadVisitStatus();
  }, [deliveryStatus]);

  const calculateBalanceToCollect = () => {
    let currentDeliveredTotal = 0;
    orderDetails.items?.forEach(item => {
      const itemId = item.id || item.product_code;
      const accepted = typeof verifiedItems[itemId] === 'number' ? verifiedItems[itemId] : (verifiedItems[itemId] ? item.quantity : 0);
      currentDeliveredTotal += accepted * (item.unit_price || item.price || 0);
    });
    return Math.max(0, currentDeliveredTotal - (orderDetails.paid_amount || 0));
  };

  const loadVisitStatus = async () => {
    if (!delivery?.orderId) return;

    try {
      const token = await AsyncStorage.getItem('authToken');
      // Pass planId to ensure we only get the visit for THIS specific plan assignment
      const response = await axios.get(API.DELIVERY_VISIT_GET_BY_ORDER(delivery.orderId, delivery.planId), {
        headers: { Authorization: `Bearer ${token}` }
      });

      const visitData = response.data;
      if (visitData) {
        setVisitId(String(visitData.id));

        // Try loading locally persisted state first
        const persistedStep = await AsyncStorage.getItem(`visitStep_${delivery.orderId}`);
        const persistedItems = await AsyncStorage.getItem(`verifiedItems_${delivery.orderId}`);

        if (visitData.status === 'COMPLETED' || visitData.status === 'ON_HOLD') {
          setVisitStep('COMPLETED');
        } else if (persistedStep && persistedItems) {
          // If we have local progress for this active visit, restore it
          setVisitStep(persistedStep);
          setVerifiedItems(JSON.parse(persistedItems));
          console.log(`[Delivery] Restored persisted state for order ${delivery.orderId}: ${persistedStep}`);
        } else {
          setVisitStep('CHECKED_IN');
        }
      } else {
        // No visit record for this Order + Plan combo.
        setVisitStep('PENDING');
      }
    } catch (error) {
      console.error('Error loading visit status:', error);
    }
  };

  const saveVisitStep = async (step) => {
    setVisitStep(step);
    if (delivery?.orderId) {
      await AsyncStorage.setItem(`visitStep_${delivery.orderId}`, step);
    }
  };

  const clearPersistedVisitState = async () => {
    if (delivery?.orderId) {
      await AsyncStorage.removeItem(`visitStep_${delivery.orderId}`);
      await AsyncStorage.removeItem(`verifiedItems_${delivery.orderId}`);
    }
  };

  const performCheckIn = async () => {
    if (!checkInImage) {
      showAlert('Photo Required', 'Please take a shop photo to check-in.', 'warning');
      return;
    }

    setLoading(true);
    try {
      // 1. Get Battery percentage (with fallback)
      let batteryPercent = 0;
      try {
        const batteryLevel = await DeviceInfo.getBatteryLevel();
        batteryPercent = Math.round(batteryLevel * 100);
      } catch (err) {
        console.warn('Could not get battery level:', err);
      }
      setCheckInBattery(batteryPercent);

      // 2. Get Location (with error handling)
      let location = null;
      try {
        location = await locationService.getCurrentLocation();
      } catch (err) {
        console.warn('Could not get location:', err);
      }
      setCheckInLocation(location);

      // 3. Prepare API Call
      const token = await AsyncStorage.getItem('authToken');
      const userInfo = await getUserInfo();
      const employeeId = userInfo?.id;

      // Get shopId from multiple possible sources
      const shopId = orderDetails?.shopid || delivery?.shopid || activeShopId;

      console.log(`[DELIVERY CHECK-IN] EmpID: "${employeeId}", Shop: ${shopId}, Order: ${delivery.orderId}`);

      if (!employeeId || employeeId === 'N/A' || !shopId) {
        showAlert('Error', 'Could not identify Employee or Shop. Please try logging out and logging in again.', 'error');
        setLoading(false);
        return;
      }

      // 4. Create FormData
      const formData = new FormData();
      formData.append('employee_id', String(employeeId));
      formData.append('shop_id', String(shopId));

      // Format: YYYY-MM-DD HH:mm:ss in Local IST Time
      const now = new Date();
      const offset = now.getTimezoneOffset() * 60000; // time zone offset in milliseconds
      const localISOTime = new Date(now.getTime() - offset).toISOString().slice(0, 19).replace('T', ' ');
      const checkInTime = localISOTime;
      formData.append('check_in_time', checkInTime);

      if (location) {
        formData.append('latitude', String(location.latitude));
        formData.append('longitude', String(location.longitude));
      }

      // Handle URI correctly for Android & iOS
      // On some Android versions, if the URI is not prefixed with 'file://', Axios/FormData might fail.
      const photoUri = Platform.OS === 'android' && !checkInImage.startsWith('file://') && !checkInImage.startsWith('content://')
        ? `file://${checkInImage}`
        : checkInImage;

      formData.append('emp_selfie_pic', {
        uri: photoUri,
        type: 'image/jpeg',
        name: `shop_visit_${shopId}_${Date.now()}.jpg`,
      });

      formData.append('battery_percent', String(batteryPercent));

      formData.append('order_id', String(delivery.orderId));
      formData.append('plan_id', String(delivery.planId));

      // 5. API Request
      const response = await axios.post(API.DELIVERY_VISIT_CHECKIN, formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        timeout: 15000,
      });

      if (response.data.success) {
        const newVisitId = response.data.id;
        console.log('[CheckIn] Success response:', response.data);

        if (newVisitId) {
          setVisitId(String(newVisitId));
          saveVisitStep('CHECKED_IN');

          showAlert(
            'Checked In',
            `Checked in successfully at ${new Date().toLocaleTimeString()}`,
            'success'
          );
        } else {
          // If success is true but ID is missing, we have a sync issue
          console.error('[CheckIn] Success returned but Visit ID is missing!', response.data);
          throw new Error('Server saved check-in but did not return a Visit ID. Please try again.');
        }
      } else {
        throw new Error(response.data.message || 'Server returned failure');
      }
    } catch (error) {
      console.error('Check-in Error:', error?.message || 'An unknown error occurred');
      const msg = error.response?.data?.message || error.message || 'Check-in failed';
      showAlert('Check-in Failed', msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleProcessReturn = async () => {
    if (!closedReason) {
      showAlert('Selection Required', 'Please select a reason for the return.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('authToken');
      const userInfo = await getUserInfo();

      // 1. Identify items being returned
      const itemsToReturn = [];
      orderDetails.items?.forEach(item => {
        const itemId = item.id || item.product_code;
        // If it was just a boolean (old style), convert to number
        const val = verifiedItems[itemId];
        const acceptedQty = typeof val === 'number' ? val : (val ? item.quantity : 0);

        if (acceptedQty < item.quantity) {
          itemsToReturn.push({
            product_code: item.product_code,
            product_name: item.product_name,
            quantity_returned: item.quantity - acceptedQty,
            reason: closedReason + (otherReasonText ? `: ${otherReasonText}` : '')
          });
        }
      });

      const isFullReturn = itemsToReturn.length === (orderDetails.items?.length || 0) &&
        itemsToReturn.every(r => {
          const original = orderDetails.items.find(oi => oi.product_code === r.product_code);
          return r.quantity_returned === original?.quantity;
        });

      // 2. Format items for API
      const formattedItems = itemsToReturn;

      // 3. Create Return Record
      const returnData = {
        order_id: orderDetails.orderId,
        visit_id: visitId,
        employee_id: userInfo?.id,
        return_type: isFullReturn ? 'FULL' : 'PARTIAL',
        reason: closedReason + (otherReasonText ? `: ${otherReasonText}` : ''),
        items: formattedItems
      };

      const response = await axios.post(API.ORDER_RETURN_CREATE, returnData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        // 4. Finish the visit (similar to performCheckout)
        const checkOutTime = new Date().toISOString().slice(0, 19).replace('T', ' ');
        await axios.put(API.DELIVERY_VISIT_CHECKOUT(visitId), {
          check_out_time: checkOutTime,
          checkout_reason: isFullReturn ? 'Customer Refused Delivery' : 'Partial Return Recorded',
          order_id: orderDetails.orderId,
          status: isFullReturn ? 'ON_HOLD' : 'COMPLETED'
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        queryClient.invalidateQueries({ queryKey: ['deliveryPlans'] });

        showAlert(
          'Return Processed',
          isFullReturn ? 'The order has been marked as Refused/Returned.' : 'The partial return has been recorded.',
          'success',
          () => {
            clearPersistedVisitState();
            navigation.goBack();
          }
        );
      }
    } catch (error) {
      console.error('Process Return Error:', error);
      showAlert('Error', 'Failed to process the return. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const performCheckout = async (reason = 'Normal') => {
    if (!visitId) {
      console.error('[Checkout] Cannot proceed: visitId is null');
      showAlert(
        'Visit ID Missing',
        'We could not find your active visit ID. Please go back and try to Check-in again.',
        'error'
      );
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('authToken');
      const now = new Date();
      const offset = now.getTimezoneOffset() * 60000;
      const localISOTime = new Date(now.getTime() - offset).toISOString().slice(0, 19).replace('T', ' ');
      const checkOutTime = localISOTime;

      let finalStatus = 'COMPLETED';
      let orderDeliveryStatus = 'Completed';

      if (reason === 'CLOSED' || reason === 'OTHER') {
        finalStatus = 'ON_HOLD';
        orderDeliveryStatus = 'On Hold';
      }

      // Map 'OTHER' to the actual text content
      const finalReasonText = reason === 'OTHER' ? otherReasonText : (reason === 'CLOSED' ? 'Shop Closed' : reason);

      // Send as simple JSON object
      const payload = {
        check_out_time: checkOutTime,
        checkout_reason: finalReasonText,
        status: finalStatus
      };

      // 1. Call Delivery Visit Checkout API (JSON request)
      const response = await axios.put(API.DELIVERY_VISIT_CHECKOUT(visitId), payload, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.data.success) {
        // 2. Update status and step locally for immediate UI update
        setDeliveryStatus(orderDeliveryStatus);
        setVisitStep('COMPLETED');

        // 3. Update Order Status if unserviceable
        if (reason !== 'Normal' && delivery?.orderId) {
          try {
            await axios.patch(API.ORDER_UPDATE_DELIVERY_STATUS(delivery.orderId), {
              delivery_status: 'On Hold',
              status_reason: reason === 'CLOSED' ? 'Shop Closed' : otherReasonText
            }, {
              headers: { Authorization: `Bearer ${token}` }
            });
          } catch (statusErr) {
            console.warn('Order status update failed:', statusErr?.message || 'Unknown error');
          }
        }

        clearPersistedVisitState();
        showAlert('Visit Completed', 'Visit has been closed successfully.', 'success');
      } else {
        throw new Error(response.data.message || 'Checkout failed on server');
      }
    } catch (error) {
      console.error('Checkout Error:', error?.message || 'An unknown error occurred');
      showAlert('Error', error?.message || 'Checkout failed. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOTP = async () => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      const response = await axios.post(API.DELIVERY_OTP_SEND(delivery.orderId), {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        showAlert('OTP Sent', `A verification code has been sent to the customer.${process.env.NODE_ENV === 'development' ? ` (Dev: ${response.data.otp})` : ''}`, 'info');
      }
    } catch (error) {
      console.error('Send OTP Error:', error);
      showAlert('Error', 'Failed to send OTP. Please try again.', 'error');
    }
  };

  const handleVerifyOTP = async () => {
    if (otp.length < 6) return;
    setIsOtpVerifying(true);
    try {
      const token = await AsyncStorage.getItem('authToken');
      const response = await axios.post(API.DELIVERY_OTP_VERIFY(delivery.orderId), { otp }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        // Transition to Open Box Delivery instead of COMPLETED directly
        setVisitStep('OPEN_BOX_DELIVERY');
        showAlert('Success', 'OTP Verified! Please proceed with Open Box Delivery.', 'success');
      } else {
        showAlert('Invalid OTP', 'The OTP you entered is incorrect.', 'error');
      }
    } catch (error) {
      console.error('Verify OTP Error:', error);
      showAlert('Error', error.response?.data?.message || 'Verification failed.', 'error');
    } finally {
      setIsOtpVerifying(false);
    }
  };

  const toggleItemVerify = (itemId, maxQty) => {
    setVerifiedItems(prev => {
      const current = prev[itemId];
      let nextState;
      if (typeof current === 'number') {
        nextState = { ...prev, [itemId]: current === maxQty ? 0 : maxQty };
      } else {
        nextState = { ...prev, [itemId]: maxQty };
      }

      // Persist to storage
      if (delivery?.orderId) {
        AsyncStorage.setItem(`verifiedItems_${delivery.orderId}`, JSON.stringify(nextState));
      }
      return nextState;
    });
  };

  const updateItemQty = (itemId, delta, maxQty) => {
    setVerifiedItems(prev => {
      const current = typeof prev[itemId] === 'number' ? prev[itemId] : (prev[itemId] ? maxQty : 0);
      const next = Math.max(0, Math.min(maxQty, current + delta));
      const nextState = { ...prev, [itemId]: next };

      // Persist to storage
      if (delivery?.orderId) {
        AsyncStorage.setItem(`verifiedItems_${delivery.orderId}`, JSON.stringify(nextState));
      }
      return nextState;
    });
  };

  const resetVisitFlow = () => {
    setVisitStep('PENDING');
    setVisitId(null);
    setCheckInImage(null);
    clearPersistedVisitState();
    showAlert('Flow Reset', 'Visit flow has been reset. Please start again.', 'info');
  };

  const renderVisitFlow = () => {
    // Safety Check: If we are in an advanced step but missing visitId, 
    // it's a corrupted state (probably started on another device or cleared storage)
    if (visitStep !== 'PENDING' && visitStep !== 'CHECKING_IN' && visitStep !== 'COMPLETED' && !visitId) {
      return (
        <View style={styles.flowCard}>
          <MaterialCommunityIcons name="alert-decagram-outline" size={48} color="#F44336" />
          <Text style={styles.flowTitle}>Visit Data Incomplete</Text>
          <Text style={styles.flowSub}>We couldn't find an active Visit ID for this session. Please reset and start again.</Text>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: '#F44336' }]}
            onPress={resetVisitFlow}>
            <Text style={styles.btnText}>Reset Visit Flow</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (deliveryStatus === 'Completed' || deliveryStatus === 'On Hold' || deliveryStatus === 'Returned' || deliveryStatus === 'Cancelled' || visitStep === 'COMPLETED') {
      const isHold = deliveryStatus === 'On Hold';
      const isReturned = deliveryStatus === 'Returned';
      const isCancelled = deliveryStatus === 'Cancelled';

      let iconName = "checkmark-circle";
      let iconColor = "#4CAF50";
      let statusLabel = "Delivery Completed";
      let bgColor = "#fff";
      let borderColor = "#4CAF5020";

      if (isHold) {
        iconName = "pause-circle";
        iconColor = "#FF9800";
        statusLabel = "Delivery on Hold";
        bgColor = "#FFF4E5";
        borderColor = "#FF9800";
      } else if (isReturned || isCancelled) {
        iconName = isCancelled ? "close-circle" : "undo-circle";
        iconColor = "#F44336";
        statusLabel = isCancelled ? "Order Cancelled / Refused" : "Partial Return Recorded";
        bgColor = "#FFEBEE";
        borderColor = "#F44336";
      }

      return (
        <View style={[styles.completedCard, { backgroundColor: bgColor, borderColor: borderColor }]}>
          <Ionicons
            name={iconName}
            size={48}
            color={iconColor}
          />
          <Text style={[styles.completedText, { color: iconColor }]}>
            {statusLabel}
          </Text>
          {(isReturned || isCancelled) && (
            <Text style={{ fontSize: 12, color: '#666', marginTop: 8, fontWeight: '500' }}>
              Reference record was submitted to backend.
            </Text>
          )}
        </View>
      );
    }

    switch (visitStep) {
      case 'PENDING':
        return (
          <View style={styles.flowCard}>
            <MaterialCommunityIcons name="map-marker-radius" size={48} color="#E06C0E" />
            <Text style={styles.flowTitle}>Arrived at Shop?</Text>
            <Text style={styles.flowSub}>Start your visit process by marking your arrival.</Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => saveVisitStep('CHECKING_IN')}>
              <Text style={styles.btnText}>I've Arrived</Text>
            </TouchableOpacity>
          </View>
        );
      case 'CHECKING_IN':
        return (
          <View style={styles.flowCard}>
            <View style={styles.flowStepHeader}>
              <Ionicons name="camera-outline" size={24} color="#E06C0E" />
              <Text style={styles.flowTitle}>Check-in Details</Text>
            </View>
            <Text style={styles.flowSub}>Please capture a photo of the shop facade to proceed.</Text>

            <TouchableOpacity
              style={styles.cameraBox}
              onPress={() => {
                setActiveCameraType('CHECK_IN');
                handleCameraPress();
              }}>
              {checkInImage ? (
                <View style={styles.imageWrapper}>
                  <Image source={{ uri: checkInImage }} style={styles.capturedImage} />
                  <View style={styles.reTakeBadge}>
                    <Ionicons name="refresh" size={16} color="#fff" />
                    <Text style={styles.reTakeText}>Retake</Text>
                  </View>
                </View>
              ) : (
                <View style={styles.cameraPlaceholder}>
                  <Ionicons name="camera" size={48} color="#ccc" />
                  <Text style={styles.cameraPlaceholderText}>Tap to Capture Photo</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.primaryBtn, !checkInImage && styles.disabledBtn]}
              onPress={performCheckIn}
              disabled={!checkInImage || loading}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="log-in-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
                  <Text style={styles.btnText}>Check-in Now</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        );
      case 'CHECKED_IN':
        return (
          <View style={styles.flowCard}>
            <Ionicons name="checkmark-done-circle" size={48} color="#4CAF50" />
            <Text style={styles.flowTitle}>Checked In Successfully</Text>
            <Text style={styles.flowSub}>What is the shop status?</Text>
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
              <TouchableOpacity
                style={[styles.statusBtn, { borderColor: '#4CAF50' }]}
                onPress={() => saveVisitStep('PROCEED_TO_DELIVERY')}>
                <Text style={{ color: '#4CAF50', fontWeight: 'bold' }}>Open</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.statusBtn, { borderColor: '#F44336' }]}
                onPress={() => saveVisitStep('CLOSED_OR_OTHER')}>
                <Text style={{ color: '#F44336', fontWeight: 'bold' }}>Closed / Other</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      case 'CLOSED_OR_OTHER':
        return (
          <View style={styles.flowCard}>
            <MaterialCommunityIcons name="alert-circle-outline" size={48} color="#F44336" />
            <Text style={styles.flowTitle}>Why is the shop unserviceable?</Text>
            <Text style={styles.flowSub}>Select a reason to end the visit.</Text>

            <View style={{ width: '100%', gap: 10, marginTop: 15 }}>
              <TouchableOpacity
                style={[styles.reasonBtn, closedReason === 'CLOSED' && styles.activeReasonBtn]}
                onPress={() => setClosedReason('CLOSED')}>
                <Ionicons name="lock-closed-outline" size={20} color={closedReason === 'CLOSED' ? '#fff' : '#666'} />
                <Text style={[styles.reasonText, closedReason === 'CLOSED' && styles.activeReasonText]}>Shop is Closed</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.reasonBtn, closedReason === 'OTHER' && styles.activeReasonBtn]}
                onPress={() => setClosedReason('OTHER')}>
                <Ionicons name="help-circle-outline" size={20} color={closedReason === 'OTHER' ? '#fff' : '#666'} />
                <Text style={[styles.reasonText, closedReason === 'OTHER' && styles.activeReasonText]}>Other Reason</Text>
              </TouchableOpacity>

              {closedReason === 'OTHER' && (
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Specify Reason:</Text>
                  <TextInput
                    style={styles.reasonInput}
                    placeholder="Describe the reason here..."
                    value={otherReasonText}
                    onChangeText={setOtherReasonText}
                    multiline
                    placeholderTextColor="#999"
                  />
                </View>
              )}
            </View>

            <View style={styles.flowActions}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => saveVisitStep('CHECKED_IN')}>
                <Text style={styles.secondaryBtnText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.primaryBtn, { flex: 2, marginTop: 0 }, (!closedReason || (closedReason === 'OTHER' && !otherReasonText)) && styles.disabledBtn]}
                disabled={!closedReason || (closedReason === 'OTHER' && !otherReasonText) || loading}
                onPress={() => performCheckout(closedReason)}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Finish Visit</Text>}
              </TouchableOpacity>
            </View>
          </View>
        );
      case 'PROCEED_TO_DELIVERY':
        return (
          <View style={styles.flowCard}>
            <MaterialCommunityIcons name="truck-delivery" size={48} color="#2196F3" />
            <Text style={styles.flowTitle}>Ready to Deliver?</Text>
            <Text style={styles.flowSub}>The shop is open. Let's start the delivery process.</Text>
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: '#2196F3' }]}
              onPress={() => {
                handleSendOTP();
                saveVisitStep('SEND_OTP');
              }}>
              <Text style={styles.btnText}>Proceed to Delivery</Text>
            </TouchableOpacity>
          </View>
        );
      case 'SEND_OTP':
        return (
          <View style={styles.flowCard}>
            <View style={styles.iconCirclePurple}>
              <Ionicons name="shield-checkmark-outline" size={32} color="#673AB7" />
            </View>
            <Text style={styles.flowTitle}>Verification Required</Text>
            <Text style={styles.flowSub}>Enter the 6-digit code sent to customer</Text>

            <View style={styles.otpWrapper}>
              {/* Visible digit boxes */}
              <View style={styles.digitRow}>
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <View
                    key={index}
                    style={[
                      styles.digitBox,
                      otp.length === index && styles.digitBoxActive,
                      otp.length > index && styles.digitBoxFilled
                    ]}
                  >
                    <Text style={styles.digitText}>{otp[index] || ""}</Text>
                  </View>
                ))}
              </View>

              {/* Hidden TextInput handling everything */}
              <TextInput
                style={styles.hiddenInput}
                value={otp}
                onChangeText={setOtp}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus={true}
              />
            </View>

            <View style={styles.flowActions}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => {
                  setOtp('');
                  saveVisitStep('CHECKED_IN');
                }}>
                <Text style={styles.secondaryBtnText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  { flex: 2, marginTop: 0, backgroundColor: '#673AB7' },
                  (otp.length < 6 || isOtpVerifying) && styles.disabledBtn
                ]}
                disabled={otp.length < 6 || isOtpVerifying}
                onPress={handleVerifyOTP}>
                {isOtpVerifying ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Verify Delivery</Text>}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.resendBtn}
              onPress={() => {
                setOtp('');
                handleSendOTP();
              }}
              disabled={isOtpVerifying}>
              <Ionicons name="refresh-circle" size={18} color="#673AB7" />
              <Text style={styles.resendText}>Resend Code</Text>
            </TouchableOpacity>
          </View>
        );
      case 'OPEN_BOX_DELIVERY':
        const totalItemsCount = orderDetails.items?.length || 0;

        // Calculate verified status based on quantity
        const itemsStatus = orderDetails.items?.map(item => {
          const itemId = item.id || item.product_code;
          const val = verifiedItems[itemId];
          const accepted = typeof val === 'number' ? val : (val ? item.quantity : 0);
          return {
            id: itemId,
            accepted,
            total: item.quantity,
            isFullyVerified: accepted === item.quantity,
            isPartiallyVerified: accepted > 0 && accepted < item.quantity,
            isRejected: accepted === 0
          };
        }) || [];

        const verifiedCount = itemsStatus.filter(s => s.isFullyVerified).length;
        const allVerified = itemsStatus.every(s => s.isFullyVerified);
        const allRejected = itemsStatus.every(s => s.isRejected);

        return (
          <View style={styles.flowCard}>
            <View style={styles.iconCircleBlue}>
              <MaterialCommunityIcons name="package-variant-closed" size={32} color="#2196F3" />
            </View>
            <Text style={styles.flowTitle}>Open Box Delivery</Text>
            <Text style={styles.flowSub}>
              {allVerified ? 'All items accepted' : `${verifiedCount} of ${totalItemsCount} items fully accepted`}
            </Text>

            <ScrollView
              style={[styles.itemsCheckList, { width: '100%', maxHeight: 400 }]}
              nestedScrollEnabled={true}
              showsVerticalScrollIndicator={true}
            >
              {orderDetails.items?.map((item, idx) => {
                const itemId = item.id || item.product_code;
                const status = itemsStatus.find(s => s.id === itemId);
                const isFullyVerified = status?.isFullyVerified;

                return (
                  <View key={idx} style={[styles.itemCheckRow, isFullyVerified && styles.itemCheckRowActive, { flexDirection: 'column', alignItems: 'flex-start', paddingVertical: 12 }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 8 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.itemCheckName, isFullyVerified && styles.itemCheckTextActive]}>
                          {item.product_name}
                        </Text>
                        <Text style={styles.itemCheckQty}>Total ordered: {item.quantity}</Text>
                      </View>
                      <TouchableOpacity onPress={() => toggleItemVerify(itemId, item.quantity)}>
                        <Ionicons
                          name={isFullyVerified ? "checkbox" : (status?.isRejected ? "square-outline" : "remove-circle-outline")}
                          size={24}
                          color={isFullyVerified ? "#4CAF50" : (status?.isRejected ? "#ddd" : "#FFA500")}
                        />
                      </TouchableOpacity>
                    </View>

                    {/* Quantity Stepper */}
                    <View style={styles.qtySelectorContainer}>
                      <Text style={styles.qtyLabel}>Accepted Quantity:</Text>
                      <View style={styles.qtyStepper}>
                        <TouchableOpacity
                          style={styles.qtyBtn}
                          onPress={() => updateItemQty(itemId, -1, item.quantity)}>
                          <Ionicons name="remove" size={16} color="#E06C0E" />
                        </TouchableOpacity>
                        <Text style={styles.qtyVal}>{status?.accepted || 0}</Text>
                        <TouchableOpacity
                          style={styles.qtyBtn}
                          onPress={() => updateItemQty(itemId, 1, item.quantity)}>
                          <Ionicons name="add" size={16} color="#4CAF50" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                );
              })}
            </ScrollView>

            <View style={styles.flowActions}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => saveVisitStep('SEND_OTP')}>
                <Text style={styles.secondaryBtnText}>Back</Text>
              </TouchableOpacity>
              {allVerified ? (
                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    { flex: 2, marginTop: 0, backgroundColor: '#4CAF50' },
                    loading && styles.disabledBtn
                  ]}
                  disabled={loading}
                  onPress={() => {
                    const balance = calculateBalanceToCollect();
                    if (orderDetails?.payment_status === 'PAID' || balance <= 0) {
                      handleUpdateStatus('Completed');
                    } else {
                      saveVisitStep('PAYMENT_COLLECTION');
                    }
                  }}>
                  {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Product Handover</Text>}
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    { flex: 2, marginTop: 0, backgroundColor: '#F44336' },
                    loading && styles.disabledBtn
                  ]}
                  disabled={loading}
                  onPress={() => saveVisitStep('REPORT_RETURN')}>
                  <Text style={styles.btnText}>{allRejected ? 'Full Refusal' : 'Report Return'}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        );
      case 'REPORT_RETURN':
        const itemsToReturn = orderDetails.items?.filter(item => !verifiedItems[item.id || item.product_code]) || [];
        const isFullReturn = itemsToReturn.length === (orderDetails.items?.length || 0);

        return (
          <View style={styles.flowCard}>
            <View style={[styles.iconCirclePurple, { backgroundColor: '#F4433620' }]}>
              <MaterialCommunityIcons name="undo-variant" size={32} color="#F44336" />
            </View>
            <Text style={styles.flowTitle}>{isFullReturn ? 'Full Refusal' : 'Partial Return'}</Text>
            <Text style={styles.flowSub}>Why should we process this return?</Text>

            <View style={{ width: '100%', gap: 10, marginTop: 15 }}>
              <TouchableOpacity
                style={[styles.reasonBtn, closedReason === 'DAMAGED' && styles.activeReasonBtn]}
                onPress={() => setClosedReason('DAMAGED')}>
                <MaterialCommunityIcons name="package-variant-remove" size={20} color={closedReason === 'DAMAGED' ? '#fff' : '#666'} />
                <Text style={[styles.reasonText, closedReason === 'DAMAGED' && styles.activeReasonText]}>Damaged Item</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.reasonBtn, closedReason === 'WRONG_ITEM' && styles.activeReasonBtn]}
                onPress={() => setClosedReason('WRONG_ITEM')}>
                <MaterialCommunityIcons name="tag-off-outline" size={20} color={closedReason === 'WRONG_ITEM' ? '#fff' : '#666'} />
                <Text style={[styles.reasonText, closedReason === 'WRONG_ITEM' && styles.activeReasonText]}>Wrong Product Delivered</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.reasonBtn, closedReason === 'OTHER' && styles.activeReasonBtn]}
                onPress={() => setClosedReason('OTHER')}>
                <Ionicons name="help-circle-outline" size={20} color={closedReason === 'OTHER' ? '#fff' : '#666'} />
                <Text style={[styles.reasonText, closedReason === 'OTHER' && styles.activeReasonText]}>Other / Customer Denied</Text>
              </TouchableOpacity>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Additional Comments:</Text>
                <TextInput
                  style={styles.reasonInput}
                  placeholder="Explain the refusal here..."
                  value={otherReasonText}
                  onChangeText={setOtherReasonText}
                  multiline
                  placeholderTextColor="#999"
                />
              </View>
            </View>

            <View style={styles.flowActions}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => saveVisitStep('OPEN_BOX_DELIVERY')}>
                <Text style={styles.secondaryBtnText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  { flex: 2, marginTop: 0, backgroundColor: '#F44336' },
                  (!closedReason || loading) && styles.disabledBtn
                ]}
                disabled={!closedReason || loading}
                onPress={() => {
                  // Logic: If there were SOME accepted items, we still need payment for them!
                  const hasAcceptedItems = orderDetails.items?.some(item => {
                    const itemId = item.id || item.product_code;
                    const accepted = typeof verifiedItems[itemId] === 'number' ? verifiedItems[itemId] : (verifiedItems[itemId] ? item.quantity : 0);
                    return accepted > 0;
                  });

                  if (hasAcceptedItems) {
                    const balance = calculateBalanceToCollect();
                    if (orderDetails?.payment_status === 'PAID' || balance <= 0) {
                      handleProcessReturn(); // Proceed to finish with return record
                    } else {
                      saveVisitStep('PAYMENT_COLLECTION');
                    }
                  } else {
                    // All items rejected
                    handleProcessReturn();
                  }
                }}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>{allRejected ? 'Full Refusal' : 'Submit & Collect'}</Text>}
              </TouchableOpacity>
            </View>
          </View>
        );
      case 'PAYMENT_COLLECTION':
        const currentDeliveredTotal = orderDetails.items?.reduce((acc, item) => {
          const itemId = item.id || item.product_code;
          const accepted = typeof verifiedItems[itemId] === 'number' ? verifiedItems[itemId] : (verifiedItems[itemId] ? item.quantity : 0);
          return acc + (accepted * (item.unit_price || item.price || 0));
        }, 0) || 0;

        const balanceToCollect = Math.max(0, currentDeliveredTotal - (orderDetails.paid_amount || 0));

        const paymentMethods = [
          { id: 'upi', label: 'UPI / Scan', icon: 'cellphone-nfc' },
          { id: 'cash', label: 'Cash', icon: 'cash' },
          { id: 'cheque', label: 'Cheque', icon: 'book-open-outline' },
        ];

        return (
          <View style={styles.flowCard}>
            <View style={styles.iconCircleOrange}>
              <MaterialCommunityIcons name="cash-register" size={32} color="#E06C0E" />
            </View>
            <Text style={styles.flowTitle}>Payment Collection</Text>

            <View style={styles.amountBox}>
              <View style={{ width: '100%', borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 8, marginBottom: 8 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text style={{ fontSize: 13, color: '#666' }}>Delivered Total:</Text>
                  <Text style={{ fontSize: 13, color: '#333', fontWeight: '600' }}>₹{currentDeliveredTotal.toLocaleString('en-IN')}</Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 13, color: '#666' }}>Already Paid:</Text>
                  <Text style={{ fontSize: 13, color: '#4CAF50', fontWeight: '600' }}>- ₹{Number(orderDetails.paid_amount || 0).toLocaleString('en-IN')}</Text>
                </View>
              </View>

              <Text style={styles.amountLabel}>Remaining to Collect:</Text>
              <Text style={styles.amountValue}>₹{balanceToCollect.toLocaleString('en-IN')}</Text>
            </View>

            {orderDetails?.payment_status === 'PAID' || balanceToCollect <= 0 ? (
              <View style={styles.paidBadge}>
                <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                <Text style={styles.paidText}>
                  {balanceToCollect <= 0 ? 'Payment Settled (Already Paid)' : 'Order Already Paid Online'}
                </Text>
              </View>
            ) : (
              <>
                <Text style={[styles.flowSub, { marginBottom: 10 }]}>Select receiving method:</Text>
                <View style={styles.methodGrid}>
                  {paymentMethods.map((method) => (
                    <TouchableOpacity
                      key={method.id}
                      style={[
                        styles.methodCard,
                        selectedPaymentMethod === method.id && styles.methodCardActive,
                      ]}
                      onPress={() => setSelectedPaymentMethod(method.id)}
                    >
                      <MaterialCommunityIcons
                        name={method.icon}
                        size={24}
                        color={selectedPaymentMethod === method.id ? '#E06C0E' : '#6B7280'}
                      />
                      <Text style={[styles.methodLabel, selectedPaymentMethod === method.id && styles.methodLabelActive]}>
                        {method.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.flowSub, { marginTop: 15, marginBottom: 8 }]}>Payment Proof (Mandatory):</Text>
                <TouchableOpacity
                  style={styles.cameraBoxSmall}
                  onPress={() => {
                    setActiveCameraType('PAYMENT_PROOF');
                    handleCameraPress();
                  }}>
                  {paymentProofUri ? (
                    <View style={styles.imageWrapper}>
                      <Image source={{ uri: paymentProofUri }} style={styles.capturedImageSmall} />
                    </View>
                  ) : (
                    <View style={styles.cameraPlaceholderSmall}>
                      <Ionicons name="camera" size={24} color="#ccc" />
                      <Text style={styles.cameraPlaceholderTextSmall}>Capture Receipt / Screen</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </>
            )}

            <View style={styles.flowActions}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => saveVisitStep('OPEN_BOX_DELIVERY')}>
                <Text style={styles.secondaryBtnText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  { flex: 2, marginTop: 0 },
                  (orderDetails?.payment_status !== 'PAID' && balanceToCollect > 0 && (!selectedPaymentMethod || !paymentProofUri)) && styles.disabledBtn
                ]}
                disabled={(orderDetails?.payment_status !== 'PAID' && balanceToCollect > 0 && (!selectedPaymentMethod || !paymentProofUri)) || loading}
                onPress={() => handleUpdateStatus('Completed')}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Complete Delivery</Text>}
              </TouchableOpacity>
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  const fetchOrderDetails = async () => {
    setIsRefreshing(true);
    console.log(
      `[DeliveryDetail] Fetching details for Order ID: ${delivery.orderId}`,
    );
    try {
      const token = await AsyncStorage.getItem('authToken');
      const response = await axios.get(API.ORDER_DETAILS(delivery.orderId), {
        headers: { Authorization: `Bearer ${token}` },
      });

      // API structure fix: real data is inside response.data.data
      const apiResponse = response.data.data || response.data;

      if (apiResponse) {
        const updatedDetails = {
          ...orderDetails,
          ...apiResponse,
          // Map API fields correctly
          shopOwner: apiResponse.customer_name || orderDetails.shopOwner,
          contact: apiResponse.customer_phone || orderDetails.contact,
          address:
            apiResponse.customer_address ||
            apiResponse.shipping_address ||
            orderDetails.address,
          totalAmount:
            apiResponse.total ||
            apiResponse.total_amount ||
            orderDetails.totalAmount,
          items: apiResponse.items || orderDetails.items,
          orderUid: apiResponse.order_uid || orderDetails.orderUid,
          paymentStatus:
            apiResponse.payment_status || orderDetails.paymentStatus,
          paymentMethod:
            apiResponse.payment_method || orderDetails.paymentMethod,
          paid_amount: apiResponse.paid_amount || 0,
          invoiceNumber: apiResponse.invoice_number,
          invoicePath: apiResponse.invoice_path,
        };

        console.log('[DeliveryDetail] Data Refreshed Successfully');
        setOrderDetails(updatedDetails);
        setDeliveryStatus(
          (apiResponse.delivery_status === 'Planned' || !apiResponse.delivery_status) ? 'Pending' : (apiResponse.delivery_status || apiResponse.status),
        );
      }
    } catch (error) {
      console.error('[DeliveryDetail] Fetch order details error:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleNavigate = () => {
    const address = orderDetails.address;
    const url = Platform.select({
      ios: `maps:0,0?q=${address}`,
      android: `geo:0,0?q=${address}`,
    });
    Linking.openURL(url).catch(() => {
      showAlert('Error', 'Could not open maps', 'error');
    });
  };

  const handleViewInvoice = () => {
    setInvoiceModalVisible(true);
  };

  const handleOpenFullPDF = () => {
    if (!orderDetails.invoicePath) {
      showAlert('Not Available', 'Invoice file path not found.', 'warning');
      return;
    }
    const fullUrl = `${API.BASE_URL}/${orderDetails.invoicePath.replace(/^\//, '')}`;
    Linking.openURL(fullUrl).catch(err => {
      console.error('Error opening invoice:', err);
      showAlert('Error', 'Could not open invoice PDF.', 'error');
    });
  };

  const handleShareInvoice = async () => {
    if (!orderDetails.invoicePath) return;

    setLoading(true);
    try {
      const fullUrl = `${API.BASE_URL}/${orderDetails.invoicePath.replace(/^\//, '')}`;
      const fileName = `Invoice_${orderDetails.invoiceNumber || orderDetails.orderUid}.pdf`;
      const localPath = `${RNFS.CachesDirectoryPath}/${fileName}`;

      // 1. Download the file
      const download = RNFS.downloadFile({
        fromUrl: fullUrl,
        toFile: localPath,
      });

      const result = await download.promise;

      if (result.statusCode === 200) {
        // 2. Share the local file
        await Share.open({
          url: `file://${localPath}`,
          type: 'application/pdf',
          title: 'Share Invoice',
          filename: fileName, // for iOS
        });
      } else {
        showAlert('Error', 'Failed to download invoice for sharing.', 'error');
      }
    } catch (error) {
      console.error('Error sharing invoice:', error);
      // Share.open throws error if user cancels, so we don't always show alert
      if (error.message !== 'User did not share') {
        showAlert('Error', 'Could not share invoice.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const showAlert = (
    title,
    message,
    type = 'info',
    onConfirm = null,
    showCancel = false,
  ) => {
    setAlertConfig({
      visible: true,
      title,
      message,
      type,
      onConfirm,
      confirmText: 'OK',
      showCancel,
    });
  };

  const hideAlert = () => {
    setAlertConfig(prev => ({ ...prev, visible: false }));
  };

  const getStatusColor = status => {
    switch (status) {
      case 'Completed':
        return '#4CAF50';
      case 'In Progress':
        return '#2196F3';
      case 'Pending':
        return '#FFA500';
      default:
        return '#E06C0E';
    }
  };

  const handleUpdateStatus = async newStatus => {
    // If we're coming from payment collection and it's not paid, we must have a method and proof
    if (visitStep === 'PAYMENT_COLLECTION' && orderDetails?.payment_status !== 'PAID') {
      if (!selectedPaymentMethod) {
        showAlert('Required', 'Please select a payment method.', 'warning');
        return;
      }
      if (!paymentProofUri) {
        showAlert('Required', 'Payment proof (Photo) is mandatory.', 'warning');
        return;
      }
    }

    if (newStatus === 'Completed' && !checkInImage) {
      showAlert(
        'Proof Required',
        'Please capture a photo as Proof of Delivery (POD).',
        'warning',
      );
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('authToken');
      const userInfo = await getUserInfo();

      // 1. Create Payment Request if needed
      if (visitStep === 'PAYMENT_COLLECTION' && orderDetails?.payment_status !== 'PAID') {
        try {
          // Calculate amount based on delivered items
          const balance = calculateBalanceToCollect();

          if (balance > 0) {
            await createPaymentRequest({
              order_id: orderDetails.orderId,
              amount: balance,
              paymentMethod: selectedPaymentMethod,
              payment_proof_uri: paymentProofUri || checkInImage, // Fallback to POD if no specific proof
              notes: `Auto-collected during delivery handover`
            });
            console.log('[Delivery] Payment collection record created for balance:', balance);
          }
        } catch (payErr) {
          console.error('[Delivery] Payment collection failed:', payErr);
        }
      }

      const formData = new FormData();
      formData.append('delivery_status', newStatus);
      if (userInfo?.id) {
        formData.append('delivery_agent_id', userInfo.id);
      }

      // Use the POD image if captured, otherwise fallback to check-in image
      const finalPodUri = podImage || checkInImage;
      if (finalPodUri) {
        formData.append('pod_image', {
          uri: finalPodUri,
          type: 'image/jpeg',
          name: `pod_${orderDetails.orderId}_${Date.now()}.jpg`,
        });
      }

      // Add location data
      const location = await locationService.getCurrentLocation();
      if (location) {
        formData.append('latitude', String(location.latitude));
        formData.append('longitude', String(location.longitude));
      }

      const response = await axios.patch(
        API.ORDER_UPDATE_DELIVERY_STATUS(orderDetails.orderId),
        formData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
          timeout: 60000,
        },
      );

      if (response.data.success) {
        setDeliveryStatus(newStatus);
        queryClient.invalidateQueries({ queryKey: ['deliveryPlans'] });
        showAlert(
          'Success',
          `Delivery status updated to ${newStatus}`,
          'success',
          () => {
            clearPersistedVisitState();
            if (newStatus === 'Completed') navigation.goBack();
          },
        );
      }
    } catch (error) {
      console.error('Update status error detailed:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Network error';

      // If payment was already created, don't make the user feel like everything failed
      if (visitStep === 'PAYMENT_COLLECTION' && orderDetails?.payment_status !== 'PAID') {
        showAlert('Partial Error', `Status update failed (${errorMsg}), but payment may have been recorded. Please check again.`, 'warning');
      } else {
        showAlert('Error', `Failed to update delivery status: ${errorMsg}`, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCameraPress = async () => {
    // Directly close any modal if open (though we are bypassing it now)
    setPermissionModalVisible(false);

    // Check for camera permission first
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      showAlert('Permission Denied', 'Camera permission is required to take photos.', 'error');
      return;
    }

    // Launch camera with specific options to ensure "only live camera"
    // saveToPhotos: false ensures the image is only in app cache, not gallery.
    const options = {
      mediaType: 'photo',
      cameraType: 'back',
      quality: 0.7,
      saveToPhotos: false,
    };

    ImagePicker.launchCamera(options, res => {
      if (res.didCancel) {
        console.log('User cancelled camera');
      } else if (res.errorCode) {
        console.log('Camera Error: ', res.errorMessage);
        showAlert('Camera Error', res.errorMessage || 'Could not open camera', 'error');
      } else if (res.assets && res.assets.length > 0) {
        const uri = res.assets[0].uri;
        if (visitStep === 'PAYMENT_COLLECTION' || activeCameraType === 'PAYMENT_PROOF') {
          setPaymentProofUri(uri);
        } else if (activeCameraType === 'CHECK_IN') {
          setCheckInImage(uri);
        } else {
          setPodImage(uri);
        }
      }
    });
  };

  const requestCameraPermission = async () => {
    const permission =
      Platform.OS === 'ios'
        ? PERMISSIONS.IOS.CAMERA
        : PERMISSIONS.ANDROID.CAMERA;
    const result = await check(permission);
    if (result === RESULTS.GRANTED) return true;
    const requestResult = await request(permission);
    return requestResult === RESULTS.GRANTED;
  };

  if (!delivery) {
    return (
      <View style={styles.container}>
        <Text>Delivery information not available</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={fetchOrderDetails}
            colors={['#E06C0E']}
          />
        }>
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.sequenceBadge}>
            <Text style={styles.sequenceText}>
              {orderDetails.visitSequence}
            </Text>
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.shopName}>{orderDetails.shopName}</Text>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: getStatusColor(deliveryStatus) + '20' },
              ]}>
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: getStatusColor(deliveryStatus) },
                ]}>
                {deliveryStatus}
              </Text>
            </View>
          </View>
        </View>

        {/* Order Details Card */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="cart-outline" size={24} color="#E06C0E" />
            <Text style={styles.sectionHeader}>Order Details</Text>
          </View>
          <View style={styles.detailCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.orderUid}>Order ID: {orderDetails.orderUid}</Text>
              <View
                style={[
                  styles.miniBadge,
                  {
                    backgroundColor:
                      orderDetails.payment_status === 'PAID'
                        ? '#4CAF5020'
                        : '#F4433620',
                  },
                ]}>
                <Text
                  style={[
                    styles.miniBadgeText,
                    {
                      color:
                        orderDetails.payment_status === 'PAID'
                          ? '#4CAF50'
                          : '#F44336',
                    },
                  ]}>
                  {orderDetails.paymentStatus || (orderDetails.payment_status === 'PAID' ? 'PAID' : 'UNPAID')}
                </Text>
              </View>
            </View>

            {orderDetails.invoiceNumber && (
              <TouchableOpacity
                style={styles.invoiceRow}
                onPress={handleViewInvoice}
                activeOpacity={0.7}>
                <View style={styles.invoiceLeft}>
                  <View style={styles.pdfIconCircle}>
                    <MaterialCommunityIcons name="file-pdf-box" size={20} color="#E53935" />
                  </View>
                  <View>
                    <Text style={styles.invoiceLabelText}>Tax Invoice</Text>
                    <Text style={styles.invoiceNumberText}>{orderDetails.invoiceNumber}</Text>
                  </View>
                </View>
                <View style={styles.viewInvoiceBadge}>
                  <Text style={styles.viewInvoiceBadgeText}>View</Text>
                  <Ionicons name="chevron-forward" size={14} color="#E06C0E" />
                </View>
              </TouchableOpacity>
            )}
            <View style={styles.dividerThin} />
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Items Total</Text>
              <Text style={styles.priceVal}>
                ₹{orderDetails.subtotal || orderDetails.totalAmount}
              </Text>
            </View>
            {orderDetails.discount > 0 && (
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Discount</Text>
                <Text style={[styles.priceVal, { color: '#4CAF50' }]}>
                  - ₹{orderDetails.discount}
                </Text>
              </View>
            )}
            <View style={[styles.priceRow, { marginTop: 8 }]}>
              <Text
                style={[
                  styles.priceLabel,
                  { fontWeight: 'bold', color: '#333' },
                ]}>
                Total Amount
              </Text>
              <Text style={styles.amount}>₹{orderDetails.totalAmount}</Text>
            </View>
            <Text style={styles.payment}>Via {orderDetails.paymentMethod}</Text>
          </View>
        </View>

        {/* Customer Info */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="person-outline" size={24} color="#E06C0E" />
            <Text style={styles.sectionHeader}>Customer Details</Text>
          </View>
          <View style={styles.detailCard}>
            <View style={styles.customerHeader}>
              <MaterialCommunityIcons
                name="storefront-outline"
                size={20}
                color="#666"
              />
              <Text style={styles.shopSubName}>
                {orderDetails.shop_name || 'Retailer'}
              </Text>
            </View>
            <Text style={styles.detailLabel}>
              Owner:{' '}
              <Text style={styles.detailValue}>{orderDetails.shopOwner}</Text>
            </Text>
            <Text style={styles.detailLabel}>
              Contact:{' '}
              <Text style={styles.detailValue}>{orderDetails.contact}</Text>
            </Text>

            <View style={styles.addressBox}>
              <Ionicons name="location-sharp" size={16} color="#E06C0E" />
              <Text style={styles.addressText}>{orderDetails.address}</Text>
            </View>
          </View>
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={() => Linking.openURL(`tel:${orderDetails.contact}`)}>
              <Ionicons name="call" size={20} color="#4CAF50" />
              <Text style={styles.quickActionText}>Call</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={handleNavigate}>
              <Ionicons name="navigate" size={20} color="#E06C0E" />
              <Text style={styles.quickActionText}>Navigate</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Order Items */}
        {orderDetails.items && orderDetails.items.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="list-outline" size={24} color="#E06C0E" />
              <Text style={styles.sectionHeader}>Items Ordered</Text>
            </View>
            <View style={styles.itemsCard}>
              {orderDetails.items.map((item, idx) => (
                <View key={idx} style={styles.itemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>{item.product_name}</Text>
                    <Text style={styles.itemSubText}>
                      ₹{(item.unit_price || item.price || 0).toLocaleString()} per unit
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.itemQty}>x{item.quantity}</Text>
                    <Text style={styles.itemTotal}>
                      ₹{(item.line_total || (item.unit_price || item.price || 0) * item.quantity).toLocaleString()}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Shop Visit Flow Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <MaterialCommunityIcons name="progress-check" size={24} color="#E06C0E" />
            <Text style={styles.sectionHeader}>Visit Progress</Text>
          </View>
          {renderVisitFlow()}
        </View>
      </ScrollView>

      <PermissionModal
        visible={permissionModalVisible}
        onClose={() => setPermissionModalVisible(false)}
        onCamera={handleCameraPress}
        onGallery={() => { }}
      />

      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onConfirm={alertConfig.onConfirm || hideAlert}
      />

      {/* Invoice Preview Modal */}
      <Modal
        visible={invoiceModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setInvoiceModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.invoiceModalContent}>
            <View style={styles.invoiceHeader}>
              <View>
                <Text style={styles.invoiceTitle}>INVOICE</Text>
                <Text style={styles.invoiceSub}>{orderDetails.invoiceNumber}</Text>
              </View>
              <TouchableOpacity onPress={() => setInvoiceModalVisible(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView bounces={false} style={{ flex: 1 }}>
              {/* Company & Billing Info */}
              <View style={styles.invoiceInfoRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.infoLabel}>FROM</Text>
                  <Text style={styles.companyName}>Vaata Enterprise</Text>
                  <Text style={styles.infoText}>Ahmedabad, Gujarat</Text>
                </View>
                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                  <Text style={styles.infoLabel}>BILL TO</Text>
                  <Text style={styles.customerNameText}>{orderDetails.shopName}</Text>
                  <Text style={[styles.infoText, { textAlign: 'right' }]}>{orderDetails.address}</Text>
                </View>
              </View>

              <View style={styles.invoiceDivider} />

              {/* Items Table */}
              <View style={styles.invoiceTableHead}>
                <Text style={[styles.tableHeadText, { flex: 2 }]}>Items</Text>
                <Text style={[styles.tableHeadText, { flex: 1, textAlign: 'center' }]}>Qty</Text>
                <Text style={[styles.tableHeadText, { flex: 1, textAlign: 'right' }]}>Total</Text>
              </View>

              {orderDetails.items?.map((item, idx) => (
                <View key={idx} style={styles.invoiceTableRow}>
                  <View style={{ flex: 2 }}>
                    <Text style={styles.tableRowText} numberOfLines={2}>
                      {item.product_name}
                    </Text>
                    <Text style={{ fontSize: 10, color: '#999' }}>
                      ₹{(item.unit_price || item.price || 0).toLocaleString()} / unit
                    </Text>
                  </View>
                  <Text style={[styles.tableRowText, { flex: 1, textAlign: 'center' }]}>{item.quantity}</Text>
                  <Text style={[styles.tableRowText, { flex: 1, textAlign: 'right', fontWeight: 'bold' }]}>
                    ₹{(item.line_total || (Number(item.unit_price || item.price || 0) * item.quantity) || 0).toLocaleString()}
                  </Text>
                </View>
              ))}

              <View style={styles.invoiceDivider} />

              {/* Summary */}
              <View style={styles.invoiceSummary}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Subtotal</Text>
                  <Text style={styles.summaryVal}>₹{(orderDetails.subtotal || orderDetails.totalAmount).toLocaleString()}</Text>
                </View>
                {orderDetails.discount > 0 && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Discount</Text>
                    <Text style={[styles.summaryVal, { color: '#4CAF50' }]}>- ₹{orderDetails.discount.toLocaleString()}</Text>
                  </View>
                )}
                <View style={[styles.summaryRow, { marginTop: 10 }]}>
                  <Text style={[styles.summaryLabel, { fontWeight: 'bold', fontSize: 18, color: '#333' }]}>Amount Due</Text>
                  <Text style={[styles.summaryVal, { fontWeight: 'bold', fontSize: 20, color: '#E06C0E' }]}>
                    ₹{orderDetails.totalAmount?.toLocaleString()}
                  </Text>
                </View>
              </View>

              <View style={styles.paymentBox}>
                <Text style={styles.paymentInfo}>Payment Status: {orderDetails.paymentStatus || 'Pending'}</Text>
                <Text style={styles.paymentInfo}>Method: {orderDetails.paymentMethod}</Text>
              </View>
            </ScrollView>

            <View style={styles.invoiceActions}>
              <TouchableOpacity
                style={[styles.actionBtnModal, { backgroundColor: '#f0f0f0' }]}
                onPress={handleShareInvoice}>
                <Ionicons name="share-outline" size={20} color="#333" />
                <Text style={[styles.actionBtnText, { color: '#333' }]}>Share</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtnModal, { backgroundColor: '#E06C0E' }]}
                onPress={handleOpenFullPDF}>
                <Ionicons name="document-text-outline" size={20} color="#fff" />
                <Text style={styles.actionBtnText}>Full PDF</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollContent: { padding: 16 },
  headerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
  },
  sequenceBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E06C0E',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sequenceText: { color: '#fff', fontWeight: 'bold' },
  shopName: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  statusBadgeText: { fontSize: 12, fontWeight: '600' },
  section: { marginBottom: 20 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: '700',
    color: '#E06C0E',
    marginLeft: 8,
  },
  detailCard: { backgroundColor: '#fff', padding: 16, borderRadius: 12 },
  orderUid: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  invoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
  },
  invoiceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pdfIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFEBEE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  invoiceLabelText: {
    fontSize: 12,
    color: '#777',
    fontWeight: '500',
  },
  invoiceNumberText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
  },
  viewInvoiceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E06C0E10',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  viewInvoiceBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#E06C0E',
  },
  amount: { fontSize: 18, fontWeight: 'bold', color: '#E06C0E' },
  payment: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
    textTransform: 'uppercase',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  miniBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  miniBadgeText: { fontSize: 10, fontWeight: 'bold' },
  dividerThin: { height: 1, backgroundColor: '#f0f0f0', marginVertical: 8 },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  priceLabel: { fontSize: 14, color: '#666' },
  priceVal: { fontSize: 14, color: '#333', fontWeight: '500' },
  customerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  shopSubName: { fontSize: 14, color: '#666', fontWeight: '600' },
  addressBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#FFF9E6',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  addressText: { flex: 1, fontSize: 13, color: '#555', lineHeight: 18 },
  detailLabel: { fontSize: 14, color: '#777', marginBottom: 4 },
  detailValue: { color: '#333', fontWeight: '600' },
  quickActions: { flexDirection: 'row', gap: 12, marginTop: 12 },
  quickActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 8,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  quickActionText: { fontWeight: '600', fontSize: 14 },
  itemsCard: { backgroundColor: '#fff', padding: 16, borderRadius: 12 },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f9f9f9',
  },
  itemName: { fontSize: 14, color: '#333', fontWeight: 'bold', flex: 1 },
  itemSubText: { fontSize: 12, color: '#777', marginTop: 2 },
  itemQty: { fontWeight: 'bold', fontSize: 13, color: '#666' },
  itemTotal: { fontWeight: 'bold', fontSize: 15, color: '#E06C0E', marginTop: 2 },
  actionSection: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginTop: 10,
  },
  actionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  podUpload: {
    width: '100%',
    height: 150,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  podImage: { width: '100%', height: '100%' },
  podText: { color: '#E06C0E', marginTop: 8 },
  buttonContainer: { gap: 12, marginTop: 20 },
  actionBtn: { padding: 16, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

  // Flow Styles
  flowCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  flowTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 12,
  },
  flowStepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  flowSub: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  primaryBtn: {
    backgroundColor: '#E06C0E',
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 200,
  },
  disabledBtn: {
    backgroundColor: '#ccc',
  },
  cameraBox: {
    width: '100%',
    height: 180,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#ccc',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    overflow: 'hidden',
  },
  imageWrapper: {
    width: '100%',
    height: '100%',
  },
  capturedImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  reTakeBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  reTakeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  cameraPlaceholder: {
    alignItems: 'center',
  },
  cameraPlaceholderText: {
    color: '#999',
    marginTop: 8,
    fontSize: 14,
  },
  statusBtn: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 2,
    borderRadius: 8,
    alignItems: 'center',
  },
  completedCard: {
    backgroundColor: '#fff',
    padding: 30,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#4CAF5020',
  },
  completedText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginTop: 12,
  },

  // Invoice Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  invoiceModalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '85%',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 20,
  },
  invoiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  invoiceTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#333',
    letterSpacing: 2,
  },
  invoiceSub: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  invoiceInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 20,
  },
  infoLabel: {
    fontSize: 10,
    color: '#999',
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 4,
  },
  companyName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333',
  },
  customerNameText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'right',
  },
  infoText: {
    fontSize: 12,
    color: '#666',
    lineHeight: 18,
  },
  invoiceDivider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginVertical: 16,
  },
  invoiceTableHead: {
    flexDirection: 'row',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  tableHeadText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#999',
    textTransform: 'uppercase',
  },
  invoiceTableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f9f9f9',
    alignItems: 'center',
  },
  tableRowText: {
    fontSize: 13,
    color: '#333',
  },
  invoiceSummary: {
    marginTop: 10,
    paddingHorizontal: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  itemsCheckList: {
    marginTop: 10,
    width: '100%',
  },
  itemCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  itemCheckRowActive: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
  },
  itemCheckName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  itemCheckTextActive: {
    color: '#2E7D32',
  },
  itemCheckQty: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  qtySelectorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  qtyLabel: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  qtyStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  qtyVal: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    minWidth: 20,
    textAlign: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
  },
  summaryVal: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  paymentBox: {
    backgroundColor: '#f9f9f9',
    padding: 16,
    borderRadius: 12,
    marginTop: 24,
    borderWidth: 1,
    borderColor: '#eee',
    borderStyle: 'dashed',
  },
  paymentInfo: {
    fontSize: 12,
    color: '#777',
    fontWeight: '500',
  },
  invoiceActions: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    marginTop: 10,
  },
  actionBtnModal: {
    flex: 1,
    flexDirection: 'row',
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionBtnText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#fff',
  },
  // Flow Extension Styles
  flowActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    width: '100%',
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: '#666',
    fontWeight: '600',
  },
  reasonBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#eee',
    backgroundColor: '#fcfcfc',
    gap: 12,
  },
  activeReasonBtn: {
    backgroundColor: '#F44336',
    borderColor: '#F44336',
  },
  reasonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  activeReasonText: {
    color: '#fff',
  },
  inputContainer: {
    marginTop: 10,
    width: '100%',
  },
  inputLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 6,
    fontWeight: '600',
  },
  textInputDummy: {
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#eee',
  },
  reasonInput: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#eee',
    color: '#333',
    fontSize: 14,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  iconCirclePurple: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F3E5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  otpWrapper: {
    marginVertical: 24,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 10,
  },
  digitBox: {
    width: 45,
    height: 55,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  digitBoxActive: {
    borderColor: '#673AB7',
    backgroundColor: '#fff',
    borderWidth: 2,
    elevation: 4,
    shadowColor: '#673AB7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  digitBoxFilled: {
    borderColor: '#673AB7',
    backgroundColor: '#fff',
  },
  digitText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: '100%',
    height: '100%',
  },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
    gap: 4,
  },
  resendText: {
    color: '#673AB7',
    fontWeight: 'bold',
    fontSize: 13,
  },
  iconCircleBlue: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconCircleOrange: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFF3E0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  amountBox: {
    backgroundColor: '#FFF7ED',
    width: '100%',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E06C0E20',
    alignItems: 'center',
    marginBottom: 20,
  },
  amountLabel: {
    fontSize: 12,
    color: '#E06C0E',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  amountValue: {
    fontSize: 32,
    fontWeight: '900',
    color: '#E06C0E',
    marginTop: 4,
  },
  paidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E8F5E9',
    padding: 12,
    borderRadius: 8,
    width: '100%',
    justifyContent: 'center',
  },
  paidText: {
    color: '#2E7D32',
    fontWeight: 'bold',
    fontSize: 14,
  },
  methodGrid: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
  },
  methodCard: {
    flex: 1,
    backgroundColor: '#f9f9f9',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#eee',
    gap: 6,
  },
  methodCardActive: {
    backgroundColor: '#FFF7ED',
    borderColor: '#E06C0E',
  },
  methodLabel: {
    fontSize: 11,
    color: '#666',
    fontWeight: '600',
  },
  methodLabelActive: {
    color: '#E06C0E',
  },
  cameraBoxSmall: {
    width: '100%',
    height: 100,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#ccc',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  cameraPlaceholderSmall: {
    alignItems: 'center',
    gap: 4,
  },
  cameraPlaceholderTextSmall: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
  },
  capturedImageSmall: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  itemsCheckList: {
    maxHeight: 300,
    width: '100%',
    marginVertical: 15,
  },
  itemCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#eee',
    backgroundColor: '#fff',
    marginBottom: 8,
  },
  itemCheckRowActive: {
    borderColor: '#4CAF50',
    backgroundColor: '#F1F8E9',
  },
  itemCheckName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  itemCheckTextActive: {
    color: '#2E7D32',
  },
  itemCheckQty: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
});
