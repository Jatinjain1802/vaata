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
  Modal,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as ImagePicker from 'react-native-image-picker';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import PermissionModal from '../../Components/ExpenseClaims/PermissionModal';
import CustomAlert from '../../Components/Common/CustomAlert';
import FeedBackForm from '../../Components/FeedBack/FeedBackForm';
import AsyncStorage from '@react-native-async-storage/async-storage';
import locationService from '../../services/locationService';
import { API } from '../../Config/api';
import { getUserInfo } from '../../utils/getUserInfo';
import { useQueryClient } from '@tanstack/react-query';

export default function ShopDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const queryClient = useQueryClient();
  const { shop, activeShopId, activeShopName, selectedDate } = route.params || {};

  // Determine if selectedDate is today
  const isToday = (() => {
    if (!selectedDate) return true; // Default to today if no date passed
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selected = new Date(selectedDate);
    selected.setHours(0, 0, 0, 0);
    return selected.getTime() === today.getTime();
  })();

  const [checkInImage, setCheckInImage] = useState(null);
  const [checkOutImage, setCheckOutImage] = useState(null);
  const [permissionModalVisible, setPermissionModalVisible] = useState(false);
  const [imageType, setImageType] = useState(null); // 'checkin' or 'checkout'
  const [loading, setLoading] = useState(false);
  const [visitId, setVisitId] = useState(shop?.visitId || null);

  // Zoom Image State
  const [zoomModalVisible, setZoomModalVisible] = useState(false);
  const [zoomedImageUri, setZoomedImageUri] = useState(null);

  // Feedback Modal State
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);

  // Feedback Data State (for displaying submitted feedback)
  const [feedbackData, setFeedbackData] = useState(null);
  const [feedbackLoading, setFeedbackLoading] = useState(false);

  // Custom Alert State
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    onConfirm: null,
    confirmText: 'OK',
    showCancel: false
  });

  const showAlert = (title, message, type = 'info', onConfirm = null, showCancel = false) => {
    setAlertConfig({
      visible: true,
      title,
      message,
      type,
      onConfirm,
      confirmText: 'OK',
      showCancel
    });
  };

  const hideAlert = () => {
    setAlertConfig(prev => ({ ...prev, visible: false }));
  };

  // Initialize visitId from nav params if available
  useEffect(() => {
    if (shop?.visitId) {
      setVisitId(shop.visitId);
    }
  }, [shop]);

  // Fetch feedback data for completed visits
  const fetchFeedbackData = async (activeVisitId) => {
    try {
      setFeedbackLoading(true);
      const token = await AsyncStorage.getItem('authToken');
      if (!token || !activeVisitId) return;

      const response = await fetch(API.SHOP_FEEDBACK_BY_VISIT(activeVisitId), {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data) {
          setFeedbackData(result.data);
        }
      }
    } catch (error) {
      console.log('Error fetching feedback:', error);
    } finally {
      setFeedbackLoading(false);
    }
  };

  // Fetch feedback when screen loads and status is Completed
  useEffect(() => {
    const activeVisitId = visitId || shop?.visitId;
    if (shop?.status === 'Completed' && activeVisitId) {
      fetchFeedbackData(activeVisitId);
    }
  }, [shop, visitId]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed': return '#4CAF50';
      case 'Checked In': return '#2196F3';
      case 'Pending': return '#FFA500';
      default: return '#E06C0E';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'High': return '#FF4444';
      case 'Medium': return '#FFA500';
      case 'Low': return '#4CAF50';
      default: return '#E06C0E';
    }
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

  const handleCameraPress = async () => {
    setPermissionModalVisible(false);
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      showAlert('Permission Required', 'Camera access is required to take a photo.', 'warning');
      return;
    }
    ImagePicker.launchCamera({ mediaType: 'photo', saveToPhotos: true, quality: 0.7 }, res => {
      if (!res.didCancel && res.assets && res.assets.length > 0) {
        const imageUri = res.assets[0].uri;
        if (imageType === 'checkin') {
          setCheckInImage(imageUri);
        } else if (imageType === 'checkout') {
          setCheckOutImage(imageUri);
        }
      }
    });
  };

  const handleGalleryPress = async () => {
    setPermissionModalVisible(false);
    ImagePicker.launchImageLibrary(
      { mediaType: 'photo', selectionLimit: 1, quality: 0.7 },
      res => {
        if (!res.didCancel && res.assets && res.assets.length > 0) {
          const imageUri = res.assets[0].uri;
          if (imageType === 'checkin') {
            setCheckInImage(imageUri);
          } else if (imageType === 'checkout') {
            setCheckOutImage(imageUri);
          }
        }
      },
    );
  };

  const handleImagePick = (type) => {
    setImageType(type);
    setPermissionModalVisible(true);
  };

  const handleCheckIn = async () => {
    // Check if another shop is already checked in
    console.log('[ShopDetail] Checking active shop:', activeShopId, 'Current:', shop.id || shop.shopId);

    if (activeShopId) {
      const currentShopId = shop.id || shop.shopId;
      if (currentShopId && String(activeShopId) !== String(currentShopId)) {
        showAlert(
          'Ongoing Visit',
          `Please complete your current visit at ${activeShopName || 'another shop'} before checking in here.`,
          'warning'
        );
        return;
      }
    }

    if (!checkInImage) {
      showAlert(
        'Image Required',
        'Please upload a shop image as proof for check-in.',
        'warning'
      );
      return;
    }

    setLoading(true);

    try {
      // Fetch location using service
      const location = await locationService.getCurrentLocation();
      if (!location) {
        throw new Error('Failed to get current location');
      }

      const userInfo = await getUserInfo();
      const token = await AsyncStorage.getItem('authToken');

      if (!userInfo || !userInfo.id || !token) {
        showAlert('Error', 'User session invalid. Please login again.', 'error');
        setLoading(false);
        return;
      }

      const formData = new FormData();
      formData.append('employee_id', userInfo.id);
      // Ensure we use the correct shop ID property. Fallback to shop.shopId if needed.
      // FORCE FIX: Handle "PlanID-ShopID" composite key (e.g. "16-40")
      let rawId = shop.shopId || shop.id;
      let realShopId = rawId;

      if (rawId) {
        const strId = String(rawId);
        if (strId.includes('-')) {
          const parts = strId.split('-');
          // Assume the LAST part is always the ID we want (e.g. 16-40 -> 40)
          realShopId = parts[parts.length - 1];
          console.log(`[ShopDetail] Extracted real ID ${realShopId} from composite ${strId}`);
        }
      }

      if (!realShopId) {
        console.error('CRITICAL: Could not determine valid Shop ID from:', shop);
        showAlert('Error', 'Invalid Shop Data. Cannot ID the shop.', 'error');
        setLoading(false);
        return;
      }

      formData.append('shop_id', realShopId);

      // Format date as YYYY-MM-DD HH:mm:ss for MySQL if needed, or let Date string handle it if backend parsers it.
      // Backend expects 'check_in_time'. 
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      const formattedDate = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;

      formData.append('check_in_time', formattedDate);

      formData.append('latitude', String(location.latitude));
      formData.append('longitude', String(location.longitude));

      // Send shop name for notification purposes (in case backend lookup fails)
      if (shop.shopName) {
        formData.append('shop_name', shop.shopName);
      }

      formData.append('emp_selfie_pic', {
        uri: checkInImage,
        type: 'image/jpeg',
        name: `checkin_${userInfo.id}_${Date.now()}.jpg`,
      });

      console.log('Sending Check-In Data:', JSON.stringify(formData));

      const response = await fetch(API.SHOP_VISIT_CREATE, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      const data = await response.json();
      console.log('Check-In Response:', data);

      if (response.ok && (data.success || data.id)) {
        setVisitId(data.id);
        // Invalidate day plans cache so the list refreshes with new status
        queryClient.invalidateQueries({ queryKey: ['dayPlans'] });
        showAlert(
          'Success',
          'Check-in successful!',
          'success',
          () => {
            navigation.goBack();
          }
        );
      } else {
        showAlert('Error', data.message || 'Check-in failed.', 'error');
      }

    } catch (error) {
      console.error('Check-in error:', error);
      showAlert('Error', error.message || 'Failed to check in.', 'error');
      setLoading(false);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOutPress = () => {
    // Just open the feedback form. The actual checkout happens inside the feedback flow.
    setFeedbackModalVisible(true);
  };

  const processCheckOutAndFeedback = async (feedbackData = null) => {
    // This logic replaces the old handleCheckOut and handleFeedbackSubmit combined.

    if (!visitId && !shop.visitId) {
      console.warn("Missing Visit ID for checkout");
      showAlert('Error', 'Could not find active visit record. Please contact support.', 'error');
      return;
    }

    const activeVisitId = visitId || shop.visitId;

    try {
      setLoading(true);
      const userInfo = await getUserInfo();
      const token = await AsyncStorage.getItem('authToken');

      if (!userInfo || !userInfo.id || !token) {
        throw new Error('User session invalid.');
      }

      // 1. If feedback data is present, Submit Feedback FIRST
      if (feedbackData) {
        // Calculate Real Shop ID
        let rawId = shop.shopId || shop.id;
        let realShopId = rawId;
        if (rawId) {
          const strId = String(rawId);
          if (strId.includes('-')) {
            const parts = strId.split('-');
            realShopId = parts[parts.length - 1];
          }
        }

        const payload = {
          employee_id: userInfo.id,
          shop_id: realShopId,
          visit_id: activeVisitId,
          ...feedbackData
        };

        const feedbackResponse = await fetch(API.SHOP_FEEDBACK_CREATE, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });

        // Critical: If feedback submission fails, we DO NOT proceed to checkout.
        if (!feedbackResponse.ok) {
          const errorText = await feedbackResponse.text();
          throw new Error('Feedback submission failed: ' + errorText);
        }
      }

      // 2. Perform Check Out (Only if feedback succeeded or wasn't required)
      const now = new Date();
      // Format: YYYY-MM-DD HH:mm:ss (Local Time)
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      const formattedDate = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;

      const checkoutResponse = await fetch(API.SHOP_VISIT_CHECKOUT(activeVisitId), {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          check_out_time: formattedDate,
          shop_name: shop.shopName || shop.shop_name
        }),
      });

      const checkoutData = await checkoutResponse.json();

      if (!checkoutResponse.ok || !checkoutData.success) {
        throw new Error(checkoutData.message || 'Check-out failed.');
      }

      // 3. Success & Navigation
      queryClient.invalidateQueries({ queryKey: ['dayPlans'] });
      setFeedbackModalVisible(false);

      const successMessage = feedbackData
        ? 'Feedback submitted and Check-out completed successfully!'
        : 'Check-out completed successfully!';

      showAlert(
        'Success',
        successMessage,
        'success',
        () => {
          navigation.goBack();
        }
      );

    } catch (error) {
      console.error('Check-out/Feedback process error:', error);
      showAlert('Error', error.message || 'Failed to complete process.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCall = () => {
    if (shop.contact) {
      // Remove any spaces, dashes, or special characters from the phone number
      const phoneNumber = shop.contact.replace(/[\s\-\(\)]/g, '');
      const url = `tel:${phoneNumber}`;
      Linking.openURL(url).catch(err => {
        showAlert('Error', 'Unable to make a call. Please check if your device supports calling.', 'error');
      });
    }
  };

  const handleDirections = () => {
    // Navigate to map or open directions
    showAlert('Directions', 'Opening directions to shop...', 'info');
  };



  if (!shop) {
    return (
      <View style={styles.container}>
        <Text>Shop information not available</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.sequenceBadge}>
            <Text style={styles.sequenceText}>{shop.visitSequence}</Text>
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.shopName}>{shop.shopName}</Text>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(shop.status) + '20' }]}>
              {shop.status === 'Checked In' && (
                <MaterialCommunityIcons name="link-variant" size={14} color={getStatusColor(shop.status)} style={{ marginRight: 4 }} />
              )}
              {shop.status === 'Completed' && (
                <Ionicons name="checkmark-circle" size={14} color={getStatusColor(shop.status)} style={{ marginRight: 4 }} />
              )}
              <Text style={[styles.statusBadgeText, { color: getStatusColor(shop.status) }]}>
                {shop.status === 'Checked In' ? 'In Progress' : shop.status}
              </Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity style={styles.quickActionBtn} onPress={handleCall}>
            <Ionicons name="call" size={20} color="#4CAF50" />
            <Text style={styles.quickActionText}>Call</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickActionBtn} onPress={handleDirections}>
            <Ionicons name="navigate" size={20} color="#E06C0E" />
            <Text style={styles.quickActionText}>Directions</Text>
          </TouchableOpacity>
        </View>

        {/* Shop Details Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons
              name="information-circle-outline"
              size={28}
              color="#E06C0E"
              style={styles.sectionIcon}
            />
            <Text style={styles.sectionHeader}>Shop Information</Text>
            <View style={styles.sectionLine} />
          </View>

          <View style={styles.detailCard}>
            <View style={styles.detailRow}>
              <Ionicons name="person-outline" size={20} color="#E06C0E" />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Shop Owner</Text>
                <Text style={styles.detailValue}>{shop.shopOwner}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Ionicons name="location-outline" size={20} color="#E06C0E" />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Address</Text>
                <Text style={styles.detailValue}>{shop.address}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Ionicons name="call-outline" size={20} color="#E06C0E" />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Contact</Text>
                <Text style={styles.detailValue}>{shop.contact}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Ionicons name="time-outline" size={20} color="#E06C0E" />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Scheduled Time</Text>
                <Text style={styles.detailValue}>{shop.scheduledTime}</Text>
              </View>
            </View>
          </View>
        </View>



        {/* Vehicle Information */}
        {(shop.vehicleNumber || shop.vehicleType) && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons
                name="car-outline"
                size={28}
                color="#E06C0E"
                style={styles.sectionIcon}
              />
              <Text style={styles.sectionHeader}>Vehicle Information</Text>
              <View style={styles.sectionLine} />
            </View>
            <View style={styles.metaGrid}>
              {shop.vehicleNumber && (
                <View style={[styles.metaCard, { width: '48%' }]}>
                  <MaterialCommunityIcons name="numeric" size={24} color="#E06C0E" />
                  <Text style={styles.metaLabel}>Vehicle No.</Text>
                  <Text style={styles.metaValue}>{shop.vehicleNumber}</Text>
                </View>
              )}
              {shop.vehicleType && (
                <View style={[styles.metaCard, { width: '48%' }]}>
                  <Ionicons name="car-sport-outline" size={24} color="#E06C0E" />
                  <Text style={styles.metaLabel}>Type</Text>
                  <Text style={styles.metaValue}>{shop.vehicleType}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* CRM Notes */}
        {shop.crmNotes && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons
                name="document-text-outline"
                size={28}
                color="#E06C0E"
                style={styles.sectionIcon}
              />
              <Text style={styles.sectionHeader}>CRM Instructions</Text>
              <View style={styles.sectionLine} />
            </View>
            <View style={styles.notesCard}>
              <Text style={styles.notesText}>{shop.crmNotes}</Text>
              <Text style={styles.assignedBy}>Assigned by: {shop.assignedBy}</Text>
            </View>
          </View>
        )}

        {/* Check In/Out Times */}
        {(shop.checkInTime || shop.checkOutTime) && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons
                name="time-outline"
                size={28}
                color="#E06C0E"
                style={styles.sectionIcon}
              />
              <Text style={styles.sectionHeader}>Visit Timeline</Text>
              <View style={styles.sectionLine} />
            </View>
            <View style={styles.timelineCard}>
              {shop.checkInTime && (
                <View style={styles.timelineItem}>
                  <Ionicons name="log-in-outline" size={20} color="#2196F3" />
                  <View style={[styles.timelineContent, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
                    <View>
                      <Text style={styles.timelineLabel}>Checked In</Text>
                      <Text style={styles.timelineValue}>{shop.checkInTime}</Text>
                    </View>
                    {shop.checkInImage && (
                      <TouchableOpacity onPress={() => {
                        setZoomedImageUri(shop.checkInImage);
                        setZoomModalVisible(true);
                      }}>
                        <Image
                          source={{ uri: shop.checkInImage }}
                          style={{ width: 60, height: 60, borderRadius: 8, backgroundColor: '#eee' }}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}
              {shop.checkOutTime && (
                <View style={styles.timelineItem}>
                  <Ionicons name="log-out-outline" size={20} color="#4CAF50" />
                  <View style={styles.timelineContent}>
                    <Text style={styles.timelineLabel}>Checked Out</Text>
                    <Text style={styles.timelineValue}>{shop.checkOutTime}</Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Feedback Details Section - Show for Completed visits */}
        {shop.status === 'Completed' && feedbackData && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons
                name="clipboard-outline"
                size={28}
                color="#E06C0E"
                style={styles.sectionIcon}
              />
              <Text style={styles.sectionHeader}>Visit Feedback</Text>
              <View style={styles.sectionLine} />
            </View>

            <View style={styles.feedbackCard}>
              {/* Shop Ratings */}
              <Text style={styles.feedbackCategoryTitle}>Shop Ratings</Text>

              <View style={styles.feedbackItem}>
                <View style={styles.feedbackItemLeft}>
                  <Ionicons name="cart-outline" size={16} color="#888" />
                  <Text style={styles.feedbackItemLabel}>Purchase Frequency</Text>
                </View>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Ionicons
                      key={star}
                      name={star <= feedbackData.purchase_frequency_score ? 'star' : 'star-outline'}
                      size={16}
                      color={star <= feedbackData.purchase_frequency_score ? '#E06C0E' : '#D0D0D0'}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.feedbackItem}>
                <View style={styles.feedbackItemLeft}>
                  <Ionicons name="megaphone-outline" size={16} color="#888" />
                  <Text style={styles.feedbackItemLabel}>Marketing Upkeep</Text>
                </View>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Ionicons
                      key={star}
                      name={star <= feedbackData.marketing_upkeep_score ? 'star' : 'star-outline'}
                      size={16}
                      color={star <= feedbackData.marketing_upkeep_score ? '#E06C0E' : '#D0D0D0'}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.feedbackItem}>
                <View style={styles.feedbackItemLeft}>
                  <Ionicons name="trending-up-outline" size={16} color="#888" />
                  <Text style={styles.feedbackItemLabel}>Sales Effort</Text>
                </View>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Ionicons
                      key={star}
                      name={star <= feedbackData.sales_effort_score ? 'star' : 'star-outline'}
                      size={16}
                      color={star <= feedbackData.sales_effort_score ? '#E06C0E' : '#D0D0D0'}
                    />
                  ))}
                </View>
              </View>

              {feedbackData.quantity_sold && (
                <View style={styles.feedbackItem}>
                  <View style={styles.feedbackItemLeft}>
                    <Ionicons name="cube-outline" size={16} color="#888" />
                    <Text style={styles.feedbackItemLabel}>Quantity Sold</Text>
                  </View>
                  <Text style={styles.feedbackItemValue}>{feedbackData.quantity_sold}</Text>
                </View>
              )}

              {/* Divider */}
              <View style={styles.feedbackSimpleDivider} />

              {/* Area Ratings */}
              <Text style={styles.feedbackCategoryTitle}>Area Ratings</Text>

              <View style={styles.feedbackItem}>
                <View style={styles.feedbackItemLeft}>
                  <Ionicons name="swap-horizontal-outline" size={16} color="#888" />
                  <Text style={styles.feedbackItemLabel}>Conversion Rate</Text>
                </View>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Ionicons
                      key={star}
                      name={star <= feedbackData.conversion_rate_score ? 'star' : 'star-outline'}
                      size={16}
                      color={star <= feedbackData.conversion_rate_score ? '#E06C0E' : '#D0D0D0'}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.feedbackItem}>
                <View style={styles.feedbackItemLeft}>
                  <Ionicons name="repeat-outline" size={16} color="#888" />
                  <Text style={styles.feedbackItemLabel}>Ordering Frequency</Text>
                </View>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Ionicons
                      key={star}
                      name={star <= feedbackData.ordering_frequency_score ? 'star' : 'star-outline'}
                      size={16}
                      color={star <= feedbackData.ordering_frequency_score ? '#E06C0E' : '#D0D0D0'}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.feedbackItem}>
                <View style={styles.feedbackItemLeft}>
                  <Ionicons name="refresh-outline" size={16} color="#888" />
                  <Text style={styles.feedbackItemLabel}>Repeat Order</Text>
                </View>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Ionicons
                      key={star}
                      name={star <= feedbackData.repeat_order_score ? 'star' : 'star-outline'}
                      size={16}
                      color={star <= feedbackData.repeat_order_score ? '#E06C0E' : '#D0D0D0'}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.feedbackItem}>
                <View style={styles.feedbackItemLeft}>
                  <Ionicons name="pricetag-outline" size={16} color="#888" />
                  <Text style={styles.feedbackItemLabel}>Price Sensitivity</Text>
                </View>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Ionicons
                      key={star}
                      name={star <= feedbackData.price_sensitivity_score ? 'star' : 'star-outline'}
                      size={16}
                      color={star <= feedbackData.price_sensitivity_score ? '#E06C0E' : '#D0D0D0'}
                    />
                  ))}
                </View>
              </View>

              {/* Comments */}
              {feedbackData.comments && (
                <>
                  <View style={styles.feedbackSimpleDivider} />
                  <Text style={styles.feedbackCategoryTitle}>Comments</Text>
                  <View style={styles.notesCard}>
                    <Text style={styles.notesText}>{feedbackData.comments}</Text>
                  </View>
                </>
              )}

              {/* Timestamp */}
              {feedbackData.created_at && (
                <Text style={styles.feedbackTimestampSimple}>
                  {new Date(feedbackData.created_at).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                  })}
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Show loading indicator while fetching feedback */}
        {shop.status === 'Completed' && feedbackLoading && (
          <View style={styles.section}>
            <View style={styles.feedbackLoadingCard}>
              <ActivityIndicator size="small" color="#E06C0E" />
              <Text style={styles.feedbackLoadingText}>Loading feedback...</Text>
            </View>
          </View>
        )}

        {/* Check In Section */}
        {shop.status === 'Pending' && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons
                name="log-in-outline"
                size={28}
                color="#E06C0E"
                style={styles.sectionIcon}
              />
              <Text style={styles.sectionHeader}>Check In</Text>
              <View style={styles.sectionLine} />
            </View>

            {isToday ? (
              <View style={styles.checkInOutCard}>
                <Text style={styles.instructionText}>
                  Please upload a shop image as proof for check-in
                </Text>

                {checkInImage ? (
                  <View style={styles.imageContainer}>
                    <Image source={{ uri: checkInImage }} style={styles.uploadedImage} />
                    <TouchableOpacity
                      style={styles.removeImageBtn}
                      onPress={() => setCheckInImage(null)}>
                      <Ionicons name="close-circle" size={24} color="#FF4444" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.uploadButton}
                    onPress={() => handleImagePick('checkin')}>
                    <Ionicons name="camera-outline" size={32} color="#E06C0E" />
                    <Text style={styles.uploadButtonText}>Upload Shop Image</Text>
                    <Text style={styles.uploadHint}>* Required</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[styles.actionButton, styles.checkInButton, !checkInImage && styles.disabledButton]}
                  onPress={handleCheckIn}
                  disabled={!checkInImage || loading}>
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Ionicons name="log-in" size={20} color="#fff" />
                      <Text style={styles.actionButtonText}>Check In</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              /* Past date — disabled check-in */
              <View style={styles.disabledAttendanceCard}>
                <Ionicons name="lock-closed" size={40} color="#ccc" />
                <Text style={styles.disabledAttendanceTitle}>You can't check in</Text>
                <Text style={styles.disabledAttendanceSubtext}>
                  Check-in is only available for today's date
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Check Out Section */}
        {shop.status === 'Checked In' && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons
                name="log-out-outline"
                size={28}
                color="#E06C0E"
                style={styles.sectionIcon}
              />
              <Text style={styles.sectionHeader}>Check Out</Text>
              <View style={styles.sectionLine} />
            </View>

            {isToday ? (
              <View style={styles.checkInOutCard}>
                <Text style={styles.instructionText}>
                  Are you ready to check out from this shop?
                </Text>

                <TouchableOpacity
                  style={[styles.actionButton, styles.checkOutButton]}
                  onPress={handleCheckOutPress}
                  disabled={loading}>
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Ionicons name="log-out" size={20} color="#fff" />
                      <Text style={styles.actionButtonText}>Check Out</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              /* Past date — disabled check-out */
              <View style={styles.disabledAttendanceCard}>
                <Ionicons name="lock-closed" size={40} color="#ccc" />
                <Text style={styles.disabledAttendanceTitle}>You can't check out</Text>
                <Text style={styles.disabledAttendanceSubtext}>
                  Check-out is only available for today's date
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Completed Status */}
        {shop.status === 'Completed' && (
          <View style={styles.section}>
            <View style={styles.completedCard}>
              <Ionicons name="checkmark-circle" size={48} color="#4CAF50" />
              <Text style={styles.completedText}>Visit Completed</Text>
              <Text style={styles.completedSubtext}>
                This visit has been successfully completed
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      <PermissionModal
        visible={permissionModalVisible}
        onRequestCamera={handleCameraPress}
        onRequestGallery={handleGalleryPress}
        permissionBtn={false}
        onCancel={() => setPermissionModalVisible(false)}
        title="Upload Shop Image"
        message="Please choose an option to upload shop image as proof"
      />

      {/* Custom Alert */}
      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => {
          hideAlert();
          if (alertConfig.onConfirm) alertConfig.onConfirm();
        }}
        onConfirm={undefined}
        confirmText={alertConfig.confirmText}
      />

      {/* Image Zoom Modal */}
      <Modal
        visible={zoomModalVisible}
        transparent={true}
        onRequestClose={() => setZoomModalVisible(false)}
        animationType="fade"
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalCloseButton}
            onPress={() => setZoomModalVisible(false)}
            hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          >
            <Ionicons name="close" size={30} color="#fff" />
          </TouchableOpacity>

          <View style={styles.modalImageWrapper}>
            {zoomedImageUri && (
              <Image
                source={{ uri: zoomedImageUri }}
                style={styles.modalImage}
                resizeMode="contain"
              />
            )}
          </View>
        </View>
      </Modal>

      <FeedBackForm
        visible={feedbackModalVisible}
        shopName={shop?.shopName}
        shopAddress={shop?.address}
        shopOwner={shop?.shopOwner}
        onClose={() => setFeedbackModalVisible(false)} // Just close modal, don't do anything
        onSubmit={(data) => processCheckOutAndFeedback(data)}
        loading={loading}
      />
    </View >
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  headerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: '#E0E0E0'
  },
  sequenceBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E06C0E',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sequenceText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerInfo: {
    flex: 1,
  },
  shopName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  quickActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
    borderColor: '#E0E0E0',

  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  section: {
    marginBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 15,
    marginBottom: 12,
  },
  sectionIcon: {
    marginRight: 8,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginRight: 10,
  },
  sectionLine: {
    flex: 1,
    height: 1,
    borderBottomWidth: 1,
    borderColor: '#D1D5DB',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 12,
  },
  detailCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
    borderColor: '#E0E0E0'

  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 12,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    color: '#000',
    fontWeight: '500',
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metaCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
    borderColor: '#E0E0E0'

  },

  metaLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginTop: 4,
  },
  notesCard: {
    backgroundColor: '#FFF9E6',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#E06C0E',
  },
  notesText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
  assignedBy: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
  timelineCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
    borderColor: '#E0E0E0'

  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  timelineContent: {
    flex: 1,
  },
  timelineLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  timelineValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  checkInOutCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
    borderColor: '#E0E0E0'

  },
  instructionText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    textAlign: 'center',
  },
  uploadButton: {
    borderWidth: 2,
    borderColor: '#E06C0E',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    backgroundColor: '#FFF9E6',
  },
  uploadButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#E06C0E',
    marginTop: 8,
  },
  uploadHint: {
    fontSize: 12,
    color: '#FF4444',
    marginTop: 4,
  },
  imageContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  uploadedImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    resizeMode: 'cover',
  },
  removeImageBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#fff',
    borderRadius: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  checkInButton: {
    backgroundColor: '#2196F3',
  },
  checkOutButton: {
    backgroundColor: '#4CAF50',
  },
  disabledButton: {
    backgroundColor: '#ccc',
    opacity: 0.6,
  },
  disabledAttendanceCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  disabledAttendanceTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#9CA3AF',
    marginTop: 12,
  },
  disabledAttendanceSubtext: {
    fontSize: 13,
    color: '#D1D5DB',
    marginTop: 6,
    textAlign: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  completedCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
    borderColor: '#E0E0E0'
  },
  completedText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginTop: 16,
  },
  completedSubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 30,
    right: 20,
    zIndex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 8,
  },
  modalImageWrapper: {
    width: '100%',
    height: '80%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalImage: {
    width: '100%',
    height: '100%',
  },
  // Feedback Display Styles
  feedbackCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  feedbackSection: {
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    paddingBottom: 12,
  },
  feedbackSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#E06C0E',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  feedbackRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  feedbackLabel: {
    fontSize: 13,
    color: '#555',
    flex: 1,
  },
  feedbackValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  ratingStars: {
    flexDirection: 'row',
    gap: 2,
  },
  feedbackComments: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    fontStyle: 'italic',
    backgroundColor: '#F9F9F9',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  feedbackTimestamp: {
    fontSize: 11,
    color: '#999',
    textAlign: 'right',
    marginTop: 16,
    fontStyle: 'italic',
  },
  feedbackLoadingCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 32,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  feedbackLoadingText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  // Minimalistic Feedback Styles
  feedbackCategoryTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E06C0E',
    marginBottom: 12,
    marginTop: 4,
  },
  feedbackItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  feedbackItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feedbackItemLabel: {
    fontSize: 14,
    color: '#333',
  },
  feedbackItemValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 3,
  },
  feedbackSimpleDivider: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: 12,
  },
  feedbackCommentsSimple: {
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
  },
  feedbackTimestampSimple: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
    marginTop: 16,
  },
});
