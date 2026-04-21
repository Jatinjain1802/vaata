import React, { useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Image, LayoutAnimation, Platform, UIManager } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { API, BASE_URL } from '../../../../Config/api';

if (Platform.OS === 'android') {
    if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }
}

const ShopDetailItem = React.memo(({ item, formatTime, getStatusColor, groupDate }) => {
    const [expanded, setExpanded] = useState(false);

    const toggleExpand = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpanded(!expanded);
    };

    const todayStr = new Date().toISOString().split('T')[0];
    const isToday = groupDate === todayStr;

    const isCompleted = item.checkout_time || (item.status && item.status.toLowerCase() === 'completed');

    // Logic: 'In Progress' (Live) is ONLY for today
    const isInProgress = isToday && ((item.checkin_time && !item.checkout_time) || (item.status && (item.status.toLowerCase() === 'in progress' || item.status.toLowerCase() === 'in-progress')));

    // Determine status color based on restricted logic
    const displayStatus = isCompleted ? 'Completed' : (isInProgress ? 'In Progress' : 'Planned');
    const statusColor = getStatusColor(displayStatus);

    return (
        <View style={styles.shopItemContainer}>
            <TouchableOpacity
                style={styles.shopItemHeader}
                onPress={toggleExpand}
                activeOpacity={0.7}
            >
                <View style={styles.shopInfoLeft}>
                    {isToday && <View style={[styles.shopStatusDot, { backgroundColor: statusColor }]} />}
                    <Text style={styles.shopItemName} numberOfLines={1}>{item.shop_name || 'Unknown Shop'}</Text>
                </View>

                <View style={styles.shopInfoRight}>
                    {isToday && (
                        <View style={[styles.miniStatusBadge, { backgroundColor: statusColor + '15' }]}>
                            <Text style={[styles.miniStatusText, { color: statusColor }]}>
                                {isCompleted ? 'Done' : isInProgress ? 'Live' : 'Next'}
                            </Text>
                        </View>
                    )}
                    <Icon name={expanded ? "chevron-up" : "chevron-down"} size={16} color="#94A3B8" />
                </View>
            </TouchableOpacity>

            {expanded && (
                <View style={styles.shopExpandedDetails}>
                    <View style={styles.timingGrid}>
                        <View style={styles.timingItem}>
                            <Text style={styles.timingLabel}>Check-in</Text>
                            <Text style={styles.timingValue}>{formatTime(item.checkin_time)}</Text>
                        </View>
                        <View style={styles.timingItem}>
                            <Text style={styles.timingLabel}>Check-out</Text>
                            <Text style={styles.timingValue}>{formatTime(item.checkout_time)}</Text>
                        </View>
                        {item.checkin_time && item.checkout_time && (
                            <View style={styles.timingItem}>
                                <Text style={styles.timingLabel}>Duration</Text>
                                <Text style={styles.timingValue}>
                                    {(() => {
                                        const start = new Date(item.checkin_time);
                                        const end = new Date(item.checkout_time);
                                        const diff = Math.abs(end - start);
                                        const hours = Math.floor(diff / 3600000);
                                        const minutes = Math.floor((diff % 3600000) / 60000);
                                        return `${hours}h ${minutes}m`;
                                    })()}
                                </Text>
                            </View>
                        )}
                    </View>

                    {item.location && (
                        <View style={styles.shopLocationRow}>
                            <Icon name="map-pin" size={12} color="#64748B" />
                            <Text style={styles.shopLocationText} numberOfLines={1}>{item.location}</Text>
                        </View>
                    )}

                    {item.feedback && (
                        <View style={styles.shopFeedbackBox}>
                            <Text style={styles.feedbackLabel}>Feedback:</Text>
                            <Text style={styles.feedbackText}>{item.feedback}</Text>
                        </View>
                    )}
                </View>
            )}
        </View>
    );
});

