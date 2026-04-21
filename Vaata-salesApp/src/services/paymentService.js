// services/paymentService.js
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../Config/api';

/**
 * Get all payment collections
 * @returns {Promise<Array>} Array of payment collections
 */
export const getAllPayments = async () => {
  try {
    const authToken = await AsyncStorage.getItem('authToken');

    if (!authToken) {
      throw new Error('Authentication required');
    }

    console.log('📤 Fetching payments from:', API.PAYMENT_COLLECTION_GET_ALL);

    const response = await axios.get(API.PAYMENT_COLLECTION_GET_ALL, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });

    console.log('✅ Payments response:', response.data);

    if (response.data && response.data.success) {
      return response.data.data || [];
    } else {
      throw new Error(response.data?.message || 'Failed to fetch payments');
    }
  } catch (error) {
    console.error('❌ Error fetching payments:', error.response?.data || error.message);
    if (error.response) {
      const errorMessage = error.response.data?.message || `Server error: ${error.response.status}`;
      throw new Error(errorMessage);
    } else if (error.request) {
      throw new Error('Network error: Please check your internet connection');
    } else {
      throw new Error(error.message || 'Unknown error occurred');
    }
  }
};

/**
 * Create a new payment collection
 * @param {Object} paymentData - Payment data
 * @param {number} paymentData.order_id - Order ID
 * @param {number} paymentData.amount - Payment amount
 * @param {string} paymentData.payment_method - Payment method (cash, card, upi, bank)
 * @param {string} paymentData.payment_date - Payment date (YYYY-MM-DD)
 * @param {string} paymentData.notes - Optional notes
 * @param {string} paymentData.payment_proof_uri - Optional payment proof image URI
 * @returns {Promise<Object>} Created payment collection
 */
export const createPayment = async (paymentData) => {
  try {
    const authToken = await AsyncStorage.getItem('authToken');

    if (!authToken) {
      throw new Error('Authentication required');
    }

    console.log('📤 Creating payment with data:', {
      order_id: paymentData.order_id,
      amount: paymentData.amount,
      payment_method: paymentData.paymentMethod || paymentData.payment_method,
      has_proof: !!paymentData.payment_proof_uri
    });

    const formData = new FormData();

    // Add text fields - ensure proper formatting
    formData.append('order_id', paymentData.order_id.toString());
    formData.append('amount', parseFloat(paymentData.amount).toString());
    formData.append('payment_method', paymentData.paymentMethod || paymentData.payment_method);

    // Format payment_date to YYYY-MM-DD
    let paymentDate = paymentData.payment_date;
    if (paymentDate) {
      if (paymentDate instanceof Date) {
        paymentDate = paymentDate.toISOString().split('T')[0];
      } else if (typeof paymentDate === 'string' && paymentDate.includes('T')) {
        paymentDate = paymentDate.split('T')[0];
      }
      formData.append('payment_date', paymentDate);
    }

    if (paymentData.notes) {
      formData.append('notes', paymentData.notes);
    }

    // Add payment proof image if provided
    if (paymentData.payment_proof_uri) {
      const filename = paymentData.payment_proof_uri.split('/').pop() || `payment-proof-${Date.now()}.jpg`;
      const match = /\.(\w+)$/.exec(filename);
      let extension = match ? match[1].toLowerCase() : 'jpg';
      if (extension === 'jpg') {
        extension = 'jpeg';
      }
      const type = `image/${extension}`;

      formData.append('payment_proof', {
        uri: paymentData.payment_proof_uri,
        name: filename,
        type,
      });
    }

    console.log('📤 Sending payment request to:', API.PAYMENT_COLLECTION_CREATE);

    const response = await axios.post(API.PAYMENT_COLLECTION_CREATE, formData, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000
    });

    console.log('✅ Payment created successfully:', response.data);

    if (response.data && response.data.success) {
      return response.data.data || response.data;
    } else {
      throw new Error(response.data?.message || 'Failed to create payment');
    }
  } catch (error) {
    console.error('❌ Error creating payment:', error.response?.data || error.message);
    if (error.response) {
      const errorMessage = error.response.data?.message || `Server error: ${error.response.status}`;
      throw new Error(errorMessage);
    } else if (error.request) {
      throw new Error('Network error: Please check your internet connection');
    } else {
      throw new Error(error.message || 'Unknown error occurred');
    }
  }
};

/**
 * Delete a payment collection
 * @param {number} paymentId - Payment ID to delete
 * @returns {Promise<Object>} Deletion result
 */
export const deletePayment = async (paymentId) => {
  try {
    const authToken = await AsyncStorage.getItem('authToken');

    if (!authToken) {
      throw new Error('Authentication required');
    }

    const response = await axios.delete(API.PAYMENT_COLLECTION_DELETE(paymentId), {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.data && response.data.success) {
      return response.data;
    } else {
      throw new Error(response.data?.message || 'Failed to delete payment');
    }
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data?.message || `Server error: ${error.response.status}`);
    } else if (error.request) {
      throw new Error('Network error: Please check your internet connection');
    } else {
      throw new Error(error.message || 'Unknown error occurred');
    }
  }
};

