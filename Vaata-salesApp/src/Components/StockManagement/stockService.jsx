// Components/StockManagement/stockService.js
import axios from 'axios';
import {API} from '../../Config/api';

// Configure axios defaults
axios.defaults.timeout = 30000;
axios.defaults.headers.common['Content-Type'] = 'application/json';
axios.defaults.headers.common['Accept'] = 'application/json';

// Request interceptor
axios.interceptors.request.use(
  config => {
    console.log('📤 API Request:', config.method?.toUpperCase(), config.url);
    return config;
  },
  error => {
    console.error('❌ Request Error:', error);
    return Promise.reject(error);
  },
);

// Response interceptor
axios.interceptors.response.use(
  response => {
    console.log('✅ API Response:', response.status, response.config.url);
    return response;
  },
  error => {
    console.error('❌ API Error:', error.response?.status, error.message);
    return Promise.reject(error);
  },
);

export const stockService = {
  // Get all stocks for a user
  getStocks: async userId => {
    try {
      console.log('🔄 Fetching stocks for user:', userId);
      const url = API.STOCK_BY_SALES_AGENT(userId);
      const response = await axios.get(url);

      console.log('📦 Raw Response:', JSON.stringify(response.data, null, 2));

      // Handle different response formats
      const stocksData =
        response.data?.data || response.data?.stocks || response.data || [];

      console.log('✅ Stocks fetched:', stocksData.length, 'items');
      return stocksData;
    } catch (error) {
      console.error(
        '❌ Error fetching stocks:',
        error.response?.data || error.message,
      );
      throw new Error(error.response?.data?.message || error.message);
    }
  },

  // Create multiple stocks
  createBulkStocks: async payload => {
    try {
      console.log('📤 Creating bulk stocks:', JSON.stringify(payload, null, 2));
      const response = await axios.post(API.STOCK_CREATE, payload);

      console.log('✅ Stocks created:', response.data);
      return response.data;
    } catch (error) {
      console.error(
        '❌ Error creating stocks:',
        error.response?.data || error.message,
      );
      throw new Error(error.response?.data?.message || error.message);
    }
  },

  // Update a stock
  updateStock: async (id, payload) => {
    try {
      console.log('📤 Updating stock:', id);
      console.log('📝 Update payload:', JSON.stringify(payload, null, 2));

      const url = API.STOCK_UPDATE(id);
      const response = await axios.put(url, payload);

      console.log('✅ Stock updated:', response.data);
      return response.data;
    } catch (error) {
      console.error(
        '❌ Error updating stock:',
        error.response?.data || error.message,
      );
      throw new Error(error.response?.data?.message || error.message);
    }
  },

  // Delete a stock
  // Delete a stock
  deleteStock: async id => {
    try {
      console.log('🗑️ Deleting stock:', id);
      const url = API.STOCK_DELETE(id);
      const response = await axios.delete(url);

      console.log('✅ Stock deleted successfully:', response.data);
      return response.data;
    } catch (error) {
      console.error(
        '❌ Error deleting stock:',
        error.response?.data || error.message,
      );
      throw new Error(error.response?.data?.message || error.message);
    }
  },
};
