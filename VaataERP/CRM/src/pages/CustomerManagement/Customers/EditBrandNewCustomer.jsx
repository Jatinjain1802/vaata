import { useState, useEffect, useRef } from "react";

import axios from "axios";
import Cookies from "js-cookie";
import { useLocation, useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Select from "react-select";


const CustomerCreatedCard = ({
    customerData,
    customerId,
    onCreateAnother,
    onToggleDetailsForm,
}) => {
    const { name, email, phone, city, state, created_at, kyc_status } =
        customerData;
    const [copied, setCopied] = useState(false);

    const credentialText = `Customer Created Successfully 

Customer ID: ${customerId}
Name: ${name}
Email: ${email}
Phone: ${phone}
City: ${city}
State: ${state}
Created Date: ${created_at
            ? new Date(created_at).toLocaleDateString("en-GB")
            : "-"
        }
KYC Status: ${kyc_status}
`;

    const copyCustomerDetails = async () => {
        try {
            await navigator.clipboard.writeText(credentialText);
            setCopied(true);
            toast.success("Customer details copied to clipboard!", {
                position: "top-right",
                autoClose: 2000,
            });
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            toast.error("Failed to copy details!");
        }
    };




    const getKYCBadgeClass = (status) => {
        switch (status) {
            case "verified":
                return "badge-soft-success";
            case "rejected":
                return "badge-soft-danger";
            default:
                return "badge-soft-warning";
        }
    };

    return (
        <div className="col-12">
            <div className=" shadow-lg">
                <div className="">
                    <div className="row">
                        <div className="col-md-12">
                            <div className="card shadow-sm mb-3 bg-white">
                                <div className="card-header bg-cust-vaata text-white fw-semibold">
                                    Customer Details
                                </div>
                                <div className="card-body border-0 shadow-none">
                                    <div className="row g-4">
                                        {/* Customer ID */}
                                        <div className="col-md-3">
                                            <div className="mb-1 fs-14 d-flex align-items-center">
                                                <i className="isax isax-user-tag text-danger fs-14 me-2"></i>
                                                <small className="text-muted d-block">
                                                    Customer ID
                                                </small>
                                            </div>
                                            <p className="fw-semibold text-black text-break mb-0">
                                                {customerId}
                                            </p>
                                        </div>

                                        {/* Name */}
                                        <div className="col-md-3">
                                            <div className="mb-1 fs-14 d-flex align-items-center">
                                                <i className="isax isax-user text-primary fs-14 me-2"></i>
                                                <small className="text-muted d-block">
                                                    Name
                                                </small>
                                            </div>
                                            <p className="fw-semibold text-black text-break mb-0">
                                                {name}
                                            </p>
                                        </div>

                                        {/* Email */}
                                        <div className="col-md-3">
                                            <div className="mb-1 fs-14 d-flex align-items-center">
                                                <i className="isax isax-sms text-danger fs-14 me-2"></i>
                                                <small className="text-muted d-block">
                                                    Email
                                                </small>
                                            </div>
                                            <p className="fw-semibold text-black text-break mb-0">
                                                {email}
                                            </p>
                                        </div>

                                        {/* Phone */}
                                        <div className="col-md-3">
                                            <div className="mb-1 fs-14 d-flex align-items-center">
                                                <i className="isax isax-call text-success fs-14 me-2"></i>
                                                <small className="text-muted d-block">
                                                    Phone
                                                </small>
                                            </div>
                                            <p className="fw-semibold text-black text-break mb-0">
                                                {phone}
                                            </p>
                                        </div>

                                        {/* City */}
                                        <div className="col-md-3">
                                            <div className="mb-1 fs-14 d-flex align-items-center">
                                                <i className="isax isax-location text-warning fs-14 me-2"></i>
                                                <small className="text-muted d-block">
                                                    City
                                                </small>
                                            </div>
                                            <p className="fw-semibold text-black text-break mb-0">
                                                {city}
                                            </p>
                                        </div>

                                        {/* State */}
                                        <div className="col-md-3">
                                            <div className="mb-1 fs-14 d-flex align-items-center">
                                                <i className="isax isax-map text-info fs-14 me-2"></i>
                                                <small className="text-muted d-block">
                                                    State
                                                </small>
                                            </div>
                                            <p className="fw-semibold text-black text-break mb-0">
                                                {state}
                                            </p>
                                        </div>

                                        {/* Created Date */}
                                        <div className="col-md-3">
                                            <div className="mb-1 fs-14 d-flex align-items-center">
                                                <i className="isax isax-calendar text-secondary fs-14 me-2"></i>
                                                <small className="text-muted d-block">
                                                    Created Date
                                                </small>
                                            </div>
                                            <p className="fw-semibold text-black text-break mb-0">
                                                {created_at
                                                    ? new Date(created_at).toLocaleDateString(
                                                        "en-GB"
                                                    )
                                                    : "-"}
                                            </p>
                                        </div>

                                        {/* KYC Status */}
                                        <div className="col-md-3">
                                            <div className="mb-1 fs-14 d-flex align-items-center">
                                                <i className="isax isax-shield-tick text-success fs-14 me-2"></i>
                                                <small className="text-muted d-block">
                                                    KYC Status
                                                </small>
                                            </div>
                                            <span
                                                className={`badge ${getKYCBadgeClass(kyc_status)}`}
                                            >
                                                {kyc_status || "pending"}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const EditBrandNewCustomer = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { id } = location.state || {};

    const [customerCreated, setcustomerCreated] = useState(false);
    const [createdCustomerId, setCreatedCustomerId] = useState("");

    const [errors, setErrors] = useState({});
    const [extraErrors, setExtraErrors] = useState({});
    const [showCustomerDetailsForm, setShowCustomerDetailsForm] = useState(false);
    const [markAsCustomer, setMarkAsCustomer] = useState(false);
    const firstShopPrefilled = useRef(false);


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
        email: "",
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

    const [shopCreateLoading, setShopCreateLoading] = useState(false);
    const [shopCreateSuccess, setShopCreateSuccess] = useState(false);

    useEffect(() => {
        if (id) {
            fetchCustomerData(id);
        }
    }, [id]);

    const fetchCustomerData = async (customerId) => {
        try {
            // ✅ Option 2: fetch ALL brand-new customers
            const response = await axios.get(
                "http://localhost:7000/api/brand-new-customers/get",
                { withCredentials: true }
            );

            const customers = response.data?.data || [];

            // ✅ Find customer by id
            const customer = customers.find(
                (c) => String(c.id) === String(customerId)
            );


            if (!customer) {
                toast.info("Customer not found");
                return;
            }

            setFormData({
                name: customer.name || "",
                email: customer.email || "",
                phone: customer.phone || "",
                state: customer.state || "",
                city: customer.city || "",
                address: customer.address || "",
                created_at: customer.created_at || "",
                kyc_status: "pending",
            });

            setCreatedCustomerId(customer.customer_code || customer.id);
            setcustomerCreated(true);

        } catch (err) {
            console.error(err);
            toast.error("Failed to load customer details");
        }
    };

    useEffect(() => {
        if (
            markAsCustomer &&
            createdCustomerId &&
            formData.name &&
            !firstShopPrefilled.current
        ) {
            setShopForms((prev) => {
                if (!prev.length) return prev;

                const updated = [...prev];

                // ✅ Prefill ONLY first shop
                updated[0] = {
                    ...updated[0],
                    owner_name: formData.name || "",
                    phone: formData.phone || "",
                    email: formData.email || "",
                    shop_address: formData.address || "",
                    shop_city: formData.city || "",
                    shop_state: formData.state || "",
                };

                return updated;
            });

            // ✅ prevent overwrite on re-render
            firstShopPrefilled.current = true;
        }
    }, [markAsCustomer, createdCustomerId, formData]);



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

            toast.success("All shops created successfully!");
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
            toast.error("Shop creation failed!");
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
                owner_name: "",
                phone: "",
                email: "",
                country: "",
                industry_type: "",
                notes: "",
                status: "active",
            },
        ]);
    };

    const handleRemoveShop = (index) => {
        setShopForms((prev) => prev.filter((_, i) => i !== index));
    };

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
        // Optional: make profile pic optional if converting? Keeping strictly as per original form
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
                toast.error("Authentication failed! Please log in again.");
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

            const res = await axios.post("http://localhost:7000/api/customers/save-all", payload, {
                withCredentials: true,
            });

            if (res.data.alreadySaved) {
                toast.info(res.data.message);
            } else {
                toast.success(res.data.message);
            }

            toast.success("Customer created successfully!");
            setcustomerCreated(true);
            setCreatedCustomerId(res.data.customerCode || "");

            setShopForms((old) => {
                const updated = [...old];
                if (updated[0]) {
                    updated[0] = {
                        ...updated[0],
                        shop_address: formData.address || "",
                        shop_city: formData.city || "",
                        shop_state: formData.state || "",
                        owner_name: formData.name || "",
                        phone: formData.phone || "",
                        email: formData.email || "",
                    };
                }
                return updated;
            });

            setCustomerExtraDetails({
                ...customerExtraDetails,
                customer_id: res.data.customerCode,
                email: formData.email || "", // 👈 ADD THIS
            });

        } catch (err) {
            const message =
                err?.response?.data?.message ||
                (err?.request ? "No response received from backend" : err?.message) ||
                "Unknown error";

            toast.error(` ${message}`);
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

        const formDataFinal = new FormData();

        const finalCustomerId =
            customerExtraDetails.customer_id || createdCustomerId;
        if (!finalCustomerId) {
            toast.error("Customer ID is missing. Please create customer first.");
            return;
        }

        formDataFinal.append("customer_id", finalCustomerId);

        Object.keys(customerExtraDetails).forEach((key) => {
            if (key === "customer_id") return;

            const value = customerExtraDetails[key];

            if (value instanceof File) {
                formDataFinal.append(key, value);
                return;
            }

            if (value === null || value === undefined || value === "") {
                if (key === "saved_addresses_count" || key === "order_count") {
                    formDataFinal.append(key, "0");
                }
                return;
            }

            formDataFinal.append(key, value);
        });

        try {
            await axios.post("http://localhost:7000/api/customers/details/create", formDataFinal, {
                withCredentials: true,
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });
            toast.success("Customer extra details saved!");
        } catch (err) {
            console.error("Error saving customer details:", err.response || err);
            const message =
                err?.response?.data?.message ||
                (err?.request ? "No response from backend" : err?.message) ||
                "Unknown error";
            toast.error(`Failed to save: ${message}`);
        }
    };
    const handleSaveAllCustomerData = async () => {
        try {
            const res = await axios.post(
                "http://localhost:7000/api/customers/save-all",
                {
                    brandCustomerId: id,   // ✅ CORRECT ID (brand_new_customers.id)
                    shops: shopsForm,      // ✅ shop data
                },
                { withCredentials: true }
            );

            // 🚫 ALREADY CONVERTED
            if (res.data.alreadySaved) {
                toast.warning("Customer already saved as customer");
                return;
            }

            // ✅ SUCCESS
            toast.success("Customer saved successfully");

            // 🔒 Lock UI
            setMarkAsCustomer(false);

        } catch (err) {
            toast.error(
                err?.response?.data?.message || "Failed to save customer"
            );
        }
    };



    return (
        <div className="page-wrapper">
            <div className="content">
                <div className="row">
                    <div className="col-12">
                        <ToastContainer position="top-right" autoClose={3000} />
                        <div>
                            <div className="card">
                                <div className="card-body">
                                    {createdCustomerId && (
                                        <>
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
                                                    setMarkAsCustomer(false);
                                                }}
                                            />

                                            {/* ✅ MARK AS CUSTOMER CHECKBOX */}
                                            <div className="col-12 mt-3">
                                                <div className="form-check">
                                                    <input
                                                        className="form-check-input"
                                                        type="checkbox"
                                                        id="markAsCustomer"
                                                        checked={markAsCustomer}
                                                        onChange={(e) => setMarkAsCustomer(e.target.checked)}
                                                    />
                                                    <label
                                                        className="form-check-label fw-semibold"
                                                        htmlFor="markAsCustomer"
                                                    >
                                                        Mark as a customer
                                                    </label>
                                                </div>
                                            </div>
                                        </>
                                    )}


                                    {markAsCustomer && (
                                        <div className="col-12 mt-4">
                                            <h6 className="mb-3">Customer Extra Details</h6>
                                            <form onSubmit={handleCustomerExtraSubmit}>
                                                <div className="row gx-3">
                                                    <div className="col-md-4 mb-3">
                                                        <label>Customer ID</label>
                                                        <input
                                                            type="text"
                                                            name="customer_id"
                                                            className="form-control"
                                                            value={
                                                                customerExtraDetails.customer_id ||
                                                                createdCustomerId
                                                            }
                                                            readOnly
                                                            onChange={(e) => {
                                                                setCustomerExtraDetails({
                                                                    ...customerExtraDetails,
                                                                    customer_id: e.target.value,
                                                                });
                                                            }}
                                                        />
                                                    </div>

                                                    <div className="col-md-4 mb-3">
                                                        <label>Date of Birth</label>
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
                                                            <small className="text-danger">
                                                                {extraErrors.dob}
                                                            </small>
                                                        )}
                                                    </div>

                                                    <div className="col-md-4 mb-3">
                                                        <label>Email</label>
                                                        <input
                                                            type="email"
                                                            name="email"
                                                            className="form-control"
                                                            value={customerExtraDetails.email}
                                                            onChange={handleCustomerExtraChange}
                                                            placeholder="Enter email"
                                                        />
                                                    </div>


                                                    <div className="col-md-4 mb-3">
                                                        <label>Gender</label>
                                                        <select
                                                            name="gender"
                                                            className="form-control"
                                                            value={customerExtraDetails.gender}
                                                            onChange={(e) => {
                                                                setCustomerExtraDetails({
                                                                    ...customerExtraDetails,
                                                                    gender: e.target.value,
                                                                });
                                                                setExtraErrors({
                                                                    ...extraErrors,
                                                                    gender: "",
                                                                });
                                                            }}
                                                        >
                                                            <option value="">Select Gender</option>
                                                            <option value="male">Male</option>
                                                            <option value="female">Female</option>
                                                            <option value="other">Other</option>
                                                        </select>
                                                        {extraErrors.gender && (
                                                            <small className="text-danger">
                                                                {extraErrors.gender}
                                                            </small>
                                                        )}
                                                    </div>

                                                    <div className="col-md-4 mb-3">
                                                        <label>Aadhaar Number</label>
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
                                                                setExtraErrors({
                                                                    ...extraErrors,
                                                                    aadhaar_no: "",
                                                                });
                                                            }}
                                                        />
                                                        {extraErrors.aadhaar_no && (
                                                            <small className="text-danger">
                                                                {extraErrors.aadhaar_no}
                                                            </small>
                                                        )}
                                                    </div>

                                                    <div className="col-md-4 mb-3">
                                                        <label>PAN Card Number</label>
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
                                                                setExtraErrors({
                                                                    ...extraErrors,
                                                                    pan_card_no: "",
                                                                });
                                                            }}
                                                        />
                                                        {extraErrors.pan_card_no && (
                                                            <small className="text-danger">
                                                                {extraErrors.pan_card_no}
                                                            </small>
                                                        )}
                                                    </div>

                                                    <div className="col-md-4 mb-3">
                                                        <label>GSTIN</label>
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
                                                            <small className="text-danger">
                                                                {extraErrors.gstin}
                                                            </small>
                                                        )}
                                                    </div>

                                                    <div className="col-md-4 mb-3">
                                                        <label>Account Holder Name</label>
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
                                                                setExtraErrors({
                                                                    ...extraErrors,
                                                                    account_holder_name: "",
                                                                });
                                                            }}
                                                        />
                                                        {extraErrors.account_holder_name && (
                                                            <small className="text-danger">
                                                                {extraErrors.account_holder_name}
                                                            </small>
                                                        )}
                                                    </div>

                                                    <div className="col-md-4 mb-3">
                                                        <label>Account Number</label>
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
                                                                setExtraErrors({
                                                                    ...extraErrors,
                                                                    account_no: "",
                                                                });
                                                            }}
                                                        />
                                                        {extraErrors.account_no && (
                                                            <small className="text-danger">
                                                                {extraErrors.account_no}
                                                            </small>
                                                        )}
                                                    </div>

                                                    <div className="col-md-4 mb-3">
                                                        <label>IFSC Code</label>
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
                                                                setExtraErrors({
                                                                    ...extraErrors,
                                                                    ifsc_code: "",
                                                                });
                                                            }}
                                                        />
                                                        {extraErrors.ifsc_code && (
                                                            <small className="text-danger">
                                                                {extraErrors.ifsc_code}
                                                            </small>
                                                        )}
                                                    </div>

                                                    <div className="col-md-4 mb-3">
                                                        <label>Membership Level</label>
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
                                                        <label>Profile Picture</label>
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
                                                                setExtraErrors({
                                                                    ...extraErrors,
                                                                    profile_pic: "",
                                                                });
                                                            }}
                                                        />
                                                        {extraErrors.profile_pic && (
                                                            <small className="text-danger">
                                                                {extraErrors.profile_pic}
                                                            </small>
                                                        )}
                                                    </div>

                                                    <div className="col-md-4 mb-3">
                                                        <label>KYC Status</label>
                                                        <select
                                                            name="kyc_status"
                                                            className="form-control"
                                                            value={customerExtraDetails.kyc_status}
                                                            onChange={(e) =>
                                                                setCustomerExtraDetails({
                                                                    ...customerExtraDetails,
                                                                    kyc_status: e.target.value,
                                                                })
                                                            }
                                                        >
                                                            <option value="">Select Status</option>
                                                            <option value="pending">Pending</option>
                                                            <option value="verified">Verified</option>
                                                            <option value="rejected">Rejected</option>
                                                        </select>
                                                        {extraErrors.kyc_status && (
                                                            <small className="text-danger">
                                                                {extraErrors.kyc_status}
                                                            </small>
                                                        )}
                                                    </div>


                                                </div>
                                            </form>
                                        </div>
                                    )}

                                    {/* SHOP CREATION SECTION */}
                                    {markAsCustomer && (
                                        <div className="col-12 mt-4">
                                            <h6 className="mb-3">Create Shop for Customer</h6>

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
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
                                                                />
                                                            </div>

                                                            {/* Shop Name */}
                                                            <div className="col-md-4 mb-3">
                                                                <label>Shop Name *</label>
                                                                <input
                                                                    type="text"
                                                                    name="shop_name"
                                                                    className="form-control"
                                                                    value={shopForm.shop_name}
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
                                                                    required
                                                                />
                                                            </div>

                                                            {/* Shop Photo */}
                                                            <div className="col-md-4 mb-3">
                                                                <label>Shop Photo</label>
                                                                <input
                                                                    type="file"
                                                                    name="shop_photo"
                                                                    className="form-control"
                                                                    accept="image/*"
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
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
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
                                                                />
                                                            </div>

                                                            {/* Phone */}
                                                            <div className="col-md-4 mb-3">
                                                                <label>Phone</label>
                                                                <input
                                                                    type="text"
                                                                    name="phone"
                                                                    className="form-control"
                                                                    value={shopForm.phone}
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
                                                                />
                                                            </div>

                                                            {/* Alternate Phone */}
                                                            <div className="col-md-4 mb-3">
                                                                <label>Alternate Phone</label>
                                                                <input
                                                                    type="text"
                                                                    name="alternate_phone"
                                                                    className="form-control"
                                                                    value={shopForm.alternate_phone}
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
                                                                />
                                                            </div>

                                                            {/* Address */}
                                                            <div className="col-md-4 mb-3">
                                                                <label>Shop Address</label>
                                                                <input
                                                                    type="text"
                                                                    name="shop_address"
                                                                    className="form-control"
                                                                    value={shopForm.shop_address}
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
                                                                />
                                                            </div>

                                                            {/* City */}
                                                            <div className="col-md-4 mb-3">
                                                                <label>City</label>
                                                                <input
                                                                    type="text"
                                                                    name="shop_city"
                                                                    className="form-control"
                                                                    value={shopForm.shop_city}
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
                                                                />
                                                            </div>

                                                            {/* State */}
                                                            <div className="col-md-4 mb-3">
                                                                <label>State</label>
                                                                <input
                                                                    type="text"
                                                                    name="shop_state"
                                                                    className="form-control"
                                                                    value={shopForm.shop_state}
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
                                                                />
                                                            </div>

                                                            {/* Postal Code */}
                                                            <div className="col-md-4 mb-3">
                                                                <label>Postal Code</label>
                                                                <input
                                                                    type="text"
                                                                    name="shop_postal_code"
                                                                    className="form-control"
                                                                    value={shopForm.shop_postal_code}
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
                                                                />
                                                            </div>

                                                            {/* Latitude */}
                                                            <div className="col-md-4 mb-3">
                                                                <label>Latitude</label>
                                                                <input
                                                                    type="text"
                                                                    name="latitude"
                                                                    className="form-control"
                                                                    value={shopForm.latitude}
                                                                    readOnly
                                                                />
                                                            </div>

                                                            {/* Longitude */}
                                                            <div className="col-md-4 mb-3">
                                                                <label>Longitude</label>
                                                                <input
                                                                    type="text"
                                                                    name="longitude"
                                                                    className="form-control"
                                                                    value={shopForm.longitude}
                                                                    readOnly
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
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
                                                                />
                                                            </div>

                                                            {/* Industry Type */}
                                                            <div className="col-md-4 mb-3">
                                                                <label>Industry Type</label>
                                                                <input
                                                                    type="text"
                                                                    name="industry_type"
                                                                    className="form-control"
                                                                    value={shopForm.industry_type}
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
                                                                />
                                                            </div>

                                                            {/* Country */}
                                                            <div className="col-md-4 mb-3">
                                                                <label>Country</label>
                                                                <input
                                                                    type="text"
                                                                    name="country"
                                                                    className="form-control"
                                                                    value={shopForm.country}
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
                                                                />
                                                            </div>

                                                            {/* Status */}
                                                            <div className="col-md-4 mb-3">
                                                                <label>Status</label>
                                                                <select
                                                                    name="status"
                                                                    className="form-control"
                                                                    value={shopForm.status}
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
                                                                >
                                                                    <option value="active">Active</option>
                                                                    <option value="inactive">Inactive</option>
                                                                </select>
                                                            </div>

                                                            {/* Notes */}
                                                            <div className="col-12 mb-3">
                                                                <label>Notes</label>
                                                                <textarea
                                                                    name="notes"
                                                                    className="form-control"
                                                                    rows="2"
                                                                    value={shopForm.notes}
                                                                    onChange={(e) =>
                                                                        handleShopFormChange(index, e)
                                                                    }
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}

                                                {/* Add More Shop Button */}
                                                <div className="col-12 d-flex justify-content-end gap-2 mt-3">
                                                    <button
                                                        type="button"
                                                        className="btn btn-secondary"
                                                        onClick={handleAddMoreShop}
                                                    >
                                                        + Add More Shop
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="btn btn-success"
                                                        onClick={handleSaveAllCustomerData}
                                                        disabled={!markAsCustomer}
                                                    >
                                                        Save Customer
                                                    </button>

                                                </div>

                                            </form>
                                        </div>
                                    )}



                                </div>

                            </div>

                        </div>
                    </div>
                </div>
            </div>
        </div >
    );
};

export default EditBrandNewCustomer;
