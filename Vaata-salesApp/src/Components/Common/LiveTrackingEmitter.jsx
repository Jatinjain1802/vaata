import React, { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { io } from 'socket.io-client';
import NetInfo from '@react-native-community/netinfo';
import { BASE_URL } from '../../Config/api';
import locationService from '../../services/locationService';
import locationServiceBridge from '../../services/locationServiceBridge';
import DeviceInfo from 'react-native-device-info';

/**
 * LiveTrackingEmitter - Industry-Level Real-Time Location Tracking
 * 
 * Enhanced Features:
 * - Location smoothing with Kalman filter for smooth movement
 * - Adaptive update intervals based on movement speed
 * - Offline queue for location updates (stores when offline, sends when online)
 * - Network quality detection and adaptive behavior
 * - Heartbeat mechanism for connection health
 * - Battery-aware updates with intelligent throttling
 * - Background/foreground state management
 * - Robust error handling and auto-recovery
 * - Location validation and filtering
 * - Rate limiting protection
 */
const LiveTrackingEmitter = ({ user }) => {
    const socketRef = useRef(null);
    const trackingActive = useRef(false);
    const locationListenerRef = useRef(null);
    const backgroundLocationListenerRef = useRef(null);
    const lastSentLocationRef = useRef(null);
    const reconnectAttemptsRef = useRef(0);
    const periodicCheckIntervalRef = useRef(null);
    const heartbeatIntervalRef = useRef(null);
    const offlineQueueRef = useRef([]);
    const networkUnsubscribeRef = useRef(null);
    const [socketConnected, setSocketConnected] = useState(false);
    const [networkStatus, setNetworkStatus] = useState('unknown');

    // Location smoothing state
    const locationHistoryRef = useRef([]);
    const smoothedLocationRef = useRef(null);

    // Adaptive update configuration
    const updateConfigRef = useRef({
        minInterval: 5000,      // 5 seconds minimum
        maxInterval: 60000,     // 60 seconds maximum
        currentInterval: 10000, // Start with 10 seconds
        distanceThreshold: 10,  // 10 meters minimum movement
        timeThreshold: 30000,   // 30 seconds maximum time between updates
    });

    const isAgent = user && user.role &&
        (user.role.toLowerCase().includes('sales') || user.role.toLowerCase().includes('delivery'));

    // Get socket URL - handle both local network and ngrok URLs
    const getSocketURL = () => {
        // Check if BASE_URL is HTTPS (ngrok or production)
        const isHttps = BASE_URL.startsWith('https://');
        const isNgrok = BASE_URL.includes('ngrok');

        // For HTTPS URLs (ngrok or production), use BASE_URL directly
        // Socket.io will automatically use WSS for HTTPS URLs
        if (isHttps) {
            console.log(`🔌 [SOCKET] Using HTTPS URL directly: ${BASE_URL}`);
            return BASE_URL;
        }

        // For HTTP URLs (local network), extract host and port
        const urlMatch = BASE_URL.match(/^(https?:\/\/[^:]+)(?::(\d+))?/);
        if (!urlMatch) {
            console.error('❌ [SOCKET] Invalid BASE_URL format:', BASE_URL);
            return BASE_URL;
        }

        const [, host, port] = urlMatch;
        const socketPort = port || '7000';
        const socketURL = `${host}:${socketPort}`;

        console.log(`🔌 [SOCKET] Using HTTP URL: ${socketURL}`);
        return socketURL;
    };

    // Kalman Filter for location smoothing
    const smoothLocation = (newLocation) => {
        if (!newLocation || newLocation.error) return null;

        const { latitude, longitude, accuracy } = newLocation;

        // If accuracy is very poor (>200m), use simple moving average instead
        if (accuracy && accuracy > 200) {
            return applyMovingAverage(newLocation);
        }

        // Kalman filter for better accuracy
        if (!smoothedLocationRef.current) {
            smoothedLocationRef.current = {
                lat: latitude,
                lng: longitude,
                accuracy: accuracy || 50,
                timestamp: Date.now(),
            };
            return smoothedLocationRef.current;
        }

        const prev = smoothedLocationRef.current;
        const dt = (Date.now() - prev.timestamp) / 1000; // seconds

        // Process noise (how much we expect location to change)
        const Q = 0.1;
        // Measurement noise (GPS accuracy)
        const R = accuracy || 50;

        // Prediction step
        const predictedLat = prev.lat;
        const predictedLng = prev.lng;
        const predictedAccuracy = prev.accuracy + Q * dt;

        // Update step
        const K = predictedAccuracy / (predictedAccuracy + R); // Kalman gain
        const smoothedLat = predictedLat + K * (latitude - predictedLat);
        const smoothedLng = predictedLng + K * (longitude - predictedLng);
        const smoothedAccuracy = (1 - K) * predictedAccuracy;

        smoothedLocationRef.current = {
            lat: smoothedLat,
            lng: smoothedLng,
            accuracy: smoothedAccuracy,
            timestamp: Date.now(),
        };

        return smoothedLocationRef.current;
    };

    // Moving average for low accuracy locations
    const applyMovingAverage = (newLocation) => {
        locationHistoryRef.current.push({
            lat: newLocation.latitude,
            lng: newLocation.longitude,
            timestamp: Date.now(),
        });

        // Keep only last 5 locations
        if (locationHistoryRef.current.length > 5) {
            locationHistoryRef.current.shift();
        }

        // Calculate average
        const avgLat = locationHistoryRef.current.reduce((sum, loc) => sum + loc.lat, 0) / locationHistoryRef.current.length;
        const avgLng = locationHistoryRef.current.reduce((sum, loc) => sum + loc.lng, 0) / locationHistoryRef.current.length;

        return {
            lat: avgLat,
            lng: avgLng,
            accuracy: newLocation.accuracy || 100,
            timestamp: Date.now(),
        };
    };

    // Calculate distance between two coordinates (Haversine formula)
    const calculateDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371e3; // Earth radius in meters
        const φ1 = lat1 * Math.PI / 180;
        const φ2 = lat2 * Math.PI / 180;
        const Δφ = (lat2 - lat1) * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;

        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c; // Distance in meters
    };

    // Calculate speed from location history
    const calculateSpeed = () => {
        if (locationHistoryRef.current.length < 2) return 0;

        const locations = locationHistoryRef.current.slice(-2);
        const [loc1, loc2] = locations;
        const distance = calculateDistance(loc1.lat, loc1.lng, loc2.lat, loc2.lng);
        const timeDiff = (loc2.timestamp - loc1.timestamp) / 1000; // seconds

        if (timeDiff === 0) return 0;
        return distance / timeDiff; // meters per second
    };

    // Adaptive update interval based on speed
    const updateAdaptiveInterval = () => {
        const speed = calculateSpeed(); // m/s

        if (speed > 5) { // Moving fast (>18 km/h)
            updateConfigRef.current.currentInterval = updateConfigRef.current.minInterval;
        } else if (speed > 2) { // Moving medium (>7.2 km/h)
            updateConfigRef.current.currentInterval = updateConfigRef.current.minInterval * 2;
        } else if (speed > 0.5) { // Moving slow (>1.8 km/h)
            updateConfigRef.current.currentInterval = updateConfigRef.current.minInterval * 4;
        } else { // Stationary
            updateConfigRef.current.currentInterval = updateConfigRef.current.maxInterval;
        }
    };

    // Process offline queue
    const processOfflineQueue = async () => {
        if (offlineQueueRef.current.length === 0 || !socketRef.current?.connected) {
            return;
        }

        console.log(`📦 [QUEUE] Processing ${offlineQueueRef.current.length} queued locations`);

        // Send queued locations one by one with delay
        while (offlineQueueRef.current.length > 0 && socketRef.current?.connected) {
            const locationData = offlineQueueRef.current.shift();
            try {
                socketRef.current.emit('agent_location_update', locationData);
                await new Promise(resolve => setTimeout(resolve, 100)); // Small delay between sends
            } catch (error) {
                console.error('❌ [QUEUE] Error sending queued location:', error);
                // Put it back at the front if failed
                offlineQueueRef.current.unshift(locationData);
                break;
            }
        }

        if (offlineQueueRef.current.length === 0) {
            console.log('✅ [QUEUE] All queued locations sent');
        }
    };

    useEffect(() => {
        // Check if user is valid and is an agent
        const isValidUser = user && user.id && user.id !== 'N/A' && user.id !== null;
        const userIsAgent = isValidUser && isAgent;

        if (!isValidUser || !userIsAgent) {
            console.log('⏭️ [TRACKING] Skipping - User not an agent or user logged out', {
                hasUser: !!user,
                userId: user?.id,
                isAgent: isAgent
            });

            // IMMEDIATELY stop tracking if user logged out
            if (trackingActive.current) {
                console.log('🛑 [LOGOUT] User logged out - stopping live tracking immediately');
                trackingActive.current = false;

                // Stop location listener
                if (locationListenerRef.current) {
                    locationListenerRef.current();
                    locationListenerRef.current = null;
                }

                // Stop location service
                try {
                    locationService.stopTracking();
                } catch (error) {
                    console.error('❌ [LOGOUT] Error stopping location service:', error);
                }

                // Clear intervals
                if (heartbeatIntervalRef.current) {
                    clearInterval(heartbeatIntervalRef.current);
                    heartbeatIntervalRef.current = null;
                }
                if (periodicCheckIntervalRef.current) {
                    clearInterval(periodicCheckIntervalRef.current);
                    periodicCheckIntervalRef.current = null;
                }
            }

            // Disconnect socket if connected
            if (socketRef.current) {
                console.log('🔌 [LOGOUT] User logged out - disconnecting socket');
                try {
                    socketRef.current.removeAllListeners();
                    socketRef.current.disconnect();
                } catch (error) {
                    console.error('❌ [LOGOUT] Error disconnecting socket:', error);
                }
                socketRef.current = null;
                setSocketConnected(false);
            }

            return;
        }

        // User is valid and is an agent - start tracking
        console.log('✅ [TRACKING] User logged in - starting live tracking for:', user.name, 'ID:', user.id);

        console.log('📡 [INDUSTRY TRACKING] Initializing for:', user.name, 'ID:', user.id);

        let batteryLevel = 100;
        let appStateSubscription = null;

        // Initialize battery level
        DeviceInfo.getPowerState().then(state => {
            batteryLevel = Math.round(state.batteryLevel * 100);
        });

        // Network status monitoring
        networkUnsubscribeRef.current = NetInfo.addEventListener(state => {
            const wasOffline = networkStatus === 'none' || networkStatus === 'unknown';
            const isOnline = state.isConnected && state.isInternetReachable;

            setNetworkStatus(isOnline ? 'online' : 'offline');

            if (wasOffline && isOnline) {
                console.log('🌐 [NETWORK] Connection restored - processing queue');
                processOfflineQueue();
            } else if (!isOnline) {
                console.warn('🌐 [NETWORK] Connection lost - queueing locations');
            }
        });

        // Enhanced Socket Connection
        const connectSocket = () => {
            if (socketRef.current?.connected) {
                console.log('✅ Socket already connected');
                return;
            }

            if (socketRef.current) {
                socketRef.current.removeAllListeners();
                socketRef.current.disconnect();
            }

            const socketURL = getSocketURL();
            const isHttps = BASE_URL.startsWith('https://');
            const isNgrok = BASE_URL.includes('ngrok');

            console.log(`🔌 [SOCKET] Connecting to: ${socketURL}`);
            console.log(`🔌 [SOCKET] HTTPS: ${isHttps}, Ngrok: ${isNgrok}`);

            // Socket.io configuration
            const socketOptions = {
                reconnection: true, // Enable auto-reconnection for background tracking
                reconnectionAttempts: Infinity, // Keep trying to reconnect
                reconnectionDelay: 1000,
                reconnectionDelayMax: 5000,
                timeout: 30000, // Increased timeout for ngrok
                forceNew: false,
                transports: ['websocket', 'polling'], // Use polling as fallback for background
            };

            // For HTTPS/ngrok URLs, prefer websocket first, then polling
            // Socket.io automatically uses WSS for HTTPS URLs
            if (isHttps || isNgrok) {
                socketOptions.transports = ['websocket', 'polling'];
                // Add extra options for ngrok if needed
                if (isNgrok) {
                    socketOptions.upgrade = true;
                    socketOptions.rememberUpgrade = true;
                }
            } else {
                // For HTTP URLs, use both transports
                socketOptions.transports = ['websocket', 'polling'];
            }

            socketRef.current = io(socketURL, socketOptions);

            // Connection Events
            socketRef.current.on('connect', () => {
                console.log('✅ [SOCKET] Connected successfully, ID:', socketRef.current.id);
                setSocketConnected(true);
                reconnectAttemptsRef.current = 0;

                // Send initial location if available
                const lastLocation = locationService.getLastKnownLocation();
                if (lastLocation && !lastLocation.error) {
                    sendLocationUpdate(lastLocation, batteryLevel);
                }

                // Process offline queue
                processOfflineQueue();
            });

            socketRef.current.on('disconnect', (reason) => {
                console.warn('❌ [SOCKET] Disconnected:', reason);
                setSocketConnected(false);

                // Always try to reconnect if tracking is active (for background tracking)
                if (trackingActive.current && user?.id) {
                    console.log('🔄 [SOCKET] Will auto-reconnect (tracking active)');
                } else {
                    console.log('🛑 [SOCKET] Not reconnecting - user logged out or tracking inactive');
                }
            });

            socketRef.current.on('connect_error', (error) => {
                reconnectAttemptsRef.current++;
                console.error(`❌ [SOCKET] Connection error (attempt ${reconnectAttemptsRef.current}):`, error.message);

                // For ngrok, try polling transport earlier if websocket fails
                if (isNgrok && reconnectAttemptsRef.current > 2 && socketRef.current.io.opts.transports[0] === 'websocket') {
                    console.log('🔄 [SOCKET] Ngrok detected - switching to polling transport...');
                    socketRef.current.io.opts.transports = ['polling', 'websocket'];
                    // Try reconnecting with polling
                    setTimeout(() => {
                        if (trackingActive.current && user?.id) {
                            socketRef.current.connect();
                        }
                    }, 1000);
                } else if (reconnectAttemptsRef.current > 5 && socketRef.current.io.opts.transports[0] === 'websocket') {
                    console.log('🔄 [SOCKET] Switching to polling transport...');
                    socketRef.current.io.opts.transports = ['polling', 'websocket'];
                }
            });

            socketRef.current.on('reconnect', (attemptNumber) => {
                console.log(`✅ [SOCKET] Reconnected after ${attemptNumber} attempts`);
                setSocketConnected(true);
                reconnectAttemptsRef.current = 0;
                processOfflineQueue();
            });

            socketRef.current.on('reconnect_attempt', (attemptNumber) => {
                console.log(`🔄 [SOCKET] Reconnection attempt ${attemptNumber}`);
            });

            socketRef.current.on('reconnect_failed', () => {
                console.error('❌ [SOCKET] Reconnection failed - will keep trying');
            });

            // Heartbeat acknowledgment
            socketRef.current.on('heartbeat_ack', () => {
                // Server acknowledged heartbeat
            });
        };

        // Send location update with enhanced validation and smoothing
        const sendLocationUpdate = async (location, battery) => {
            if (location.error) {
                console.warn('⚠️ [TRACKING] Location has error, skipping:', location.error);
                return;
            }

            const { latitude, longitude, accuracy } = location;

            // Validate coordinates
            if (
                !latitude || !longitude ||
                isNaN(latitude) || isNaN(longitude) ||
                latitude < -90 || latitude > 90 ||
                longitude < -180 || longitude > 180
            ) {
                console.warn('⚠️ [TRACKING] Invalid coordinates, skipping');
                return;
            }

            // Apply location smoothing
            const smoothed = smoothLocation(location);
            if (!smoothed) return;

            // Update location history for speed calculation
            locationHistoryRef.current.push({
                lat: smoothed.lat,
                lng: smoothed.lng,
                timestamp: smoothed.timestamp,
            });
            if (locationHistoryRef.current.length > 10) {
                locationHistoryRef.current.shift();
            }

            // Update adaptive interval
            updateAdaptiveInterval();

            // Check if location changed significantly OR if enough time has passed
            const now = Date.now();
            const lastSentTime = lastSentLocationRef.current?.timestamp || 0;
            const timeSinceLastUpdate = now - lastSentTime;

            if (lastSentLocationRef.current) {
                const distance = calculateDistance(
                    lastSentLocationRef.current.latitude,
                    lastSentLocationRef.current.longitude,
                    smoothed.lat,
                    smoothed.lng
                );

                // Send update if:
                // 1. Moved more than threshold, OR
                // 2. More than time threshold has passed
                if (distance < updateConfigRef.current.distanceThreshold &&
                    timeSinceLastUpdate < updateConfigRef.current.timeThreshold) {
                    return; // Skip if not moved significantly and recent update sent
                }
            }

            // Update battery level
            try {
                const powerState = await DeviceInfo.getPowerState();
                battery = Math.round(powerState.batteryLevel * 100);
            } catch (err) {
                console.warn('Could not get battery level:', err);
            }

            const locationData = {
                employee_id: user.id,
                agent_name: user.name || 'Unknown',
                role: user.role || 'Agent',
                latitude: smoothed.lat.toString(),
                longitude: smoothed.lng.toString(),
                battery_percentage: battery,
                accuracy: smoothed.accuracy ? Math.round(smoothed.accuracy) : null,
                timestamp: new Date().toISOString(),
                speed: calculateSpeed(), // Include speed for server-side processing
            };

            // Check network status
            const netInfo = await NetInfo.fetch();
            const isOnline = netInfo.isConnected && netInfo.isInternetReachable;

            // CRITICAL: Ensure socket is connected (especially important for background)
            if (!socketRef.current?.connected) {
                console.log('🔄 [TRACKING] Socket not connected, attempting to reconnect...');
                if (trackingActive.current && user?.id) {
                    connectSocket();
                    // Wait a moment for connection
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
            }

            // Retry once if still not connected
            if (!socketRef.current?.connected && trackingActive.current && user?.id) {
                console.log('🔄 [TRACKING] Socket still not connected, retrying...');
                connectSocket();
                await new Promise(resolve => setTimeout(resolve, 1000));
            }

            if (!socketRef.current?.connected || !isOnline) {
                // Queue for later if offline or socket disconnected
                offlineQueueRef.current.push(locationData);
                // Limit queue size to prevent memory issues
                if (offlineQueueRef.current.length > 100) {
                    offlineQueueRef.current.shift(); // Remove oldest
                }
                const source = AppState.currentState === 'background' ? '[BACKGROUND]' : '[FOREGROUND]';
                console.log(`${source} 📦 [QUEUE] Queued location (queue size: ${offlineQueueRef.current.length}), Socket: ${socketRef.current?.connected ? 'connected' : 'disconnected'}, Online: ${isOnline}`);
                return;
            }

            try {
                socketRef.current.emit('agent_location_update', locationData);
                lastSentLocationRef.current = {
                    latitude: smoothed.lat,
                    longitude: smoothed.lng,
                    timestamp: Date.now()
                };

                const source = AppState.currentState === 'background' ? '[BACKGROUND]' : '[FOREGROUND]';
                console.log(`${source} 📤 [TRACKING] Sent update - Lat: ${smoothed.lat.toFixed(6)}, Lng: ${smoothed.lng.toFixed(6)}, Accuracy: ${smoothed.accuracy ? smoothed.accuracy.toFixed(1) + 'm' : 'N/A'}, Battery: ${battery}%, Speed: ${calculateSpeed().toFixed(1)}m/s`);
            } catch (error) {
                console.error('❌ [TRACKING] Error sending location:', error);
                // Queue for retry
                offlineQueueRef.current.push(locationData);
            }
        };

        // Heartbeat mechanism
        const sendHeartbeat = () => {
            if (socketRef.current?.connected) {
                socketRef.current.emit('heartbeat', {
                    employee_id: user.id,
                    timestamp: new Date().toISOString(),
                });
            }
        };

        // Start location tracking
        const startStreaming = async () => {
            if (trackingActive.current) {
                console.log('⚠️ [TRACKING] Already active');
                return;
            }

            // Connect socket first
            connectSocket();

            // Start location tracking with optimized settings
            const started = await locationService.startTracking({
                enableHighAccuracy: true,
                timeout: 30000,
                maximumAge: 10000,
                distanceFilter: 0,
            });

            if (started) {
                trackingActive.current = true;

                // Add location listener (foreground)
                locationListenerRef.current = locationService.addListener(async (location) => {
                    if (location && !location.error) {
                        await sendLocationUpdate(location, batteryLevel);
                    } else if (location?.error) {
                        console.warn('⚠️ [TRACKING] Location error:', location.error);

                        if (location.shouldRetry && trackingActive.current) {
                            console.log('🔄 [TRACKING] Attempting to restart location tracking...');
                            setTimeout(async () => {
                                if (trackingActive.current) {
                                    const restarted = await locationService.startTracking({
                                        enableHighAccuracy: true,
                                        timeout: 30000,
                                        maximumAge: 10000,
                                        distanceFilter: 0,
                                    });
                                    if (restarted) {
                                        console.log('✅ [TRACKING] Location tracking restarted successfully');
                                    }
                                }
                            }, 5000);
                        }
                    }
                });

                // Add background location listener (from foreground service)
                if (locationServiceBridge.isAvailable()) {
                    console.log('🔧 [TRACKING] Setting up background location listener...');
                    backgroundLocationListenerRef.current = locationServiceBridge.addListener(async (location) => {
                        if (location && trackingActive.current) {
                            console.log('📍 [BACKGROUND] Received location update from foreground service - Lat:', location.latitude, 'Lng:', location.longitude);
                            // Ensure socket is connected before sending
                            if (!socketRef.current?.connected) {
                                console.log('🔄 [BACKGROUND] Socket disconnected, reconnecting...');
                                connectSocket();
                                // Wait a bit for connection
                                await new Promise(resolve => setTimeout(resolve, 1000));
                            }
                            await sendLocationUpdate(location, batteryLevel);
                        } else {
                            console.warn('⚠️ [BACKGROUND] Location update received but tracking not active or invalid location');
                        }
                    });
                    console.log('✅ [TRACKING] Background location listener added successfully');
                } else {
                    console.warn('⚠️ [TRACKING] Background location bridge not available');
                }

                // Periodic location check with adaptive interval
                const schedulePeriodicUpdate = () => {
                    if (periodicCheckIntervalRef.current) {
                        clearInterval(periodicCheckIntervalRef.current);
                    }

                    periodicCheckIntervalRef.current = setInterval(async () => {
                        if (trackingActive.current && socketRef.current?.connected) {
                            try {
                                const currentLocation = await locationService.getCurrentLocation({
                                    enableHighAccuracy: false,
                                    timeout: 10000,
                                    maximumAge: 30000,
                                });

                                if (currentLocation && !currentLocation.error) {
                                    await sendLocationUpdate(currentLocation, batteryLevel);
                                }

                                // Update interval based on current speed
                                updateAdaptiveInterval();

                                // Reschedule with new interval
                                schedulePeriodicUpdate();
                            } catch (error) {
                                console.warn('⚠️ [TRACKING] Periodic location check failed:', error.message);
                            }
                        }
                    }, updateConfigRef.current.currentInterval);
                };

                schedulePeriodicUpdate();

                // Heartbeat every 30 seconds
                heartbeatIntervalRef.current = setInterval(() => {
                    sendHeartbeat();
                }, 30000);

                console.log('✅ [TRACKING] Location streaming started');
            } else {
                console.error('❌ [TRACKING] Failed to start location tracking');
            }
        };

        // Handle app state changes
        const handleAppStateChange = (nextAppState) => {
            if (nextAppState === 'active' && trackingActive.current) {
                console.log('📱 [APP] App moved to foreground - ensuring tracking active');
                if (!socketRef.current?.connected) {
                    connectSocket();
                }
                processOfflineQueue();
            } else if (nextAppState === 'background' || nextAppState === 'inactive') {
                console.log('📱 [APP] App moved to background - foreground service will continue tracking');
                // CRITICAL: Keep socket connected for background updates
                if (!socketRef.current?.connected && trackingActive.current) {
                    console.log('🔄 [APP] Reconnecting socket for background tracking');
                    connectSocket();
                } else if (socketRef.current?.connected) {
                    console.log('✅ [APP] Socket already connected - ready for background updates');
                }

                // Ensure foreground service is running
                if (locationServiceBridge.isAvailable() && trackingActive.current) {
                    console.log('🔧 [APP] Ensuring foreground service is running for background tracking');
                    try {
                        locationServiceBridge.startForegroundService();
                    } catch (error) {
                        console.error('❌ [APP] Error ensuring foreground service:', error);
                    }
                }
            }
        };

        // Start tracking
        startStreaming();

        // Subscribe to app state changes
        appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

        // Cleanup - This runs when user logs out or component unmounts
        return () => {
            console.log('🛑 [INDUSTRY TRACKING] Cleaning up - stopping live tracking...');

            // IMMEDIATELY stop tracking - this is critical for logout
            trackingActive.current = false;
            console.log('🛑 [LOGOUT] Live tracking stopped immediately');

            // Stop location listener first
            if (locationListenerRef.current) {
                console.log('🛑 [LOGOUT] Stopping location listener...');
                locationListenerRef.current();
                locationListenerRef.current = null;
            }

            // Stop background location listener
            if (backgroundLocationListenerRef.current) {
                console.log('🛑 [LOGOUT] Stopping background location listener...');
                backgroundLocationListenerRef.current();
                backgroundLocationListenerRef.current = null;
            }

            // Stop location service
            try {
                locationService.stopTracking();
                console.log('🛑 [LOGOUT] Location service stopped');
            } catch (error) {
                console.error('❌ [LOGOUT] Error stopping location service:', error);
            }

            // Clear all intervals
            if (heartbeatIntervalRef.current) {
                clearInterval(heartbeatIntervalRef.current);
                heartbeatIntervalRef.current = null;
                console.log('🛑 [LOGOUT] Heartbeat interval cleared');
            }

            if (periodicCheckIntervalRef.current) {
                clearInterval(periodicCheckIntervalRef.current);
                periodicCheckIntervalRef.current = null;
                console.log('🛑 [LOGOUT] Periodic check interval cleared');
            }

            // Disconnect socket properly - this will trigger server-side offline marking
            if (socketRef.current) {
                console.log('🔌 [LOGOUT] Disconnecting socket...');
                try {
                    socketRef.current.removeAllListeners();
                    socketRef.current.disconnect();
                    console.log('✅ [LOGOUT] Socket disconnected - server will mark user offline');
                } catch (error) {
                    console.error('❌ [LOGOUT] Error disconnecting socket:', error);
                }
                socketRef.current = null;
                setSocketConnected(false);
            }

            // Clean up app state subscription
            if (appStateSubscription) {
                appStateSubscription.remove();
            }

            // Clean up network listener
            if (networkUnsubscribeRef.current) {
                networkUnsubscribeRef.current();
            }

            // Clear all refs
            lastSentLocationRef.current = null;
            reconnectAttemptsRef.current = 0;
            offlineQueueRef.current = [];
            locationHistoryRef.current = [];
            smoothedLocationRef.current = null;

            console.log('✅ [LOGOUT] Live tracking cleanup complete - user is now offline');
        };
    }, [user?.id, isAgent, user?.name, user?.role]);

    return null;
};

export default LiveTrackingEmitter;