const DeliveryPlanGroupCard = React.memo(({ date, items, formatDate, formatTime, getStatusColor }) => {
    const [expanded, setExpanded] = useState(true);

    const toggleExpand = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpanded(!expanded);
    };

    // Date Logic
    const todayStr = new Date().toISOString().split('T')[0];
    const isToday = date === todayStr;

    // Calculate plan progress
    const total = items.length;
    const completedCount = items.filter(i => i.checkout_time || i.status?.toLowerCase() === 'completed').length;
    const progressPercent = total > 0 ? (completedCount / total) * 100 : 0;

    // Get vehicle details (should be same for all items in group)
    const vehicleDetails = items[0]?.vehicle_details || 'No Vehicle Assigned';

    // Logic: Status can only be 'In Progress' if it's TODAY
    let overallStatus = 'Planned';
    if (completedCount === total && total > 0) {
        overallStatus = 'Completed';
    } else if (isToday && (completedCount > 0 || items.some(i => i.checkin_time))) {
        overallStatus = 'In Progress';
    } else {
        overallStatus = 'Planned';
    }

    const statusColor = getStatusColor(overallStatus);

    return (
        <View style={styles.planCard}>
            {/* Header / Summary Section */}
            <TouchableOpacity
                style={styles.planHeader}
                onPress={toggleExpand}
                activeOpacity={0.9}
            >
                <View style={styles.planHeaderTop}>
                    <View style={styles.dateSection}>
                        <View style={[styles.calendarIcon, { backgroundColor: isToday ? statusColor + '10' : '#F1F5F9' }]}>
                            <MaterialCommunityIcons
                                name="calendar-check"
                                size={24}
                                color={isToday ? statusColor : '#94A3B8'}
                            />
                        </View>
                        <View>
                            <Text style={styles.planDateText}>{formatDate(date)}</Text>
                            <View style={styles.vehicleRow}>
                                <Icon name="truck" size={12} color="#64748B" />
                                <Text style={styles.vehicleNumText}>{vehicleDetails}</Text>
                            </View>
                        </View>
                    </View>
                    {isToday && (
                        <View style={[styles.overallStatusBadge, { backgroundColor: statusColor }]}>
                            <Text style={styles.overallStatusText}>{overallStatus.toUpperCase()}</Text>
                        </View>
                    )}
                </View>

                <View style={styles.planStatsRow}>
                    <View style={styles.progressContainer}>
                        <View style={styles.progressBarBg}>
                            <View style={[styles.progressBarFill, { width: `${progressPercent}%`, backgroundColor: isToday ? statusColor : '#CBD5E1' }]} />
                        </View>
                        <Text style={styles.progressText}>{completedCount}/{total} Deliveries Completed</Text>
                    </View>
                    <Icon name={expanded ? "chevron-up" : "chevron-down"} size={20} color="#1E293B" />
                </View>
            </TouchableOpacity>

            {/* Expanded List of Shops */}
            {expanded && (
                <View style={styles.shopListContainer}>
                    <View style={styles.shopListHeader}>
                        <Text style={styles.shopListTitle}>Delivery Route</Text>
                    </View>
                    {items.map((item, idx) => (
                        <ShopDetailItem
                            key={`${item.id}-${idx}`}
                            item={item}
                            formatTime={formatTime}
                            getStatusColor={getStatusColor}
                            groupDate={date}
                        />
                    ))}
                </View>
            )}
        </View>
    );
});

