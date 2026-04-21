import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import FeatherIcon from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { LineChart } from 'react-native-chart-kit';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../../Config/api';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

const { width } = Dimensions.get('window');

const TrackPerformance = ({ navigation }) => {
  const { t } = useTranslation();
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [selectedPoint, setSelectedPoint] = useState(null);

  const periods = [
    { id: 'week', label: t('trackPerformanceScreen.periods.week') },
    { id: 'month', label: t('trackPerformanceScreen.periods.month') },
    { id: 'quarter', label: t('trackPerformanceScreen.periods.quarter') },
    { id: 'year', label: t('trackPerformanceScreen.periods.year') },
  ];

  const fetchPerformanceData = async () => {
    const userId = await AsyncStorage.getItem('userId');
    if (!userId) {
      // Return empty/default structure if no user ID, or throw error
      throw new Error('User ID not found');
    }

    console.log(`Fetching performance for user ${userId} with period ${selectedPeriod}`);
    const response = await axios.get(`${API.BASE_URL}/api/sales-performance/get`, {
      params: {
        agentId: userId,
        timeframe: selectedPeriod,
      },
    });

    if (response.data.success) {
      return response.data.data;
    }
    throw new Error(response.data.message || 'Failed to fetch data');
  };

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['salesPerformance', selectedPeriod], // Unique key per period
    queryFn: fetchPerformanceData,
    // staleTime: 0, // Let React Query manage cache, but force update on focus
  });

  // Auto-Update when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      // Refetch data whenever the screen is focused
      refetch();
    }, [refetch])
  );

  const performanceData = data || {
    overallScore: 0,
    insight: '',
    trendData: [],
    metrics: [],
    activities: [],
  };

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // Helper to map API labels to Icons
  const getIconForLabel = (label) => {
    const map = {
      "Attendance": "calendar",
      "Shop Visits": "map-pin",
      "Lead Generation": "user-plus",
      "Customer Acquisition": "users",
      "Total Orders": "shopping-cart",
      "Market Evaluation": "trending-up",
      "Satisfaction": "star",
    };
    return map[label] || "activity";
  };

  // Prepare Chart Data
  const chartData = useMemo(() => {
    const labels = performanceData.trendData?.map(d => d.name) || [];
    const scores = performanceData.trendData?.map(d => d.score) || [];

    // Fallback if no data
    if (labels.length === 0) {
      return {
        labels: [t('trackPerformanceScreen.noData')],
        datasets: [{ data: [0], color: () => `rgba(224, 108, 14, 0.5)` }]
      };
    }

    return {
      labels: labels,
      datasets: [
        {
          data: scores,
          color: (opacity = 1) => `rgba(224, 108, 14, ${opacity})`,
          strokeWidth: 2,
        },
      ],
    };
  }, [performanceData]);

  const chartWidth = Math.max(width - 60, (chartData.labels.length || 1) * 50);

  const PerformanceCard = ({ label, value, icon, color, bgColor, isPercent, context }) => (
    <View style={[styles.metricCard, { backgroundColor: bgColor }]}>
      <View style={styles.metricHeader}>
        <View style={[styles.iconContainer, { backgroundColor: 'rgba(255,255,255,0.6)' }]}>
          <FeatherIcon name={icon} size={20} color={color} />
        </View>
        <Text style={[styles.metricValue, { fontSize: value > 999 ? 20 : 24 }]}>
          {value}{isPercent ? '%' : ''}
        </Text>
      </View>
      <Text style={styles.metricLabel}>{t(`trackPerformanceScreen.labels.${label}`) || label}</Text>
      <View style={styles.progressBarContainer}>
        <View style={[styles.progressBar, { width: `${Math.min(value, 100)}%`, backgroundColor: color }]} />
      </View>
      {context && (
        <Text style={[styles.metricContext, { color: color }]}>
          {context}
        </Text>
      )}
    </View>
  );

  const ActivityItem = ({ detail, time, type, color, icon, iconColor, index, total }) => {
    // Helper to format time relative if possible
    const formatTime = (dateStr) => {
      if (!dateStr) return '';
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;

      const today = new Date();
      const yesterday = new Date();
      yesterday.setDate(today.getDate() - 1);

      if (date.toDateString() === today.toDateString()) return t('trackPerformanceScreen.today');
      if (date.toDateString() === yesterday.toDateString()) return t('trackPerformanceScreen.yesterday');

      return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
    };

    const displayTime = formatTime(time);
    const isLast = index === total - 1;

    return (
      <View style={styles.timelineItem}>
        {/* Timeline Left: Time and Line */}
        <View style={styles.timelineLeft}>
          <Text style={styles.timelineTime}>{displayTime}</Text>
          <View style={styles.timelineLineContainer}>
            <View style={[styles.timelineDot, { backgroundColor: iconColor || '#E06C0E' }]} />
            {!isLast && <View style={styles.timelineLine} />}
          </View>
        </View>

        {/* Timeline Right: Card */}
        <View style={styles.timelineContent}>
          <View style={[styles.activityCard, { borderLeftColor: iconColor || '#E06C0E' }]}>
            <View style={[styles.activityHeader]}>
              <Text style={styles.activityTitle}>{type}</Text>
              <FeatherIcon name={icon || 'activity'} size={16} color={iconColor || '#666'} />
            </View>
            <Text style={styles.activityDescription}>{detail}</Text>
          </View>
        </View>
      </View>
    );
  };

  if (isLoading && !isRefetching) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#E06C0E" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} colors={['#E06C0E']} tintColor="#E06C0E" />
        }
      >
        {/* Header Section */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t('trackPerformanceScreen.title')}</Text>
          <Text style={styles.headerSubtitle}>
            {t('trackPerformanceScreen.subtitle')}
          </Text>
        </View>

        {/* Period Selector */}
        <View style={styles.periodContainer}>
          {periods.map(period => (
            <TouchableOpacity
              key={period.id}
              style={[
                styles.periodButton,
                selectedPeriod === period.id && styles.periodButtonActive,
              ]}
              onPress={() => setSelectedPeriod(period.id)}>
              <Text
                style={[
                  styles.periodButtonText,
                  selectedPeriod === period.id && styles.periodButtonTextActive,
                ]}>
                {period.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Overall Score Card */}
        <View style={styles.overallScoreCard}>
          <View style={styles.scoreHeader}>
            <Text style={styles.scoreLabel}>{t('trackPerformanceScreen.overallScore')}</Text>
            <FeatherIcon name="award" size={24} color="#E06C0E" />
          </View>
          <View style={styles.scoreValueContainer}>
            <Text style={styles.scoreValue}>{performanceData.overallScore || 0}</Text>
            <Text style={styles.scoreUnit}>/100</Text>
          </View>
          <View style={styles.scoreProgressContainer}>
            <View
              style={[
                styles.scoreProgressBar,
                { width: `${Math.min(performanceData.overallScore || 0, 100)}%` },
              ]}
            />
          </View>
          <Text style={styles.scoreDescription}>
            {t('trackPerformanceScreen.overallScoreDesc')}
          </Text>
        </View>

        {/* Performance Chart */}
        <View style={styles.chartSection}>
          <View style={styles.sectionHeader2}>
            <Ionicons name="trending-up-outline" size={24} color="#E06C0E" />
            <Text style={styles.sectionTitle}>{t('trackPerformanceScreen.performanceTrend')}</Text>
          </View>
          <View style={styles.chartContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chartScrollContent}>
              <LineChart
                data={chartData}
                width={chartWidth}
                height={220}
                chartConfig={{
                  backgroundColor: '#fff',
                  backgroundGradientFrom: '#FFF2E8',
                  backgroundGradientTo: '#FFF2E8',
                  decimalPlaces: 0,
                  color: (opacity = 1) => `rgba(224, 108, 14, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                  style: {
                    borderRadius: 16,
                  },
                  propsForDots: {
                    r: '5',
                    strokeWidth: '2',
                    stroke: '#E06C0E',
                    fill: '#fff',
                  },
                  propsForBackgroundLines: {
                    strokeDasharray: '5, 5',
                    stroke: '#FFE5D0',
                    strokeWidth: 1,
                  },
                }}
                bezier
                style={styles.chart}
                fromZero={true}
                yAxisInterval={1}
                segments={4}
                onDataPointClick={({ value, index }) => {
                  if (chartData.labels && chartData.labels[index]) {
                    setSelectedPoint({
                      value,
                      label: chartData.labels[index]
                    });
                  }
                }}
              />
            </ScrollView>
            {selectedPoint ? (
              <View style={styles.selectedPointContainer}>
                <Text style={styles.selectedPointLabel}>{t('trackPerformanceScreen.date') || 'Date'}: {selectedPoint.label}</Text>
                <Text style={styles.selectedPointValue}>{t('trackPerformanceScreen.score') || 'Score'}: {selectedPoint.value}</Text>
              </View>
            ) : (
              <Text style={styles.chartHint}>{t('trackPerformanceScreen.clickForDetails') || 'Tap on points to see details'}</Text>
            )}
          </View>
        </View>

        {/* Metrics Grid */}
        <View style={styles.metricsGrid}>
          {performanceData.metrics?.length > 0 ? performanceData.metrics.map((metric, index) => (
            <PerformanceCard
              key={index}
              label={metric.label}
              value={metric.value || 0}
              isPercent={metric.isPercent}
              icon={getIconForLabel(metric.label)}
              color={metric.iconColor}
              bgColor={metric.color}
              context={metric.context}
            />
          )) : (
            <Text style={styles.noDataText}>{t('trackPerformanceScreen.noMetrics')}</Text>
          )}
        </View>

        {/* Performance Insights */}
        {performanceData.insight ? (
          <View style={styles.insightsSection}>
            <View style={styles.sectionHeader2}>
              <Ionicons name="bulb-outline" size={24} color="#E06C0E" />
              <Text style={styles.sectionTitle}>
                {t('trackPerformanceScreen.insights')}
              </Text>
            </View>
            <View style={styles.insightCard}>
              <Text style={styles.insightText}>
                {performanceData.insight}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Recent Activities Timeline */}
        {performanceData.activities && performanceData.activities.length > 0 && (
          <View style={styles.activitiesSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('trackPerformanceScreen.recentActivities')}</Text>
            </View>
            <View style={styles.timelineContainer}>
              {performanceData.activities.slice(0, 10).map((activity, index) => (
                <ActivityItem
                  key={index}
                  {...activity}
                  index={index}
                  total={Math.min(performanceData.activities.length, 10)}
                />
              ))}
            </View>
          </View>
        )}

      </ScrollView>
    </View>
  );
};

export default TrackPerformance;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  selectedPointContainer: {
    marginTop: 12,
    alignItems: 'center',
    padding: 8,
    backgroundColor: '#FFF2E8',
    borderRadius: 8,
    width: '100%',
  },
  selectedPointLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  selectedPointValue: {
    fontSize: 16,
    color: '#E06C0E',
    fontWeight: '700',
  },
  chartHint: {
    marginTop: 8,
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
    textAlign: 'center',
    width: '100%',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 30,
  },
  header: {
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  periodContainer: {
    flexDirection: 'row',
    marginBottom: 24,
    gap: 8,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#eee',
    backgroundColor: '#f9f9f9',
    alignItems: 'center',
  },
  periodButtonActive: {
    backgroundColor: '#E06C0E',
    borderColor: '#E06C0E',
  },
  periodButtonText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  periodButtonTextActive: {
    color: '#fff',
  },
  overallScoreCard: {
    backgroundColor: '#FFF8F4',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#FFE5D0',
    shadowColor: "#E06C0E",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  scoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  scoreLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  scoreValueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  scoreValue: {
    fontSize: 56,
    fontWeight: '800',
    color: '#E06C0E',
    lineHeight: 64,
  },
  scoreUnit: {
    fontSize: 20,
    color: '#9CA3AF',
    marginLeft: 6,
    fontWeight: '500',
  },
  scoreProgressContainer: {
    height: 10,
    backgroundColor: 'rgba(224, 108, 14, 0.15)',
    borderRadius: 5,
    marginBottom: 16,
    overflow: 'hidden',
  },
  scoreProgressBar: {
    height: '100%',
    backgroundColor: '#E06C0E',
    borderRadius: 5,
  },
  scoreDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 22,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  metricCard: {
    width: (width - 52) / 2,
    borderRadius: 16,
    padding: 16,
    // borderWidth: 1,
    // borderColor: 'rgba(0,0,0,0.05)',
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  metricValue: {
    fontWeight: '800',
    color: '#1F2937',
  },
  metricLabel: {
    fontSize: 13,
    color: '#4B5563',
    marginBottom: 10,
    fontWeight: '500',
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  metricContext: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
    opacity: 0.9,
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  timelineContainer: {
    paddingLeft: 4,
    marginTop: 8,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 0,
    minHeight: 70,
  },
  timelineLeft: {
    width: 60, // Fixed width for time
    alignItems: 'flex-end',
    marginRight: 10,
    position: 'relative',
  },
  timelineTime: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 0,
    marginBottom: 4,
    fontWeight: '500',
    textAlign: 'right',
  },
  timelineLineContainer: {
    position: 'absolute',
    right: -16, // Adjust to center line between left and right
    top: 4,
    bottom: 0,
    alignItems: 'center',
    width: 12,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E06C0E',
    zIndex: 2,
    borderWidth: 2,
    borderColor: '#fff',
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: '#E5E7EB',
    marginTop: -2, // Connect to dot
    marginBottom: -4,
  },
  timelineContent: {
    flex: 1,
    paddingLeft: 12,
    paddingBottom: 24,
  },
  activityCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    borderLeftWidth: 3, // Accent color on left
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
  },
  activityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  activityDescription: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionHeader2: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginLeft: 8,
  },
  chartSection: {
    marginBottom: 24,
  },
  chartContainer: {
    backgroundColor: '#FFF8F4',
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#FFE5D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartScrollContent: {
    paddingRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  noDataText: {
    textAlign: 'center',
    color: '#999',
    marginVertical: 20,
    width: '100%',
  },
  insightsSection: {
    marginBottom: 24,
  },
  insightCard: {
    backgroundColor: '#F0F9FF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#0EA5E9',
  },
  insightText: {
    fontSize: 15,
    color: '#0369A1',
    lineHeight: 24,
    fontWeight: '500',
  },
  activitiesSection: {
    marginBottom: 24,
  },
});