import React, { useCallback, useEffect, useState } from 'react';
import {
    View,
    ScrollView,
    Text,
    StyleSheet,
    ActivityIndicator,
    FlatList,
    RefreshControl,
    TouchableOpacity,
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../../Config/api';
import { useFocusEffect } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { formatDate } from '../../utils/DateFormatter';
import { io } from 'socket.io-client';
import { useTranslation } from 'react-i18next';

const LeaveHistory = ({ refreshKey }) => {
    const { t } = useTranslation();
    const [leaves, setLeaves] = useState([]);
    const [filteredLeaves, setFilteredLeaves] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [employeeID, setEmployeeID] = useState(null);
    const [activeStatus, setActiveStatus] = useState('All');

    const leaveStatuses = ['All', 'Pending', 'Approved', 'Rejected'];

    useEffect(() => {
        const fetchUserID = async () => {
            const userID = await AsyncStorage.getItem('userId');
            setEmployeeID(userID);
        };
        fetchUserID();
    }, []);

    useEffect(() => {
        if (employeeID) {
            fetchLeaves();
        }
    }, [employeeID, refreshKey]);

    // Socket listener for real-time leave status updates
    useEffect(() => {
        if (!employeeID) return;

        const socket = io(API.BASE_URL, { transports: ['websocket'] });
        const eventName = `device_notification_${employeeID}`;

        socket.on('connect', () => {
            console.log('LeaveHistory socket connected');
        });

        socket.on(eventName, (data) => {
            console.log('Received notification event:', data);
            if (data.entity_type === 'leave') {
                fetchLeaves();
            }
        });

        return () => {
            socket.off(eventName);
            socket.disconnect();
        };
    }, [employeeID]);

    // Effect to filter leaves whenever activeStatus or leaves change
    useEffect(() => {
        if (activeStatus === 'All') {
            setFilteredLeaves(leaves);
        } else {
            const filtered = leaves.filter(leave => leave.status === activeStatus);
            setFilteredLeaves(filtered);
        }
    }, [activeStatus, leaves]);

    useFocusEffect(
        useCallback(() => {
            if (employeeID) {
                fetchLeaves();
            }
        }, [employeeID]),
    );

    const fetchLeaves = async () => {
        try {
            const token = await AsyncStorage.getItem('authToken');
            const response = await axios.get(API.LEAVE_BY_EMPLOYEE(employeeID), {
                headers: { Authorization: `Bearer ${token}` },
            });
            const sortedLeaves = response.data.sort((a, b) => b.id - a.id);
            setLeaves(sortedLeaves);
        } catch (error) {
            console.error('Error fetching leaves:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const onRefresh = () => {
        setRefreshing(true);
        fetchLeaves();
    };

    const getStatusColor = status => {
        switch (status) {
            case 'Approved':
                return '#10B981'; // Green
            case 'Rejected':
                return '#EF4444'; // Red
            case 'Pending':
                return '#F59E0B'; // Yellow/Orange
            default:
                return '#6B7280'; // Gray
        }
    };

    const getStatusBgColor = status => {
        switch (status) {
            case 'Approved':
                return '#D1FAE5';
            case 'Rejected':
                return '#FEE2E2';
            case 'Pending':
                return '#FEF3C7';
            default:
                return '#F3F4F6';
        }
    };

    // Helper function to capitalize words
    const capitalizeWords = (str) => {
        if (!str) return 'N/A';
        return str.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    };

    const [expandedIds, setExpandedIds] = useState([]);

    const toggleAccordion = (id) => {
        setExpandedIds((prev) =>
            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
        );
    };

    const renderItem = ({ item }) => {
        const isExpanded = expandedIds.includes(item.id);
        const isHalfDay = item.half_day && item.half_day !== 'None';
        const startDate = formatDate(item.start_date);
        const endDate = formatDate(item.end_date);
        const dateRange = startDate === endDate ? startDate : `${startDate} - ${endDate}`;
        const status = item.status?.toLowerCase();

        return (
            <View style={styles.card}>
                <TouchableOpacity onPress={() => toggleAccordion(item.id)} activeOpacity={0.8}>
                    {/* Header: Date and Chevron */}
                    <View style={styles.headerRow}>
                        <View style={styles.dateContainer}>
                            <Ionicons name="calendar-outline" size={16} color="#666" style={{ marginRight: 6 }} />
                            <Text style={styles.dateText}>{dateRange}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <View style={[
                                styles.statusBadge,
                                { backgroundColor: getStatusBgColor(item.status) },
                            ]}>
                                <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
                                    {t(`attendance.status.${item.status?.toLowerCase()}`, { defaultValue: item.status })}
                                </Text>
                            </View>
                            <Ionicons
                                name={isExpanded ? 'chevron-up-outline' : 'chevron-down-outline'}
                                size={20}
                                color="#bbb"
                            />
                        </View>
                    </View>

                    {/* Main Info: Type (Always Visible) */}
                    <View style={styles.mainInfo}>
                        <View style={styles.typeRow}>
                            <Ionicons
                                name={
                                    item.type === 'Sick'
                                        ? 'medkit-outline'
                                        : item.type === 'Casual'
                                            ? 'briefcase-outline'
                                            : 'alert-circle-outline'
                                }
                                size={18}
                                color="#E06C0E"
                            />
                            <Text style={styles.leaveType}>
                                {isHalfDay ? t('attendance.status.halfDay') : item.type} {isHalfDay ? `(${item.half_day} Half)` : ''}
                            </Text>
                        </View>
                    </View>
                </TouchableOpacity>

                {/* Expanded Details */}
                {isExpanded && (
                    <View style={styles.detailsContainer}>
                        <View style={{ marginTop: 8 }}>
                            <Text style={styles.reasonLabel}>{t('attendance.recordCard.reason')}</Text>
                            <Text style={styles.reasonText}>{item.reason}</Text>
                        </View>

                        {/* Rejection Details */}
                        {status === 'rejected' && (
                            <View style={[styles.statusDetailsContainer, styles.rejectedContainer]}>
                                <Text style={[styles.statusHeading, { color: '#F44336' }]}>
                                    {t('attendance.leaveHistoryDetails.rejectionDetails')}
                                </Text>

                                {item.remarks ? (
                                    <Text style={styles.statusText}>
                                        <Text style={styles.boldText}>{t('attendance.recordCard.reason')}</Text> {item.remarks}
                                    </Text>
                                ) : null}

                                {/* <View style={styles.nameRoleContainer}>
                                    <Text style={styles.statusText}>
                                        <Text style={styles.boldText}>{t('attendance.leaveHistoryDetails.rejectedBy')} </Text>
                                        {item.approved_by_name ? capitalizeWords(item.approved_by_name) : 'N/A'}
                                    </Text>
                                    {item.approved_by_role && (
                                        <View style={styles.roleBadge}>
                                            <Text style={styles.roleBadgeText}>
                                                {capitalizeWords(item.approved_by_role)}
                                            </Text>
                                        </View>
                                    )}
                                </View> */}

                                <Text style={styles.statusText}>
                                    <Text style={styles.boldText}>{t('attendance.leaveHistoryDetails.date')}</Text>{' '}
                                    {item.updated_at ? formatDate(item.updated_at) : 'N/A'}
                                </Text>
                            </View>
                        )}

                        {/* Approval Details */}
                        {status === 'approved' && (
                            <View style={[styles.statusDetailsContainer, styles.approvedContainer]}>
                                <Text style={[styles.statusHeading, { color: '#4CAF50' }]}>
                                    {t('attendance.leaveHistoryDetails.approvalDetails')}
                                </Text>
                                <View style={styles.nameRoleContainer}>
                                    {/* <Text style={styles.statusText}>
                                        <Text style={styles.boldText}>{t('attendance.leaveHistoryDetails.approvedBy')} </Text>
                                        {item.approved_by_name ? capitalizeWords(item.approved_by_name) : 'N/A'}
                                    </Text> */}
                                    {item.approved_by_role && (
                                        <View style={styles.roleBadge}>
                                            <Text style={styles.roleBadgeText}>
                                                {capitalizeWords(item.approved_by_role)}
                                            </Text>
                                        </View>
                                    )}
                                </View>
                                <Text style={styles.statusText}>
                                    <Text style={styles.boldText}>{t('attendance.leaveHistoryDetails.date')} </Text>{' '}
                                    {item.updated_at ? formatDate(item.updated_at) : 'N/A'}
                                </Text>
                            </View>
                        )}
                    </View>
                )}
            </View>
        );
    };

    if (loading) {
        return (
            <View style={styles.loaderContainer}>
                <ActivityIndicator size="large" color="#E06C0E" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Horizontal Status Filters */}
            <View style={styles.filterContainer} >
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {leaveStatuses.map((status, index) => (
                        <TouchableOpacity
                            key={index}
                            style={[
                                styles.statusBtn,
                                activeStatus === status && styles.activeStatusBtn,
                            ]}
                            onPress={() => setActiveStatus(status)}>
                            <Text
                                style={[
                                    styles.statusBtnText,
                                    activeStatus === status && styles.activeStatusBtnText,
                                ]}>
                                {t(`attendance.status.${status.toLowerCase()}`, { defaultValue: status })}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            <FlatList
                data={filteredLeaves}
                renderItem={renderItem}
                keyExtractor={item => item.id.toString()}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>{t('attendance.leaveHistoryDetails.noHistory')}</Text>
                    </View>
                }
                contentContainerStyle={{ paddingBottom: 100 }}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
        marginTop: 10,
    },
    loaderContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 50,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginVertical: 8,
        marginHorizontal: 4,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 5,
        shadowOffset: { width: 0, height: 2 },
        borderWidth: 1,
        borderColor: '#e5e6eaff',
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        borderBottomWidth: 0.5,
        borderColor: '#eee',
        paddingBottom: 8,
    },
    dateContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dateText: {
        fontSize: 14,
        color: '#333',
        fontWeight: '500',
    },
    mainInfo: {
        marginBottom: 10,
    },
    typeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    leaveType: {
        fontSize: 16,
        fontWeight: '700',
        color: '#111827',
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    statusText: {
        fontSize: 11,
        fontWeight: '700',
    },
    detailsContainer: {
        marginBottom: 8,
    },
    reasonLabel: {
        fontSize: 12,
        color: '#9CA3AF',
        fontWeight: '600',
        marginBottom: 2,
    },
    reasonText: {
        fontSize: 14,
        color: '#4B5563',
    },
    statusDetailsContainer: {
        padding: 10,
        borderRadius: 8,
        marginTop: 10,
    },
    rejectedContainer: {
        backgroundColor: '#FFF5F5',
        borderLeftWidth: 4,
        borderLeftColor: '#F44336',
    },
    approvedContainer: {
        backgroundColor: '#F1FFF5',
        borderLeftWidth: 4,
        borderLeftColor: '#4CAF50',
    },
    statusHeading: {
        fontSize: 13,
        fontWeight: '700',
        marginBottom: 6,
    },
    nameRoleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        marginTop: 4,
        gap: 6,
    },
    roleBadge: {
        backgroundColor: '#000',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    roleBadgeText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#fff',
    },
    boldText: {
        fontWeight: '700',
        color: '#333',
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 50,
    },
    emptyText: {
        fontSize: 16,
        color: '#9CA3AF',
        fontWeight: '500',
    },
    filterContainer: {
        marginVertical: 10,
        paddingLeft: 4,
    },
    statusBtn: {
        paddingVertical: 6,
        paddingHorizontal: 16,
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: '#E06C0E',
        marginRight: 10,
        backgroundColor: '#fff',
    },
    activeStatusBtn: {
        backgroundColor: '#E06C0E',
        borderColor: '#E06C0E',
    },
    statusBtnText: {
        fontSize: 13,
        color: '#E06C0E',
        fontWeight: '600',
    },
    activeStatusBtnText: {
        color: '#fff',
    },
});

export default LeaveHistory;