const DeliveryPlanList = ({
    loading,
    filteredReports,
    selectedFilter,
    formatDate,
    formatTime,
    getStatusColor,
}) => {
    // Group items by date for the "One Card per Delivery Plan" view
    const groupedByDate = React.useMemo(() => {
        const groups = {};
        // filteredReports is an array of clusters (date_status)
        filteredReports.forEach(cluster => {
            if (cluster.items) {
                cluster.items.forEach(item => {
                    const date = item.visit_date || item.planned_date || cluster.date;
                    const dateKey = date.includes('T') ? date.split('T')[0] : (date.includes(' ') ? date.split(' ')[0] : date);

                    if (!groups[dateKey]) {
                        groups[dateKey] = [];
                    }
                    groups[dateKey].push(item);
                });
            }
        });

        // Convert to array and sort by date descending
        return Object.keys(groups)
            .sort((a, b) => new Date(b) - new Date(a))
            .map(date => ({
                date,
                items: groups[date]
            }));
    }, [filteredReports]);

    return (
        <View style={styles.reportsSection}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{selectedFilter} Delivery Plans</Text>
                <Text style={styles.sectionSubtitle}>
                    {groupedByDate.length} days active
                </Text>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                </View>
            ) : groupedByDate.length === 0 ? (
                <View style={styles.emptyState}>
                    <MaterialCommunityIcons name="map-marker-path" size={64} color="#CBD5E1" />
                    <Text style={styles.emptyStateText}>No delivery plans found</Text>
                    <Text style={styles.emptyStateSubtext}>
                        Try selecting a different date or filter
                    </Text>
                </View>
            ) : (
                groupedByDate.map((group) => (
                    <DeliveryPlanGroupCard
                        key={group.date}
                        date={group.date}
                        items={group.items}
                        formatDate={formatDate}
                        formatTime={formatTime}
                        getStatusColor={getStatusColor}
                    />
                ))
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    reportsSection: { marginTop: 8 },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1E293B' },
    sectionSubtitle: { fontSize: 14, color: '#64748B', fontWeight: '500' },
    loadingContainer: { paddingVertical: 60, alignItems: 'center' },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 80,
        backgroundColor: '#fff',
        borderRadius: 24,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    emptyStateText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#475569',
        marginTop: 16,
    },
    emptyStateSubtext: { fontSize: 14, color: '#94A3B8', marginTop: 8 },

    // Plan Card Styles
    planCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        marginBottom: 20,
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 15,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        overflow: 'hidden',
    },
    planHeader: {
        padding: 16,
        backgroundColor: '#fff',
    },
    planHeaderTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 16,
    },
    dateSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    calendarIcon: {
        width: 48,
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    planDateText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0F172A',
    },
    vehicleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 2,
    },
    vehicleNumText: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '600',
    },
    overallStatusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    overallStatusText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#fff',
    },
    planStatsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    progressContainer: {
        flex: 1,
        marginRight: 16,
    },
    progressBarBg: {
        height: 6,
        backgroundColor: '#F1F5F9',
        borderRadius: 3,
        marginBottom: 6,
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 3,
    },
    progressText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#64748B',
    },

    // Shop List Styles
    shopListContainer: {
        padding: 16,
        paddingTop: 0,
        backgroundColor: '#FAFCFF',
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    shopListHeader: {
        marginVertical: 12,
    },
    shopListTitle: {
        fontSize: 12,
        fontWeight: '800',
        color: '#94A3B8',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    shopItemContainer: {
        backgroundColor: '#fff',
        borderRadius: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        overflow: 'hidden',
    },
    shopItemHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 12,
    },
    shopInfoLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flex: 1,
    },
    shopStatusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    shopItemName: {
        fontSize: 14,
        fontWeight: '600',
        color: '#334155',
        flex: 1,
    },
    shopInfoRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    miniStatusBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    miniStatusText: {
        fontSize: 9,
        fontWeight: '800',
    },

    // Shop Detail Styles
    shopExpandedDetails: {
        padding: 12,
        paddingTop: 0,
        borderTopWidth: 1,
        borderTopColor: '#F8FAFC',
    },
    timingGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: '#F8FAFC',
        borderRadius: 8,
        padding: 10,
        marginBottom: 10,
    },
    timingItem: {
        alignItems: 'center',
    },
    timingLabel: {
        fontSize: 10,
        color: '#94A3B8',
        fontWeight: '700',
        textTransform: 'uppercase',
        marginBottom: 2,
    },
    timingValue: {
        fontSize: 12,
        fontWeight: '700',
        color: '#1E293B',
    },
    shopLocationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 8,
    },
    shopLocationText: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '500',
    },
    shopFeedbackBox: {
        padding: 8,
        backgroundColor: '#FFFBEB',
        borderRadius: 6,
        borderLeftWidth: 3,
        borderLeftColor: '#F59E0B',
    },
    feedbackLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: '#92400E',
        marginBottom: 2,
    },
    feedbackText: {
        fontSize: 11,
        color: '#78350F',
        lineHeight: 16,
    },
});

export { DeliveryPlanGroupCard };
export default React.memo(DeliveryPlanList);
