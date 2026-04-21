import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useState, useEffect } from "react";
import { toast, Toaster } from "react-hot-toast";
import "./App.css";

// Common Components
import ProtectedRoute from "./components/ProtectedRoute";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import PageContent from "./components/PageContent";
import { AiOutlineCheckCircle } from "react-icons/ai";
import Footer from "./components/Footer";


import DashboardLayout from "./DashboardHeader";

// Product Management
import Catagory from "./pages/productManagement/Catagory";
import Inventory from "./pages/productManagement/Inventory";
import InventoryHistory from "./pages/productManagement/InventoryHistory";
import Product from "./pages/productManagement/Product";
import Offers from "./pages/productManagement/Offers";
import AddOffers from "./pages/productManagement/AddOffers";
import EditOffers from "./pages/productManagement/EditOffers";
import Coupons from "./pages/productManagement/Coupons";
import AddCoupons from "./pages/productManagement/AddCoupons";
import EditCoupons from "./pages/productManagement/EditCoupons";
import DemoHandover from "./pages/productManagement/DemoHandover";
import DemoHandoverDetails from "./pages/productManagement/DemoHandoverDetails";

//Marketing_Collaterals management
import MarketingCollaterals from "./pages/MarketingCollaterals/CollateralsProduct";
import CollateralsInventory from "./pages/MarketingCollaterals/CollateralsInventory";
import CollateralRequests from "./pages/MarketingCollaterals/CollateralRequests";
import CollateralHistoryPage from "./pages/MarketingCollaterals/CollateralHistoryPage";
import EmployeeRequestDetails from "./pages/MarketingCollaterals/EmployeeRequestDetails";
import EmployeeRequestUsers from "./pages/MarketingCollaterals/EmployeeRequestUsers";

// Notification and Alerts
import OrderDelivery from "./pages/NotificationandAlerts/OrderDelivery";
import EmployeeAlerts from "./pages/NotificationandAlerts/EmployeeAlerts";
import CustomAlerts from "./pages/NotificationandAlerts/CustomAlerts";

import StockApproval from "./pages/productManagement/stockApproval";
import ViewStockApproval from "./pages/productManagement/ViewStockApproval";

// Manage Users
import ManageUsers from "./pages/manage/ManageUsers";
import ManageEditForm from "./pages/manage/ManageEditForm";
import UserManageForm from "./pages/manage/UserManageForm";
import ManageUserView from "./pages/manage/ManageUserView";
import Roles from "./pages/manage/Roles";
import RolePermissions from "./pages/manage/RolePermissions";
import VehicleManageForm from "./pages/manage/VehicleManageForm";
import VehicleManageTable from "./pages/manage/VehicleManageTable";
// Attendance & Travel
import Attendances from "./pages/AttendanceAndTravel/Attendances/Attendances";
import ShopAttendance from "./pages/AttendanceAndTravel/Attendances/ShopAttendance";
import DeliveryAttendance from "./pages/AttendanceAndTravel/Attendances/DeliveryAttendance";
import AttendancesFrom from "./pages/AttendanceAndTravel/Attendances/AttendancesFrom";
import ViewAttendance from "./pages/AttendanceAndTravel/Attendances/ViewAttendance";
import EmployeeVisitCalendar from "./pages/AttendanceAndTravel/Attendances/EmployeeVisitCalendar";
import EmployeeVisitDetails from "./pages/AttendanceAndTravel/Attendances/EmployeeVisitDetails";

import LeaveRequest from "./pages/AttendanceAndTravel/Attendances/LeaveRequest";
import LeaveRequestForm from "./pages/AttendanceAndTravel/Attendances/LeaveRequestForm";
import ApprovedLeaves from "./pages/AttendanceAndTravel/Attendances/ApprovedLeaves";
import RejectedLeaves from "./pages/AttendanceAndTravel/Attendances/RejectedLeaves";

import ExpenseClaims from "./pages/AttendanceAndTravel/Attendances/ExpenseClaims";
import ExpenseClaimsFrom from "./pages/AttendanceAndTravel/Attendances/ExpenseClaimsFrom";
import LeaveDetails from "./pages/AttendanceAndTravel/Attendances/LeaveDetails";

import ManageHolidaysCalendar from "./pages/AttendanceAndTravel/Attendances/Holidays";

