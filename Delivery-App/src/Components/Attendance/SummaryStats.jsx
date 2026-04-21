import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

export default function SummaryStats({ summaryData, leaveData = [], selectedMonth }) {
  // ------------------------------
  // COUNTS
  // ------------------------------

  // Use Summary Data if available
  const present = summaryData?.presentCount || 0;
  const absent = summaryData?.absentCount || 0;
  const halfDay = summaryData?.halfDayCount || 0;
  const leaveApproved = summaryData?.leaveCount || 0;
  const pending = summaryData?.pendingLeaveCount || 0;


  // Rejected calculated locally (filtered by selected month)
  const rejected = leaveData.filter(i => {
    if (i.status !== 'Rejected') return false;
    const start = new Date(i.start_date);
    const end = new Date(i.end_date);
    // Parse selectedMonth (YYYY-MM format) or fall back to current month
    const [targetYear, targetMonthStr] = selectedMonth ? selectedMonth.split('-') : [];
    const targetMonth = targetMonthStr ? parseInt(targetMonthStr, 10) - 1 : new Date().getMonth();
    const targetYearNum = targetYear ? parseInt(targetYear, 10) : new Date().getFullYear();
    return (start.getMonth() === targetMonth && start.getFullYear() === targetYearNum) ||
      (end.getMonth() === targetMonth && end.getFullYear() === targetYearNum);
  }).length;

  const statsList = [
    {
      label: 'Present',
      value: present,
      icon: 'checkmark-circle-outline',
      bg: '#D1FAE5',
      color: '#10B981',
    },
    {
      label: 'Absent',
      value: absent,
      icon: 'close-circle-outline',
      bg: '#FEE2E2',
      color: '#EF4444',
    },
    {
      label: 'Pending Leave',
      value: pending,
      icon: 'time-outline',
      bg: '#FEF3C7',
      color: '#F59E0B',
    },
    {
      label: 'Approved Leave',
      value: leaveApproved,
      icon: 'briefcase-outline',
      bg: '#EDE9FE',
      color: '#8B5CF6',
    },
    {
      label: 'Rejected Leave',
      value: rejected,
      icon: 'close-outline',
      bg: '#FCE7E7', // Light red/pink distinct from Absent
      color: '#D32F2F',
    },
    {
      label: 'Half Day',
      value: halfDay,
      icon: 'partly-sunny-outline',
      bg: '#DBEAFE',
      color: '#3B82F6',
    },
  ];

  return (
    <View style={styles.statsGrid}>
      {statsList.map((item, index) => (
        <View key={index} style={styles.summaryButton}>
          <View style={[styles.circle, { backgroundColor: item.bg }]}>
            <Ionicons name={item.icon} size={28} color={item.color} />
          </View>

          <Text style={styles.statValue}>{item.value}</Text>
          <Text style={styles.featureText}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  summaryButton: {
    width: '47%',
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 20,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#d1d5db',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 3,
  },
  circle: {
    width: 45,
    height: 45,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111',
    marginBottom: 2,
  },
  featureText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
});
