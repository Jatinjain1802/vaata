// services/stockApi.js
import axios from 'axios';
import {API} from '../../../Config/api';


export const createStock = async stockData => {
  try {
    console.log(
      '📤 Sending stock data to backend:',
      JSON.stringify(stockData, null, 2),
    );

    const response = await axios.post(API.STOCK_CREATE, stockData, {
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log('Stock created successfully:', response.data);
    return response.data;
  } catch (error) {
    console.error(
      '❌ Error creating stock:',
      error.response?.data || error.message,
    );
    throw error;
  }
};


export const updateStock = async (transactionId, updateData) => {
  try {
    console.log('Updating stock transaction:', transactionId);
    console.log('Update data:', JSON.stringify(updateData, null, 2));

    const response = await axios.put(
      API.STOCK_UPDATE(transactionId),
      updateData,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      },
    );

    console.log('Stock updated successfully:', response.data);
    return response.data;
  } catch (error) {
    console.error(
      'Error updating stock:',
      error.response?.data || error.message,
    );
    throw error;
  }
};


export const getStocksBySalesAgent = async salesAgentId => {
  try {
    const response = await axios.get(API.STOCK_BY_SALES_AGENT(salesAgentId));
    console.log('Fetched stocks for agent:', salesAgentId);
    return response.data;
  } catch (error) {
    console.error(
      '❌ Error fetching stocks:',
      error.response?.data || error.message,
    );
    throw error;
  }
};


export const getAllStocks = async () => {
  try {
    const response = await axios.get(API.STOCK_GET_ALL);
    console.log('Fetched all stocks');
    return response.data;
  } catch (error) {
    console.error(
      '❌ Error fetching all stocks:',
      error.response?.data || error.message,
    );
    throw error;
  }
};
