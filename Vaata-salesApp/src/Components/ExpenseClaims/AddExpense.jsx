import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  Platform,
} from 'react-native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import Icon from 'react-native-vector-icons/Ionicons';
import IconF from 'react-native-vector-icons/MaterialIcons';
import { Dropdown } from 'react-native-element-dropdown';
import * as ImagePicker from 'react-native-image-picker';
import { useTranslation } from 'react-i18next';
import DatePicker from 'react-native-date-picker';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../../Config/api';
import Toast from 'react-native-toast-message';
import PermissionModal from './PermissionModal';
import { activityLogger } from '../../utils/activityLogger';
import CustomAlert from '../Common/CustomAlert';



const AddExpense = ({ onSuccess }) => {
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
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: 'error',
    title: '',
    message: '',
  });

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
      setAlertConfig({
        visible: true,
        type: 'warning',
        title: t('addExpense.permissionRequired'),
        message: t('addExpense.cameraPermissionMessage'),
      });
      return;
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


    ImagePicker.launchImageLibrary(
      { mediaType: 'photo', selectionLimit: remainingSlots },
      res => {
        if (!res.didCancel && res.assets) {
          let selectedImages = res.assets;

          if (selectedImages.length > remainingSlots) {
            Toast.show({
              type: 'error',
              text1: t('addExpense.limitExceeded'),
              text2: t('addExpense.limitMessage', { count: remainingSlots }),
              position: 'top',
              topOffset: 50,
            });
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
    setPermissionModalVisible(true);
  };

  const handleSubmit = async () => {
    if (!expense.category || !expense.amount) {
      setAlertConfig({
        visible: true,
        type: 'error',
        title: t('addExpense.requiredFields'),
        message: t('addExpense.requiredMessage'),
      });
      return;
    }

    if (parseFloat(expense.amount) <= 0) {
      setAlertConfig({
        visible: true,
        type: 'error',
        title: t('addExpense.error'),
        message: t('addExpense.amountError'),
      });
      return;
    }

    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('authToken');
      const formData = new FormData();
      formData.append('category', expense.category);
      formData.append('amount', expense.amount);
      formData.append('description', expense.description);
      formData.append('expense_date', getLocalDateString(expense.expense_date));

      // Append multiple receipts
      expense.receipt_image_urls.forEach((uri, idx) => {
        const filename = uri.split('/').pop();
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';
        formData.append('receipt_image_urls', {
          uri,
          name: filename,
          type,
        });
      });

      const response = await axios.post(API.EXPENSE_CREATE, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });

      // Log activity after successful expense creation
      activityLogger.logExpenseCreated(expense.amount, expense.description || expense.category);

      Toast.show({
        type: 'success',
        text1: `${t('addExpense.text1')}`,
        position: 'top',
        visibilityTime: 2000,
        topOffset: 50,
      });
      setExpense({
        category: '',
        amount: '',
        description: '',
        receipt_image_urls: [],
        expense_date: new Date(),
      });
      if (onSuccess) onSuccess();
    } catch (error) {
      console.log(error.response?.data || error.message);
      setAlertConfig({
        visible: true,
        type: 'error',
        title: t('addExpense.submissionFailed'),
        message: error.response?.data?.message || t('addExpense.failedMessage'),
      });
    } finally {
      setLoading(false);
    }
  };

  const getLocalDateString = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  return (
    <View style={styles.MainContainer}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>
        {/* Expense Details Section */}
        <View style={styles.sectionHeaderRow}>
          <Icon
            name="wallet-outline"
            size={26}
            color="#E06C0E"
            style={styles.sectionIcon}
          />
          <Text style={styles.sectionHeader}>
            {t('addExpense.detail')}
          </Text>
          <View style={styles.sectionLine} />
        </View>

        {/* Expense Date */}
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
          {/* Category Dropdown */}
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
              placeholder={
                !isFocus
                  ? t('addExpense.selectCategory')
                  : '...'
              }
              value={expense.category}
              onFocus={() => setIsFocus(true)}
              onBlur={() => setIsFocus(false)}
              onChange={item => {
                setExpense(prev => ({ ...prev, category: item.value }));
                setIsFocus(false);
              }}
            />
          </View>

          {/* Amount */}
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
            {expense.amount !== '' && parseFloat(expense.amount) <= 0 && (
              <Text style={styles.errorText}>
                {t('addExpense.amountError')}
              </Text>
            )}
          </View>
        </View>

        {/* Description */}
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>
            {t('addExpense.description')}{`(${t('addExpense.optional')})`}
          </Text>
          <TextInput
            style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
            value={expense.description}
            onChangeText={text =>
              setExpense(prev => ({ ...prev, description: text }))
            }
            multiline
          />
        </View>

        {/* Receipts Section */}
        <View style={styles.sectionHeaderRow}>
          <Icon
            name="receipt-outline"
            size={26}
            color="#E06C0E"
            style={styles.sectionIcon}
          />
          <Text style={styles.sectionHeader}>
            {t('addExpense.receipt')}
          </Text>
          <View style={styles.sectionLine} />
        </View>

        {/* Upload Receipt */}
        <View style={styles.inputContainer}>
          <TouchableOpacity
            style={[
              styles.uploadBox,
              expense.receipt_image_urls.length >= 4 && styles.uploadBoxDisabled
            ]}
            onPress={handleImagePick}
            disabled={expense.receipt_image_urls.length >= 4}
          >
            <Icon
              name="cloud-upload-outline"
              size={24}
              color={expense.receipt_image_urls.length >= 4 ? "#9CA3AF" : "#E06C0E"}
            />
            <Text style={[
              styles.uploadText,
              expense.receipt_image_urls.length >= 4 && styles.uploadTextDisabled
            ]}>
              {expense.receipt_image_urls.length >= 4
                ? t('addExpense.maxLimitReached')
                : t('addExpense.uploadReceipt')}
            </Text>
          </TouchableOpacity>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.imageScroll}>
            {expense.receipt_image_urls.length > 0 ? (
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

      {/*Submit Button */}
      <View style={styles.fixedButtonContainer}>
        <TouchableOpacity
          style={[styles.continueButton, loading && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={loading}>
          <Text style={styles.continueText}>
            {loading
              ? t('addExpense.submitting')
              : t('addExpense.submit')}
          </Text>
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

      <CustomAlert
        visible={alertConfig.visible}
        type={alertConfig.type}
        title={alertConfig.title}
        message={alertConfig.message}
        onClose={() => setAlertConfig({ ...alertConfig, visible: false })}
        confirmText="OK"
      />
    </View >
  );
};

const styles = StyleSheet.create({
  MainContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  container: { padding: 20, paddingBottom: 80 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 15,
  },
  sectionIcon: { marginRight: 8 },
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
  placeholderStyle: { fontSize: 12, color: '#9CA3AF' },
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
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: '#fff',
    paddingTop: 10,
  },
  continueButton: {
    backgroundColor: '#E06C0E',
    paddingVertical: 16,
    borderRadius: 50,
    alignItems: 'center',
    shadowColor: '#E06C0E',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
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
  uploadBoxDisabled: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
  },
  uploadTextDisabled: {
    color: '#9CA3AF',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
    marginLeft: 4,
  },
});

export default AddExpense;
