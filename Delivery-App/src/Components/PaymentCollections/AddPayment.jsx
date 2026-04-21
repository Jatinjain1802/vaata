import React, { useState, useEffect } from 'react'
import {
  View,
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  Modal,
  TextInput,
  FlatList,
  Image,
  TouchableWithoutFeedback,
} from 'react-native'
import * as ImagePicker from 'react-native-image-picker'
import Ionicons from 'react-native-vector-icons/Ionicons'
import PaymentInformation from './PaymentInformation'
import PaymentMethod from './PaymentMethod'
import PaymentDetails from './PaymentDetails'
import { API } from '../../Config/api'
import AsyncStorage from '@react-native-async-storage/async-storage'
import axios from 'axios'
import CustomAlert from '../Common/CustomAlert'
import { useTranslation } from 'react-i18next'

const AddPayment = ({ onSuccess, createPaymentRequest }) => {
  const { t } = useTranslation()
  const [formData, setFormData] = useState({
    order_id: '',
    amount: '',
    paymentMethod: '',
    payment_date: new Date().toISOString().split('T')[0],
    notes: '',
    payment_proof_uri: null,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [orders, setOrders] = useState([])
  const [showOrderModal, setShowOrderModal] = useState(false)
  const [orderSearchText, setOrderSearchText] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [errorAmount, setErrorAmount] = useState('')
  const [existingPaymentIds, setExistingPaymentIds] = useState(new Set())

  const [loadingOrders, setLoadingOrders] = useState(false)
  const [showImagePickerModal, setShowImagePickerModal] = useState(false)
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    onConfirm: null,
  })

  const showAlert = (title, message, type = 'info', onConfirm = null) => {
    setAlertConfig({ visible: true, title, message, type, onConfirm })
  }

  const hideAlert = () => {
    setAlertConfig(prev => ({ ...prev, visible: false }))
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async () => {
    try {
      setLoadingOrders(true)
      const token = await AsyncStorage.getItem('authToken')
      const userId = await AsyncStorage.getItem('userId')

      // Fetch both orders and existing payment requests in parallel
      const [ordersRes, paymentsRes] = await Promise.all([
        axios.post(
          API.ORDERS_BY_EMPLOYEE,
          { employeeId: userId },
          { headers: { Authorization: `Bearer ${token}` } }
        ),
        axios.get(API.PAYMENT_REQUEST_GET_ALL, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])

      if (ordersRes.data.success) {
        setOrders(ordersRes.data.data || [])
      }

      if (paymentsRes.data.success) {
        const paymentData = paymentsRes.data.data || []
        const ids = new Set(paymentData.map(p => p.order_id))
        setExistingPaymentIds(ids)
      }
    } catch (error) {
      console.error('Error fetching orders or payments:', error)
    } finally {
      setLoadingOrders(false)
    }
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (field === 'amount') {
      if (parseFloat(value) <= 0) {
        setErrorAmount(t('paymentCollections.errAmount'))
      } else {
        setErrorAmount('')
      }
    }
  }

  const handleOrderSelect = (order) => {
    setSelectedOrder(order)
    setFormData(prev => ({
      ...prev,
      order_id: order.id.toString(),
      amount: order.total?.toString() || '',
    }))
    setShowOrderModal(false)
    setOrderSearchText('')
  }

  const handleImagePick = () => {
    setShowImagePickerModal(true)
  }

  const handleCameraPress = () => {
    ImagePicker.launchCamera(
      { mediaType: 'photo', saveToPhotos: true },
      res => {
        if (!res.didCancel && res.assets && res.assets[0]) {
          handleInputChange('payment_proof_uri', res.assets[0].uri)
        }
      }
    )
  }

  const handleGalleryPress = () => {
    ImagePicker.launchImageLibrary(
      { mediaType: 'photo' },
      res => {
        if (!res.didCancel && res.assets && res.assets[0]) {
          handleInputChange('payment_proof_uri', res.assets[0].uri)
        }
      }
    )
  }

  const handleRemoveImage = () => {
    handleInputChange('payment_proof_uri', null)
  }

  const handleSubmit = async () => {
    if (!formData.order_id || !formData.amount || !formData.paymentMethod) {
      showAlert(t('common.error'), t('paymentCollections.errAllFields'), 'error')
      return
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      setErrorAmount(t('paymentCollections.errAmount'))
      showAlert(t('common.error'), t('paymentCollections.errAmount'), 'error')
      return
    }

    setIsSubmitting(true)
    try {
      if (createPaymentRequest) {
        await createPaymentRequest(formData)
      } else {
        // Fallback if hook not passed
        const { createPaymentRequest: createRequest } = require('../../services/paymentService')
        await createRequest(formData)
      }

      // Reset form
      setFormData({
        order_id: '',
        amount: '',
        paymentMethod: '',
        payment_date: new Date().toISOString().split('T')[0],
        notes: '',
        payment_proof_uri: null,
      })
      setSelectedOrder(null)

      showAlert(
        t('common.success'),
        t('paymentCollections.successMessage'),
        'success',
        () => {
          if (onSuccess) onSuccess()
        }
      )
    } catch (error) {
      console.error('Error creating payment request:', error)
      showAlert(t('common.error'), error.message || t('paymentCollections.failedMessage'), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const filteredOrders = orders.filter(order => {
    // 1. Filter out orders that already have a payment request
    if (existingPaymentIds.has(order.id)) return false;

    // 2. Search logic
    if (!orderSearchText.trim()) return true
    const search = orderSearchText.toLowerCase()
    return (
      order.id?.toString().includes(search) ||
      order.order_uid?.toLowerCase().includes(search) || // Search by UID too
      order.customer_name?.toLowerCase().includes(search) ||
      order.customer_phone?.includes(search)
    )
  })

  return (
    <View style={styles.MainContainer}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>
        {/* Order Selection */}
        <View style={styles.sectionHeaderRow}>
          <Ionicons
            name="receipt-outline"
            size={26}
            color="#E06C0E"
            style={styles.sectionIcon}
          />
          <Text style={styles.sectionHeader}>
            {t('paymentCollections.orderSelection')}<Text style={{ color: '#E06C0E', fontSize: 14 }}> *</Text>
          </Text>
          <View style={styles.sectionLine} />
        </View>

        <TouchableOpacity
          style={styles.orderSelectButton}
          onPress={() => setShowOrderModal(true)}>
          <Text style={styles.orderSelectText}>
            {selectedOrder
              ? `${t('paymentCollections.orderNo')}${selectedOrder.order_uid || selectedOrder.id} - ${selectedOrder.customer_name || t('common.na')}`
              : t('paymentCollections.selectOrder')}
          </Text>
          <Ionicons name="chevron-down" size={20} color="#6B7280" />
        </TouchableOpacity>

        {/* Payment Information */}
        <PaymentInformation
          formData={formData}
          handleInputChange={handleInputChange}
          selectedOrder={selectedOrder}
          errorAmount={errorAmount}
        />
        <PaymentMethod formData={formData} handleInputChange={handleInputChange} />
        <PaymentDetails formData={formData} handleInputChange={handleInputChange} />

        {/* Payment Proof Section */}
        <View style={styles.sectionHeaderRow}>
          <Ionicons
            name="image-outline"
            size={26}
            color="#E06C0E"
            style={styles.sectionIcon}
          />
          <Text style={styles.sectionHeader}>{t('paymentDetails.paymentProof')}</Text>
          <View style={styles.sectionLine} />
        </View>

        {formData.payment_proof_uri ? (
          <View style={styles.imageContainer}>
            <Image
              source={{ uri: formData.payment_proof_uri }}
              style={styles.proofImage}
            />
            <TouchableOpacity
              style={styles.removeImageButton}
              onPress={handleRemoveImage}>
              <Ionicons name="close-circle" size={24} color="#EF4444" />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.addImageButton}
            onPress={handleImagePick}>
            <Ionicons name="camera-outline" size={24} color="#E06C0E" />
            <Text style={styles.addImageText}>{t('paymentCollections.addPaymentProof')}</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Order Selection Modal */}
      <Modal
        visible={showOrderModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowOrderModal(false)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowOrderModal(false)}>
          <TouchableWithoutFeedback>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{t('paymentCollections.selectOrder')}</Text>
                <TouchableOpacity onPress={() => setShowOrderModal(false)}>
                  <Ionicons name="close" size={24} color="#111827" />
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.searchInput}
                placeholder={t('paymentCollections.orderSearchPlaceholder')}
                placeholderTextColor="#9CA3AF"
                value={orderSearchText}
                onChangeText={setOrderSearchText}
              />

              {loadingOrders ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="#E06C0E" />
                </View>
              ) : (
                <FlatList
                  data={filteredOrders}
                  keyExtractor={item => item.id?.toString()}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.orderItem}
                      onPress={() => handleOrderSelect(item)}>
                      <View>
                        <Text style={styles.orderItemId}>
                          {t('paymentCollections.orderNo')}{item.order_uid || item.id} - ₹{parseFloat(item.total || 0).toLocaleString('en-IN')}
                        </Text>
                        <Text style={styles.orderItemCustomer}>
                          {item.customer_name || t('common.na')} - {item.customer_phone || item.wa_phone || t('common.na')}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  )}
                  ListEmptyComponent={
                    <Text style={styles.emptyText}>{t('paymentCollections.noPaymentsFound')}</Text>
                  }
                />
              )}
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>

      {/* Image Picker Modal */}
      <Modal
        visible={showImagePickerModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowImagePickerModal(false)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowImagePickerModal(false)}>
          <TouchableWithoutFeedback>
            <View style={styles.actionSheetContent}>
              <View style={styles.actionSheetHeader}>
                <Text style={styles.actionSheetTitle}>{t('paymentCollections.uploadProof')}</Text>
                <TouchableOpacity onPress={() => setShowImagePickerModal(false)}>
                  <Ionicons name="close" size={24} color="#111827" />
                </TouchableOpacity>
              </View>

              <View style={styles.actionSheetOptions}>
                <TouchableOpacity
                  style={styles.actionOption}
                  onPress={() => {
                    setShowImagePickerModal(false)
                    setTimeout(() => handleCameraPress(), 500)
                  }}>
                  <View style={[styles.actionIconContainer, { backgroundColor: '#FFF7ED' }]}>
                    <Ionicons name="camera" size={32} color="#E06C0E" />
                  </View>
                  <Text style={styles.actionLabel}>{t('paymentCollections.takePhoto')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionOption}
                  onPress={() => {
                    setShowImagePickerModal(false)
                    setTimeout(() => handleGalleryPress(), 500)
                  }}>
                  <View style={[styles.actionIconContainer, { backgroundColor: '#FFF7ED' }]}>
                    <Ionicons name="images" size={32} color="#E06C0E" />
                  </View>
                  <Text style={styles.actionLabel}>{t('paymentCollections.gallery')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>

      {/* Fixed Submit Button at bottom */}
      <View style={styles.fixedButtonContainer}>
        <TouchableOpacity
          style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}>
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={styles.submitButtonText}>
              {t('paymentCollections.submitRequest')}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={hideAlert}
        onConfirm={alertConfig.onConfirm}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  MainContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  container: {
    padding: 20,
    paddingBottom: 100, // Increased padding
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 15,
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
  orderSelectButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  orderSelectText: {
    fontSize: 16,
    color: '#111827',
    flex: 1,
  },
  addImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  addImageText: {
    fontSize: 16,
    color: '#E06C0E',
    marginLeft: 8,
    fontWeight: '500',
  },
  imageContainer: {
    position: 'relative',
    marginBottom: 15,
  },
  proofImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    resizeMode: 'cover',
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#fff',
    borderRadius: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  searchInput: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    margin: 16,
    fontSize: 16,
    color: '#111827',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  orderItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  orderItemId: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  orderItemCustomer: {
    fontSize: 14,
    color: '#6B7280',
  },
  emptyText: {
    textAlign: 'center',
    padding: 40,
    color: '#9CA3AF',
    fontSize: 16,
  },
  fixedButtonContainer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    paddingTop: 10,
  },
  submitButton: {
    backgroundColor: '#E06C0E',
    paddingVertical: 16,
    paddingHorizontal: 20, // Increased horizontal padding
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#E06C0E',
    shadowOpacity: 0.5, // Stronger shadow
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: '800', // Bolder
    fontSize: 16, // Slightly smaller for better fit
    textAlign: 'center',
  },
  actionSheetContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    width: '100%',
  },
  actionSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  actionSheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  actionSheetOptions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  actionOption: {
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#F9FAFB',
    width: '45%',
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  actionIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#4B5563',
  },
})

export default AddPayment


