import React, { useEffect, useState } from "react";
import axios from "axios";
import Select from "react-select";
import { useNavigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";

const initialLeadState = {
  shop_name: "",
  person_name: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  state: "",
  postal_code: "",
  country: "",
  status: "New",
  source: "Website",
  industry_type: "",
  next_followup_date: "",
  followup_status: "Pending",
  notes: "",
  created_by: "",
  assigned_to: "",
  customer_id: "",
};

const ViewLeadsForm = () => {
  const navigate = useNavigate();
  const [addForm, setAddForm] = useState(initialLeadState);
  const [shopList, setShopList] = useState([]);
  const [filteredShops, setFilteredShops] = useState([]);
  const [customerList, setCustomerList] = useState([]);
  const [employeeList, setEmployeeList] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  useEffect(() => {
    // fetch data needed for form
    axios.get("http://localhost:7000/api/shops/get", { withCredentials: true }).then((res) => setShopList(res.data || [])).catch(() => setShopList([]));
    axios.get("http://localhost:7000/api/customers/get", { withCredentials: true }).then((res) => setCustomerList(res.data || [])).catch(() => setCustomerList([]));
    axios.get("http://localhost:7000/api/employees/details/allemployees", { withCredentials: true }).then((res) => setEmployeeList(res.data || [])).catch(() => setEmployeeList([]));
  }, []);

  const handleShopSelect = (shopObj) => {
    setSelectedShop(shopObj);
    if (shopObj) {
      setAddForm((prev) => ({
        ...prev,
        customer_id: shopObj.customer_id || "",
      }));
    } else {
      setSelectedShop(null);
    }
  };

  const handleCustomerChange = (option) => {
    const customerId = option ? option.value : "";
    const customer = option ? customerList.find(c => c.id === customerId) : null;
    setSelectedCustomer(customer);
    setAddForm((prev) => ({ ...prev, customer_id: customerId }));
    if (customerId && customer) {
      // Shops store customer_id as customer_code, so we need to match by customer_code
      const customerCode = customer.customer_code || customerId;
      const filtered = shopList.filter((s) => {
        // Match by customer_code (which is stored in shop.customer_id)
        return s.customer_id === customerCode || s.customer_id === customerId;
      });
      setFilteredShops(filtered);
      // Clear selected shop if it doesn't belong to the new customer
      if (selectedShop && !filtered.find(s => s.id === selectedShop.id)) {
        setSelectedShop(null);
      }
    } else {
      setFilteredShops([]);
      setSelectedShop(null);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setAddForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      let payload = { ...addForm };

      // If shop is selected, use shop data, otherwise use form input data
      if (selectedShop) {
        payload = {
          ...payload,
          shop_name: selectedShop.shop_name || addForm.shop_name,
          person_name: selectedShop.owner_name || addForm.person_name,
          address: selectedShop.shop_address || addForm.address,
          city: selectedShop.shop_city || addForm.city,
          state: selectedShop.shop_state || addForm.state,
          postal_code: selectedShop.shop_postal_code || addForm.postal_code,
          phone: selectedShop.phone || addForm.phone,
          email: selectedShop.email || addForm.email,
          country: selectedShop.country || addForm.country,
          industry_type: selectedShop.industry_type || addForm.industry_type,
          customer_id: selectedShop.customer_id || addForm.customer_id,
        };
      }

      payload.created_at = new Date().toISOString().slice(0, 19).replace("T", " ");
      if (!payload.customer_id) payload.customer_id = null;

      await axios.post("http://localhost:7000/api/leads/create", payload, { withCredentials: true });
      showSuccessToast("Lead added successfully!");
      setTimeout(() => navigate("/viewLeads"), 800);
    } catch (err) {
      console.error(err);
      showErrorToast("Failed to add lead!");
    }
  };

  return (
    <div className="page-wrapper">
      <Toaster position="top-right" reverseOrder={false} />
      <div className="content content-two">
        <div className="card">
          <div className="card-body">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h5 className="mb-0">Add New Lead</h5>
              <button
                type="button"
                className="btn btn-outline-primary"
                onClick={() => navigate("/addLeadWithoutCustomer")}
              >
                <i className="isax isax-add-circle5 me-1" />
                Add Lead without Customer
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label">Customer</label>
                  <Select
                    options={customerList.map((c) => ({ value: c.id, label: c.name }))}
                    onChange={handleCustomerChange}
                    isClearable
                    placeholder="Select Customer"
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label">Shop</label>
                  <Select
                    options={selectedCustomer && filteredShops.length > 0
                      ? filteredShops.map(s => ({ value: s.id, label: s.shop_name, shopObj: s }))
                      : []}
                    onChange={(opt) => handleShopSelect(opt ? opt.shopObj : null)}
                    isClearable
                    isDisabled={!selectedCustomer}
                    placeholder={selectedCustomer ? "Select Shop" : "Select Customer first"}
                    value={selectedShop ? { value: selectedShop.id, label: selectedShop.shop_name, shopObj: selectedShop } : null}
                  />
                </div>



                {/* Customer and Shop Details Cards in Same Row */}
                {(selectedCustomer || selectedShop) && (
                  <div className="col-12 mt-4">
                    <div className="row g-3">
                      {/* Customer Details Card - col-md-3 */}
                      {selectedCustomer && (
                        <div className="col-md-3">
                          <div className="card shadow-sm mb-3">
                            <div className="card-header bg-cust-vaata text-white fw-semibold">
                              Customer Details
                            </div>
                            <div className="card-body">
                              <div className="d-flex flex-column gap-3">
                                <div className="d-flex align-items-center">
                                  <i className="isax isax-people5 fs-cust-icon text-primary me-2"></i>
                                  <div>
                                    <small className="text-black d-block">Customer Name</small>
                                    <span className="fw-semibold text-black">{selectedCustomer.name || "-"}</span>
                                  </div>
                                </div>

                                {selectedCustomer.email && (
                                  <div className="d-flex align-items-center">
                                    <i className="isax isax-sms fs-cust-icon text-danger me-2"></i>
                                    <div>
                                      <small className="text-black d-block">Email</small>
                                      <span className="fw-semibold text-black text-break">{selectedCustomer.email}</span>
                                    </div>
                                  </div>
                                )}

                                {selectedCustomer.phone && (
                                  <div className="d-flex align-items-center">
                                    <i className="isax isax-call fs-cust-icon text-success me-2"></i>
                                    <div>
                                      <small className="text-black d-block">Phone</small>
                                      <span className="fw-semibold text-black">{selectedCustomer.phone}</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Shop Details Card - col-md-9 */}
                      {selectedShop && (
                        <div className="col-md-9">
                          <div className="card shadow-sm mb-3">
                            <div className="card-header bg-cust-vaata text-white fw-semibold">
                              Shop Details
                            </div>
                            <div className="card-body">
                              <div className="row gy-3">
                                <div className="col-md-4 d-flex align-items-center">
                                  <i className="isax isax-building-4 fs-cust-icon text-primary me-2"></i>
                                  <div>
                                    <small className="text-black d-block">Shop Name</small>
                                    <span className="fw-semibold text-black">{selectedShop.shop_name || "-"}</span>
                                  </div>
                                </div>

                                <div className="col-md-4 d-flex align-items-center">
                                  <i className="isax isax-people5 fs-cust-icon text-info me-2"></i>
                                  <div>
                                    <small className="text-black d-block">Owner Name</small>
                                    <span className="fw-semibold text-black">{selectedShop.owner_name || "-"}</span>
                                  </div>
                                </div>

                                {selectedShop.email && (
                                  <div className="col-md-4 d-flex align-items-center">
                                    <i className="isax isax-sms fs-cust-icon text-danger me-2"></i>
                                    <div>
                                      <small className="text-black d-block">Email</small>
                                      <span className="fw-semibold text-black text-break">{selectedShop.email}</span>
                                    </div>
                                  </div>
                                )}

                                {selectedShop.phone && (
                                  <div className="col-md-4 d-flex align-items-center">
                                    <i className="isax isax-call fs-cust-icon text-success me-2"></i>
                                    <div>
                                      <small className="text-black d-block">Phone</small>
                                      <span className="fw-semibold text-black">{selectedShop.phone}</span>
                                    </div>
                                  </div>
                                )}

                                {selectedShop.shop_address && (
                                  <div className="col-md-4 d-flex align-items-center">
                                    <i className="isax isax-location-add fs-cust-icon text-warning me-2"></i>
                                    <div>
                                      <small className="text-black d-block">Address</small>
                                      <span className="fw-semibold text-black">{selectedShop.shop_address}</span>
                                    </div>
                                  </div>
                                )}

                                {selectedShop.shop_city && (
                                  <div className="col-md-4 d-flex align-items-center">
                                    <i className="isax isax-building-3 fs-cust-icon text-primary me-2"></i>
                                    <div>
                                      <small className="text-black d-block">City</small>
                                      <span className="fw-semibold text-black">{selectedShop.shop_city}</span>
                                    </div>
                                  </div>
                                )}

                                {selectedShop.shop_state && (
                                  <div className="col-md-4 d-flex align-items-center">
                                    <i className="isax isax-map-1 fs-cust-icon text-success me-2"></i>
                                    <div>
                                      <small className="text-black d-block">State</small>
                                      <span className="fw-semibold text-black">{selectedShop.shop_state}</span>
                                    </div>
                                  </div>
                                )}

                                {selectedShop.shop_postal_code && (
                                  <div className="col-md-4 d-flex align-items-center">
                                    <i className="isax isax-document-text fs-cust-icon text-info me-2"></i>
                                    <div>
                                      <small className="text-black d-block">Postal Code</small>
                                      <span className="fw-semibold text-black">{selectedShop.shop_postal_code}</span>
                                    </div>
                                  </div>
                                )}

                                {selectedShop.industry_type && (
                                  <div className="col-md-4 d-flex align-items-center">
                                    <i className="isax isax-building-4 fs-cust-icon text-warning me-2"></i>
                                    <div>
                                      <small className="text-black d-block">Industry</small>
                                      <span className="fw-semibold text-black">{selectedShop.industry_type}</span>
                                    </div>
                                  </div>
                                )}

                                {selectedShop.gstin && (
                                  <div className="col-md-4 d-flex align-items-center">
                                    <i className="isax isax-document-text fs-cust-icon text-danger me-2"></i>
                                    <div>
                                      <small className="text-black d-block">GSTIN</small>
                                      <span className="fw-semibold text-black">{selectedShop.gstin}</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}



                <div className="col-md-12">
                  <label className="form-label">Notes</label>
                  <textarea className="form-control" name="notes" value={addForm.notes || ""} onChange={handleChange} />
                </div>

                <div className="col-12 d-flex justify-content-end gap-2 mt-3">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => navigate(-1)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Add Lead</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewLeadsForm;
