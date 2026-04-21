import React, { useEffect, useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";

const EditviewCustomer = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = location.state || {};

  const [editForm, setEditForm] = useState({
    id: null,
    name: "",
    phone: "",
    email: "",
    dob: "",
    gender: "",
    profile_pic: null,
    kyc_status: "pending",
    aadhaar_no: "",
    pan_card_no: "",
    gstin: "",
    account_no: "",
    ifsc_code: "",
    account_holder_name: "",
    membership_level: "normal",
    alternate_phone: "",
  });

  const [originalForm, setOriginalForm] = useState({});
  const [customerCode, setCustomerCode] = useState("");
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [shopErrors, setShopErrors] = useState({});
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {

    if (id) {
      fetchCustomerData(id);
    } else {
      setError("No customer ID provided");
      setLoading(false);
    }
  }, [id]);

  const fetchCustomerData = async (customerId) => {
    try {
      setLoading(true);
      // Fetch basic customer info
      const basicRes = await axios.get(`http://localhost:7000/api/customers/get/${customerId}`, { withCredentials: true });
      const basicCustomer = basicRes.data;

      // Fetch customer details (KYC, bank info, etc.)
      let detailsCustomer = {};
      try {
        const detailsRes = await axios.get(`http://localhost:7000/api/customers/details/get/${customerId}`, { withCredentials: true });
        const detailsData = detailsRes.data || {};
        // Check if details are not filed
        if (detailsData.detailsNotFiled) {
          detailsCustomer = detailsData.details || {};
        } else {
          detailsCustomer = detailsData;
        }
      } catch (detailsErr) {
        console.warn("Could not fetch customer details:", detailsErr.message);
        // If 404, it's okay - details just don't exist yet
        if (detailsErr.response && detailsErr.response.status !== 404) {
          throw detailsErr;
        }
      }

      const formValues = {
        id: basicCustomer.id,
        name: basicCustomer.name || "",
        phone: basicCustomer.phone || "",
        email: basicCustomer.email || "",
        dob: detailsCustomer.dob || basicCustomer.dob || "",
        gender: detailsCustomer.gender || basicCustomer.gender || "",
        profile_pic: detailsCustomer.profile_pic || basicCustomer.profile_pic || "",
        kyc_status: detailsCustomer.kyc_status || "pending",
        aadhaar_no: detailsCustomer.aadhaar_no || "",
        pan_card_no: detailsCustomer.pan_card_no || "",
        gstin: detailsCustomer.gstin || "",
        account_no: detailsCustomer.account_no || "",
        ifsc_code: detailsCustomer.ifsc_code || "",
        account_holder_name: detailsCustomer.account_holder_name || "",
        membership_level: detailsCustomer.membership_level || "normal",
        alternate_phone: detailsCustomer.alternate_phone || "",
      };

      setEditForm(formValues);
      setOriginalForm(formValues);
      // Store customer_code for later use
      setCustomerCode(basicCustomer.customer_code || "");

      // Fetch shops for this customer
      axios
        .get(`http://localhost:7000/api/shops/get/customer/id/${customerId}`, { withCredentials: true })
        .then((res) => {
          setShops(res.data || []);
        })
        .catch((err) => {
          console.error("Error fetching shops for customer:", err);
          setShops([]);
        });

      setError(null);
    } catch (err) {
      console.error("Error fetching customer data:", err);
      setError("Failed to load customer details: " + err.message);
      showErrorToast("Failed to load customer details");
    } finally {
      setLoading(false);
    }
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));

    // Clear the error for this field when user starts typing
    if (formErrors[name]) {
      setFormErrors((prev) => {
        const { [name]: removed, ...rest } = prev;
        return rest;
      });
    }
  };

  const handleShopChange = (shopId, field, value) => {
    setShops((prev) =>
      prev.map((shop) =>
        shop.id === shopId ? { ...shop, [field]: value } : shop
      )
    );

    // Clear the error for this field when user starts typing
    if (shopErrors[shopId]?.[field]) {
      setShopErrors((prev) => {
        const updatedErrors = { ...prev };
        if (updatedErrors[shopId]) {
          const { [field]: removed, ...rest } = updatedErrors[shopId];
          if (Object.keys(rest).length === 0) {
            delete updatedErrors[shopId];
          } else {
            updatedErrors[shopId] = rest;
          }
        }
        return updatedErrors;
      });
    }
  };

  const saveShopChanges = async () => {
    try {
      const updatedShops = [...shops];

      for (let i = 0; i < updatedShops.length; i++) {
        const shop = updatedShops[i];

        if (shop.isNew) {
          // Only check for required fields that are validated (shop_name is the minimum required)
          if (!shop.shop_name) {
            console.warn("Skipping shop save, shop_name is missing", shop);
            continue;
          }

          const formData = new FormData();
          Object.keys(shop).forEach((key) => {
            if (key !== "id" && key !== "isNew") {
              const value = shop[key];
              // Only append non-null, non-undefined, and non-empty string values
              // This prevents backend validation errors (e.g., email format validation)
              if (value !== null && value !== undefined && value !== "") {
                formData.append(key, value);
              }
            }
          });

          // Create new shop and get the response with the real ID
          const response = await axios.post(`http://localhost:7000/api/shops/create/${shop.customer_id}`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
            withCredentials: true,
          });

          // Update the shop in our array with the real ID from the server
          // API returns { message: "Shop created", shopId: result }
          if (response.data && response.data.shopId) {
            updatedShops[i] = {
              ...shop,
              id: response.data.shopId,
              isNew: false, // Remove the isNew flag
            };
          } else {
            // If response structure is different, just remove isNew flag
            updatedShops[i] = {
              ...shop,
              isNew: false,
            };
          }
        } else {
          // For existing shops, filter out fields that shouldn't be sent
          const fieldsToExclude = [
            'id', 'isNew', 'created_at', 'updated_at', 'is_deleted',
            'customer_name', 'customer_email', 'deleted_at'
          ];

          const updatePayload = {};
          Object.keys(shop).forEach((key) => {
            // Skip excluded fields
            if (fieldsToExclude.includes(key)) return;

            const value = shop[key];
            // Only include non-null, non-undefined, and non-empty string values
            // This prevents backend validation errors (e.g., email format validation)
            if (value !== null && value !== undefined && value !== "") {
              updatePayload[key] = value;
            }
          });

          await axios.put(`http://localhost:7000/api/shops/update/${shop.id}`, updatePayload, { withCredentials: true });
        }
      }

      // Update the local shops state with the new IDs
      setShops(updatedShops);
      showSuccessToast("All shop details saved successfully");
    } catch (err) {
      console.error("Error saving shops:", err);
      showErrorToast("Failed to save shop details");
    }
  };

  const handleDeleteShop = async (shopId) => {
    const shop = shops.find((s) => s.id === shopId);
    if (!shop) return;

    if (shop.isNew) {
      setShops((prev) => prev.filter((s) => s.id !== shopId));
      showSuccessToast("Shop removed locally");
      return;
    }

    try {
      await axios.delete(`http://localhost:7000/api/shops/delete/${shopId}`, { withCredentials: true });
      setShops((prev) => prev.filter((s) => s.id !== shopId));
      showSuccessToast("Shop deleted successfully");
    } catch (err) {
      console.error("Error deleting shop:", err);
      showErrorToast("Failed to delete shop");
    }
  };

  const handleAddShop = () => {
    setShops((prev) => [
      ...prev,
      {
        id: Date.now(),
        customer_id: customerCode || editForm.id, // Use customer_code as API expects it
        shop_name: "",
        shop_photo: null,
        shop_address: "",
        shop_city: "",
        shop_state: "",
        shop_postal_code: "",
        latitude: "",
        longitude: "",
        owner_name: "",
        phone: "",
        alternate_phone: "",
        gstin: "",
        country: "",
        industry_type: "",
        notes: "",
        status: "active",
        isNew: true,
      },
    ]);
  };

  // Validate shop mandatory fields
  const validateShops = () => {
    const errors = {};
    let isValid = true;

    shops.forEach((shop) => {
      const shopErrors = {};

      if (!shop.shop_name || shop.shop_name.trim() === "") {
        shopErrors.shop_name = "Shop Name is required";
        isValid = false;
      }
      if (!shop.shop_address || shop.shop_address.trim() === "") {
        shopErrors.shop_address = "Shop Address is required";
        isValid = false;
      }
      if (!shop.shop_city || shop.shop_city.trim() === "") {
        shopErrors.shop_city = "City is required";
        isValid = false;
      }
      if (!shop.shop_state || shop.shop_state.trim() === "") {
        shopErrors.shop_state = "State is required";
        isValid = false;
      }
      if (!shop.shop_postal_code || shop.shop_postal_code.trim() === "") {
        shopErrors.shop_postal_code = "Postal Code is required";
        isValid = false;
      }
      if (!shop.phone || shop.phone.trim() === "") {
        shopErrors.phone = "Phone Number is required";
        isValid = false;
      }
      if (!shop.status || shop.status.trim() === "") {
        shopErrors.status = "Status is required";
        isValid = false;
      }

      if (Object.keys(shopErrors).length > 0) {
        errors[shop.id] = shopErrors;
      }
    });

    setShopErrors(errors);
    return isValid;
  };

  // Validate customer basic fields
  const validateCustomerForm = () => {
    const errors = {};
    let isValid = true;

    if (!editForm.name || editForm.name.trim() === "") {
      errors.name = "Customer Name is required";
      isValid = false;
    }
    if (!editForm.phone || editForm.phone.trim() === "") {
      errors.phone = "Mobile Number is required";
      isValid = false;
    }
    if (!editForm.email || editForm.email.trim() === "") {
      errors.email = "Email is required";
      isValid = false;
    }
    if (!editForm.gender || editForm.gender.trim() === "") {
      errors.gender = "Gender is required";
      isValid = false;
    }

    setFormErrors(errors);
    return isValid;
  };

  const handleEditCustomer = async (e) => {
    e.preventDefault();

    // Validate customer form fields
    const isCustomerValid = validateCustomerForm();
    // Validate shops
    const isShopsValid = validateShops();

    if (!isCustomerValid || !isShopsValid) {
      showErrorToast("Please fill all mandatory fields");
      return;
    }

    try {
      // Update basic customer info
      const basicPayload = {};
      if (editForm.name !== originalForm.name) {
        basicPayload.name = editForm.name;
      }
      if (editForm.email !== originalForm.email) {
        basicPayload.email = editForm.email;
      }
      if (editForm.phone !== originalForm.phone) {
        basicPayload.phone = editForm.phone;
      }

      if (Object.keys(basicPayload).length > 0) {
        await axios.put(`http://localhost:7000/api/customers/update/${editForm.id}`, basicPayload, {
          withCredentials: true,
        });
      }

      // Update customer details
      const formData = new FormData();
      const detailFields = [
        "dob",
        "gender",
        "profile_pic",
        "kyc_status",
        "aadhaar_no",
        "pan_card_no",
        "gstin",
        "account_no",
        "ifsc_code",
        "account_holder_name",
        "membership_level",
        "alternate_phone",
      ];

      // Append all detail fields
      detailFields.forEach((key) => {
        const value = editForm[key];

        // Fix: Only send account_no if it has changed to avoid false duplicate check against self
        if (key === "account_no" && value === originalForm.account_no) {
          return;
        }

        // Include all values, even empty strings (to clear fields)
        if (value !== undefined && value !== null) {
          if (value instanceof File) {
            formData.append(key, value);
          } else {
            formData.append(key, value);
          }
        }
      });

      // Use customer_code if available, otherwise use id
      const updateId = customerCode || editForm.id;
      const response = await axios.put(
        `http://localhost:7000/api/customers/details/update/${updateId}`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
          withCredentials: true,
        }
      );

      // Update shops
      await saveShopChanges();

      showSuccessToast("Customer updated successfully");
      navigate("/viewCustomer", { state: { customerId: editForm.id } });
    } catch (err) {
      console.error("Error updating customer:", err);
      console.error("Error response:", err.response?.data);
      const errorMessage =
        err.response?.data?.message || err.message || "Failed to update customer";

      if (
        errorMessage.toLowerCase().includes("duplicate entry") &&
        errorMessage.toLowerCase().includes("account_no")
      ) {
        showErrorToast("Account number already exists for another customer.");
      } else {
        showErrorToast(`Update failed: ${errorMessage}`);
      }
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content content-two">

        <div className="card">
          <div className="card-body">
            <h5 className="mb-4">Edit Customer</h5>

            {loading && <div className="alert alert-info">Loading customer details...</div>}
            {error && <div className="alert alert-danger">{error}</div>}
            {!id && <div className="alert alert-warning">No customer ID found. Please go back and select a customer.</div>}

            {!loading && !error && id && (
              <form onSubmit={handleEditCustomer}>
                <div className="row">
                  {/* ==== Basic Info ==== */}
                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">Customer Name <span style={{ color: '#ff0000' }}>*</span></label>
                      <input
                        type="text"
                        className="form-control"
                        name="name"
                        value={editForm.name}
                        onChange={handleEditChange}
                      />
                      {formErrors.name && (
                        <small style={{ color: '#ff0000', fontSize: '12px' }}>{formErrors.name}</small>
                      )}
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">Mobile Number <span style={{ color: '#ff0000' }}>*</span></label>
                      <input
                        type="text"
                        className="form-control"
                        name="phone"
                        value={editForm.phone}
                        onChange={handleEditChange}
                      />
                      {formErrors.phone && (
                        <small style={{ color: '#ff0000', fontSize: '12px' }}>{formErrors.phone}</small>
                      )}
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">Email <span style={{ color: '#ff0000' }}>*</span></label>
                      <input
                        type="email"
                        className="form-control"
                        name="email"
                        value={editForm.email}
                        onChange={handleEditChange}
                      />
                      {formErrors.email && (
                        <small style={{ color: '#ff0000', fontSize: '12px' }}>{formErrors.email}</small>
                      )}
                    </div>
                  </div>

                  {/* ==== Personal Info ==== */}
                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">Date of Birth</label>
                      <input
                        type="date"
                        className="form-control"
                        name="dob"
                        value={editForm.dob}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">Gender <span style={{ color: '#ff0000' }}>*</span></label>
                      <select
                        className="form-select"
                        name="gender"
                        value={editForm.gender}
                        onChange={handleEditChange}
                      >
                        <option value="">Select Gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                      {formErrors.gender && (
                        <small style={{ color: '#ff0000', fontSize: '12px' }}>{formErrors.gender}</small>
                      )}
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">Alternate Phone</label>
                      <input
                        type="text"
                        className="form-control"
                        name="alternate_phone"
                        value={editForm.alternate_phone}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">Profile Picture</label>
                      <input
                        type="file"
                        className="form-control"
                        name="profile_pic"
                        onChange={(e) =>
                          setEditForm((prev) => ({
                            ...prev,
                            profile_pic: e.target.files[0],
                          }))
                        }
                      />
                    </div>
                  </div>

                  {/* ==== KYC Details ==== */}


                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">Aadhaar Number</label>
                      <input
                        type="text"
                        className="form-control"
                        name="aadhaar_no"
                        value={editForm.aadhaar_no}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">PAN Card Number</label>
                      <input
                        type="text"
                        className="form-control"
                        name="pan_card_no"
                        value={editForm.pan_card_no}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">GSTIN</label>
                      <input
                        type="text"
                        className="form-control"
                        name="gstin"
                        value={editForm.gstin}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>

                  {/* ==== Bank Details ==== */}
                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">Account Number</label>
                      <input
                        type="text"
                        className="form-control"
                        name="account_no"
                        value={editForm.account_no}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">IFSC Code</label>
                      <input
                        type="text"
                        className="form-control"
                        name="ifsc_code"
                        value={editForm.ifsc_code}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">Account Holder Name</label>
                      <input
                        type="text"
                        className="form-control"
                        name="account_holder_name"
                        value={editForm.account_holder_name}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>

                  {/* ==== Membership & Stats ==== */}
                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">Membership Level</label>
                      <select
                        className="form-select"
                        name="membership_level"
                        value={editForm.membership_level}
                        onChange={handleEditChange}
                      >
                        <option value="normal">Normal</option>
                        <option value="prime">Prime</option>
                        <option value="gold">Gold</option>
                        <option value="platinum">Platinum</option>
                      </select>
                    </div>
                  </div>

                  {/* ==== Customer Shops Section ==== */}
                  <div className="col-12 mt-4">
                    <h5 className="mb-3">Shops Linked to Customer</h5>

                    {shops.length > 0 ? (
                      shops.map((shop, index) => (
                        <div key={shop.id} className="border rounded p-3 mb-3 bg-light">
                          <h6>Shop {index + 1}</h6>
                          <div className="row">
                            {/* Shop Name - Required */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">Shop Name <span style={{ color: '#ff0000' }}>*</span></label>
                              <input
                                type="text"
                                className="form-control"
                                value={shop.shop_name || ""}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "shop_name", e.target.value)
                                }
                              />
                              {shopErrors[shop.id]?.shop_name && (
                                <small style={{ color: '#ff0000', fontSize: '12px' }}>{shopErrors[shop.id].shop_name}</small>
                              )}
                            </div>

                            {/* Shop Photo - Optional */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">Shop Photo</label>
                              <input
                                type="file"
                                className="form-control"
                                onChange={(e) =>
                                  handleShopChange(shop.id, "shop_photo", e.target.files[0])
                                }
                              />
                            </div>

                            {/* Shop Address - Required */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">Shop Address <span style={{ color: '#ff0000' }}>*</span></label>
                              <input
                                type="text"
                                className="form-control"
                                value={shop.shop_address || ""}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "shop_address", e.target.value)
                                }
                              />
                              {shopErrors[shop.id]?.shop_address && (
                                <small style={{ color: '#ff0000', fontSize: '12px' }}>{shopErrors[shop.id].shop_address}</small>
                              )}
                            </div>

                            {/* City - Required */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">City <span style={{ color: '#ff0000' }}>*</span></label>
                              <input
                                type="text"
                                className="form-control"
                                value={shop.shop_city || ""}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "shop_city", e.target.value)
                                }
                              />
                              {shopErrors[shop.id]?.shop_city && (
                                <small style={{ color: '#ff0000', fontSize: '12px' }}>{shopErrors[shop.id].shop_city}</small>
                              )}
                            </div>

                            {/* State - Required */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">State <span style={{ color: '#ff0000' }}>*</span></label>
                              <input
                                type="text"
                                className="form-control"
                                value={shop.shop_state || ""}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "shop_state", e.target.value)
                                }
                              />
                              {shopErrors[shop.id]?.shop_state && (
                                <small style={{ color: '#ff0000', fontSize: '12px' }}>{shopErrors[shop.id].shop_state}</small>
                              )}
                            </div>

                            {/* Postal Code - Required */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">Postal Code <span style={{ color: '#ff0000' }}>*</span></label>
                              <input
                                type="text"
                                className="form-control"
                                value={shop.shop_postal_code || ""}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "shop_postal_code", e.target.value)
                                }
                              />
                              {shopErrors[shop.id]?.shop_postal_code && (
                                <small style={{ color: '#ff0000', fontSize: '12px' }}>{shopErrors[shop.id].shop_postal_code}</small>
                              )}
                            </div>

                            {/* Latitude - Optional */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">Latitude</label>
                              <input
                                type="number"
                                step="0.000001"
                                className="form-control"
                                value={shop.latitude || ""}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "latitude", e.target.value)
                                }
                                readOnly
                              />
                            </div>

                            {/* Longitude - Optional */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">Longitude</label>
                              <input
                                type="number"
                                step="0.000001"
                                className="form-control"
                                value={shop.longitude || ""}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "longitude", e.target.value)
                                }
                                readOnly
                              />
                            </div>

                            {/* Owner Name - Optional */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">Owner Name</label>
                              <input
                                type="text"
                                className="form-control"
                                value={shop.owner_name || ""}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "owner_name", e.target.value)
                                }
                              />
                            </div>

                            {/* Phone - Required */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">Phone <span style={{ color: '#ff0000' }}>*</span></label>
                              <input
                                type="text"
                                className="form-control"
                                value={shop.phone || ""}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "phone", e.target.value)
                                }
                              />
                              {shopErrors[shop.id]?.phone && (
                                <small style={{ color: '#ff0000', fontSize: '12px' }}>{shopErrors[shop.id].phone}</small>
                              )}
                            </div>

                            {/* Alternate Phone - Optional */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">Alternate Phone</label>
                              <input
                                type="text"
                                className="form-control"
                                value={shop.alternate_phone || ""}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "alternate_phone", e.target.value)
                                }
                              />
                            </div>

                            {/* Email - Optional */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">Email</label>
                              <input
                                type="email"
                                className="form-control"
                                value={shop.email || ""}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "email", e.target.value)
                                }
                              />
                            </div>

                            {/* GSTIN - Optional */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">GSTIN</label>
                              <input
                                type="text"
                                className="form-control"
                                value={shop.gstin || ""}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "gstin", e.target.value)
                                }
                              />
                            </div>

                            {/* Industry Type - Optional */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">Industry Type</label>
                              <input
                                type="text"
                                className="form-control"
                                value={shop.industry_type || ""}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "industry_type", e.target.value)
                                }
                              />
                            </div>

                            {/* Notes - Optional */}
                            <div className="col-md-12 mb-2">
                              <label className="form-label">Notes</label>
                              <textarea
                                className="form-control"
                                value={shop.notes || ""}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "notes", e.target.value)
                                }
                              />
                            </div>

                            {/* Status - Required (Default: active) */}
                            <div className="col-md-4 mb-2">
                              <label className="form-label">Status <span style={{ color: '#ff0000' }}>*</span></label>
                              <select
                                className="form-select"
                                value={shop.status || "active"}
                                onChange={(e) =>
                                  handleShopChange(shop.id, "status", e.target.value)
                                }
                              >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                              </select>
                              {shopErrors[shop.id]?.status && (
                                <small style={{ color: '#ff0000', fontSize: '12px' }}>{shopErrors[shop.id].status}</small>
                              )}
                            </div>

                            <div className="col-md-12 d-flex justify-content-end mt-2">
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm"
                                onClick={() => handleDeleteShop(shop.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p>No shops added yet.</p>
                    )}

                    <div className="text-end">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={handleAddShop}
                      >
                        <i className="isax isax-add-circle5 me-1" />Add More Shop
                      </button>
                      <br />
                    </div>
                  </div>

                  {/* ==== Form Actions ==== */}
                  <div className="col-12 d-flex justify-content-end gap-2 mt-4">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => navigate("/viewCustomer", { state: { customerId: editForm.id } })}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary">
                      Save Changes
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditviewCustomer;
