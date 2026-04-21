// services/productService.js
import axios from 'axios';
import { API } from '../../Config/api';

export const productService = {
  // Get all products
  getProducts: async () => {
    try {
      console.log('🔄 Fetching products from:', API.PRODUCT);
      const response = await axios.get(API.PRODUCT);

      console.log('📦 Raw Response:', JSON.stringify(response.data, null, 2));

      // Handle different response formats
      const productsData =
        response.data?.data || response.data?.products || response.data || [];

      console.log('✅ Products fetched:', productsData.length, 'items');
      return productsData;
    } catch (error) {
      console.error(
        '❌ Error fetching products:',
        error.response?.data || error.message,
      );
      throw new Error(error.response?.data?.message || error.message);
    }
  },

  getDemoProducts: async () => {
    try {
      console.log('🔄 Fetching demo products from:', API.PRODUCT_DEMO);
      const response = await axios.get(API.PRODUCT_DEMO);

      console.log('📦 Demo Raw Response:', JSON.stringify(response.data, null, 2));

      // Handle different response formats
      const productsData =
        response.data?.data || response.data?.products || response.data || [];

      console.log('✅ Demo Products fetched:', productsData.length, 'items');
      return productsData;
    } catch (error) {
      console.error(
        '❌ Error fetching demo products:',
        error.response?.data || error.message,
      );
      throw new Error(error.response?.data?.message || error.message);
    }
  },

  getProductsExcludingDemo: async () => {
    try {
      console.log('🔄 Fetching products excluding demo from:', API.PRODUCT_EXCLUDING_DEMO);
      const response = await axios.get(API.PRODUCT_EXCLUDING_DEMO);

      console.log('📦 Products Excluding Demo Raw Response:', JSON.stringify(response.data, null, 2));

      // Handle different response formats
      const productsData =
        response.data?.data || response.data?.products || response.data || [];

      console.log('✅ Products Excluding Demo fetched:', productsData.length, 'items');
      return productsData;
    } catch (error) {
      console.error(
        '❌ Error fetching products excluding demo:',
        error.response?.data || error.message,
      );
      throw new Error(error.response?.data?.message || error.message);
    }
  },
};
