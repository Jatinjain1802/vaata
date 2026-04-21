import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Image,
  FlatList,
  BackHandler,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { formatDate } from '../../utils/DateFormatter';
import { API } from '../../Config/api';
import DeleteModal from './DeleteModal';
import UpdateExpenseModal from './UpdateExpenseModal';
import { activityLogger } from '../../utils/activityLogger';
import { useTranslation } from 'react-i18next';

export default function ClaimCard({ item, isExpanded, onToggle, fetchExpenses, searchText, highlightText }) {
  const { t } = useTranslation();
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);

  const BASE_URL = API.EXPENSE_RECEIPTS;

  const receipts = (() => {
    try {
      return JSON.parse(item.receipt_image_urls || '[]');
    } catch (e) {
      return [];
    }
  })();

  // Handle back button for all modals
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (modalVisible) {
          handleCloseModal();
          return true;
        }
        if (updateModalVisible) {
          setUpdateModalVisible(false);
          return true;
        }
        if (deleteModalVisible) {
          setDeleteModalVisible(false);
          return true;
        }
        return false;
      },
    );

    return () => backHandler.remove();
  }, [modalVisible, updateModalVisible, deleteModalVisible]);

  const handleOpenModal = receiptUri => {
    setSelectedReceipt(receiptUri);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setSelectedReceipt(null);
  };

  const status = item.status?.toLowerCase();

  return (
    <View style={styles.claimItem}>
      <TouchableOpacity onPress={onToggle}>
        <View style={styles.dateContainer}>
          <Text style={styles.claimDate}>{formatDate(item.expense_date)}</Text>
          <Ionicons
            name={isExpanded ? 'chevron-up-outline' : 'chevron-down-outline'}
            size={20}
            color="#bbb"
          />
        </View>

        <View style={styles.expenseCodeContainer}>
          <Ionicons name="card-outline" size={16} style={{ marginRight: 6 }} />
          <View style={styles.claimId}>
            {highlightText ? highlightText(item.expense_code, searchText) : <Text>{item.expense_code}</Text>}
          </View>
        </View>

        <View style={styles.claimTitle}>
          {highlightText ? (
            highlightText(
              item.category
                ? t(`categories.${item.category.toLowerCase()}`) || item.category
                : t('claimCard.expense'),
              searchText
            )
          ) : (
            <Text>
              {item.category
                ? t(`categories.${item.category.toLowerCase()}`) || item.category
                : t('claimCard.expense')}
            </Text>
          )}
        </View>

        <View style={styles.amountStatusContainer}>
          <Text style={styles.claimAmount}>₹{item.amount}</Text>
          <Text style={styles.claimStatus(item.status)}>
            {t(`expenseReportScreen.summary.${status}`) ||
              status.charAt(0).toUpperCase() + status.slice(1)}
          </Text>
        </View>
      </TouchableOpacity>

      {isExpanded && (
        <View style={styles.claimDetails}>
          <View style={styles.descriptionRow}>
            <View style={styles.detailText}>
              {highlightText ? highlightText(item.description, searchText) : <Text>{item.description}</Text>}
            </View>
            {item.status === 'pending' && (
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={styles.iconButton}
                  onPress={() => setUpdateModalVisible(true)}>
                  <Ionicons name="create-outline" size={20} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.iconButton}
                  onPress={() => setDeleteModalVisible(true)}>
                  <Ionicons name="trash-outline" size={20} />
                </TouchableOpacity>
              </View>
            )}
          </View>

          {receipts.length > 0 && (
            <View style={{ marginTop: 12 }}>
              <Text style={styles.receiptHeading}>{t('claimCard.receipts')}</Text>
              <FlatList
                data={receipts}
                keyExtractor={(uri, index) => `${uri}-${index}`}
                scrollEnabled={false}
                renderItem={({ item: receiptUri, index }) => (
                  <View style={styles.receiptBox}>
                    <Text style={styles.receiptTitle}>{t('claimCard.receipt')} {index + 1}</Text>
                    <TouchableOpacity
                      style={styles.viewButton}
                      onPress={() => handleOpenModal(receiptUri)}>
                      <Text style={styles.viewButtonText}>{t('claimCard.view')}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              />
            </View>
          )}
          {status === 'rejected' && (
            <View style={[styles.statusContainer, styles.rejectedContainer]}>
              <Text style={[styles.statusHeading, { color: '#F44336' }]}>
                {t('claimCard.rejectionDetails')}
              </Text>
              <Text style={styles.statusText}>
                <Text style={styles.boldText}>{t('claimCard.reason')}</Text>{' '}
                {item.rejection_reason || t('claimCard.notProvided')}
              </Text>
              <View style={styles.nameRoleContainer}>
                <Text style={styles.statusText}>
                  <Text style={styles.boldText}>{t('claimCard.rejectedBy')} </Text>
                  {item.approved_by_name
                    ? item.approved_by_name
                      .split(' ')
                      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(' ')
                    : t('common.na')}
                </Text>
                {item.approved_by_role && (
                  <View style={styles.roleBadge}>
                    <Text style={styles.roleBadgeText}>
                      {item.approved_by_role
                        .split(' ')
                        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                        .join(' ')}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.statusText}>
                <Text style={styles.boldText}>{t('claimCard.date')}</Text>{' '}
                {item.approved_date ? formatDate(item.approved_date) : t('common.na')}
              </Text>
            </View>
          )}

          {status === 'approved' && (
            <View style={[styles.statusContainer, styles.approvedContainer]}>
              <Text style={[styles.statusHeading, { color: '#4CAF50' }]}>
                {t('claimCard.approvalDetails')}
              </Text>
              <View style={styles.nameRoleContainer}>
                <Text style={styles.statusText}>
                  <Text style={styles.boldText}>{t('claimCard.approvedBy')} </Text>
                  {item.approved_by_name
                    ? item.approved_by_name
                      .split(' ')
                      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(' ')
                    : t('common.na')}
                </Text>
                {item.approved_by_role && (
                  <View style={styles.roleBadge}>
                    <Text style={styles.roleBadgeText}>
                      {item.approved_by_role
                        .split(' ')
                        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                        .join(' ')}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.statusText}>
                <Text style={styles.boldText}>{t('claimCard.date')} </Text>{' '}
                {item.approved_date ? formatDate(item.approved_date) : t('common.na')}
              </Text>
            </View>
          )}
        </View>
      )}

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCloseModal}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={handleCloseModal}>
          <View style={styles.modalContent}>
            <TouchableOpacity activeOpacity={1}>
              {selectedReceipt && (
                <Image
                  source={{ uri: `${BASE_URL}${selectedReceipt}` }}
                  style={styles.receiptImage}
                  resizeMode="contain"
                />
              )}
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <DeleteModal
        visible={deleteModalVisible}
        onClose={() => setDeleteModalVisible(false)}
        Api={API.DELETE_EXPENSE(item.id)}
        claimId={item.id}
        onDeleteSuccess={() => {
          activityLogger.logExpenseDeleted(item.expense_code || item.id);
          fetchExpenses();
        }}
      />

      <UpdateExpenseModal
        visible={updateModalVisible}
        onClose={() => setUpdateModalVisible(false)}
        expenseData={item}
        onUpdateSuccess={() => {
          setUpdateModalVisible(false);
          fetchExpenses();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  claimItem: {
    marginBottom: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  nameRoleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 4,
    gap: 6,
  },
  roleBadge: {
    backgroundColor: '#000000ff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 1,
  },
  roleBadgeText: {
    fontSize: 8,
    fontWeight: '600',
    color: '#fff',
  },
  dateContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    borderBottomWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  expenseCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 4,
  },
  claimId: { fontSize: 12 },
  claimTitle: { fontWeight: '700', fontSize: 15, color: '#333', marginBottom: 8 },
  amountStatusContainer: {
    position: 'absolute',
    top: 32,
    right: 16,
    alignItems: 'flex-end',
  },
  claimAmount: { fontSize: 16, fontWeight: '700', color: '#E06C0E' },
  claimStatus: status => ({
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600',
    color:
      status.toLowerCase() === 'approved'
        ? '#4CAF50'
        : status.toLowerCase() === 'pending'
          ? '#FFC107'
          : '#F44336',
  }),
  claimDetails: {
    borderTopWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    marginTop: 10,
    paddingTop: 8,
  },
  claimCategory: { fontSize: 12, color: '#777' },
  detailText: { fontSize: 13, color: '#555', marginTop: 2, width: '80%' },
  receiptHeading: {
    fontWeight: '700',
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
  },
  receiptBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    backgroundColor: '#F7F7F7',
    padding: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    marginBottom: 10,
  },
  receiptTitle: { fontWeight: '600', fontSize: 13, color: '#333', marginLeft: 4 },
  viewButton: {
    backgroundColor: '#E06C0E',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  viewButtonText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: { width: '90%', height: '70%' },
  receiptImage: { width: '95%', height: '100%', borderRadius: 8 },
  descriptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
    gap: 10,
  },

  actionButtons: {
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
    borderRadius: 10,
    flexDirection: 'row',
    paddingHorizontal: 4,
    gap: 0,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },

  iconButton: {
    padding: 4,
  },
  statusContainer: {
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
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
    marginBottom: 6,
  },
  statusText: {
    fontSize: 13,
    color: '#555',
    marginTop: 2,
  },
  claimDate: { fontSize: 13, color: '#555' },
  boldText: {
    fontWeight: '700',
  },
});
