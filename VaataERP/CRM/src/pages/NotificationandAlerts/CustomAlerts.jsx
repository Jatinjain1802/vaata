import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import Select from 'react-select';

const CustomAlerts = () => {
    const [employees, setEmployees] = useState([]);
    const [selectedEmployees, setSelectedEmployees] = useState([]);
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [alertHistory, setAlertHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(true);
    const [selectAll, setSelectAll] = useState(false);

    // Fetch employees on mount
    useEffect(() => {
        fetchEmployees();
        fetchAlertHistory();
    }, []);

    const fetchEmployees = async () => {
        try {
            const response = await axios.get('http://localhost:7000/api/employees/get', { withCredentials: true });
            // Filter to only show Sales Agent and Delivery Agent roles
            const filteredEmployees = response.data.filter(emp => {
                const role = (emp.role || '').toLowerCase();
                return role.includes('sales agent') || role.includes('delivery agent');
            });
            const employeeOptions = filteredEmployees.map(emp => ({
                value: emp.id,  // employees table uses 'id' as employee_id (e.g., EMSA005)
                label: `${emp.name} (${emp.role})`,
                name: emp.name,
                role: emp.role
            }));
            setEmployees(employeeOptions);
        } catch (error) {
            console.error('Error fetching employees:', error);
            toast.error('Failed to fetch employees');
        }
    };

    const fetchAlertHistory = async () => {
        try {
            setHistoryLoading(true);
            const response = await axios.get('http://localhost:7000/api/notifications/custom', { withCredentials: true });
            setAlertHistory(response.data);
        } catch (error) {
            console.error('Error fetching alert history:', error);
        } finally {
            setHistoryLoading(false);
        }
    };

    const handleSelectAll = () => {
        if (selectAll) {
            setSelectedEmployees([]);
        } else {
            setSelectedEmployees(employees);
        }
        setSelectAll(!selectAll);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!title.trim()) {
            toast.error('Please enter a notification title');
            return;
        }

        if (!message.trim()) {
            toast.error('Please enter a notification message');
            return;
        }

        if (selectedEmployees.length === 0) {
            toast.error('Please select at least one employee');
            return;
        }

        setLoading(true);
        try {
            const employeeIds = selectedEmployees.map(emp => emp.value);

            const response = await axios.post('http://localhost:7000/api/notifications/custom', {
                title: title.trim(),
                message: message.trim(),
                employee_ids: employeeIds,
                type: 'custom'
            }, { withCredentials: true });

            toast.success(`${response.data.message}`);

            // Reset form
            setTitle('');
            setMessage('');
            setSelectedEmployees([]);
            setSelectAll(false);

            // Refresh history
            fetchAlertHistory();
        } catch (error) {
            console.error('Error sending notification:', error);
            toast.error(error.response?.data?.message || 'Failed to send notification');
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Custom styles for react-select
    const customSelectStyles = {
        control: (base, state) => ({
            ...base,
            minHeight: '45px',
            borderColor: state.isFocused ? '#E06C0E' : '#e5e7eb',
            boxShadow: state.isFocused ? '0 0 0 2px rgba(224, 108, 14, 0.2)' : 'none',
            '&:hover': {
                borderColor: '#E06C0E'
            }
        }),
        option: (base, state) => ({
            ...base,
            backgroundColor: state.isSelected ? '#E06C0E' : state.isFocused ? '#FFF3E8' : 'white',
            color: state.isSelected ? 'white' : '#333',
            cursor: 'pointer',
            '&:active': {
                backgroundColor: '#E06C0E'
            }
        }),
        multiValue: (base) => ({
            ...base,
            backgroundColor: '#FFF3E8',
            borderRadius: '6px'
        }),
        multiValueLabel: (base) => ({
            ...base,
            color: '#E06C0E',
            fontWeight: '500'
        }),
        multiValueRemove: (base) => ({
            ...base,
            color: '#E06C0E',
            '&:hover': {
                backgroundColor: '#E06C0E',
                color: 'white'
            }
        })
    };

    return (
        <div className="page-wrapper">
            <div className="content container-fluid">
                {/* Page Header */}
                <div className="page-header mb-4">
                    <div className="row align-items-center">
                        <div className="col">
                            <h3 className="page-title" style={{ color: '#1a1a2e', fontWeight: '700' }}>
                                <i className="isax isax-notification-bing me-2" style={{ color: '#E06C0E' }}></i>
                                Custom Alerts
                            </h3>
                            <p className="text-muted mb-0">Send push notifications to employees on their mobile app</p>
                        </div>
                    </div>
                </div>

                <div className="row">
                    {/* Send Notification Form */}
                    <div className="col-lg-5">
                        <div className="card shadow-sm" style={{ borderRadius: '16px', border: 'none' }}>
                            <div className="card-header" style={{
                                background: 'linear-gradient(135deg, #E06C0E 0%, #FF8C38 100%)',
                                borderRadius: '16px 16px 0 0',
                                padding: '20px 24px',
                                border: 'none'
                            }}>
                                <h5 className="mb-0 text-white d-flex align-items-center">
                                    <i className="isax isax-send-2 me-2"></i>
                                    Send New Notification
                                </h5>
                            </div>
                            <div className="card-body" style={{ padding: '24px' }}>
                                <form onSubmit={handleSubmit}>
                                    {/* Employee Selection */}
                                    <div className="mb-4">
                                        <label className="form-label fw-semibold" style={{ color: '#374151' }}>
                                            <i className="isax isax-people me-2" style={{ color: '#E06C0E' }}></i>
                                            Select Employees
                                        </label>
                                        <Select
                                            isMulti
                                            options={employees}
                                            value={selectedEmployees}
                                            onChange={(selected) => {
                                                setSelectedEmployees(selected || []);
                                                setSelectAll(selected?.length === employees.length);
                                            }}
                                            styles={customSelectStyles}
                                            placeholder="Search and select employees..."
                                            noOptionsMessage={() => "No employees found"}
                                            className="mb-2"
                                        />
                                        <div className="form-check">
                                            <input
                                                type="checkbox"
                                                className="form-check-input"
                                                id="selectAll"
                                                checked={selectAll}
                                                onChange={handleSelectAll}
                                                style={{ cursor: 'pointer' }}
                                            />
                                            <label
                                                className="form-check-label"
                                                htmlFor="selectAll"
                                                style={{ cursor: 'pointer', color: '#6b7280', fontSize: '14px' }}
                                            >
                                                Select all employees ({employees.length})
                                            </label>
                                        </div>
                                    </div>

                                    {/* Notification Title */}
                                    <div className="mb-4">
                                        <label className="form-label fw-semibold" style={{ color: '#374151' }}>
                                            <i className="isax isax-text me-2" style={{ color: '#E06C0E' }}></i>
                                            Notification Title
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            placeholder="Enter notification title..."
                                            value={title}
                                            onChange={(e) => setTitle(e.target.value)}
                                            style={{
                                                padding: '12px 16px',
                                                borderRadius: '10px',
                                                border: '1px solid #e5e7eb',
                                                fontSize: '15px'
                                            }}
                                            maxLength={100}
                                        />
                                        <small className="text-muted">{title.length}/100 characters</small>
                                    </div>

                                    {/* Notification Message */}
                                    <div className="mb-4">
                                        <label className="form-label fw-semibold" style={{ color: '#374151' }}>
                                            <i className="isax isax-message-text me-2" style={{ color: '#E06C0E' }}></i>
                                            Message
                                        </label>
                                        <textarea
                                            className="form-control"
                                            rows={4}
                                            placeholder="Enter your notification message..."
                                            value={message}
                                            onChange={(e) => setMessage(e.target.value)}
                                            style={{
                                                padding: '12px 16px',
                                                borderRadius: '10px',
                                                border: '1px solid #e5e7eb',
                                                fontSize: '15px',
                                                resize: 'none'
                                            }}
                                            maxLength={500}
                                        />
                                        <small className="text-muted">{message.length}/500 characters</small>
                                    </div>

                                    {/* Preview Section */}
                                    {(title || message) && (
                                        <div className="mb-4 p-3" style={{
                                            background: 'linear-gradient(135deg, #f8f9fa 0%, #fff 100%)',
                                            borderRadius: '12px',
                                            border: '1px dashed #e5e7eb'
                                        }}>
                                            <p className="text-muted mb-2" style={{ fontSize: '12px', fontWeight: '600' }}>
                                                <i className="isax isax-eye me-1"></i> PREVIEW
                                            </p>
                                            <div className="d-flex align-items-start gap-3">
                                                <div
                                                    className="d-flex align-items-center justify-content-center"
                                                    style={{
                                                        width: '40px',
                                                        height: '40px',
                                                        borderRadius: '10px',
                                                        background: 'linear-gradient(135deg, #E06C0E 0%, #FF8C38 100%)',
                                                        flexShrink: 0
                                                    }}
                                                >
                                                    <i className="isax isax-notification text-white"></i>
                                                </div>
                                                <div>
                                                    <h6 className="mb-1" style={{ color: '#1f2937', fontWeight: '600' }}>
                                                        {title || 'Notification Title'}
                                                    </h6>
                                                    <p className="mb-0 text-muted" style={{ fontSize: '14px' }}>
                                                        {message || 'Your notification message will appear here...'}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Submit Button */}
                                    <button
                                        type="submit"
                                        className="btn w-100"
                                        disabled={loading}
                                        style={{
                                            background: loading ? '#ccc' : 'linear-gradient(135deg, #E06C0E 0%, #FF8C38 100%)',
                                            color: 'white',
                                            padding: '14px',
                                            borderRadius: '12px',
                                            fontWeight: '600',
                                            fontSize: '16px',
                                            border: 'none',
                                            transition: 'all 0.3s ease'
                                        }}
                                    >
                                        {loading ? (
                                            <>
                                                <span className="spinner-border spinner-border-sm me-2"></span>
                                                Sending...
                                            </>
                                        ) : (
                                            <>
                                                <i className="isax isax-send-2 me-2"></i>
                                                Send Notification
                                                {selectedEmployees.length > 0 && ` to ${selectedEmployees.length} employee${selectedEmployees.length > 1 ? 's' : ''}`}
                                            </>
                                        )}
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>

                    {/* Alert History */}
                    <div className="col-lg-7">
                        <div className="card shadow-sm" style={{ borderRadius: '16px', border: 'none' }}>
                            <div className="card-header d-flex justify-content-between align-items-center" style={{
                                background: '#f8f9fa',
                                borderRadius: '16px 16px 0 0',
                                padding: '20px 24px',
                                border: 'none'
                            }}>
                                <h5 className="mb-0" style={{ color: '#1f2937', fontWeight: '600' }}>
                                    <i className="isax isax-clock me-2" style={{ color: '#E06C0E' }}></i>
                                    Recent Notifications
                                </h5>
                                <span className="badge" style={{
                                    background: 'linear-gradient(135deg, #E06C0E 0%, #FF8C38 100%)',
                                    padding: '8px 16px',
                                    borderRadius: '20px',
                                    fontSize: '13px'
                                }}>
                                    {alertHistory.length} sent
                                </span>
                            </div>
                            <div className="card-body" style={{ padding: '0', maxHeight: '600px', overflowY: 'auto' }}>
                                {historyLoading ? (
                                    <div className="text-center py-5">
                                        <div className="spinner-border" style={{ color: '#E06C0E' }}></div>
                                        <p className="mt-3 text-muted">Loading history...</p>
                                    </div>
                                ) : alertHistory.length === 0 ? (
                                    <div className="text-center py-5">
                                        <div
                                            className="d-inline-flex align-items-center justify-content-center mb-3"
                                            style={{
                                                width: '80px',
                                                height: '80px',
                                                borderRadius: '50%',
                                                background: '#FFF3E8'
                                            }}
                                        >
                                            <i className="isax isax-notification-bing" style={{ fontSize: '32px', color: '#E06C0E' }}></i>
                                        </div>
                                        <h5 style={{ color: '#6b7280' }}>No notifications sent yet</h5>
                                        <p className="text-muted">Start by sending your first custom notification</p>
                                    </div>
                                ) : (
                                    <div className="list-group list-group-flush">
                                        {alertHistory.map((alert, index) => {
                                            // Parse recipients if it's a string
                                            let recipients = [];
                                            try {
                                                recipients = typeof alert.recipients === 'string'
                                                    ? JSON.parse(alert.recipients)
                                                    : (alert.recipients || []);
                                            } catch (e) {
                                                recipients = [];
                                            }

                                            return (
                                                <div
                                                    key={alert.id || index}
                                                    className="list-group-item border-0 px-4 py-3"
                                                    style={{
                                                        borderBottom: '1px solid #f3f4f6 !important',
                                                        transition: 'background 0.2s ease'
                                                    }}
                                                >
                                                    <div className="d-flex gap-3">
                                                        <div
                                                            className="d-flex align-items-center justify-content-center flex-shrink-0"
                                                            style={{
                                                                width: '45px',
                                                                height: '45px',
                                                                borderRadius: '12px',
                                                                background: 'linear-gradient(135deg, #FFF3E8 0%, #FFECD9 100%)'
                                                            }}
                                                        >
                                                            <i className="isax isax-notification" style={{ color: '#E06C0E', fontSize: '18px' }}></i>
                                                        </div>
                                                        <div className="flex-grow-1">
                                                            <div className="d-flex justify-content-between align-items-start mb-1">
                                                                <h6 className="mb-0" style={{ color: '#1f2937', fontWeight: '600' }}>
                                                                    {alert.title}
                                                                </h6>
                                                                <small className="text-muted" style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
                                                                    {formatDate(alert.created_at)}
                                                                </small>
                                                            </div>
                                                            <p className="mb-2 text-muted" style={{ fontSize: '14px' }}>
                                                                {alert.message}
                                                            </p>
                                                            <div className="d-flex flex-wrap gap-2 align-items-center">
                                                                {/* Sent by badge */}
                                                                <span
                                                                    className="badge"
                                                                    style={{
                                                                        background: '#E3F2FD',
                                                                        color: '#1565C0',
                                                                        padding: '4px 10px',
                                                                        borderRadius: '6px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '500'
                                                                    }}
                                                                >
                                                                    <i className="isax isax-user-tick me-1" style={{ fontSize: '10px' }}></i>
                                                                    Sent by: {alert.sender_name || alert.sent_by}
                                                                </span>

                                                                {/* Recipients count badge */}
                                                                <span
                                                                    className="badge"
                                                                    style={{
                                                                        background: '#E8F5E9',
                                                                        color: '#2E7D32',
                                                                        padding: '4px 10px',
                                                                        borderRadius: '6px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '500'
                                                                    }}
                                                                >
                                                                    <i className="isax isax-people me-1" style={{ fontSize: '10px' }}></i>
                                                                    {alert.recipient_count || recipients.length} recipient{(alert.recipient_count || recipients.length) !== 1 ? 's' : ''}
                                                                </span>

                                                                {/* FCM Stats - only show delivered */}
                                                                {alert.fcm_success_count > 0 && (
                                                                    <span
                                                                        className="badge"
                                                                        style={{
                                                                            background: '#E8F5E9',
                                                                            color: '#2E7D32',
                                                                            padding: '4px 10px',
                                                                            borderRadius: '6px',
                                                                            fontSize: '11px',
                                                                            fontWeight: '500'
                                                                        }}
                                                                    >
                                                                        <i className="isax isax-tick-circle me-1" style={{ fontSize: '10px' }}></i>
                                                                        {alert.fcm_success_count} delivered
                                                                    </span>
                                                                )}
                                                            </div>

                                                            {/* Recipients names */}
                                                            {recipients.length > 0 && (
                                                                <div className="mt-2">
                                                                    <small className="text-muted">
                                                                        <strong>To:</strong>{' '}
                                                                        {recipients.slice(0, 3).map(r => r.name).join(', ')}
                                                                        {recipients.length > 3 && ` +${recipients.length - 3} more`}
                                                                    </small>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CustomAlerts;