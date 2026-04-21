import React, { useState, useEffect, useRef, useMemo } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import usePermission from "../../hooks/usePermission";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

// Helper function to check if agent is online
const isAgentOnline = (agent) => {
  if (!agent) return false;

  const status = (agent.status || "").toLowerCase().trim();
  if (status === "offline" || status === "inactive") {
    return false;
  }

  if (status === "active" || status === "online") {
    return true;
  }

  if (agent.last_updated) {
    const lastUpdated = new Date(agent.last_updated);
    const now = new Date();
    const minutesSinceUpdate = (now - lastUpdated) / (1000 * 60);
    if (minutesSinceUpdate <= 15 && status !== "offline") {
      return true;
    }
  }

  return status !== "offline" && status !== "inactive";
};

const LiveTrackingTable = () => {
  const { canCreate, canUpdate, canDelete } = usePermission("live_tracking");
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [filterRole, setFilterRole] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [socketConnected, setSocketConnected] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [autoRefresh, setAutoRefresh] = useState(true);
  const socketRef = useRef(null);
  const refreshIntervalRef = useRef(null);

  useEffect(() => {
    fetchLiveTrackingData();
    setupSocket();

    // Auto-refresh every 30 seconds if enabled
    if (autoRefresh) {
      refreshIntervalRef.current = setInterval(() => {
        fetchLiveTrackingData();
        setLastRefresh(new Date());
      }, 30000);
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, [autoRefresh]);

  // Optimized online count calculation
  const onlineCount = useMemo(() => {
    return data.filter(agent => isAgentOnline(agent)).length;
  }, [data]);

  const setupSocket = () => {
    const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const socketURL = isDevelopment
      ? 'http://localhost:7000/'
      : `http://localhost:7000`;

    socketRef.current = io(socketURL, {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      transports: ['websocket', 'polling'],
    });

    socketRef.current.on("connect", () => {
      setSocketConnected(true);
    });

    socketRef.current.on("location_updated", (data) => {
      const agentId = data.agent_id || data.employee_id;
      const status = (data.status || "Active").trim();

      setData((prevData) => {
        const agentIndex = prevData.findIndex(d =>
          (d.agent_id === agentId) || (d.id === agentId) || (d.employee_id === agentId)
        );

        if (agentIndex > -1) {
          // Update existing agent
          const updatedData = [...prevData];
          const lat = data.lat || data.latitude;
          const lng = data.lng || data.longitude;

          updatedData[agentIndex] = {
            ...updatedData[agentIndex],
            lat: lat ? parseFloat(lat) : updatedData[agentIndex].lat,
            lng: lng ? parseFloat(lng) : updatedData[agentIndex].lng,
            battery_percentage: data.battery_percentage ?? updatedData[agentIndex].battery_percentage,
            status: status,
            last_updated: data.timestamp || data.last_updated || new Date().toISOString(),
            accuracy: data.accuracy ?? updatedData[agentIndex].accuracy,
            speed: data.speed ?? updatedData[agentIndex].speed,
          };

          // Re-sort after update
          updatedData.sort((a, b) => {
            const aOnline = isAgentOnline(a);
            const bOnline = isAgentOnline(b);
            if (aOnline !== bOnline) return aOnline ? -1 : 1;
            const aTime = a.last_updated ? new Date(a.last_updated).getTime() : 0;
            const bTime = b.last_updated ? new Date(b.last_updated).getTime() : 0;
            return bTime - aTime;
          });

          return updatedData;
        } else {
          // New agent - add to list (both online and offline)
          const lat = data.lat || data.latitude;
          const lng = data.lng || data.longitude;

          const newAgent = {
            id: agentId,
            agent_id: agentId,
            employee_id: agentId,
            agent_name: data.agent_name || 'Unknown',
            role: data.role || 'Agent',
            lat: lat ? parseFloat(lat) : null,
            lng: lng ? parseFloat(lng) : null,
            battery_percentage: data.battery_percentage || null,
            status: status,
            last_updated: data.timestamp || data.last_updated || new Date().toISOString(),
            phone: data.phone || 'N/A',
            accuracy: data.accuracy || null,
            speed: data.speed || null,
          };

          // Insert in sorted position
          const newData = [...prevData, newAgent];
          newData.sort((a, b) => {
            const aOnline = isAgentOnline(a);
            const bOnline = isAgentOnline(b);
            if (aOnline !== bOnline) return aOnline ? -1 : 1;
            const aTime = a.last_updated ? new Date(a.last_updated).getTime() : 0;
            const bTime = b.last_updated ? new Date(b.last_updated).getTime() : 0;
            return bTime - aTime;
          });

          return newData;
        }
      });
    });

    socketRef.current.on("disconnect", (reason) => {
      console.warn("❌ [TABLE] Socket disconnected:", reason);
      setSocketConnected(false);
    });

    socketRef.current.on("connect_error", (error) => {
      setSocketConnected(false);
    });

    socketRef.current.on("reconnect", (attemptNumber) => {
      setSocketConnected(true);
    });
  };

  const fetchLiveTrackingData = async () => {
    setLoading(true);
    try {
      const response = await axios.get("http://localhost:7000/api/live-locations");
      const locations = Array.isArray(response.data) ? response.data : [];

      // Map all agents (both online and offline) - optimized mapping
      const mappedAgents = locations.map(loc => {
        const lat = loc.latitude ? parseFloat(loc.latitude) : null;
        const lng = loc.longitude ? parseFloat(loc.longitude) : null;

        return {
          id: loc.employee_id,
          agent_id: loc.employee_id,
          employee_id: loc.employee_id,
          agent_name: loc.agent_name || 'Unknown',
          role: loc.role || 'Agent',
          lat: lat,
          lng: lng,
          battery_percentage: loc.battery_percentage || null,
          status: loc.status || "Active",
          last_updated: loc.last_updated || null,
          phone: loc.phone || "N/A",
          accuracy: loc.accuracy || null,
          speed: loc.speed || null,
        };
      });

      // Sort: Online agents first, then by last_updated
      mappedAgents.sort((a, b) => {
        const aOnline = isAgentOnline(a);
        const bOnline = isAgentOnline(b);
        if (aOnline !== bOnline) {
          return aOnline ? -1 : 1; // Online first
        }
        // If both same status, sort by last_updated (most recent first)
        const aTime = a.last_updated ? new Date(a.last_updated).getTime() : 0;
        const bTime = b.last_updated ? new Date(b.last_updated).getTime() : 0;
        return bTime - aTime;
      });

      setData(mappedAgents);
      setLastRefresh(new Date());
    } catch (error) {
      console.error(error);
      showErrorToast("Failed to fetch live tracking data");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (agentData) => {
    navigate("/MidRouteEditForm", { state: { agentData } });
  };

  const handleDelete = (agentId) => {
    setData(data.filter(d => d.id !== agentId));
    showSuccessToast("Agent removed from list");
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleRefresh = () => {
    fetchLiveTrackingData();
    showSuccessToast("Data refreshed");
  };

  const handleViewOnMap = (agentData) => {
    navigate("/LiveTracking", { state: { focusAgent: agentData } });
  };

  // Optimized filter function - useMemo for better performance
  const filteredData = useMemo(() => {
    if (!data.length) return [];

    const searchLower = searchTerm.toLowerCase();
    const hasSearch = searchLower.length > 0;

    return data.filter((item) => {
      // Search filter - optimized
      if (hasSearch) {
        const matchesSearch =
          (item.agent_name || "").toLowerCase().includes(searchLower) ||
          (item.role || "").toLowerCase().includes(searchLower) ||
          (item.status || "").toLowerCase().includes(searchLower) ||
          (item.phone || "").includes(searchTerm) ||
          (item.employee_id || "").toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Role filter - optimized
      if (filterRole !== "all") {
        const roleLower = (item.role || "").toLowerCase();
        if (filterRole === "Sales Agent" && !roleLower.includes("sales")) return false;
        if (filterRole === "Delivery Agent" && !roleLower.includes("delivery")) return false;
      }

      // Status filter - optimized
      if (filterStatus !== "all") {
        const isOnline = isAgentOnline(item);
        if (filterStatus === "online" && !isOnline) return false;
        if (filterStatus === "offline" && isOnline) return false;
      }

      return true;
    });
  }, [data, searchTerm, filterRole, filterStatus]);

  // Export to PDF
  const exportToPDF = () => {
    try {
      if (filteredData.length === 0) {
        showErrorToast("No data to export");
        return;
      }

      const doc = new jsPDF('l', 'mm', 'a4');
      doc.setFontSize(20);
      doc.text("Live Tracking Report", 14, 22);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 14, 30);
      const onlineInFiltered = filteredData.filter(agent => isAgentOnline(agent)).length;
      doc.text(`Total Agents: ${filteredData.length} | Online: ${onlineInFiltered}`, 14, 36);

      const tableColumns = [
        "S.No",
        "Agent Name",
        "Role",
        "Phone",
        "Battery",
        "Status",
        "Location",
        "Last Updated"
      ];

      const tableData = filteredData.map((row, index) => [
        index + 1,
        row.agent_name || "N/A",
        row.role || "N/A",
        row.phone || "N/A",
        row.battery_percentage ? `${row.battery_percentage}%` : "N/A",
        row.status || "N/A",
        row.lat && row.lng ? `${row.lat.toFixed(6)}, ${row.lng.toFixed(6)}` : "N/A",
        row.last_updated ? new Date(row.last_updated).toLocaleString() : "N/A"
      ]);

      autoTable(doc, {
        head: [tableColumns],
        body: tableData,
        startY: 45,
        styles: {
          fontSize: 9,
          cellPadding: 4,
        },
        headStyles: {
          fillColor: [79, 172, 254],
          textColor: 255,
          fontStyle: 'bold'
        },
        alternateRowStyles: {
          fillColor: [245, 245, 245]
        },
        columnStyles: {
          0: { cellWidth: 15 },
          1: { cellWidth: 45 },
          2: { cellWidth: 35 },
          3: { cellWidth: 35 },
          4: { cellWidth: 25 },
          5: { cellWidth: 25 },
          6: { cellWidth: 50 },
          7: { cellWidth: 45 }
        }
      });

      doc.save(`live_tracking_${new Date().toISOString().split('T')[0]}.pdf`);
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

      const excelData = filteredData.map((row, index) => ({
        'S.No': index + 1,
        'Agent ID': row.employee_id || row.id,
        'Agent Name': row.agent_name || 'N/A',
        'Role': row.role || 'N/A',
        'Phone': row.phone || 'N/A',
        'Battery %': row.battery_percentage || 'N/A',
        'Status': row.status || 'N/A',
        'Latitude': row.lat || 'N/A',
        'Longitude': row.lng || 'N/A',
        'Location': `${row.lat?.toFixed(6)}, ${row.lng?.toFixed(6)}`,
        'Accuracy (m)': row.accuracy || 'N/A',
        'Speed (km/h)': row.speed || 'N/A',
        'Last Updated': row.last_updated ? new Date(row.last_updated).toLocaleString() : 'N/A'
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Live Tracking");

      // Set column widths
      const colWidths = [
        { wch: 8 },  // S.No
        { wch: 15 }, // Agent ID
        { wch: 25 }, // Agent Name
        { wch: 20 }, // Role
        { wch: 15 }, // Phone
        { wch: 12 }, // Battery
        { wch: 12 }, // Status
        { wch: 15 }, // Latitude
        { wch: 15 }, // Longitude
        { wch: 30 }, // Location
        { wch: 15 }, // Accuracy
        { wch: 15 }, // Speed
        { wch: 25 }  // Last Updated
      ];
      ws['!cols'] = colWidths;

      XLSX.writeFile(wb, `live_tracking_${new Date().toISOString().split('T')[0]}.xlsx`);
      showSuccessToast("Excel exported successfully!");
    } catch (error) {
      console.error('Error exporting Excel:', error);
      showErrorToast("Failed to export Excel!");
    }
  };

  const columns = [
    {
      name: "S.No",
      selector: (row, index) => index + 1,
      width: "90px",
      sortable: true
    },
    {
      name: "Agent Name",
      selector: (row) => row.agent_name,
      width: "150px",
      sortable: true,
      cell: (row) => (
        <div>
          <div style={{ fontWeight: '600', color: '#111827' }}>{row.agent_name || 'Unknown'}</div>
          <div style={{ fontSize: '11px', color: '#6b7280' }}>ID: {row.employee_id || row.id}</div>
        </div>
      )
    },
    {
      name: "Role",
      selector: (row) => row.role,
      width: "150px",
      sortable: true,
      cell: (row) => {
        const roleColor = row.role?.toLowerCase().includes("sales") ? "#3b82f6" : "#f97316";
        return (
          <span style={{
            background: `${roleColor}15`,
            color: roleColor,
            padding: "4px 10px",
            borderRadius: "12px",
            fontSize: "11px",
            fontWeight: "600",
            textTransform: "uppercase"
          }}>
            {row.role || 'Agent'}
          </span>
        );
      }
    },
    {
      name: "Phone",
      selector: (row) => row.phone,
      width: "150px",
      sortable: true,
      cell: (row) => (
        <a href={`tel:${row.phone}`} className="text-decoration-none">
          {row.phone || 'N/A'}
        </a>
      )
    },
    {
      name: "Battery",
      selector: (row) => row.battery_percentage,
      width: "150px",
      sortable: true,
      cell: (row) => {
        const battery = row.battery_percentage || 0;
        const batteryColor = battery < 20 ? '#ef4444' : battery < 50 ? '#f59e0b' : '#22c55e';
        return (
          <div className="d-flex align-items-center gap-2">
            <div style={{
              width: '40px',
              height: '20px',
              background: '#e5e7eb',
              borderRadius: '10px',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <div style={{
                width: `${battery}%`,
                height: '100%',
                background: batteryColor,
                borderRadius: '10px',
                transition: 'all 0.3s'
              }} />
            </div>
            <span style={{ color: batteryColor, fontWeight: 'bold', fontSize: '12px' }}>
              {battery}%
            </span>
          </div>
        );
      }
    },
    {
      name: "Status",
      selector: (row) => row.status,
      width: "150px",
      sortable: true,
      cell: (row) => {
        const isOnline = isAgentOnline(row);
        const statusColor = isOnline ? '#22c55e' : '#ef4444';
        const statusBg = isOnline ? '#dcfce7' : '#fee2e2';
        return (
          <span style={{
            background: statusBg,
            color: statusColor,
            padding: "4px 10px",
            borderRadius: "12px",
            fontSize: "11px",
            fontWeight: "600",
            display: "inline-flex",
            alignItems: "center",
            gap: "4px"
          }}>
            <span style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: statusColor,
              display: 'inline-block'
            }}></span>
            {isOnline ? 'Online' : 'Offline'}
          </span>
        );
      }
    },
    {
      name: "Current Location",
      selector: (row) => row.lat && row.lng ? `${row.lat}, ${row.lng}` : 'N/A',
      width: "150px",
      cell: (row) => {
        // Handle offline agents with no location
        if (!row.lat || !row.lng || isNaN(row.lat) || isNaN(row.lng)) {
          return (
            <span style={{ color: '#9ca3af', fontSize: '12px' }}>
              <i className="isax isax-location-slash me-1"></i>No location
            </span>
          );
        }

        return (
          <div>
            <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>
              {row.lat.toFixed(6)}, {row.lng.toFixed(6)}
            </div>
            <div className="d-flex gap-2">
              <a
                href={`https://www.google.com/maps?q=${row.lat},${row.lng}`}
                target="_blank"
                rel="noreferrer"
                className="text-primary text-decoration-none"
                style={{ fontSize: '11px' }}
              >
                <i className="isax isax-location me-1"></i> Maps
              </a>
              <button
                className="btn btn-link p-0 text-primary text-decoration-none"
                onClick={() => handleViewOnMap(row)}
                style={{ fontSize: '11px', padding: 0 }}
              >
                <i className="isax isax-map me-1"></i> View
              </button>
            </div>
          </div>
        );
      }
    },
    {
      name: "Last Updated",
      selector: (row) => row.last_updated,
      width: "150px",
      sortable: true,
      cell: (row) => {
        if (!row.last_updated) return 'N/A';
        const lastUpdated = new Date(row.last_updated);
        const now = new Date();
        const minutesAgo = Math.floor((now - lastUpdated) / (1000 * 60));
        const timeAgo = minutesAgo < 1 ? "Just now" :
          minutesAgo < 60 ? `${minutesAgo}m ago` :
            `${Math.floor(minutesAgo / 60)}h ${minutesAgo % 60}m ago`;

        return (
          <div>
            <div style={{ fontSize: '12px', fontWeight: '500' }}>
              {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
            </div>
            <div style={{ fontSize: '11px', color: '#6b7280' }}>
              {timeAgo}
            </div>
          </div>
        );
      }
    },
    {
      name: "Actions",
      center: true,
      cell: (row) => (
        <div className="d-flex action-item">
          {/* <button
            type="button"
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() => handleEdit(row)}
            title="Edit Agent"
          >
            <i className="isax isax-edit" style={{ fontSize: 14 }} />
          </button> */}
          <button
            type="button"
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() => handleViewOnMap(row)}
            title="View on Map"
          >
            <i className="isax isax-eye" style={{ fontSize: 14 }} />
          </button>
          {/* <button
            type="button"
            className="dropdown-item d-flex align-items-center me-2"
            onClick={() => handleDelete(row.id)}
            title="Remove from List"
          >
            <i className="isax isax-trash" style={{ fontSize: 14 }} />
          </button> */}
        </div>
      ),
    }
  ];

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

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card" style={{ border: "1px solid #e5e7eb", borderRadius: "10px", overflow: "hidden" }}>
          {/* Header */}
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-center p-4 bg-white border-bottom gap-3">
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <h4 className="fw-bold text-dark mb-0">
                  <i className="isax isax-location5 me-2"></i>Live Tracking Table
                </h4>
                <span className="badge bg-success" style={{ fontSize: "11px" }}>
                  {onlineCount} Online
                </span>
                {socketConnected ? (
                  <span className="badge bg-success" style={{ fontSize: "10px" }}>
                    <span style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: '#fff',
                      display: 'inline-block',
                      marginRight: '4px',
                      animation: 'pulse 2s infinite'
                    }}></span>
                    Live
                  </span>
                ) : (
                  <span className="badge bg-warning" style={{ fontSize: "10px" }}>
                    Connecting...
                  </span>
                )}
              </div>
              <p className="text-muted small mb-0">
                Real-time tracking of sales and delivery agents
                {lastRefresh && ` • Last updated: ${lastRefresh.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}`}
              </p>
            </div>

            <div className="d-flex gap-2 flex-wrap">
              <button
                className="btn btn-sm btn-outline-primary"
                onClick={handleRefresh}
                disabled={loading}
                title="Refresh Data"
              >
                <i className={`isax ${loading ? 'isax-loading-1' : 'isax-refresh'} me-1`}></i>
                Refresh
              </button>
              <button
                className={`btn btn-sm ${autoRefresh ? 'btn-success' : 'btn-outline-secondary'}`}
                onClick={() => {
                  setAutoRefresh(!autoRefresh);
                  showSuccessToast(`Auto-refresh ${!autoRefresh ? 'enabled' : 'disabled'}`);
                }}
                title="Toggle Auto-refresh"
              >
                <i className="isax isax-timer me-1"></i>
                Auto
              </button>
            </div>
          </div>

          <div className="card-body">
            {/* Filters and Search */}
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <div className="position-relative" style={{ minWidth: "260px" }}>
                  <input
                    type="text"
                    className="form-control ps-5"
                    placeholder="Search by Agent, Role, Phone..."
                    value={searchTerm}
                    onChange={handleSearch}
                  />
                  <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                </div>

                {/* Role Filter */}
                <div className="btn-group" role="group">
                  {["all", "Sales Agent", "Delivery Agent"].map((role) => (
                    <button
                      key={role}
                      type="button"
                      className={`btn btn-sm ${filterRole === role ? "btn-dark" : "btn-outline-secondary"}`}
                      onClick={() => setFilterRole(role)}
                      style={{ fontSize: "12px" }}
                    >
                      {role === "all" ? "All Roles" : role.split(" ")[0]}
                    </button>
                  ))}
                </div>

                {/* Status Filter */}
                <div className="btn-group" role="group">
                  {["all", "online", "offline"].map((status) => (
                    <button
                      key={status}
                      type="button"
                      className={`btn btn-sm ${filterStatus === status ? "btn-primary" : "btn-outline-secondary"}`}
                      onClick={() => setFilterStatus(status)}
                      style={{ fontSize: "12px", textTransform: "capitalize" }}
                    >
                      {status === "all" ? "All Status" : status}
                    </button>
                  ))}
                </div>
              </div>

              {/* Export Buttons */}
              <div className="d-flex align-items-center gap-2">
                <button
                  className="btn btn-outline-danger btn-sm d-flex align-items-center gap-2"
                  onClick={exportToPDF}
                  disabled={filteredData.length === 0}
                >
                  <i className="isax isax-document"></i>
                  Export PDF
                </button>
                <button
                  className="btn btn-outline-success btn-sm d-flex align-items-center gap-2"
                  onClick={exportToExcel}
                  disabled={filteredData.length === 0}
                >
                  <i className="isax isax-document-text"></i>
                  Export Excel
                </button>
              </div>
            </div>


            {/* Stats Cards */}
            <div className="row g-3 mb-4">
              {[
                {
                  icon: "isax-profile-2user",
                  gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                  lightBg: "rgba(102, 126, 234, 0.08)",
                  color: "#667eea",
                  label: "Total Agents",
                  value: data.length,
                  subLabel: `${onlineCount} online`,
                },
                {
                  icon: "isax-status",
                  gradient: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
                  lightBg: "rgba(17, 153, 142, 0.08)",
                  color: "#11998e",
                  label: "Online",
                  value: onlineCount,
                  subLabel: data.length > 0 ? `${Math.round((onlineCount / data.length) * 100)}%` : '0%',
                },
                {
                  icon: "isax-status-close",
                  gradient: "linear-gradient(135deg, #eb3349 0%, #f45c43 100%)",
                  lightBg: "rgba(235, 51, 73, 0.08)",
                  color: "#eb3349",
                  label: "Offline",
                  value: data.length - onlineCount,
                  subLabel: data.length > 0 ? `${Math.round(((data.length - onlineCount) / data.length) * 100)}%` : '0%',
                },
                {
                  icon: "isax-filter",
                  gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
                  lightBg: "rgba(79, 172, 254, 0.08)",
                  color: "#4facfe",
                  label: "Filtered",
                  value: filteredData.length,
                  subLabel: data.length > 0 ? `${Math.round((filteredData.length / data.length) * 100)}% shown` : '0% shown',
                },
              ].map((item, index) => (
                <div key={index} className="col-6 col-lg-3">
                  <div
                    className="card h-100 position-relative overflow-hidden"
                    style={{
                      background: "#fff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "16px",
                      transition: "all 0.3s ease",
                      cursor: "pointer",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = "translateY(-4px)";
                      e.currentTarget.style.borderColor = "#d1d5db";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.borderColor = "#e5e7eb";
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        top: 0,
                        right: 0,
                        width: "100px",
                        height: "100px",
                        background: item.lightBg,
                        borderRadius: "0 16px 0 100%",
                        opacity: 0.6,
                      }}
                    />
                    <div className="card-body p-3 position-relative">
                      <div className="d-flex align-items-start justify-content-between">
                        <div className="flex-grow-1">
                          <p className="mb-1 text-uppercase fw-semibold" style={{ fontSize: "11px", letterSpacing: "0.5px", color: "#6b7280" }}>
                            {item.label}
                          </p>
                          <h3 className="mb-1 fw-bold" style={{ fontSize: "24px", color: "#1a1a2e", lineHeight: 1.2 }}>
                            {item.value}
                          </h3>
                          <span className="d-inline-flex align-items-center gap-1" style={{ fontSize: "12px", color: "#9ca3af" }}>
                            {item.subLabel}
                          </span>
                        </div>
                        <div
                          className="d-flex align-items-center justify-content-center flex-shrink-0"
                          style={{
                            width: "48px",
                            height: "48px",
                            borderRadius: "14px",
                            background: item.gradient,
                            boxShadow: `0 8px 20px ${item.color}30`,
                          }}
                        >
                          <i className={`isax ${item.icon}`} style={{ fontSize: "22px", color: "#fff" }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Data Table */}
            <DataTable
              columns={columns}
              data={filteredData}
              noDataComponent={
                <div className="text-center py-5">
                  <i className="isax isax-search-normal" style={{ fontSize: '48px', color: '#d1d5db' }}></i>
                  <p className="text-muted mt-3">
                    {loading ? "Loading..." : searchTerm || filterRole !== "all" || filterStatus !== "all"
                      ? "No agents match your filters"
                      : "No agents found"}
                  </p>
                </div>
              }
              responsive
              striped
              pagination
              paginationPerPage={10}
              paginationRowsPerPageOptions={[10, 25, 50, 100]}
              persistTableHead
              customStyles={customStyles}
              highlightOnHover
              pointerOnHover
              defaultSortFieldId={1}
              defaultSortAsc={true}
            />
          </div>
        </div>
      </div>

      {/* CSS for pulse animation */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};

export default LiveTrackingTable;
