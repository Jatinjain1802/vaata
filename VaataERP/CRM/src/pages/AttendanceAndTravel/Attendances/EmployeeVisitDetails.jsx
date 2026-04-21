import React, { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import DataTable from "react-data-table-component";

const EmployeeVisitDetails = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { date, visits = [], plans = [], selfie, employeeName } = location.state || {};

    const plannedWithStatus = useMemo(() => {
        const activeVisits = Array.isArray(visits) ? visits.filter((v) => v.is_deleted !== 1) : [];
        return (plans || []).map((p) => {
            const matchedVisit = activeVisits.find((v) => {
                // Strategy 1: Match by shop_name (most reliable)
                if (p.shop_name && v.shop_name && p.shop_name === v.shop_name) {
                    return true;
                }
                // Strategy 2: Match by shop_id (if plan has shop_id from enrichment)
                if (p.shop_id && v.shop_id && String(v.shop_id) === String(p.shop_id)) {
                    return true;
                }
                // Strategy 3: Match lead_id (from plan) to shop_id (from visit)
                // This handles the case where leads.id is used as shop_id in visits
                if (p.lead_id && v.shop_id && String(v.shop_id) === String(p.lead_id)) {
                    return true;
                }
                // Strategy 4: Original lead_id to lead_id matching (fallback)
                if (p.lead_id && v.lead_id && String(v.lead_id) === String(p.lead_id)) {
                    return true;
                }
                return false;
            });
            const completed = !!(matchedVisit && (matchedVisit.check_in_time || matchedVisit.check_out_time));
            return { ...p, completed, matchedVisit };
        });
    }, [plans, visits]);

    const completedPlans = plannedWithStatus.filter((p) => p.completed);
    const remainingPlans = plannedWithStatus.filter((p) => !p.completed);

    const customStyles = {
        table: {
            style: {
                border: "1px solid #e5e7eb",
                borderRadius: "10px",
                backgroundColor: "#fff",
                boxShadow: "0 6px 16px rgba(15, 23, 42, 0.08)",
            },
        },
        headCells: {
            style: {
                backgroundColor: "#f1f5f9",
                color: "#0f172a",
                fontWeight: "700",
                fontSize: "14px",
                borderBottom: "1px solid #e2e8f0",
                paddingTop: "10px",
                paddingBottom: "10px",
                lineHeight: "1.2",
            },
        },
        rows: {
            style: {
                borderBottom: "1px solid #f1f5f1",
                fontSize: "14px",
                minHeight: "56px",
            },
        },
        cells: { style: { paddingTop: "14px", paddingBottom: "14px" } },
        pagination: {
            style: {
                borderTop: "1px solid #e2e8f0",
                backgroundColor: "#fff",
                padding: "12px",
            },
        },
    };

    const plannedColumns = [
        { name: "S.No", selector: (row, index) => index + 1, width: "70px", sortable: false },
        {
            name: "Shop / Customer",
            selector: (row) => row.shop_name,
            sortable: true,
            cell: (row) => (
                <div>
                    <div className="fw-bold text-dark">{row.shop_name || "Shop"}</div>
                    <div className="text-muted small">{row.customer_name || row.lead_name || "Customer"}</div>
                </div>
            ),
            grow: 2,
        },
        {
            name: "Address",
            selector: (row) => row.shop_address || row.address,
            wrap: true,
            grow: 2,
            cell: (row) => (
                <div className="d-flex align-items-start">
                    <i className="isax isax-location me-1 text-danger mt-1"></i>
                    <span>{row.shop_address || row.address || "-"}</span>
                </div>
            ),
        },
        {
            name: "Status",
            selector: (row) => row.completed,
            width: "140px",
            cell: (row) => (
                <span className={`badge ${row.completed ? "bg-soft-success text-success" : "bg-soft-warning text-warning"}`}>
                    {row.completed ? "Completed" : "Remaining"}
                </span>
            ),
        },
        {
            name: "Activity",
            minWidth: "180px",
            cell: (row) =>
                row.completed && row.matchedVisit ? (
                    <div className="small text-muted">
                        <div className="d-flex align-items-center mb-1">
                            <i className="isax isax-clock me-1 text-success"></i>
                            In: <span className="fw-semibold text-dark ms-1">{row.matchedVisit.check_in_time || "--"}</span>
                        </div>
                        <div className="d-flex align-items-center">
                            <i className="isax isax-clock me-1 text-danger"></i>
                            Out: <span className="fw-semibold text-dark ms-1">{row.matchedVisit.check_out_time || "--"}</span>
                        </div>
                    </div>
                ) : (
                    <span className="text-muted">-</span>
                ),
        },
    ];

    const visitedColumns = [
        { name: "S.No", selector: (row, index) => index + 1, width: "70px", sortable: false },
        {
            name: "Shop Name",
            selector: (row) => row.shop_name,
            sortable: true,
            cell: (row) => <div className="fw-bold text-dark">{row.shop_name}</div>,
            grow: 2,
        },
        {
            name: "Address",
            selector: (row) => row.shop_address,
            wrap: true,
            grow: 2,
            cell: (row) => (
                <div className="d-flex align-items-start">
                    <i className="isax isax-location me-1 text-danger mt-1"></i>
                    <span>{row.shop_address || "-"}</span>
                </div>
            ),
        },
        {
            name: "Check In",
            selector: (row) => row.check_in_time,
            cell: (row) => (
                <div className="d-flex align-items-center">
                    <i className="isax isax-clock me-1 text-success"></i>
                    <span className="fw-semibold text-dark ms-1">{row.check_in_time || "--:--"}</span>
                </div>
            ),
        },
        {
            name: "Check Out",
            selector: (row) => row.check_out_time,
            cell: (row) => (
                <div className="d-flex align-items-center">
                    <i className="isax isax-clock me-1 text-danger"></i>
                    <span className="fw-semibold text-dark ms-1">{row.check_out_time || "--:--"}</span>
                </div>
            ),
        },
    ];

    if (!date) {
        return (
            <div className="page-wrapper">
                <div className="content content-two">
                    <div className="card">
                        <div className="card-body text-center py-5">
                            <h4 className="text-muted mb-3">No details available</h4>
                            <button className="btn btn-primary" onClick={() => navigate(-1)}>
                                Go Back
                            </button>
                        </div>
                    </div>
                </div>
                {/* Footer */}
                <div className="footer d-sm-flex align-items-center justify-content-between bg-white py-2 px-4 border-top">
                    <p className="text-dark mb-0">
                        © {new Date().getFullYear()}{" "}
                        <a href="javascript:void(0);" className="link-primary">
                            Vaata
                        </a>
                        , All Rights Reserved
                    </p>
                    <p className="text-dark">Developed by geek theory</p>
                </div>
            </div>
        );
    }

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                {/* Header Section */}
                <div className="card mb-3 shadow-none border-0 bg-transparent">
                    <div className="card-body p-0 d-flex align-items-center justify-content-between">
                        <div>
                            <h5 className="mb-0 fw-bold">Visit Details - {employeeName}</h5>
                        </div>
                        <h5>{date}</h5>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="row g-3 mb-4">
                    <div className="col-md-4">
                        <div className="card shadow-sm h-100 border-0">
                            <div className="card-body d-flex align-items-center">
                                <div className="avatar-md bg-soft-primary rounded-circle d-flex align-items-center justify-content-center me-3">
                                    <i className="isax isax-task-square text-primary fs-20"></i>
                                </div>
                                <div>
                                    <p className="text-muted small mb-0">Total Planned</p>
                                    <h4 className="mb-0">{plans.length}</h4>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-4">
                        <div className="card shadow-sm h-100 border-0">
                            <div className="card-body d-flex align-items-center">
                                <div className="avatar-md bg-soft-success rounded-circle d-flex align-items-center justify-content-center me-3">
                                    <i className="isax isax-tick-circle text-success fs-20"></i>
                                </div>
                                <div>
                                    <p className="text-muted small mb-0">Completed</p>
                                    <h4 className="mb-0 text-success">{completedPlans.length}</h4>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-4">
                        <div className="card shadow-sm h-100 border-0">
                            <div className="card-body d-flex align-items-center">
                                <div className="avatar-md bg-soft-warning rounded-circle d-flex align-items-center justify-content-center me-3">
                                    <i className="isax isax-clock text-warning fs-20"></i>
                                </div>
                                <div>
                                    <p className="text-muted small mb-0">Remaining</p>
                                    <h4 className="mb-0 text-warning">{remainingPlans.length}</h4>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="row g-3">
                    {/* Selfie Section */}
                    {selfie && (
                        <div className="col-lg-3">
                            <div className="card h-100 border-0 shadow-sm">
                                <div className="card-header bg-white fw-bold border-bottom">Attendance Selfie</div>
                                <div className="card-body text-center p-3">
                                    <img
                                        src={selfie}
                                        alt="Selfie"
                                        className="img-fluid rounded-3 mb-2 shadow-sm"
                                        style={{ maxHeight: "300px", width: "100%", objectFit: "cover" }}
                                        onError={(e) => (e.currentTarget.style.display = "none")}
                                    />
                                    <span className="badge bg-light text-muted">Uploaded Check-in</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Table Sections */}
                    <div className={selfie ? "col-lg-9" : "col-12"}>
                        {/* Planned Visits Table */}
                        <div className="card border-0 shadow-sm mb-4">
                            <div className="card-header bg-white d-flex align-items-center justify-content-between py-3">
                                <div className="d-flex align-items-center gap-2">
                                    <i className="isax isax-calendar-1 text-primary"></i>
                                    <h6 className="mb-0 fw-bold">Planned Visits</h6>
                                </div>
                                <span className="badge bg-soft-primary text-primary">{plans.length} Records</span>
                            </div>
                            <div className="card-body p-0">
                                <DataTable
                                    columns={plannedColumns}
                                    data={plannedWithStatus}
                                    customStyles={customStyles}
                                    pagination
                                    striped
                                    responsive
                                    noDataComponent={<div className="p-4 text-center text-muted">No planned visits found.</div>}
                                />
                            </div>
                        </div>

                        {/* Actual Visits Log Table */}
                        <div className="card border-0 shadow-sm">
                            <div className="card-header bg-white d-flex align-items-center justify-content-between py-3">
                                <div className="d-flex align-items-center gap-2">
                                    <i className="isax isax-location-tick text-success"></i>
                                    <h6 className="mb-0 fw-bold">Visited Shops Log</h6>
                                </div>
                                <span className="badge bg-soft-success text-success">{visits.length} Records</span>
                            </div>
                            <div className="card-body p-0">
                                <DataTable
                                    columns={visitedColumns}
                                    data={visits}
                                    customStyles={customStyles}
                                    pagination
                                    striped
                                    responsive
                                    noDataComponent={<div className="p-4 text-center text-muted">No shop visits recorded.</div>}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="footer d-sm-flex align-items-center justify-content-between bg-white py-2 px-4 border-top">
                <p className="text-dark mb-0">
                    © 2025{" "}
                    <a href="javascript:void(0);" className="link-primary">
                        Vaata
                    </a>
                    , All Rights Reserved
                </p>
                <p className="text-dark">Version: 1.3.8</p>
            </div>
        </div>
    );
};

export default EmployeeVisitDetails;
