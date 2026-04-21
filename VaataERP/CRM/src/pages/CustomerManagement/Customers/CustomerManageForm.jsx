import { useState, useEffect } from "react";
import axios from "axios";
import Cookies from "js-cookie";
import { Link } from "react-router-dom";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";
import { useNavigate } from "react-router-dom";
import Select from "react-select";



const CustomerCreatedCard = ({ customerData, customerId, onCreateAnother, onToggleDetailsForm }) => {
  const { name, email, phone } = customerData;
  const [copied, setCopied] = useState(false);

  const credentialText = `Customer Created Successfully 

Customer ID: ${customerId}
Name: ${name}
Email: ${email}
Phone: ${phone}
`;

  const copyCustomerDetails = async () => {
    try {
      await navigator.clipboard.writeText(credentialText);
      setCopied(true);
      showSuccessToast("Customer details copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      showErrorToast("Failed to copy details!");
    }
  };

  return (
    <div className="col-12">
      <div className=" shadow-lg">
        <div className="">
          <div className="row">
            <div className="col-md-12">
              <div className="card shadow-sm mb-3">
                <div className="card-header bg-cust-vaata text-white fw-semibold">
                  Customer Created Successfully
                </div>
                <div className="card-body">
                  <div className="row gy-3">
                    <div className="col-md-6 d-flex align-items-center">
                      <i className="isax isax-user-tag fs-cust-icon text-danger me-2"></i>
                      <div>
                        <small className="text-muted d-block">Customer ID</small>
                        <span className="fw-semibold text-black">{customerId}</span>
                      </div>
                    </div>
                    <div className="col-md-6 d-flex align-items-center">
                      <i className="isax isax-user fs-cust-icon text-primary me-2"></i>
                      <div>
                        <small className="text-black d-block">Name</small>
                        <span className="fw-semibold text-black">{name}</span>
                      </div>
                    </div>
                    <div className="col-md-6 d-flex align-items-center">
                      <i className="isax isax-sms fs-cust-icon text-danger me-2"></i>
                      <div>
                        <small className="text-black d-block">Email</small>
                        <span className="fw-semibold text-black text-break">{email}</span>
                      </div>
                    </div>
                    <div className="col-md-6 d-flex align-items-center">
                      <i className="isax isax-call fs-cust-icon text-success me-2"></i>
                      <div>
                        <small className="text-black d-block">Phone</small>
                        <span className="fw-semibold text-black">{phone}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="d-flex gap-2">
                <button
                  className={`btn btn-outline-secondary btn-hover-orange ${copied ? "btn-success" : ""}`}
                  onClick={copyCustomerDetails}
                >
                  <i className="isax isax-copy me-1"></i>
                  {copied ? "Copied ✓" : "Copy Details"}
                </button>
                <button
                  className="btn btn-outline-primary btn-hover-orange"
                  onClick={onToggleDetailsForm}
                >
                  <i className="isax isax-document-text me-1"></i>
                  Add Customer Details
                </button>
                <button
                  className="btn btn-outline-primary btn-hover-orange"
                  onClick={onCreateAnother}
                >
                  <i className="isax isax-add-circle me-1"></i>
                  Create Another Customer
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


const CustomerManageForm = () => {
  const navigate = useNavigate();

  const [customerCreated, setcustomerCreated] = useState(false);
  const [createdCustomerId, setCreatedCustomerId] = useState(""); // This will now hold the code e.g. "CUS001"

  const [errors, setErrors] = useState({});
  const [extraErrors, setExtraErrors] = useState({});
  const [showCustomerDetailsForm, setShowCustomerDetailsForm] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    state: "",
    city: "",
    address: "",
  });

  // Extra customer details
  const [customerExtraDetails, setCustomerExtraDetails] = useState({
    customer_id: "",
    dob: "",
    gender: "",
    profile_pic: "",
    kyc_status: "pending",
    aadhaar_no: "",
    pan_card_no: "",
    gstin: "",
    account_no: "",
    ifsc_code: "",
    account_holder_name: "",
    saved_addresses_count: 0,
    membership_level: "normal",
    order_count: 0,
    alternate_phone: "",
  });

  // ------ SHOP FORM STATES ------
  const [shopsForm, setShopForms] = useState([
    {
      shop_name: "",
      shop_photo: "",
      shop_address: "",
      shop_city: "",
      shop_state: "",
      shop_postal_code: "",
      latitude: "",
      longitude: "",
      alternate_phone: "",
      gstin: "",
      owner_name: "",
      phone: "",
      email: "",
      country: "",
      industry_type: "",
      notes: "",
      status: "active",
    },
  ]);
  const [shopErrors, setShopErrors] = useState([]);


  const [shopCreateLoading, setShopCreateLoading] = useState(false);
  const [shopCreateSuccess, setShopCreateSuccess] = useState(false);

  // const handleShopFormChange = (e) => {
  //   const { name, value, files } = e.target;
  //   if (files) setShopPhoto(files[0]);
  //   else setShopForm((prev) => ({ ...prev, [name]: value }));
  // };


  const validateShopForms = () => {
    const errors = shopsForm.map((shop) => {
      const err = {};

      if (!shop.shop_name?.trim())
        err.shop_name = "Shop name is required";

      if (!shop.shop_address?.trim())
        err.shop_address = "Address is required";

      if (!shop.shop_city?.trim())
        err.shop_city = "City is required";

      if (!shop.shop_state?.trim())
        err.shop_state = "State is required";

      if (!shop.shop_postal_code?.trim())
        err.shop_postal_code = "Postal code is required";

      if (!shop.phone?.trim())
        err.phone = "Phone number is required";

      return err;
    });

    setShopErrors(errors);
    return errors.every((e) => Object.keys(e).length === 0);
  };



  const handleShopFormChange = (index, e) => {
    const { name, value, files } = e.target;
    setShopForms((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [name]: files ? files[0] : value,
      };
      return updated;
    });
  };


  const handleShopCreate = async (e) => {
    e.preventDefault();
    if (!validateShopForms()) return; // ✅ ADD THIS LINE

    if (!createdCustomerId) return;
    setShopCreateLoading(true);

    try {
      await Promise.all(
        shopsForm.map((shopForm) => {
          const form = new FormData();
          form.append("customer_id", createdCustomerId);
          Object.keys(shopForm).forEach((key) =>
            form.append(key, shopForm[key] || "")
          );
          return axios.post(`http://localhost:7000/api/shops/create/${createdCustomerId}`, form, {
            withCredentials: true,
          });
        })
      );

      showSuccessToast("All shops created successfully!");
      setShopCreateSuccess(true);

      // Reset all forms
      setShopForms([
        {
          shop_name: "",
          shop_photo: "",
          shop_address: "",
          shop_city: "",
          shop_state: "",
          shop_postal_code: "",
          latitude: "",
          longitude: "",
          alternate_phone: "",
          gstin: "",
          owner_name: "",
          phone: "",
          email: "",
          country: "",
          industry_type: "",
          notes: "",
          status: "active",
        },
      ]);
    } catch (err) {
      console.error(err.response || err);
      showErrorToast("Shop creation failed!");
    }

    setShopCreateLoading(false);
  };

  const handleAddMoreShop = () => {
    setShopForms((prev) => [
      ...prev,
      {
        shop_name: "",
        shop_photo: "",
        shop_address: "",
        shop_city: "",
        shop_state: "",
        shop_postal_code: "",
        latitude: "",
        longitude: "",
        alternate_phone: "",
        gstin: "",
        owner_name: formData.name || "",
        phone: formData.phone || "",
        email: formData.email || "",
        country: "",
        industry_type: "",
        notes: "",
        status: "active",
      },
    ]);
  };
  useEffect(() => {
    if (!customerCreated) return;

    setShopForms((prev) =>
      prev.map((shop) => ({
        ...shop,
        owner_name: formData.name || "",
        phone: formData.phone || "",
        email: formData.email || "",
      }))
    );
  }, [formData.name, formData.phone, formData.email, customerCreated]);

  const handleRemoveShop = (index) => {
    setShopForms((prev) => prev.filter((_, i) => i !== index));
  };

  useEffect(() => { }, []);

  // Generic field change handler with error clearing
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" })); // clear error
    }
  };

  const validateFields = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    if (!formData.state.trim()) newErrors.state = "State is required";
    if (!formData.city.trim()) newErrors.city = "City is required";
    if (!formData.address.trim()) newErrors.address = "Address is required";
    else if (!/\S+@\S+\.\S+/.test(formData.email))
      newErrors.email = "Enter a valid email";
    if (!formData.phone.trim()) newErrors.phone = "Mobile number is required";
    else if (!/^\d{10}$/.test(formData.phone))
      newErrors.phone = "Enter a valid 10-digit number";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateCustomerExtraForm = () => {
    const newErrors = {};
    if (!customerExtraDetails.dob) newErrors.dob = "Date of birth is required";
    if (!customerExtraDetails.gender) newErrors.gender = "Gender is required";
    if (!customerExtraDetails.profile_pic)
      newErrors.profile_pic = "Profile picture is required";
    if (!customerExtraDetails.aadhaar_no)
      newErrors.aadhaar_no = "Aadhaar number is required";
    if (!customerExtraDetails.pan_card_no)
      newErrors.pan_card_no = "PAN card number is required";
    if (!customerExtraDetails.account_no)
      newErrors.account_no = "Account number is required";
    if (!customerExtraDetails.ifsc_code)
      newErrors.ifsc_code = "IFSC code is required";
    if (!customerExtraDetails.account_holder_name)
      newErrors.account_holder_name = "Account holder name is required";
    if (!customerExtraDetails.gstin) {
      newErrors.gstin = "GSTIN is required";
    }
    if (!customerExtraDetails.kyc_status)
      newErrors.kyc_status = "KYC status is required";

    if (
      customerExtraDetails.saved_addresses_count === "" ||
      isNaN(customerExtraDetails.saved_addresses_count)
    ) {
      newErrors.saved_addresses_count = "Saved addresses count is required";
    }

    if (!customerExtraDetails.membership_level)
      newErrors.membership_level = "Membership level is required";

    if (
      customerExtraDetails.order_count === "" ||
      isNaN(customerExtraDetails.order_count)
    ) {
      newErrors.order_count = "Order count is required";
    }

    setExtraErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateEmployee = async () => {
    try {
      if (!validateFields()) return;

      const token = Cookies.get("token");
      if (!token) {
        showErrorToast("Authentication failed! Please log in again.");
        return;
      }

      const payload = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        state: formData.state,
        city: formData.city,
        address: formData.address,
      };

      const res = await axios.post("http://localhost:7000/api/customers/create", payload, {
        // headers: { Authorization: `Bearer ${token}` },
        withCredentials: true,
      });

      showSuccessToast("Customer created successfully!");
      setcustomerCreated(true);
      setCreatedCustomerId(res.data.customerCode || "");
      // COMMENT: Only these core customer fields go to shop auto-fill
      // setShopForm((old) => ({
      //   ...old,
      //   shop_address: formData.address || "",
      //   shop_city: formData.city || "",
      //   shop_state: formData.state || "",
      //   owner_name: formData.name || "",
      //   phone: formData.phone || "",
      //   email: formData.email || "",
      // }));
      // setShopForms((old) => {
      //   const updated = [...old];
      //   if (updated[0]) {
      //     updated[0] = {
      //       ...updated[0],
      //       shop_address: formData.address || "",
      //       shop_city: formData.city || "",
      //       shop_state: formData.state || "",
      //       owner_name: formData.name || "",
      //       phone: formData.phone || "",
      //       email: formData.email || "",
      //     };
      //   }
      //   return updated;
      // });

      // pre-fill employee_id in extra details
      setCustomerExtraDetails({
        ...customerExtraDetails,
        customer_id: res.data.customerCode,
      });
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        (err?.request ? "No response received from backend" : err?.message) ||
        "Unknown error";

      showErrorToast(` ${message}`);
    }
  };

  const handleCustomerExtraChange = (e) => {
    const { name, value, files } = e.target;
    if (files) {
      setCustomerExtraDetails({ ...customerExtraDetails, [name]: files[0] });
    } else {
      setCustomerExtraDetails({ ...customerExtraDetails, [name]: value });
    }
    if (extraErrors[name]) setExtraErrors({ ...extraErrors, [name]: "" });
  };

  const handleCustomerExtraSubmit = async (e) => {
    e.preventDefault();
    if (!validateCustomerExtraForm()) return;

    const formData = new FormData();

    // Ensure customer_id is set (use createdCustomerId as fallback)
    const finalCustomerId = customerExtraDetails.customer_id || createdCustomerId;
    if (!finalCustomerId) {
      showErrorToast("Customer ID is missing. Please create customer first.");
      return;
    }

    // Append customer_id first (required)
    formData.append("customer_id", finalCustomerId);

    // Append all other fields, handling empty strings and null values
    Object.keys(customerExtraDetails).forEach((key) => {
      // Skip customer_id as we already added it
      if (key === "customer_id") return;

      const value = customerExtraDetails[key];

      // Handle file uploads
      if (value instanceof File) {
        formData.append(key, value);
        return;
      }

      // Skip empty strings for optional fields
      if (value === null || value === undefined || value === "") {
        // For numeric fields, send 0
        if (key === "saved_addresses_count" || key === "order_count") {
          formData.append(key, "0");
        }
        return;
      }

      // Append non-empty values
      formData.append(key, value);
    });


    try {
      const response = await axios.post("http://localhost:7000/api/customers/details/create", formData, {
        withCredentials: true,
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      showSuccessToast("Customer extra details saved!");
      // navigate("/viewCustomer");
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        (err?.request ? "No response from backend" : err?.message) ||
        "Unknown error";
      showErrorToast(`Failed to save: ${message}`);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="row">
          <div className="col-12">
            <div>
              <div className="card">
                <div className="card-body">
                  {!customerCreated ? (
                    <>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleCreateEmployee();
                        }}
                      >
                        <div className="row gx-3">
                          <div className="col-lg-4 col-md-6">
                            <div className="mb-3">
                              <label className="form-label">
                                Name <span className="text-danger ms-1">*</span>
                              </label>
                              <input
                                type="text"
                                name="name"
                                className="form-control"
                                value={formData.name}
                                onChange={handleChange}
                              />
                              {errors.name && (
                                <small className="text-danger">
                                  {errors.name}
                                </small>
                              )}
                            </div>
                          </div>

                          <div className="col-lg-4 col-md-6">
                            <div className="mb-3">
                              <label className="form-label">
                                Email{" "}
                                <span className="text-danger ms-1">*</span>
                              </label>
                              <input
                                type="email"
                                name="email"
                                className="form-control"
                                value={formData.email}
                                onChange={handleChange}
                              />
                              {errors.email && (
                                <small className="text-danger">
                                  {errors.email}
                                </small>
                              )}
                            </div>
                          </div>

                          <div className="col-lg-4 col-md-6">
                            <div className="mb-3">
                              <label className="form-label">
                                Phone Number{" "}
                                <span className="text-danger ms-1">*</span>
                              </label>
                              <input
                                type="number"
                                name="phone"
                                className="form-control"
                                value={formData.phone}
                                onChange={handleChange}
                              />
                              {errors.phone && (
                                <small className="text-danger">
                                  {errors.phone}
                                </small>
                              )}
                            </div>
                          </div>

                          <div className="col-lg-4 col-md-6">
                            <div className="mb-3">
                              <label className="form-label">
                                Address{" "}
                                <span className="text-danger ms-1">*</span>
                              </label>
                              <input
                                type="text"
                                name="address"
                                className="form-control"
                                value={formData.address}
                                onChange={handleChange}
                              />
                              {errors.address && (
                                <small className="text-danger">
                                  {errors.address}
                                </small>
                              )}
                            </div>
                          </div>

                          <div className="col-lg-4 col-md-6">
                            <div className="mb-3">
                              <label className="form-label">
                                State{" "}
                                <span className="text-danger ms-1">*</span>
                              </label>
                              <Select
                                name="state"
                                options={[
                                  {
                                    value: "Andhra Pradesh",
                                    label: "Andhra Pradesh",
                                  },
                                  {
                                    value: "Arunachal Pradesh",
                                    label: "Arunachal Pradesh",
                                  },
                                  { value: "Assam", label: "Assam" },
                                  { value: "Bihar", label: "Bihar" },
                                  {
                                    value: "Chhattisgarh",
                                    label: "Chhattisgarh",
                                  },
                                  { value: "Goa", label: "Goa" },
                                  { value: "Gujarat", label: "Gujarat" },
                                  { value: "Haryana", label: "Haryana" },
                                  {
                                    value: "Himachal Pradesh",
                                    label: "Himachal Pradesh",
                                  },
                                  { value: "Jharkhand", label: "Jharkhand" },
                                  { value: "Karnataka", label: "Karnataka" },
                                  { value: "Kerala", label: "Kerala" },
                                  {
                                    value: "Madhya Pradesh",
                                    label: "Madhya Pradesh",
                                  },
                                  {
                                    value: "Maharashtra",
                                    label: "Maharashtra",
                                  },
                                  { value: "Manipur", label: "Manipur" },
                                  { value: "Meghalaya", label: "Meghalaya" },
                                  { value: "Mizoram", label: "Mizoram" },
                                  { value: "Nagaland", label: "Nagaland" },
                                  { value: "Odisha", label: "Odisha" },
                                  { value: "Punjab", label: "Punjab" },
                                  { value: "Rajasthan", label: "Rajasthan" },
                                  { value: "Sikkim", label: "Sikkim" },
                                  { value: "Tamil Nadu", label: "Tamil Nadu" },
                                  { value: "Telangana", label: "Telangana" },
                                  { value: "Tripura", label: "Tripura" },
                                  {
                                    value: "Uttar Pradesh",
                                    label: "Uttar Pradesh",
                                  },
                                  {
                                    value: "Uttarakhand",
                                    label: "Uttarakhand",
                                  },
                                  {
                                    value: "West Bengal",
                                    label: "West Bengal",
                                  },
                                  { value: "Delhi", label: "Delhi" },
                                  {
                                    value: "Jammu and Kashmir",
                                    label: "Jammu and Kashmir",
                                  },
                                  { value: "Ladakh", label: "Ladakh" },
                                  { value: "Puducherry", label: "Puducherry" },
                                ]}
                                value={
                                  formData.state
                                    ? {
                                      value: formData.state,
                                      label: formData.state,
                                    }
                                    : null
                                }
                                onChange={(selectedOption) =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    state: selectedOption?.value || "",
                                  }))
                                }
                                className="basic-single"
                                classNamePrefix="select"
                                placeholder="Select State"
                              />
                              {errors.state && (
                                <small className="text-danger">
                                  {errors.state}
                                </small>
                              )}
                            </div>
                          </div>

                          <div className="col-lg-4 col-md-6">
                            <div className="mb-3">
                              <label className="form-label">
                                City <span className="text-danger ms-1">*</span>
                              </label>
                              <input
                                type="text"
                                name="city"
                                className="form-control"
                                value={formData.city}
                                onChange={handleChange}
                              />
                              {errors.city && (
                                <small className="text-danger">
                                  {errors.city}
                                </small>
                              )}
                            </div>
                          </div>



                          {!customerCreated && (
                            <div className="col-12 mt-1 text-end">
                              <button type="submit" className="btn btn-primary">
                                Create Customer
                              </button>
                            </div>
                          )}
                        </div>
                      </form>
                    </>
                  ) : (
                    <CustomerCreatedCard
                      customerData={formData}
                      customerId={createdCustomerId}
                      onCreateAnother={() => {
                        setFormData({
                          name: "",
                          email: "",
                          phone: "",
                          state: "",
                          city: "",
                          address: "",
                        });
                        setCreatedCustomerId("");
                        setcustomerCreated(false);
                        setShowCustomerDetailsForm(false);
                      }}
                      onToggleDetailsForm={() => {
                        setShowCustomerDetailsForm((prev) => !prev);
                      }}
                    />
                  )}
                  {customerCreated && showCustomerDetailsForm && (
                    <>
                      <div className="col-12 mt-4">
                        <h6 className="mb-3">
                          Customer Extra Details{" "}
                          <small className="text-muted">
                            (Fields marked with <span className="text-danger">*</span> are mandatory)
                          </small>
                        </h6>

                        <form onSubmit={handleCustomerExtraSubmit}>
                          <div className="row gx-3">

                            <div className="col-md-4 mb-3">
                              <label>Customer ID</label>
                              <input
                                type="text"
                                name="customer_id"
                                className="form-control"
                                value={customerExtraDetails.customer_id || createdCustomerId}
                                readOnly
                              />
                            </div>

                            <div className="col-md-4 mb-3">
                              <label>
                                Date of Birth <span className="text-danger">*</span>
                              </label>
                              <input
                                type="date"
                                name="dob"
                                className="form-control"
                                value={customerExtraDetails.dob}
                                onChange={(e) => {
                                  setCustomerExtraDetails({
                                    ...customerExtraDetails,
                                    dob: e.target.value,
                                  });
                                  setExtraErrors({ ...extraErrors, dob: "" });
                                }}
                              />
                              {extraErrors.dob && (
                                <small className="text-danger">{extraErrors.dob}</small>
                              )}
                            </div>

                            <div className="col-md-4 mb-3">
                              <label>
                                Gender <span className="text-danger">*</span>
                              </label>
                              <select
                                name="gender"
                                className="form-control"
                                value={customerExtraDetails.gender}
                                onChange={(e) => {
                                  setCustomerExtraDetails({
                                    ...customerExtraDetails,
                                    gender: e.target.value,
                                  });
                                  setExtraErrors({ ...extraErrors, gender: "" });
                                }}
                              >
                                <option value="">Select Gender</option>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                                <option value="other">Other</option>
                              </select>
                              {extraErrors.gender && (
                                <small className="text-danger">{extraErrors.gender}</small>
                              )}
                            </div>

                            <div className="col-md-4 mb-3">
                              <label>
                                Aadhaar Number <span className="text-danger">*</span>
                              </label>
                              <input
                                type="text"
                                name="aadhaar_no"
                                className="form-control"
                                value={customerExtraDetails.aadhaar_no}
                                onChange={(e) => {
                                  setCustomerExtraDetails({
                                    ...customerExtraDetails,
                                    aadhaar_no: e.target.value,
                                  });
                                  setExtraErrors({ ...extraErrors, aadhaar_no: "" });
                                }}
                              />
                              {extraErrors.aadhaar_no && (
                                <small className="text-danger">{extraErrors.aadhaar_no}</small>
                              )}
                            </div>

                            <div className="col-md-4 mb-3">
                              <label>
                                PAN Card Number <span className="text-danger">*</span>
                              </label>
                              <input
                                type="text"
                                name="pan_card_no"
                                className="form-control"
                                value={customerExtraDetails.pan_card_no}
                                onChange={(e) => {
                                  setCustomerExtraDetails({
                                    ...customerExtraDetails,
                                    pan_card_no: e.target.value,
                                  });
                                  setExtraErrors({ ...extraErrors, pan_card_no: "" });
                                }}
                              />
                              {extraErrors.pan_card_no && (
                                <small className="text-danger">{extraErrors.pan_card_no}</small>
                              )}
                            </div>

                            <div className="col-md-4 mb-3">
                              <label>
                                GSTIN <span className="text-danger">*</span>
                              </label>
                              <input
                                type="text"
                                name="gstin"
                                className="form-control"
                                value={customerExtraDetails.gstin}
                                onChange={(e) => {
                                  setCustomerExtraDetails({
                                    ...customerExtraDetails,
                                    gstin: e.target.value,
                                  });
                                  setExtraErrors({ ...extraErrors, gstin: "" });
                                }}
                              />
                              {extraErrors.gstin && (
                                <small className="text-danger">{extraErrors.gstin}</small>
                              )}
                            </div>

                            <div className="col-md-4 mb-3">
                              <label>
                                Account Holder Name <span className="text-danger">*</span>
                              </label>
                              <input
                                type="text"
                                name="account_holder_name"
                                className="form-control"
                                value={customerExtraDetails.account_holder_name}
                                onChange={(e) => {
                                  setCustomerExtraDetails({
                                    ...customerExtraDetails,
                                    account_holder_name: e.target.value,
                                  });
                                  setExtraErrors({ ...extraErrors, account_holder_name: "" });
                                }}
                              />
                              {extraErrors.account_holder_name && (
                                <small className="text-danger">
                                  {extraErrors.account_holder_name}
                                </small>
                              )}
                            </div>

                            <div className="col-md-4 mb-3">
                              <label>
                                Account Number <span className="text-danger">*</span>
                              </label>
                              <input
                                type="text"
                                name="account_no"
                                className="form-control"
                                value={customerExtraDetails.account_no}
                                onChange={(e) => {
                                  setCustomerExtraDetails({
                                    ...customerExtraDetails,
                                    account_no: e.target.value,
                                  });
                                  setExtraErrors({ ...extraErrors, account_no: "" });
                                }}
                              />
                              {extraErrors.account_no && (
                                <small className="text-danger">{extraErrors.account_no}</small>
                              )}
                            </div>

                            <div className="col-md-4 mb-3">
                              <label>
                                IFSC Code <span className="text-danger">*</span>
                              </label>
                              <input
                                type="text"
                                name="ifsc_code"
                                className="form-control"
                                value={customerExtraDetails.ifsc_code}
                                onChange={(e) => {
                                  setCustomerExtraDetails({
                                    ...customerExtraDetails,
                                    ifsc_code: e.target.value,
                                  });
                                  setExtraErrors({ ...extraErrors, ifsc_code: "" });
                                }}
                              />
                              {extraErrors.ifsc_code && (
                                <small className="text-danger">{extraErrors.ifsc_code}</small>
                              )}
                            </div>

                            <div className="col-md-4 mb-3">
                              <label>
                                Membership Level <span className="text-danger">*</span>
                              </label>
                              <select
                                name="membership_level"
                                className="form-control"
                                value={customerExtraDetails.membership_level}
                                onChange={(e) =>
                                  setCustomerExtraDetails({
                                    ...customerExtraDetails,
                                    membership_level: e.target.value,
                                  })
                                }
                              >
                                <option value="">Select Membership</option>
                                <option value="normal">Normal</option>
                                <option value="prime">Prime</option>
                                <option value="gold">Gold</option>
                                <option value="platinum">Platinum</option>
                              </select>
                              {extraErrors.membership_level && (
                                <small className="text-danger">
                                  {extraErrors.membership_level}
                                </small>
                              )}
                            </div>

                            <div className="col-md-4 mb-3">
                              <label>
                                Profile Picture <span className="text-danger">*</span>
                              </label>
                              <input
                                type="file"
                                name="profile_pic"
                                className="form-control"
                                accept="image/*"
                                onChange={(e) => {
                                  setCustomerExtraDetails({
                                    ...customerExtraDetails,
                                    profile_pic: e.target.files[0],
                                  });
                                  setExtraErrors({ ...extraErrors, profile_pic: "" });
                                }}
                              />
                              {extraErrors.profile_pic && (
                                <small className="text-danger">
                                  {extraErrors.profile_pic}
                                </small>
                              )}
                            </div>
                            <div className="col-12 text-end">
                              <button type="submit" className="btn btn-primary">
                                Save Customer Details
                              </button>
                            </div>

                          </div>
                        </form>
                      </div>



                      {/* SHOP CREATION SECTION */}

                      <div className="col-12 mt-4">
                        <h6 className="mb-3">
                          Create Shop for Customer{" "}
                          <small className="text-muted">
                            (Fields marked with <span className="text-danger">*</span> are mandatory)
                          </small>
                        </h6>

                        <form onSubmit={handleShopCreate}>
                          {shopsForm.map((shopForm, index) => (
                            <div
                              key={index}
                              className="shop-block border p-3 mb-4 rounded"
                            >
                              <div className="d-flex justify-content-between align-items-center mb-3">
                                <h6>Shop {index + 1}</h6>
                                {shopsForm.length > 1 && (
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    onClick={() => handleRemoveShop(index)}
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>

                              <div className="row gx-3">

                                {/* Owner Name */}
                                <div className="col-md-4 mb-3">
                                  <label>Owner Name</label>
                                  <input
                                    type="text"
                                    name="owner_name"
                                    className="form-control"
                                    value={shopForm.owner_name}
                                    readOnly
                                  />
                                </div>

                                {/* Shop Name */}
                                <div className="col-md-4 mb-3">
                                  <label>
                                    Shop Name <span className="text-danger">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    name="shop_name"
                                    className="form-control"
                                    value={shopForm.shop_name}
                                    onChange={(e) => handleShopFormChange(index, e)}
                                  />
                                  {shopErrors[index]?.shop_name && (
                                    <small className="text-danger">
                                      {shopErrors[index].shop_name}
                                    </small>
                                  )}
                                </div>

                                {/* Shop Photo */}
                                <div className="col-md-4 mb-3">
                                  <label>Shop Photo</label>
                                  <input
                                    type="file"
                                    name="shop_photo"
                                    className="form-control"
                                    accept="image/*"
                                    onChange={(e) => handleShopFormChange(index, e)}
                                  />
                                </div>

                                {/* Email */}
                                <div className="col-md-4 mb-3">
                                  <label>Email</label>
                                  <input
                                    type="email"
                                    name="email"
                                    className="form-control"
                                    value={shopForm.email}
                                    readOnly
                                  />
                                </div>

                                {/* Address */}
                                <div className="col-md-4 mb-3">
                                  <label>
                                    Address <span className="text-danger">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    name="shop_address"
                                    className="form-control"
                                    value={shopForm.shop_address}
                                    onChange={(e) => handleShopFormChange(index, e)}
                                  />
                                  {shopErrors[index]?.shop_address && (
                                    <small className="text-danger">
                                      {shopErrors[index].shop_address}
                                    </small>
                                  )}
                                </div>

                                {/* State */}
                                <div className="col-md-4 mb-3">
                                  <label>
                                    State <span className="text-danger">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    name="shop_state"
                                    className="form-control"
                                    value={shopForm.shop_state}
                                    onChange={(e) => handleShopFormChange(index, e)}
                                  />
                                  {shopErrors[index]?.shop_state && (
                                    <small className="text-danger">
                                      {shopErrors[index].shop_state}
                                    </small>
                                  )}
                                </div>

                                {/* City */}
                                <div className="col-md-4 mb-3">
                                  <label>
                                    City <span className="text-danger">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    name="shop_city"
                                    className="form-control"
                                    value={shopForm.shop_city}
                                    onChange={(e) => handleShopFormChange(index, e)}
                                  />
                                  {shopErrors[index]?.shop_city && (
                                    <small className="text-danger">
                                      {shopErrors[index].shop_city}
                                    </small>
                                  )}
                                </div>

                                {/* Postal Code */}
                                <div className="col-md-4 mb-3">
                                  <label>
                                    Postal Code <span className="text-danger">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    name="shop_postal_code"
                                    className="form-control"
                                    value={shopForm.shop_postal_code}
                                    onChange={(e) => handleShopFormChange(index, e)}
                                  />
                                  {shopErrors[index]?.shop_postal_code && (
                                    <small className="text-danger">
                                      {shopErrors[index].shop_postal_code}
                                    </small>
                                  )}
                                </div>

                                {/* Phone */}
                                <div className="col-md-4 mb-3">
                                  <label>
                                    Phone
                                  </label>
                                  <input type="text" name="phone" className="form-control"
                                    value={shopForm.phone}
                                    readOnly />
                                </div>

                                {/* Alternate Phone */}
                                <div className="col-md-4 mb-3">
                                  <label>Alternate Phone</label>
                                  <input
                                    type="text"
                                    name="alternate_phone"
                                    className="form-control"
                                    value={shopForm.alternate_phone}
                                    onChange={(e) => handleShopFormChange(index, e)}
                                  />
                                </div>

                                {/* GSTIN */}
                                <div className="col-md-4 mb-3">
                                  <label>GSTIN</label>
                                  <input
                                    type="text"
                                    name="gstin"
                                    className="form-control"
                                    value={shopForm.gstin}
                                    onChange={(e) => handleShopFormChange(index, e)}
                                  />
                                </div>

                                {/* Industry */}
                                <div className="col-md-4 mb-3">
                                  <label>Industry Type</label>
                                  <input
                                    type="text"
                                    name="industry_type"
                                    className="form-control"
                                    value={shopForm.industry_type}
                                    onChange={(e) => handleShopFormChange(index, e)}
                                  />
                                </div>

                                {/* Status */}
                                <div className="col-md-4 mb-3">
                                  <label>Status</label>
                                  <select
                                    name="status"
                                    className="form-control"
                                    value={shopForm.status}
                                    onChange={(e) => handleShopFormChange(index, e)}
                                  >
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                  </select>
                                </div>

                                {/* Notes */}
                                <div className="col-12 mb-3">
                                  <label>Notes</label>
                                  <input
                                    type="text"
                                    name="notes"
                                    className="form-control"
                                    value={shopForm.notes}
                                    onChange={(e) => handleShopFormChange(index, e)}
                                  />
                                </div>

                              </div>
                            </div>
                          ))}

                          <div className="col-12 text-end">
                            <button
                              type="button"
                              className="btn btn-secondary me-2"
                              onClick={handleAddMoreShop}
                            >
                              + Add More Shop
                            </button>

                            <button
                              type="submit"
                              className="btn btn-primary"
                              disabled={shopCreateLoading}
                            >
                              {shopCreateLoading ? "Creating..." : "Create Shop"}
                            </button>
                          </div>
                        </form>
                      </div>

                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerManageForm;
