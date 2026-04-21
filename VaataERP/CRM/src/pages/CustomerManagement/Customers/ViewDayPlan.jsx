import React, { useState, useEffect } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import Select from "react-select";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const initialDayPlanState = {
  employee_id: "",
  customer_id: "",
  shop_id: "",
  plan_date: "",
  plan_time: "",
  remarks: "",
  status: "Pending",
};

const ViewDayPlan = () => {
  const [data, setData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [viewUser, setViewUser] = useState(null);
  const [addForm, setAddForm] = useState(initialDayPlanState);
  const [editForm, setEditForm] = useState(initialDayPlanState);

  const [employeeList, setEmployeeList] = useState([]);
  const [customerList, setCustomerList] = useState([]);
  const [shopList, setShopList] = useState([]);

  // Fetch all lists
  useEffect(() => {
    axios.get("http://localhost:7000/api/employees/details/allemployees", { withCredentials: true }).then((res) => {
      setEmployeeList(res.data || []);
    });
    axios.get("http://localhost:7000/api/customers/get", { withCredentials: true }).then((res) => {
      setCustomerList(res.data || []);
    });
    axios.get("http://localhost:7000/api/shops/get", { withCredentials: true }).then((res) => {
      setShopList(res.data || []);
    });
  }, []);

  // Fetch Day Plans
  const fetchDayPlans = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/dayPlan/get");
      const activePlans = (res.data || []).filter((d) => d.is_delete !== 1);
      setData(activePlans);
    } catch (err) {
      console.error("Fetch error:", err);
      toast.error("Failed to load day plans!");
    }
  };

  useEffect(() => {
    fetchDayPlans();
  }, []);

  // Search
  useEffect(() => {
    setFilteredData(
      data.filter((item) =>
        [
          "employee_id",
          "customer_id",
          "shop_id",
          "plan_date",
          "plan_time",
          "remarks",
          "status",
        ].some((key) =>
          (item[key] || "")
            .toString()
            .toLowerCase()
            .includes(searchTerm.toLowerCase())
        )
      )
    );
  }, [searchTerm, data]);

  // Handle field changes
  const handleAddChange = (e) => {
    const { name, value } = e.target;
    setAddForm((prev) => ({ ...prev, [name]: value }));
  };
  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  // Add submit
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post("http://localhost:7000/api/day_plan/create", addForm);
      document.getElementById("add_modal_close").click();
      fetchDayPlans();
      toast.success("Day Plan added successfully!");
    } catch (err) {
      toast.error("Failed to add day plan!");
    }
  };

  // Edit submit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`http://localhost:7000/api/day_plan/update/${editForm.id}`, editForm);
      document.getElementById("edit_modal_close").click();
      fetchDayPlans();
      toast.success("Day Plan updated successfully!");
    } catch (err) {
      toast.error("Failed to update day plan!");
    }
  };

  // Delete
  const handleDelete = async () => {
    try {
      await axios.delete(`http://localhost:7000/api/day_plan/delete/${selectedUser.id}`);
      setSelectedUser(null);
      fetchDayPlans();
      toast.success("Day Plan deleted successfully!");
    } catch (err) {
      toast.error("Failed to delete day plan!");
    }
  };

  const openView = (row) => setViewUser(row);
  const openEdit = (row) => {
    setSelectedUser(row);
    setEditForm({
      employee_id: row.employee_id,
      customer_id: row.customer_id,
      shop_id: row.shop_id,
      plan_date: row.plan_date?.split("T")[0],
      plan_time: row.plan_time,
      remarks: row.remarks,
      status: row.status,
      id: row.id,
    });
  };
  const openAdd = () => setAddForm(initialDayPlanState);

  // Table columns
  const columns = [
    { name: "S.No", selector: (row, i) => i + 1, width: "70px" },
    {
      name: "Employee",
      selector: (row) =>
        employeeList.find((e) => e.id === row.employee_id)?.name || "-",
    },
    {
      name: "Customer",
      selector: (row) =>
        customerList.find((c) => c.id === row.customer_id)?.name || "-",
    },
    {
      name: "Shop",
      selector: (row) =>
        shopList.find((s) => s.id === row.shop_id)?.shop_name || "-",
    },
    { name: "Plan Date", selector: (row) => row.plan_date?.split("T")[0] },
    { name: "Plan Time", selector: (row) => row.plan_time },
    { name: "Status", selector: (row) => row.status },
    {
      name: "Action",
      cell: (row) => (
        <div className="d-flex">
          <button
            className="dropdown-item me-2"
            data-bs-toggle="modal"
            data-bs-target="#edit_modal"
            onClick={() => openEdit(row)}
          >
            <i className="isax isax-edit"></i>
          </button>
          <button
            className="dropdown-item me-2"
            data-bs-toggle="modal"
            data-bs-target="#delete_modal"
            onClick={() => setSelectedUser(row)}
          >
            <i className="isax isax-trash"></i>
          </button>
          <button
            className="dropdown-item"
            data-bs-toggle="modal"
            data-bs-target="#view_modal"
            onClick={() => openView(row)}
          >
            <i className="isax isax-eye"></i>
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="page-wrapper">
        <div className="content content-two">
          <div className="card">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search Day Plans..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-bs-toggle="modal"
                  data-bs-target="#add_modal"
                  onClick={openAdd}
                >
                  <i className="isax isax-add-circle5 me-1" /> New Day Plan
                </button>
              </div>

              <div className="table-responsive">
                <DataTable
                  columns={columns}
                  data={filteredData}
                  pagination
                  highlightOnHover
                  noDataComponent="No day plans found"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="footer d-sm-flex justify-content-between bg-white py-2 px-4 border-top">
          <p className="text-dark mb-0">© 2025 Vaata, All Rights Reserved</p>
          <p className="text-dark">Version: 1.3.8</p>
        </div>
      </div>

      {/* Add Modal */}
      <div id="add_modal" className="modal fade">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h4 className="modal-title">Add Day Plan</h4>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                id="add_modal_close"
              ></button>
            </div>
            <form onSubmit={handleAddSubmit}>
              <div className="modal-body pb-0">
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label">Employee</label>
                    <Select
                      options={employeeList.map((e) => ({
                        value: e.id,
                        label: e.name,
                      }))}
                      onChange={(opt) =>
                        setAddForm((prev) => ({ ...prev, employee_id: opt?.value }))
                      }
                      placeholder="Select Employee"
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Customer</label>
                    <Select
                      options={customerList.map((c) => ({
                        value: c.id,
                        label: c.name,
                      }))}
                      onChange={(opt) =>
                        setAddForm((prev) => ({ ...prev, customer_id: opt?.value }))
                      }
                      placeholder="Select Customer"
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Shop</label>
                    <Select
                      options={shopList.map((s) => ({
                        value: s.id,
                        label: s.shop_name,
                      }))}
                      onChange={(opt) =>
                        setAddForm((prev) => ({ ...prev, shop_id: opt?.value }))
                      }
                      placeholder="Select Shop"
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Plan Date</label>
                    <input
                      type="date"
                      name="plan_date"
                      className="form-control"
                      value={addForm.plan_date}
                      onChange={handleAddChange}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Plan Time</label>
                    <input
                      type="time"
                      name="plan_time"
                      className="form-control"
                      value={addForm.plan_time}
                      onChange={handleAddChange}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Status</label>
                    <select
                      name="status"
                      className="form-select"
                      value={addForm.status}
                      onChange={handleAddChange}
                    >
                      <option>Pending</option>
                      <option>Completed</option>
                      <option>Cancelled</option>
                    </select>
                  </div>
                  <div className="col-md-12">
                    <label className="form-label">Remarks</label>
                    <textarea
                      className="form-control"
                      name="remarks"
                      value={addForm.remarks}
                      onChange={handleAddChange}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" data-bs-dismiss="modal">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Toast */}
      <ToastContainer />
    </>
  );
};

export default ViewDayPlan;