/**
 * Get all payment requests (employee-specific)
 * @returns {Promise<Array>} Array of payment requests
 */
export const getAllPaymentRequests = async (params = {}, signal) => {
  try {
    const authToken = await AsyncStorage.getItem('authToken');

    if (!authToken) {
      throw new Error('Authentication required');
    }

    const response = await axios.get(API.PAYMENT_REQUEST_GET_ALL, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      },
      params,
      signal, // Expert tip: Pass the signal to axios
      timeout: 30000
    });

    console.log('✅ Payment requests response:', response.data);

    if (response.data && response.data.success) {
      return response.data; // Return full response object (includes data and pagination)
    } else {
      throw new Error(response.data?.message || 'Failed to fetch payment requests');
    }
  } catch (error) {
    if (axios.isCancel(error)) {
      console.log('Request canceled by user');
      throw error; // Rethrow original cancellation error for React Query
    }

    console.error('❌ Error fetching payment requests:', error.response?.data || error.message);
    if (error.response) {
      const errorMessage = error.response.data?.message || `Server error: ${error.response.status}`;
      throw new Error(errorMessage);
    } else if (error.request) {
      throw new Error('Network error: Please check your internet connection');
    } else {
      throw new Error(error.message || 'Unknown error occurred');
    }
  }
};

/**
 * Create a new payment request
 * @param {Object} requestData - Payment request data
 * @returns {Promise<Object>} Created payment request
 */
export const createPaymentRequest = async (requestData) => {
  try {
    const authToken = await AsyncStorage.getItem('authToken');

    if (!authToken) {
      throw new Error('Authentication required');
    }

    const formData = new FormData();

    formData.append('order_id', requestData.order_id.toString());
    formData.append('amount', parseFloat(requestData.amount).toString());
    formData.append('payment_method', requestData.paymentMethod || requestData.payment_method);

    let paymentDate = requestData.payment_date;
    if (paymentDate) {
      if (paymentDate instanceof Date) {
        paymentDate = paymentDate.toISOString().split('T')[0];
      } else if (typeof paymentDate === 'string' && paymentDate.includes('T')) {
        paymentDate = paymentDate.split('T')[0];
      }
      formData.append('payment_date', paymentDate);
    }

    if (requestData.notes) {
      formData.append('notes', requestData.notes);
    }

    if (requestData.payment_proof_uri) {
      const filename = requestData.payment_proof_uri.split('/').pop() || `payment-proof-${Date.now()}.jpg`;
      const match = /\.(\w+)$/.exec(filename);
      let extension = match ? match[1].toLowerCase() : 'jpg';
      if (extension === 'jpg') {
        extension = 'jpeg';
      }
      const type = `image/${extension}`;

      formData.append('payment_proof', {
        uri: requestData.payment_proof_uri,
        name: filename,
        type,
      });
    }

    const response = await axios.post(API.PAYMENT_REQUEST_CREATE, formData, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000
    });

    if (response.data && response.data.success) {
      return response.data;
    } else {
      throw new Error(response.data?.message || 'Failed to create payment request');
    }
  } catch (error) {
    console.error('❌ Error creating payment request:', error.response?.data || error.message);
    if (error.response) {
      const errorMessage = error.response.data?.message || `Server error: ${error.response.status}`;
      throw new Error(errorMessage);
    } else if (error.request) {
      throw new Error('Network error: Please check your internet connection');
    } else {
      throw new Error(error.message || 'Unknown error occurred');
    }
  }
};

/**
 * Get payment proof image URL
 * @param {string} paymentProofPath - Payment proof path from backend
 * @returns {string} Full URL to payment proof image
 */
export const getPaymentProofUrl = (paymentProofPath) => {
  if (!paymentProofPath) return null;
  // If already a full URL, return as is
  if (paymentProofPath.startsWith('http')) {
    return paymentProofPath;
  }
  // Otherwise, construct URL from base path
  return `${API.BASE_URL}/${paymentProofPath}`;
};

/**
 * Get payment collection statistics
 * @returns {Promise<Object>} Payment statistics
 */
export const getPaymentStats = async (params = {}, signal) => {
  try {
    const authToken = await AsyncStorage.getItem('authToken');

    const response = await axios.get(API.PAYMENT_REQUEST_STATS, {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      params,
      signal,
    });

    if (response.data && response.data.success) {
      return response.data.data;
    } else {
      throw new Error(response.data?.message || 'Failed to fetch payment stats');
    }
  } catch (error) {
    console.error('Error fetching payment stats:', error);
    return null;
  }
};
