import React, { useState, useEffect } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import DataTable from "react-data-table-component";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Select from "react-select";

const BrandNewCustomers = () => {
    const navigate = useNavigate();
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchText, setSearchText] = useState("");
    const [viewCustomer, setViewCustomer] = useState(null);

    // Fetch brand new customers on mount
    useEffect(() => {
        const fetchCustomers = async () => {
            try {
                setLoading(true);
                const response = await axios.get("http://localhost:7000/api/brand-new-customers/get", {
                    withCredentials: true,
                });
                if (response.data?.success && response.data?.data) {
                    setCustomers(response.data.data);
                } else if (Array.isArray(response.data)) {
                    setCustomers(response.data);
                }
            } catch (error) {
                console.error("Error fetching customers:", error);
                showErrorToast("Failed to fetch customers");
            } finally {
                setLoading(false);
            }
        };

        fetchCustomers();
    }, []);

    // Fetch brand new customers
    const fetchCustomers = async () => {
        try {
            setLoading(true);
            const response = await axios.get("http://localhost:7000/api/brand-new-customers/get", {
                withCredentials: true,
            });
            if (response.data?.success && response.data?.data) {
                setCustomers(response.data.data);
            } else if (Array.isArray(response.data)) {
                setCustomers(response.data);
            }
        } catch (error) {
            console.error("Error fetching customers:", error);
            showErrorToast("Failed to fetch customers");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCustomers();
    }, []);




    // ---- Filter States ----
    const [tempDateRange, setTempDateRange] = useState([null, null]);
    const [tempStartDate, tempEndDate] = tempDateRange;
    const [filterDateRange, setFilterDateRange] = useState([null, null]);
    const [startDate, endDate] = filterDateRange;

    // ---- Dynamic Filter States ----
    const [availableCities, setAvailableCities] = useState([]);
    const [availableStates, setAvailableStates] = useState([]);

    const [cityFilter, setCityFilter] = useState([]); // Applied
    const [stateFilter, setStateFilter] = useState([]); // Applied

    const [tempCityFilter, setTempCityFilter] = useState([]); // Temporary (in UI)
    const [tempStateFilter, setTempStateFilter] = useState([]); // Temporary (in UI)

    // Populate dynamic lists when customers change
    useEffect(() => {
        if (customers.length > 0) {
            const cities = [...new Set(customers.map(c => c.city || c.billing_city))].filter(Boolean).sort();
            const states = [...new Set(customers.map(c => c.state || c.billing_state))].filter(Boolean).sort();
            setAvailableCities(cities);
            setAvailableStates(states);
        }
    }, [customers]);


    // ---- Filter Helpers: City ----
    const toggleTempCity = (city) => {
        setTempCityFilter(prev =>
            prev.includes(city) ? prev.filter(c => c !== city) : [...prev, city]
        );
    };
    const selectAllCities = () => setTempCityFilter(availableCities);
    const resetCities = () => setTempCityFilter([]);
    const applyCityDropdown = () => { }; // Just holds state until global submit, or can be used if we wanted instant apply (but we use global submit)
    const cancelCityDropdown = () => setTempCityFilter(cityFilter); // Revert to currently applied

    // ---- Filter Helpers: State ----
    const toggleTempState = (state) => {
        setTempStateFilter(prev =>
            prev.includes(state) ? prev.filter(s => s !== state) : [...prev, s]
        );
    };
    const selectAllStates = () => setTempStateFilter(availableStates);
    const resetStates = () => setTempStateFilter([]);
    const applyStateDropdown = () => { };
    const cancelStateDropdown = () => setTempStateFilter(stateFilter);


    // Filter Logic
    const submitFilters = () => {
        setFilterDateRange(tempDateRange);
        setCityFilter(tempCityFilter);
        setStateFilter(tempStateFilter);

        // Close Offcanvas
        const offcanvasEl = document.getElementById("customcanvas");
        if (offcanvasEl) {
            // const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl); // Using simple data-bs-dismiss for now or ensuring manual close if needed
            // If the button has data-bs-dismiss, it closes automatically.
            // If we need manual close:
            const closeBtn = offcanvasEl.querySelector('[data-bs-dismiss="offcanvas"]');
            if (closeBtn) closeBtn.click();
        }
    };

    const handleFilterReset = () => {
        setTempDateRange([null, null]);
        setFilterDateRange([null, null]);
        setTempCityFilter([]);
        setCityFilter([]);
        setTempStateFilter([]);
        setStateFilter([]);
    };

    // Helper to close dropdown when clicking Select/Cancel
    const closeDropdown = (e) => {
        // Find the parent dropdown and close it (Bootstrap method)
        const dropdownToggle = e.target.closest('.dropdown').querySelector('.dropdown-toggle');
        if (dropdownToggle) {
            // Dispatch click to close or use Bootstrap API if available. 
            // Simulating click is often easiest for React wrappers without direct ref access to Bootstrap instance
            dropdownToggle.click();
        }
    };


    // Filter data based on search, Date, City, State
    const filteredData = customers.filter((row) => {
        // Search Filter
        let matchesSearch = true;
        if (searchText) {
            const search = searchText.toLowerCase();
            matchesSearch = Object.values(row).some(
                (val) => val && val.toString().toLowerCase().includes(search)
            );
        }

        // Date Range Filter
        let matchesDate = true;
        if (startDate || endDate) {
            const dateStr = row.created_at || row.created_on || row.createdAt;
            if (!dateStr) return false;

            const rowDate = new Date(dateStr);
            if (isNaN(rowDate.getTime())) return false;

            if (startDate) {
                const sDate = new Date(startDate);
                sDate.setHours(0, 0, 0, 0);
                if (rowDate < sDate) matchesDate = false;
            }
            if (endDate && matchesDate) {
                const eDate = new Date(endDate);
                eDate.setHours(23, 59, 59, 999);
                if (rowDate > eDate) matchesDate = false;
            }
        }

        // City Filter
        let matchesCity = true;
        if (cityFilter.length > 0) {
            const rowCity = row.city || row.billing_city;
            if (!cityFilter.includes(rowCity)) matchesCity = false;
        }

        // State Filter
        let matchesState = true;
        if (stateFilter.length > 0) {
            const rowState = row.state || row.billing_state;
            if (!stateFilter.includes(rowState)) matchesState = false;
        }

        return matchesSearch && matchesDate && matchesCity && matchesState;
    });

    // Generate columns dynamically from data
    const generateColumns = () => {
        if (customers.length === 0) return [];

        const firstRow = customers[0];
        const keys = Object.keys(firstRow);

        // Filter out address
        const keysWithoutAddress = keys.filter(k => k.toLowerCase() !== 'address');

        // Identify City, State, and Email keys
        const cityKey = keysWithoutAddress.find(k => k.toLowerCase() === 'city');
        const stateKey = keysWithoutAddress.find(k => k.toLowerCase() === 'state');
        const emailKey = keysWithoutAddress.find(k => k.toLowerCase() === 'email');

        // Get other keys excluding City, State, and Email for now
        const otherKeys = keysWithoutAddress.filter(k =>
            k.toLowerCase() !== 'city' &&
            k.toLowerCase() !== 'state' &&
            k.toLowerCase() !== 'email'
        );

        // Construct Visible Keys: Take first 2 other keys (e.g., Name, Phone), then add Email, City, State
        let visibleKeys = otherKeys.slice(0, 2);

        if (emailKey) visibleKeys.push(emailKey);
        if (cityKey) visibleKeys.push(cityKey);
        if (stateKey) visibleKeys.push(stateKey);

        // If total is less than 5, fill with more 'other' keys
        if (visibleKeys.length < 5) {
            const remainingSlots = 5 - visibleKeys.length;
            const moreKeys = otherKeys.slice(2, 2 + remainingSlots);
            visibleKeys = [...visibleKeys, ...moreKeys];
        }

        const columns = [
            {
                name: "S.No",
                selector: (row, index) => index + 1,
                width: "70px",
                sortable: false,
            },
            ...visibleKeys.map((key) => ({
                name: key
                    .replace(/_/g, " ")
                    .replace(/\b\w/g, (l) => l.toUpperCase()),
                selector: (row) => row[key] ?? "—",
                sortable: true,
                wrap: true,
            }))
        ];

        columns.push({
            name: "Status",
            cell: (row) => (
                <span
                    className={`badge ${row.status === "converted"
                        ? "badge-soft-success"
                        : "badge-soft-warning"
                        }`}
                >
                    {row.status === "converted"
                        ? "Mark as a customer"
                        : "Pending"}
                </span>
            ),
            sortable: true,
        });





        columns.push({
            name: "Action",
            cell: (row) => (
                <div className="d-flex action-item">
                    {/* ✅ VIEW always visible */}
                    <button
                        className="dropdown-item d-flex align-items-center me-2"
                        title="View"
                        data-bs-toggle="modal"
                        data-bs-target="#view_modal"
                        onClick={() => setViewCustomer(row)}
                    >
                        <i className="isax isax-eye" />
                    </button>

                    {/* ❌ EDIT hidden when converted */}
                    {row.status !== "converted" && (
                        <button
                            className="dropdown-item d-flex align-items-center"
                            title="Edit"
                            onClick={() =>
                                navigate("/editBrandNewCustomer", { state: { id: row.id } })
                            }
                        >
                            <i className="isax isax-edit" />
                        </button>
                    )}

                </div>
            ),
        });


        return columns;
    };

    // Export to PDF
    const exportToPDF = () => {
        try {
            if (customers.length === 0) {
                showErrorToast("No data to export");
                return;
            }
            const doc = new jsPDF();
            doc.setFontSize(20);
            doc.text('Brand New Customers List', 14, 22);
            doc.setFontSize(10);
            doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

            const firstRow = customers[0];
            const keys = Object.keys(firstRow);

            const tableHeaders = keys.map(key =>
                key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
            );

            const tableData = filteredData.map(row =>
                keys.map(key => row[key] ?? "—")
            );

            autoTable(doc, {
                head: [tableHeaders],
                body: tableData,
                startY: 40,
                styles: {
                    fontSize: 8,
                    cellPadding: 3,
                },
                headStyles: {
                    fillColor: [79, 172, 254],
                    textColor: 255,
                    fontStyle: 'bold'
                },
                alternateRowStyles: {
                    fillColor: [245, 245, 245]
                }
            });

            doc.save(`brand_new_customers_${new Date().toISOString().split('T')[0]}.pdf`);
            showSuccessToast("PDF exported successfully!");

        } catch (error) {
            console.error('Error exporting PDF:', error);
            showErrorToast("Failed to export PDF!");
        }
    };

    // Export to Excel
    const exportToExcel = () => {
        try {
            if (filteredData.length === 0) {
                showErrorToast("No data to export");
                return;
            }
            const worksheet = XLSX.utils.json_to_sheet(filteredData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "BrandNewCustomers");
            XLSX.writeFile(workbook, `brand_new_customers_${new Date().toISOString().split('T')[0]}.xlsx`);
            showSuccessToast("Excel exported successfully!");
        } catch (error) {
            console.error('Error exporting Excel:', error);
            showErrorToast("Failed to export Excel!");
        }
    };

    // Custom table styles from Roles.jsx
    const customStyles = {
        table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
        headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
        rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px" } },
        cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
        pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
    };

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                <div className="card">
                    <div className="card-header d-flex align-items-center justify-content-between">
                        <h5 className="mb-0"><i className="isax isax-user-add me-2"></i>Brand New Customers List</h5>
                    </div>

                    <div className="card-body">
                        {/* Header */}
                        <div className="mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                            <div className="d-flex align-items-center flex-wrap gap-2">
                                <div className="position-relative">
                                    <input
                                        type="text"
                                        className="form-control ps-5"
                                        placeholder="Search..."
                                        value={searchText}
                                        onChange={(e) => setSearchText(e.target.value)}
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

                            {/* Right side: Export */}
                            <div className="d-flex align-items-center flex-wrap gap-2">
                                <div className="d-flex gap-2">
                                    <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                                        <i className="isax isax-document me-2"></i> Export PDF
                                    </button>
                                    <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                                        <i className="isax isax-document-text me-2"></i> Export Excel
                                    </button>
                                </div>
                            </div>
                        </div>

                        <DataTable
                            columns={generateColumns()}
                            data={filteredData}
                            pagination
                            paginationPerPage={15}
                            paginationRowsPerPageOptions={[10, 15, 25, 50]}
                            highlightOnHover
                            pointerOnHover
                            responsive
                            striped
                            persistTableHead
                            progressPending={loading}
                            progressComponent={
                                <div className="text-center py-4">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <p className="mt-2 text-muted">Loading customers...</p>
                                </div>
                            }
                            customStyles={customStyles}
                            noDataComponent={
                                <div className="text-center py-4">
                                    <p className="text-muted">No brand new customers found</p>
                                </div>
                            }
                        />
                    </div>
                </div>
            </div>
            {/* View Customer Modal */}
            <div className="modal fade" id="view_modal" tabIndex="-1" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered modal-lg">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h5>Customer Details</h5>
                            <button
                                type="button"
                                className="btn-close"
                                data-bs-dismiss="modal"
                                aria-label="Close"
                            ></button>
                        </div>
                        <div className="modal-body">
                            {viewCustomer ? (
                                <>
                                    {/* Header Section */}
                                    <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                                        <div>
                                            <small className="text-muted d-block mb-1">Customer Name</small>
                                            <h4 className="mb-0 text-primary fw-bold">
                                                {viewCustomer.customer_name || viewCustomer.name || '—'}
                                            </h4>
                                        </div>

                                    </div>

                                    {/* Two Column Layout */}
                                    <div className="row">
                                        <h6 className="mb-2 fw-bold text-primary">Basic Details & Address</h6>
                                        {/* Left Column: Basic Information & Timestamps */}
                                        <div className="col-md-6">

                                            <div className="table-responsive">
                                                <table className="table table-bordered table-sm">
                                                    <tbody>
                                                        {Object.entries(viewCustomer)
                                                            .filter(([key]) => ['customer_id', 'email', 'phone', 'mobile', 'create', 'update'].some(term => key.toLowerCase().includes(term)))
                                                            .map(([key, value]) => (
                                                                <tr key={key}>
                                                                    <td className="bg-light fw-semibold" style={{ width: '45%', textTransform: 'capitalize' }}>
                                                                        {key.replace(/_/g, " ")}
                                                                    </td>
                                                                    <td>{value ? value.toString() : "—"}</td>
                                                                </tr>
                                                            ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>

                                        {/* Right Column: Address & Details */}
                                        <div className="col-md-6">
                                            <div className="table-responsive">
                                                <table className="table table-bordered table-sm">
                                                    <tbody>
                                                        {Object.entries(viewCustomer)
                                                            .filter(([key]) => key.toLowerCase() !== 'id' && !['customer_id', 'email', 'phone', 'mobile', 'customer_name', 'name', 'create', 'update'].some(term => key.toLowerCase().includes(term)))
                                                            .map(([key, value]) => (
                                                                <tr key={key}>
                                                                    <td className="bg-light fw-semibold" style={{ width: '45%', textTransform: 'capitalize' }}>
                                                                        {key.replace(/_/g, " ")}
                                                                    </td>
                                                                    <td>{value ? value.toString() : "—"}</td>
                                                                </tr>
                                                            ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <p className="text-center text-muted">No details available</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Filter Offcanvas */}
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

                {/* BODY (SCROLLABLE) */}
                <div className="offcanvas-body pt-3">
                    <form onSubmit={(e) => e.preventDefault()}>

                        {/* CITY FILTER */}
                        <div className="mb-3">
                            <label className="form-label">City</label>
                            <Select
                                isMulti
                                options={availableCities.map((city) => ({
                                    value: city,
                                    label: city,
                                }))}
                                value={
                                    tempCityFilter.length > 0
                                        ? availableCities
                                            .filter((c) => tempCityFilter.includes(c))
                                            .map((c) => ({
                                                value: c,
                                                label: c,
                                            }))
                                        : []
                                }
                                onChange={(selected) => {
                                    setTempCityFilter(selected ? selected.map((s) => s.value) : []);
                                }}
                                placeholder="Select City..."
                                classNamePrefix="react-select"
                                styles={{
                                    control: (base) => ({
                                        ...base,
                                        borderColor: "#e5e7eb",
                                        boxShadow: "none",
                                        "&:hover": { borderColor: "var(--bs-primary)" },
                                    }),
                                    multiValue: (base) => ({
                                        ...base,
                                        backgroundColor: "rgba(var(--bs-primary-rgb), 0.1)",
                                        borderRadius: "4px",
                                    }),
                                    multiValueLabel: (base) => ({
                                        ...base,
                                        color: "var(--bs-primary)",
                                        fontWeight: "500",
                                    }),
                                    menu: (base) => ({
                                        ...base,
                                        zIndex: 9999,
                                    }),
                                }}
                            />
                        </div>

                        {/* STATE FILTER */}
                        <div className="mb-3">
                            <label className="form-label">State</label>
                            <Select
                                isMulti
                                options={availableStates.map((state) => ({
                                    value: state,
                                    label: state,
                                }))}
                                value={
                                    tempStateFilter.length > 0
                                        ? availableStates
                                            .filter((s) => tempStateFilter.includes(s))
                                            .map((s) => ({
                                                value: s,
                                                label: s,
                                            }))
                                        : []
                                }
                                onChange={(selected) => {
                                    setTempStateFilter(selected ? selected.map((s) => s.value) : []);
                                }}
                                placeholder="Select State..."
                                classNamePrefix="react-select"
                                styles={{
                                    control: (base) => ({
                                        ...base,
                                        borderColor: "#e5e7eb",
                                        boxShadow: "none",
                                        "&:hover": { borderColor: "var(--bs-primary)" },
                                    }),
                                    multiValue: (base) => ({
                                        ...base,
                                        backgroundColor: "rgba(var(--bs-primary-rgb), 0.1)",
                                        borderRadius: "4px",
                                    }),
                                    multiValueLabel: (base) => ({
                                        ...base,
                                        color: "var(--bs-primary)",
                                        fontWeight: "500",
                                    }),
                                    menu: (base) => ({
                                        ...base,
                                        zIndex: 9999,
                                    }),
                                }}
                            />
                        </div>

                        {/* DATE RANGE */}
                        <div className="mb-4">
                            <label className="form-label" style={{ fontWeight: 500 }}>
                                Filter by Date (Created)
                            </label>
                            <div className="row g-2">
                                <div className="col-6">
                                    <label className="form-label small text-muted mb-1">
                                        From Date
                                    </label>
                                    <div className="position-relative">
                                        <DatePicker
                                            selected={tempStartDate}
                                            onChange={(date) =>
                                                setTempDateRange([date, tempEndDate])
                                            }
                                            selectsStart
                                            startDate={tempStartDate}
                                            endDate={tempEndDate}
                                            placeholderText="Select"
                                            className="form-control"
                                            dateFormat="dd MMM yyyy"
                                        />
                                    </div>
                                </div>

                                <div className="col-6">
                                    <label className="form-label small text-muted mb-1">
                                        To Date
                                    </label>
                                    <div className="position-relative">
                                        <DatePicker
                                            selected={tempEndDate}
                                            onChange={(date) =>
                                                setTempDateRange([tempStartDate, date])
                                            }
                                            selectsEnd
                                            startDate={tempStartDate}
                                            endDate={tempEndDate}
                                            minDate={tempStartDate}
                                            placeholderText="Select"
                                            className="form-control"
                                            dateFormat="dd MMM yyyy"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                    </form>
                </div>

                {/* FIXED FOOTER */}
                <div className="offcanvas-footer">
                    <div className="row g-2">
                        <div className="col-6">
                            <button
                                type="button"
                                className="btn btn-outline-white w-100"
                                onClick={handleFilterReset}
                            >
                                Reset
                            </button>
                        </div>

                        <div className="col-6">
                            <button
                                type="button"
                                className="btn btn-primary w-100"
                                onClick={submitFilters}
                            >
                                Submit
                            </button>
                        </div>
                    </div>
                </div>
            </div>

        </div>
    );
};

export default BrandNewCustomers;
