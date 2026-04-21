import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  Pressable,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Material from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useQuery } from '@tanstack/react-query';
import { API } from '../../Config/api';
import { useEffect } from 'react';

const SalesTarget = () => {
  const { t } = useTranslation();
  const [employeeId, setEmployeeId] = useState(null);

  useEffect(() => {
    const getUserId = async () => {
      const id = await AsyncStorage.getItem('userId');
      setEmployeeId(id);
    };
    getUserId();
  }, []);

  // Initialize with current month dynamically
  const getCurrentMonthString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthString()); // YYYY-MM format
  const [isMonthPickerVisible, setMonthPickerVisible] = useState(false);
  const [pickerYear, setPickerYear] = useState(new Date().getFullYear());

  const getCurrentMonthName = () => {
    if (!selectedMonth) {
      return '';
    }
    const [year, month] = selectedMonth.split('-');
    const date = new Date(year, month - 1);
    return date.toLocaleString('default', { month: 'long', year: 'numeric' });
  };

  const formatVisits = (count) => {
    if (!count && count !== 0) return '0';
    return `${count.toLocaleString('en-IN')} ${t('salesTargetScreen.visits')}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      month: 'short',
      year: 'numeric',
    });
  };

  // Generate month options for a wide range (10 years back, 2 years forward)
  const monthOptions = useMemo(() => {
    const today = new Date();
    const months = [];
    const start = new Date(today.getFullYear() - 10, 0, 1);
    const end = new Date(today.getFullYear() + 2, 11, 1);

    const cursor = new Date(end);
    while (cursor >= start) {
      const monthString = `${cursor.getFullYear()}-${String(
        cursor.getMonth() + 1,
      ).padStart(2, '0')}`;
      months.push(monthString);
      cursor.setMonth(cursor.getMonth() - 1);
    }

    return months;
  }, []);

  const getMonthLabel = (monthKey) => {
    const [year, monthIndex] = monthKey.split('-');
    const date = new Date(year, monthIndex - 1);
    return date.toLocaleString('default', {
      month: 'long',
      year: 'numeric',
    });
  };

  const handleMonthSelect = (month) => {
    setSelectedMonth(month);
    setMonthPickerVisible(false);
  };

  // Helper functions for data transformation
  const getDefaultDataForMonth = (monthKey) => {
    const [year, monthIndex] = monthKey.split('-');
    return {
      currentTarget: {
        id: null,
        month: monthKey,
        targetVisits: 0,
        achievedVisits: 0,
        status: 'pending',
        assignedBy: 'CRM',
        assignedDate: `${year}-${monthIndex}-01`,
        weeklyBreakdown: [
          { label: t('salesTargetScreen.weekN', { n: 1 }), achieved: 0, target: 0, focus: t('salesTargetScreen.noData') },
          { label: t('salesTargetScreen.weekN', { n: 2 }), achieved: 0, target: 0, focus: t('salesTargetScreen.noData') },
          { label: t('salesTargetScreen.weekN', { n: 3 }), achieved: 0, target: 0, focus: t('salesTargetScreen.noData') },
          { label: t('salesTargetScreen.weekN', { n: 4 }), achieved: 0, target: 0, focus: t('salesTargetScreen.noData') },
        ],
      },
      historicalTargets: [],
      achieved: 0,
    };
  };

  const transformPreviousMonthsData = (previousMonthsApiData) => {
    if (!previousMonthsApiData || !previousMonthsApiData.previous_months || !Array.isArray(previousMonthsApiData.previous_months)) {
      return [];
    }

    return previousMonthsApiData.previous_months
      .filter((monthData) => monthData.target && monthData.target > 0)
      .map((monthData) => {
        let status = 'pending';
        if (monthData.achievement_percent >= 100) {
          status = 'completed';
        } else if (monthData.achievement_percent > 0) {
          status = 'in_progress';
        }
        const [year, month] = monthData.month.split('-');
        const assignedDate = `${year}-${month}-01`;

        return {
          id: monthData.month,
          month: monthData.month,
          targetVisits: monthData.target || 0,
          achievedVisits: monthData.achieved || 0,
          status: status,
          assignedDate: assignedDate,
        };
      });
  };

  const transformWeeklyData = (weeklyApiData) => {
    if (!weeklyApiData) {
      return [
        { label: t('salesTargetScreen.weekN', { n: 1 }), achieved: 0, target: 0, focus: t('salesTargetScreen.noData') },
        { label: t('salesTargetScreen.weekN', { n: 2 }), achieved: 0, target: 0, focus: t('salesTargetScreen.noData') },
        { label: t('salesTargetScreen.weekN', { n: 3 }), achieved: 0, target: 0, focus: t('salesTargetScreen.noData') },
        { label: t('salesTargetScreen.weekN', { n: 4 }), achieved: 0, target: 0, focus: t('salesTargetScreen.noData') },
      ];
    }

    const weeklyBreakdown = [];
    const weekKeys = ['week1', 'week2', 'week3', 'week4'];
    const weekFocuses = [
      `${t('salesTargetScreen.target')} 1`,
      `${t('salesTargetScreen.target')} 2`,
      `${t('salesTargetScreen.target')} 3`,
      `${t('salesTargetScreen.target')} 4`,
    ];

    weekKeys.forEach((weekKey, index) => {
      const weekData = weeklyApiData[weekKey] || { target: 0, achieved: 0 };
      weeklyBreakdown.push({
        label: t('salesTargetScreen.weekN', { n: index + 1 }),
        achieved: weekData.achieved || 0,
        target: weekData.target || 0,
        focus: weekFocuses[index] || t('salesTargetScreen.noData'),
      });
    });

    return weeklyBreakdown;
  };

  const { data: salesData, isLoading, isRefetching, isError, error, refetch } = useQuery({
    queryKey: ['salesTarget', selectedMonth, employeeId],
    queryFn: async () => {
      if (!employeeId) throw new Error('Employee ID not found');

      try {
        const [monthlyResponse, weeklyResponse, previousMonthsResponse] = await Promise.all([
          axios.get(API.SALES_TARGET_EMPLOYEE(selectedMonth, employeeId)),
          axios.get(API.SALES_TARGET_EMPLOYEE_WEEKLY(selectedMonth, employeeId)).catch(() => null),
          axios.get(API.SALES_TARGET_EMPLOYEE_PREVIOUS_MONTHS(selectedMonth, employeeId)).catch(() => null),
        ]);

        const apiData = monthlyResponse.data?.data || monthlyResponse.data;
        const weeklyData = weeklyResponse?.data || null;
        const previousMonthsData = previousMonthsResponse?.data?.data || previousMonthsResponse?.data || null;

        // Transform Data
        if (apiData) {
          let status = 'pending';
          if (apiData.achievement_percent >= 100) {
            status = 'completed';
          } else if (apiData.achievement_percent > 0) {
            status = 'in_progress';
          }

          const [year, month] = selectedMonth.split('-');
          const assignedDate = `${year}-${month}-01`;
          const weeklyBreakdown = transformWeeklyData(weeklyData);

          const transformedCurrentTarget = {
            id: null,
            month: selectedMonth,
            targetVisits: apiData.target || 0,
            achievedVisits: apiData.completed || 0,
            status: status,
            assignedBy: 'CRM',
            assignedDate: assignedDate,
            weeklyBreakdown: weeklyBreakdown,
          };

          return {
            currentTarget: transformedCurrentTarget,
            achieved: apiData.completed || 0,
            historicalTargets: transformPreviousMonthsData(previousMonthsData),
          };
        } else {
          // Fallback logic
          const defaultData = getDefaultDataForMonth(selectedMonth);
          if (weeklyData) {
            defaultData.currentTarget.targetVisits = weeklyData.totalTarget || 0;
            defaultData.currentTarget.achievedVisits = weeklyData.totalAchieved || 0;
            defaultData.currentTarget.weeklyBreakdown = transformWeeklyData(weeklyData);

            if (weeklyData.totalTarget > 0) {
              const achievementPercent = (weeklyData.totalAchieved / weeklyData.totalTarget) * 100;
              if (achievementPercent >= 100) {
                defaultData.currentTarget.status = 'completed';
              } else if (achievementPercent > 0) {
                defaultData.currentTarget.status = 'in_progress';
              }
            }
          }
          defaultData.achieved = weeklyData?.totalAchieved || 0;
          defaultData.historicalTargets = transformPreviousMonthsData(previousMonthsData);
          return defaultData;
        }
      } catch (err) {
        throw err;
      }
    },
    enabled: !!employeeId,
    staleTime: 5 * 60 * 1000, // 5 Minutes Stale Time
  });

  const { currentTarget, achieved, historicalTargets } = salesData || {
    currentTarget: null,
    achieved: 0,
    historicalTargets: [],
  };

  const loading = isLoading;

  const calculateProgress = () => {
    if (!currentTarget || !currentTarget.targetVisits) return 0;
    return Math.min((achieved / currentTarget.targetVisits) * 100, 100);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return '#10B981'; // green
      case 'in_progress':
        return '#F59E0B'; // amber
      case 'pending':
        return '#6B7280'; // gray
      default:
        return '#6B7280';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'completed':
        return t('salesTargetScreen.status.completed');
      case 'in_progress':
        return t('salesTargetScreen.status.inProgress');
      case 'pending':
        return t('salesTargetScreen.status.pending');
      default:
        return t('salesTargetScreen.status.unknown');
    }
  };

  const progress = calculateProgress();
  const remaining = currentTarget
    ? Math.max(currentTarget.targetVisits - achieved, 0)
    : 0;
  const today = new Date();
  const daysInMonth = new Date(
    today.getFullYear(),
    today.getMonth() + 1,
    0,
  ).getDate();
  const daysRemaining = Math.max(daysInMonth - today.getDate(), 0);
  const requiredPerDay =
    daysRemaining > 0 ? Math.ceil(remaining / daysRemaining) : remaining;
  const avgVisitsPerDay =
    today.getDate() > 0
      ? Number((Math.round((achieved / today.getDate()) * 10) / 10).toFixed(1))
      : 0;

  const summaryStats = useMemo(() => {
    if (!currentTarget) {
      return [];
    }

    return [
      {
        label: t('salesTargetScreen.goalVisits'),
        value: `${currentTarget.targetVisits}`,
        subLabel: t('salesTargetScreen.assignedForMonth'),
        icon: 'bullseye-arrow',
        accent: '#E06C0E',
      },
      {
        label: t('salesTargetScreen.achieved'),
        value: `${achieved}`,
        subLabel: t('salesTargetScreen.complete', { percent: progress.toFixed(1) }),
        icon: 'check-decagram',
        accent: '#E06C0E',
      },
      {
        label: t('salesTargetScreen.remaining'),
        value: `${remaining}`,
        subLabel: `${requiredPerDay} ${t('salesTargetScreen.visitsPerDayNeeded')}`,
        icon: 'clock-alert',
        accent: '#E06C0E',
      },
      {
        label: t('salesTargetScreen.avgPerDay'),
        value: `${avgVisitsPerDay}`,
        subLabel: t('salesTargetScreen.visitsLogged'),
        icon: 'run-fast',
        accent: '#E06C0E',
      },
    ];
  }, [achieved, avgVisitsPerDay, currentTarget, progress, remaining, requiredPerDay]);

  const weeklyBreakdown = currentTarget?.weeklyBreakdown || [];

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#E06C0E" />
          <Text style={styles.loadingText}>{t('salesTargetScreen.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error && !currentTarget) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Material name="alert-circle-outline" size={48} color="#EF4444" />
          <Text style={styles.errorText}>{error?.message || t('salesTargetScreen.failedToLoad')}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => refetch()}>
            <Text style={styles.retryButtonText}>{t('salesTargetScreen.retry')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            colors={['#E06C0E']}
          />
        }>


        {/* Month Selector */}
        <View style={styles.monthSelectorContainer}>
          <Text style={styles.monthSelectorLabel}>{t('salesTargetScreen.selectMonth')}</Text>
          <TouchableOpacity
            style={styles.monthSelectorInput}
            onPress={() => {
              const currentYear = parseInt(selectedMonth.split('-')[0], 10);
              setPickerYear(currentYear);
              setMonthPickerVisible(true);
            }}>
            <View>
              <Text style={styles.monthSelectorValue}>
                {getMonthLabel(selectedMonth)}
              </Text>
              <Text style={styles.monthSelectorHint}>{t('salesTargetScreen.tapToChange')}</Text>
            </View>
            <Material name="chevron-down" size={20} color="#111827" />
          </TouchableOpacity>
        </View>

        {/* Current Month Overview */}
        {currentTarget && (
          <>
            <View style={styles.heroCard}>
              <View style={styles.heroCardLeft}>
                <View style={styles.heroBadge}>
                  <Material name="target-account" size={16} color="#E06C0E" />
                  <Text style={styles.heroBadgeText}>{t('salesTargetScreen.monthlyPlan')}</Text>
                </View>
                <Text style={styles.heroTitle}>{getCurrentMonthName()}</Text>
                <Text style={styles.heroSubTitle}>
                  {remaining > 0
                    ? t('salesTargetScreen.awayFromGoal', { count: formatVisits(remaining) })
                    : remaining === 0 && (!currentTarget?.targetVisits || achieved === 0)
                      ? t('salesTargetScreen.notStarted')
                      : t('salesTargetScreen.goalAchieved')}
                </Text>
                <View style={styles.heroStatusRow}>
                  <View
                    style={[
                      styles.heroStatusPill,
                      { backgroundColor: getStatusColor(currentTarget.status) + '15' },
                    ]}>
                    <View
                      style={[
                        styles.heroStatusDot,
                        { backgroundColor: getStatusColor(currentTarget.status) },
                      ]}
                    />
                    <Text
                      style={[
                        styles.heroStatusText,
                        { color: getStatusColor(currentTarget.status) },
                      ]}>
                      {getStatusText(currentTarget.status)}
                    </Text>
                  </View>

                </View>
                <Text style={styles.heroStatusMeta}>
                  {t('salesTargetScreen.updated')} {formatDate(currentTarget.assignedDate)}
                </Text>
              </View>
              <View style={styles.heroProgressCard}>
                <Text style={styles.heroProgressValue}>
                  {progress.toFixed(0)}%
                </Text>
                <Text style={styles.heroProgressLabel}>{t('salesTargetScreen.completion')}</Text>
                <View style={styles.heroProgressBarTrack}>
                  <View
                    style={[
                      styles.heroProgressBarFill,
                      { width: `${progress}%` },
                    ]}
                  />
                </View>
                <Text style={styles.heroProgressMeta}>
                  {achieved} / {currentTarget.targetVisits} {t('salesTargetScreen.visits')}
                </Text>
              </View>
            </View>

            {/* Summary Stats */}
            <View style={styles.summaryGrid}>
              {summaryStats.map((stat) => (
                <View key={stat.label} style={styles.summaryCardMini}>
                  <View
                    style={[
                      styles.summaryIconWrapper,
                      { backgroundColor: stat.accent + '15' },
                    ]}>
                    <Material name={stat.icon} size={18} color={stat.accent} />
                  </View>
                  <Text style={styles.summaryLabel}>{stat.label}</Text>
                  <Text style={styles.summaryValue}>{stat.value}</Text>
                  <Text style={styles.summarySubLabel}>{stat.subLabel}</Text>
                </View>
              ))}
            </View>

            {/* Detailed Target Card */}
            <View style={styles.currentTargetCard}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.monthLabel}>{t('salesTargetScreen.currentMonth')}</Text>
                  <Text style={styles.monthName}>{getCurrentMonthName()}</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: getStatusColor(currentTarget.status) + '20' },
                  ]}>
                  <Text
                    style={[
                      styles.statusText,
                      { color: getStatusColor(currentTarget.status) },
                    ]}>
                    {getStatusText(currentTarget.status)}
                  </Text>
                </View>
              </View>

              <View style={styles.targetInfo}>
                <View style={styles.targetRow}>
                  <View style={styles.targetRowLeft}>
                    <Material name="target" size={20} color="#E06C0E" />
                    <Text style={styles.targetLabel}>{t('salesTargetScreen.targetVisits')}</Text>
                  </View>
                  <Text style={styles.targetValue}>
                    {currentTarget.targetVisits}
                  </Text>
                </View>
                <View style={styles.targetRow}>
                  <View style={styles.targetRowLeft}>
                    <Material name="check-circle" size={20} color="#10B981" />
                    <Text style={styles.targetLabel}>{t('salesTargetScreen.completedVisits')}</Text>
                  </View>
                  <Text style={[styles.targetValue, styles.achievedValue]}>
                    {achieved}
                  </Text>
                </View>
                <View style={styles.targetRow}>
                  <View style={styles.targetRowLeft}>
                    <Material name="clock-outline" size={20} color="#F59E0B" />
                    <Text style={styles.targetLabel}>{t('salesTargetScreen.remainingVisits')}</Text>
                  </View>
                  <Text style={[styles.targetValue, styles.remainingValue]}>
                    {remaining}
                  </Text>
                </View>
              </View>

              {/* Progress Bar */}
              <View style={styles.progressContainer}>
                <View style={styles.progressBarBackground}>
                  <View
                    style={[
                      styles.progressBarFill,
                      { width: `${progress}%` },
                      progress >= 100 && styles.progressBarComplete,
                    ]}
                  />
                </View>
                <Text style={styles.progressText}>
                  {t('salesTargetScreen.complete', { percent: progress.toFixed(1) })}
                </Text>
              </View>

              {/* Assigned Info */}
              <View style={styles.assignedInfo}>
                <Material name="account-tie" size={16} color="#666" />
                <Text style={styles.assignedText}>
                  {t('salesTargetScreen.assignedBy', { name: currentTarget.assignedBy, date: formatDate(currentTarget.assignedDate) })}
                </Text>
              </View>

              {/* Visit Stats Card */}
              <View style={styles.visitStatsCard}>
                <View style={styles.visitStatItem}>
                  <Material name="calendar-month" size={24} color="#E06C0E" />
                  <Text style={styles.visitStatValue}>{requiredPerDay}</Text>
                  <Text style={styles.visitStatLabel}>{t('salesTargetScreen.requiredDaily')}</Text>
                </View>
                <View style={styles.visitStatDivider} />
                <View style={styles.visitStatItem}>
                  <Material name="trending-up" size={24} color="#10B981" />
                  <Text style={styles.visitStatValue}>{avgVisitsPerDay}</Text>
                  <Text style={styles.visitStatLabel}>{t('salesTargetScreen.avgVisitsDay')}</Text>
                </View>
              </View>
            </View>

            {/* Weekly Breakdown */}
            {weeklyBreakdown.length > 0 && (
              <View style={styles.weeklyCard}>
                <View style={styles.sectionHeader}>
                  <Material name="calendar-week" size={24} color="#2563EB" />
                  <Text style={styles.sectionTitle}>{t('salesTargetScreen.weeklyProgress')}</Text>
                </View>
                {weeklyBreakdown.map((week) => {
                  const weekProgress =
                    week.target > 0
                      ? Math.min((week.achieved / week.target) * 100, 120)
                      : 0;
                  return (
                    <View key={week.label} style={styles.weekRow}>
                      <View style={styles.weekRowHeader}>
                        <Text style={styles.weekLabel}>{week.label}</Text>
                        <Text style={styles.weekValue}>
                          {week.achieved}/{week.target}
                        </Text>
                      </View>
                      <View style={styles.weekBarTrack}>
                        <View
                          style={[
                            styles.weekBarFill,
                            {
                              width: `${weekProgress}%`,
                              backgroundColor:
                                week.achieved >= week.target ? '#10B981' : '#2563EB',
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.weekMeta}>{week.focus}</Text>
                    </View>
                  );
                })}
              </View>
            )}

          </>
        )}

        {/* Historical Records Section */}
        <View style={styles.historicalSection}>
          <View style={styles.sectionHeader}>
            <Material name="history" size={24} color="#E06C0E" />
            <Text style={styles.sectionTitle}>{t('salesTargetScreen.previousRecords')}</Text>
          </View>

          {historicalTargets.length === 0 ? (
            <View style={styles.emptyState}>
              <Material name="chart-line-variant" size={48} color="#CCC" />
              <Text style={styles.emptyStateText}>
                {t('salesTargetScreen.noRecords')}
              </Text>
            </View>
          ) : (
            historicalTargets.map((record, index) => {
              const recordProgress =
                (record.achievedVisits / record.targetVisits) * 100;
              return (
                <View key={record.id || index} style={styles.historicalCard}>
                  <View style={styles.historicalHeader}>
                    <View>
                      <Text style={styles.historicalMonth}>
                        {formatDate(record.month + '-01')}
                      </Text>
                      <Text style={styles.historicalDate}>
                        {formatDate(record.assignedDate)}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor:
                            getStatusColor(record.status) + '20',
                        },
                      ]}>
                      <Text
                        style={[
                          styles.statusText,
                          { color: getStatusColor(record.status) },
                        ]}>
                        {getStatusText(record.status)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.historicalStats}>
                    <View style={styles.statItem}>
                      <View style={styles.statItemHeader}>
                        <Material name="target" size={16} color="#E06C0E" />
                        <Text style={styles.statLabel}>{t('salesTargetScreen.target')}</Text>
                      </View>
                      <Text style={styles.statValue}>
                        {record.targetVisits}
                      </Text>
                    </View>
                    <View style={styles.statItem}>
                      <View style={styles.statItemHeader}>
                        <Material name="check-circle" size={16} color="#10B981" />
                        <Text style={styles.statLabel}>{t('salesTargetScreen.achieved')}</Text>
                      </View>
                      <Text
                        style={[
                          styles.statValue,
                          record.achievedVisits >= record.targetVisits
                            ? styles.successValue
                            : styles.warningValue,
                        ]}>
                        {record.achievedVisits}
                      </Text>
                    </View>
                    <View style={styles.statItem}>
                      <View style={styles.statItemHeader}>
                        <Material name="chart-line" size={16} color="#F59E0B" />
                        <Text style={styles.statLabel}>{t('salesTargetScreen.progress')}</Text>
                      </View>
                      <Text style={styles.statValue}>
                        {recordProgress.toFixed(1)}%
                      </Text>
                    </View>
                  </View>

                  <View style={styles.historicalProgressBar}>
                    <View
                      style={[
                        styles.historicalProgressFill,
                        {
                          width: `${Math.min(recordProgress, 100)}%`,
                          backgroundColor:
                            recordProgress >= 100 ? '#10B981' : '#F59E0B',
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
      <Modal
        visible={isMonthPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMonthPickerVisible(false)}>
        <Pressable
          style={styles.monthModalOverlay}
          onPress={() => setMonthPickerVisible(false)}>
          <View style={styles.monthModalCard}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>{t('salesTargetScreen.selectMonth')}</Text>
              <View style={styles.yearSelector}>
                <TouchableOpacity
                  onPress={() => setPickerYear(prev => prev - 1)}
                  style={styles.yearArrow}>
                  <Material name="chevron-left" size={24} color="#E06C0E" />
                </TouchableOpacity>
                <Text style={styles.yearText}>{pickerYear}</Text>
                <TouchableOpacity
                  onPress={() => setPickerYear(prev => prev + 1)}
                  style={styles.yearArrow}>
                  <Material name="chevron-right" size={24} color="#E06C0E" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.monthsGrid}>
              {Array.from({ length: 12 }).map((_, index) => {
                const monthNum = String(index + 1).padStart(2, '0');
                const monthValue = `${pickerYear}-${monthNum}`;
                const isSelected = selectedMonth === monthValue;
                const date = new Date(pickerYear, index);
                const monthName = date.toLocaleString('default', {
                  month: 'short',
                });

                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.monthGridItem,
                      isSelected && styles.monthGridItemActive,
                    ]}
                    onPress={() => handleMonthSelect(monthValue)}>
                    <Text
                      style={[
                        styles.monthGridText,
                        isSelected && styles.monthGridTextActive,
                      ]}>
                      {monthName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.closePickerButton}
              onPress={() => setMonthPickerVisible(false)}>
              <Text style={styles.closePickerText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 20,
    backgroundColor: '#E06C0E',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
  },
  heroCard: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 20,
    borderRadius: 18,
    backgroundColor: '#FFF7F0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    borderWidth: 1,
    borderColor: '#E06C0E',
  },
  heroCardLeft: {
    flex: 1,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FFEAD5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 12,
  },
  heroBadgeText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '600',
    color: '#C2410C',
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1F2937',
  },
  heroSubTitle: {
    marginTop: 4,
    color: '#92400E',
    fontSize: 14,
    lineHeight: 20,
  },
  heroStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    gap: 12,
  },
  heroStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    marginRight: 6,
  },
  heroStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  heroStatusMeta: {
    marginTop: 8,
    marginLeft: 5,
    fontSize: 12,
    color: '#9A3412',
  },
  heroProgressCard: {
    width: 130,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E06C0E',
  },
  heroProgressValue: {
    fontSize: 34,
    fontWeight: '700',
    color: '#E06C0E',
  },
  heroProgressLabel: {
    color: '#6B7280',
    fontSize: 13,
    marginTop: 4,
  },
  heroProgressBarTrack: {
    width: '100%',
    height: 6,
    borderRadius: 999,
    backgroundColor: '#FDEAD7',
    marginTop: 12,
    overflow: 'hidden',
  },
  heroProgressBarFill: {
    height: '100%',
    backgroundColor: '#E06C0E',
    borderRadius: 999,
  },
  heroProgressMeta: {
    marginTop: 10,
    fontSize: 12,
    color: '#9A3412',
  },
  monthSelectorContainer: {
    marginTop: 8,
    paddingHorizontal: 16,
  },
  monthSelectorLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: 8,
  },
  monthSelectorInput: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#FFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#d1d5db',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  monthSelectorValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  monthSelectorHint: {
    marginTop: 2,
    fontSize: 12,
    color: '#9CA3AF',
  },
  monthModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-end',
  },
  monthModalCard: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
    maxHeight: '70%',
  },
  monthModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  monthModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  monthList: {
    paddingBottom: 16,
  },
  monthListItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  monthListItemActive: {
    backgroundColor: '#FFF9F5',
  },
  monthListItemText: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
  },
  monthListItemTextActive: {
    color: '#E06C0E',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: 16,
    marginTop: 16,
    gap: 12,
  },
  summaryCardMini: {
    flexBasis: '48%',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#d1d5db',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  summaryIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 13,
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginTop: 4,
  },
  summarySubLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  weeklyCard: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginTop: 20,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  weekRow: {
    marginBottom: 16,
  },
  weekRowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  weekLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  weekValue: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
  },
  weekBarTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: '#E5E7EB',
    marginTop: 8,
    overflow: 'hidden',
  },
  weekBarFill: {
    height: '100%',
    borderRadius: 999,
  },
  weekMeta: {
    marginTop: 6,
    fontSize: 12,
    color: '#6B7280',
  },
  currentTargetCard: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  monthLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  monthName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  targetInfo: {
    marginBottom: 20,
  },
  targetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  targetRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  targetLabel: {
    fontSize: 15,
    color: '#666',
    fontWeight: '500',
  },
  targetValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
  },
  achievedValue: {
    color: '#10B981',
  },
  remainingValue: {
    color: '#F59E0B',
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressBarBackground: {
    height: 12,
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#E06C0E',
    borderRadius: 6,
  },
  progressBarComplete: {
    backgroundColor: '#10B981',
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'right',
  },
  assignedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  assignedText: {
    marginLeft: 8,
    fontSize: 13,
    color: '#666',
  },
  historicalSection: {
    marginTop: 16,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginLeft: 8,
  },
  emptyState: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#d1d5db',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    marginTop: 12,
    fontSize: 16,
    color: '#999',
  },
  historicalCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#d1d5db',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  historicalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  historicalMonth: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  historicalDate: {
    fontSize: 12,
    color: '#666',
  },
  historicalStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
  },
  successValue: {
    color: '#10B981',
  },
  warningValue: {
    color: '#F59E0B',
  },
  historicalProgressBar: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  historicalProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  visitStatsCard: {
    flexDirection: 'row',
    backgroundColor: '#FFF7F2',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#E06C0E',
  },
  visitStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  visitStatDivider: {
    width: 1,
    backgroundColor: '#FFE5D4',
    marginHorizontal: 16,
  },
  visitStatValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginTop: 8,
    marginBottom: 4,
  },
  visitStatLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  // Month Picker Styles
  monthModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  monthModalCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 20,
    width: '100%',
    maxWidth: 340,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  pickerHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  yearSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF7ED',
    originalBackgroundColor: '#FFF2E8',
    borderRadius: 30,
    paddingHorizontal: 12,
    paddingVertical: 8,
    width: 180,
  },
  yearArrow: {
    padding: 4,
    backgroundColor: '#FFF',
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  yearText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#E06C0E',
    textAlign: 'center',
  },
  monthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignContent: 'center',
    rowGap: 12,
    marginBottom: 24,
  },
  monthGridItem: {
    width: '31%',
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#fff',
  },
  monthGridItemActive: {
    backgroundColor: '#E06C0E',
    borderColor: '#E06C0E',
    shadowColor: '#E06C0E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  monthGridText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4B5563',
  },
  monthGridTextActive: {
    color: '#FFF',
    fontWeight: '700',
  },
  closePickerButton: {
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  closePickerText: {
    fontSize: 15,
    color: '#374151',
    fontWeight: '600',
  },
});

export default SalesTarget;

