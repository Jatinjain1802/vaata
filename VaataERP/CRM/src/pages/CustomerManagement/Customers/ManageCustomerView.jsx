import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useLocation } from "react-router-dom";
import DataTable from "react-data-table-component";
import { showErrorToast } from "../../../utils/customToast";
import usePermission from "../../../hooks/usePermission";

const SERVER_URL = "http://localhost:7000/";

const ManageCustomerView = () => {
  const location = useLocation();
  const { customerId } = location.state || {};

  // Permission control for customer_details module (customer detail/profile page)
  const { canUpdate } = usePermission('customer_details');

  const [isLoaded, setLoading] = useState();

  const [shops, setShops] = useState([]);
  const [createdByUser, setCreatedByUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [user, setUser] = useState({
    customer_id: "",
    name: "",
    email: "",
    mobile: "",
    date_of_birth: "",
    emergency_contact: "",
    ac_holder_name: "",
    driving_license: "",
    pan_card_no: "",
    aadhar_no: "",
    account_number: "",
    ifsc_code: "",
    created_at: "",
  });

  // Fetch orders from API
  const fetchOrders = async (code, phone) => {
    if (!code && !phone) return;
    try {
      // Prioritize fetching by customer_id (code) if available, or phone
      // Note: Backend 'getAllOrders' currently uses AND if both are passed. 
      // For now, we'll pass customer_id if available as it's more specific.
      let url = `http://localhost:7000/api/orders?`;
      if (code) url += `customer_id=${code}`;
      // if (phone) url += `&phone=${phone}`; // Uncomment if backend supports OR or loose matching

      const res = await axios.get(url);
      if (res.data && res.data.success) {
        setOrders(res.data.data);
      }
    } catch (err) {
      console.error("Error fetching orders:", err);
    }
  };

  const fetchBasicDetails = async (id) => {
    try {
      const res = await axios.get(`http://localhost:7000/api/customers/get/${id}`, { withCredentials: true });
      const data = res.data;

      // merge basic details with existing user state
      setUser((prevUser) => ({
        ...prevUser,
        customer_id: data.customer_code,
        name: data.name,
        email: data.email,
        mobile: data.phone,
        created_at: data.created_at || "",
      }));

      // Fetch creator details if created_by exists
      if (data.created_by) {
        try {
          const creatorRes = await axios.get(`http://localhost:7000/api/employees/get/${data.created_by}`, { withCredentials: true });

          if (creatorRes.data && creatorRes.data.data) {
            setCreatedByUser(creatorRes.data.data);
          } else if (creatorRes.data && creatorRes.data.name) {
            setCreatedByUser(creatorRes.data);
          }
        } catch (err) {
          console.error("Error fetching creator details:", err);
        }
      } else {
        console.log("No created_by field in customer data:", data);
      }
    } catch (err) {
      //console.error("Error fetching basic details:", err.response || err);
    }
  };

  const fetchEmployees = async (id) => {
    try {
      const res = await axios.get(
        `http://localhost:7000/api/customers/details/get/${id}`,
        { withCredentials: true }
      );
      const data = res.data;

      // Check if details are not filed
      if (data && data.detailsNotFiled) {
        let warning = document.getElementById("Warning");
        if (warning) {
          warning.innerHTML = "<center><h5>Please complete profile</h5></center>";
        }
        if (data.details) {
          setUser((prevUser) => ({
            ...prevUser,
            ...data.details
          }));
        }
      } else if (data) {
        // ✅ Map DB fields → what your UI expects
        const mappedUser = {
          pan_card_no: data.pan_card_no || "",
          aadhar_no: data.aadhaar_no || "",              // spelling fix
          emergency_contact: data.alternate_phone || "", // mapping
          ac_holder_name: data.account_holder_name || "",
          account_number: data.account_no || "",
          ifsc_code: data.ifsc_code || "",
          profile_pic: data.profile_pic || "",
          date_of_birth: data.dob || "",                // mapping
        };

        setUser((prevUser) => ({
          ...prevUser,     // keep previous values (name, email, phone)
          ...mappedUser    // overwrite only the fields coming from details API
        }));
      }
      return res.data;
    } catch (err) {
      console.error("Error fetching customer details:", err.response || err);
      // If 404, it means details not found - that's okay
      if (err.response && err.response.status === 404) {
        let warning = document.getElementById("Warning");
        if (warning) {
          warning.innerHTML = "<center><h5>Please complete profile</h5></center>";
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchShops = async (id) => {
    try {
      const res = await axios.get(`http://localhost:7000/api/shops/get/customer/id/${id}`, { withCredentials: true });
      const sortedShops = (res.data || []).sort((a, b) => a.id - b.id);
      setShops(sortedShops);
    } catch (err) {
      console.error("Error fetching shops:", err);
      setShops([]);
    }
  };

  useEffect(() => {
    if (customerId) {
      fetchBasicDetails(customerId);
      fetchEmployees(customerId);
      fetchShops(customerId);
      // Removed immediate fetchOrders here, moving to dependent useEffect
    }
  }, [customerId]);

  // Fetch orders when customer_id (code) is available from fetchBasicDetails
  useEffect(() => {
    if (user.customer_id) {
      fetchOrders(user.customer_id, user.mobile);
    }
  }, [user.customer_id]);

  // Format currency
  const formatCurrency = (amount) => {
    return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
  };

  // Get badge class for Order By
  const getOrderByBadgeClass = (orderBy) => {
    // Determine badge based on generic logic or specific strings if needed
    return "badge-soft-primary";
  };

  // Get badge class for Payment Status
  const getPaymentStatusBadge = (status) => {
    const s = (status || "").toUpperCase();
    switch (s) {
      case "PAID":
        return { class: "badge-soft-success", icon: "isax-tick-circle" };
      case "PARTIALLY_PAID":
      case "PARTIALLY PAID":
        return { class: "badge-soft-primary", icon: "isax-timer" };
      case "PENDING":
      case "UNPAID":
        return { class: "badge-soft-warning", icon: "isax-slash" };
      case "CANCELLED":
      case "UNCOLLECTABLE":
        return { class: "badge-soft-danger", icon: "isax-danger" };
      default:
        return { class: "badge-soft-secondary", icon: "" };
    }
  };

  // Table columns
  const columns = [
    {
      name: "Order ID",
      selector: (row) => row.order_uid || row.order_id,
      sortable: true,
      cell: (row) => (
        <a href="javascript:void(0);" className="link-default">
          {row.order_uid || row.order_id}
        </a>
      ),
    },
    {
      name: "Order Date",
      selector: (row) => row.created_at,
      sortable: true,
      cell: (row) => new Date(row.created_at).toLocaleDateString()
    },
    {
      name: "Order By",
      selector: (row) => row.employee_name,
      cell: (row) => (
        <span className={`badge ${getOrderByBadgeClass(row.employee_name)} badge-sm`}>
          {row.employee_name || 'Website'}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Amount",
      selector: (row) => row.total,
      cell: (row) => <span className="text-dark">{formatCurrency(row.total)}</span>,
      sortable: true,
    },
    {
      name: "Paid",
      selector: (row) => row.payment_status,
      cell: (row) => (row.payment_status === 'PAID' ? formatCurrency(row.total) : '-'),
      sortable: true,
    },
    {
      name: "Payment Status",
      selector: (row) => row.payment_status,
      cell: (row) => {
        const badge = getPaymentStatusBadge(row.payment_status);
        return (
          <span className={`badge ${badge.class} badge-sm d-inline-flex align-items-center`}>
            {row.payment_status || 'PENDING'}
            {badge.icon && <i className={`isax ${badge.icon} ms-1`} />}
          </span>
        );
      },
      sortable: true,
    },
    {
      name: "Payment Method",
      selector: (row) => row.payment_method,
      sortable: true,
      cell: (row) => row.payment_method || '-'
    },
    {
      name: "Action",
      width: "120px",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center me-2"
            title="View"
            data-bs-toggle="modal"
            data-bs-target="#order_details_modal"
            onClick={() => setSelectedOrder(row)}
          >
            <i className="isax isax-eye" />
          </button>
          <button
            className="dropdown-item d-flex align-items-center me-2"
            title="Edit"
            onClick={() => {
              if (!canUpdate) {
                showErrorToast('You do not have permission to edit order details');
                return;
              }
              // Add edit logic here
            }}
            disabled={!canUpdate}
          >
            <i className="isax isax-edit" />
          </button>
        </div>
      ),
      ignoreRowClick: true,
      allowOverflow: true,
      button: true,
    },
  ];

  // Custom styles matching ManageUsers
  const customStyles = {
    table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
    headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px", "&:hover": { backgroundColor: "#f9fafb", minHeight: "35px" } } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
  };

  return (
    <>
      <div className="page-wrapper">
        {/* Start Content */}
        <div className="content content-two">
          {/* Page Header */}
          {/* <div className="d-flex d-block align-items-center justify-content-between flex-wrap gap-3 mb-3">
            <div>
              <h6>
                <a href="/ViewCustomer">
                  <i className="isax isax-arrow-left fs-16 me-2" />
                  Customer Details
                </a>
              </h6>
            </div>
          
          </div> */}
          {/* End Page Header */}
          {/* start row */}
          <div className="row" id="Warning"></div>
          <div className="row">
            <div className="col-xl-12">
              {/* Start User */}
              <div className="card bg-light customer-details-info position-relative overflow-hidden">
                <div className="card-body position-relative z-1">
                  {/* Profile Header */}
                  <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-3">
                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                      <div className="avatar avatar-xxl rounded-circle flex-shrink-0">
                        <img
                          src={
                            user.profile_pic
                              ? `${SERVER_URL}/uploads/profile/${user.profile_pic}`
                              : "assets/img/users/user-08.jpg"
                          }
                          alt={user.name || "user"}
                          className="img-fluid rounded-circle border border-white border-2"
                          style={{ width: "80px", height: "80px", objectFit: "cover" }}
                        />
                      </div>
                      <div>
                        <p className="text-primary fs-14 fw-medium mb-1">
                          <span className="fw-semibold">Customer ID:</span> &nbsp;
                          {user.customer_id ? user.customer_id : "-"}
                        </p>
                        <h6 className="mb-1 text-capitalize">
                          {user.name ? user.name : "-"}
                          <img
                            src="assets/img/icons/confirme.svg"
                            alt="confirme"
                            className="ms-1"
                          />
                        </h6>
                        {/* <p className="fs-14 fw-regular my-2">
            <i className="isax isax-location fs-14 me-1 text-gray-9" />
            {user.address ? user.address : "-"} {user.pin_code}
         
            </p> 
          <p className="m-0">  {user.home_lat ? `${user.home_lat}, ${user.home_long}` : ""}
          </p> */}
                      </div>
                    </div>
                    {/* <a
        href="#"
        className="btn btn-outline-white border border-1 border-grey border-sm bg-white"
      >
        <i className="isax isax-edit-2 fs-13 fw-semibold text-dark me-1" /> Edit
        Profile
      </a> */}
                  </div>

                  {/* Personal Details */}
                  <div className="card shadow-sm mb-3 bg-white">
                    <div className="card-header bg-cust-vaata text-white fw-semibold">
                      Personal Details
                    </div>
                    <div className="card-body border-0 shadow-none">
                      <div className="row">
                        <div className="col-md-3">
                          <div className="mb-1 fs-14 d-flex align-items-center">
                            <i className="isax isax-sms text-danger fs-14 me-2" />  <small className="text-muted d-block"> Email</small>
                          </div>
                          <p className="fw-semibold text-black">{user.email ? <a href={`mailto:${user.email}`}>{user.email}</a> : "Not provided"}</p>
                        </div>
                        <div className="col-md-3">
                          <div className="mb-1 fs-14 d-flex align-items-center">
                            <i className="isax isax-call text-success fs-14 me-2" />  <small className="text-muted d-block"> Phone</small>
                          </div>
                          <p className="fw-semibold text-black">{user.mobile ? user.mobile : "Not provided"}</p>
                        </div>
                        <div className="col-md-3">
                          <div className="mb-1 fs-14 d-flex align-items-center">
                            <i className="isax isax-calendar text-primary fs-14 me-2" /> <small className="text-muted d-block"> Date of Birth</small>
                          </div>
                          <p className="fw-semibold text-black">
                            {user.date_of_birth
                              ? new Date(user.date_of_birth).toLocaleDateString()
                              : "Not provided"}
                          </p>
                        </div>
                        <div className="col-md-3">
                          <div className="mb-1 fs-14 d-flex align-items-center">
                            <i className="isax isax-user text-info fs-14 me-2" /> <small className="text-muted d-block"> Created By</small>
                          </div>
                          <p className="fw-semibold text-black">{createdByUser?.name || "Not provided"}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-6">
                      {/* Identity Details */}
                      <div className="card shadow-sm mb-3 bg-white">
                        <div className="card-header bg-cust-vaata text-white fw-semibold">
                          Identity Details
                        </div>
                        <div className="card-body border-0 shadow-none">
                          {user.pan_card_no || user.aadhar_no || user.emergency_contact ? (
                            <div className="row">
                              <div className="col-md-6 mb-4">
                                <div className="mb-1 fs-14 d-flex align-items-center">
                                  <i className="isax isax-card-pos text-info fs-14 me-2" /><small className="text-muted d-block"> PAN Number</small>
                                </div>
                                <p className="fw-semibold text-black">{user.pan_card_no || "Not provided"}</p>
                              </div>
                              <div className="col-md-6 mb-4">
                                <div className="mb-1 fs-14 d-flex align-items-center">
                                  <i className="isax isax-card text-warning fs-14 me-2" /><small className="text-muted d-block"> Aadhaar Number</small>
                                </div>
                                <p className="fw-semibold text-black">{user.aadhar_no || "Not provided"}</p>
                              </div>
                              <div className="col-md-6 mb-4">
                                <div className="mb-1 fs-14 d-flex align-items-center">
                                  <i className="isax isax-profile-2user text-danger fs-14 me-2" /><small className="text-muted d-block"> Emergency Contact</small>
                                </div>
                                <p className="fw-semibold text-black">{user.emergency_contact || "Not provided"}</p>
                              </div>
                            </div>
                          ) : (
                            <p className="text-muted text-center py-3 mb-0">Not provided</p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="col-6">
                      {/* Bank Details */}
                      <div className="card shadow-sm mb-3 bg-white">
                        <div className="card-header bg-cust-vaata text-white fw-semibold">
                          Bank Details
                        </div>
                        <div className="card-body border-0 shadow-none">
                          {user.ac_holder_name || user.account_number || user.ifsc_code ? (
                            <div className="row">
                              <div className="col-md-6 mb-4">
                                <div className="mb-1 fs-14 d-flex align-items-center">
                                  <i className="isax isax-user text-primary fs-14 me-2" />  <small className="text-muted d-block"> Account Holder</small>
                                </div>
                                <p className="fw-semibold text-black">{user.ac_holder_name || "Not provided"}</p>
                              </div>
                              <div className="col-md-6 mb-4">
                                <div className="mb-1 fs-14 d-flex align-items-center">
                                  <i className="isax isax-bank text-danger fs-14 me-2" /> <small className="text-muted d-block"> Account Number</small>
                                </div>
                                <p className="fw-semibold text-black">{user.account_number || "Not provided"}</p>
                              </div>
                              <div className="col-md-6 mb-4">
                                <div className="mb-1 fs-14 d-flex align-items-center">
                                  <i className="isax isax-money fs-14 me-2" />  <small className="text-muted d-block"> IFSC Code</small>
                                </div>
                                <p className="fw-semibold text-black">{user.ifsc_code || "Not provided"}</p>
                              </div>
                            </div>
                          ) : (
                            <p className="text-muted text-center py-3 mb-0">Not provided</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Shop Details Section */}
                  <div className="row">
                    <div className="col-12">
                      <div className="card shadow-sm mb-3 bg-white">
                        <div className="card-header bg-cust-vaata text-white fw-semibold">
                          Shop Details
                        </div>
                        <div className="card-body border-0 shadow-none">
                          {shops.length > 0 ? (
                            shops.map((shop, index) => (
                              <div key={shop.id || index} className="mb-4 border-bottom pb-3">
                                <h6 className="text-primary mb-3">Shop {index + 1}: {shop.shop_name}</h6>
                                <div className="row">
                                  <div className="col-md-3 mb-3">
                                    <div className="mb-1 fs-14 d-flex align-items-center">
                                      <i className="isax isax-shop text-primary fs-14 me-2" /> <small className="text-muted d-block"> Shop Name</small>
                                    </div>
                                    <p className="fw-semibold text-black">{shop.shop_name || "Not provided"}</p>
                                  </div>
                                  <div className="col-md-3 mb-3">
                                    <div className="mb-1 fs-14 d-flex align-items-center">
                                      <i className="isax isax-location text-danger fs-14 me-2" /> <small className="text-muted d-block"> Address</small>
                                    </div>
                                    <p className="fw-semibold text-black">{shop.shop_address || "Not provided"}</p>
                                  </div>
                                  <div className="col-md-3 mb-3">
                                    <div className="mb-1 fs-14 d-flex align-items-center">
                                      <i className="isax isax-map text-success fs-14 me-2" /> <small className="text-muted d-block"> City</small>
                                    </div>
                                    <p className="fw-semibold text-black">{shop.shop_city || "Not provided"}</p>
                                  </div>
                                  <div className="col-md-3 mb-3">
                                    <div className="mb-1 fs-14 d-flex align-items-center">
                                      <i className="isax isax-map-1 text-warning fs-14 me-2" /> <small className="text-muted d-block"> State</small>
                                    </div>
                                    <p className="fw-semibold text-black">{shop.shop_state || "Not provided"}</p>
                                  </div>
                                  <div className="col-md-3 mb-3">
                                    <div className="mb-1 fs-14 d-flex align-items-center">
                                      <i className="isax isax-call text-info fs-14 me-2" /> <small className="text-muted d-block"> Phone</small>
                                    </div>
                                    <p className="fw-semibold text-black">{shop.phone || "Not provided"}</p>
                                  </div>
                                  <div className="col-md-3 mb-3">
                                  </div>
                                </div>
                              </div>
                            ))
                          ) : (
                            <p className="text-muted text-center py-3">No shops linked to this customer.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Start Tablelist */}
              <div className="card table-info">
                <div className="card-body">
                  <h6 className="pb-3 mb-3 border-1 border-bottom border-gray">
                    {" "}
                    Orders & Payments{" "}
                  </h6>
                  <DataTable
                    columns={columns}
                    data={orders}
                    pagination
                    highlightOnHover
                    responsive
                    striped
                    persistTableHead
                    customStyles={customStyles}
                    noDataComponent={
                      <div className="text-center py-4">
                        <p className="text-muted">No orders found</p>
                      </div>
                    }
                  />
                </div>
              </div>
              {/* End Tablelist */}
              {/* end row */}

            </div>
            {/* End Content */}
          </div>
          {/* ========================
			End Page Content
		========================= */}
          {/* Delete Modal Start */}
          <div className="modal fade" id="delete_modal">
            <div className="modal-dialog modal-dialog-centered modal-sm">
              <div className="modal-content">
                <div className="modal-body text-center">
                  <div className="mb-3">
                    <img src="assets/img/icons/delete.svg" alt="img" />
                  </div>
                  <h6 className="mb-1">Delete Customer</h6>
                  <p className="mb-3">Are you sure, you want to delete Customer?</p>
                  <div className="d-flex justify-content-center">
                    <a
                      href="javascript:void(0);"
                      className="btn btn-outline-white me-3"
                      data-bs-dismiss="modal"
                    >
                      Cancel
                    </a>
                    <a href="customer-details.html" className="btn btn-primary">
                      Yes, Delete
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* /Delete Modal  End */}

          {/* Order Details Modal */}
          <div className="modal fade" id="order_details_modal" tabIndex="-1" aria-hidden="true">
            <div className="modal-dialog modal-dialog-centered modal-lg">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Order Details</h5>
                  <button
                    type="button"
                    className="btn-close"
                    data-bs-dismiss="modal"
                    aria-label="Close"
                  ></button>
                </div>

                <div className="modal-body">
                  {selectedOrder && (
                    <>
                      {/* Order ID and Sub-header */}
                      <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                        <div>
                          <small className="text-muted d-block mb-1">Order ID</small>
                          <h4 className="mb-0 text-primary fw-bold">{selectedOrder.order_uid || selectedOrder.order_id}</h4>
                        </div>
                        <div>
                          <span className={`badge ${getOrderByBadgeClass(selectedOrder.employee_name)}`} style={{ padding: "10px 20px", fontSize: "15px" }}>
                            {selectedOrder.employee_name || 'Website'}
                          </span>
                        </div>
                      </div>

                      {/* Side by Side Tables */}
                      <div className="row">
                        {/* Order Information */}
                        <div className="col-md-6">
                          <h6 className="mb-3 fw-bold text-primary">Order Information</h6>
                          <div className="table-responsive">
                            <table className="table table-bordered table-sm">
                              <tbody>
                                <tr>
                                  <td className="bg-light fw-semibold" style={{ width: '45%' }}>Order Date</td>
                                  <td>{new Date(selectedOrder.created_at).toLocaleDateString()}</td>
                                </tr>
                                <tr>
                                  <td className="bg-light fw-semibold">Order By</td>
                                  <td>{selectedOrder.employee_name || 'Website'}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Payment Information */}
                        <div className="col-md-6">
                          <h6 className="mb-3 fw-bold text-info">Payment Information</h6>
                          <div className="table-responsive">
                            <table className="table table-bordered table-sm">
                              <tbody>
                                <tr>
                                  <td className="bg-light fw-semibold" style={{ width: '45%' }}>Amount</td>
                                  <td><strong className="text-dark">{formatCurrency(selectedOrder.total)}</strong></td>
                                </tr>
                                <tr>
                                  <td className="bg-light fw-semibold">Paid Amount</td>
                                  <td><span className="text-success fw-semibold">{selectedOrder.payment_status === 'PAID' ? formatCurrency(selectedOrder.total) : '-'}</span></td>
                                </tr>
                                <tr>
                                  <td className="bg-light fw-semibold">Payment Method</td>
                                  <td>{selectedOrder.payment_method || '-'}</td>
                                </tr>
                                <tr>
                                  <td className="bg-light fw-semibold">Status</td>
                                  <td>
                                    {(() => {
                                      const badge = getPaymentStatusBadge(selectedOrder.payment_status);
                                      return (
                                        <span className={`badge ${badge.class} d-inline-flex align-items-center`}>
                                          {selectedOrder.payment_status}
                                        </span>
                                      );
                                    })()}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* End Wrapper */}
        </div>
      </div>
    </>
  );
};

export default ManageCustomerView;
