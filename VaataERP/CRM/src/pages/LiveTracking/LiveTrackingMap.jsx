import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { io } from "socket.io-client";
// import MidRouteEditForm from "./MidRouteEditForm";

const GOOGLE_MAPS_API_KEY = "AIzaSyDxSWNcHsMAJw5RAwNV1AX_eTNwFSY4MvI";

// Helper function to check if agent is online (Active status and updated within last 15 minutes)
const isAgentOnline = (agent) => {
  if (!agent) return false;

  // Check status field first - explicit offline status means offline
  const status = (agent.status || "").toLowerCase().trim();
  if (status === "offline" || status === "inactive") {
    return false;
  }

  // If status is explicitly "active" or "online", consider online
  if (status === "active" || status === "online") {
    return true;
  }

  // Check if last_updated is recent (within 15 minutes)
  // This handles cases where status might not be explicitly set
  if (agent.last_updated) {
    const lastUpdated = new Date(agent.last_updated);
    const now = new Date();
    const minutesSinceUpdate = (now - lastUpdated) / (1000 * 60);
    // If updated within 15 minutes and status is not offline, consider online
    if (minutesSinceUpdate <= 15 && status !== "offline") {
      return true;
    }
  }

  // Default: if no explicit offline status and has valid data, consider online
  // This ensures new location updates are shown immediately
  return status !== "offline" && status !== "inactive";
};

