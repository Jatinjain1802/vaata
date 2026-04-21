import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import Toast from 'react-native-toast-message';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { API } from '../../Config/api';
import DatePicker from 'react-native-date-picker';
import { activityLogger } from '../../utils/activityLogger';

const EditProfile = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [currentId, setCurrentId] = useState(null);
  const [initialEmployee, setInitialEmployee] = useState({});
  const [employee, setEmployee] = useState({
    name: '',
    email: '',
    mobile: '',
    date_of_birth: '',
    address: '',
    city: '',
    state: '',
    country: '',
    pin_code: '',
    emergency_contact: '',
    driving_license: '',
    pan_card_no: '',
    aadhar_no: '',
    bank_name: '',
    account_number: '',
    ifsc_code: '',
    ac_holder_name: '',
  });
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        const userId = await AsyncStorage.getItem('userId');
        if (!userId) return;
        setCurrentId(userId);

        const response = await axios.get(API.EMPLOYEE_DETAILS(userId));
        const data = response.data;
        console.log(data);

        const employeeData = {
          name: data.name || '',
          email: data.email || '',
          mobile: data.mobile || '',
          date_of_birth:
            data.date_of_birth && data.date_of_birth !== '0000-00-00'
              ? new Date(data.date_of_birth)
              : null,
          address: data.address !== 'undefined' ? data.address : '',
          city: data.city !== 'undefined' ? data.city : '',
          state: data.state !== 'undefined' ? data.state : '',
          country: data.country || '',
          pin_code: data.pin_code !== 'undefined' ? data.pin_code : '',
          emergency_contact:
            data.emergency_contact !== 'undefined'
              ? data.emergency_contact
              : '',
          driving_license:
            data.driving_license !== 'undefined' ? data.driving_license : '',
          pan_card_no: data.pan_card_no !== 'undefined' ? data.pan_card_no : '',
          aadhar_no: data.aadhar_no !== 'undefined' ? data.aadhar_no : '',
          bank_name: data.bank_name !== 'undefined' ? data.bank_name : '',
          account_number:
            data.account_number !== 'undefined' ? data.account_number : '',
          ifsc_code: data.ifsc_code !== 'undefined' ? data.ifsc_code : '',
          ac_holder_name:
            data.ac_holder_name !== 'undefined' ? data.ac_holder_name : '',
        };

        setEmployee(employeeData);
        setInitialEmployee(employeeData);
      } catch (error) {
        console.log('Error fetching employee details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserDetails();
  }, []);



  const handleUpdate = async () => {
    if (!currentId) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'User ID not found',
      });
      return;
    }

    try {
      setLoading(true);

      // Check for Name Change
      if (employee.name !== initialEmployee.name) {
        await axios.put(API.UPDATE_PROFILE(currentId), {
          name: employee.name,
        });
      }

      // Check for Other Details Changes
      const changedFields = {};
      Object.keys(employee).forEach(key => {
        if (key === 'name' || key === 'email') return; // Skip name (handled above) and email

        const currentValue = employee[key];
        const initialValue = initialEmployee[key];

        if (key === 'date_of_birth') {
          const currentDate = currentValue ? currentValue.toISOString().split('T')[0] : '';
          const initialDate = initialValue ? initialValue.toISOString().split('T')[0] : '';
          if (currentDate !== initialDate) {
            changedFields[key] = currentDate;
          }
        } else if (currentValue !== initialValue) {
          changedFields[key] = currentValue;
        }
      });

      if (Object.keys(changedFields).length > 0) {
        await axios.put(API.UPDATE_PROFILE_DETAILS(currentId), changedFields);
      }

      // Check if any changes were made
      const hasNameChange = employee.name !== initialEmployee.name;
      const hasOtherChanges = Object.keys(changedFields).length > 0;

      // Update initial state to match current after successful save
      setInitialEmployee({ ...employee });

      // Log activity if profile was updated
      if (hasNameChange || hasOtherChanges) {
        activityLogger.logProfileUpdated();
      }

      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'Profile updated successfully',
      });
    } catch (error) {
      console.log('Error updating profile:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to update profile',
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#E06C0E" />
      </View>
    );
  }

  const renderInput = (
    label,
    value,
    onChange,
    keyboardType = 'default',
    style = {},
    editable = true,
  ) => (
    <View style={[styles.inputContainer, style]}>
      <Text style={styles.inputLabel}>{label}<Text style={{ color: "#E06C0E", fontSize: 14 }}> *</Text></Text>
      <TextInput
        style={[
          styles.input,
          !editable && { backgroundColor: '#E5E7EB', color: '#6B7280' },
        ]}
        value={value}
        onChangeText={onChange}
        keyboardType={keyboardType}
        editable={editable}
      />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>
        {/* Personal Info */}
        <View style={styles.sectionHeaderRow}>
          <Icon
            name="person-circle-outline"
            size={28}
            color="#E06C0E"
            style={styles.sectionIcon}
          />
          <Text style={styles.sectionHeader}>
            {t('editProfile.personalInfo')}
          </Text>
          <View style={styles.sectionLine} />
        </View>

        {renderInput(t('editProfile.fullName'), employee.name, text =>
          setEmployee(prev => ({ ...prev, name: text })),
        )}

        {renderInput(
          t('editProfile.email'),
          employee.email,
          text => { },
          'email-address',
          {},
          false, // read-only
        )}

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>{t('editProfile.dob')}</Text>
          <TouchableOpacity
            style={[
              styles.input,
              styles.dateInput,
            ]}
            onPress={() => setShowDatePicker(true)}>
            <Text style={{ color: employee.date_of_birth ? '#111827' : '#6B7280' }}>
              {employee.date_of_birth
                ? employee.date_of_birth.toDateString()
                : t('editProfile.selectDate')}
            </Text>
            <Icon name="calendar-outline" size={20} color="#666" />
          </TouchableOpacity>
        </View>

        <DatePicker
          modal
          open={showDatePicker}
          date={employee.date_of_birth || new Date()}
          mode="date"
          onConfirm={(date) => {
            setShowDatePicker(false)
            setEmployee(prev => ({ ...prev, date_of_birth: date }));
          }}
          onCancel={() => {
            setShowDatePicker(false)
          }}
        />

        {renderInput(
          t('editProfile.mobile'),
          employee.mobile,
          text => setEmployee(prev => ({ ...prev, mobile: text })),
          'phone-pad',
          {},
          false
        )}
        {renderInput(t('editProfile.address'), employee.address, text =>
          setEmployee(prev => ({ ...prev, address: text })),
          'default',
          {},
          false
        )}

        <View style={styles.row}>
          {renderInput(
            t('editProfile.city'),
            employee.city,
            text => setEmployee(prev => ({ ...prev, city: text })),
            'default',
            { flex: 1, marginRight: 10 },
            false
          )}
          {renderInput(
            t('editProfile.state'),
            employee.state,
            text => setEmployee(prev => ({ ...prev, state: text })),
            'default',
            { flex: 1 },
            false
          )}
        </View>

        <View style={styles.row}>
          {renderInput(
            t('editProfile.country'),
            employee.country,
            text => setEmployee(prev => ({ ...prev, country: text })),
            'default',
            { flex: 1, marginRight: 10 },
            false
          )}
          {renderInput(
            t('editProfile.pinCode'),
            employee.pin_code,
            text => setEmployee(prev => ({ ...prev, pin_code: text })),
            'phone-pad',
            { flex: 1 },
            false
          )}
        </View>

        {renderInput(
          t('editProfile.emergencyContact'),
          employee.emergency_contact,
          text => setEmployee(prev => ({ ...prev, emergency_contact: text })),
          'phone-pad',
          { flex: 1 },
        )}

        {/* Identity Details */}
        <View style={styles.sectionHeaderRow}>
          <Icon
            name="id-card-outline"
            size={28}
            color="#E06C0E"
            style={styles.sectionIcon}
          />
          <Text style={styles.sectionHeader}>
            {t('editProfile.identityDetails')}
          </Text>
          <View style={styles.sectionLine} />
        </View>
        {renderInput(
          t('editProfile.drivingLicense'),
          employee.driving_license,
          text => setEmployee(prev => ({ ...prev, driving_license: text })),
          'default',
          {},
          false
        )}
        {renderInput(t('editProfile.panCardNo'), employee.pan_card_no, text =>
          setEmployee(prev => ({ ...prev, pan_card_no: text })),
        )}
        {renderInput(t('editProfile.aadharNo'), employee.aadhar_no, text =>
          setEmployee(prev => ({ ...prev, aadhar_no: text })),
          'default',
          {},
          false
        )}

        {/* Bank Details */}
        <View style={styles.sectionHeaderRow}>
          <Icon
            name="card-outline"
            size={28}
            color="#E06C0E"
            style={styles.sectionIcon}
          />
          <Text style={styles.sectionHeader}>
            {t('editProfile.bankDetails')}
          </Text>
          <View style={styles.sectionLine} />
        </View>
        {renderInput(
          t('editProfile.bankName'),
          employee.bank_name,
          text => setEmployee(prev => ({ ...prev, bank_name: text })),
        )}
        <View style={styles.row}>
          {renderInput(
            t('editProfile.accountNumber'),
            employee.account_number,
            text => setEmployee(prev => ({ ...prev, account_number: text })),
            'number-pad',
            { flex: 1, marginRight: 10 },
          )}
          {renderInput(
            t('editProfile.ifscCode'),
            employee.ifsc_code,
            text => setEmployee(prev => ({ ...prev, ifsc_code: text })),
            'default',
            { flex: 1 },
          )}
        </View>
        {renderInput(
          t('editProfile.accountHolderName'),
          employee.ac_holder_name,
          text => setEmployee(prev => ({ ...prev, ac_holder_name: text })),
        )}
      </ScrollView>

      {/* Update Button */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.continueButton} onPress={handleUpdate}>
          <Text style={styles.continueText}>{t('editProfile.update')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { padding: 20, paddingBottom: 150 },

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

  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  inputContainer: {
    marginBottom: 15,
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
  },
  dateInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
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
    elevation: 5,
  },
  continueText: { color: '#fff', fontWeight: '700', fontSize: 18 },
});

export default EditProfile;
