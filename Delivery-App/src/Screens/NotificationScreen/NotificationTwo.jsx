import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, RefreshControl } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { format } from 'date-fns';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useNotification } from '../../Context/NotificationContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API, BASE_URL } from '../../Config/api';
import io from 'socket.io-client';

// ─── Constants ───────────────────────────────────────────────────────────────
// PAGE_SIZE = number of notifications fetched per API call (one "page")
const PAGE_SIZE = 15;

// ─── Helper: Fix rupee symbol in notification messages ───────────────────────
const formatNotificationMessage = (message) => {
  if (!message) return message;
  // Replace question mark before numbers with rupee symbol
  // Handle various cases: ?940, ? 940, | ?940, etc.
  return message
    .replace(/\|\s*\?\s*(\d+\.?\d*)/g, '| ₹$1') // Replace | ?940 or |?940 with | ₹940
    .replace(/\?\s*(\d+\.?\d*)/g, '₹$1') // Replace ?940 or ? 940.00 with ₹940 or ₹940.00
    .replace(/\\u20B9/g, '₹') // Replace Unicode escape sequence
    .replace(/\u20B9/g, '₹'); // Ensure proper rupee symbol
};

// ─── NotificationCard Component ──────────────────────────────────────────────
const NotificationCard = ({ title, message, icon = 'bell', time, type, onPress }) => {
  const isDanger = type === 'danger' || type === 'stock_rejected' || type === 'mid_day_plan_rejected';
  const isSuccess = type === 'success' || type === 'stock_approved' || type === 'mid_day_plan_approved';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.iconCircle, isDanger && styles.dangerIconCircle, isSuccess && styles.successIconCircle]}>
        <Icon name={icon} size={20} color={isDanger ? '#EF4444' : isSuccess ? '#10B981' : '#E06C0E'} />
      </View>
      <View style={styles.textContainer}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{formatNotificationMessage(title)}</Text>
          {time && (
            <View style={styles.timeContainer}>
              <Icon name="clock" size={11} color="#9CA3AF" style={styles.timeIcon} />
              <Text style={styles.time}>{time}</Text>
            </View>
          )}
        </View>
        <Text style={styles.message}>{formatNotificationMessage(message)}</Text>
      </View>
    </TouchableOpacity>
  );
};

