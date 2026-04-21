// activityLogger.js
// Utility to log activities in the mobile app
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../Config/api';
import { queryClient } from './queryClient';

// Activity types mapping
export const ACTIVITY_TYPES = {
  ORDER_CREATED: 'order_created',
  ORDER_UPDATED: 'order_updated',
  EXPENSE_CREATED: 'expense_created',
  EXPENSE_UPDATED: 'expense_updated',
  STOCK_CREATED: 'stock_created',
  STOCK_UPDATED: 'stock_updated',
  ATTENDANCE_MARKED: 'attendance_marked',
  ATTENDANCE_CHECK_IN: 'attendance_check_in',
  ATTENDANCE_CHECK_OUT: 'attendance_check_out',
  LEAVE_CREATED: 'leave_created',
  LEAVE_UPDATED: 'leave_updated',
  CUSTOMER_CREATED: 'customer_created',
  CUSTOMER_UPDATED: 'customer_updated',
  SHOP_VISIT: 'shop_visit',
  LEAD_CREATED: 'lead_created',
  ISSUE_REPORTED: 'issue_reported',
  PROFILE_UPDATED: 'profile_updated',
  DELIVERY_PLAN_CREATED: 'delivery_plan_created',
  COLLATERAL_REQUESTED: 'collateral_requested',
  STOCK_REQUEST_CREATED: 'stock_request_created',
  STOCK_DELETED: 'stock_deleted',
  EXPENSE_DELETED: 'expense_deleted',
};

// Icon mapping for different activity types
const ICON_MAP = {
  [ACTIVITY_TYPES.ORDER_CREATED]: 'shopping-cart',
  [ACTIVITY_TYPES.ORDER_UPDATED]: 'edit-2',
  [ACTIVITY_TYPES.EXPENSE_CREATED]: 'credit-card',
  [ACTIVITY_TYPES.EXPENSE_UPDATED]: 'edit-2',
  [ACTIVITY_TYPES.STOCK_CREATED]: 'package',
  [ACTIVITY_TYPES.STOCK_UPDATED]: 'edit-2',
  [ACTIVITY_TYPES.ATTENDANCE_MARKED]: 'clock',
  [ACTIVITY_TYPES.ATTENDANCE_CHECK_IN]: 'log-in',
  [ACTIVITY_TYPES.ATTENDANCE_CHECK_OUT]: 'log-out',
  [ACTIVITY_TYPES.LEAVE_CREATED]: 'calendar',
  [ACTIVITY_TYPES.LEAVE_UPDATED]: 'edit-2',
  [ACTIVITY_TYPES.CUSTOMER_CREATED]: 'user-plus',
  [ACTIVITY_TYPES.CUSTOMER_UPDATED]: 'edit-2',
  [ACTIVITY_TYPES.SHOP_VISIT]: 'map-pin',
  [ACTIVITY_TYPES.LEAD_CREATED]: 'target',
  [ACTIVITY_TYPES.ISSUE_REPORTED]: 'alert-circle',
  [ACTIVITY_TYPES.PROFILE_UPDATED]: 'user',
  [ACTIVITY_TYPES.DELIVERY_PLAN_CREATED]: 'calendar',
  [ACTIVITY_TYPES.COLLATERAL_REQUESTED]: 'gift',
  [ACTIVITY_TYPES.STOCK_REQUEST_CREATED]: 'package',
  [ACTIVITY_TYPES.STOCK_DELETED]: 'trash-2',
  [ACTIVITY_TYPES.EXPENSE_DELETED]: 'trash-2',
};

