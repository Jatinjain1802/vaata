import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Linking,
  Platform,
  Animated,
  PanResponder,
  Easing,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../../Config/api';

const { width, height } = Dimensions.get('window');

// Animated Marker Component for smooth interactions
const AnimatedMarker = React.memo(({ shop, isSelected, onPress, getStatusColor }) => {
  // Validate coordinates first
  if (!shop.location) return null;

  const lat = Number(shop.location.lat);
  const lng = Number(shop.location.lng);

  if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }

  const scaleAnim = useRef(new Animated.Value(1)).current;
  // State to control rendering of the marker custom view to prevent flickering
  const [tracksViewChanges, setTracksViewChanges] = useState(true);

  // When selection or status changes, we need to re-render the view
  useEffect(() => {
    setTracksViewChanges(true);

    // Stop tracking after a short delay to allow render to settle
    // This is crucial for performance and prevents "blinking"
    const timer = setTimeout(() => {
      setTracksViewChanges(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [isSelected, shop.status, shop.visitSequence]);

  useEffect(() => {
    if (isSelected) {
      Animated.spring(scaleAnim, {
        toValue: 1.2,
        useNativeDriver: true,
        tension: 300,
        friction: 7,
      }).start();
    } else {
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 300,
        friction: 7,
      }).start();
    }
  }, [isSelected]);

  const handlePress = React.useCallback(() => {
    if (onPress) {
      onPress(shop);
    }
  }, [onPress, shop]);

  return (
    <Marker
      identifier={`shop-${shop.id}`}
      coordinate={{ latitude: lat, longitude: lng }}
      title={shop.shopName}
      description={`Sequence: ${shop.visitSequence} | ${shop.status}`}
      anchor={{ x: 0.5, y: 0.5 }}
      onPress={handlePress}
      tracksViewChanges={tracksViewChanges}
      style={{ zIndex: isSelected ? 999 : 1 }}
    >
      <Animated.View
        style={[
          styles.markerContainer,
          {
            transform: [{ scale: scaleAnim }],
          },
        ]}>
        <View
          style={[
            styles.markerBadge,
            {
              backgroundColor: getStatusColor(shop.status),
              borderColor: isSelected ? '#fff' : 'transparent',
              borderWidth: isSelected ? 3 : 0,
            },
          ]}>
          <Text style={styles.markerText}>{shop.visitSequence}</Text>
        </View>
        {isSelected && (
          /* Simple static highlight ring instead of infinite animation to prevent crashes */
          <View style={{
            position: 'absolute',
            top: -5, left: -5, right: -5, bottom: -5,
            borderColor: '#E06C0E',
            borderWidth: 2,
            borderRadius: 20,
            opacity: 0.5
          }} />
        )}
      </Animated.View>
    </Marker>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.shop.id === nextProps.shop.id &&
    prevProps.shop.status === nextProps.shop.status &&
    prevProps.shop.visitSequence === nextProps.shop.visitSequence
    // onPress is purposely excluded from comparison as we handle it inside with a wrapper
    // but better to have stable onPress from parent too.
  );
});

export default function ViewRouteMapScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { shops: initialShops = [], date } = route.params || {}; // Get date from params
  const [shops, setShops] = useState(initialShops); // Local state for shops
  const [selectedShop, setSelectedShop] = useState(null);
  const [mapLoading, setMapLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const mapRef = useRef(null);

  // Fetch latest data when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      const fetchLatestData = async () => {
        if (!date) return;
        try {
          const employeeId = await AsyncStorage.getItem('userId');
          const token = await AsyncStorage.getItem('authToken');
          if (!employeeId || !token) return;

          const response = await axios.get(
            API.DAY_PLAN_WITH_DETAILS(date, employeeId),
            { headers: { Authorization: `Bearer ${token}` } }
          );

          // Transform logic matching DayPlanScreen
          const transformedData = response.data.flatMap(plan =>
            (plan.leads || []).map((lead, index) => {
              let lat = null;
              let lng = null;

              if (lead.lat != null && lead.lat !== '') {
                const parsedLat = typeof lead.lat === 'string' ? parseFloat(lead.lat) : Number(lead.lat);
                if (!isNaN(parsedLat) && parsedLat >= -90 && parsedLat <= 90) {
                  lat = parsedLat;
                }
              }

              if (lead.lng != null && lead.lng !== '') {
                const parsedLng = typeof lead.lng === 'string' ? parseFloat(lead.lng) : Number(lead.lng);
                if (!isNaN(parsedLng) && parsedLng >= -180 && parsedLng <= 180) {
                  lng = parsedLng;
                }
              }

              const hasValidLocation = lat != null && lng != null;

              // Format datetime for display
              const formatDateTime = (dateTimeStr) => {
                if (!dateTimeStr) return null;
                const date = new Date(dateTimeStr);
                return date.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true
                });
              };

              return {
                shopId: lead.id,
                id: `${plan.id}-${lead.id}`,
                shopName: lead.shop_name,
                shopOwner: lead.person_name,
                address: lead.address || `${lead.city}, ${lead.state}`,
                contact: lead.phone,
                scheduledTime: '09:00 AM - 06:00 PM',
                visitSequence: index + 1,
                status: lead.visit_status || plan.status, // Use individual visit status if available
                visitId: lead.visitId || null,
                checkInTime: formatDateTime(lead.checkInTime),
                checkOutTime: formatDateTime(lead.checkOutTime),
                distance: '--- km',
                shopType: 'Retail',
                priority: 'Medium',
                crmNotes: plan.remarks,
                assignedBy: plan.created_by,
                visitDuration: '30 min',
                location: hasValidLocation ? {
                  lat: lat,
                  lng: lng,
                } : null,
              };
            })
          );

          // Update state with fresh data
          setShops(transformedData);
          console.log("Updated Route Map Data with", transformedData.length, "shops");

        } catch (error) {
          console.error("Error refreshing route map:", error);
        }
      };

      fetchLatestData();
    }, [date]) // Depend on date
  );

  // Bottom sheet animation
  const bottomSheetHeight = height * 0.7; // 70% of screen height when expanded
  const collapsedHeight = 80; // Collapsed height showing just the handle
  const translateY = useRef(new Animated.Value(bottomSheetHeight - collapsedHeight)).current;
  const [isExpanded, setIsExpanded] = useState(false);

  // Sort shops by visit sequence - memoized for performance
  const sortedShops = useMemo(() => {
    return [...shops].sort((a, b) => a.visitSequence - b.visitSequence);
  }, [shops]);

  // Filter shops with valid locations for markers
  const shopsWithValidLocation = useMemo(() => {
    return sortedShops.filter(shop => {
      const lat = shop.location?.lat;
      const lng = shop.location?.lng;
      return lat != null && lng != null &&
        !isNaN(lat) && !isNaN(lng) &&
        typeof lat === 'number' && typeof lng === 'number' &&
        lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
    });
  }, [sortedShops]);

  // Debug log
  useEffect(() => {
    console.log(`🗺️ [MAP] ========== MAP DEBUG INFO ==========`);
    console.log(`🗺️ [MAP] Total shops received: ${shops.length}`);
    console.log(`🗺️ [MAP] Sorted shops: ${sortedShops.length}`);
    console.log(`🗺️ [MAP] Shops with valid locations: ${shopsWithValidLocation.length}`);
    console.log(`🗺️ [MAP] Map ready: ${mapReady}`);

    if (shops.length > 0) {
      console.log(`🗺️ [MAP] First shop sample:`, {
        id: shops[0].id,
        name: shops[0].shopName,
        location: shops[0].location,
        hasLocation: !!shops[0].location,
        lat: shops[0].location?.lat,
        lng: shops[0].location?.lng,
        latType: typeof shops[0].location?.lat,
        lngType: typeof shops[0].location?.lng,
      });
    }

    if (shopsWithValidLocation.length > 0) {
      console.log(`🗺️ [MAP] Shops with valid locations:`, shopsWithValidLocation.map(s => ({
        id: s.id,
        name: s.shopName,
        lat: s.location?.lat,
        lng: s.location?.lng,
        sequence: s.visitSequence
      })));
    }

    if (shopsWithValidLocation.length === 0 && sortedShops.length > 0) {
      console.warn('⚠️ [MAP] No shops have valid location coordinates. Markers will not be displayed.');
      console.warn('⚠️ [MAP] Sample shop data:');
      sortedShops.slice(0, 3).forEach((shop, idx) => {
        console.warn(`  Shop ${idx + 1}:`, {
          name: shop.shopName,
          location: shop.location,
          lat: shop.location?.lat,
          lng: shop.location?.lng,
        });
      });
    }
    console.log(`🗺️ [MAP] ====================================`);
  }, [shops, sortedShops, shopsWithValidLocation, mapReady]);


  // Calculate region to fit all markers - optimized
  const calculateMapRegion = useMemo(() => {
    if (shopsWithValidLocation.length === 0) {
      return {
        latitude: 28.6139,
        longitude: 77.2090,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      };
    }

    const latitudes = shopsWithValidLocation.map(shop => shop.location.lat);
    const longitudes = shopsWithValidLocation.map(shop => shop.location.lng);

    if (latitudes.length === 0 || longitudes.length === 0) {
      return {
        latitude: 28.6139,
        longitude: 77.2090,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      };
    }

    const minLat = Math.min(...latitudes);
    const maxLat = Math.max(...latitudes);
    const minLng = Math.min(...longitudes);
    const maxLng = Math.max(...longitudes);

    const latDelta = Math.max((maxLat - minLat) * 1.5, 0.01) || 0.1;
    const lngDelta = Math.max((maxLng - minLng) * 1.5, 0.01) || 0.1;

    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta: Math.max(latDelta, 0.05),
      longitudeDelta: Math.max(lngDelta, 0.05),
    };
  }, [shopsWithValidLocation]);

  const [mapRegion] = useState(calculateMapRegion);

  // Smooth map initialization and fit to bounds
  useEffect(() => {
    if (mapReady && mapRef.current && shopsWithValidLocation.length > 0) {
      const coordinates = shopsWithValidLocation.map(shop => ({
        latitude: shop.location.lat,
        longitude: shop.location.lng,
      }));

      // Delay to ensure map is fully rendered
      setTimeout(() => {
        mapRef.current?.fitToCoordinates(coordinates, {
          edgePadding: { top: 100, right: 50, bottom: 350, left: 50 },
          animated: true,
        });
      }, 300);
    }
  }, [mapReady, shopsWithValidLocation]);



  // Smooth camera transition to shop location
  const navigateToShop = React.useCallback((shop) => {
    const lat = shop.location?.lat;
    const lng = shop.location?.lng;

    if (!mapRef.current ||
      lat == null || lng == null ||
      isNaN(lat) || isNaN(lng) ||
      typeof lat !== 'number' || typeof lng !== 'number' ||
      lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return;
    }

    setSelectedShop(shop);

    // Smooth camera animation to shop location with optimal zoom
    mapRef.current.animateToRegion(
      {
        latitude: lat,
        longitude: lng,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      },
      600 // Smooth animation duration
    );
  }, []); // Dependencies

  const handleMarkerPress = React.useCallback((shop) => {
    navigateToShop(shop);
  }, [navigateToShop]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed':
        return '#4CAF50';
      case 'Checked In':
        return '#2196F3';
      case 'Pending':
        return '#FFA500';
      default:
        return '#E06C0E';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'High':
        return '#FF4444';
      case 'Medium':
        return '#FFA500';
      case 'Low':
        return '#4CAF50';
      default:
        return '#E06C0E';
    }
  };

  const openInMaps = (shop) => {
    const lat = shop.location?.lat;
    const lng = shop.location?.lng;

    if (lat == null || lng == null ||
      isNaN(lat) || isNaN(lng) ||
      typeof lat !== 'number' || typeof lng !== 'number' ||
      lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      console.warn('Shop location not available');
      return;
    }
    const latLng = `${lat},${lng}`;
    const label = encodeURIComponent(shop.shopName || 'Shop');

    const url = Platform.select({
      ios: `maps://maps.apple.com/?daddr=${latLng}&dirflg=d`,
      android: `google.navigation:q=${latLng}`,
    });

    Linking.canOpenURL(url)
      .then(supported => {
        if (supported) {
          return Linking.openURL(url);
        } else {
          // Fallback to web maps
          const webUrl = Platform.select({
            ios: `https://maps.apple.com/?daddr=${latLng}`,
            android: `https://www.google.com/maps/dir/?api=1&destination=${latLng}`,
          });
          return Linking.openURL(webUrl);
        }
      })
      .catch(err => console.error('Error opening maps:', err));
  };

  const openRouteInMaps = () => {
    const validShops = shopsWithValidLocation;

    if (validShops.length === 0) {
      console.warn('No valid shop locations available');
      return;
    }

    // Sort by sequence to ensure logical route
    const sortedValidShops = [...validShops].sort((a, b) => a.visitSequence - b.visitSequence);

    // Destination is the last shop
    const lastShop = sortedValidShops[sortedValidShops.length - 1];
    const destination = `${lastShop.location.lat},${lastShop.location.lng}`;

    // Waypoints are all valid shops EXCEPT the last one (which is destination)
    // Note: Google Maps has a limit on waypoints, but we send all valid ones here.
    const waypoints = sortedValidShops
      .slice(0, sortedValidShops.length - 1)
      .map(shop => `${shop.location.lat},${shop.location.lng}`)
      .join('|');

    // Construct Universal Google Maps URL
    // This works on Android and iOS (if Google Maps is installed or via browser)
    // api=1 ensures it uses the cross-platform API
    const url = `https://www.google.com/maps/dir/?api=1&destination=${destination}&waypoints=${waypoints}&travelmode=driving`;

    Linking.openURL(url).catch(err => {
      console.error('Error opening maps:', err);
      // Fallback for iOS Apple Maps if Google Maps fails/not installed (though URL schema usually opens browser)
      if (Platform.OS === 'ios') {
        const appleUrl = `http://maps.apple.com/?daddr=${destination}&dirflg=d`;
        Linking.openURL(appleUrl);
      }
    });
  };

  const calculateTotalDistance = () => {
    if (shopsWithValidLocation.length < 2) return '0.0';

    const R = 6371; // Radius of the earth in km
    const deg2rad = (deg) => deg * (Math.PI / 180);

    let total = 0;
    for (let i = 0; i < shopsWithValidLocation.length - 1; i++) {
      const loc1 = shopsWithValidLocation[i].location;
      const loc2 = shopsWithValidLocation[i + 1].location;

      const dLat = deg2rad(loc2.lat - loc1.lat);
      const dLon = deg2rad(loc2.lng - loc1.lng);

      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(loc1.lat)) * Math.cos(deg2rad(loc2.lat)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);

      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      total += R * c;
    }
    return total.toFixed(1);
  };

  const calculateEstimatedTime = () => {
    // Sum of all visit durations
    let totalMinutes = 0;
    sortedShops.forEach(shop => {
      const duration = parseInt(shop.visitDuration);
      totalMinutes += duration;
    });
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  // Bottom sheet animation functions
  const expandBottomSheet = () => {
    setIsExpanded(true);
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      tension: 50,
      friction: 8,
    }).start();
  };

  const collapseBottomSheet = () => {
    setIsExpanded(false);
    Animated.spring(translateY, {
      toValue: bottomSheetHeight - collapsedHeight,
      useNativeDriver: true,
      tension: 50,
      friction: 8,
    }).start();
  };

  // PanResponder for swipe gestures - only on handle area
  const handlePanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dy) > 5;
      },
      onPanResponderGrant: () => {
        translateY.setOffset(translateY._value);
        translateY.setValue(0);
      },
      onPanResponderMove: (_, gestureState) => {
        const currentOffset = translateY._offset;
        const newValue = currentOffset + gestureState.dy;
        const maxValue = bottomSheetHeight - collapsedHeight;
        const minValue = 0;

        // Limit the movement range
        if (newValue >= minValue && newValue <= maxValue) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        translateY.flattenOffset();

        // If it's a tap (very small movement), toggle
        if (Math.abs(gestureState.dy) < 10 && Math.abs(gestureState.vy) < 0.5) {
          toggleBottomSheet();
          return;
        }

        const threshold = (bottomSheetHeight - collapsedHeight) / 3;
        const velocity = gestureState.vy;

        // Use velocity and position to determine action
        if (gestureState.dy < -threshold || (gestureState.dy < 0 && velocity < -0.5)) {
          expandBottomSheet();
        } else if (gestureState.dy > threshold || (gestureState.dy > 0 && velocity > 0.5)) {
          collapseBottomSheet();
        } else {
          // Snap back to current state
          if (isExpanded) {
            expandBottomSheet();
          } else {
            collapseBottomSheet();
          }
        }
      },
    }),
  ).current;

  const toggleBottomSheet = () => {
    if (isExpanded) {
      collapseBottomSheet();
    } else {
      expandBottomSheet();
    }
  };

  return (
    <View style={styles.container}>
      {/* Map View - Full Screen */}
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          style={styles.map}
          initialRegion={mapRegion}
          showsUserLocation={true}
          showsMyLocationButton={true}
          showsCompass={true}
          toolbarEnabled={false}
          onMapReady={() => {
            setMapLoading(false);
            setMapReady(true);
          }}
          loadingEnabled={true}
          loadingIndicatorColor="#E06C0E"
          loadingBackgroundColor="#fff"
          mapType="standard"
          pitchEnabled={false}
          rotateEnabled={true}
          scrollEnabled={true}
          zoomEnabled={true}
          zoomControlEnabled={Platform.OS === 'android'}
          moveOnMarkerPress={false}
          onPress={() => setSelectedShop(null)}>

          {/* Route Polyline - Smooth and optimized */}


          {/* Test Marker - Always show to verify markers work */}
          <Marker
            coordinate={{
              latitude: 28.6139,
              longitude: 77.2090,
            }}
            title="Test Marker"
            description="If you see this, markers work!"
            pinColor="red"
          />

          {/* Shop Markers - Using custom AnimatedMarker */}
          {shopsWithValidLocation.length > 0 && shopsWithValidLocation.map((shop) => {
            // Double-check coordinates before rendering
            const lat = shop.location?.lat;
            const lng = shop.location?.lng;

            console.log(`📍 [MAP] Rendering marker for ${shop.shopName}: lat=${lat}, lng=${lng}, type=${typeof lat}`);

            if (lat == null || lng == null || isNaN(lat) || isNaN(lng)) {
              console.warn(`⚠️ [MAP] Skipping marker for shop ${shop.shopName} - invalid coordinates`);
              return null;
            }

            return (
              <AnimatedMarker
                key={shop.id}
                shop={shop}
                isSelected={selectedShop?.id === shop.id}
                onPress={handleMarkerPress}
                getStatusColor={getStatusColor}
              />
            );
          })}

          {shopsWithValidLocation.length === 0 && sortedShops.length > 0 && (
            <View style={{ position: 'absolute', top: 100, left: 20, right: 20, backgroundColor: 'rgba(255,255,255,0.9)', padding: 10, borderRadius: 8 }}>
              <Text style={{ color: '#E06C0E', fontSize: 14, fontWeight: 'bold' }}>
                ⚠️ No shops with valid coordinates
              </Text>
              <Text style={{ color: '#666', fontSize: 12, marginTop: 4 }}>
                Total shops: {sortedShops.length}
              </Text>
            </View>
          )}
        </MapView>

        {mapLoading && (
          <View style={styles.mapLoadingOverlay}>
            <ActivityIndicator size="large" color="#E06C0E" />
            <Text style={styles.loadingText}>Loading map...</Text>
          </View>
        )}

        {/* Show message if no shops have valid locations */}
        {!mapLoading && sortedShops.length > 0 && shopsWithValidLocation.length === 0 && (
          <View style={styles.noLocationOverlay}>
            <MaterialCommunityIcons name="map-marker-off" size={48} color="#999" />
            <Text style={styles.noLocationText}>No Location Data Available</Text>
            <Text style={styles.noLocationSubtext}>
              {sortedShops.length} shop{sortedShops.length > 1 ? 's' : ''} in day plan but no valid coordinates found
            </Text>
          </View>
        )}
      </View>

      {/* Overlay Content at Bottom */}
      <View style={styles.overlayContainer}>
        {/* Route Summary */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Ionicons name="location" size={20} color="#E06C0E" />
              <Text style={styles.summaryLabel}>Total Distance</Text>
              <Text style={styles.summaryValue}>
                {calculateTotalDistance()} km
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Ionicons name="time-outline" size={20} color="#E06C0E" />
              <Text style={styles.summaryLabel}>Est. Time</Text>
              <Text style={styles.summaryValue}>
                {calculateEstimatedTime()}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <MaterialCommunityIcons name="store" size={20} color="#E06C0E" />
              <Text style={styles.summaryLabel}>Shops</Text>
              <Text style={styles.summaryValue}>{sortedShops.length}</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          <TouchableOpacity
            style={styles.navigateButton}
            onPress={openRouteInMaps}>
            <Ionicons name="navigate" size={20} color="#fff" />
            <Text style={styles.navigateButtonText}>Open in Maps App</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Swipeable Bottom Sheet */}
      <Animated.View
        style={[
          styles.bottomSheet,
          {
            height: bottomSheetHeight,
            transform: [{ translateY: translateY }],
          },
        ]}>
        {/* Handle Bar */}
        <View
          style={styles.handleContainer}
          {...handlePanResponder.panHandlers}>
          <View style={styles.handleTouchable}>
            <View style={styles.handleBar} />
            <Text style={styles.handleText}>Route Sequence</Text>
            <Ionicons
              name={isExpanded ? 'chevron-down' : 'chevron-up'}
              size={20}
              color="#666"
              style={styles.handleIcon}
            />
          </View>
        </View>

        {/* Shop List Content */}
        <ScrollView
          style={styles.shopList}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled={true}>
          {sortedShops.map((shop, index) => (
            <TouchableOpacity
              key={shop.id}
              style={[
                styles.shopCard,
                selectedShop?.id === shop.id && styles.selectedShopCard,
              ]}
              onPress={() => {
                navigateToShop(shop);
                // Small delay for smooth animation before navigation
                setTimeout(() => {
                  navigation.navigate('ShopDetail', { shop });
                }, 300);
              }}
              activeOpacity={0.7}>
              {/* Sequence Number */}
              <View style={styles.sequenceContainer}>
                <View
                  style={[
                    styles.sequenceBadge,
                    { backgroundColor: getStatusColor(shop.status) },
                  ]}>
                  <Text style={styles.sequenceText}>{shop.visitSequence}</Text>
                </View>
                {index < sortedShops.length - 1 && (
                  <View style={styles.connectorLine} />
                )}
              </View>

              {/* Shop Info */}
              <View style={styles.shopInfo}>
                <View style={styles.shopHeader}>
                  <Text style={styles.shopName}>{shop.shopName}</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(shop.status) + '20' },
                    ]}>
                    <Text
                      style={[
                        styles.statusBadgeText,
                        { color: getStatusColor(shop.status) },
                      ]}>
                      {shop.status}
                    </Text>
                  </View>
                </View>

                <View style={styles.shopDetails}>
                  <View style={styles.detailRow}>
                    <Ionicons name="time-outline" size={14} color="#666" />
                    <Text style={styles.detailText}>{shop.scheduledTime}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="location-outline" size={14} color="#666" />
                    <Text style={styles.detailText} numberOfLines={1}>
                      {shop.address}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                      <View
                        style={[
                          styles.priorityDot,
                          { backgroundColor: getPriorityColor(shop.priority) },
                        ]}
                      />
                      <Text style={styles.metaText}>{shop.priority}</Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Ionicons name="navigate-outline" size={14} color="#666" />
                      <Text style={styles.metaText}>{shop.distance}</Text>
                    </View>
                  </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.actionButtonsRow}>
                  <TouchableOpacity
                    style={styles.directionsButton}
                    onPress={() => {
                      navigateToShop(shop);
                      setTimeout(() => openInMaps(shop), 300);
                    }}
                    activeOpacity={0.7}>
                    <Ionicons name="navigate" size={16} color="#E06C0E" />
                    <Text style={styles.directionsText}>Navigate</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.focusButton}
                    onPress={() => navigateToShop(shop)}
                    activeOpacity={0.7}>
                    <Ionicons name="locate" size={16} color="#2196F3" />
                    <Text style={styles.focusText}>Focus</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  mapContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '90%',
    backgroundColor: '#F5F5F5',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  mapLoadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  noLocationOverlay: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    transform: [{ translateY: -50 }],
  },
  noLocationText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    textAlign: 'center',
  },
  noLocationSubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  markerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 50,
    height: 50,
  },
  markerBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 8,
    zIndex: 1,
  },
  markerText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  markerPulse: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(224, 108, 14, 0.4)',
    borderWidth: 2,
    borderColor: '#E06C0E',
    zIndex: 0,
  },
  overlayContainer: {
    position: 'absolute',
    bottom: 80, // Position above collapsed bottom sheet
    left: 0,
    right: 0,
    backgroundColor: 'transparent',
  },
  mapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  mapPlaceholderText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 12,
  },
  mapPlaceholderSubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  mapNote: {
    fontSize: 11,
    color: '#999',
    marginTop: 8,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  summaryContainer: {
    backgroundColor: '#F8F9FA',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
    gap: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
  },
  actionContainer: {
    padding: 16,
    borderBottomWidth: 1,
    backgroundColor: '#fff',
    borderBottomColor: '#E0E0E0',
  },
  navigateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E06C0E',
    borderRadius: 12,
    paddingVertical: 14,
    gap: 8,
  },
  navigateButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  handleContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  handleTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    position: 'relative',
    minHeight: 50,
  },
  handleBar: {
    position: 'absolute',
    top: 8,
    width: 40,
    height: 4,
    backgroundColor: '#D0D0D0',
    borderRadius: 2,
  },
  handleText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginVertical: 10,
  },
  handleIcon: {
    position: 'absolute',
    right: 16,
  },
  shopList: {
    flex: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 16,
  },
  shopCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,

  },
  selectedShopCard: {
    borderColor: '#E06C0E',
    borderWidth: 2,
    backgroundColor: '#FFF9F5',
  },
  sequenceContainer: {
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
  },
  sequenceBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  sequenceText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  connectorLine: {
    width: 2,
    height: 60,
    backgroundColor: '#E0E0E0',
    marginTop: 4,
    position: 'absolute',
    top: 40,
  },
  shopInfo: {
    flex: 1,
  },
  shopHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  shopName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    flex: 1,
  },
  statusBadge: {
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 8,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  shopDetails: {
    marginBottom: 12,
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 13,
    color: '#666',
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#666',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  directionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E06C0E',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flex: 1,
    gap: 6,
    backgroundColor: '#FFF9F5',
  },
  directionsText: {
    color: '#E06C0E',
    fontSize: 13,
    fontWeight: '600',
  },
  focusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#2196F3',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flex: 1,
    gap: 6,
    backgroundColor: '#E3F2FD',
  },
  focusText: {
    color: '#2196F3',
    fontSize: 13,
    fontWeight: '600',
  },
});


