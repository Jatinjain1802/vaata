import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Animated,
  RefreshControl,

} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/FontAwesome5';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { useQueries } from '@tanstack/react-query';
import { API } from '../../Config/api';

const ReportsScreen = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [agentId, setAgentId] = useState(null);

  useEffect(() => {
    const loadId = async () => {
      const id = await AsyncStorage.getItem('userId');
      if (id) setAgentId(id);
    };
    loadId();
  }, []);

  // Fade-in animation when component mounts
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const queryResults = useQueries({
    queries: [
      {
        queryKey: ['reportCount', 'expense', agentId],
        queryFn: async () => {
          const res = await axios.get(API.GET_ALL_EXPENSES(agentId), { params: { limit: 1 } });
          const data = Array.isArray(res.data) ? res.data : (res.data.data || []);
          return res.data.total || data.length;
        },
        enabled: !!agentId,
        staleTime: 5 * 60 * 1000, // 5 minutes
      },
      {
        queryKey: ['reportCount', 'leads', agentId],
        queryFn: async () => {
          const token = await AsyncStorage.getItem('token');
          const authToken = await AsyncStorage.getItem('authToken');
          const res = await axios.get(API.LEADS_STATS, {
            headers: { Authorization: `Bearer ${authToken || token}` },
            params: { employee_id: agentId }
          });
          return res.data.success ? (res.data.data.total_leads || 0) : 0;
        },
        enabled: !!agentId,
        staleTime: 5 * 60 * 1000,
      },
      {
        queryKey: ['reportCount', 'attendance', agentId],
        queryFn: async () => {
          const res = await axios.get(API.ATTENDANCE_BY_EMPLOYEE(agentId), { params: { limit: 1 } });
          const data = Array.isArray(res.data) ? res.data : (res.data.data || []);
          return res.data.total || data.length;
        },
        enabled: !!agentId,
        staleTime: 5 * 60 * 1000,
      },
      {
        queryKey: ['reportCount', 'visit', agentId],
        queryFn: async () => {
          const res = await axios.get(API.DAY_PLAN_GET_ALL(agentId), { params: { limit: 1 } });
          const data = res.data.success ? (res.data.data || []) : (Array.isArray(res.data) ? res.data : []);
          return res.data.total || data.length;
        },
        enabled: !!agentId,
        staleTime: 5 * 60 * 1000,
      },
      {
        queryKey: ['reportCount', 'stock', agentId],
        queryFn: async () => {
          const res = await axios.get(API.STOCK_BY_SALES_AGENT(agentId), { params: { limit: 1 } });
          const data = res.data.success ? (res.data.data || []) : (Array.isArray(res.data) ? res.data : []);
          return res.data.total || data.length;
        },
        enabled: !!agentId,
        staleTime: 5 * 60 * 1000,
      },
      {
        queryKey: ['reportCount', 'order', agentId],
        queryFn: async () => {
          const token = await AsyncStorage.getItem('token');
          const authToken = await AsyncStorage.getItem('authToken');
          const res = await axios.get(API.ORDERS_STATS, {
            headers: { Authorization: `Bearer ${authToken || token}` },
            params: { employeeId: agentId }
          });
          return res.data.success ? (res.data.data.totalOrders || 0) : 0;
        },
        enabled: !!agentId,
        staleTime: 5 * 60 * 1000,
      },
      {
        queryKey: ['reportCount', 'payment', agentId],
        queryFn: async () => {
          const token = await AsyncStorage.getItem('token');
          const authToken = await AsyncStorage.getItem('authToken');
          const res = await axios.get(API.PAYMENT_REQUEST_STATS, {
            headers: { Authorization: `Bearer ${authToken || token}` },
            params: { employee_id: agentId }
          });
          return res.data.success ? (res.data.data.total_requests || 0) : 0;
        },
        enabled: !!agentId,
        staleTime: 5 * 60 * 1000,
      },
      {
        queryKey: ['reportCount', 'handover', agentId],
        queryFn: async () => {
          const token = await AsyncStorage.getItem('token');
          const authToken = await AsyncStorage.getItem('authToken');
          const res = await axios.get(API.DEMO_PRODUCT_HANDOVER_STATS, {
            headers: { Authorization: `Bearer ${token || authToken}` },
            params: { employee_id: agentId }
          });
          return res.data.success ? (res.data.data.total_handovers || 0) : 0;
        },
        enabled: !!agentId,
        staleTime: 5 * 60 * 1000,
      },
      {
        queryKey: ['reportCount', 'marketing', agentId],
        queryFn: async () => {
          const token = await AsyncStorage.getItem('token');
          const authToken = await AsyncStorage.getItem('authToken');
          const res = await axios.get(API.MARKETING_COLLATERAL_REQUESTS_STATS, {
            headers: { Authorization: `Bearer ${token || authToken}` },
            params: { employee_id: agentId }
          });
          return res.data.success ? (res.data.data.total_requests || 0) : 0;
        },
        enabled: !!agentId,
        staleTime: 5 * 60 * 1000,
      },
      {
        queryKey: ['reportCount', 'customer', agentId],
        queryFn: async () => {
          const token = await AsyncStorage.getItem('token');
          const authToken = await AsyncStorage.getItem('authToken');
          const res = await axios.get(API.CUSTOMER_STATS, {
            headers: { Authorization: `Bearer ${authToken || token}` },
            params: { employee_id: agentId }
          });
          return res.data.success ? (res.data.data.total || 0) : 0;
        },
        enabled: !!agentId,
        staleTime: 5 * 60 * 1000,
      },
    ]
  });

  // Map results to consumable format
  const keys = ['expense', 'leads', 'attendance', 'visit', 'stock', 'order', 'payment', 'handover', 'marketing', 'customer'];
  const counts = {};
  const loadingStates = {};
  queryResults.forEach((res, i) => {
    counts[keys[i]] = res.data || 0;
    loadingStates[keys[i]] = res.isLoading || res.isRefetching;
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.allSettled(queryResults.map(q => q.refetch()));
    setRefreshing(false);
  }, [queryResults]);



  const reports = [
    {
      id: 1,
      key: 'order',
      title: t('reports.orderReport.title'),
      description: t('reports.orderReport.description'),
      icon: 'shopping-bag',
      color: '#1E88E5',
      bgColor: '#E3F2FD',
      count: counts.order,
      lastGenerated: t('time.hoursAgo', { count: 2 }),
      status: 'active',
      targetScreen: 'OrderReport',
    },
    {
      id: 2,
      key: 'leads',
      title: t('reports.leadsReport.title'),
      description: t('reports.leadsReport.description'),
      icon: 'user-friends',
      color: '#2E7D32',
      bgColor: '#E8F5E9',
      count: counts.leads,
      lastGenerated: t('time.dayAgo', { count: 1 }),
      status: 'active',
      targetScreen: 'LeadsReport',
    },
    {
      id: 3,
      key: 'payment',
      title: t('reports.paymentReport.title'),
      description: t('reports.paymentReport.description'),
      icon: 'credit-card',
      color: '#F57C00',
      bgColor: '#FFF3E0',
      count: counts.payment,
      lastGenerated: t('time.hoursAgo', { count: 3 }),
      status: 'active',
      targetScreen: 'PaymentCollections',
    },
    {
      id: 4,
      key: 'attendance',
      title: t('reports.attendanceReport.title'),
      description: t('reports.attendanceReport.description'),
      icon: 'clipboard-check',
      color: '#E53935',
      bgColor: '#FFEBEE',
      count: counts.attendance,
      lastGenerated: t('time.hoursAgo', { count: 5 }),
      status: 'active',
      targetScreen: 'AttendaceScreen',
    },
    {
      id: 5,
      key: 'expense',
      title: t('reports.expenseReport.title'),
      description: t('reports.expenseReport.description'),
      icon: 'wallet',
      color: '#1565C0',
      bgColor: '#E3F2FD',
      count: counts.expense,
      lastGenerated: t('time.dayAgo', { count: 1 }),
      status: 'active',
      targetScreen: 'ExpenseClaims',
    },
    {
      id: 6,
      key: 'visit',
      title: t('reports.deliveryPlanReport.title'),
      description: t('reports.deliveryPlanReport.description'),
      icon: 'map-marker-alt',
      color: '#D81B60',
      bgColor: '#FCE4EC',
      count: counts.visit,
      lastGenerated: t('time.hoursAgo', { count: 4 }),
      status: 'active',
      targetScreen: 'DeliveryPlanReport',
    },
    {
      id: 7,
      key: 'stock',
      title: t('reports.stockReport.title'),
      description: t('reports.stockReport.description'),
      icon: 'box',
      color: '#00897B',
      bgColor: '#E0F2F1',
      count: counts.stock,
      lastGenerated: t('time.hoursAgo', { count: 6 }),
      status: 'active',
      targetScreen: 'StockScreens',
    },
    {
      id: 9,
      key: 'handover',
      title: t('reports.demoProductHandoverReport.title'),
      description: t('reports.demoProductHandoverReport.description'),
      icon: 'box-open',
      color: '#8E24AA',
      bgColor: '#F3E5F5',
      count: counts.handover,
      lastGenerated: t('time.dayAgo', { count: 1 }),
      status: 'active',
      targetScreen: 'DemoHandoverReport',
    },
    {
      id: 11,
      key: 'marketing',
      title: t('reports.marketingCollateralReport.title'),
      description: t('reports.marketingCollateralReport.description'),
      icon: 'bullhorn',
      color: '#FB8C00',
      bgColor: '#FFF3E0',
      count: counts.marketing,
      lastGenerated: t('time.dayAgo', { count: 1 }),
      status: 'active',
      targetScreen: 'MarketingCollateralReport',
    },
    {
      id: 12,
      key: 'customer',
      title: t('reports.customerRegistrationReport.title'),
      description: t('reports.customerRegistrationReport.description'),
      icon: 'users',
      color: '#E06C0E',
      bgColor: '#FFF2E8',
      count: counts.customer,
      lastGenerated: t('time.justNow'),
      status: 'active',
      targetScreen: 'CustomerRegistrationReport',
    },
  ];


  const filteredReports = reports.filter((report) =>
    report.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    report.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Helper function to highlight search text
  const highlightText = (text, query) => {
    if (!text) return <Text>N/A</Text>;
    const textStr = String(text);
    if (!query || !query.trim()) {
      return <Text>{textStr}</Text>;
    }
    const q = query.trim().toLowerCase();
    const textLower = textStr.toLowerCase();
    if (!textLower.includes(q)) {
      return <Text>{textStr}</Text>;
    }
    const parts = [];
    let lastIndex = 0;
    let index = textLower.indexOf(q, lastIndex);
    while (index !== -1) {
      if (index > lastIndex) {
        parts.push(
          <Text key={`text-${lastIndex}`}>{textStr.substring(lastIndex, index)}</Text>
        );
      }
      parts.push(
        <Text key={`highlight-${index}`} style={styles.highlightedText}>
          {textStr.substring(index, index + q.length)}
        </Text>
      );
      lastIndex = index + q.length;
      index = textLower.indexOf(q, lastIndex);
    }
    if (lastIndex < textStr.length) {
      parts.push(
        <Text key={`text-${lastIndex}`}>{textStr.substring(lastIndex)}</Text>
      );
    }
    return <Text>{parts}</Text>;
  };

  // ── Universal Loading Screen ──
  // Removed blocking loader for better UX


  return (
    <View style={styles.container}>
      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#E06C0E']}
              tintColor="#E06C0E"
            />
          }>

          {/* Search and Filter Bar */}
          <View style={styles.searchContainer}>
            <View style={[
              styles.searchInputContainer,
              searchQuery.trim().length > 0 && styles.searchInputContainerActive,
            ]}>
              <Ionicons
                name="search"
                size={20}
                color={searchQuery.trim().length > 0 ? '#E06C0E' : '#999'}
                style={styles.searchIcon}
              />
              <TextInput
                style={styles.searchInput}
                placeholder={t('reports.searchPlaceholder')}
                placeholderTextColor="#999"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={20} color="#999" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Reports List */}
          <View style={styles.reportsList}>
            {filteredReports.map((report, index) => (
              <TouchableOpacity
                key={report.id}
                style={[
                  styles.reportCard,
                  index < filteredReports.length - 1 && styles.reportCardMargin,
                ]}
                onPress={() => {
                  const screenMap = {
                    1: 'OrderReport',
                    2: 'LeadsReport',
                    3: 'PaymentReport',
                    4: 'AttendanceReport',
                    5: 'ExpenseReport',
                    6: 'DeliveryPlanReport',
                    7: 'StockReport',
                    8: 'PaymentReport',
                    9: 'DemoHandoverReport',
                    10: 'PerformanceReport',
                    11: 'MarketingCollateralReport',
                    12: 'CustomerRegistrationReport',
                  };
                  const targetScreen = screenMap[report.id] || 'ReportDetail';
                  navigation.navigate(targetScreen, { report });
                }}
                activeOpacity={0.7}>
                <View style={styles.iconContainer}>
                  <Icon name={report.icon} size={24} color="#E06C0E" solid />
                </View>

                <View style={styles.reportInfo}>
                  <View style={styles.reportHeader}>
                    <Text style={styles.reportTitle}>{highlightText(report.title, searchQuery)}</Text>
                    <View style={styles.statusBadge}>
                      <View style={[styles.statusDot, { backgroundColor: report.color }]} />
                      <Text style={styles.statusText}>{t('reports.active')}</Text>
                    </View>
                  </View>
                  <Text style={styles.reportDescription}>{highlightText(report.description, searchQuery)}</Text>
                  <View style={styles.reportMeta}>
                    <View style={styles.metaItem}>
                      <Icon name="file-alt" size={12} color="#666" solid />
                      {loadingStates[report.key] ? (
                        <ActivityIndicator size="small" color="#E06C0E" style={{ marginLeft: 8, scaleX: 0.7, scaleY: 0.7 }} />
                      ) : (
                        <Text style={[styles.metaText, { marginLeft: 4 }]}>
                          {report.count} {t('reports.records')}
                        </Text>
                      )}
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {filteredReports.length === 0 && (
            <View style={styles.emptyState}>
              <Icon name="file-alt" size={48} color="#ccc" solid />
              <Text style={styles.emptyStateText}>{t('reports.noReportsFound')}</Text>
              <Text style={styles.emptyStateSubtext}>
                {t('reports.adjustSearch')}
              </Text>
            </View>
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  // ── Loading Screen Styles ──
  loadingContainer: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContent: {
    alignItems: 'center',
    padding: 32,
  },
  loadingIconWrapper: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFF2E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  loadingTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 6,
  },
  loadingSubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    fontWeight: '400',
  },
  // ── Main Screen Styles ──
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 100,
  },
  searchContainer: {
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInputContainerActive: {
    borderColor: '#E06C0E',
    backgroundColor: '#FFF2E8',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    color: '#1F2937',
  },
  reportsList: {
    marginTop: 8,
  },
  highlightedText: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    fontWeight: '600',
  },
  reportCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  reportCardMargin: {
    marginBottom: 12,
  },
  iconContainer: {
    width: 45,
    height: 45,
    borderRadius: 20,
    backgroundColor: '#FFF2E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  reportInfo: {
    flex: 1,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    color: '#666',
    fontWeight: '500',
    marginLeft: 4,
  },
  reportDescription: {
    fontSize: 13,
    color: '#666',
    marginBottom: 10,
    lineHeight: 18,
  },
  reportMeta: {
    flexDirection: 'row',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  metaText: {
    fontSize: 11,
    color: '#666',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 13,
    color: '#999',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 30,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  modalContent: {
    marginBottom: 20,
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    backgroundColor: '#FAFAFA',
  },
  datePickerContent: {
    marginLeft: 12,
    flex: 1,
  },
  datePickerLabel: {
    fontSize: 11,
    color: '#666',
    marginBottom: 2,
  },
  datePickerValue: {
    fontSize: 15,
    color: '#000',
    fontWeight: '500',
  },
  modalFooter: {
    flexDirection: 'row',
  },
  modalButtonSecondary: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
  },
  modalButtonSecondaryText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666',
  },
  modalButtonPrimary: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#E06C0E',
    alignItems: 'center',
  },
  modalButtonPrimaryText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
});

export default ReportsScreen;