// Title mapping for different activity types
const TITLE_MAP = {
  [ACTIVITY_TYPES.ORDER_CREATED]: 'New Order Made!',
  [ACTIVITY_TYPES.ORDER_UPDATED]: 'Order Updated',
  [ACTIVITY_TYPES.EXPENSE_CREATED]: 'Expense Claim Created',
  [ACTIVITY_TYPES.EXPENSE_UPDATED]: 'Expense Claim Updated',
  [ACTIVITY_TYPES.STOCK_CREATED]: 'Stock Added',
  [ACTIVITY_TYPES.STOCK_UPDATED]: 'Stock Updated',
  [ACTIVITY_TYPES.ATTENDANCE_MARKED]: 'Attendance Marked',
  [ACTIVITY_TYPES.ATTENDANCE_CHECK_IN]: 'Attendance Check-In',
  [ACTIVITY_TYPES.ATTENDANCE_CHECK_OUT]: 'Attendance Check-Out',
  [ACTIVITY_TYPES.LEAVE_CREATED]: 'Leave Request Created',
  [ACTIVITY_TYPES.LEAVE_UPDATED]: 'Leave Request Updated',
  [ACTIVITY_TYPES.CUSTOMER_CREATED]: 'New Customer Added',
  [ACTIVITY_TYPES.CUSTOMER_UPDATED]: 'Customer Updated',
  [ACTIVITY_TYPES.SHOP_VISIT]: 'Shop Visit Recorded',
  [ACTIVITY_TYPES.LEAD_CREATED]: 'New Lead Created',
  [ACTIVITY_TYPES.ISSUE_REPORTED]: 'Issue Reported',
  [ACTIVITY_TYPES.PROFILE_UPDATED]: 'Profile Updated',
  [ACTIVITY_TYPES.DELIVERY_PLAN_CREATED]: 'Delivery Plan Created',
  [ACTIVITY_TYPES.COLLATERAL_REQUESTED]: 'Collateral Requested',
  [ACTIVITY_TYPES.STOCK_REQUEST_CREATED]: 'Stock Request Created',
  [ACTIVITY_TYPES.STOCK_DELETED]: 'Stock Deleted',
  [ACTIVITY_TYPES.EXPENSE_DELETED]: 'Expense Claim Deleted',
};

/**
 * Log an activity to the server
 * @param {string} activityType - Type of activity (from ACTIVITY_TYPES)
 * @param {string} title - Title of the activity (optional, will use default if not provided)
 * @param {string} subtitle - Subtitle/description of the activity
 * @param {string} icon - Icon name (optional, will use default if not provided)
 * @param {object} metadata - Additional metadata (optional)
 */
