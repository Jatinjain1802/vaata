import { useParams, useLocation, Link, useNavigate } from "react-router-dom";
import axios from "axios";
import "simplebar";
import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { formatDistanceToNow } from "date-fns";

const NotificationsDropdown = () => {
  const [notifications, setNotifications] = useState([]);

  const navigate = useNavigate();
  const dropdownRef = useRef(null);
  const notificationsRef = useRef(notifications);

  // Helper function to fix rupee symbol in notification messages
  const formatNotificationMessage = (message) => {
    if (!message) return message;
    // Replace question mark before numbers with rupee symbol
    // Handle various cases: ?940, ? 940, | ?940, etc.
    let formatted = message
      .replace(/\|\s*\?\s*(\d+\.?\d*)/g, '| ₹$1') // Replace | ?940 or |?940 with | ₹940
      .replace(/\?\s*(\d+\.?\d*)/g, '₹$1') // Replace ?940 or ? 940.00 with ₹940 or ₹940.00
      .replace(/\\u20B9/g, '₹') // Replace Unicode escape sequence
      .replace(/\u20B9/g, '₹'); // Ensure proper rupee symbol

    return formatted;
  };

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  useEffect(() => {
    const handleDropdownHidden = async () => {
      const unreadIds = notificationsRef.current
        .filter((n) => !n.is_read)
        .map((n) => n.id);

      if (unreadIds.length > 0) {
        try {
          await Promise.all(
            unreadIds.map((id) =>
              axios.put(
                `http://localhost:7000/api/notifications/${id}/read`,
                {},
                { withCredentials: true }
              )
            )
          );
          fetchNotifications(); // Refresh to remove "New" badges
        } catch (error) {
          console.error("Error marking notifications as read:", error);
        }
      }
    };

    const dropdownElement = dropdownRef.current;
    if (dropdownElement) {
      dropdownElement.addEventListener("hidden.bs.dropdown", handleDropdownHidden);
    }

    return () => {
      if (dropdownElement) {
        dropdownElement.removeEventListener(
          "hidden.bs.dropdown",
          handleDropdownHidden
        );
      }
    };
  }, []);


  useEffect(() => {
    fetchNotifications();

    const socket = io(`http://localhost:7000`);

    socket.on("new_expense", (data) => {
      fetchNotifications();
    });

    socket.on("new_attendance", (data) => {
      fetchNotifications();
    });

    socket.on("notification_update", (data) => {
      fetchNotifications();
    });

    socket.on("new_profile_update", (data) => {
      fetchNotifications();
    });

    socket.on("new_stock_request", (data) => {
      fetchNotifications();
    });

    socket.on("new_issue_report", (data) => {
      fetchNotifications();
    });

    socket.on("new_leave_request", (data) => {
      fetchNotifications();
    });

    socket.on("new_notification", (data) => {
      fetchNotifications();
    });

    socket.on("new_customer", (data) => {
      fetchNotifications();
    });

    socket.on("new_order", (data) => {
      fetchNotifications();
    });

    socket.on("new_mid_day_plan_request", (data) => {
      fetchNotifications();
    });

    return () => {
      socket.disconnect();
    };
  }, []);



  const fetchNotifications = async () => {
    try {
      const response = await axios.get("http://localhost:7000/api/notifications", {
        withCredentials: true,
      });
      setNotifications(response.data);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkAsRead = async (id) => {
    try {
      await axios.put(`http://localhost:7000/api/notifications/${id}/read`, {}, { withCredentials: true });
      fetchNotifications();
    } catch (error) {
      console.error("Error marking read:", error);
    }
  };



  return (
    <div className="notification_item me-2">
      <a
        href="#"
        className="btn btn-menubar bg-light position-relative"
        data-bs-toggle="dropdown"
        data-bs-auto-close="outside"
        ref={dropdownRef}
      >
        <i className="isax isax-notification fs-18" />
        {unreadCount > 0 && (
          <span
            className="position-absolute badge rounded-pill bg-danger"
            style={{
              fontSize: '10px',
              top: '-5px',
              right: '-8px',
              zIndex: 10,
              minWidth: '18px',
              height: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: '700',
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
              border: '2px solid white',
              padding: 0,
              lineHeight: 'normal'
            }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </a>
      <div className="dropdown-menu p-0 dropdown-menu-end shadow-sm border" style={{ minWidth: "340px", borderRadius: "12px", overflow: "hidden" }}>
        {/* White Header */}
        <div className="px-3 py-3 border-bottom d-flex align-items-center justify-content-between bg-white">
          <h6 className="mb-0 fw-semibold text-dark" style={{ fontSize: "16px" }}>Notifications</h6>
          <i className="isax isax-setting-2 text-muted" style={{ fontSize: "18px", cursor: "pointer" }}></i>
        </div>

        {/* Notification List */}
        <div className="notification-body bg-white" style={{ maxHeight: '320px', overflowY: 'auto' }}>
          {notifications.length === 0 ? (
            <div className="p-4 text-center">
              <i className="isax isax-notification-bing text-muted mb-2 d-block" style={{ fontSize: "32px" }}></i>
              <p className="text-muted mb-0" style={{ fontSize: "14px" }}>No notifications</p>
            </div>
          ) : (
            notifications.slice(0, 6).map((n) => {
              const getIconAndColor = (title, entityType) => {
                if (title?.includes("Profile") || title?.includes("Password") || entityType === "employee") return { icon: "isax-user", bg: "#e0e7ff", color: "#4f46e5" };
                if (title?.includes("Expense") || entityType === "expense") return { icon: "isax-money-send", bg: "#dcfce7", color: "#16a34a" };
                if (title?.includes("Check-Out")) return { icon: "isax-logout", bg: "#fee2e2", color: "#ef4444" };
                if (title?.includes("Attendance") || entityType === "attendance") return { icon: "isax-calendar-tick", bg: "#dbeafe", color: "#2563eb" };
                if (title?.includes("Leave") || entityType === "leave") return { icon: "isax-calendar-remove", bg: "#fef3c7", color: "#d97706" };
                if (title?.includes("Check") || entityType === "tracking") return { icon: "isax-location", bg: "#e0f2fe", color: "#0ea5e9" };
                if (title?.includes("Stock") || entityType === "stock") return { icon: "isax-box", bg: "#f3e8ff", color: "#9333ea" };
                if (title?.includes("Issue") || entityType === "issue") return { icon: "isax-warning-2", bg: "#fef2f2", color: "#dc2626" };
                if (title?.includes("Lead") || entityType === "lead") return { icon: "isax-profile-2user", bg: "#e0e7ff", color: "#4f46e5" };
                if (title?.includes("Collateral") || entityType === "collateral") return { icon: "isax-briefcase", bg: "#fef3c7", color: "#d97706" };
                if (title?.includes("Order") || entityType === "order") return { icon: "isax-shopping-cart", bg: "#fff7ed", color: "#ea580c" };
                if (title?.includes("Customer") || entityType === "customer") return { icon: "isax-user-add", bg: "#dcfce7", color: "#16a34a" };
                if (title?.includes("Mid-Day Plan") || title?.includes("Plan Request") || entityType === "mid_day_plan_request") return { icon: "isax-task-square", bg: "#fef3c7", color: "#d97706" };
                if (title?.includes("Message") || title?.includes("message")) return { icon: "isax-message", bg: "#fef9c3", color: "#ca8a04" };
                return { icon: "isax-notification", bg: "#f1f5f9", color: "#475569" };
              };

              const getRedirectPath = (title, entityType) => {
                if (title?.includes("Profile") || title?.includes("Password") || entityType === "employee") return "/manageUsers";
                if (title?.includes("Expense") || entityType === "expense") return "/expenseClaims";
                if (title?.includes("Attendance") || entityType === "attendance") return "/attendances";
                if (title?.includes("Leave") || entityType === "leave") return "/leaveRequest";
                if (title?.includes("Stock") || entityType === "stock") return "/stockApproval";
                if (title?.includes("Check") || entityType === "tracking") return "/employee-alerts";
                if (title?.includes("Issue") || entityType === "issue") return "/report-issue";
                if (title?.includes("Lead") || entityType === "lead") return "/viewLeads";
                if (title?.includes("Collateral") || entityType === "collateral") return "/CollateralRequests";
                if (title?.includes("Order") || entityType === "order") return "/orders";
                if (title?.includes("Customer") || entityType === "customer") return "/viewCustomer";
                if (title?.includes("Mid-Day Plan") || title?.includes("Plan Request") || entityType === "mid_day_plan_request") return "/mid-day-plan-requests";
                return "/employee-alerts";
              };

              const style = getIconAndColor(n.title, n.entity_type);

              const handleNotificationClick = async () => {
                if (!n.is_read) {
                  try {
                    await axios.put(`http://localhost:7000/api/notifications/${n.id}/read`, {}, { withCredentials: true });
                  } catch (err) {
                    console.error("Error marking as read:", err);
                  }
                }
                navigate(getRedirectPath(n.title, n.entity_type));
              };

              return (
                <div
                  key={n.id}
                  className={`px-3 py-3 border-bottom ${!n.is_read ? 'bg-light' : 'bg-white'}`}
                  style={{ cursor: "pointer", transition: "background-color 0.2s" }}
                  onClick={handleNotificationClick}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#f8fafc"}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = !n.is_read ? "#f8f9fa" : "#fff"}
                >
                  <div className="d-flex gap-3">
                    {/* Icon */}
                    <div
                      className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                      style={{ width: "40px", height: "40px", backgroundColor: style.bg }}
                    >
                      <i className={`isax ${style.icon}`} style={{ fontSize: "18px", color: style.color }}></i>
                    </div>

                    {/* Content */}
                    <div className="flex-grow-1">
                      <div className="d-flex align-items-center justify-content-between mb-1">
                        <p className="mb-0 fw-semibold text-dark" style={{ fontSize: "14px", lineHeight: "1.3" }}>
                          {n.title}
                        </p>
                        {!n.is_read && (
                          <span
                            className="badge rounded-pill"
                            style={{
                              fontSize: "10px",
                              padding: "3px 8px",
                              backgroundColor: "#dcfce7",
                              color: "#16a34a",
                              fontWeight: "600"
                            }}
                          >
                            NEW
                          </span>
                        )}
                      </div>
                      <p className="mb-2 text-secondary" style={{ fontSize: "13px", lineHeight: "1.4" }}>
                        {formatNotificationMessage(n.message)}
                      </p>
                      <div className="d-flex align-items-center text-muted" style={{ fontSize: "12px" }}>
                        <i className="isax isax-clock me-1" style={{ fontSize: "12px" }}></i>
                        {formatDistanceToNow(new Date(n.created_at))} ago
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-3 py-3 border-top bg-white text-center">
          <Link to="/employee-alerts" className="text-dark fw-medium" style={{ fontSize: "14px", textDecoration: "none" }}>
            View All
          </Link>
        </div>
      </div>
    </div>
  );
};

export default function HeaderWithTopbar() {
  const { name } = useParams(); // yahan se URL ka :name mil jayega
  const location = useLocation();
  const navigate = useNavigate();
  const [userProfile, setUserProfile] = useState({
    name: "",
    email: "",
    profilePic: null,
  });

  // Path to Page Name mapping

  const pathNameMap = {
    "/": "Dashboard",
    "/manageUsers": "All Employees",
    "/manageEditForm": "Edit Employee",
    "/userManageForm": "New Employee",
    "/manageUserView": "View Employees",
    "/rolles": "All Roles",
    "/attendances": "Attendances",
    "/leaveRequest": "Leave Request",
    "/expenseClaims": "Expense Claims",
    "/viewCustomer": "View Customer",
    "/viewLeads": "View Leads",
    "/catagory": "Catagory",
    "/inventory": "Inventory",
    "/offers": "Offers",
    "/product": "Products",
    "/settings": "Settings",
    // "/account":"Account",
    security: "Security",
  };

  // Current path
  const currentPath = location.pathname;
  // Agar path dynamic hai (jaise /dashboard/Amit), toh split karke base path lein
  const basePath = "/" + currentPath.split("/")[1];

  // Function to format page name from path
  const getPageNameFromPath = (path) => {
    if (!path || path === "/") return "Dashboard";
    const segments = path.split("/").filter(Boolean);
    const lastSegment = segments[segments.length - 1];
    if (!lastSegment) return "Dashboard";
    // Format: replace hyphens/underscores with spaces and capitalize words
    return lastSegment
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase()); 6
  };

  // Page name nikaalein
  const pageTitle = pathNameMap[basePath] || name || getPageNameFromPath(currentPath);

  // Fetch user profile data
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        // Get user data from localStorage
        const userData = JSON.parse(localStorage.getItem("data")) || {};
        const userName = userData.name || "";
        const userEmail = userData.email || "";
        const userId = userData.id || userData.employee_id;

        // Set basic info from localStorage
        setUserProfile({
          name: userName,
          email: userEmail,
          profilePic: null,
        });

        // Fetch employee details to get profile picture
        if (userId) {
          try {
            const response = await axios.get(
              `http://localhost:7000/api/employees/details/employeealldetails/${userId}`,
              { withCredentials: true }
            );
            const employeeData = response.data;
            const profilePic = employeeData?.profile_pic || employeeData?.details?.profile_pic;

            if (profilePic && profilePic !== ".P" && profilePic !== "") {
              setUserProfile((prev) => ({
                ...prev,
                profilePic: profilePic,
              }));
            }
          } catch (err) {
            console.error("Error fetching employee details:", err);
            // Keep default values if API fails
          }
        }
      } catch (err) {
        console.error("Error parsing user data:", err);
      }
    };

    fetchUserProfile();
  }, []);

  const handleLogout = async () => {
    try {
      await axios.post(
        "http://localhost:7000/api/employees/logout",
        {},
        {
          withCredentials: true,
        }
      );
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      try {
        localStorage.removeItem("token");
        localStorage.removeItem("rememberedEmail");
        localStorage.removeItem("rememberedPassword");
      } catch { }
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="header">
      <div className="main-header">
        {/* Logo */}
        {/* <div className="header-left">
            <img src="assets/img/Vaata-logo.png" alt="Logo" />
      
        </div> */}
        {/* Sidebar Menu Toggle Button */}
        <a
          id="mobile_btn"
          className="mobile_btn"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            const wrapper = document.querySelector('.main-wrapper');
            const html = document.querySelector('html');

            // Toggle classes
            if (wrapper) wrapper.classList.toggle('slide-nav');
            html.classList.toggle('menu-opened');

            // Handle Overlay
            let overlay = document.querySelector('.sidebar-overlay');
            if (!overlay) {
              overlay = document.createElement('div');
              overlay.className = 'sidebar-overlay';
              document.body.appendChild(overlay);

              overlay.addEventListener('click', () => {
                if (wrapper) wrapper.classList.remove('slide-nav');
                html.classList.remove('menu-opened');
                overlay.classList.remove('opened');
              });
            }
            overlay.classList.toggle('opened');
          }}
        >
          <span className="bar-icon">
            <span />
            <span />
            <span />
          </span>
        </a>
        <div className="header-user">
          <div className="nav user-menu nav-list">
            <div
              className="me-auto d-flex align-items-center"
              id="header-search"
            >
              {/* Add */}
              <div className="dropdown me-3">
                <a
                  className="btn btn-primary bg-gradient btn-xs btn-icon rounded-circle d-flex align-items-center justify-content-center"
                  data-bs-toggle="dropdown"
                  href="javascript:void(0);"
                  role="button"
                >
                  <i className="isax isax-add text-white" />
                </a>
                <ul className="dropdown-menu dropdown-menu-start p-2">
                  <li>
                    <a
                      href="add-invoice.html"
                      className="dropdown-item d-flex align-items-center"
                    >
                      <i className="isax isax-document-text-1 me-2" />
                      Invoice
                    </a>
                  </li>
                  <li>
                    <a
                      href="expenses.html"
                      className="dropdown-item d-flex align-items-center"
                    >
                      <i className="isax isax-money-send me-2" />
                      Expense
                    </a>
                  </li>
                  <li>
                    <a
                      href="add-credit-notes.html"
                      className="dropdown-item d-flex align-items-center"
                    >
                      <i className="isax isax-money-add me-2" />
                      Credit Notes
                    </a>
                  </li>
                  <li>
                    <a
                      href="add-debit-notes.html"
                      className="dropdown-item d-flex align-items-center"
                    >
                      <i className="isax isax-money-recive me-2" />
                      Debit Notes
                    </a>
                  </li>
                  <li>
                    <a
                      href="add-purchases-orders.html"
                      className="dropdown-item d-flex align-items-center"
                    >
                      <i className="isax isax-document me-2" />
                      Purchase Order
                    </a>
                  </li>
                  <li>
                    <a
                      href="add-quotation.html"
                      className="dropdown-item d-flex align-items-center"
                    >
                      <i className="isax isax-document-download me-2" />
                      Quotation
                    </a>
                  </li>
                  <li>
                    <a
                      href="add-delivery-challan.html"
                      className="dropdown-item d-flex align-items-center"
                    >
                      <i className="isax isax-document-forward me-2" />
                      Delivery Challan
                    </a>
                  </li>
                </ul>
              </div>
              {/* Start Breadcrumb */}
              <nav aria-label="breadcrumb">
                <ol className="breadcrumb breadcrumb-divide mb-0">
                  <li className="breadcrumb-item d-flex align-items-center">
                    <Link to="/">
                      <i className="isax isax-home-2 me-1" />
                      Home
                    </Link>
                  </li>
                  {currentPath === "/createInvoice" && (
                    <>
                      <li className="breadcrumb-item">
                        <Link to="/invoices">Invoice</Link>
                      </li>
                      <li
                        className="breadcrumb-item active"
                        aria-current="page"
                      >
                        Create New Invoice
                      </li>
                    </>
                  )}
                  {currentPath === "/addQuotation" && (
                    <>
                      <li className="breadcrumb-item">
                        <Link to="/quotation">Quotation</Link>
                      </li>
                      <li
                        className="breadcrumb-item active"
                        aria-current="page"
                      >
                        Add Quotations
                      </li>
                    </>
                  )}
                  {currentPath === "/addDelivery" && (
                    <>
                      <li className="breadcrumb-item">
                        <Link to="/Delivery">Delivery</Link>
                      </li>
                      <li
                        className="breadcrumb-item active"
                        aria-current="page"
                      >
                        Create New Delivery Challan
                      </li>
                    </>
                  )}
                  {currentPath === "/addCustomers" && (
                    <>
                      <li className="breadcrumb-item">
                        <Link to="/customers">Customer</Link>
                      </li>
                      <li
                        className="breadcrumb-item active"
                        aria-current="page"
                      >
                        Add New Customer
                      </li>
                    </>
                  )}
                  {currentPath === "/addPurchase" && (
                    <>
                      <li className="breadcrumb-item">
                        <Link to="/purChase">Purchase</Link>
                      </li>
                      <li
                        className="breadcrumb-item active"
                        aria-current="page"
                      >
                        Add Purchase
                      </li>
                    </>
                  )}
                  {currentPath === "/addDebit" && (
                    <>
                      <li className="breadcrumb-item">
                        <Link to="/debit">Debit Note</Link>
                      </li>
                      <li
                        className="breadcrumb-item active"
                        aria-current="page"
                      >
                        Add Debit Note
                      </li>
                    </>
                  )}
                  {(currentPath === "/supplierReport" ||
                    currentPath.includes("supplierReport")) && (
                      <>
                        <li className="breadcrumb-item">
                          <Link to="/reports">Reports</Link>
                        </li>
                        <li
                          className="breadcrumb-item active"
                          aria-current="page"
                        >
                          Supplier Report
                        </li>
                      </>
                    )}
                  {!currentPath.includes("createInvoice") &&
                    !currentPath.includes("addQuotation") &&
                    !currentPath.includes("addDelivery") &&
                    !currentPath.includes("addCustomers") &&
                    !currentPath.includes("addPurchase") &&
                    !currentPath.includes("addDebit") &&
                    !currentPath.includes("supplierReport") && (
                      <li
                        className="breadcrumb-item active"
                        aria-current="page"
                      >
                        {pageTitle}
                      </li>
                    )}
                </ol>
              </nav>
              {/* End Breadcrumb */}
            </div>
            <div className="d-flex align-items-center">
              {/* Supplier Report Navigation */}
              {/* <div className="nav-item me-3">
                  <Link
                    to="/supplierReport"
                    className="btn btn-primary btn-sm d-flex align-items-center"
                  >
                    <i className="isax isax-document-text me-2" />
                    Supplier Report
                  </Link>
                </div> */}
              {/* Search */}
              <div className="input-icon-end position-relative me-2">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search"
                />
                <span className="input-icon-addon">
                  <i className="isax isax-search-normal" />
                </span>
              </div>
              {/* /Search */}
              {/* Notification */}
              <NotificationsDropdown />
              {/* Light/Dark Mode Button */}
              <div className="me-2 theme-item">
                <a
                  href="javascript:void(0);"
                  id="dark-mode-toggle"
                  className="theme-toggle btn btn-menubar"
                >
                  <i className="isax isax-moon" />
                </a>
                <a
                  href="javascript:void(0);"
                  id="light-mode-toggle"
                  className="theme-toggle btn btn-menubar"
                >
                  <i className="isax isax-sun-1" />
                </a>
              </div>
              {/* User Dropdown */}
              <div className="dropdown profile-dropdown">
                <a
                  href="javascript:void(0);"
                  className="dropdown-toggle d-flex align-items-center"
                  data-bs-toggle="dropdown"
                  data-bs-auto-close="outside"
                >
                  <span className="avatar online">
                    {userProfile.profilePic ? (
                      <img
                        src={`${window.location.origin}/uploads/profile/${userProfile.profilePic}`}
                        alt={userProfile.name || "User"}
                        className="img-fluid rounded-circle"
                        onError={(e) => {
                          e.currentTarget.src = "/assets/img/vaatadefault.png";
                        }}
                      />
                    ) : (
                      <img
                        src="/assets/img/vaatadefault.png"
                        alt={userProfile.name || "User"}
                        className="img-fluid rounded-circle"
                      />
                    )}
                  </span>
                </a>
                <div className="dropdown-menu p-2">
                  <div className="d-flex align-items-center bg-light rounded-1 p-2 mb-2">
                    <span className="avatar avatar-lg me-2">
                      {userProfile.profilePic ? (
                        <img
                          src={`${window.location.origin}/uploads/profile/${userProfile.profilePic}`}
                          alt={userProfile.name || "User"}
                          className="rounded-circle"
                          onError={(e) => {
                            e.currentTarget.src = "/assets/img/vaatadefault.png";
                          }}
                        />
                      ) : (
                        <img
                          src="/assets/img/vaatadefault.png"
                          alt={userProfile.name || "User"}
                          className="rounded-circle"
                        />
                      )}
                    </span>
                    <div>
                      <h6 className="fs-14 fw-medium mb-1">{userProfile.name || "User"}</h6>
                      <p className="fs-13">{userProfile.email || ""}</p>
                    </div>
                  </div>
                  {/* Item*/}
                  <Link
                    className="dropdown-item d-flex align-items-center"
                    to="/settings"
                  >
                    <i className="isax isax-profile-circle me-2" />
                    Profile Settings
                  </Link>
                  {/* Item*/}
                  <Link
                    className="dropdown-item d-flex align-items-center"
                    to="/employee-alerts"
                  >
                    <i className="isax isax-notification me-2" />
                    Notifications
                  </Link>
                  <hr className="dropdown-divider my-2" />
                  {/* Item*/}
                  <a
                    className="dropdown-item logout d-flex align-items-center"
                    onClick={handleLogout}
                  >
                    <i className="isax isax-logout me-2" />
                    Sign Out
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Mobile Menu */}
        <div className="dropdown mobile-user-menu profile-dropdown">
          <a
            href="javascript:void(0);"
            className="dropdown-toggle d-flex align-items-center"
            data-bs-toggle="dropdown"
            data-bs-auto-close="outside"
          >
            <span className="avatar avatar-md online">
              {userProfile.profilePic ? (
                <img
                  src={`${window.location.origin}/uploads/profile/${userProfile.profilePic}`}
                  alt={userProfile.name || "User"}
                  className="img-fluid rounded-circle"
                  onError={(e) => {
                    e.currentTarget.src = "/assets/img/vaatadefault.png";
                  }}
                />
              ) : (
                <img
                  src="/assets/img/vaatadefault.png"
                  alt={userProfile.name || "User"}
                  className="img-fluid rounded-circle"
                />
              )}
            </span>
          </a>
          <div className="dropdown-menu p-2 mt-0">
            <a
              className="dropdown-item d-flex align-items-center"
              href="profile.html"
            >
              <i className="isax isax-profile-circle me-2" />
              Profile Settings
            </a>
            <a
              className="dropdown-item d-flex align-items-center"
              href="/inventoryReport"
            >
              <i className="isax isax-document-text me-2" />
              Reports
            </a>
            <a
              className="dropdown-item d-flex align-items-center"
              href="account-settings.html"
            >
              <i className="isax isax-setting me-2" />
              Settings
            </a>
            <a
              className="dropdown-item logout d-flex align-items-center"
              onClick={handleLogout}
            >
              <i className="isax isax-logout me-2" />
              Signout
            </a>
          </div>
        </div>
        {/* /Mobile Menu */}
      </div>
    </div>
  );
}
