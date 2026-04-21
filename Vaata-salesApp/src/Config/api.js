
export const BASE_URL = 'https://e286-103-107-99-164.ngrok-free.app';

export const API = {
  BASE_URL: BASE_URL,

  LOGIN: `${BASE_URL}/api/employees/login/sa`,
  UPDATE_PROFILE: id => `${BASE_URL}/api/employees/update/${id}`,
  UPDATE_PROFILE_DETAILS: id => `${BASE_URL}/api/employees/details/update/${id}`,
  FORGOT_PASSWORD: `${BASE_URL}/api/employees/forgot-password`,
  RESET_PASSWORD: `${BASE_URL}/api/employees/reset-password`,
  CHANGE_PASSWORD: `${BASE_URL}/api/employees/change-password`,
  RESEND_OTP: `${BASE_URL}/api/employees/resend-otp`,
  VERIFY_OTP: `${BASE_URL}/api/employees/verify-otp`,
  VERIFY_2FA: `${BASE_URL}/api/employees/verify-2fa`,
  EMPLOYEE_DETAILS: userId =>
    `${BASE_URL}/api/employees/details/employeealldetails/${userId}`,
  BIOMETRIC: `${BASE_URL}/api/employees/biometric`,
  TWO_fACTOR: `${BASE_URL}/api/employees/two-factor`,

  // Expense APIs
  EXPENSE_CREATE: `${BASE_URL}/api/expenses/create`,
  GET_ALL_EXPENSES: agentId => `${BASE_URL}/api/expenses/agent/${agentId}`,
  DELETE_EXPENSE: agentId => `${BASE_URL}/api/expenses/${agentId}`,
  EXPENSE_UPDATE: id => `${BASE_URL}/api/expenses/${id}/updateReactNative`,

  // Product APIs
  PRODUCT: `${BASE_URL}/api/products/get`,
  PRODUCT_DEMO: `${BASE_URL}/api/products/get-demo`,
  PRODUCT_EXCLUDING_DEMO: `${BASE_URL}/api/products/get-excluding-demo`,

  // Stock APIs - NEW
  STOCK_CREATE: `${BASE_URL}/api/stocks/create`,
  STOCK_GET_ALL: `${BASE_URL}/api/stocks/all`,
  STOCK_BY_SALES_AGENT: salesAgentId =>
    `${BASE_URL}/api/stocks/sales-agent/${salesAgentId}`,
  STOCK_UPDATE: transactionId =>
    `${BASE_URL}/api/stocks/update/${transactionId}`,
  STOCK_GET_PAGINATED: agentId =>
    `${BASE_URL}/api/stocks/agent-paginated/${agentId}`,
  STOCK_DELETE: id => `${BASE_URL}/api/stocks/delete/${id}`,

  //Marketing Collaterals APIs
  GET_ALL_MARKETING_COLLATERALS: `${BASE_URL}/api/marketingcollaterals/get`,
  MARKETING_COLLATERALS_CREATE: `${BASE_URL}/api/collateral_inventory_requests/create`,
  MARKETING_COLLATERAL_REQUESTS_GET: `${BASE_URL}/api/collateral_inventory_requests/get`,
  MARKETING_COLLATERAL_REQUESTS_STATS: `${BASE_URL}/api/collateral_inventory_requests/stats/summary`,
  MARKETING_COLLATERALS_DELETE: id => `${BASE_URL}/api/marketing-collaterals/delete/${id}`,



  // Attendance APIs
  ATTENDANCE_CREATE: `${BASE_URL}/api/attendance/create`,
  ATTENDANCE_TODAY: employeeId =>
    `${BASE_URL}/api/attendance/today?employee_id=${employeeId}`,
  ATTENDANCE_BY_EMPLOYEE: employeeId =>
    `${BASE_URL}/api/attendance/employee/${employeeId}`,
  ATTENDANCE_UPDATE: id => `${BASE_URL}/api/attendance/update/${id}`,
  ATTENDANCE_DELETE: id => `${BASE_URL}/api/attendance/delete/${id}`,
  //HOLIDAYS APIs
  HOLIDAYS_GET_ALL: `${BASE_URL}/api/holidays/get`,
  ATTENDANCE_SUMMARY: (employeeId, month) =>
    `${BASE_URL}/api/attendance/employee/${employeeId}/summary?month=${month}`,

  LEAVE_GET_ALL: `${BASE_URL}/api/leaves/get`,
  LEAVE_BY_ID: id => `${BASE_URL}/api/leaves/get/${id}`,
  LEAVE_BY_EMPLOYEE: employeeId =>
    `${BASE_URL}/api/leaves/employee/${employeeId}`,
  LEAVE_BY_STATUS: status => `${BASE_URL}/api/leaves/status/${status}`,
  LEAVE_CREATE: `${BASE_URL}/api/leaves/create`,
  LEAVE_UPDATE: id => `${BASE_URL}/api/leaves/update/${id}`,
  LEAVE_DELETE: id => `${BASE_URL}/api/leaves/delete/${id}`,
  LEAVE_CHANGE_STATUS: id => `${BASE_URL}/api/leaves/${id}/status`,
  REPORT_AN_ISSUE: `${BASE_URL}/api/report-issues/create`,
  GET_ALL_ISSUES_OF_USER: id => `${BASE_URL}/api/report-issues/employee/${id}`,
  DELETE_ISSUE: id => `${BASE_URL}/api/report-issues/delete/permanent/${id}`,

  //Sales Target APIs
  SALES_TARGET_EMPLOYEE: (month, employee_id) => `${BASE_URL}/api/targets/report/monthly?month=${month}&employee_id=${employee_id}`,
  SALES_TARGET_EMPLOYEE_WEEKLY: (month, employee_id) => `${BASE_URL}/api/targets/report/weekly?month=${month}&employee_id=${employee_id}`,
  SALES_TARGET_EMPLOYEE_PREVIOUS_MONTHS: (month, employee_id) => `${BASE_URL}/api/targets/report/previous-months?month=${month}&employee_id=${employee_id}`,

  // Folder Handling URLs
  EXPENSE_RECEIPTS: `${BASE_URL}/uploads/expenses/`,
  PRODUCT_IMAGES: `${BASE_URL}/uploads/products`,
  REPORT_ISSUES_IMAGES: `${BASE_URL}/uploads/report_issues/`,

  // Notifications
  GET_DEVICE_NOTIFICATIONS: employeeId => `${BASE_URL}/api/notifications/device/${employeeId}`,
  GET_DEVICE_NOTIFICATIONS_PAGINATED: (employeeId, page = 1, limit = 15) => `${BASE_URL}/api/notifications/device/paginated/${employeeId}?page=${page}&limit=${limit}`,
  MARK_DEVICE_NOTIFICATION_READ: id => `${BASE_URL}/api/notifications/device/${id}/read`,
  MARK_ALL_DEVICE_NOTIFICATIONS_READ: employeeId => `${BASE_URL}/api/notifications/device/all/read/${employeeId}`,
  SAVE_FCM_TOKEN: `${BASE_URL}/api/notifications/fcm-token`,

  // Leads APIs
  LEADS_CREATE: `${BASE_URL}/api/leads/create`,
  LEADS_GET_ALL: `${BASE_URL}/api/leads/get`,
  LEADS_BY_EMPLOYEE: employeeId => `${BASE_URL}/api/leads/get/employee/${employeeId}`,
  LEADS_STATS: `${BASE_URL}/api/leads/get/stats/summary`,
  LEADS_UPDATE: id => `${BASE_URL}/api/leads/update/${id}`,

  // Orders APIs
  ORDERS_BY_EMPLOYEE: `${BASE_URL}/api/orders/by-employee`,
  ORDERS_STATS: `${BASE_URL}/api/orders/stats/summary`,
  ORDER_DETAILS: id => `${BASE_URL}/api/orders/${id}`,

  // Day Plan APIs
  DAY_PLAN_WITH_DETAILS: (date, employeeId) => `${BASE_URL}/api/dayPlan/get_with_details?date=${date}&employee_id=${employeeId}`,
  DAY_PLAN_GET_ALL: (employeeId) => `${BASE_URL}/api/dayPlan/get_all?employee_id=${employeeId}`,
  DAY_PLAN_CREATE: `${BASE_URL}/api/dayPlan/create`,
  DAY_PLAN_ADD_LEAD: `${BASE_URL}/api/dayPlan/add-lead`,

  // Mid-Day Plan Request APIs
  MID_DAY_PLAN_REQUEST_CREATE: `${BASE_URL}/api/mid-day-plan-requests`,
  MID_DAY_PLAN_REQUEST_MY_REQUESTS: `${BASE_URL}/api/mid-day-plan-requests/my-requests`,
  MID_DAY_PLAN_REQUEST_ALL: `${BASE_URL}/api/mid-day-plan-requests/all`,
  MID_DAY_PLAN_REQUEST_PENDING: `${BASE_URL}/api/mid-day-plan-requests/pending`,
  MID_DAY_PLAN_REQUEST_BY_ID: (id) => `${BASE_URL}/api/mid-day-plan-requests/${id}`,
  MID_DAY_PLAN_REQUEST_UPDATE_STATUS: (id) => `${BASE_URL}/api/mid-day-plan-requests/${id}/status`,
  MID_DAY_PLAN_REQUEST_DELETE: (id) => `${BASE_URL}/api/mid-day-plan-requests/${id}`,

  // Customer APIs
  CUSTOMER_CREATE: `${BASE_URL}/api/customers/create`,
  CUSTOMER_BY_EMPLOYEE: (employeeId) => `${BASE_URL}/api/customers/get_by_employee/${employeeId}`,
  CUSTOMER_STATS: `${BASE_URL}/api/customers/stats/summary`,
  CUSTOMER_UPDATE: (id) => `${BASE_URL}/api/customers/update/${id}`,
  CUSTOMER_DETAILS_CREATE: `${BASE_URL}/api/customers/details/create`,
  CUSTOMER_DETAILS_UPDATE: (id) => `${BASE_URL}/api/customers/details/update/${id}`,
  SHOP_CREATE: (customerId) => `${BASE_URL}/api/shops/create/${customerId}`,
  SHOP_BULK_CREATE: (customerId) => `${BASE_URL}/api/shops/bulk-create/${customerId}`,

  // Shop Visits APIs
  SHOP_VISIT_CREATE: `${BASE_URL}/api/shop_visits/create`,
  SHOP_VISIT_CHECKOUT: (id) => `${BASE_URL}/api/shop_visits/checkout/${id}`,
  SHOP_VISIT_BY_EMPLOYEE: (employeeId) => `${BASE_URL}/api/shop_visits/employee/${employeeId}`,
  SHOP_FEEDBACK_CREATE: `${BASE_URL}/api/shop-feedback/create`,
  SHOP_FEEDBACK_BY_VISIT: (visitId) => `${BASE_URL}/api/shop-feedback/visit/${visitId}`,
  SHOP_VISIT_IMAGES: `${BASE_URL}/uploads/shop_visits/`,

  // Activity Logs APIs
  ACTIVITY_LOG_CREATE: `${BASE_URL}/api/activity-logs/create`,
  ACTIVITY_LOGS_MY: `${BASE_URL}/api/activity-logs/my`,
  ACTIVITY_LOGS_BY_EMPLOYEE: (employeeId) => `${BASE_URL}/api/activity-logs/employee/${employeeId}`,

  // Payment Collection APIs
  PAYMENT_COLLECTION_CREATE: `${BASE_URL}/api/payments/create`,
  PAYMENT_COLLECTION_GET_ALL: `${BASE_URL}/api/payments`,
  PAYMENT_COLLECTION_DELETE: id => `${BASE_URL}/api/payments/${id}`,

  // Payment Request APIs
  PAYMENT_REQUEST_CREATE: `${BASE_URL}/api/payment-requests/create`,
  PAYMENT_REQUEST_GET_ALL: `${BASE_URL}/api/payment-requests`,
  PAYMENT_REQUEST_APPROVE: id => `${BASE_URL}/api/payment-requests/${id}/approve`,
  PAYMENT_REQUEST_REJECT: id => `${BASE_URL}/api/payment-requests/${id}/reject`,
  PAYMENT_REQUEST_STATS: `${BASE_URL}/api/payment-requests/stats/summary`,

  // Payment Proof Images
  PAYMENT_PROOF_IMAGES: `${BASE_URL}/uploads/`,

  // Cart APIs
  CART_APPLICABLE_OFFERS: `${BASE_URL}/api/cart/offers`,
  CART_APPLICABLE_COUPONS: `${BASE_URL}/api/cart/coupons`,
  CART_CALCULATE: `${BASE_URL}/api/cart/calculate`,

  // Shop Visit Images

  // Demo Product Handover APIs
  DEMO_PRODUCT_HANDOVER_CREATE: `${BASE_URL}/api/demo-product-handovers`,
  DEMO_PRODUCT_HANDOVER_MY_HANDOVERS: `${BASE_URL}/api/demo-product-handovers/my-handovers`,
  DEMO_PRODUCT_HANDOVER_ALL: `${BASE_URL}/api/demo-product-handovers/all`,
  DEMO_PRODUCT_HANDOVER_BY_ID: (id) => `${BASE_URL}/api/demo-product-handovers/${id}`,
  DEMO_PRODUCT_HANDOVER_UPDATE_STATUS: (id) => `${BASE_URL}/api/demo-product-handovers/${id}/status`,
  DEMO_PRODUCT_HANDOVER_DELETE: (id) => `${BASE_URL}/api/demo-product-handovers/${id}`,
  DEMO_PRODUCT_HANDOVER_STATS: `${BASE_URL}/api/demo-product-handovers/stats/summary`,
};
