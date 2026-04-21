import React, { useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

if (Platform.OS === 'android') {
    if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }
}

const AttendanceCard = ({ item, formatDate, getStatusColor }) => {
    const [expanded, setExpanded] = useState(false);

    const toggleExpand = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpanded(!expanded);
    };

    const formatTime = (timeString) => {
        if (!timeString) return '-';
        const [hours, minutes] = timeString.split(':');
        if (hours !== undefined && minutes !== undefined) {
            const date = new Date();
            date.setHours(parseInt(hours, 10));
            date.setMinutes(parseInt(minutes, 10));
            return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
        }
        return timeString;
    };

    const isHoliday = item.type === 'holiday';
    const hasExtraDetails = !isHoliday && (!!item.location || (item.check_in && item.check_out));

    return (
        <View style={styles.attendanceProCard}>
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={toggleExpand}
                disabled={!hasExtraDetails}
                style={styles.cardTouchable}>

                <View style={styles.attendanceProHeader}>
                    <View style={[
                        styles.typeIconCircle,
                        {
                            backgroundColor: getStatusColor(item.status) + '10',
                            borderColor: getStatusColor(item.status) + '20'
                        }
                    ]}>
                        <MaterialCommunityIcons
                            name={
                                item.isHalfDay
                                    ? 'account-clock'
                                    : item.type === 'leave'
                                        ? 'account-off'
                                        : item.type === 'holiday'
                                            ? 'umbrella'
                                            : 'account-check'
                            }
                            size={24}
                            color={getStatusColor(item.status)}
                        />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.attendanceDate}>{formatDate(item.date)}</Text>
                        <Text style={styles.attendanceTimeSub}>
                            {item.holidayName
                                ? item.holidayName
                                : item.isApprovedLeave && !item.check_in
                                    ? `Approved ${item.isHalfDay ? 'Half Day' : (item.leaveType || 'Leave')}`
                                    : item.check_in
                                        ? `${formatTime(item.check_in)} — ${formatTime(item.check_out) || 'Present'}`
                                        : item.type === 'leave'
                                            ? `Approved ${item.isHalfDay ? 'Half Day' : (item.leaveType || 'Leave')}`
                                            : 'Absent'}
                        </Text>
                    </View>
                    <View
                        style={[
                            styles.statusBadgePro,
                            { backgroundColor: getStatusColor(item.status) + '15' },
                        ]}>
                        <Text
                            style={[
                                styles.statusTextPro,
                                { color: getStatusColor(item.status) },
                            ]}>
                            {item.status?.toUpperCase()}
                        </Text>
                    </View>
                    {hasExtraDetails && (
                        <View style={{ marginLeft: 8 }}>
                            <Icon name={expanded ? "chevron-up" : "chevron-down"} size={16} color="#94A3B8" />
                        </View>
                    )}
                </View>

                <View style={styles.attendanceProDivider} />

                <View style={styles.attendanceProFooter}>
                    <View style={styles.shiftBadge}>
                        <Icon
                            name={item.holidayName ? 'umbrella' : 'clock'}
                            size={10}
                            color="#64748B"
                            style={{ marginRight: 4 }}
                        />
                        <Text style={styles.typeLabel}>
                            {item.holidayName
                                ? 'Holiday'
                                : (item.isApprovedLeave || item.type === 'leave')
                                    ? `Approved ${item.leaveType || item.location || 'Leave'}`
                                    : (item.status?.toLowerCase().includes('half') || (item.total > 0 && item.total < 4.5))
                                        ? 'Half Day Shift'
                                        : 'Regular Shift'}
                        </Text>
                    </View>
                    {!item.holidayName && (!item.isApprovedLeave || item.isHalfDay) && item.status?.toLowerCase() !== 'holiday' && (
                        <View style={styles.hoursContainer}>
                            <Text style={styles.durationLabel}>WORK DURATION</Text>
                            <Text style={styles.attendanceProHours}>
                                {parseFloat(item.total || 0).toFixed(2)} HRS
                            </Text>
                        </View>
                    )}
                </View>
            </TouchableOpacity>

            {expanded && (
                <View style={styles.expandedContent}>
                    <View style={styles.detailCard}>
                        <View style={styles.detailGrid}>
                            <View style={styles.detailItem}>
                                <Text style={styles.detailLabel}>Check In</Text>
                                <Text style={styles.detailValue}>{formatTime(item.check_in)}</Text>
                            </View>
                            <View style={styles.detailItem}>
                                <Text style={styles.detailLabel}>Check Out</Text>
                                <Text style={styles.detailValue}>{formatTime(item.check_out)}</Text>
                            </View>
                        </View>

                        {item.attendanceLocation && (
                            <>
                                <View style={styles.detailDivider} />
                                <Text style={styles.detailLabel}>Check-in Location</Text>
                                <View style={styles.locationContainer}>
                                    <Icon name="map-pin" size={12} color="#64748B" />
                                    <Text style={styles.locationValue}>{item.attendanceLocation}</Text>
                                </View>
                            </>
                        )}
                    </View>
                </View>
            )}
        </View>
    );
};

