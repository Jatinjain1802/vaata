import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    ActivityIndicator,
    SafeAreaView,
    TouchableOpacity
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API, BASE_URL } from '../../Config/api';
import { useFocusEffect } from '@react-navigation/native';
import { io } from 'socket.io-client';
import DeleteModal from '../../Components/ExpenseClaims/DeleteModal';

export default function RequestHistoryScreen({ navigation }) {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [userId, setUserId] = useState(null);
    const [deleteModalVisible, setDeleteModalVisible] = useState(false);
    const [selectedRequestId, setSelectedRequestId] = useState(null);

    // Get user ID on mount
    useEffect(() => {
        const getUserId = async () => {
            try {
                const id = await AsyncStorage.getItem('userId');
                setUserId(id);
            } catch (error) {
                console.error('Error getting user ID:', error);
            }
        };
        getUserId();
    }, []);

    const fetchHistory = async (isRefreshing = false) => {
        try {
            if (!isRefreshing) {
                setLoading(true);
            }

            const authToken = await AsyncStorage.getItem('authToken');

            const response = await axios.get(
                API.MID_DELIVERY_PLAN_REQUEST_MY_REQUESTS,
                {
                    headers: {
                        Authorization: `Bearer ${authToken}`,
                    },
                }
            );

            if (response.data.success) {
                setHistory(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching request history:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    // Fetch history when screen comes into focus
    useFocusEffect(
        React.useCallback(() => {
            fetchHistory();
        }, [])
    );

    // Socket listener for real-time updates
    useEffect(() => {
        if (!userId) return;

        const socket = io(BASE_URL);

        socket.on('connect', () => {
            console.log('✅ Socket connected for request history');
        });

        // Listen for device notifications (approved/rejected)
        const eventName = `device_notification_${userId}`;
        socket.on(eventName, (data) => {
            console.log('📱 Received notification:', data);
            // If it's a mid-delivery plan notification, refresh the list
            if (data.entity_type === 'mid_day_plan_request' || data.entity_type === 'mid_delivery_plan_request') {
                console.log('🔄 Refreshing request history...');
                fetchHistory(true);
            }
        });

        return () => {
            socket.disconnect();
        };
    }, [userId]);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchHistory(true);
    };

    const handleDelete = (requestId) => {
        setSelectedRequestId(requestId);
        setDeleteModalVisible(true);
    };

    const handleDeleteSuccess = (deletedId) => {
        // Remove from local state
        setHistory(prev => prev.filter(item => item.id !== deletedId));
        setDeleteModalVisible(false);
        setSelectedRequestId(null);
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'Approved': return '#4CAF50';
            case 'Rejected': return '#F44336';
            default: return '#FFA000';
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) {
            return `Today, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
        } else if (diffDays === 1) {
            return `Yesterday, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
        } else {
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        }
    };

    const renderHistoryItem = ({ item }) => (
        <View style={styles.historyCard}>
            <View style={styles.historyHeader}>
                <View style={styles.historyTypeContainer}>
                    <Ionicons
                        name={item.request_type?.includes('Add') ? 'add-circle-outline' : item.request_type?.includes('Remove') ? 'remove-circle-outline' : 'alert-circle-outline'}
                        size={16}
                        color="#666"
                    />
                    <Text style={styles.historyType}>{item.request_type}</Text>
                </View>
                <View style={styles.headerRight}>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
                        <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
                    </View>
                    {item.status === 'Pending' && (
                        <TouchableOpacity
                            onPress={() => handleDelete(item.id)}
                            style={styles.deleteButton}
                        >
                            <Ionicons name="trash-outline" size={18} color="#F44336" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <Text style={styles.historyDesc}>{item.description}</Text>

            <View style={styles.dateRow}>
                <Ionicons name="calendar-outline" size={14} color="#999" />
                <Text style={styles.planDateLabel}>Plan Date: </Text>
                <Text style={styles.planDateValue}>{new Date(item.plan_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Text>
            </View>

            <Text style={styles.historyDate}>Submitted: {formatDate(item.created_at)}</Text>

            {/* Reviewer Details for Approved/Rejected */}
            {(item.status === 'Approved' || item.status === 'Rejected') && item.reviewer_name && (
                <View style={[
                    styles.reviewerContainer,
                    {
                        backgroundColor: getStatusColor(item.status) + '10',
                        borderLeftColor: getStatusColor(item.status)
                    }
                ]}>
                    <View style={styles.reviewerRow}>
                        <Ionicons
                            name={item.status === 'Approved' ? 'checkmark-circle' : 'close-circle'}
                            size={16}
                            color={getStatusColor(item.status)}
                        />
                        <Text style={[styles.reviewerLabel, { color: getStatusColor(item.status) }]}>
                            {item.status === 'Approved' ? 'Approved by: ' : 'Rejected by: '}
                        </Text>
                        <Text style={styles.reviewerName}>{item.reviewer_name}</Text>
                    </View>
                    {item.reviewed_at && (
                        <View style={styles.reviewDateRow}>
                            <Ionicons name="time-outline" size={14} color="#666" />
                            <Text style={styles.reviewDate}>{formatDate(item.reviewed_at)}</Text>
                        </View>
                    )}
                </View>
            )}

            {/* Rejection Reason */}
            {item.status === 'Rejected' && item.rejection_reason && (
                <View style={styles.rejectionReasonContainer}>
                    <Ionicons name="information-circle-outline" size={16} color="#F44336" />
                    <Text style={styles.rejectionReason}>{item.rejection_reason}</Text>
                </View>
            )}
        </View>
    );

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                    <Text style={styles.loadingText}>Loading history...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.historyContainer}>
                {history.length === 0 ? (
                    <View style={styles.emptyHistory}>
                        <MaterialCommunityIcons name="history" size={48} color="#ccc" />
                        <Text style={styles.emptyText}>No request history</Text>
                    </View>
                ) : (
                    <FlatList
                        data={history}
                        renderItem={renderHistoryItem}
                        keyExtractor={item => item.id.toString()}
                        contentContainerStyle={{ padding: 20 }}
                        showsVerticalScrollIndicator={false}
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                    />
                )}
            </View>

            {/* Delete Modal */}
            <DeleteModal
                visible={deleteModalVisible}
                onClose={() => setDeleteModalVisible(false)}
                claimId={selectedRequestId}
                onDeleteSuccess={handleDeleteSuccess}
                Api={selectedRequestId ? API.MID_DELIVERY_PLAN_REQUEST_DELETE(selectedRequestId) : ''}
                message="Do you really want to delete this request? This action cannot be undone."
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },

    historyContainer: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    historyCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        borderWidth: 1,
        borderColor: '#e0e0e0',
    },
    historyHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    historyTypeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    historyType: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    deleteButton: {
        padding: 4,
        borderRadius: 4,
        backgroundColor: '#FFEBEE',
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
    },
    historyDesc: {
        fontSize: 14,
        color: '#666',
        marginBottom: 8,
        lineHeight: 20,
    },
    historyDate: {
        fontSize: 12,
        color: '#999',
        marginTop: 4,
    },
    dateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 6,
    },
    planDateLabel: {
        fontSize: 13,
        color: '#666',
        marginLeft: 4,
    },
    planDateValue: {
        fontSize: 13,
        color: '#333',
        fontWeight: '600',
    },
    reviewerContainer: {
        marginTop: 10,
        padding: 10,
        borderRadius: 8,
        borderLeftWidth: 3,
    },
    reviewerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 4,
    },
    reviewerLabel: {
        fontSize: 13,
        fontWeight: '600',
    },
    reviewerName: {
        fontSize: 13,
        color: '#333',
        fontWeight: '700',
    },
    reviewDateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginLeft: 22,
    },
    reviewDate: {
        fontSize: 12,
        color: '#666',
    },
    emptyHistory: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 100,
    },
    emptyText: {
        fontSize: 16,
        color: '#999',
        marginTop: 10,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        fontSize: 16,
        color: '#666',
        marginTop: 10,
    },
    rejectionReasonContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 6,
        marginTop: 8,
        padding: 10,
        backgroundColor: '#FFEBEE',
        borderRadius: 8,
        borderLeftWidth: 3,
        borderLeftColor: '#F44336',
    },
    rejectionReason: {
        fontSize: 13,
        color: '#C62828',
        flex: 1,
        lineHeight: 18,
    },
});
