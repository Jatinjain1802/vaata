import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  Platform,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import Icon from 'react-native-vector-icons/Ionicons';
import IconF from 'react-native-vector-icons/MaterialIcons';
import { Dropdown } from 'react-native-element-dropdown';
import * as ImagePicker from 'react-native-image-picker';
import DatePicker from 'react-native-date-picker';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import PermissionModal from './PermissionModal';
import { API } from '../../Config/api';
import Modal from 'react-native-modal';
import { activityLogger } from '../../utils/activityLogger';

import { useTranslation } from 'react-i18next';

const UpdateExpenseModal = ({
  visible,
  onClose,
  expenseData,
  onUpdateSuccess,
}) => {
  const { t } = useTranslation();

  const categories = [
    { label: t('categories.fuel'), value: 'fuel' },
    { label: t('categories.travel'), value: 'travel' },
    { label: t('categories.food'), value: 'food' },
    { label: t('categories.others'), value: 'others' },
  ];
  const [expense, setExpense] = useState({
    category: '',
    amount: '',
    description: '',
    receipt_image_urls: [],
    expense_date: new Date(),
  });
  const [isFocus, setIsFocus] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [permissionModalVisible, setPermissionModalVisible] = useState(false);
  const BASE_URL = API.EXPENSE_RECEIPTS;
  // Handle back button - only for this modal and permission modal
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (visible) {
          if (permissionModalVisible) {
            setPermissionModalVisible(false);
            return true;
          }
          onClose();
          return true;
        }
        return false;
      },
    );

    return () => backHandler.remove();
  }, [visible, permissionModalVisible, onClose]);

  useEffect(() => {
    if (expenseData) {
      let receipts = [];
      try {
        receipts =
          typeof expenseData.receipt_image_urls === 'string'
            ? JSON.parse(expenseData.receipt_image_urls)
            : Array.isArray(expenseData.receipt_image_urls)
              ? expenseData.receipt_image_urls
              : [];
      } catch (e) {
        receipts = [];
      }

      // Map to full URLs
      const fullUrls = receipts.map(fileName => BASE_URL + fileName);

      setExpense({
        category: expenseData.category || '',
        amount: expenseData.amount?.toString() || '',
        description: expenseData.description || '',
        receipt_image_urls: fullUrls,
        expense_date: expenseData.expense_date
          ? new Date(expenseData.expense_date)
          : new Date(),
      });
    }
  }, [expenseData]);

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
      if (!hasPermission) {
        alert(t('addExpense.cameraPermissionMessage'));
        return;
      }
    }
    ImagePicker.launchCamera({ mediaType: 'photo', saveToPhotos: true }, res => {
      if (!res.didCancel && res.assets) {
        const urls = res.assets.map(img => img.uri);
        setExpense(prev => ({
          ...prev,
          receipt_image_urls: [...prev.receipt_image_urls, ...urls],
        }));
      }
    });
  };

  const handleGalleryPress = async () => {
    setPermissionModalVisible(false);
    const remainingSlots = 4 - expense.receipt_image_urls.length;

    // Safety check, though UI should prevent this
    if (remainingSlots <= 0) return;

    ImagePicker.launchImageLibrary(
      { mediaType: 'photo', selectionLimit: remainingSlots },
      res => {
        if (!res.didCancel && res.assets) {
          let selectedImages = res.assets;
          // While selectionLimit handles most cases, we can double check
          if (selectedImages.length > remainingSlots) {
            selectedImages = selectedImages.slice(0, remainingSlots);
          }
          const urls = selectedImages.map(img => img.uri);
          setExpense(prev => ({
            ...prev,
            receipt_image_urls: [...prev.receipt_image_urls, ...urls],
          }));
        }
      },
    );
  };

  const handleImagePick = () => {
    // Prevent opening modal if limit reached
    if (expense.receipt_image_urls.length >= 4) return;
    setPermissionModalVisible(true);
  };

  const handleSubmit = async () => {
    if (!expense.category || !expense.amount) {
      if (!expense.category || !expense.amount) {
        alert(t('addExpense.requiredMessage'));
        return;
      }
    }

    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('authToken');
      const formData = new FormData();

      formData.append('category', expense.category);
      formData.append('amount', expense.amount);
      formData.append('description', expense.description);
      formData.append('expense_date', expense.expense_date.toISOString());

      const receiptFilenames = expense.receipt_image_urls.map(uri => {
        if (uri.startsWith(BASE_URL)) {
          return uri.replace(BASE_URL, '');
        }

        return uri;
      });

      formData.append('receipt_image_urls', JSON.stringify(receiptFilenames));

      expense.receipt_image_urls.forEach(uri => {
        if (!uri.startsWith(BASE_URL)) {
          const filename = uri.split('/').pop();
          const match = /\.(\w+)$/.exec(filename);
          const type = match ? `image/${match[1]}` : 'image/jpeg';
          formData.append('receipt_image_urls', { uri, name: filename, type });
        }
      });

      const response = await axios.put(
        API.EXPENSE_UPDATE(expenseData.id),
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${token}`,
          },
        },
      );

      // Log activity after successful expense update
      activityLogger.logExpenseUpdated(expenseData.expense_code || expenseData.id);

      Toast.show({
        type: 'success',
        text1: t('updateExpense.updatedSuccess'),
        position: 'top',
        visibilityTime: 2000,
        topOffset: 50,
      });

      if (onUpdateSuccess) onUpdateSuccess();
      onClose();
    } catch (error) {
      console.log(error.response?.data || error.message);
      alert(t('updateExpense.updateFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isVisible={visible}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      style={styles.modalContainer}
      animationIn="slideInUp"
      animationOut="slideOutDown">
      <View style={styles.modalContent}>
        <ScrollView contentContainerStyle={{ paddingBottom: 80 }}>
          {/* Date Picker */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>
              {t('addExpense.date')}
              <Text style={{ color: '#E06C0E', fontSize: 14 }}> *</Text>
            </Text>
            <TouchableOpacity
              style={[styles.input, styles.dateInput]}
              onPress={() => setShowDatePicker(true)}>
              <Text style={{ color: '#111827' }}>
                {expense.expense_date.toLocaleDateString()}
              </Text>
              <Icon name="calendar-outline" size={20} color="#666" />
            </TouchableOpacity>
            <DatePicker
              modal
              open={showDatePicker}
              date={expense.expense_date}
              mode="date"
              onConfirm={(selectedDate) => {
                setShowDatePicker(false);
                setExpense(prev => ({ ...prev, expense_date: selectedDate }));
              }}
              onCancel={() => {
                setShowDatePicker(false);
              }}
            />
          </View>

          {/* Category & Amount */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.inputLabel}>
                {t('addExpense.category')}
                <Text style={{ color: '#E06C0E', fontSize: 14 }}> *</Text>
              </Text>
              <Dropdown
                style={styles.dropdown}
                placeholderStyle={styles.placeholderStyle}
                selectedTextStyle={styles.selectedTextStyle}
                data={categories}
                search={false}
                maxHeight={250}
                labelField="label"
                valueField="value"
                placeholder={!isFocus ? t('addExpense.selectCategory') : '...'}
                value={expense.category}
                onFocus={() => setIsFocus(true)}
                onBlur={() => setIsFocus(false)}
                onChange={item => {
                  setExpense(prev => ({ ...prev, category: item.value }));
                  setIsFocus(false);
                }}
              />
            </View>

            <View style={[styles.inputContainer, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.inputLabel}>
                {t('addExpense.amount')}
                <Text style={{ color: '#E06C0E', fontSize: 14 }}> *</Text>
              </Text>
              <View style={styles.amountInputWrapper}>
                <IconF
                  name="currency-rupee"
                  size={20}
                  color="#6B7280"
                  style={{ marginRight: 8 }}
                />
                <TextInput
                  style={styles.amountInput}
                  value={expense.amount}
                  onChangeText={text =>
                    setExpense(prev => ({ ...prev, amount: text }))
                  }
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>

          {/* Description */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>{t('addExpense.description')} ({t('addExpense.optional')})</Text>
            <TextInput
              style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
              value={expense.description}
              onChangeText={text =>
                setExpense(prev => ({ ...prev, description: text }))
              }
              multiline
            />
          </View>

          {/* Receipts */}
          <View style={styles.inputContainer}>
            <TouchableOpacity
              style={[
                styles.uploadBox,
                expense.receipt_image_urls.length >= 4 && styles.uploadBoxDisabled,
              ]}
              onPress={handleImagePick}
              disabled={expense.receipt_image_urls.length >= 4}>
              <Icon
                name="cloud-upload-outline"
                size={24}
                color={expense.receipt_image_urls.length >= 4 ? "#9CA3AF" : "#E06C0E"}
              />
              <Text style={[
                styles.uploadText,
                expense.receipt_image_urls.length >= 4 && styles.uploadTextDisabled
              ]}>
                {expense.receipt_image_urls.length >= 4 ? t('addExpense.maxLimitReached') : t('addExpense.uploadReceipt')}
              </Text>
            </TouchableOpacity>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.imageScroll}>
              {Array.isArray(expense.receipt_image_urls) &&
                expense.receipt_image_urls.length > 0 ? (
                expense.receipt_image_urls.map((uri, idx) => (
                  <View key={idx} style={{ marginRight: 10 }}>
                    <Image source={{ uri }} style={styles.receiptImage} />
                    <TouchableOpacity
                      onPress={() =>
                        setExpense(prev => ({
                          ...prev,
                          receipt_image_urls: prev.receipt_image_urls.filter(
                            (_, i) => i !== idx,
                          ),
                        }))
                      }
                      style={styles.removeIcon}>
                      <Icon name="close" size={16} color="#fff" />
                    </TouchableOpacity>
                  </View>
                ))
              ) : (
                <View style={styles.placeholderImageArea}></View>
              )}
            </ScrollView>
          </View>
        </ScrollView>

        {/* Buttons */}
        <View style={styles.fixedButtonContainer}>
          <TouchableOpacity
            style={[styles.continueButton, loading && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.continueText}>{t('updateExpense.update')}</Text>
            )}
          </TouchableOpacity>

          {/* Cancel Button */}
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={onClose}
            disabled={loading}>
            <Text style={styles.cancelText}>{t('deleteModal.cancel')}</Text>
          </TouchableOpacity>
        </View>

        <PermissionModal
          visible={permissionModalVisible}
          onRequestCamera={handleCameraPress}
          onRequestGallery={handleGalleryPress}
          onCancel={() => setPermissionModalVisible(false)}
          title={t('addExpense.uploadReceipt')}
          message={t('permissionModal.chooseOption')}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: { margin: 0, justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  ...StyleSheet.flatten({
    inputContainer: { marginBottom: 15 },
    inputLabel: { fontSize: 14, color: '#6B7280', marginBottom: 6 },
    input: {
      backgroundColor: '#F3F4F6',
      borderRadius: 12,
      paddingVertical: 14,
      paddingHorizontal: 16,
      fontSize: 16,
      color: '#111827',
      borderWidth: 1,
      borderColor: '#E5E7EB',
    },
    cancelButton: {
      marginTop: 10,
      paddingVertical: 12,
      borderWidth: 1,

      borderColor: '#E06C0E',
      borderRadius: 10,
      alignItems: 'center',
    },
    cancelText: {
      color: '#E06C0E',
      fontWeight: '700',
      fontSize: 18,
    },
    dateInput: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    dropdown: {
      backgroundColor: '#F3F4F6',
      borderRadius: 12,
      paddingHorizontal: 16,
      borderWidth: 1,
      borderColor: '#E5E7EB',
      height: 52,
    },
    placeholderStyle: { fontSize: 16, color: '#9CA3AF' },
    selectedTextStyle: { fontSize: 16, color: '#111827' },
    uploadBox: {
      backgroundColor: '#FFF7ED',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#E06C0E',
      paddingVertical: 16,
      justifyContent: 'center',
      alignItems: 'center',
    },
    uploadText: { color: '#E06C0E', fontWeight: '600', marginTop: 6 },
    uploadBoxDisabled: {
      backgroundColor: '#F3F4F6',
      borderColor: '#D1D5DB',
    },
    uploadTextDisabled: {
      color: '#9CA3AF',
    },
    imageScroll: { paddingTop: 10, minHeight: 100 },
    receiptImage: {
      width: 80,
      height: 80,
      borderWidth: 1,
      borderColor: '#E5E7EB',
      borderRadius: 10,
    },
    placeholderImageArea: {
      display: 'none',
      height: 100,
      width: '100%',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#E5E7EB',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#F9FAFB',
    },
    removeIcon: {
      position: 'absolute',
      top: -5,
      right: -5,
      backgroundColor: '#E06C0E',
      borderRadius: 12,
      width: 24,
      height: 24,
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 99,
    },
    fixedButtonContainer: {
      backgroundColor: '#fff',
      paddingTop: 5,
      position: 'absolute',
      bottom: 20,
      left: 20,
      right: 20,
    },
    continueButton: {
      backgroundColor: '#E06C0E',
      paddingVertical: 12,
      borderRadius: 10,
      alignItems: 'center',
      shadowColor: '#E06C0E',
      shadowOpacity: 0.4,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
      elevation: 5,
    },
    continueText: { color: '#fff', fontWeight: '700', fontSize: 18 },
    amountInputWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#F3F4F6',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#E5E7EB',
      paddingHorizontal: 12,
      height: 52,
    },
    amountInput: { flex: 1, fontSize: 16, color: '#111827' },
  }),
});

export default UpdateExpenseModal;