const AttendanceList = ({
    loading,
    filteredReports,
    selectedFilter,
    formatDate,
    getStatusColor,
}) => {
    return (
        <View style={styles.reportsSection}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{selectedFilter} Records</Text>
                <Text style={styles.sectionSubtitle}>
                    {filteredReports.length} {filteredReports.length === 1 ? 'record' : 'records'}
                </Text>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                </View>
            ) : filteredReports.length === 0 ? (
                <View style={styles.emptyState}>
                    <Icon name="calendar" size={48} color="#CBD5E1" />
                    <Text style={styles.emptyStateText}>No attendance records found</Text>
                    <Text style={styles.emptyStateSubtext}>Try selecting a different filter</Text>
                </View>
            ) : (
                filteredReports.map((item, index) => (
                    <AttendanceCard
                        key={index}
                        item={item}
                        formatDate={formatDate}
                        getStatusColor={getStatusColor}
                    />
                ))
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    reportsSection: { marginTop: 16, marginBottom: 40 },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    sectionTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
    sectionSubtitle: { fontSize: 13, color: '#64748B', fontWeight: '500' },
    loadingContainer: { paddingVertical: 40, alignItems: 'center' },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyStateText: { fontSize: 16, fontWeight: '700', color: '#64748B', marginTop: 16 },
    emptyStateSubtext: { fontSize: 14, color: '#94A3B8', marginTop: 4 },

    attendanceProCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        marginBottom: 16,
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    cardTouchable: { padding: 20 },
    attendanceProHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    typeIconCircle: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: '#FFF7ED',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#FFEDD5',
    },
    attendanceDate: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
    attendanceTimeSub: { fontSize: 13, color: '#64748B', marginTop: 2, fontWeight: '500' },
    statusBadgePro: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
    },
    statusTextPro: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
    attendanceProDivider: {
        height: 1,
        backgroundColor: '#F1F5F9',
        marginBottom: 16,
    },
    attendanceProFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    shiftBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F1F5F9',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    typeLabel: {
        fontSize: 10,
        fontWeight: '700',
        color: '#64748B',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    hoursContainer: {
        alignItems: 'flex-end',
    },
    durationLabel: {
        fontSize: 8,
        fontWeight: '800',
        color: '#94A3B8',
        marginBottom: 2,
        letterSpacing: 0.5,
    },
    attendanceProHours: { fontSize: 18, fontWeight: '800', color: '#0F172A' },

    expandedContent: {
        paddingHorizontal: 20,
        paddingBottom: 20,
        backgroundColor: '#F8FAFC',
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
        paddingTop: 16,
    },
    detailCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.02,
        shadowRadius: 4,
    },
    detailGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    detailItem: { flex: 1 },
    detailLabel: { fontSize: 11, fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', marginBottom: 6, letterSpacing: 0.5 },
    detailValue: { fontSize: 14, color: '#1E293B', fontWeight: '800' },
    detailDivider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 12 },
    locationContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        marginTop: 4,
        backgroundColor: '#F8FAFC',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    locationValue: { fontSize: 13, color: '#475569', fontWeight: '500', flex: 1, lineHeight: 18 },
});

export default AttendanceList;

