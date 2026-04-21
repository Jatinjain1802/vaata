import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";
import Select from "react-select";

const DeliveryAttendance = () => {
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState("");

    // Data States
    const [agents, setAgents] = useState([]);
    const [loading, setLoading] = useState(false);

    // Modal States: Agent Drill-down
    const [selectedAgent, setSelectedAgent] = useState(null);
    const [agentPlans, setAgentPlans] = useState([]);
    const [agentLogs, setAgentLogs] = useState([]);
    const [modalLoading, setModalLoading] = useState(false);
    const [modalTab, setModalTab] = useState("Plans");

    // Nested Drill-down States
    const [selectedPlan, setSelectedPlan] = useState(null);
    const [selectedVisit, setSelectedVisit] = useState(null);

    // Filter States
    const [filterEmployees, setFilterEmployees] = useState([]);
    const [tempEmployeeIds, setTempEmployeeIds] = useState([]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const agentRes = await axios.get("/api/employees/details/allemployees", { withCredentials: true });
            const allEmployees = Array.isArray(agentRes.data) ? agentRes.data : [];
            const deliveryAgents = allEmployees.filter(emp =>
                emp.role && (emp.role.toLowerCase().includes("delivery") || emp.role.toLowerCase().includes("driver"))
            );
            setAgents(deliveryAgents);
        } catch (error) {
            console.error("Error fetching delivery data:", error);
            showErrorToast("Failed to fetch records.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const fetchAgentDetails = async (agentId) => {
        setModalLoading(true);
        try {
            // Fetch Plans
            const planRes = await axios.get(`/api/deliveryplans/get?assigned_agent=${agentId}`, { withCredentials: true });
            setAgentPlans(Array.isArray(planRes.data) ? planRes.data : []);

            // Fetch Visit Logs
            const logRes = await axios.get(`/api/delivery-plan-visits/visits?agent_id=${agentId}`, { withCredentials: true });
            setAgentLogs(Array.isArray(logRes.data) ? logRes.data : []);
        } catch (error) {
            console.error("Error fetching agent drill-down details:", error);
        } finally {
            setModalLoading(false);
        }
    };

    const handleViewAgent = (agent) => {
        const id = agent.id || agent.employee_id;
        setSelectedAgent(agent);
        setModalTab("Plans"); // Reset modal tab
        fetchAgentDetails(id);
    };

    const handleExportPDF = () => {
        try {
            const doc = new jsPDF();
            doc.text(`Delivery Agent List`, 14, 15);
            const columns = ["S.No", "Emp ID", "Name", "Mobile", "Role"];
            const rows = filteredData.map((r, i) => [i + 1, r.id || r.employee_id, r.name, r.mobile || "-", r.role]);
            autoTable(doc, { head: [columns], body: rows, startY: 20 });
            doc.save(`Delivery_Agents_${new Date().toISOString().split('T')[0]}.pdf`);
            showSuccessToast("PDF exported successfully!");
        } catch (error) {
            showErrorToast("Failed to export.");
        }
    };

    const handleExportExcel = () => {
        try {
            const worksheet = XLSX.utils.json_to_sheet(filteredData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Agents");
            XLSX.writeFile(workbook, `Delivery_Agents_${new Date().toISOString().split('T')[0]}.xlsx`);
            showSuccessToast("Excel exported successfully!");
        } catch (error) {
            showErrorToast("Failed to export.");
        }
    };

    const agentColumns = [
        { name: "S.No", selector: (row, index) => index + 1, width: "70px" },
        {
            name: "Agent Info",
            grow: 2,
            cell: (row) => (
                <div className="d-flex align-items-center py-2">
                    <div className="avatar avatar-md me-3">
                        <div className="avatar-title rounded-circle bg-soft-primary text-primary fs-5" style={{ width: '40px', height: '40px' }}>
                            {row.name?.charAt(0)}
                        </div>
                    </div>
                    <div className="d-flex flex-column">
                        <span className="fw-bold text-dark">{row.name}</span>
                        <span className="text-muted small">ID: {row.id || row.employee_id}</span>
                    </div>
                </div>
            )
        },
        {
            name: "Role",
            selector: row => row.role,
            sortable: true,
            cell: (row) => (
                <span className="badge bg-soft-info text-info rounded-pill px-3 py-1 border-0">
                    {row.role || "Delivery Agent"}
                </span>
            )
        },
        {
            name: "Contact",
            cell: (row) => (
                <div className="d-flex flex-column">
                    <span className="text-dark"><i className="isax isax-call me-1 text-muted small"></i>{row.mobile || row.phone || "N/A"}</span>
                </div>
            )
        },
        {
            name: "Audit Logs",
            cell: (row) => (
                <button
                    className="btn btn-soft-primary btn-sm rounded-pill d-flex align-items-center px-3"
                    onClick={() => handleViewAgent(row)}
                    data-bs-toggle="modal"
                    data-bs-target="#agentDetailsModal"
                >
                    <i className="isax isax-eye me-2"></i>
                    <span>View Activity</span>
                </button>
            ),
            width: "160px"
        }
    ];

    const filteredData = useMemo(() => {
        let source = agents;
        const term = searchTerm.toLowerCase();
        if (term) {
            source = source.filter(a => (
                a.name?.toLowerCase().includes(term) ||
                (a.id || a.employee_id)?.toLowerCase().includes(term)
            ));
        }
        if (filterEmployees.length > 0) {
            source = source.filter(a => filterEmployees.includes(a.id || a.employee_id));
        }
        return source;
    }, [agents, searchTerm, filterEmployees]);

    const customStyles = {
        table: { style: { border: "none", borderRadius: "12px", backgroundColor: "#fff", boxShadow: "0 6px 16px rgba(15, 23, 42, 0.08)" } },
        headCells: { style: { backgroundColor: "#f8fafc", color: "#64748b", fontWeight: "700", fontSize: "12px", textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: "1px solid #f1f5f9", paddingTop: "12px", paddingBottom: "12px" } },
        rows: { style: { borderBottom: "1px solid #f8fafc", fontSize: "14px", minHeight: "64px", '&:hover': { backgroundColor: '#fcfcfd' } } },
        pagination: { style: { borderTop: "1px solid #f1f5f9", backgroundColor: "#fff", padding: "12px" } },
    };

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                {/* Stats Row */}
                <div className="row g-3 mb-4">
                    <div className="col-md-4">
                        <div className="card border-0 shadow-sm bg-primary text-white p-3 rounded-4">
                            <div className="d-flex align-items-center">
                                <div className="rounded-circle bg-white bg-opacity-25 p-3 me-3">
                                    <i className="isax isax-profile-2user fs-3"></i>
                                </div>
                                <div>
                                    <h3 className="mb-0 fw-bold">{agents.length}</h3>
                                    <span className="small opacity-75">Active Agents</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-4">
                        <div className="card border-0 shadow-sm bg-info text-white p-3 rounded-4">
                            <div className="d-flex align-items-center">
                                <div className="rounded-circle bg-white bg-opacity-25 p-3 me-3">
                                    <i className="isax isax-routing fs-3"></i>
                                </div>
                                <div>
                                    <h3 className="mb-0 fw-bold">{filteredData.length}</h3>
                                    <span className="small opacity-75">Showing in Filter</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-4">
                        <div className="card border-0 shadow-sm bg-success text-white p-3 rounded-4">
                            <div className="d-flex align-items-center">
                                <div className="rounded-circle bg-white bg-opacity-25 p-3 me-3">
                                    <i className="isax isax-calendar-tick fs-3"></i>
                                </div>
                                <div>
                                    <h3 className="mb-0 fw-bold">{new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</h3>
                                    <span className="small opacity-75">Attendance Ledger</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
                    <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between">
                        <div className="d-flex align-items-center">
                            <div className="bg-soft-primary p-2 rounded-3 me-3">
                                <i className="isax isax-truck-fast text-primary fs-4"></i>
                            </div>
                            <h5 className="mb-0 fw-bold">Delivery Workforce Ledger</h5>
                        </div>
                        <button onClick={fetchData} className="btn btn-primary btn-sm rounded-pill px-4 d-flex align-items-center shadow-sm">
                            <i className="isax isax-refresh me-2"></i> Sync Lifecycle
                        </button>
                    </div>
                    <div className="card-body">
                        {/* Control Row */}
                        <div className="mb-4">
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <div className="d-flex align-items-center gap-2">
                                        <div className="position-relative flex-grow-1">
                                            <input
                                                type="text"
                                                className="form-control ps-5 rounded-pill border-light py-2 shadow-none"
                                                placeholder="Search by Agent Name or ID..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                            <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                                        </div>
                                        <button className="btn btn-outline-light border-light text-dark rounded-pill px-3 d-flex align-items-center" data-bs-toggle="offcanvas" data-bs-target="#delFilter">
                                            <i className="isax isax-filter me-2 text-primary"></i> Filter
                                        </button>
                                    </div>
                                </div>
                                <div className="col-md-6 text-md-end">
                                    <div className="d-flex align-items-center justify-content-md-end gap-2">
                                        <button onClick={handleExportPDF} className="btn btn-soft-danger rounded-pill px-3 btn-sm d-flex align-items-center border-0">
                                            <i className="isax isax-document me-2"></i> PDF
                                        </button>
                                        <button onClick={handleExportExcel} className="btn btn-soft-success rounded-pill px-3 btn-sm d-flex align-items-center border-0">
                                            <i className="isax isax-document-text me-2"></i> Excel
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Agents Table */}
                        <div className="table-responsive rounded-4">
                            <DataTable
                                columns={agentColumns}
                                data={filteredData}
                                progressPending={loading}
                                pagination
                                highlightOnHover
                                responsive
                                noDataComponent={<div className="text-center py-5"><img src="/assets/img/icons/empty-box.svg" width="60" className="opacity-25 mb-3" alt="Empty" /><p className="text-muted">No Delivery Agents Found</p></div>}
                                customStyles={customStyles}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal: Agent Master Drill-down */}
            <div className="modal fade" id="agentDetailsModal" tabIndex="-1">
                <div className="modal-dialog modal-xl modal-dialog-centered">
                    <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden">
                        <div className="modal-header border-bottom bg-white px-4 py-4">
                            <div className="d-flex align-items-center w-100">
                                <div className="avatar avatar-xl me-4">
                                    <div className="avatar-title rounded-circle bg-soft-primary text-primary fs-3 shadow-sm border border-white border-2" style={{ width: '64px', height: '64px' }}>
                                        {selectedAgent?.name?.charAt(0)}
                                    </div>
                                </div>
                                <div className="flex-grow-1">
                                    <div className="d-flex align-items-center justify-content-between">
                                        <div>
                                            <h4 className="fw-bold mb-1 text-dark">{selectedAgent?.name}</h4>
                                            <div className="d-flex align-items-center flex-wrap gap-2">
                                                <span className="badge bg-soft-primary text-primary border-0 rounded-pill px-3">ID: {selectedAgent?.id || selectedAgent?.employee_id}</span>
                                                <span className="text-muted small"><i className="isax isax-call me-1"></i>{selectedAgent?.mobile}</span>
                                            </div>
                                        </div>
                                        <button type="button" className="btn-close shadow-none" data-bs-dismiss="modal"></button>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="modal-body p-0 bg-light-soft">
                            {/* Inner Tabs Navigation */}
                            <div className="bg-white px-4 pt-1 shadow-sm">
                                <ul className="nav nav-tabs nav-tabs-bottom border-0 mb-0">
                                    <li className="nav-item">
                                        <button
                                            className={`nav-link border-0 px-4 py-3 fw-bold rounded-0 ${modalTab === "Plans" ? "active text-primary border-bottom border-primary border-3" : "text-muted opacity-75"}`}
                                            onClick={() => setModalTab("Plans")}
                                            style={{ backgroundColor: 'transparent' }}
                                        >
                                            <i className="isax isax-routing me-2"></i> Assigned Plans
                                        </button>
                                    </li>
                                    <li className="nav-item">
                                        <button
                                            className={`nav-link border-0 px-4 py-3 fw-bold rounded-0 ${modalTab === "History" ? "active text-primary border-bottom border-primary border-3" : "text-muted opacity-75"}`}
                                            onClick={() => setModalTab("History")}
                                            style={{ backgroundColor: 'transparent' }}
                                        >
                                            <i className="isax isax-calendar-tick me-2"></i> Field Visit History
                                        </button>
                                    </li>
                                </ul>
                            </div>

                            <div className="drill-down-content p-4" style={{ minHeight: '450px' }}>
                                {modalLoading ? (
                                    <div className="text-center py-5 mt-5">
                                        <div className="spinner-border text-primary spinner-border-sm mb-3"></div>
                                        <h6 className="text-muted fw-normal">Synchronizing Agent Records...</h6>
                                    </div>
                                ) : (
                                    <>
                                        {modalTab === "Plans" ? (
                                            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
                                                <div className="table-responsive">
                                                    <table className="table table-hover align-middle mb-0">
                                                        <thead className="bg-light">
                                                            <tr>
                                                                <th className="px-4 py-3 text-uppercase small fw-bold text-muted">Plan ID</th>
                                                                <th className="py-3 text-uppercase small fw-bold text-muted">Execution Date</th>
                                                                <th className="py-3 text-uppercase small fw-bold text-muted">Target Area</th>
                                                                <th className="py-3 text-uppercase small fw-bold text-muted text-center">Orders</th>
                                                                <th className="py-3 text-uppercase small fw-bold text-muted">Status</th>
                                                                <th className="text-end px-4">Action</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {agentPlans.length > 0 ? agentPlans.map(p => (
                                                                <tr key={p.id}>
                                                                    <td className="px-4 fw-bold text-primary">{p.plan_id}</td>
                                                                    <td>{new Date(p.date).toLocaleDateString()}</td>
                                                                    <td><span className="text-dark fw-semibold">{p.area_zone}</span></td>
                                                                    <td className="text-center"><span className="badge bg-soft-secondary text-secondary rounded-circle" style={{ width: '28px', height: '28px', lineHeight: '18px' }}>{p.orders_count}</span></td>
                                                                    <td>
                                                                        <span className={`badge border-0 px-3 py-1 rounded-pill ${p.status === 'Completed' ? 'bg-soft-success text-success' : 'bg-soft-warning text-warning'}`}>
                                                                            {p.status}
                                                                        </span>
                                                                    </td>
                                                                    <td className="text-end px-4">
                                                                        <button className="btn btn-soft-primary btn-sm rounded-circle p-2" onClick={() => setSelectedPlan(p)} data-bs-toggle="modal" data-bs-target="#planDetailsModal">
                                                                            <i className="isax isax-eye fs-6"></i>
                                                                        </button>
                                                                    </td>
                                                                </tr>
                                                            )) : (
                                                                <tr><td colSpan="6" className="text-center py-5"><img src="/assets/img/icons/empty-box.svg" width="40" className="opacity-25 mb-3" alt="Empty" /><p className="text-muted mb-0">No Plan Assignments Found</p></td></tr>
                                                            )}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
                                                <div className="table-responsive">
                                                    <table className="table table-hover align-middle mb-0">
                                                        <thead className="bg-light">
                                                            <tr>
                                                                <th className="px-4 py-3 text-uppercase small fw-bold text-muted">Timeline</th>
                                                                <th className="py-3 text-uppercase small fw-bold text-muted">Shop / Destination</th>
                                                                <th className="py-3 text-uppercase small fw-bold text-muted">Order UID</th>
                                                                <th className="py-3 text-uppercase small fw-bold text-muted">Status</th>
                                                                <th className="py-3 text-uppercase small fw-bold text-muted">GPS/Proof</th>
                                                                <th className="text-end px-4">Audit</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {agentLogs.length > 0 ? agentLogs.map(l => (
                                                                <tr key={l.id}>
                                                                    <td className="px-4">
                                                                        <div className="d-flex flex-column">
                                                                            <span className="fw-bold text-dark">{new Date(l.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                                            <span className="text-muted small">{new Date(l.check_in_time).toLocaleDateString()}</span>
                                                                        </div>
                                                                    </td>
                                                                    <td><span className="fw-semibold">{l.shop_name}</span></td>
                                                                    <td><span className="badge bg-light text-dark border">{l.order_uid}</span></td>
                                                                    <td>
                                                                        <span className={`badge border-0 px-3 py-1 rounded-pill ${l.status === 'COMPLETED' ? 'bg-soft-success text-success' : 'bg-soft-primary text-primary'}`}>
                                                                            {l.status}
                                                                        </span>
                                                                    </td>
                                                                    <td>
                                                                        <div className="d-flex align-items-center gap-2">
                                                                            <span className="small text-muted"><i className="isax isax-battery-medium me-1"></i>{l.battery_percent}%</span>
                                                                        </div>
                                                                    </td>
                                                                    <td className="text-end px-4">
                                                                        <button className="btn btn-soft-primary btn-sm rounded-circle p-2" onClick={() => setSelectedVisit(l)} data-bs-toggle="modal" data-bs-target="#visitDetailsModal">
                                                                            <i className="isax isax-search-status fs-6"></i>
                                                                        </button>
                                                                    </td>
                                                                </tr>
                                                            )) : (
                                                                <tr><td colSpan="6" className="text-center py-5"><img src="/assets/img/icons/empty-box.svg" width="40" className="opacity-25 mb-3" alt="Empty" /><p className="text-muted mb-0">No Field Visits Recorded Yet</p></td></tr>
                                                            )}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                        <div className="modal-footer border-0 bg-light p-3">
                            <button type="button" className="btn btn-secondary rounded-pill px-4 btn-sm" data-bs-dismiss="modal">Close Profile</button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal: Nested Plan Orders (Enhanced) */}
            <div className="modal fade" id="planDetailsModal" tabIndex="-1">
                <div className="modal-dialog modal-lg modal-dialog-centered">
                    <div className="modal-content border-0 rounded-4 shadow-lg">
                        <div className="modal-header border-bottom bg-primary text-white py-3 rounded-top-4">
                            <h5 className="modal-title fw-bold">Plan Payload: {selectedPlan?.plan_id}</h5>
                            <button type="button" className="btn-close btn-close-white shadow-none" data-bs-dismiss="modal" data-bs-toggle="modal" data-bs-target="#agentDetailsModal"></button>
                        </div>
                        <div className="modal-body p-0">
                            <div className="bg-light-soft p-3 border-bottom d-flex justify-content-between align-items-center">
                                <span className="small text-muted"><i className="isax isax-location me-1"></i> {selectedPlan?.area_zone}</span>
                                <span className="small text-muted"><i className="isax isax-calendar me-1"></i> {new Date(selectedPlan?.date).toDateString()}</span>
                            </div>
                            <div className="table-responsive">
                                <table className="table table-hover align-middle mb-0">
                                    <thead className="bg-light">
                                        <tr>
                                            <th className="px-4 py-3 small fw-bold text-muted text-uppercase">Order UID</th>
                                            <th className="py-3 small fw-bold text-muted text-uppercase">Shop / Client</th>
                                            <th className="py-3 small fw-bold text-muted text-uppercase">Status</th>
                                            <th className="text-end px-4 py-3 small fw-bold text-muted text-uppercase">Billing Amt</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {selectedPlan?.orders?.map(o => (
                                            <tr key={o.id}>
                                                <td className="px-4 fw-bold text-dark">{o.order_uid}</td>
                                                <td><div className="d-flex flex-column"><span className="fw-semibold text-primary">{o.shop_name || "Direct Sale"}</span><span className="small text-muted">{o.customer_name}</span></div></td>
                                                <td><span className="badge bg-soft-info text-info border-0 rounded-pill px-2">{o.delivery_status || 'Planned'}</span></td>
                                                <td className="text-end px-4 fw-bold">₹{Number(o.total).toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <div className="modal-footer border-0 p-3">
                            <button type="button" className="btn btn-soft-primary rounded-pill w-100 fw-bold py-2 shadow-none" data-bs-dismiss="modal" data-bs-toggle="modal" data-bs-target="#agentDetailsModal">Back to Agent Profile</button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal: Nested Visit Details (Enhanced) */}
            <div className="modal fade" id="visitDetailsModal" tabIndex="-1">
                <div className="modal-dialog modal-md modal-dialog-centered">
                    <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden">
                        <div className="modal-header border-bottom bg-dark text-white py-3 rounded-top-4">
                            <h5 className="modal-title fw-bold">Audit Proof: {selectedVisit?.order_uid}</h5>
                            <button type="button" className="btn-close btn-close-white shadow-none" data-bs-dismiss="modal" data-bs-toggle="modal" data-bs-target="#agentDetailsModal"></button>
                        </div>
                        <div className="modal-body p-4 bg-white">
                            <div className="text-center mb-4">
                                <div className="d-inline-block position-relative">
                                    {selectedVisit?.check_in_pic ? (
                                        <img
                                            src={`/uploads/visits/${selectedVisit.check_in_pic}`}
                                            className="rounded-4 shadow border border-3 border-white"
                                            style={{ width: '200px', height: '200px', objectFit: 'cover' }}
                                            alt="Proof"
                                            onError={(e) => e.target.src = "/assets/img/profiles/avatar-01.jpg"}
                                        />
                                    ) : (
                                        <div className="bg-light rounded-4 d-flex align-items-center justify-content-center border-dashed" style={{ width: '200px', height: '200px' }}>
                                            <i className="isax isax-camera fs-1 text-muted opacity-25"></i>
                                        </div>
                                    )}
                                    <div className="position-absolute bottom-0 end-0 mb-n2 me-n2 bg-success text-white px-3 py-1 rounded-pill small fw-bold shadow">Live Proof</div>
                                </div>
                                <h5 className="fw-bold mt-4 mb-1 text-dark">{selectedVisit?.shop_name}</h5>
                                <p className="text-muted small">Verified via Agent App</p>
                            </div>

                            <div className="bg-light rounded-4 p-4 row g-3 text-center mb-4 shadow-inner">
                                <div className="col-6 border-end">
                                    <label className="text-muted small d-block mb-1 text-uppercase fw-bold" style={{ fontSize: '10px' }}>Check-in</label>
                                    <span className="fw-bold text-dark"><i className="isax isax-import me-1 text-success"></i> {new Date(selectedVisit?.check_in_time).toLocaleTimeString()}</span>
                                </div>
                                <div className="col-6">
                                    <label className="text-muted small d-block mb-1 text-uppercase fw-bold" style={{ fontSize: '10px' }}>Battery %</label>
                                    <span className="fw-bold text-dark"><i className="isax isax-battery-medium me-1 text-primary"></i> {selectedVisit?.battery_percent}%</span>
                                </div>
                            </div>

                            <a
                                href={`https://www.google.com/maps?q=${selectedVisit?.latitude},${selectedVisit?.longitude}`}
                                target="_blank" rel="noreferrer"
                                className="btn btn-primary w-100 rounded-pill py-3 fw-bold shadow-sm d-flex align-items-center justify-content-center"
                            >
                                <i className="isax isax-location me-2 fs-5"></i> View GPS Fingerprint
                            </a>
                        </div>
                        <div className="modal-footer bg-light border-0 py-3">
                            <button type="button" className="btn btn-secondary w-100 rounded-pill py-2" data-bs-dismiss="modal" data-bs-toggle="modal" data-bs-target="#agentDetailsModal">Back to Agent Ledger</button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filter Canvas (Enhanced) */}
            <div className="offcanvas offcanvas-offset offcanvas-end border-0 shadow-lg" tabIndex="-1" id="delFilter" style={{ width: '400px' }}>
                <div className="offcanvas-header bg-white border-bottom py-4">
                    <div className="d-flex align-items-center justify-content-between w-100">
                        <div className="d-flex align-items-center">
                            <div className="bg-soft-primary p-2 rounded-3 me-3">
                                <i className="isax isax-filter text-primary fs-4"></i>
                            </div>
                            <h5 className="offcanvas-title fw-bold">Refine Workforce</h5>
                        </div>
                        <button type="button" className="btn-close custom-btn-close shadow-none" data-bs-dismiss="offcanvas"></button>
                    </div>
                </div>
                <div className="offcanvas-body p-4 bg-light-soft">
                    <div className="mb-4">
                        <label className="form-label small fw-bold text-uppercase text-muted mb-3" style={{ letterSpacing: '1px', fontSize: '11px' }}>Filter by Agent Identity</label>
                        <Select
                            isMulti
                            options={agents.map(a => ({ value: a.id || a.employee_id, label: a.name }))}
                            onChange={(s) => setTempEmployeeIds(s ? s.map(opt => opt.value) : [])}
                            placeholder="Select specific agents..."
                            classNamePrefix="select"
                            styles={{
                                control: (base) => ({ ...base, borderRadius: '12px', padding: '5px', border: '1px solid #e2e8f0', boxShadow: 'none' }),
                                multiValue: (base) => ({ ...base, borderRadius: '8px', backgroundColor: '#e0e7ff', color: '#4338ca' })
                            }}
                        />
                    </div>

                    <div className="alert alert-soft-primary border-0 rounded-4 p-3 small d-flex mb-5">
                        <i className="isax isax-info-circle fs-5 me-2 mt-1"></i>
                        <span>Apply filters to narrow down the attendance ledger for specific delivery teams or individual drivers.</span>
                    </div>

                    <div className="position-absolute bottom-0 start-0 w-100 p-4 bg-white border-top">
                        <div className="row g-2">
                            <div className="col-6"><button className="btn btn-outline-light text-dark w-100 rounded-pill py-2 fw-bold border-light" onClick={() => { setFilterEmployees([]); setTempEmployeeIds([]); }}>Reset All</button></div>
                            <div className="col-6"><button className="btn btn-primary w-100 rounded-pill py-2 fw-bold shadow-sm" onClick={() => { setFilterEmployees(tempEmployeeIds); window.bootstrap.Offcanvas.getInstance(document.getElementById('delFilter')).hide(); }}>Apply Filters</button></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DeliveryAttendance;