// Customer Management
import ViewCustomer from "./pages/CustomerManagement/Customers/ViewCustomer";
import EditviewCustomer from "./pages/CustomerManagement/Customers/EditviewCustomer";
import ViewLeads from "./pages/CustomerManagement/Customers/ViewLeads";
import ViewLeadsForm from "./pages/CustomerManagement/Customers/viewLeadsForm";
import AddLeadWithoutCustomer from "./pages/CustomerManagement/Customers/AddLeadWithoutCustomer";
import EditLeadsForm from "./pages/CustomerManagement/Customers/EditLeadsForm";
import ViewLeadDetails from "./pages/CustomerManagement/Customers/ViewLeadDetails";
import EmployeeLeadDetails from "./pages/CustomerManagement/Customers/EmployeeLeadDetails";
import ViewDayPlan from "./pages/CustomerManagement/Customers/ViewDayPlan";
import CustomerManageForm from "./pages/CustomerManagement/Customers/CustomerManageForm";
import ManageCustomerView from "./pages/CustomerManagement/Customers/ManageCustomerView";
import BrandNewCustomers from "./pages/CustomerManagement/Customers/BrandNewCustomers";
import EditBrandNewCustomer from "./pages/CustomerManagement/Customers/EditBrandNewCustomer";

// Delivery Plan Creation
import DeliveryPlan from "./pages/DeliveryPlanCreation/DeliveryPlans";
import CreateDeliveryPlan from "./pages/DeliveryPlanCreation/CreateDeliveryPlan";

// Order Summary & Review
import OrderSummaryReview from "./pages/OrderSummary/OrderSummaryReview";
import Refusals from "./pages/OrderSummary/Refusals";
import OrderDetails from "./pages/OrderSummary/OrderDetails";
import PaymentCollection from "./pages/OrderSummary/PaymentCollection";
import PaymentCollectionRequest from "./pages/OrderSummary/PaymentCollectionRequest";

import StockHistory from "./pages/productManagement/StockHistory";
//Live Tracking and Amendments
import LiveTracking from "./pages/LiveTracking/LiveTrackingMap";
import LiveTrackingTable from "./pages/LiveTracking/LiveTrackingTable";
import MidRouteEditForm from "./pages/LiveTracking/MidRouteEditForm";

// Delivery & Invoicing
import VerifyProofs from "./pages/DeliveryAndInvoicing/VerifyProofs";
import AutoInvoiceGeneration from "./pages/DeliveryAndInvoicing/AutoInvoiceGeneration";

// Target Setting & Monitoring
import Forcastbyskuagent from "./pages/Target Setting & Monitoring/Forcastbyskuagent";
import ForcastbyskuagentForm from "./pages/Target Setting & Monitoring/ForcastbySkuAgentForm";

// Route & Day Planning
import Planning from "./pages/Route & Day Planning/Planning";
import CreatePlan from "./pages/Route & Day Planning/CreatePlan";
import RoutePlanForm from "./pages/Route & Day Planning/RoutePlanForm";
import MidDayPlanRequests from "./pages/Route & Day Planning/MidDayPlanRequests";

// Authentication
import Login from "./pages/Authentication/Login";
// import Register from "./pages/Authentication/Register";
import ResetPassword from "./pages/Authentication/ResetPassword";
import ForgotPassword from "./pages/Authentication/ForgotPassword";
import EmailVerification from "./pages/Authentication/EmailVerification";
import TwoStepVerification from "./pages/Authentication/TwoStepVerification";
// import LockScreen from "./pages/Authentication/LockScreen";

// Settings Pages (yaha aapke components hone chahiye)
import SettingsLayout from "./layouts/SettingsLayout";

import AccountSettings from "./pages/SettingProfile/GeneralSettings/AccountSetting";
import SecuritySetting from "./pages/SettingProfile/GeneralSettings/SecuritySetting";
import ReportIssueList from "./pages/ReportAnIssue/ReportIssueList";
import ReportIssueDetails from "./pages/ReportAnIssue/ReportIssueDetails";

// Reports module
import CollateralReport from "./pages/ReportsModule/CollateralReport";
import EmployeeReports from "./pages/ReportsModule/EmployeeReports";
import DeliveryReport from "./pages/ReportsModule/DeliveryReport";
import ExpenseReport from "./pages/ReportsModule/ExpenseReport";
import CustomReport from "./pages/ReportsModule/CustomReport";
import ProductReports from "./pages/ReportsModule/ProductReports";
import Rolles from "./pages/manage/Roles";

