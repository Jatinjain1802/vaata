import React, { useState, useEffect } from 'react';
import axios from 'axios';
import DataTable from 'react-data-table-component';
import { showSuccessToast, showErrorToast } from '../../utils/customToast';

const CustomerFeedBackForSalesAgent = () => {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const fetchFeedbacks = async () => {
    try {
      setLoading(true);
      const response = await axios.get('http://localhost:7000/api/feedback', { withCredentials: true });
      setFeedbacks(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching feedbacks:', error);
      showErrorToast('Failed to fetch feedbacks');
      setLoading(false);
    }
  };

  const handleSearch = (e) => setSearchTerm(e.target.value);

  const filteredFeedbacks = feedbacks.filter((feedback) => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      (feedback.client_name && feedback.client_name.toLowerCase().includes(searchLower)) ||
      (feedback.client_code && feedback.client_code.toLowerCase().includes(searchLower)) ||
      (feedback.client_id && feedback.client_id.toString().toLowerCase().includes(searchLower)) ||
      (feedback.agent_name && feedback.agent_name.toLowerCase().includes(searchLower)) ||
      (feedback.agent_code && feedback.agent_code.toLowerCase().includes(searchLower)) ||
      (feedback.agent_id && feedback.agent_id.toString().toLowerCase().includes(searchLower)) ||
      (feedback.comment && feedback.comment.toLowerCase().includes(searchLower)) ||
      (feedback.order_uid && feedback.order_uid.toString().toLowerCase().includes(searchLower)) ||
      (feedback.order_id && feedback.order_id.toString().includes(searchLower))
    );
  });

  const columns = [
    {
      name: 'S.No',
      selector: (row, index) => index + 1,
      width: '70px',
      sortable: false,
    },
    {
      name: 'Client Name',
      selector: (row) => row.client_name || 'N/A',
      cell: (row) => (
        <div>
          <div className="fw-bold">{row.client_name || 'Unknown Client'}</div>
          <div className="text-muted small" style={{ fontSize: '11px' }}>{row.client_code || row.client_id}</div>
        </div>
      ),
      sortable: true,
      width: '200px',
    },
    {
      name: 'Agent Name',
      selector: (row) => row.agent_name || 'N/A',
      cell: (row) => (
        <div>
          <div className="fw-bold">{row.agent_name || 'Unknown Agent'}</div>
          <div className="text-muted small" style={{ fontSize: '11px' }}>{row.agent_code || row.agent_id}</div>
        </div>
      ),
      sortable: true,
      width: '200px',
    },
    {
      name: 'Order ID',
      selector: (row) => row.order_uid || row.order_id || 'N/A',
      sortable: true,
      width: '150px',
    },
    {
      name: 'Rating',
      selector: (row) => row.rating,
      sortable: true,
      width: '100px',
      cell: (row) => (
        <span className={`badge ${row.rating >= 4 ? 'bg-success' : row.rating >= 3 ? 'bg-warning' : 'bg-danger'}`}>
          {row.rating} / 5
        </span>
      ),
    },
    {
      name: 'Comment',
      selector: (row) => row.comment || '-',
      sortable: false,
      wrap: true,
    },
    {
      name: 'Date',
      selector: (row) => row.created_at,
      sortable: true,
      cell: (row) => new Date(row.created_at).toLocaleDateString() + ' ' + new Date(row.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      width: '180px',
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
            <h5 className="mb-0">Customer Feedback For Sales Agents</h5>
          </div>
          <div className="card-body">
            <div className="mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerFeedBackForSalesAgent;