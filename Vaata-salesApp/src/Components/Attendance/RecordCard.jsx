import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import Ionicons from 'react-native-vector-icons/Ionicons';

export default function RecordCard({ record, expandedIndex, index, setExpandedIndex, getStatusColor, getStatusBgColor }) {
  const { t } = useTranslation();
  const handlePress = () => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  return (
    <View style={styles.recordCard}>
      {/* ===== HEADER ===== */}
      <TouchableOpacity style={styles.recordHeader} onPress={handlePress}>
        <View>
          <Text style={styles.recordDate}>{record.date}</Text>
          <Text style={styles.recordDay}>{record.day || ''}</Text>
        </View>

        <View style={styles.headerRight}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusBgColor(record.status) }]}>
            <Text style={[styles.statusBadgeText, { color: getStatusColor(record.status) }]}>
              {t(`attendance.status.${record.status === 'Half_Day' ? 'halfDay' : record.status.toLowerCase()}`, { defaultValue: record.status })}
            </Text>
          </View>
          <Ionicons
            name={expandedIndex === index ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#E06C0E"
            style={{ marginLeft: 8 }}
          />
        </View>
      </TouchableOpacity>

      {expandedIndex === index && (
        <View style={styles.expandedContent}>
          {(record.status === 'Leave' || record.status === 'Leave Pending') && record.leaveDetails ? (
            <View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('attendance.recordCard.type')}</Text>
                <Text style={styles.detailValue}>{record.leaveDetails.type}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('attendance.recordCard.duration')}</Text>
                <Text style={styles.detailValue}>{record.leaveDetails.start_date} → {record.leaveDetails.end_date}</Text>
              </View>
              {record.leaveDetails.type.toLowerCase().includes('half') && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('attendance.recordCard.session')}</Text>
                  <Text style={styles.detailValue}>{record.leaveDetails.half_day}</Text>
                </View>
              )}
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('attendance.recordCard.reason')}</Text>
                <Text style={[styles.detailValue, { flex: 1, flexWrap: 'wrap' }]}>{record.leaveDetails.reason}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('attendance.recordCard.statusLabel')}</Text>
                <Text style={[styles.detailValue, {
                  color: record.leaveDetails.status === 'Approved' ? 'green' : record.leaveDetails.status === 'Rejected' ? 'red' : '#E06C0E'
                }]}>
                  {record.leaveDetails.status}
                </Text>
              </View>
              {record.leaveDetails.remarks && (
                <View style={{ marginTop: 8 }}>
                  <Text style={styles.detailLabel}>{t('attendance.recordCard.adminRemarks')}</Text>
                  <Text style={[styles.detailValue, { color: '#666', fontStyle: 'italic' }]}>{record.leaveDetails.remarks}</Text>
                </View>
              )}
            </View>
          ) : record.status !== 'Absent' && (
            <View style={styles.timeRow}>
              <View style={styles.timeItem}>
                <Text style={styles.timeLabel}>{t('attendance.checkIn')}</Text>
                <Text style={styles.timeValue}>{record.checkIn}</Text>
              </View>
              <View style={styles.timeItem}>
                <Text style={styles.timeLabel}>{t('attendance.checkOut')}</Text>
                <Text style={styles.timeValue}>{record.checkOut}</Text>
              </View>
              <View style={styles.timeItem}>
                <Text style={styles.timeLabel}>{t('attendance.recordCard.totalHours')}</Text>
                <Text style={[styles.timeValue, styles.hoursText]}>{record.hours}</Text>
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  recordCard: { marginBottom: 6, marginTop: 10, backgroundColor: 'white', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 6, borderWidth: 1, borderColor: 'rgba(0,0,0,0.12)' },
  recordHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recordDate: { fontSize: 16, fontWeight: 'bold', color: '#111' },
  recordDay: { fontSize: 13, color: '#666', marginTop: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  statusBadgeText: { fontSize: 12, fontWeight: '700' },
  expandedContent: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderColor: 'rgba(0,0,0,0.12)' },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  timeItem: { flex: 1, alignItems: 'center' },
  timeLabel: { fontSize: 12, color: '#777' },
  timeValue: { fontSize: 14, fontWeight: '700', color: '#111' },
  hoursText: { color: '#E06C0E' },
  detailRow: { flexDirection: 'row', marginBottom: 6 },
  detailLabel: { width: 100, fontSize: 13, color: '#666', fontWeight: '500' },
  detailValue: { fontSize: 13, color: '#111', fontWeight: '600' },
});