// ─── Main NotificationScreen ─────────────────────────────────────────────────
export default function NotificationScreen() {
  const { markAllAsRead } = useNotification();
  const navigation = useNavigation();

  // ─── State ───────────────────────────────────────────────────────────────
  const [loading, setLoading] = useState(true);           // Initial full-screen loader
  const [refreshing, setRefreshing] = useState(false);     // Pull-to-refresh indicator
  const [loadingMore, setLoadingMore] = useState(false);   // "Loading more" footer spinner
  const [userId, setUserId] = useState(null);
  const [notifications, setNotifications] = useState([]);  // Paginated list of notifications
  const [page, setPage] = useState(1);                     // Current page number (1-based)
  const [hasNextPage, setHasNextPage] = useState(false);   // Whether more pages exist
  const [totalCount, setTotalCount] = useState(0);         // Total notification count from server

  // Ref to prevent duplicate "load more" calls while one is already in-flight
  const isLoadingMoreRef = useRef(false);

  // ─── Fetch userId from AsyncStorage on mount ────────────────────────────
  useEffect(() => {
    const fetchUserId = async () => {
      try {
        const id = await AsyncStorage.getItem('userId');
        setUserId(id);
      } catch (err) {
        console.error('Error fetching userId:', err);
      }
    };
    fetchUserId();
  }, []);

  // ─── Paginated Fetch Function ───────────────────────────────────────────
  // fetchPage(pageNum, isRefresh)
  //   - pageNum  : 1-based page number to fetch
  //   - isRefresh: if true, replaces existing list; if false, appends to it
  const fetchPage = useCallback(async (pageNum = 1, isRefresh = false) => {
    if (!userId) return;

    try {
      const res = await axios.get(API.GET_DEVICE_NOTIFICATIONS_PAGINATED(userId, pageNum, PAGE_SIZE));
      const data = res.data;

      /*
       * Server response shape:
       * {
       *   notifications: [...],    // Array of notification objects for this page
       *   totalCount: 42,          // Total notifications in DB for this user
       *   page: 1,                 // Current page number
       *   limit: 15,               // Items per page
       *   totalPages: 3,           // Total pages available
       *   hasNextPage: true        // Whether there's a next page
       * }
       */

      if (isRefresh) {
        // On refresh, replace the entire list with fresh data
        setNotifications(data.notifications);
      } else {
        // On "load more", append new items to existing list
        setNotifications(prev => [...prev, ...data.notifications]);
      }

      setPage(data.page);
      setHasNextPage(data.hasNextPage);
      setTotalCount(data.totalCount);
    } catch (error) {
      console.error('Error fetching paginated notifications:', error);
    }
  }, [userId]);

  // ─── Initial Load: Fetch page 1 once userId is available ────────────────
  useEffect(() => {
    if (userId) {
      setLoading(true);
      fetchPage(1, true).finally(() => setLoading(false));
    }
  }, [userId, fetchPage]);

  // ─── Live Socket Listener ───────────────────────────────────────────────
  useEffect(() => {
    if (!userId) return;

    // Connect to socket
    const socket = io(BASE_URL);
    const eventName = `device_notification_${userId}`;

    console.log(`🔌 [NotificationScreen] Listening for ${eventName}`);

    socket.on(eventName, (newNotification) => {
      console.log('🔔 [NotificationScreen] Received live notification:', newNotification);

      // Prepend to the list
      setNotifications(prev => {
        // Simple duplicate check
        if (prev.some(n => n.id === newNotification.id)) return prev;
        return [newNotification, ...prev];
      });

      // Update total count
      setTotalCount(c => c + 1);
    });

    return () => {
      socket.disconnect();
      console.log('🔌 [NotificationScreen] Socket disconnected');
    };
  }, [userId]);

  // ─── Pull-to-Refresh Handler ───────────────────────────────────────────
  // Resets to page 1 and replaces the list
  const onRefresh = useCallback(async () => {
    if (!userId) return;
    setRefreshing(true);
    await fetchPage(1, true);
    setRefreshing(false);
  }, [userId, fetchPage]);

  // ─── Load More Handler (Infinite Scroll) ────────────────────────────────
  // Called by FlatList's onEndReached when user scrolls near the bottom
  const handleLoadMore = useCallback(async () => {
    // Guard: Don't load more if already loading, or no more pages
    if (!hasNextPage || isLoadingMoreRef.current) return;

    isLoadingMoreRef.current = true;
    setLoadingMore(true);

    const nextPage = page + 1;
    await fetchPage(nextPage, false);

    setLoadingMore(false);
    isLoadingMoreRef.current = false;
  }, [hasNextPage, page, fetchPage]);

  // ─── Mark All as Read when leaving the screen ──────────────────────────
  useFocusEffect(
    useCallback(() => {
      return () => {
        markAllAsRead();
      };
    }, [])
  );

  // ─── Icon Mapping ──────────────────────────────────────────────────────
  const getIconName = (type, entityType) => {
    // Custom Alert - message/bell icon
    if (entityType === 'custom_alert' || type === 'custom') return 'message-circle';

    // Success/Approved
    if (type === 'success' || type === 'stock_approved' || type === 'mid_day_plan_approved') return 'check-circle';

    // Danger/Rejected
    if (type === 'danger' || type === 'stock_rejected' || type === 'mid_day_plan_rejected') return 'x-circle';

    // Stock
    if (entityType === 'stock' || type === 'stock') return 'package';

    // Expense
    if (entityType === 'expense') return 'credit-card';

    // Collateral
    if (entityType === 'collateral') return 'briefcase';

    // Target
    if (type === 'target' || entityType === 'target') return 'target';

    // Delivery Plan
    if (entityType === 'day_plan' || entityType === 'delivery_plan') return 'calendar';

    // Mid-Delivery Plan Request
    if (entityType === 'mid_day_plan_request' || entityType === 'mid_delivery_plan_request') return 'edit';

    // Leave - Clock/Calendar
    if (entityType === 'leave') return 'clock';

    // Order
    if (entityType === 'order') return 'shopping-bag';

    // Payment
    if (entityType === 'payment') return 'dollar-sign';

    // Lead
    if (entityType === 'lead') return 'users';

    // Customer
    if (entityType === 'customer') return 'user-plus';

    // Default
    return 'bell';
  };

  // ─── Notification Press Handler ────────────────────────────────────────
  const handleNotificationPress = (item) => {
    console.log('🔔 Notification Pressed:', item);

    // Navigate based on entity_type
    switch (item.entity_type) {
      case 'expense':
        navigation.navigate('ExpenseClaims');
        break;

      case 'stock':
      case 'stock_request':
        navigation.navigate('StockScreens');
        break;

      case 'collateral':
        navigation.navigate('MarketingCollaterals');
        break;

      case 'target':
        navigation.navigate('SalesTarget');
        break;

      case 'day_plan':
      case 'dayplan':
      case 'delivery_plan':
        navigation.navigate('DeliveryPlan');
        break;

      case 'mid_day_plan_request':
      case 'mid_delivery_plan_request':
        navigation.navigate('RequestHistory');
        break;

      case 'leave':
      case 'attendance':
        navigation.navigate('AttendaceScreen');
        break;

      case 'order':
        navigation.navigate('Orders');
        break;

      case 'payment':
        navigation.navigate('PaymentCollections');
        break;

      case 'lead':
        navigation.navigate('LeadsGeneration');
        break;

      case 'customer':
        navigation.navigate('CustomerRegistration');
        break;

      case 'custom_alert':
        // No specific screen for custom alerts
        break;

      default:
        console.log('❓ Unknown entity type for navigation:', item.entity_type);
        break;
    }
  };

  // ─── Separate notifications into "New" (unread) and "Earlier" (read) ───
  // We group them into sections for the SectionList-like header labels
  const getSections = useCallback(() => {
    const newNotifs = notifications.filter(n => n.is_read === 0 || n.is_read === false);
    const earlierNotifs = notifications.filter(n => n.is_read === 1 || n.is_read === true);

    // Build a flat list with section headers injected as special items
    // This lets us use a regular FlatList (better for infinite scroll)
    // instead of SectionList which has quirks with onEndReached
    const items = [];

    if (newNotifs.length > 0) {
      items.push({ id: 'section_new', type: 'section_header', title: 'New' });
      newNotifs.forEach(n => items.push({ ...n, type: 'notification' }));
    }

    if (earlierNotifs.length > 0) {
      items.push({ id: 'section_earlier', type: 'section_header', title: 'Earlier' });
      earlierNotifs.forEach(n => items.push({ ...n, type: 'notification' }));
    }

    return items;
  }, [notifications]);

  // ─── Render each item in the FlatList ──────────────────────────────────
  const renderItem = useCallback(({ item }) => {
    // Section header row
    if (item.type === 'section_header') {
      return (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{item.title}</Text>
        </View>
      );
    }

    // Notification card row
    return (
      <NotificationCard
        title={item.title}
        message={item.message}
        icon={getIconName(item.type, item.entity_type)}
        type={item.type}
        time={format(new Date(item.created_at), 'hh:mm a')}
        onPress={() => handleNotificationPress(item)}
      />
    );
  }, []);

  // ─── Footer Component: shows a spinner while loading more ──────────────
  const renderFooter = useCallback(() => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#E06C0E" />
        <Text style={styles.footerText}>Loading more...</Text>
      </View>
    );
  }, [loadingMore]);

  // ─── Empty State ───────────────────────────────────────────────────────
  const renderEmpty = useCallback(() => {
    if (loading) return null;
    return (
      <View style={styles.emptyContainer}>
        <Icon name="bell-off" size={40} color="#ccc" />
        <Text style={styles.emptyText}>No notifications yet</Text>
      </View>
    );
  }, [loading]);

  // ─── Key Extractor ─────────────────────────────────────────────────────
  // Each item needs a unique key. Section headers use their id,
  // notification items use their database id
  const keyExtractor = useCallback((item) => {
    return item.type === 'section_header' ? item.id : `notif_${item.id}`;
  }, []);

  // ─── Full-screen Loader (initial load) ─────────────────────────────────
  if (loading) {
    return (
      <View style={[styles.wrapper, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#E06C0E" />
      </View>
    );
  }

  // ─── FlatList data ─────────────────────────────────────────────────────
  const flatListData = getSections();

  return (
    <View style={styles.wrapper}>
      <FlatList
        data={flatListData}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        // Pull-to-refresh
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#E06C0E']} />
        }
        // Infinite scroll: triggers when user is 50% from the bottom
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        // Footer spinner for "loading more"
        ListFooterComponent={renderFooter}
        // Empty state
        ListEmptyComponent={renderEmpty}
        // Performance optimizations (same pattern as PaymentCollections)
        removeClippedSubviews={true}
        initialNumToRender={15}
        maxToRenderPerBatch={10}
        windowSize={5}
      />
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  container: {
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  section: {
    marginTop: 8,
    marginBottom: 8,
    width: '100%',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 16,
    marginLeft: 4,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#d9d9d9',
    position: 'relative',
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFF5ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    shadowColor: '#E06C0E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  dangerIconCircle: {
    backgroundColor: '#FEF2F2',
    shadowColor: '#EF4444',
  },
  successIconCircle: {
    backgroundColor: '#ECFDF5',
    shadowColor: '#10B981',
  },
  textContainer: {
    flex: 1,
    paddingRight: 8,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  title: {
    fontWeight: '600',
    fontSize: 15,
    color: '#1F2937',
    flex: 1,
    lineHeight: 20,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  timeIcon: {
    marginRight: 4,
  },
  time: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  message: {
    fontSize: 13.5,
    color: '#6B7280',
    lineHeight: 18,
    fontWeight: '400',
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  footerText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 50,
  },
  emptyText: {
    color: '#999',
    marginTop: 10,
  },
});
