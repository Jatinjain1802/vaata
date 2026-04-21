import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
} from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import LeadInformation from './LeadInformation'
import LeadSource from './LeadSource'
import StatusPriority from './StatusPriority'
import AdditionalDetails from './AdditionalDetails'
import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { API } from '../../Config/api'
import Toast from 'react-native-toast-message';
import { activityLogger } from '../../utils/activityLogger';
import CustomAlert from '../Common/CustomAlert';

const AddLead = ({ onSuccess, initialData }) => {
  const { t } = useTranslation()
  const [formData, setFormData] = useState({
    person_name: initialData?.person_name || '',
    shop_name: initialData?.shop_name || '',
    email: initialData?.email || '',
    phone: initialData?.phone || '',
    source: initialData?.source || '',
    status: initialData?.status?.toLowerCase() || 'new',
    priority: initialData?.priority?.toLowerCase() || 'medium',
    notes: initialData?.notes || '',
    address: initialData?.address || '',
    city: initialData?.city || '',
    state: initialData?.state || '',
    postal_code: initialData?.postal_code || '',
    country: initialData?.country || '',
    industry_type: initialData?.industry_type || '',
    next_followup_date: initialData?.next_followup_date ? new Date(initialData.next_followup_date) : null,
  })
  const [loading, setLoading] = useState(false);
  const [addToDayPlan, setAddToDayPlan] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async () => {
    if (!formData.person_name || !formData.phone) {
      setAlertConfig({
        visible: true,
        title: t('leads.add.errorTitle'),
        message: t('leads.add.validationError'),
        type: 'error',
      });
      return;
    }

    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('authToken');
      const userId = await AsyncStorage.getItem('userId'); // Ensure userId is available

      let willAssignToDayPlan = false;

      // Pre-check Day Plan existence if user wants to add
      if (addToDayPlan) {
        try {
          const today = new Date().toISOString().split('T')[0];
          const plansResponse = await axios.get(API.DAY_PLAN_WITH_DETAILS(today, userId), {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (plansResponse.data && plansResponse.data.length > 0) {
            willAssignToDayPlan = true;
          }
        } catch (checkErr) {
          console.warn("Error checking day plan:", checkErr);
          // Fail gracefully - simply won't assign
        }
      }

      const payload = {
        ...formData,
        shop_name: formData.shop_name || 'N/A', // Default if empty
        source: formData.source || 'Other',
        status: formData.status ? formData.status.charAt(0).toUpperCase() + formData.status.slice(1) : 'New',
        notes: formData.notes,
        priority: formData.priority ? formData.priority.charAt(0).toUpperCase() + formData.priority.slice(1) : 'Medium',
        // New fields
        city: formData.city,
        state: formData.state,
        postal_code: formData.postal_code,
        country: formData.country,
        industry_type: formData.industry_type,
        next_followup_date: formData.next_followup_date ? formData.next_followup_date.toISOString().split('T')[0] : null,
        assigned_to_self: !initialData && willAssignToDayPlan, // Only assign to day plan on creation
      };

      if (initialData) {
        // Update existing lead
        await axios.put(API.LEADS_UPDATE(initialData.id), payload, {
          headers: { Authorization: `Bearer ${token}` },
        }).then(() => {
          Toast.show({
            type: 'success',
            text1: t('leads.add.successTitle'), // Or update title
            text2: "Lead updated successfully",
          });
        });
      } else {
        // Create new lead
        await axios.post(API.LEADS_CREATE, payload, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }).then(async (response) => {
          // Log activity after successful lead creation
          activityLogger.logLeadCreated(formData.person_name);

          if (willAssignToDayPlan) {
            // logic is now guaranteed to work or fail, but we know plan exists
            await handleAddToDayPlan(response.data.id, token);
          } else if (addToDayPlan && !willAssignToDayPlan) {
            // User wanted to add, but no plan existed
            Toast.show({
              type: 'info',
              text1: 'Info',
              text2: t('leads.add.dayPlanNotAssigned'),
            });
          } else {
            Toast.show({
              type: 'success',
              text1: t('leads.add.successTitle'),
              text2: t('leads.add.successMessage'),
            });
          }
        });
      }

      // Reset form
      setFormData({
        person_name: '',
        shop_name: '',
        email: '',
        phone: '',
        source: '',
        status: 'new',
        priority: 'medium',
        notes: '',
        address: '',
        city: '',
        state: '',
        postal_code: '',
        country: '',
        industry_type: '',
        next_followup_date: null,
      })
      if (onSuccess) onSuccess()
    } catch (error) {
      console.error('Create Lead Error:', error.response?.data || error.message);
      setAlertConfig({
        visible: true,
        title: t('leads.add.errorTitle'),
        message: t('leads.add.createError'),
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  }

  const handleAddToDayPlan = async (leadId, token) => {
    try {
      const userId = await AsyncStorage.getItem('userId');
      const today = new Date().toISOString().split('T')[0];

      // Day Plan existence already confirmed in handleSubmit
      await axios.post(API.DAY_PLAN_ADD_LEAD, {
        employee_id: userId,
        plan_date: today,
        lead_id: leadId,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      Toast.show({
        type: 'success',
        text1: t('leads.add.successTitle'),
        text2: t('leads.add.dayPlanSuccess'),
      });
    } catch (error) {
      console.error('Error adding to day plan:', error);
      Toast.show({
        type: 'error',
        text1: 'Warning',
        text2: t('leads.add.dayPlanFail'),
      });
    }
  };

  return (
    <View style={styles.MainContainer}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>
        <LeadInformation formData={formData} handleInputChange={handleInputChange} />
        <LeadSource formData={formData} handleInputChange={handleInputChange} />
        <StatusPriority formData={formData} handleInputChange={handleInputChange} />
        <AdditionalDetails formData={formData} handleInputChange={handleInputChange} />

        <TouchableOpacity
          style={styles.checkboxContainer}
          onPress={() => setAddToDayPlan(!addToDayPlan)}
        >
          <Ionicons
            name={addToDayPlan ? "checkbox" : "square-outline"}
            size={24}
            color="#E06C0E"
          />
          <Text style={styles.checkboxText}>{t('leads.add.addInDayPlan')}</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Fixed Submit Button at bottom */}
      <View style={styles.fixedButtonContainer}>
        <TouchableOpacity
          style={[styles.submitButton, loading && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>{initialData ? "Update Lead" : t('leads.add.createLead')}</Text>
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
    </View >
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
    flexDirection: 'row',
    justifyContent: 'center'
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 18,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
    paddingHorizontal: 5,
  },
  checkboxText: {
    marginLeft: 10,
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
})

export default AddLead

