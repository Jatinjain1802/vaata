import React, { useState } from 'react'
import {
  View,
  ScrollView,
  TouchableOpacity,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import DatePicker from 'react-native-date-picker'
import CollateralDropdown from './CollateralDropdown'

import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { API } from '../../Config/api'
import Toast from 'react-native-toast-message'
import { activityLogger } from '../../utils/activityLogger';
import CustomAlert from '../Common/CustomAlert';
import { useTranslation } from 'react-i18next';

const AddCollateral = ({ onSuccess }) => {
  const [selectedCollaterals, setSelectedCollaterals] = useState({})
  const [description, setDescription] = useState('')
  const [requestedDate, setRequestedDate] = useState(new Date())
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });
  const { t } = useTranslation();

  const handleSelectCollaterals = (itemId, collaterals) => {
    setSelectedCollaterals(collaterals)
  }

  const handleSubmit = async () => {
    const collateralEntries = Object.values(selectedCollaterals)

    // Validation
    if (collateralEntries.length === 0) {
      setAlertConfig({
        visible: true,
        title: t('marketingCollaterals.validationError'),
        message: t('marketingCollaterals.selectCollateralError'),
        type: 'warning',
      });
      return
    }

    // Validate quantities
    const invalidItems = collateralEntries.filter(
      ({ quantity }) => !quantity || quantity <= 0,
    )

    if (invalidItems.length > 0) {
      setAlertConfig({
        visible: true,
        title: t('marketingCollaterals.validationError'),
        message: t('marketingCollaterals.quantityError'),
        type: 'warning',
      });
      return
    }

    setIsLoading(true);
    try {
      const token = await AsyncStorage.getItem('authToken');

      // Transform to backend payload
      const requestsPayload = collateralEntries.map(({ collateral, quantity }) => ({
        collateral_id: collateral.collateral_id,
        qty: quantity,
      }));

      await axios.post(
        API.MARKETING_COLLATERALS_CREATE,
        {
          requests: requestsPayload,
          notes: description,
          date: requestedDate.toISOString().split('T')[0]
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Log activity for each collateral requested
      collateralEntries.forEach(({ collateral }) => {
        activityLogger.logCollateralRequested(collateral.collateral_name || 'Marketing Collateral');
      });

      Toast.show({
        type: 'success',
        text1: t('common.success'),
        text2: t('marketingCollaterals.successMessage'),
      });

      // Reset form
      setSelectedCollaterals({})
      setDescription('')
      setRequestedDate(new Date())
      if (onSuccess) onSuccess()

    } catch (error) {
      console.error("Error creating collateral request:", error?.response?.data || error.message);
      setAlertConfig({
        visible: true,
        title: t('common.error'),
        message: error?.response?.data?.message || t('marketingCollaterals.createError'),
        type: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <View style={styles.MainContainer}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>
        {/* Collateral Details Section */}
        <View style={styles.sectionHeaderRow}>
          <Ionicons
            name="document-text-outline"
            size={26}
            color="#E06C0E"
            style={styles.sectionIcon}
          />
          <Text style={styles.sectionHeader}>{t('marketingCollaterals.collateralDetails')}</Text>
          <View style={styles.sectionLine} />
        </View>

        {/* Request Date */}
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>
            {t('marketingCollaterals.requestDate')}
            <Text style={{ color: '#E06C0E', fontSize: 14 }}> *</Text>
          </Text>
          <TouchableOpacity
            style={[styles.input, styles.dateInput]}
            onPress={() => setShowDatePicker(true)}>
            <Text style={{ color: '#111827' }}>
              {requestedDate.toLocaleDateString()}
            </Text>
            <Ionicons name="calendar-outline" size={20} color="#666" />
          </TouchableOpacity>
          <DatePicker
            modal
            open={showDatePicker}
            date={requestedDate}
            mode="date"
            onConfirm={(selectedDate) => {
              setShowDatePicker(false)
              setRequestedDate(selectedDate)
            }}
            onCancel={() => {
              setShowDatePicker(false)
            }}
          />
        </View>

        {/* Collaterals Selection */}
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>
            {t('marketingCollaterals.selectCollaterals')}
            <Text style={{ color: '#E06C0E', fontSize: 14 }}> *</Text>
          </Text>
          <View style={styles.collateralCard}>
            <CollateralDropdown
              itemId="main"
              selectedCollaterals={selectedCollaterals}
              onSelect={handleSelectCollaterals}
              collateralsLoading={isLoading}
            />
          </View>
        </View>

        {/* Description */}
        {Object.keys(selectedCollaterals).length > 0 && (
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>{t('marketingCollaterals.descriptionOptional')}</Text>
            <TextInput
              style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
              value={description}
              onChangeText={setDescription}
              multiline
              placeholder={t('marketingCollaterals.descriptionPlaceholder')}
              placeholderTextColor="#9CA3AF"
            />
          </View>
        )}
      </ScrollView>

      {/* Fixed Submit Button at bottom */}
      <View style={styles.fixedButtonContainer}>
        <TouchableOpacity
          style={[styles.submitButton, isLoading && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>{t('marketingCollaterals.createRequest')}</Text>
          )}
        </TouchableOpacity>
      </View>


      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
        confirmText="OK"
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
    paddingBottom: 80,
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
  inputContainer: {
    marginBottom: 15,
  },
  collateralCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  inputLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 6,
  },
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
  fixedButtonContainer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: '#fff',
    paddingTop: 10,
  },
  submitButton: {
    backgroundColor: '#E06C0E',
    paddingVertical: 16,
    borderRadius: 50,
    alignItems: 'center',
    shadowColor: '#E06C0E',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 18,
  },
})

export default AddCollateral