const LiveTrackingMap = () => {
  const [agents, setAgents] = useState([]);
  const [filterRole, setFilterRole] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [onlineCount, setOnlineCount] = useState(0);

  // Refs for persistent storage (Core of the "Expert" implementation)
  const mapRef = useRef(null);
  const googleMap = useRef(null);
  const markers = useRef({}); // Using an object map: { agent_id: google.maps.marker.AdvancedMarkerElement }
  const infoWindows = useRef({}); // Persistent info windows
  const pendingUpdates = useRef([]); // Queue for updates if map isn't ready
  const socket = useRef(null);
  const mapLoaded = useRef(false);
  const openInfoWindowId = useRef(null); // Track which info window is currently open
  const agentDataCache = useRef({}); // Cache latest agent data for info window updates

  // Initialize data and scripts
  useEffect(() => {
    loadGoogleMapsScript();
    fetchInitialLocations();
    setupSocket();

    return () => {
      if (socket.current) socket.current.disconnect();
      // Clean up markers
      Object.values(markers.current).forEach(m => {
        if (m.map) m.map = null;
      });
      markers.current = {};
    };
  }, []);

  // Professional Socket Setup with Enhanced Error Handling
  const setupSocket = () => {
    // Socket.io connects directly to backend server (port 7000)
    // In development, use localhost; in production, use actual server URL
    const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const socketURL = isDevelopment
      ? 'http://localhost:7000/'
      : `http://localhost:7000`;


    socket.current = io(socketURL, {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      transports: ['websocket', 'polling'], // Fallback to polling if websocket fails
    });

    socket.current.on("connect", () => {
      console.log("Socket connected:");
    });

    socket.current.on("location_updated", (data) => {
      const agentId = data.agent_id || data.employee_id;
      const status = data.status || "Active";

      // If status is explicitly offline, remove immediately
      if (status.toLowerCase().trim() === "offline") {
        removeOfflineAgent(agentId);
        return;
      }

      // Process update immediately - this will add/remove markers based on status
      processUpdate(data);
    });

    socket.current.on("disconnect", (reason) => {
      console.warn("❌ [MAP] Socket disconnected:", reason);
    });

    socket.current.on("connect_error", (error) => {
      console.error("❌ [MAP] Socket connection error:", error.message);
    });

    socket.current.on("reconnect", (attemptNumber) => {
    });
  };

  const fetchInitialLocations = async () => {
    try {
      const response = await axios.get("http://localhost:7000/api/live-locations", { withCredentials: true });
      const locations = Array.isArray(response.data) ? response.data : [];

      // Normalize location data format and filter only online agents
      const normalizedLocations = locations
        .map(loc => ({
          ...loc,
          employee_id: loc.employee_id,
          agent_id: loc.employee_id,
          latitude: loc.latitude || loc.lat,
          longitude: loc.longitude || loc.lng,
          lat: parseFloat(loc.latitude || loc.lat),
          lng: parseFloat(loc.longitude || loc.lng),
          status: loc.status || "Active",
          last_updated: loc.last_updated || new Date().toISOString(),
        }))
        .filter(loc => isAgentOnline(loc)); // Only show online agents

      setAgents(normalizedLocations);
      setOnlineCount(normalizedLocations.length);

      // Process updates for online agents only
      normalizedLocations.forEach(loc => processUpdate(loc));

      // Auto-fit bounds to show all online agents
      if (normalizedLocations.length > 0 && googleMap.current) {
        fitBoundsToAgents(normalizedLocations);
      }

      setIsLoading(false);
    } catch (error) {
      console.error("❌ [MAP] Initial fetch failed:", error);
      setIsLoading(false);
    }
  };

  const processUpdate = (data) => {
    // Validate data
    const id = data.employee_id || data.agent_id;
    if (!id) {
      console.warn("⚠️ [MAP] Update missing agent ID:", data);
      return;
    }

    // Check status first - if explicitly offline, remove immediately
    const status = (data.status || "").toLowerCase().trim();
    if (status === "offline" || status === "inactive") {
      removeOfflineAgent(id);
      return;
    }

    const lat = data.lat || data.latitude;
    const lng = data.lng || data.longitude;

    if (!lat || !lng || isNaN(parseFloat(lat)) || isNaN(parseFloat(lng))) {
      console.warn("⚠️ [MAP] Invalid coordinates in update:", data);
      return;
    }

    // Normalize data with status and timestamp
    const normalizedData = {
      ...data,
      employee_id: id,
      agent_id: id,
      latitude: lat.toString(),
      longitude: lng.toString(),
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      status: (data.status || "Active").trim(),
      last_updated: data.last_updated || data.timestamp || new Date().toISOString(),
    };

    // Check current online status
    const isOnline = isAgentOnline(normalizedData);

    // Check if marker currently exists on map
    const markerExists = markers.current[id] !== undefined;

    // Handle status transitions immediately
    if (!isOnline) {
      // Agent is offline - remove immediately if marker exists
      if (markerExists) {
        removeOfflineAgent(id);
      }
      return;
    }


    setAgents(prev => {
      const idx = prev.findIndex(a =>
        (a.employee_id === id) || (a.agent_id === id)
      );
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = normalizedData;
        // Update online count
        const onlineAgents = updated.filter(a => isAgentOnline(a));
        setOnlineCount(onlineAgents.length);
        return updated;
      }
      // New online agent - add to list
      const newList = [...prev, normalizedData];
      const onlineAgents = newList.filter(a => isAgentOnline(a));
      setOnlineCount(onlineAgents.length);
      return newList;
    });

    // 2. Queue for map if not ready
    if (!googleMap.current || !window.google || !window.google.maps || !window.google.maps.marker || !mapLoaded.current) {
      pendingUpdates.current.push(normalizedData);
      return;
    }

    // 3. Direct Marker Update (Expert Path) - add/update marker immediately
    updateMarkerOnMap(normalizedData);
  };

  const removeOfflineAgent = (id) => {

    // Remove marker from map
    if (markers.current[id]) {
      try {
        markers.current[id].map = null;
        delete markers.current[id];
      } catch (error) {
        console.error(`❌ [MAP] Error removing marker for ${id}:`, error);
      }
    }

    // Close and remove info window
    if (infoWindows.current[id]) {
      try {
        infoWindows.current[id].close();
        delete infoWindows.current[id];
      } catch (error) {
        console.error(`❌ [MAP] Error closing info window for ${id}:`, error);
      }
    }

    // Clear cache
    delete agentDataCache.current[id];

    // Clear open info window tracking if this was the open one
    if (openInfoWindowId.current === id) {
      openInfoWindowId.current = null;
    }

    // Remove from state
    setAgents(prev => {
      const filtered = prev.filter(a =>
        (a.employee_id !== id) && (a.agent_id !== id)
      );
      const onlineCount = filtered.filter(a => isAgentOnline(a)).length;
      setOnlineCount(onlineCount);
      return filtered;
    });
  };

  const updateMarkerOnMap = (data) => {
    const id = data.employee_id || data.agent_id;
    const lat = parseFloat(data.latitude || data.lat);
    const lng = parseFloat(data.longitude || data.lng);
    const pos = { lat, lng };

    // Cache the latest agent data
    agentDataCache.current[id] = { ...data, lat, lng };

    if (markers.current[id]) {
      // Update marker position with smooth animation
      const oldPos = markers.current[id].position;
      if (oldPos && (oldPos.lat !== lat || oldPos.lng !== lng)) {
        // Smooth position update
        markers.current[id].position = pos;
      }

      // Update info window content dynamically if it's open
      if (infoWindows.current[id]) {
        const isOpen = infoWindows.current[id].getMap() !== null;

        if (isOpen) {
          // Info window is currently open - update its content live
          const updatedContent = getInfoWindowHtml({ ...data, lat, lng });
          infoWindows.current[id].setContent(updatedContent);

          // Re-open to ensure content is refreshed (Google Maps sometimes needs this)
          const marker = markers.current[id];
          if (marker) {
            infoWindows.current[id].open({
              anchor: marker,
              map: googleMap.current,
            });
          }
        } else {
          // Info window exists but is closed - just update content for next time
          infoWindows.current[id].setContent(getInfoWindowHtml({ ...data, lat, lng }));
        }
      }
    } else {
      const role = (data.role || "").toLowerCase();
      const color = role.includes("sales") ? "#3b82f6" : "#f97316";

      // Create PinElement for custom marker styling
      const PinElement = window.google.maps.marker.PinElement;
      const pinElement = new PinElement({
        background: color,
        borderColor: "#FFFFFF",
        glyphColor: "#FFFFFF",
        scale: 1.2,
      });

      // Create AdvancedMarkerElement
      const marker = new window.google.maps.marker.AdvancedMarkerElement({
        map: googleMap.current,
        position: pos,
        title: data.agent_name,
        content: pinElement.element,
      });

      // Cache agent data
      agentDataCache.current[id] = { ...data, lat, lng };

      // Create InfoWindow
      const iw = new window.google.maps.InfoWindow({
        content: getInfoWindowHtml({ ...data, lat, lng })
      });

      // Listen for info window close event
      iw.addListener("closeclick", () => {
        if (openInfoWindowId.current === id) {
          openInfoWindowId.current = null;
        }
      });

      // Add click listener with zoom functionality
      marker.addListener("click", () => {
        // Close all other info windows
        Object.values(infoWindows.current).forEach(window => window.close());
        openInfoWindowId.current = null;

        // Get latest cached data for this agent
        const latestData = agentDataCache.current[id] || { ...data, lat, lng };

        // Update info window content with latest data
        iw.setContent(getInfoWindowHtml(latestData));

        // Open info window
        iw.open({
          anchor: marker,
          map: googleMap.current,
        });

        // Track which info window is open
        openInfoWindowId.current = id;

        // Zoom to marker with smooth animation
        zoomToMarker(marker, pos);
      });

      markers.current[id] = marker;
      infoWindows.current[id] = iw;

      // Handle visibility according to current filter
      applyVisibilityFilter(marker, data.role);
    }
  };

  // Zoom to marker with smooth animation
  const zoomToMarker = (marker, position) => {
    if (!googleMap.current || !position) return;

    googleMap.current.setCenter(position);
    googleMap.current.setZoom(15); // Zoom level 15 for detailed view
  };

  // Fit bounds to show all online agents
  const fitBoundsToAgents = (agentsList) => {
    if (!googleMap.current || !agentsList || agentsList.length === 0) return;

    const bounds = new window.google.maps.LatLngBounds();

    agentsList.forEach(agent => {
      if (agent.lat && agent.lng && isAgentOnline(agent)) {
        bounds.extend({ lat: agent.lat, lng: agent.lng });
      }
    });

    if (!bounds.isEmpty()) {
      googleMap.current.fitBounds(bounds, {
        padding: 50, // Padding around bounds
        maxZoom: 15, // Don't zoom too close
      });
    }
  };

  const applyVisibilityFilter = (marker, role) => {
    const r = (role || "").toLowerCase();
    const visible = filterRole === "all" ||
      (filterRole === "Sales Agent" && r.includes("sales")) ||
      (filterRole === "Delivery Agent" && r.includes("delivery"));
    marker.visible = visible;
  };

  // Re-filter all markers when filter state changes
  useEffect(() => {
    Object.keys(markers.current).forEach(id => {
      const agent = agents.find(a => (a.employee_id || a.agent_id) === id);
      if (agent && isAgentOnline(agent)) {
        applyVisibilityFilter(markers.current[id], agent.role);
      } else {
        // Hide offline agents
        if (markers.current[id]) {
          markers.current[id].visible = false;
        }
      }
    });
  }, [filterRole, agents]); // Added agents to dependency array to ensure agent data is fresh for filtering

  // Update open info window content in real-time when agent data changes
  useEffect(() => {
    if (openInfoWindowId.current) {
      const id = openInfoWindowId.current;
      const agent = agents.find(a =>
        (a.employee_id === id) || (a.agent_id === id)
      );

      if (agent && isAgentOnline(agent) && infoWindows.current[id] && markers.current[id]) {
        const lat = parseFloat(agent.latitude || agent.lat);
        const lng = parseFloat(agent.longitude || agent.lng);

        // Update cached data
        agentDataCache.current[id] = { ...agent, lat, lng };

        // Update info window content if it's open
        if (infoWindows.current[id].getMap()) {
          const updatedContent = getInfoWindowHtml({ ...agent, lat, lng });
          infoWindows.current[id].setContent(updatedContent);

          // Re-open to ensure content refresh
          infoWindows.current[id].open({
            anchor: markers.current[id],
            map: googleMap.current,
          });
        }
      }
    }
  }, [agents]); // Update whenever agents data changes

  // Periodic check to remove offline agents (check every 5 seconds)
  // This ensures offline agents are removed even if socket events are missed
  useEffect(() => {
    const interval = setInterval(() => {
      // Get current agents state and check for offline ones
      setAgents(prev => {
        const onlineAgents = [];
        const offlineIds = [];

        // Separate online and offline agents
        prev.forEach(agent => {
          if (isAgentOnline(agent)) {
            onlineAgents.push(agent);
          } else {
            offlineIds.push(agent.employee_id || agent.agent_id);
          }
        });

        // Remove offline agents from map immediately
        offlineIds.forEach(id => {
          if (markers.current[id]) {
            // Remove marker from map
            markers.current[id].map = null;
            delete markers.current[id];
            // Close and remove info window
            if (infoWindows.current[id]) {
              infoWindows.current[id].close();
              delete infoWindows.current[id];
            }
            // Clear cache
            delete agentDataCache.current[id];
            // Clear open info window tracking
            if (openInfoWindowId.current === id) {
              openInfoWindowId.current = null;
            }
          }
        });

        setOnlineCount(onlineAgents.length);
        return onlineAgents;
      });

      // Also check markers that exist but agent is not in state (orphaned markers)
      // Use a snapshot of current markers to avoid issues
      const markerIds = Object.keys(markers.current);
      markerIds.forEach(id => {
        setAgents(prev => {
          const agent = prev.find(a =>
            (a.employee_id === id) || (a.agent_id === id)
          );

          // If agent not in state or is offline, remove marker
          if (!agent || !isAgentOnline(agent)) {
            if (markers.current[id]) {
              markers.current[id].map = null;
              delete markers.current[id];
            }
            if (infoWindows.current[id]) {
              infoWindows.current[id].close();
              delete infoWindows.current[id];
            }
            delete agentDataCache.current[id];
            if (openInfoWindowId.current === id) {
              openInfoWindowId.current = null;
            }
          }
          return prev;
        });
      });
    }, 5000); // Check every 5 seconds

    return () => clearInterval(interval);
  }, []); // Empty dependency array to avoid infinite loops

  const loadGoogleMapsScript = () => {
    if (window.google && window.google.maps && window.google.maps.marker) {
      initializeMap();
      return;
    }
    const script = document.createElement("script");
    // Load Maps JavaScript API with marker library
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&callback=initMap&loading=async&libraries=marker`;
    script.async = true;
    script.defer = true;
    window.initMap = initializeMap;
    document.head.appendChild(script);
  };

  const initializeMap = () => {
    if (!mapRef.current || !window.google || !window.google.maps) return;

    // Check if marker library is loaded
    if (!window.google.maps.marker) {
      console.warn("⚠️ Marker library not loaded yet, retrying...");
      setTimeout(initializeMap, 500);
      return;
    }

    googleMap.current = new window.google.maps.Map(mapRef.current, {
      center: { lat: 20.5937, lng: 78.9629 },
      zoom: 5,
      mapId: "vaata_live_tracking_map", // Required for AdvancedMarkerElement
      mapTypeControl: false,
      streetViewControl: false,
      styles: [
        { featureType: "poi", stylers: [{ visibility: "off" }] }
      ]
    });

    mapLoaded.current = true;

    const onlineUpdates = pendingUpdates.current.filter(update => isAgentOnline(update));
    while (onlineUpdates.length > 0) {
      updateMarkerOnMap(onlineUpdates.shift());
    }
    pendingUpdates.current = [];

    // Auto-fit bounds if agents are available
    if (agents.length > 0) {
      setTimeout(() => fitBoundsToAgents(agents), 500);
    }
  };

  const getInfoWindowHtml = (agent) => {
    const roleColor = (agent.role || "").toLowerCase().includes("sales") ? "#3b82f6" : "#f97316";
    const batteryColor = (agent.battery_percentage || 100) < 20 ? "#ef4444" :
      (agent.battery_percentage || 100) < 50 ? "#f59e0b" : "#22c55e";

    const lastUpdated = agent.last_updated ? new Date(agent.last_updated) : new Date();
    const minutesAgo = Math.floor((new Date() - lastUpdated) / (1000 * 60));
    const timeAgo = minutesAgo < 1 ? "Just now" :
      minutesAgo < 60 ? `${minutesAgo}m ago` :
        `${Math.floor(minutesAgo / 60)}h ${minutesAgo % 60}m ago`;

    return `
      <div style="padding: 14px; min-width: 240px; font-family: 'Inter', sans-serif;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;">
          <strong style="font-size: 15px; color: #111827;">${agent.agent_name || "Agent"}</strong>
          <span style="background: ${roleColor}15; color: ${roleColor}; padding: 3px 10px; border-radius: 12px; font-size: 10px; font-weight: 700; text-transform: uppercase;">
            ${agent.role || "Agent"}
          </span>
        </div>
        <div style="background: #f3f4f6; border-radius: 8px; padding: 12px; margin-bottom: 10px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <span style="color: #6b7280; font-size: 12px;">📍 Location</span>
            <span style="color: #111827; font-size: 11px; font-weight: 500;">${agent.lat?.toFixed(6)}, ${agent.lng?.toFixed(6)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <span style="color: #6b7280; font-size: 12px;">🔋 Battery</span>
            <span style="color: ${batteryColor}; font-size: 12px; font-weight: 600;">${agent.battery_percentage || "N/A"}%</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <span style="color: #6b7280; font-size: 12px;">✅ Status</span>
            <span style="color: #059669; font-size: 12px; font-weight: 600;">Online</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="color: #6b7280; font-size: 12px;">🕐 Last Seen</span>
            <span style="color: #111827; font-size: 11px; font-weight: 500;">${timeAgo}</span>
          </div>
        </div>
      </div>
    `;
  };

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card shadow-sm border-0" style={{ borderRadius: "16px", overflow: "hidden" }}>
          {/* Header */}
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-center p-4 bg-white border-bottom gap-3">
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <h4 className="fw-bold text-dark mb-0">Live Fleet Tracking</h4>
                <span className="badge bg-success" style={{ fontSize: "11px" }}>
                  {onlineCount} Online
                </span>
              </div>
              <p className="text-muted small mb-0">Monitor your sales and delivery force in real-time</p>
            </div>

            <div className="d-flex gap-2 flex-wrap">
              {["all", "Sales Agent", "Delivery Agent"].map((role) => (
                <button
                  key={role}
                  className={`btn btn-sm px-3 rounded-pill fw-semibold ${filterRole === role ? "btn-dark" : "btn-outline-secondary"}`}
                  onClick={() => setFilterRole(role)}
                  style={{ fontSize: "12px", transition: "all 0.2s" }}
                >
                  {role === "all" ? "View All" : role.split(" ")[0]}
                </button>
              ))}
              <button
                className="btn btn-sm px-3 rounded-pill fw-semibold btn-outline-primary"
                onClick={() => {
                  const onlineAgents = agents.filter(a => isAgentOnline(a));
                  fitBoundsToAgents(onlineAgents);
                }}
                style={{ fontSize: "12px", transition: "all 0.2s" }}
                title="Fit all online agents in view"
              >
                <i className="isax isax-maximize me-1"></i> Fit All
              </button>
            </div>
          </div>

          {/* Map Container */}
          <div style={{ position: "relative" }}>
            {isLoading && (
              <div className="position-absolute top-50 start-50 translate-middle z-3 bg-white p-3 rounded-pill shadow">
                <div className="spinner-border spinner-border-sm text-primary me-2"></div>
                <span className="small fw-medium">Initializing Map...</span>
              </div>
            )}
            <div
              ref={mapRef}
              style={{ height: "calc(100vh - 250px)", minHeight: "600px", width: "100%" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveTrackingMap;
