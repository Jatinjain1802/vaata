import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import * as XLSX from "xlsx";
import { io } from "socket.io-client";
import Select from "react-select";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

const EmployersWithExpenses = () => {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [dataLoaded, setDataLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");


  // Fetch unique employers list
  useEffect(() => {
    fetchEmployers(filter);

    const socket = io(`http://localhost:7000`);

    socket.on("connect", () => {
      console.log("Socket connected");
    });

    socket.on("new_expense", () => {
      fetchEmployers(filter);
    });

    socket.on("notification_update", (data) => {
      if (data?.entity_type === "expense") {
        fetchEmployers(filter);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [filter]);

  const fetchEmployers = async (filterType = "all") => {
    try {
      setLoading(true);
      const response = await axios.get(`http://localhost:7000/api/expenses/unique-employers?filter=${filterType}`, { withCredentials: true });
      let employers = response.data;

      // GET ROLES FOR EACH EMPLOYER
      const updatedEmployers = await Promise.all(
        employers.map(async (emp) => {
          try {
            const res = await axios.get(`http://localhost:7000/api/employees/get/${emp.agent_id}`, { withCredentials: true });
            return {
              ...emp,
              agent_roles: res.data?.data?.role || "N/A",
            };
          } catch (err) {
            console.error("Role fetch failed for", emp.agent_id);
            return { ...emp, agent_roles: "N/A" };
          }
        })
      );

      setData(updatedEmployers);
      setDataLoaded(true);
    } catch (error) {
      console.error("Failed to fetch employers:", error);
      toast.error("Error fetching employers list");
      setDataLoaded(true);
    } finally {
      setLoading(false);
    }
  };

  // Handle search input
  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };

  // Filter employers by agent_id or agent_name
  const filteredData = data.filter((item) =>
    ["agent_id", "agent_name"].some((key) =>
      (item[key] || "").toString().toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const handleFilterSubmit = () => {
    if (!selectedAgent) return toast.error("Select an agent");

    const data = { agentId: selectedAgent, startDate, endDate };
    sessionStorage.setItem("expenseFilter", JSON.stringify(data));
    navigate("/expenses/details", { state: data });
  };

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.text("Expense Claims Report", 20, 10);
      const tableColumn = ["S.No", "Agent ID", "Agent Name", "Agent Roles"];
      const tableRows = [];

      filteredData.forEach((row, index) => {
        const rowData = [
          index + 1,
          row.agent_id,
          row.agent_name,
          row.agent_roles,
        ];
        tableRows.push(rowData);
      });

      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 20,
      });
      doc.save("expense_claims.pdf");
      toast.success("PDF exported successfully!");
    } catch (error) {
      console.error("Error exporting PDF:", error);
      toast.error("Failed to export PDF");
    }
  };

  const handleExportExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(filteredData.map((row, index) => ({
      "S.No": index + 1,
      "Agent ID": row.agent_id,
      "Agent Name": row.agent_name,
      "Agent Roles": row.agent_roles,
    })));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Expense Claims");
    XLSX.writeFile(workbook, "expense_claims.xlsx");
  };

  // Columns for DataTable
  const columns = [
    {
      name: "S.No",
      selector: (row, index) => index + 1,
      width: "70px",
      sortable: false,
    },
    {
      name: "Agent ID",
      cell: (row) => (
        <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600, pointerEvents: "none" }}>
          {row.agent_id}
        </span>
      ),
      width: "130px",
      sortable: true,
    },
    {
      name: "Agent Name",
      cell: (row) => (
        <div className="d-flex align-items-center gap-2">
          <img
            src={`http://localhost:7000//uploads/profile/${row.profile_pic}`}
            className="avatar-sm-cust rounded-circle flex-shrink-0"
            alt="user"
            style={{ width: "40px", height: "40px", objectFit: "cover" }}
            onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
          />
          <span>{row.agent_name}</span>
        </div>
      ),
      sortable: true,
    },
    {
      name: "Agent Role",
      sortable: true,
      cell: (row) => {
        const role = row.agent_roles || "";
        let badgeClass = "bg-soft-secondary text-secondary";
        if (role === "Admin") badgeClass = "bg-soft-danger text-danger";
        else if (role === "Delivery Agent") badgeClass = "bg-soft-info text-info";
        else if (role === "Sales Agent") badgeClass = "bg-soft-success text-success";

        return (
          <span className={`badge ${badgeClass}`} style={{ fontWeight: 600 }}>
            {row.agent_roles || "N/A"}
          </span>
        );
      },
    },
    {
      name: "Action",
      width: "100px",
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() =>
              navigate("/expenses/details", { state: { agentId: row.agent_id } })
            }
          >
            <i className="isax isax-eye" />
          </button>
        </div>
      ),
    },
  ];

  // Custom styles (same as Rolles)
  const customStyles = {
    table: {
      style: {
        border: "1px solid #e5e7eb",
        borderRadius: "4px",
        backgroundColor: "#fff",
      },
    },
    headCells: {
      style: {
        backgroundColor: "#f9fafb",
        color: "#111827",
        fontWeight: "600",
        fontSize: "14px",
        borderBottom: "1px solid #e5e7eb",
        paddingTop: "4px",
        paddingBottom: "4px",
        lineHeight: "1.2",
      },
    },
    rows: {
      style: {
        borderBottom: "1px solid #f1f1f1",
        fontSize: "14px",
      },
    },
    cells: {
      style: {
        paddingTop: "12px",
        paddingBottom: "12px",
      },
    },
    pagination: {
      style: {
        borderTop: "1px solid #e5e7eb",
        backgroundColor: "#fff",
        padding: "10px",
      },
    },
  };

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-wallet-2 me-2"></i>Expense Claims</h5>
          </div>
          <div className="card-body">

            {/* Search */}
            <div className="mb-3">
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div className="d-flex align-items-center gap-2">
                  <div className="position-relative">
                    <input
                      type="text"
                      className="form-control ps-5"
                      placeholder="Search by Agent ID or Name..."
                      value={searchTerm}
                      onChange={handleSearch}
                    />
                    <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                  </div>
                  <a
                    className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                    href="#"
                    data-bs-toggle="offcanvas"
                    data-bs-target="#customcanvas"
                  >
                    <i className="isax isax-filter me-1"></i>
                    Filter
                  </a>
                </div>

                <div className="dropdown">
                  <button
                    className="btn btn-primary dropdown-toggle d-flex align-items-center"
                    type="button"
                    id="expenseFilterDropdown"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    {filter === "today"
                      ? "Today"
                      : filter === "yesterday"
                        ? "Yesterday"
                        : filter === "weekly"
                          ? "Last Week"
                          : filter === "monthly"
                            ? "This Month"
                            : "All Dates"}
                  </button>

                  <ul className="dropdown-menu" aria-labelledby="expenseFilterDropdown">
                    {/* All */}
                    <li>
                      <a
                        className={`dropdown-item ${filter === "all" ? "active" : ""}`}
                        href="javascript:void(0);"
                        onClick={(e) => {
                          e.preventDefault();
                          setFilter("all");
                          window.bootstrap.Dropdown.getInstance(
                            document.querySelector("#expenseFilterDropdown")
                          )?.hide();
                        }}
                      >All Dates
                      </a>
                    </li>

                    {/* Today */}
                    <li>
                      <a
                        className={`dropdown-item ${filter === "today" ? "active" : ""}`}
                        href="javascript:void(0);"
                        onClick={(e) => {
                          e.preventDefault();
                          setFilter("today");
                          window.bootstrap.Dropdown.getInstance(
                            document.querySelector("#expenseFilterDropdown")
                          )?.hide();
                        }}
                      >Today
                      </a>
                    </li>

                    {/* Yesterday */}
                    <li>
                      <a
                        className={`dropdown-item ${filter === "yesterday" ? "active" : ""}`}
                        href="javascript:void(0);"
                        onClick={(e) => {
                          e.preventDefault();
                          setFilter("yesterday");
                          window.bootstrap.Dropdown.getInstance(
                            document.querySelector("#expenseFilterDropdown")
                          )?.hide();
                        }}
                      >Yesterday
                      </a>
                    </li>

                    {/* Weekly */}
                    <li>
                      <a
                        className={`dropdown-item ${filter === "weekly" ? "active" : ""}`}
                        href="javascript:void(0);"
                        onClick={(e) => {
                          e.preventDefault();
                          setFilter("weekly");
                          window.bootstrap.Dropdown.getInstance(
                            document.querySelector("#expenseFilterDropdown")
                          )?.hide();
                        }}
                      >Last Week
                      </a>
                    </li>

                    {/* Monthly */}
                    <li>
                      <a
                        className={`dropdown-item ${filter === "monthly" ? "active" : ""}`}
                        href="javascript:void(0);"
                        onClick={(e) => {
                          e.preventDefault();
                          setFilter("monthly");
                          window.bootstrap.Dropdown.getInstance(
                            document.querySelector("#expenseFilterDropdown")
                          )?.hide();
                        }}
                      >This Month
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* DataTable */}
            <DataTable
              columns={columns}
              data={dataLoaded ? filteredData : []}
              progressPending={loading}
              progressComponent={
                <div className="text-center py-4">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <p className="mt-2 text-muted">Fetching Expense Claims...</p>
                </div>
              }
              noDataComponent={<div className="text-center py-4"><p className="text-muted">No agents found</p></div>}
              responsive
              highlightOnHover
              pagination
              persistTableHead
              customStyles={customStyles}
            />
          </div>
        </div>
        {/* Start Filter */}
        <div
          className="offcanvas offcanvas-offset offcanvas-end"
          tabIndex="-1"
          id="customcanvas"
        >
          <div className="offcanvas-header d-block pb-0">
            <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
              <h6 className="offcanvas-title">Filter</h6>
              <button
                type="button"
                className="btn-close btn-close-modal custom-btn-close"
                data-bs-dismiss="offcanvas"
                aria-label="Close"
              >
                <i className="fa-solid fa-x"></i>
              </button>
            </div>
          </div>

          <div className="offcanvas-body pt-3">
            <form action="#">
              {/* Agent Select */}
              <div className="mb-3">
                <label className="form-label">Select Agent</label>
                <Select
                  options={data.map((agent) => ({
                    value: agent.agent_id,
                    label: agent.agent_name,
                    id: agent.agent_id // helper
                  }))}
                  value={
                    selectedAgent && selectedAgent !== "all"
                      ? {
                        value: selectedAgent,
                        label: data.find((a) => a.agent_id === selectedAgent)?.agent_name || selectedAgent
                      }
                      : null
                  }
                  onChange={(selected) => {
                    setSelectedAgent(selected ? selected.value : null);
                  }}
                  placeholder="Select Agent..."
                  classNamePrefix="react-select"
                  styles={{
                    control: (base) => ({
                      ...base,
                      borderColor: "#e5e7eb",
                      boxShadow: "none",
                      "&:hover": { borderColor: "var(--bs-primary)" },
                    }),
                    singleValue: (base) => ({
                      ...base,
                      color: "#111827",
                      fontWeight: "500",
                    }),
                    menu: (base) => ({
                      ...base,
                      zIndex: 9999,
                    }),
                  }}
                />
              </div>

              {/* Date Range */}
              <div className="mb-4">
                <label className="form-label" style={{ fontWeight: 500 }}>Filter by Date</label>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label small text-muted mb-1">From Date</label>
                    <div className="position-relative">
                      <DatePicker
                        selected={startDate ? new Date(startDate) : null}
                        onChange={(date) => {
                          // Convert to YYYY-MM-DD for consistency with existing state
                          if (date) {
                            const offsetDate = new Date(date.getTime() - (date.getTimezoneOffset() * 60000));
                            setStartDate(offsetDate.toISOString().split('T')[0]);
                          } else {
                            setStartDate("");
                          }
                        }}
                        selectsStart
                        startDate={startDate ? new Date(startDate) : null}
                        endDate={endDate ? new Date(endDate) : null}
                        placeholderText="Select"
                        className="form-control"
                        dateFormat="dd MMM yyyy"
                      />
                    </div>
                  </div>
                  <div className="col-6">
                    <label className="form-label small text-muted mb-1">To Date</label>
                    <div className="position-relative">
                      <DatePicker
                        selected={endDate ? new Date(endDate) : null}
                        onChange={(date) => {
                          if (date) {
                            const offsetDate = new Date(date.getTime() - (date.getTimezoneOffset() * 60000));
                            setEndDate(offsetDate.toISOString().split('T')[0]);
                          } else {
                            setEndDate("");
                          }
                        }}
                        selectsEnd
                        startDate={startDate ? new Date(startDate) : null}
                        endDate={endDate ? new Date(endDate) : null}
                        minDate={startDate ? new Date(startDate) : null}
                        placeholderText="Select"
                        className="form-control"
                        dateFormat="dd MMM yyyy"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="offcanvas-footer">
                <div className="row g-2">
                  <div className="col-6">
                    <button
                      type="button"
                      className="btn btn-outline-white w-100"
                      onClick={() => {
                        setSelectedAgent(null);
                        setStartDate("");
                        setEndDate("");
                      }}
                    >
                      Reset
                    </button>
                  </div>
                  <div className="col-6">
                    <button
                      type="button"
                      className="btn btn-primary w-100"
                      id="filter-submit"
                      onClick={handleFilterSubmit}
                      data-bs-dismiss="offcanvas"
                    >
                      Submit
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
        {/* End Filter */}
      </div>
    </div>
  );
};

export default EmployersWithExpenses;
