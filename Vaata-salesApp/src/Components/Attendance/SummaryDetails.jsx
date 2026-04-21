import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';

export default function SummaryDetails({ summaryData, leaveData = [], attendanceData = [], currentDate = new Date(), selectedMonth }) {
  const { t, i18n } = useTranslation();
  // -----------------------------
  // COUNTS (Using Backend Summary if available, fallback to local logic?)
  // -----------------------------

  // Parse selectedMonth (YYYY-MM format) or fall back to currentDate
  const getTargetDate = () => {
    if (selectedMonth) {
      const [year, month] = selectedMonth.split('-');
      return new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1);
    }
    return new Date(currentDate);
  };
  const targetDate = getTargetDate();

  // Use Summary Data if available
  // NOTE: 'present' includes half days as full count now (from parent)
  const present = summaryData?.presentCount || 0;
  const absent = summaryData?.absentCount || 0;
  const halfDay = summaryData?.halfDayCount || 0;
  const leaveApproved = summaryData?.leaveCount || 0;
  console.log('--- SummaryDetails: summaryData ---', JSON.stringify(summaryData, null, 2));
  console.log('--- Leave Breakdown ---');
  console.log(`Initial Leave Count (Full + Half): ${summaryData?.leaveCount}`);
  console.log(`Pure Full Day Leaves: ${summaryData?.leaveCount - summaryData?.halfDayCount}`);
  console.log(`Half Day Leaves: ${summaryData?.halfDayCount}`);
  const pending = summaryData?.pendingLeaveCount || 0;

  // New Formula: Total Working Days = Total Present - (Half Day / 2)
  // Since 'present' already includes 'halfDay' counts fully (due to parent logic),
  // (Full + Half) - (Half / 2) = Full + 0.5 * Half
  // This gives "Effective Days Worked"
  const totalWorkingDays = present - (halfDay / 2);

  const workingDaysBackend = summaryData?.workingDays || 0;

  // Rejected is not in summary, calculate locally from leaveData (Selected Month)
  const rejected = leaveData.filter(i => {
    if (i.status !== 'Rejected') return false;
    // simple check if leave overlaps selected month
    const start = new Date(i.start_date);
    const end = new Date(i.end_date);
    // Check if same month/year
    return (start.getMonth() === targetDate.getMonth() && start.getFullYear() === targetDate.getFullYear()) ||
      (end.getMonth() === targetDate.getMonth() && end.getFullYear() === targetDate.getFullYear());
  }).length;


  // 🌟 Attendance rate (Effective Presence / Company Working Days)
  // Working Days in CRM usually means Total Expected Working Days.
  // Converting to string to standardise display
  const effectivePresence = totalWorkingDays;
  const attendanceRate =
    workingDaysBackend > 0
      ? ((effectivePresence / workingDaysBackend) * 100).toFixed(1)
      : '0';

  // 🌟 Total Hours Worked
  // Must filter attendanceData for selected month
  const calculateHours = (inTime, outTime) => {
    if (!inTime || !outTime) return 0;
    const start = new Date(`2000-01-01 ${inTime}`);
    const end = new Date(`2000-01-01 ${outTime}`);
    const hours = (end - start) / (1000 * 60 * 60);
    return hours > 0 ? hours : 0;
  };

  let totalHours = 0;
  attendanceData.forEach(i => {
    const iDate = new Date(i.date);
    if (iDate.getMonth() === targetDate.getMonth() && iDate.getFullYear() === targetDate.getFullYear()) {
      totalHours += calculateHours(i.check_in_time, i.check_out_time);
    }
  });

  // Avg Hours/Day: Total Hours / Effective Working Days
  const avgHoursDisplay = effectivePresence > 0 ? (totalHours / effectivePresence).toFixed(1) : '0';

  // Format hours into h/m
  const formatHours = hrs =>
    `${Math.floor(hrs)}h ${Math.round((hrs % 1) * 60)}m`;

  const monthName = targetDate.toLocaleString(i18n.language, { month: 'long', year: 'numeric' });

  return (
    <>
      {/* MONTH OVERVIEW */}
      <View style={styles.overviewCard}>
        <View style={styles.overviewHeader}>
          <Text style={styles.overviewTitle}>{monthName} {t('attendance.summaryDetails.breakdown')}</Text>
          <Text style={styles.overviewSubtitle}>{t('attendance.summaryDetails.subtitle')}</Text>
        </View>

        <View style={styles.overviewItem}>
          <View style={[styles.miniIcon, { backgroundColor: '#FFF7ED' }]}>
            <Ionicons name="calendar-outline" size={16} color="#E06C0E" />
          </View>
          <Text style={styles.overviewLabel}>{t('attendance.summaryDetails.scheduledWorkingDays')}</Text>
          <Text style={styles.overviewValue}>{workingDaysBackend}</Text>
        </View>

        <View style={styles.overviewItem}>
          <View style={[styles.miniIcon, { backgroundColor: '#ECFDF5' }]}>
            <Ionicons name="checkmark-circle-outline" size={16} color="#10B981" />
          </View>
          <Text style={styles.overviewLabel}>{t('attendance.summaryDetails.presentFull')}</Text>
          <Text style={styles.overviewValue}>{present - halfDay}</Text>
          {/* Note: 'present' passed in includes half days. Showing Pure Full Days might be cleaner here? 
              Actually, 'present' in parent INCLUDES half days. 
              If user wants "Present" line to mean "Full Days", we should subtract halfDay.
              Let's stick to what data we have, but maybe clarify label.
              Actually, usually "Present" implies "Showed up". 
              Let's leave value as is but maybe label "Days Attended"? 
              Let's stick to "Present" for consistency with graph. */}
        </View>

        <View style={styles.overviewItem}>
          <View style={[styles.miniIcon, { backgroundColor: '#EFF6FF' }]}>
            <Ionicons name="partly-sunny-outline" size={16} color="#3B82F6" />
          </View>
          <Text style={styles.overviewLabel}>{t('attendance.summaryDetails.halfDays')}</Text>
          <Text style={styles.overviewValue}>{halfDay}</Text>
        </View>

        <View style={styles.overviewItem}>
          <View style={[styles.miniIcon, { backgroundColor: '#FEF2F2' }]}>
            <Ionicons name="close-circle-outline" size={16} color="#EF4444" />
          </View>
          <Text style={styles.overviewLabel}>{t('attendance.summaryDetails.absent')}</Text>
          <Text style={styles.overviewValue}>{absent}</Text>
        </View>

        <View style={styles.overviewItem}>
          <View style={[styles.miniIcon, { backgroundColor: '#F3E8FF' }]}>
            <Ionicons name="briefcase-outline" size={16} color="#8B5CF6" />
          </View>
          <Text style={styles.overviewLabel}>{t('attendance.summaryDetails.leavesApproved')}</Text>
          <Text style={styles.overviewValue}>{leaveApproved}</Text>
        </View>

        <View style={styles.overviewItem}>
          <View style={[styles.miniIcon, { backgroundColor: '#FEF2F2' }]}>
            <Ionicons name="close-outline" size={16} color="#D32F2F" />
          </View>
          <Text style={styles.overviewLabel}>{t('attendance.summaryDetails.leavesRejected')}</Text>
          <Text style={styles.overviewValue}>{rejected}</Text>
        </View>

        <View style={styles.overviewItem}>
          <View style={[styles.miniIcon, { backgroundColor: '#FFFBEB' }]}>
            <Ionicons name="time-outline" size={16} color="#F59E0B" />
          </View>
          <Text style={styles.overviewLabel}>{t('attendance.summaryDetails.leavesPending')}</Text>
          <Text style={styles.overviewValue}>{pending}</Text>
        </View>
      </View>
      {/* SUMMARY CARD - UPDATED GRID DESIGN */}
      <View style={styles.summaryCard}>
        {/* Row 1: Days & Rate */}
        <View style={styles.gridRow}>
          <View style={styles.gridItem}>
            <View style={styles.iconContainer}>
              <Ionicons name="calendar" size={18} color="#E06C0E" />
            </View>
            <View>
              <Text style={styles.gridLabel}>{t('attendance.summaryDetails.daysWorked')}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                <Text style={styles.gridValueMain}>{totalWorkingDays}</Text>
                <Text style={styles.gridValueSub}> / {workingDaysBackend}</Text>
              </View>
            </View>
          </View>

          <View style={styles.verticalDivider} />

          <View style={styles.gridItem}>
            <View style={[styles.iconContainer, { backgroundColor: '#ECFDF5' }]}>
              <Ionicons name="pie-chart" size={18} color="#10B981" />
            </View>
            <View>
              <Text style={styles.gridLabel}>{t('attendance.summaryDetails.attendanceRate')}</Text>
              <Text style={[styles.gridValueMain, { color: '#10B981' }]}>{attendanceRate}%</Text>
            </View>
          </View>
        </View>

        <View style={styles.horizontalDivider} />

        {/* Row 2: Hours & Avg */}
        <View style={styles.gridRow}>
          <View style={styles.gridItem}>
            <View style={[styles.iconContainer, { backgroundColor: '#EFF6FF' }]}>
              <Ionicons name="time" size={18} color="#3B82F6" />
            </View>
            <View>
              <Text style={styles.gridLabel}>{t('attendance.summaryDetails.totalHours')}</Text>
              <Text style={styles.gridValueMain}>{formatHours(totalHours)}</Text>
            </View>
          </View>

          <View style={styles.verticalDivider} />

          <View style={styles.gridItem}>
            <View style={[styles.iconContainer, { backgroundColor: '#FFF7ED' }]}>
              <Ionicons name="speedometer" size={18} color="#F59E0B" />
            </View>
            <View>
              <Text style={styles.gridLabel}>{t('attendance.summaryDetails.dailyAvg')}</Text>
              <Text style={styles.gridValueMain}>{avgHoursDisplay}h</Text>
            </View>
          </View>
        </View>
      </View>


    </>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    // elevation: 3,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  gridItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF7ED', // Default Orange Tint
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
    fontWeight: '500',
  },
  gridValueMain: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  gridValueSub: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  verticalDivider: {
    width: 1,
    height: '80%',
    backgroundColor: '#F3F4F6',
    marginHorizontal: 8,
  },
  horizontalDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 4,
  },

  // Overview Styles
  overviewCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  overviewHeader: {
    marginBottom: 20,
  },
  overviewTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  overviewSubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 4,
  },
  overviewItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  miniIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  overviewLabel: {
    fontSize: 15,
    color: '#4B5563',
    flex: 1,
    fontWeight: '500',
  },
  overviewValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
});
