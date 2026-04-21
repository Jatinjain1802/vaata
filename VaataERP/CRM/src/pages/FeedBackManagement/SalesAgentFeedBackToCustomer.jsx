import React, { useState, useEffect } from 'react';
import axios from 'axios';
import DataTable from 'react-data-table-component';
import { showSuccessToast, showErrorToast } from '../../utils/customToast';

const SalesAgentFeedBackToCustomer = () => {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Filter states (temp for offcanvas, applied for actual filtering)
  const [tempAgentFilter, setTempAgentFilter] = useState('');
  const [tempShopFilter, setTempShopFilter] = useState('');
  const [tempStartDate, setTempStartDate] = useState('');
  const [tempEndDate, setTempEndDate] = useState('');

  const [appliedAgentFilter, setAppliedAgentFilter] = useState('');
  const [appliedShopFilter, setAppliedShopFilter] = useState('');
  const [appliedStartDate, setAppliedStartDate] = useState('');
  const [appliedEndDate, setAppliedEndDate] = useState('');

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const fetchFeedbacks = async () => {
    try {
      setLoading(true);
      // Updated endpoint based on routes
      const response = await axios.get('http://localhost:7000/api/shop-feedback/all', { withCredentials: true });
      setFeedbacks(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching shop feedbacks:', error);
      showErrorToast('Failed to fetch feedbacks');
      setLoading(false);
    }
  };

  const handleSearch = (e) => setSearchTerm(e.target.value);

  // Handle filter submit
  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setAppliedAgentFilter(tempAgentFilter);
    setAppliedShopFilter(tempShopFilter);
    setAppliedStartDate(tempStartDate);
    setAppliedEndDate(tempEndDate);

    // Close offcanvas
    const offcanvasEl = document.getElementById('filterOffcanvas');
    if (offcanvasEl) {
      const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl) || new window.bootstrap.Offcanvas(offcanvasEl);
      bsOffcanvas?.hide();
    }
  };

  // Handle filter reset
  const handleFilterReset = () => {
    setTempAgentFilter('');
    setTempShopFilter('');
    setTempStartDate('');
    setTempEndDate('');
    setAppliedAgentFilter('');
    setAppliedShopFilter('');
    setAppliedStartDate('');
    setAppliedEndDate('');
  };

  const filteredFeedbacks = feedbacks.filter((feedback) => {
    // Search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = (
        (feedback.employee_name && feedback.employee_name.toLowerCase().includes(searchLower)) ||
        (feedback.employee_code && feedback.employee_code.toLowerCase().includes(searchLower)) ||
        (feedback.shop_name && feedback.shop_name.toLowerCase().includes(searchLower)) ||
        (feedback.shop_code && feedback.shop_code.toString().toLowerCase().includes(searchLower)) ||
        (feedback.employee_id && feedback.employee_id.toString().toLowerCase().includes(searchLower)) ||
        (feedback.shop_id && feedback.shop_id.toString().toLowerCase().includes(searchLower)) ||
        (feedback.comments && feedback.comments.toLowerCase().includes(searchLower))
      );
      if (!matchesSearch) return false;
    }

    // Agent filter
    if (appliedAgentFilter) {
      const agentLower = appliedAgentFilter.toLowerCase();
      const matchesAgent = (
        (feedback.employee_name && feedback.employee_name.toLowerCase().includes(agentLower)) ||
        (feedback.employee_code && feedback.employee_code.toLowerCase().includes(agentLower)) ||
        (feedback.employee_id && feedback.employee_id.toString().toLowerCase().includes(agentLower))
      );
      if (!matchesAgent) return false;
    }

    // Shop filter
    if (appliedShopFilter) {
      const shopLower = appliedShopFilter.toLowerCase();
      const matchesShop = (
        (feedback.shop_name && feedback.shop_name.toLowerCase().includes(shopLower)) ||
        (feedback.shop_code && feedback.shop_code.toString().toLowerCase().includes(shopLower)) ||
        (feedback.shop_id && feedback.shop_id.toString().toLowerCase().includes(shopLower))
      );
      if (!matchesShop) return false;
    }

    // Date range filter
    if (appliedStartDate || appliedEndDate) {
      const feedbackDate = new Date(feedback.created_at);
      if (appliedStartDate) {
        const startDate = new Date(appliedStartDate);
        if (feedbackDate < startDate) return false;
      }
      if (appliedEndDate) {
        const endDate = new Date(appliedEndDate);
        endDate.setHours(23, 59, 59, 999); // Include the entire end date
        if (feedbackDate > endDate) return false;
      }
    }

    return true;
  });

  // Helper to calculate average
  const calculateAverage = (scores) => {
    const validScores = scores.filter(s => s !== null && s !== undefined).map(Number);
    if (validScores.length === 0) return 0;
    const sum = validScores.reduce((a, b) => a + b, 0);
    return (sum / validScores.length).toFixed(1);
  };

  // Helper to determine score badge class
  const getScoreBadge = (score) => {
    const val = Number(score);
    if (!val) return <span className="badge bg-light text-muted">N/A</span>;
    if (val >= 4) return <span className="badge bg-soft-success text-success" style={{ fontSize: '11px', padding: '5px 8px' }}>{val} <i className="isax isax-star1 ms-1" style={{ fontSize: '9px' }}></i></span>;
    if (val >= 3) return <span className="badge bg-soft-warning text-warning" style={{ fontSize: '11px', padding: '5px 8px' }}>{val} <i className="isax isax-star1 ms-1" style={{ fontSize: '9px' }}></i></span>;
    return <span className="badge bg-soft-danger text-danger" style={{ fontSize: '11px', padding: '5px 8px' }}>{val} <i className="isax isax-star1 ms-1" style={{ fontSize: '9px' }}></i></span>;
  };

  const columns = [
    {
      name: 'S.No',
      selector: (row, index) => index + 1,
      width: '80px',
      sortable: false,
      style: { color: '#6c757d', fontWeight: 500 }
    },
    {
      name: 'Sales Agent',
      selector: (row) => row.employee_name || 'N/A',
      cell: (row) => (
        <div className="d-flex flex-column py-2">
          <span className="fw-bold text-dark text-truncate" style={{ fontSize: '13px', maxWidth: '180px' }} title={row.employee_name}>{row.employee_name || 'Unknown Agent'}</span>
          <span className="text-muted small" style={{ fontSize: '10px' }}>{row.employee_code || row.employee_id}</span>
        </div>
      ),
      sortable: true,
      width: '150px',
    },
    {
      name: 'Shop Name',
      selector: (row) => row.shop_name || 'N/A',
      cell: (row) => (
        <div className="d-flex flex-column py-2">
          <span className="fw-bold text-dark text-truncate" style={{ fontSize: '13px', maxWidth: '180px' }} title={row.shop_name}>{row.shop_name || 'Unknown Shop'}</span>
        </div>
      ),
      sortable: true,
      width: '150px',
    },
    {
      name: 'Qty Sold',
      selector: (row) => row.quantity_sold || '-',
      sortable: true,
      width: '150px',
      cell: (row) => <span className="fw-bold text-dark">{row.quantity_sold || '-'}</span>
    },
    // Detailed Shop Ratings
    {
      name: 'Purch. Freq',
      selector: (row) => row.purchase_frequency_score,
      sortable: true,
      width: '150px',
      center: true,
      cell: (row) => getScoreBadge(row.purchase_frequency_score)
    },
    {
      name: 'Mkt Upkeep',
      selector: (row) => row.marketing_upkeep_score,
      sortable: true,
      width: '150px',
      center: true,
      cell: (row) => getScoreBadge(row.marketing_upkeep_score)
    },
    {
      name: 'Sales Effort',
      selector: (row) => row.sales_effort_score,
      sortable: true,
      width: '150px',
      center: true,
      cell: (row) => getScoreBadge(row.sales_effort_score)
    },
    // Detailed Area Ratings
    {
      name: 'Conv. Rate',
      selector: (row) => row.conversion_rate_score,
      sortable: true,
      width: '150px',
      center: true,
      cell: (row) => getScoreBadge(row.conversion_rate_score)
    },
    {
      name: 'Order Freq',
      selector: (row) => row.ordering_frequency_score,
      sortable: true,
      width: '150px',
      center: true,
      cell: (row) => getScoreBadge(row.ordering_frequency_score)
    },
    {
      name: 'Repeat Order',
      selector: (row) => row.repeat_order_score,
      sortable: true,
      width: '150px',
      center: true,
      cell: (row) => getScoreBadge(row.repeat_order_score)
    },
    {
      name: 'Price Sens.',
      selector: (row) => row.price_sensitivity_score,
      sortable: true,
      width: '150px',
      center: true,
      cell: (row) => getScoreBadge(row.price_sensitivity_score)
    },
    {
      name: 'Comments',
      selector: (row) => row.comments || '-',
      sortable: false,
      wrap: true,
      width: '150px',
      cell: (row) => <span className="text-secondary fst-italic" style={{ fontSize: '12px' }}>{row.comments || '-'}</span>
    },
    {
      name: 'Date',
      selector: (row) => row.created_at,
      sortable: true,
      cell: (row) => (
        <div className="d-flex flex-column">
          <span className="fw-bold text-dark" style={{ fontSize: '12px' }}>{new Date(row.created_at).toLocaleDateString()}</span>
          <span className="text-muted" style={{ fontSize: '10px' }}>{new Date(row.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      ),
      width: '150px',
    },
  ];

  const customStyles = {
    table: { style: { border: "1px solid #e5e7eb", borderRadius: "4px", backgroundColor: "#fff" } },
    headCells: { style: { backgroundColor: "#f9fafb", color: "#111827", fontWeight: "600", fontSize: "14px", borderBottom: "1px solid #e5e7eb", paddingTop: "4px", paddingBottom: "4px", lineHeight: "1.2" } },
    rows: { style: { borderBottom: "1px solid #f1f1f1", fontSize: "14px", "&:hover": { backgroundColor: "#f9fafb", minHeight: "35px" } } },
    cells: { style: { paddingTop: "12px", paddingBottom: "12px" } },
    pagination: { style: { borderTop: "1px solid #e5e7eb", backgroundColor: "#fff", padding: "10px" } },
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0">Sales Agent Feedback To Customer</h5>
          </div>
          <div className="card-body">
            <div className="mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div className="d-flex gap-2">
                <div className="position-relative">
                  <input
                    type="text"
                    className="form-control ps-5"
                    placeholder="Search feedback..."
                    value={searchTerm}
                    onChange={handleSearch}
                  />
                  <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                </div>
                <button
                  className="btn btn-outline-primary d-flex align-items-center gap-2"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#filterOffcanvas"
                >
                  <i className="isax isax-filter"></i>
                  <span>Filter</span>
                </button>
              </div>
            </div>
            <DataTable
              columns={columns}
              data={filteredFeedbacks}
              pagination
              highlightOnHover
              progressPending={loading}
              progressComponent={
                <div className="text-center py-4">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <p className="mt-2 text-muted">Loading feedback...</p>
                </div>
              }
              noDataComponent={
                !loading && (
                  <div className="text-center py-4">
                    <p className="text-muted">No feedback found</p>
                  </div>
                )
              }
              customStyles={customStyles}
            />

            {/* Filter Offcanvas */}
            <div
              className="offcanvas offcanvas-offset offcanvas-end"
              tabIndex="-1"
              id="filterOffcanvas"
            >
              <div className="offcanvas-header d-block pb-0">
                <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
                  <h6 className="offcanvas-title">Filter</h6>
                  <button
                    type="button"
                    className="btn-close custom-btn-close"
                    data-bs-dismiss="offcanvas"
                    aria-label="Close"
                  >
                    <i className="fa-solid fa-x"></i>
                  </button>
                </div>
              </div>

              <div className="offcanvas-body pt-3">
                <form onSubmit={handleFilterSubmit}>
                  {/* Filter by Sales Agent */}
                  <div className="mb-3">
                    <label className="form-label">Sales Agent</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Search by agent name or code"
                      value={tempAgentFilter}
                      onChange={(e) => setTempAgentFilter(e.target.value)}
                    />
                  </div>

                  {/* Filter by Shop Name */}
                  <div className="mb-3">
                    <label className="form-label">Shop Name</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Search by shop name"
                      value={tempShopFilter}
                      onChange={(e) => setTempShopFilter(e.target.value)}
                    />
                  </div>

                  {/* Filter by Date Range */}
                  <div className="mb-4">
                    <label className="form-label" style={{ fontWeight: 500 }}>
                      Filter by Date
                    </label>
                    <div className="row g-2">
                      <div className="col-6">
                        <label className="form-label small text-muted mb-1">From Date</label>
                        <input
                          type="date"
                          className="form-control"
                          value={tempStartDate}
                          onChange={(e) => setTempStartDate(e.target.value)}
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label small text-muted mb-1">To Date</label>
                        <input
                          type="date"
                          className="form-control"
                          value={tempEndDate}
                          onChange={(e) => setTempEndDate(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Footer Buttons */}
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
                          type="submit"
                          className="btn btn-primary w-100"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesAgentFeedBackToCustomer;