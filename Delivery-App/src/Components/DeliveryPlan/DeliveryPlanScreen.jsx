import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import DatePicker from 'react-native-date-picker';
import { useDeliveryPlans } from '../../hooks/useDeliveryPlans';
import MidDeliveryPlanRequestForm from './MidDeliveryPlanRequestForm';
import CustomAlert from '../Common/CustomAlert';

const statuses = ['All', 'Pending', 'In Progress', 'Completed'];

export default function DeliveryPlanScreen() {
  const navigation = useNavigation();
  const [activeStatus, setActiveStatus] = useState('All');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'success',
    onClose: () => { },
    onConfirm: null,
  });

  const showAlert = (title, message, type = 'success', onClose = () => { }, onConfirm = null) => {
    setAlertConfig({
      visible: true,
      title,
      message,
      type,
      onClose: () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
        onClose();
      },
      onConfirm: onConfirm ? () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
        onConfirm();
      } : null,
    });
  };

  // Use Delivery Plans hook
  const { deliveryPlans: data = [], planMeta, isLoading: loading, isRefetching, refetch } = useDeliveryPlans(selectedDate);

  console.log(`[UI] DeliveryPlanScreen - Selected Date:`, selectedDate.toISOString());
  console.log(`[UI] DeliveryPlanScreen - Data received:`, data.length, data);

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const handlePreviousDate = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() - 1);
    setSelectedDate(newDate);
  };

  const handleNextDate = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + 1);
    setSelectedDate(newDate);
  };

  const isFutureDate = (() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selected = new Date(selectedDate);
    selected.setHours(0, 0, 0, 0);
    return selected > today;
  })();

  const isToday = (() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selected = new Date(selectedDate);
    selected.setHours(0, 0, 0, 0);
    return selected.getTime() === today.getTime();
  })();

  const filteredData = activeStatus === 'All'
    ? data
    : data.filter(item => item.status === activeStatus);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed': return '#4CAF50';
      case 'In Progress': return '#2196F3';
      case 'Pending': return '#FFA500';
      default: return '#E06C0E';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'High': return '#FF4444';
      case 'Medium': return '#FFA500';
      case 'Low': return '#4CAF50';
      default: return '#E06C0E';
    }
  };

  const handleCheckIn = (shopId) => {
    console.log('Check In:', shopId);
  };

  const handleCheckOut = (shopId) => {
    console.log('Check Out:', shopId);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 80 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            colors={['#E06C0E']}
          />
        }
      >
        {/* Date Display */}
        <View style={styles.dateContainer}>
          <TouchableOpacity
            style={styles.dateRow}
            onPress={() => setShowDatePicker(true)}
            activeOpacity={0.7}>
            <Ionicons name="calendar-outline" size={20} color="#E06C0E" />
            <Text style={styles.dateText}>{formatDate(selectedDate)}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.dateButton} onPress={handlePreviousDate}>
            <Feather name="chevron-left" size={18} color="#E06C0E" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.dateButton} onPress={handleNextDate}>
            <Feather name="chevron-right" size={18} color="#E06C0E" />
          </TouchableOpacity>
        </View>

        {/* Date Picker */}
        <DatePicker
          modal
          open={showDatePicker}
          date={selectedDate}
          mode="date"
          onConfirm={(selectedDate) => {
            setShowDatePicker(false);
            setSelectedDate(selectedDate);
          }}
          onCancel={() => {
            setShowDatePicker(false);
          }}
        />



        {/* Status Filters */}
        <View style={styles.statusFilters}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {statuses.map((status, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.statusBtn,
                  activeStatus === status && styles.activeStatusBtn,
                ]}
                onPress={() => setActiveStatus(status)}>
                <Text
                  style={[
                    styles.statusText,
                    activeStatus === status && styles.activeStatusText,
                  ]}>
                  {status === 'Checked In' ? 'In Progress' : status}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Summary Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{data.length}</Text>
            <Text style={styles.statLabel}>Total Orders</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#4CAF50' }]}>
              {data.filter(v => v.status === 'Completed').length}
            </Text>
            <Text style={styles.statLabel}>Delivered</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#FFA500' }]}>
              {data.filter(v => v.status === 'Pending').length}
            </Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#2196F3' }]}>
              {data.filter(v => v.status === 'In Progress').length}
            </Text>
            <Text style={styles.statLabel}>Out for Delivery</Text>
          </View>
        </View>



        {/* Plan Info Header */}
        {/* {planMeta && (planMeta.vehicleNumber || planMeta.remarks) && (
          <View style={styles.planInfoContainer}>
            {planMeta.vehicleNumber ? (
              <View style={styles.infoRow}>
                <MaterialCommunityIcons name="truck-delivery-outline" size={20} color="#E06C0E" />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Assigned Vehicle</Text>
                  <Text style={styles.infoValue}>
                    {planMeta.vehicleNumber}
                    {planMeta.vehicleType ? ` (${planMeta.vehicleType})` : ''}
                  </Text>
                </View>
              </View>
            ) : null}

            {planMeta.vehicleNumber && planMeta.remarks && <View style={styles.infoDivider} />}

            {planMeta.remarks ? (
              <View style={styles.infoRow}>
                <MaterialCommunityIcons name="clipboard-text-outline" size={20} color="#E06C0E" />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Remarks</Text>
                  <Text style={styles.infoValue}>{planMeta.remarks}</Text>
                </View>
              </View>
            ) : null}
          </View>
        )} */}
        {/* Route View Button */}
        <TouchableOpacity
          style={[styles.routeButton, (!isToday || data.length === 0) && { opacity: 0.5, backgroundColor: '#ccc' }]}
          disabled={!isToday || data.length === 0}
          onPress={() => navigation.navigate('ViewRouteMap', {
            shops: data,
            date: selectedDate.toISOString().split('T')[0]
          })}>
          <MaterialCommunityIcons name="map-marker-path" size={20} color="#fff" />
          <Text style={styles.routeButtonText}>View Delivery Route</Text>
        </TouchableOpacity>


        {/* Loading Indicator */}
        {loading && (
          <View style={{ paddingVertical: 40 }}>
            <ActivityIndicator size="large" color="#E06C0E" />
            <Text style={{ textAlign: 'center', marginTop: 10, color: '#666' }}>Fetching your delivery plan...</Text>
          </View>
        )}

        {/* Background Refresh Indicator */}
        {!loading && isRefetching && (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8, backgroundColor: '#FFF9E6', marginBottom: 10, borderRadius: 8 }}>
            <ActivityIndicator size="small" color="#E06C0E" />
            <Text style={{ marginLeft: 8, color: '#E06C0E', fontSize: 12 }}>Refreshing...</Text>
          </View>
        )}


        {/* Future Plan Lock */}
        {!loading && isFutureDate && (
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="clock-time-four-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>Future Plans Locked</Text>
            <Text style={styles.emptySubtext}>You can only view plans for past and present dates.</Text>
          </View>
        )}

        {/* Delivery Cards */}
        {!loading && !isFutureDate && filteredData.map((delivery, index) => (
          <TouchableOpacity
            style={styles.card}
            key={delivery.id}
            activeOpacity={0.7}
            onPress={() => {
              const activeDelivery = data.find(s => s.status === 'In Progress');
              navigation.navigate('DeliveryDetail', {
                shop: delivery,
                activeShopId: activeDelivery ? activeDelivery.id : null,
                activeShopName: activeDelivery ? activeDelivery.shopName : null,
                selectedDate: selectedDate.toISOString()
              });
            }}>
            {/* Card Header */}
            <View style={styles.cardHeader}>
              <View style={styles.sequenceBadge}>
                <Text style={styles.sequenceText}>{delivery.visitSequence}</Text>
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.shopName}>{delivery.shopName}</Text>
                <View style={styles.timeRow}>
                  <Ionicons name="barcode-outline" size={14} color="#666" />
                  <Text style={styles.timeText}>{delivery.orderUid}</Text>
                </View>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(delivery.status) + '20' }]}>
                {delivery.status === 'In Progress' && (
                  <MaterialCommunityIcons name="truck-delivery" size={12} color={getStatusColor(delivery.status)} style={{ marginRight: 4 }} />
                )}
                {delivery.status === 'Completed' && (
                  <Ionicons name="checkmark-circle" size={12} color={getStatusColor(delivery.status)} style={{ marginRight: 4 }} />
                )}
                <Text style={[styles.statusBadgeText, { color: getStatusColor(delivery.status) }]}>
                  {delivery.status}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Delivery Details */}
            <View style={styles.shopDetails}>
              <View style={styles.detailRow}>
                <Ionicons name="person-outline" size={16} color="#666" />
                <Text style={styles.detailText}>{delivery.shopOwner}</Text>
              </View>
              <View style={styles.detailRow}>
                <Ionicons name="location-outline" size={16} color="#666" />
                <Text style={styles.detailText}>{delivery.address}</Text>
              </View>
              <View style={styles.detailRow}>
                <Ionicons name="wallet-outline" size={16} color="#666" />
                <Text style={styles.detailText}>
                  {delivery.balance < delivery.totalAmount && delivery.balance > 0 ? (
                    <Text>
                      <Text style={{ fontWeight: 'bold', color: '#E06C0E' }}>Balance: ₹{delivery.balance.toLocaleString('en-IN')}</Text>
                      <Text style={{ fontSize: 11 }}> (of ₹{Number(delivery.totalAmount).toLocaleString('en-IN')})</Text>
                    </Text>
                  ) : (
                    `₹${Number(delivery.totalAmount || 0).toLocaleString('en-IN')}`
                  )}
                  {delivery.paymentMethod ? ` • ${delivery.paymentMethod}` : ''}
                </Text>
              </View>
            </View>




            {/* Potential for Check In/Out info if added to deliveries later */}
          </TouchableOpacity>
        ))}

        {!loading && !isFutureDate && filteredData.length === 0 && (
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="truck-delivery-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No deliveries assigned</Text>
            <Text style={styles.emptySubtext}>Your delivery plan for this date will appear here</Text>
          </View>
        )}
        <MidDeliveryPlanRequestForm
          visible={showRequestForm}
          onClose={() => setShowRequestForm(false)}
          onSubmit={(data) => {
            console.log('Request Submitted:', data);
            setShowRequestForm(false);
            showAlert('Success', 'Your plan change request has been sent to the CRM team for review.', 'success');
          }}
        />
      </ScrollView>

      {isToday && data?.length > 0 && (
        <TouchableOpacity
          style={styles.fabButton}
          onPress={() => setShowRequestForm(true)}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="file-document-edit-outline" size={38} color="#fff" />
        </TouchableOpacity>
      )}

      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={alertConfig.onClose}
        onConfirm={alertConfig.onConfirm}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    marginBottom: 16,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginLeft: 8,
  },
  dateButton: {
    padding: 8,
    marginLeft: 8,
  },
  statusFilters: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  statusBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E06C0E',
    marginRight: 10,
  },
  statusText: {
    fontSize: 13,
    color: '#E06C0E',
    fontWeight: '600',
  },
  activeStatusBtn: {
    backgroundColor: '#E06C0E',
    borderColor: '#E06C0E',
  },
  activeStatusText: {
    color: '#fff',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#E06C0E',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
    fontWeight: '500',
  },
  routeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E06C0E',
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 20,
    gap: 8,
  },
  routeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: '#E0E0E0',

  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sequenceBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E06C0E',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sequenceText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  cardInfo: {
    flex: 1,
  },
  shopName: {
    fontSize: 16,
    color: '#000',
    fontWeight: '600',
    marginBottom: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    fontSize: 12,
    color: '#666',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 12,
  },
  shopDetails: {
    marginBottom: 12,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  detailText: {
    flex: 1,
    fontSize: 13,
    color: '#555',
    lineHeight: 20,
  },

  notesContainer: {
    backgroundColor: '#FFF9E6',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#E06C0E',
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  notesTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E06C0E',
  },
  notesText: {
    fontSize: 12,
    color: '#666',
    lineHeight: 18,
    marginBottom: 6,
  },
  assignedBy: {
    fontSize: 11,
    color: '#999',
    fontStyle: 'italic',
  },
  timeInfoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#F0F8FF',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  timeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeInfoText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  fabButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    borderRadius: 38,
    padding: 20,
    backgroundColor: '#E06C0E',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  checkInButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2196F3',
    borderRadius: 8,
    paddingVertical: 12,
    gap: 6,
  },
  checkInButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  checkOutButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    paddingVertical: 12,
    gap: 6,
  },
  checkOutButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  completedBadge: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    paddingVertical: 12,
    gap: 6,
  },
  completedText: {
    color: '#4CAF50',
    fontSize: 14,
    fontWeight: '600',
  },
  directionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E06C0E',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 6,
  },
  directionsText: {
    color: '#E06C0E',
    fontSize: 14,
    fontWeight: '600',
  },
  callButton: {
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    padding: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#999',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 8,
  },
  planInfoContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#d2cfcfff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,

  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    color: '#000',
    fontWeight: '500',
    lineHeight: 20,
  },
  infoDivider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 12,
  },
});