// Feedback Management
import CustomerFeedBackForDevileryAgent from "./pages/FeedBackManagement/CustomerFeedBackForDevileryAgent";
import CustomerFeedBackForSalesAgent from "./pages/FeedBackManagement/CustomerFeedBackForSalesAgent";
import SalesAgentFeedBackToCustomer from "./pages/FeedBackManagement/SalesAgentFeedBackToCustomer";

// Dashboard
import Dashboard from "./pages/Dashboard/Dashboard";
import SalesPerformance from "./pages/SalesPerformance/SalesPerformance";
import NotFound from "./pages/NotFound/NotFound";


function AppContent() {
  const location = useLocation();
  const Navigate = useNavigate();

  const [isLocked, setIsLocked] = useState(false);

  // Socket connection for notifications (Expenses, etc.)




  // Inactivity timer
  useEffect(() => {
    let timer;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        setIsLocked(true);
      }, 10 * 60 * 1000); // 10 min inactivity
    };
    window.addEventListener("mousemove", resetTimer);
    window.addEventListener("keydown", resetTimer);
    resetTimer();
    return () => {
      window.removeEventListener("mousemove", resetTimer);
      window.removeEventListener("keydown", resetTimer);
      clearTimeout(timer);
    };
  }, []);

  // Authentication routes
  const authRoutes = [
    "/login",
    "/forget-password",
    "/reset-password",
    "/email-verification",
    "/two-step-verification",
  ];

  if (authRoutes.includes(location.pathname)) {
    switch (location.pathname) {
      case "/login":
        return <Login />;
      // case "/register":
      //   return <Register />;
      case "/forget-password":
        return <ForgotPassword />;
      case "/reset-password":
        return <ResetPassword />;
      case "/email-verification":
        return <EmailVerification />;
      case "/two-step-verification":
        return <TwoStepVerification />;

      default:
        return <Login />;
    }
  }

  return (
    <>
      <Routes>
        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >

          {/* Notification and Alerts */}

          <Route path="/order-delivery" element={<OrderDelivery />} />

          <Route path="/employee-alerts" element={<EmployeeAlerts />} />
          <Route path="/custom-alerts" element={<CustomAlerts />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sales-performance"
            element={
              <ProtectedRoute>
                <SalesPerformance />
              </ProtectedRoute>
            }
          />

          {/* Manage Users */}
          <Route path="/manageUsers" element={<ManageUsers />} />
          <Route path="/manageEditForm" element={<ManageEditForm />} />
          <Route path="/userManageForm" element={<UserManageForm />} />
          <Route path="/manageUserView" element={<ManageUserView />} />
          <Route path="/roles" element={<Rolles />} />
          <Route path="/roles/permissions/:roleId" element={<RolePermissions />} />
          <Route path="/vehicleManageForm" element={<VehicleManageForm />} />
          <Route path="/vehicleManageTable" element={<VehicleManageTable />} />
          {/* Attendance */}
          <Route path="/attendances" element={<Attendances />} />
          <Route path="/shopattendance" element={<ShopAttendance />} />
          <Route path="/delivery-attendance" element={<DeliveryAttendance />} />
          <Route path="/attendancesFrom" element={<AttendancesFrom />} />
          <Route path="/leaveRequest" element={<LeaveRequest />} />
          <Route path="/leaves/approved" element={<ApprovedLeaves />} />
          <Route path="/leaves/rejected" element={<RejectedLeaves />} />
          <Route path="/leaveRequestForm" element={<LeaveRequestForm />} />
          <Route path="/expenseClaims" element={<ExpenseClaims />} />
          <Route path="/expenses/details" element={<ExpenseClaimsFrom />} />
          <Route path="/LeaveDetails" element={<LeaveDetails />} />
          <Route path="/viewAttendance" element={<ViewAttendance />} />
          <Route
            path="/employee/visit-calendar"
            element={<EmployeeVisitCalendar />}
          />
          <Route
            path="/employee/visit-details"
            element={<EmployeeVisitDetails />}
          />
          <Route path="/manageHolidays" element={<ManageHolidaysCalendar />} />

          {/* Customers */}
          <Route path="/viewCustomer" element={<ViewCustomer />} />
          <Route path="/EditviewCustomer" element={<EditviewCustomer />} />
          <Route path="/viewLeads" element={<ViewLeads />} />
          <Route path="/viewLeadsForm" element={<ViewLeadsForm />} />
          <Route path="/addLeadWithoutCustomer" element={<AddLeadWithoutCustomer />} />
          <Route path="/editLeadsForm" element={<EditLeadsForm />} />
          <Route path="/viewLeadDetails" element={<ViewLeadDetails />} />
          <Route path="/employeeLeadDetails" element={<EmployeeLeadDetails />} />
          <Route path="/ViewDayPlan" element={<ViewDayPlan />} />
          <Route path="/CustomerManageForm" element={<CustomerManageForm />} />
          <Route path="/ManageCustomerView" element={<ManageCustomerView />} />
          <Route path="/brandNewCustomers" element={<BrandNewCustomers />} />
          <Route path="/editBrandNewCustomer" element={<EditBrandNewCustomer />} />

          {/* Products */}
          <Route path="/catagory" element={<Catagory />} />
          <Route path="/payment-collection" element={<PaymentCollection />} />
          <Route path="/payment-requests" element={<PaymentCollectionRequest />} />
          <Route path="/stock-history" element={<StockHistory />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/inventory/history/:id" element={<InventoryHistory />} />
          <Route path="/product" element={<Product />} />
          <Route path="/offers" element={<Offers />} />
          <Route path="/add-offer" element={<AddOffers />} />
          <Route path="/edit-offer" element={<EditOffers />} />
          <Route path="/coupons" element={<Coupons />} />
          <Route path="/add-coupon" element={<AddCoupons />} />
          <Route path="/edit-coupon" element={<EditCoupons />} />
          <Route path="/demo-handovers" element={<DemoHandover />} />
          <Route path="/demo-handover-details" element={<DemoHandoverDetails />} />

          {/* MarketingCollaterals management */}
          <Route
            path="/MarketingCollaterals"
            element={<MarketingCollaterals />}
          />
          <Route
            path="/CollateralsInventory"
            element={<CollateralsInventory />}
          />
          <Route
            path="/CollateralsInventory/history/:id"
            element={<CollateralHistoryPage />}
          />
          <Route path="/CollateralRequests" element={<CollateralRequests />} />
          <Route
            path="/EmployeeRequestDetails"
            element={<EmployeeRequestDetails />}
          />
          <Route
            path="/EmployeeRequestUsers"
            element={<EmployeeRequestUsers />}
          />

          {/* <Route path="/CollateralHistory" element={<CollateralHistory/>} /> */}

          <Route path="/stockApproval" element={<StockApproval />} />
          <Route path="/viewStockApproval" element={<ViewStockApproval />} />

          {/* Delivery Plan Creation */}
          <Route path="/DeliveryPlans" element={<DeliveryPlan />} />
          <Route path="/delivery-plans/create" element={<CreateDeliveryPlan />} />

          {/* Order Summary & Review */}
          <Route path="/OrderSummary" element={<OrderSummaryReview />} />
          <Route path="/Refusals" element={<Refusals />} />
          <Route path="/OrderDetails" element={<OrderDetails />} />
          <Route path="/PaymentCollection" element={<PaymentCollection />} />
          {/* Live Tracking and Amendments */}
          <Route path="/LiveTracking" element={<LiveTracking />} />
          <Route path="/LiveTrackingTable" element={<LiveTrackingTable />} />
          <Route path="/MidRouteEditForm" element={<MidRouteEditForm />} />

          {/* Delivery & Invoicing */}
          <Route path="/verify-proofs" element={<VerifyProofs />} />
          <Route path="/auto-invoice" element={<AutoInvoiceGeneration />} />

          {/* Target Setting & Monitoring*/}
          <Route path="/Forcastbyskuagent" element={<Forcastbyskuagent />} />
          <Route
            path="/ForcastbyskuagentForm"
            element={<ForcastbyskuagentForm />}
          />

          {/* Route & Day Planning */}
          <Route path="/planning" element={<Planning />} />
          <Route path="/create-plan" element={<CreatePlan />} />
          <Route path="/CreateRoutePlan" element={<RoutePlanForm />} />
          <Route path="/mid-day-plan-requests" element={<MidDayPlanRequests />} />

          {/* Settings */}
          <Route path="/settings" element={<SettingsLayout />}>
            <Route index element={<AccountSettings />} />
            <Route path="account" element={<AccountSettings />} />
            <Route path="security" element={<SecuritySetting />} />
          </Route>

          {/* Report An Issue */}
          <Route path="/report-issues" element={<ReportIssueList />} />
          <Route path="/report-issues/:id" element={<ReportIssueDetails />} />


          {/* Reports module*/}
          <Route path="/collateral-report" element={<CollateralReport />} />

          <Route path="/employeereports" element={<EmployeeReports />} />
          <Route path="/deliveryreport" element={<DeliveryReport />} />
          <Route path="/expensereport" element={<ExpenseReport />} />
          <Route path="/customreport" element={<CustomReport />} />
          <Route path="/productreports" element={<ProductReports />} />

          {/* Feedback Management */}
          <Route path="/feedback/customer-delivery" element={<CustomerFeedBackForDevileryAgent />} />
          <Route path="/feedback/customer-sales" element={<CustomerFeedBackForSalesAgent />} />
          <Route path="/feedback/sales-customer" element={<SalesAgentFeedBackToCustomer />} />





        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
      {/* <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={true}
        closeOnClick={true}
        rtl={false}
        pauseOnFocusLoss={true}
        draggable={true}
        pauseOnHover={true}
        theme="light"
        enableMultiContainer={false}
      />
       */}
      {/* <Toaster
        position="top-right"
        reverseOrder={false}
        toastOptions={{
          duration: 3000,
          style: {
            padding: "16px 20px",
            borderRadius: "12px",
            color: "#222",
            fontWeight: "600",
            fontSize: "15px",
            boxShadow: "0 4px 15px rgba(0,0,0,0.2)",
            borderLeft: "6px solid",
          },
          success: { duration: 2500, icon: "✅" },
          error: { duration: 4000 },
        }}
      /> */}


      {/* <Toaster
  position="top-right"
  reverseOrder={false}
  toastOptions={{
    duration: 3000,
    style: {
      padding: "16px 20px",
      borderRadius: "12px",
      color: "#222",
      fontWeight: "600",
      fontSize: "15px",
      boxShadow: "0 4px 15px rgba(0,0,0,0.2)",
      borderLeft: "6px solid #222",
      position: "relative",
      overflow: "hidden",
    },
    success: {
      duration: 2500,
      icon: <AiOutlineCheckCircle size={30} color="#16a34a" />,
    },
    error: {
      duration: 4000,
      icon: <AiOutlineCheckCircle size={30} color="red" />,
    },
  }}
/> */}
      <Toaster
        position="top-right"
        reverseOrder={false}
        toastOptions={{
          duration: 3000,
          style: {
            padding: "16px 20px",
            borderRadius: "12px",
            color: "#222",
            fontWeight: "600",
            fontSize: "15px",
            boxShadow: "0 4px 15px rgba(0,0,0,0.2)",
            borderLeft: "6px solid #16a34a",
            position: "relative",
            overflow: "hidden",
          },
          success: {
            icon: <AiOutlineCheckCircle size={30} color="#16a34a" />,
          },
        }}
      />


      {/* <Toaster
  position="top-right"
  reverseOrder={false}
  toastOptions={{
    duration: 3000,
    style: {
      padding: "16px 20px",
      borderRadius: "12px",
      color: "#222",
      fontWeight: "600",
      fontSize: "15px",
      boxShadow: "0 4px 15px rgba(0,0,0,0.2)",
      borderLeft: "6px solid #16a34a",
      position: "relative",
      overflow: "hidden",
    },
    success: {
      icon: <AiOutlineCheckCircle size={30} color="#16a34a" />,
    },
  }}
>
  {(t) => (
    <div>
      {/* Bottom progress bar */}
      {/* <div className="toast-progress-line"></div>
    </div>
  )}
</Toaster> */}



      {/* <Toaster
        position="top-right"
        reverseOrder={false}
        toastOptions={{
          duration: 3000,
          success: {
            icon: (
              <span
                style={{
                  fontSize: "32px",
                  color: "#16a34a",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                ✔
              </span>
            ),
          },
          style: {
            background: "#ffffff",
            padding: "16px 20px",
            borderRadius: "12px",
            color: "#111",
            fontWeight: "600",
            fontSize: "16px",
            boxShadow: "0 4px 15px rgba(0,0,0,0.25)",
            borderLeft: "6px solid #16a34a",
            position: "relative",
            overflow: "hidden",
          },
        }}
      >
        {(t) => (
          <>
            {/* Bottom progress bar */}
      {/* <div
              style={{
                position: "absolute",
                left: 0,
                bottom: 0,
                height: "5px",
                width: "100%",
                background: "#bbf7d0",
              }}
            >
              <div
                className="toast-progress-line"
                style={{ height: "100%", background: "#16a34a" }}
              ></div>
            </div>
          </>
        )}
      </Toaster> */}

      {/* <Toaster
        position="top-right"
        closeButton
        expand
        duration={3000}
      /> */}
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
