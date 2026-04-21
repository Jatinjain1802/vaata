import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
const Sidebar = () => {
  const [openMenu, setOpenMenu] = useState(""); // "" means koi bhi open nahi
  const location = useLocation();
  const isReportIssueRoute = location.pathname.startsWith("/report-issues");

  // Get user data
  const userData = JSON.parse(localStorage.getItem("data")) || {};
  const userRole = userData.role ? userData.role.toLowerCase().replace(/\s/g, "") : "";
  const accessibleModules = userData.accessible_modules || [];

  const hasAccess = (moduleName) => {
    if (userRole === "superadmin") return true;
    return accessibleModules.includes(moduleName);
  };

  return (
    <div>
      <style>
        {`
          .sidebar-menu ul { border: none !important; border-bottom: none !important; }
          .sidebar-menu li { border-bottom: none !important; }
          .sidebar-menu ul li a { border-bottom: none !important; }
        `}
      </style>
      <div className="sidebar" id="sidebar-two">
        {/* Start Logo */}
        <div className="sidebar-logo">
          <Link to="/" className="logo logo-normal">
            <img
              src="/assets/img/Vaata-logo.png"
              alt="Logo"
              style={{ width: "56%", marginTop: "-10px" }}
            />
          </Link>
        </div>
        {/* End Logo */}

        {/* Search */}
        <div className="sidebar-search">
          <div className="input-icon-end position-relative">
            <input type="text" className="form-control" placeholder="Search" />
            <span className="input-icon-addon">
              <i className="isax isax-search-normal" />
            </span>
          </div>
        </div>
        {/* /Search */}

        {/*- Sidenav Menu */}
        <div className="sidebar-inner overflow-y-auto" data-simplebar="">
          <div id="sidebar-menu" className="sidebar-menu">
            <ul>
              {/* Dashboard */}
              <li>
                <ul>
                  <li>
                    <Link
                      to="/"
                      className={location.pathname === "/" ? "active" : ""}
                    >
                      <i className="isax isax-element-45" />
                      <span>Dashboard</span>
                    </Link>
                  </li>
                </ul>
              </li>

              {/* Employee Management */}
              {(hasAccess("employees") || hasAccess("roles") || hasAccess("vehicles")) && (
                <>

                  <li>
                    <ul>
                      <li className="submenu">
                        <Link
                          to="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setOpenMenu(openMenu === "Managements" ? "" : "Managements");
                          }}
                          className={
                            openMenu === "Managements" ||
                              ["/manageUsers", "/roles", "/vehicleManageTable"].includes(
                                location.pathname
                              )
                              ? "active subdrop"
                              : ""
                          }
                        >
                          <i className="isax isax-people5" />
                          <span>All Employees</span>
                          <span className="menu-arrow" />
                        </Link>

                        {/* Animate submenu */}
                        <AnimatePresence mode="wait">
                          {openMenu === "Managements" && (
                            <motion.ul
                              key="managements-menu"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.4, ease: "easeInOut" }}
                              style={{ overflow: "hidden" }}
                            >
                              {hasAccess("employees") && (
                                <li>
                                  <Link
                                    to="/manageUsers"
                                    className={
                                      location.pathname === "/manageUsers" ? "active" : ""
                                    }
                                  >
                                    Employees
                                  </Link>
                                </li>
                              )}
                              {hasAccess("roles") && (
                                <li>
                                  <Link
                                    to="/roles"
                                    className={location.pathname === "/roles" ? "active" : ""
                                    }
                                  >
                                    Roles
                                  </Link>
                                </li>
                              )}
                              {hasAccess("vehicles") && (
                                <li>
                                  <Link
                                    to="/vehicleManageTable"
                                    className={
                                      location.pathname === "/vehicleManageTable"
                                        ? "active"
                                        : ""
                                    }
                                  >
                                    Vehicle
                                  </Link>
                                </li>
                              )}
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </li>
                    </ul>
                  </li>
                </>
              )}

              {/* Attendance & Travel */}
              {(hasAccess("attendance") || hasAccess("leave") || hasAccess("expense") || hasAccess("holiday")) && (
                <>

                  <li>
                    <ul>
                      <li className="submenu">
                        <Link
                          to="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setOpenMenu(openMenu === "Attendance" ? "" : "Attendance");
                          }}
                          className={openMenu === "Attendance" ? "active subdrop" : ""}
                        >
                          <i className="isax isax-calendar-1" />
                          <span>Attendance</span>
                          <span className="menu-arrow" />
                        </Link>
                        {openMenu === "Attendance" && (
                          <ul>
                            {hasAccess("attendance") && (
                              <li>
                                <Link
                                  to="/attendances"
                                  className={
                                    location.pathname === "/attendances" ? "active" : ""
                                  }
                                >
                                  Attendance
                                </Link>
                              </li>
                            )}
                            {hasAccess("shopattendece") && (
                              <li>
                                <Link
                                  to="/shopattendance"
                                  className={
                                    location.pathname === "/shopattendance" ? "active" : ""
                                  }
                                >
                                  Shop Attendance
                                </Link>
                              </li>
                            )}
                            {hasAccess("deliveryplans") && (
                              <li>
                                <Link
                                  to="/delivery-attendance"
                                  className={
                                    location.pathname === "/delivery-attendance" ? "active" : ""
                                  }
                                >
                                  Delivery Attendance
                                </Link>
                              </li>
                            )}
                            {hasAccess("leave") && (
                              <li>
                                <Link
                                  to="/leaveRequest"
                                  className={
                                    location.pathname === "/leaveRequest" ? "active" : ""
                                  }
                                >
                                  Leave Request
                                </Link>
                              </li>
                            )}
                            {hasAccess("expense") && (
                              <li>
                                <Link
                                  to="/expenseClaims"
                                  className={
                                    location.pathname === "/expenseClaims" ? "active" : ""
                                  }
                                >
                                  Expenses Claims
                                </Link>
                              </li>
                            )}

                            {hasAccess("holiday") && (
                              <li>
                                <Link
                                  to="/manageHolidays"
                                  className={
                                    location.pathname === "/manageHolidays" ? "active" : ""
                                  }
                                >
                                  Holidays
                                </Link>
                              </li>
                            )}
                          </ul>
                        )}
                      </li>
                    </ul>
                  </li>
                </>
              )}

              {/* Customer Management */}
              {(hasAccess("customer") || hasAccess("leads")) && (
                <>

                  <li>
                    <ul>
                      <li className="submenu">
                        <Link
                          to="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setOpenMenu(openMenu === "Management" ? "" : "Management");
                          }}
                          className={openMenu === "Management" ? "active subdrop" : ""}
                        >
                          <i className="isax isax-user" />
                          <span>Customer</span>
                          <span className="menu-arrow" />
                        </Link>
                        {openMenu === "Management" && (
                          <ul>
                            {hasAccess("customer") && (
                              <li>
                                <Link
                                  to="/viewCustomer"
                                  className={
                                    location.pathname === "/viewCustomer" ? "active" : ""
                                  }
                                >
                                  View Customer
                                </Link>
                              </li>
                            )}
                            {hasAccess("leads") && (
                              <li>
                                <Link
                                  to="/viewLeads"
                                  className={
                                    location.pathname === "/viewLeads" ? "active" : ""
                                  }
                                >
                                  View Leads
                                </Link>
                              </li>
                            )}
                            {hasAccess("customer") && (
                              <li>
                                <Link
                                  to="/brandNewCustomers"
                                  className={
                                    location.pathname === "/brandNewCustomers" ? "active" : ""
                                  }
                                >
                                  Brand New Customers
                                </Link>
                              </li>
                            )}
                          </ul>
                        )}
                      </li>
                    </ul>
                  </li>
                </>
              )}

              {/* Product Catalog Management */}
              {(hasAccess("product") || hasAccess("category") || hasAccess("inventory") || hasAccess("offers") || hasAccess("coupons") || hasAccess("stocks")) && (
                <>

                  <li>
                    <ul>
                      <li className="submenu">
                        <Link
                          to="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setOpenMenu(openMenu === "product" ? "" : "product");
                          }}
                          className={openMenu === "product" ? "active subdrop" : ""}
                        >
                          <i className="isax isax-box5" />
                          <span>Product Management</span>
                          <span className="menu-arrow" />
                        </Link>
                        {openMenu === "product" && (
                          <ul>
                            {hasAccess("product") && (
                              <li>
                                <Link
                                  to="/product"
                                  className={
                                    location.pathname === "/product" ? "active" : ""
                                  }
                                >
                                  Products
                                </Link>
                              </li>
                            )}
                            {hasAccess("category") && (
                              <li>
                                <Link
                                  to="/catagory"
                                  className={
                                    location.pathname === "/catagory" ? "active" : ""
                                  }
                                >
                                  Category
                                </Link>
                              </li>
                            )}
                            {hasAccess("inventory") && (
                              <li>
                                <Link
                                  to="/inventory"
                                  className={
                                    location.pathname === "/inventory" ? "active" : ""
                                  }
                                >
                                  Inventory
                                </Link>
                              </li>
                            )}
                            {hasAccess("offers") && (
                              <li>
                                <Link
                                  to="/offers"
                                  className={
                                    location.pathname === "/offers" ? "active" : ""
                                  }
                                >
                                  Offers
                                </Link>
                              </li>
                            )}
                            {hasAccess("coupons") && (
                              <li>
                                <Link
                                  to="/coupons"
                                  className={
                                    location.pathname === "/coupons" ? "active" : ""
                                  }
                                >
                                  Coupons
                                </Link>
                              </li>
                            )}
                            {hasAccess("stocks") && (
                              <li>
                                <Link
                                  to="/stockApproval"
                                  className={
                                    location.pathname === "/stockApproval" ? "active" : ""
                                  }
                                >
                                  Stock Approval
                                </Link>
                              </li>
                            )}
                            {hasAccess("product") && (
                              <li>
                                <Link
                                  to="/demo-handovers"
                                  className={
                                    location.pathname === "/demo-handovers" ? "active" : ""
                                  }
                                >
                                  Demo Handovers
                                </Link>
                              </li>
                            )}
                          </ul>
                        )}
                      </li>
                    </ul>
                  </li>
                </>
              )}

              {/* Marketing Collaterals Management */}
              {(hasAccess("marketingcollaterals") || hasAccess("collaterals_inventory") || hasAccess("collateral_inventory_requests")) && (
                <>

                  <li>
                    <ul>
                      <li className="submenu">
                        <Link
                          to="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setOpenMenu(openMenu === "Marketing_Collaterals" ? "" : "Marketing_Collaterals");
                          }}
                          className={openMenu === "Marketing_Collaterals" ? "active subdrop" : ""}
                        >
                          <i className="isax isax-gallery" />
                          <span>Marketing Collaterals</span>
                          <span className="menu-arrow" />
                        </Link>
                        {openMenu === "Marketing_Collaterals" && (
                          <ul>
                            {hasAccess("marketingcollaterals") && (
                              <li>
                                <Link
                                  to="/MarketingCollaterals"
                                  className={
                                    location.pathname === "/MarketingCollaterals" ? "active" : ""
                                  }
                                >
                                  Marketing Collaterals
                                </Link>
                              </li>
                            )}
                            {hasAccess("collaterals_inventory") && (
                              <li>
                                <Link
                                  to="/CollateralsInventory"
                                  className={
                                    location.pathname === "/CollateralsInventory" ? "active" : ""
                                  }
                                >
                                  Inventory
                                </Link>
                              </li>
                            )}
                            {hasAccess("collateral_inventory_requests") && (
                              <li>
                                <Link
                                  to="/CollateralRequests"
                                  className={
                                    location.pathname === "/CollateralRequests" ? "active" : ""
                                  }
                                >
                                  CollateralRequests
                                </Link>
                              </li>
                            )}
                          </ul>
                        )}
                      </li>
                    </ul>
                  </li>
                </>
              )}

              {/* Target Setting & Monitoring */}
              {hasAccess("targets") && (
                <>

                  <li>
                    <ul>
                      <li className="submenu">
                        <Link
                          to="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setOpenMenu(openMenu === "forecast" ? "" : "forecast");
                          }}
                          className={openMenu === "forecast" ? "active subdrop" : ""}
                        >
                          <i className="isax isax-chart-21" />
                          <span>Forecast by SKU & Agent</span>
                          <span className="menu-arrow" />
                        </Link>
                        {openMenu === "forecast" && (
                          <ul>
                            <li>
                              <Link to="/Forcastbyskuagent">Sales Target</Link>
                            </li>
                          </ul>
                        )}
                      </li>
                    </ul>
                  </li>
                </>
              )}

              {/* Route & Day Planning */}
              {hasAccess("day_plan") && (
                <>

                  <li>
                    <ul>
                      <li className="submenu">
                        <Link
                          to="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setOpenMenu(openMenu === "DayPlanning" ? "" : "DayPlanning");
                          }}
                          className={
                            openMenu === "DayPlanning" ||
                              ["/planning", "/mid-day-plan-requests"].includes(
                                location.pathname
                              )
                              ? "active subdrop"
                              : ""
                          }
                        >
                          <i className="isax isax-task-square" />
                          <span>Day Planning</span>
                          <span className="menu-arrow" />
                        </Link>

                        {/* Animate submenu */}
                        <AnimatePresence mode="wait">
                          {openMenu === "DayPlanning" && (
                            <motion.ul
                              key="day-planning-menu"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.4, ease: "easeInOut" }}
                              style={{ overflow: "hidden" }}
                            >
                              <li>
                                <Link
                                  to="/planning"
                                  className={
                                    location.pathname === "/planning" ? "active" : ""
                                  }
                                >
                                  Day Plans
                                </Link>
                              </li>
                              <li>
                                <Link
                                  to="/mid-day-plan-requests"
                                  className={
                                    location.pathname === "/mid-day-plan-requests" ? "active" : ""
                                  }
                                >
                                  Mid-Day Plan Requests
                                </Link>
                              </li>
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </li>
                    </ul>
                  </li>
                </>
              )}


              {/* Delivery Plan Creation & Assignment */}
              {hasAccess("deliveryplans") && (
                <>

                  <li>
                    <ul>
                      <li>
                        <Link
                          to="/DeliveryPlans"
                          onClick={() => setOpenMenu("")}
                          className={location.pathname === "/DeliveryPlans" ? "active" : ""}
                        >
                          <i className="isax isax-calendar-tick5" />
                          <span>Delivery Plan Creation</span>
                        </Link>
                      </li>
                    </ul>
                  </li>
                </>
              )}

              {/* Sales Performance */}
              <li>
                <ul>
                  <li>
                    <Link
                      to="/sales-performance"
                      className={location.pathname === "/sales-performance" ? "active" : ""}
                    >
                      <i className="isax isax-chart-21" />
                      <span>Sales Performance</span>
                    </Link>
                  </li>
                </ul>
              </li>

              {/* Order Management */}
              {hasAccess("orders") && (
                <>

                  <li>
                    <ul>
                      <li className="submenu">
                        <Link
                          to="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setOpenMenu(openMenu === "Orders" ? "" : "Orders");
                          }}
                          className={
                            openMenu === "Orders" ||
                              ["/OrderSummary", "/OrderDetails", "/refusals"].includes(
                                location.pathname
                              )
                              ? "active subdrop"
                              : ""
                          }
                        >
                          <i className="isax isax-clipboard-text5" />
                          <span>Orders</span>
                          <span className="menu-arrow" />

                        </Link>

                        {/* Animate submenu */}
                        <AnimatePresence mode="wait">
                          {openMenu === "Orders" && (
                            <motion.ul
                              key="orders-menu"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.4, ease: "easeInOut" }}
                              style={{ overflow: "hidden" }}
                            >
                              <li>
                                <Link
                                  to="/OrderSummary"
                                  className={location.pathname === "/OrderSummary" ? "active" : ""}
                                >
                                  Order Summary
                                </Link>
                              </li>

                              <li>
                                <Link
                                  to="/Refusals"
                                  className={location.pathname === "/Refusals" ? "active" : ""}
                                >
                                  Refusals & Issues
                                </Link>
                              </li>
                              <li>
                                <Link
                                  to="/PaymentCollection"
                                  className={
                                    location.pathname === "/PaymentCollection" ? "active" : ""
                                  }
                                >
                                  Payment Collection
                                </Link>
                              </li>
                              <li>
                                <Link
                                  to="/payment-requests"
                                  className={
                                    location.pathname === "/payment-requests" ? "active" : ""
                                  }
                                >
                                  Payment Requests
                                </Link>
                              </li>
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </li>
                    </ul>
                  </li>
                </>
              )}


              {/* Live Tracking & Amendments */}
              {(hasAccess("shop_visits")) && (
                <>

                  <li>
                    <ul>
                      <li className="submenu">
                        <Link
                          to="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setOpenMenu(openMenu === "LiveTracking" ? "" : "LiveTracking");
                          }}
                          className={
                            openMenu === "LiveTracking" ||
                              ["/live-tracking", "/live-tracking/table"].includes(location.pathname)
                              ? "active subdrop"
                              : ""
                          }
                        >
                          <i className="isax isax-location5" />
                          <span>Live Tracking</span>
                          <span className="menu-arrow" />
                        </Link>

                        <AnimatePresence mode="wait">
                          {openMenu === "LiveTracking" && (
                            <motion.ul
                              key="live-tracking-menu"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.4, ease: "easeInOut" }}
                              style={{ overflow: "hidden" }}
                            >
                              <li>
                                <Link
                                  to="/LiveTracking"
                                  className={location.pathname === "/LiveTracking" ? "active" : ""}
                                >
                                  Agent Tracking
                                </Link>
                              </li>
                              <li>
                                <Link
                                  to="/LiveTrackingTable"
                                  className={location.pathname === "/LiveTrackingTable" ? "active" : ""}
                                >
                                  Route Tracking
                                </Link>
                              </li>
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </li>
                    </ul>
                  </li>
                </>
              )}



              {/* Delivery & Invoicing Control */}
              {(hasAccess("verifyProof") || hasAccess("orders")) && (
                <>

                  <li>
                    <ul>
                      <li className="submenu">
                        <Link
                          to="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setOpenMenu(openMenu === "DeliveryInvoice" ? "" : "DeliveryInvoice");
                          }}
                          className={
                            openMenu === "DeliveryInvoice" ||
                              ["/verify-proofs", "/auto-invoice"].includes(location.pathname)
                              ? "active subdrop"
                              : ""
                          }
                        >
                          <i className="isax isax-receipt-item" />
                          <span> Invoicing</span>
                          <span className="menu-arrow" />
                        </Link>

                        {/* Animate submenu */}
                        <AnimatePresence mode="wait">
                          {openMenu === "DeliveryInvoice" && (
                            <motion.ul
                              key="delivery-invoice-menu"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.4, ease: "easeInOut" }}
                              style={{ overflow: "hidden" }}
                            >
                              {hasAccess("verifyProof") && (
                                <li>
                                  <Link
                                    to="/verify-proofs"
                                    className={location.pathname === "/verify-proofs" ? "active" : ""}
                                  >
                                    Verify Proofs
                                  </Link>
                                </li>
                              )}
                              {hasAccess("orders") && (
                                <li>
                                  <Link
                                    to="/auto-invoice"
                                    className={location.pathname === "/auto-invoice" ? "active" : ""}
                                  >
                                    Auto Invoice Generation
                                  </Link>
                                </li>
                              )}
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </li>
                    </ul>
                  </li>
                </>
              )}

              {/* Feedback Management */}
              {(hasAccess("feedback") || true) && (
                <>
                  <li>
                    <ul>
                      <li className="submenu">
                        <Link
                          to="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setOpenMenu(openMenu === "feedback" ? "" : "feedback");
                          }}
                          className={
                            openMenu === "feedback" ||
                              ["/feedback/customer-delivery", "/feedback/customer-sales", "/feedback/sales-customer"].includes(
                                location.pathname
                              )
                              ? "active subdrop"
                              : ""
                          }
                        >
                          <i className="isax isax-message" />
                          <span>Feedback Management</span>
                          <span className="menu-arrow" />
                        </Link>

                        <AnimatePresence mode="wait">
                          {openMenu === "feedback" && (
                            <motion.ul
                              key="feedback-menu"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.4, ease: "easeInOut" }}
                              style={{ overflow: "hidden" }}
                            >
                              <li>
                                <Link
                                  to="/feedback/customer-delivery"
                                  className={location.pathname === "/feedback/customer-delivery" ? "active" : ""}
                                >
                                  Customer to Delivery Agent
                                </Link>
                              </li>
                              <li>
                                <Link
                                  to="/feedback/customer-sales"
                                  className={location.pathname === "/feedback/customer-sales" ? "active" : ""}
                                >
                                  Customer to Sales Agent
                                </Link>
                              </li>
                              <li>
                                <Link
                                  to="/feedback/sales-customer"
                                  className={location.pathname === "/feedback/sales-customer" ? "active" : ""}
                                >
                                  Sales Agent to Customer
                                </Link>
                              </li>
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </li>
                    </ul>
                  </li>
                </>
              )}

              {/* Support & Issues */}
              {hasAccess("reportAnIssue") && (
                <>

                  <li>
                    <ul>
                      <li className="submenu">
                        <Link
                          to="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setOpenMenu(openMenu === "reportIssue" ? "" : "reportIssue");
                          }}
                          className={
                            openMenu === "reportIssue" || isReportIssueRoute
                              ? "active subdrop"
                              : ""
                          }
                        >
                          <i className="isax isax-danger" />
                          <span>Report an Issue</span>
                          <span className="menu-arrow" />
                        </Link>
                        {openMenu === "reportIssue" || isReportIssueRoute ? (
                          <ul>
                            <li>
                              <Link
                                to="/report-issues"
                                className={
                                  location.pathname === "/report-issues" ? "active" : ""
                                }
                              >
                                Reports
                              </Link>
                            </li>

                          </ul>
                        ) : null}
                      </li>
                    </ul>
                  </li>
                </>
              )}

              {/* Notifications & Alerts */}
              {(hasAccess("attendance") || hasAccess("employees") || hasAccess("shop_visits") || hasAccess("orders")) && (
                <>

                  <li>
                    <ul>
                      <li className="submenu">
                        <Link
                          to="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setOpenMenu(openMenu === "Notifications" ? "" : "Notifications");
                          }}
                          className={openMenu === "Notifications" ? "active subdrop" : ""}
                        >
                          <i className="isax isax-notification5" />
                          <span>Notifications & Alerts</span>
                          <span className="menu-arrow" />
                        </Link>

                        {openMenu === "Notifications" && (
                          <ul>
                            {(hasAccess("attendance") || hasAccess("expense") || hasAccess("employees") || hasAccess("shop_visits")) && (
                              <li>
                                <Link
                                  to="/employee-alerts"
                                  className={location.pathname === "/employee-alerts" ? "active" : ""}
                                >
                                  Employee Alerts
                                </Link>
                              </li>
                            )}
                            {hasAccess("orders") && (
                              <li>
                                <Link
                                  to="/order-delivery"
                                  className={location.pathname === "/order-delivery" ? "active" : ""}
                                >
                                  Order Delivery
                                </Link>
                              </li>
                            )}
                            <li>
                              <Link
                                to="/custom-alerts"
                                className={location.pathname === "/custom-alerts" ? "active" : ""}
                              >
                                Custom Alerts
                              </Link>
                            </li>
                          </ul>
                        )}
                      </li>
                    </ul>
                  </li>
                </>
              )}

              {/* Reports Module */}
              {(hasAccess("employees") || hasAccess("deliveryplans") || hasAccess("expense")) && (
                <>


                  <li>
                    <ul className="border-bottom-0">
                      <li className="submenu">
                        <Link
                          to="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setOpenMenu(openMenu === "Reports" ? "" : "Reports");
                          }}
                          className={openMenu === "Reports" ? "active subdrop" : ""}
                        >
                          <i className="isax isax-document-text5" />
                          <span>Reports Module</span>
                          <span className="menu-arrow" />
                        </Link>


                        {openMenu === "Reports" && (
                          <ul >
                            {hasAccess("employees") && (
                              <li>
                                <Link
                                  to="/EmployeeReports"
                                  className={location.pathname === "/employee-reports" ? "active" : ""}
                                >
                                  Employee Reports
                                </Link>
                              </li>
                            )}
                            {hasAccess("deliveryplans") && (
                              <li>
                                <Link
                                  to="/DeliveryReport"
                                  className={location.pathname === "/delivery-report" ? "active" : ""}
                                >
                                  Delivery Report
                                </Link>
                              </li>
                            )}
                            {hasAccess("expense") && (
                              <li>
                                <Link
                                  to="/ExpenseReport"
                                  className={location.pathname === "/expense-report" ? "active" : ""}
                                >
                                  Expense Report
                                </Link>
                              </li>
                            )}
                            {hasAccess("customreports") && (
                              <li>
                                <Link
                                  to="/CustomReport"
                                  className={location.pathname === "/custom-report" ? "active" : ""}
                                >
                                  Custom Report
                                </Link>
                              </li>
                            )}
                            {hasAccess("collateralreports") && (
                              <li>
                                <Link
                                  to="/collateral-report"
                                  className={location.pathname === "/collateral-report" ? "active" : ""}
                                >
                                  Collateral Report
                                </Link>
                              </li>
                            )}
                            {(hasAccess("productreports") || hasAccess("product")) && (
                              <li>
                                <Link
                                  to="/productreports"
                                  className={location.pathname === "/productreports" ? "active" : ""}
                                >
                                  Product Reports
                                </Link>
                              </li>
                            )}

                          </ul>
                        )}
                      </li>
                    </ul>
                  </li>
                </>
              )}


            </ul>
          </div>
        </div>
      </div>
    </div >
  );
};

export default Sidebar;