export const logActivity = async (activityType, subtitle, title = null, icon = null, metadata = null) => {
  try {
    // Get auth token
    const authToken = await AsyncStorage.getItem('authToken');
    if (!authToken) {
      console.warn('⚠️ [ActivityLogger] No auth token found, skipping activity log');
      return;
    }

    // Get user ID
    const userId = await AsyncStorage.getItem('userId');
    if (!userId) {
      console.warn('⚠️ [ActivityLogger] No user ID found, skipping activity log');
      return;
    }

    // Use defaults if not provided
    const finalTitle = title || TITLE_MAP[activityType] || 'Activity Performed';
    const finalIcon = icon || ICON_MAP[activityType] || 'edit-2';

    // Prepare payload
    const payload = {
      activity_type: activityType,
      title: finalTitle,
      subtitle: subtitle || '',
      icon: finalIcon,
      metadata: metadata || null
    };

    // Make API call
    const response = await axios.post(
      API.ACTIVITY_LOG_CREATE,
      payload,
      {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.data.success) {
      console.log('✅ [ActivityLogger] Activity logged:', activityType);

      queryClient.invalidateQueries({
        queryKey: ['activityLogs', 'my'],
        refetchType: 'active' // Only refetch active queries (visible components)
      });

      console.log('🔄 [ActivityLogger] Cache invalidated - components will auto-update');
    }
  } catch (error) {
    // Don't throw error, just log it - we don't want activity logging to break the app
    console.error('❌ [ActivityLogger] Error logging activity:', error.response?.data || error.message);
  }
};

/**
 * Quick helper functions for common activities
 */
export const activityLogger = {
  logOrderCreated: (orderNo, customerName) => {
    logActivity(
      ACTIVITY_TYPES.ORDER_CREATED,
      `You have created a new order ${orderNo} for ${customerName}`,
      null,
      null,
      { order_no: orderNo, customer_name: customerName }
    );
  },

  logOrderUpdated: (orderNo) => {
    logActivity(
      ACTIVITY_TYPES.ORDER_UPDATED,
      `You have updated order ${orderNo}`,
      null,
      null,
      { order_no: orderNo }
    );
  },

  logExpenseCreated: (amount, description) => {
    logActivity(
      ACTIVITY_TYPES.EXPENSE_CREATED,
      `You have created an expense claim of Rs.${amount}${description ? ` - ${description}` : ''}`,
      null,
      null,
      { amount, description }
    );
  },

  logExpenseUpdated: (expenseId) => {
    logActivity(
      ACTIVITY_TYPES.EXPENSE_UPDATED,
      `You have updated expense claim #${expenseId}`,
      null,
      null,
      { expense_id: expenseId }
    );
  },

  logExpenseDeleted: (expenseId) => {
    logActivity(
      ACTIVITY_TYPES.EXPENSE_DELETED,
      `You have deleted expense claim #${expenseId}`,
      null,
      null,
      { expense_id: expenseId }
    );
  },

  logStockCreated: (productName, quantity) => {
    logActivity(
      ACTIVITY_TYPES.STOCK_CREATED,
      `You have added ${quantity} units of ${productName} to stock`,
      null,
      null,
      { product_name: productName, quantity }
    );
  },

  logStockRequestCreated: (itemCount) => {
    logActivity(
      ACTIVITY_TYPES.STOCK_REQUEST_CREATED,
      `You have created a stock request for ${itemCount} items`,
      null,
      null,
      { item_count: itemCount }
    );
  },

  logStockUpdated: (productName) => {
    logActivity(
      ACTIVITY_TYPES.STOCK_UPDATED,
      `You have updated stock for ${productName}`,
      null,
      null,
      { product_name: productName }
    );
  },

  logStockDeleted: (stockId) => {
    logActivity(
      ACTIVITY_TYPES.STOCK_DELETED,
      `You have deleted stock request #${stockId}`,
      null,
      null,
      { stock_id: stockId }
    );
  },

  logAttendanceMarked: (checkInTime, checkOutTime = null) => {
    // Legacy support or if caller wants to log generic "marked"
    // But usually we prefer specific checks now
    if (checkOutTime) {
      activityLogger.logCheckOut(checkInTime, checkOutTime);
    } else {
      activityLogger.logCheckIn(checkInTime);
    }
  },

  logCheckIn: (checkInTime) => {
    logActivity(
      ACTIVITY_TYPES.ATTENDANCE_CHECK_IN,
      `You have checked in at ${checkInTime}`,
      null,
      null,
      { check_in: checkInTime }
    );
  },

  logCheckOut: (checkInTime, checkOutTime) => {
    logActivity(
      ACTIVITY_TYPES.ATTENDANCE_CHECK_OUT,
      `You have checked out at ${checkOutTime}`,
      null,
      null,
      { check_in: checkInTime, check_out: checkOutTime }
    );
  },

  logLeaveCreated: (leaveType, startDate, endDate) => {
    logActivity(
      ACTIVITY_TYPES.LEAVE_CREATED,
      `You have created a ${leaveType} leave request from ${startDate} to ${endDate}`,
      null,
      null,
      { leave_type: leaveType, start_date: startDate, end_date: endDate }
    );
  },

  logCustomerCreated: (customerName) => {
    logActivity(
      ACTIVITY_TYPES.CUSTOMER_CREATED,
      `You have added a new customer: ${customerName}`,
      null,
      null,
      { customer_name: customerName }
    );
  },

  logCustomerUpdated: (customerName) => {
    logActivity(
      ACTIVITY_TYPES.CUSTOMER_UPDATED,
      `You have updated customer: ${customerName}`,
      null,
      null,
      { customer_name: customerName }
    );
  },

  logShopVisit: (shopName) => {
    logActivity(
      ACTIVITY_TYPES.SHOP_VISIT,
      `You have visited shop: ${shopName}`,
      null,
      null,
      { shop_name: shopName }
    );
  },

  logLeadCreated: (leadName) => {
    logActivity(
      ACTIVITY_TYPES.LEAD_CREATED,
      `You have created a new lead: ${leadName}`,
      null,
      null,
      { lead_name: leadName }
    );
  },

  logIssueReported: (issueTitle) => {
    logActivity(
      ACTIVITY_TYPES.ISSUE_REPORTED,
      `You have reported an issue: ${issueTitle}`,
      null,
      null,
      { issue_title: issueTitle }
    );
  },

  logProfileUpdated: () => {
    logActivity(
      ACTIVITY_TYPES.PROFILE_UPDATED,
      'You have updated your profile information',
      null,
      null,
      null
    );
  },

  logDeliveryPlanCreated: (date) => {
    logActivity(
      ACTIVITY_TYPES.DELIVERY_PLAN_CREATED,
      `You have created a delivery plan for ${date}`,
      null,
      null,
      { date }
    );
  },

  logCollateralRequested: (collateralName) => {
    logActivity(
      ACTIVITY_TYPES.COLLATERAL_REQUESTED,
      `You have requested marketing collateral: ${collateralName}`,
      null,
      null,
      { collateral_name: collateralName }
    );
  },
};

export default activityLogger;

