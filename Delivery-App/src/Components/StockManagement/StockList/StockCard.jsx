// components/StockManagement/StockList/StockCard.js
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { formatDate } from '../../../utils/DateFormatter';
import DeleteModal from '../../ExpenseClaims/DeleteModal';
import { useTranslation } from 'react-i18next';
import { API } from '../../../Config/api';

export default function StockCard({ stock, searchQuery = '', highlightText, onEdit, onDelete }) {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  // Format date safely
  const formatDateSafe = dateString => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toISOString().split('T')[0];
    } catch (error) {
      return dateString.split('T')[0] || 'N/A';
    }
  };

  // Shorten ID for display
  const formatId = id => {
    if (!id) return 'N/A';
    return id.length > 8 ? `${id.split('-')[0]}` : id;
  };

  const isGrouped = stock.items && Array.isArray(stock.items);
  const date = formatDateSafe(stock.transaction_date || stock.created_at);
  const remarks = stock.remarks?.trim();
  const stockId = stock.id || stock.transaction_id || stock.stock_id;
  const stockIdd = formatId(stockId);
  const status = stock.status?.toLowerCase() || 'pending';
  const type = stock.type || 'OUT'; // Default to OUT

  const totalQuantity = isGrouped
    ? stock.items.reduce((sum, item) => sum + (item.quantity || 0), 0)
    : stock.quantity || 0;

  // Handle product press
  const handleProductPress = product => {
    setSelectedProduct(product);
  };

  // Close modal
  const closeModal = () => {
    setSelectedProduct(null);
  };

  const { t } = useTranslation();

  return (
    <View style={styles.stockCard}>
      <TouchableOpacity onPress={() => setIsExpanded(!isExpanded)}>
        {/* Header */}
        <View>
          <View style={styles.dateContainer}>
            <View style={styles.dateText}>
              {highlightText ? highlightText(formatDate(stock.transaction_date || stock.created_at), searchQuery) : <Text>{formatDate(stock.transaction_date || stock.created_at)}</Text>}
            </View>
            <Ionicons
              name={isExpanded ? 'chevron-up-outline' : 'chevron-down-outline'}
              size={20}
              color="#bbb"
            />
          </View>
          <View style={styles.idTypeRow}>
            <View style={styles.stockIdContainer}>
              <Ionicons name="pricetag" size={12} style={{ marginRight: 4 }} />
              <View style={styles.stockIdText}>
                <Text>{t('stockManagement.stockCard.id')}: </Text>
                {highlightText ? highlightText(stockIdd, searchQuery) : <Text>{stockIdd}</Text>}
              </View>
            </View>

            {/* Stock Type Badge - Now next to ID */}
            <View style={[
              styles.typeBadge,
              type === 'IN' ? styles.typeBadgeIn : styles.typeBadgeOut
            ]}>
              <Ionicons
                name={type === 'IN' ? 'arrow-down-circle' : 'arrow-up-circle'}
                size={12}
                color={type === 'IN' ? '#15803d' : '#b91c1c'}
              />
              <Text style={[
                styles.typeText,
                type === 'IN' ? styles.typeTextIn : styles.typeTextOut
              ]}>
                {type === 'IN' ? t('stockManagement.stockReturn') : t('stockManagement.stockReceive')}
              </Text>
            </View>
          </View>
          <View style={styles.cardHeader}>
            <View style={styles.headerLeft}>
              <View style={styles.totalQtyBadge}>
                <Ionicons name="cube" size={12} color="#4CAF50" />
                <Text style={styles.totalQtyText}>{t('stockManagement.stockCard.total')}: {totalQuantity}</Text>
              </View>
            </View>
            <View style={styles.amountStatusContainer}>
              <Text style={styles.statusBadge(status)}>
                {stock.status ? t(`stockManagement.${stock.status.toLowerCase()}`, stock.status) : t('stockManagement.pending')}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>

      {isExpanded && (
        <View style={styles.stockDetails}>
          {/* Products List */}
          <View style={styles.productsContainer}>
            {isGrouped ? (
              stock.items.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => handleProductPress(item)}
                  activeOpacity={0.8}
                  style={styles.productRow}>
                  <View style={styles.productInfo}>
                    <View style={styles.productName}>
                      {highlightText ? highlightText(item.product_name || 'Unknown Product', searchQuery) : <Text>{item.product_name || 'Unknown Product'}</Text>}
                    </View>
                    {item.product_code && (
                      <View style={styles.productCode}>
                        <Text>{t('stockManagement.stockCard.code')}: </Text>
                        {highlightText ? highlightText(item.product_code, searchQuery) : <Text>{item.product_code}</Text>}
                      </View>
                    )}
                  </View>
                  <View style={styles.quantityBadge}>
                    <Text style={styles.quantityText}>{item.quantity || 0}</Text>
                  </View>
                </TouchableOpacity>
              ))
            ) : (
              <TouchableOpacity
                onPress={() =>
                  handleProductPress({
                    product_name: stock.product_name,
                    product_code: stock.product_code,
                    quantity: stock.quantity,
                    remarks: stock.remarks,
                  })
                }
                activeOpacity={0.8}
                style={styles.productRow}>
                <View style={styles.productInfo}>
                  <View style={styles.productName}>
                    {highlightText ? highlightText(stock.product_name || 'Unknown Product', searchQuery) : <Text>{stock.product_name || 'Unknown Product'}</Text>}
                  </View>
                  {stock.product_code && (
                    <View style={styles.productCode}>
                      <Text>{t('stockManagement.stockCard.code')}: </Text>
                      {highlightText ? highlightText(stock.product_code, searchQuery) : <Text>{stock.product_code}</Text>}
                    </View>
                  )}
                </View>
                <View style={styles.quantityBadge}>
                  <Text style={styles.quantityText}>{stock.quantity || 0}</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>

          {/* Remarks */}
          {remarks && (
            <View style={styles.remarksContainer}>
              <Ionicons name="document-text-outline" size={14} color="#666" />
              <View style={styles.remarksText}>
                {highlightText ? highlightText(remarks, searchQuery) : <Text>{remarks}</Text>}
              </View>
            </View>
          )}

          {/* Status Details - Rejected */}
          {status === 'rejected' && (
            <View style={[styles.statusContainer, styles.rejectedContainer]}>
              <Text style={[styles.statusHeading, { color: '#F44336' }]}>
                {t('stockManagement.stockCard.rejectionDetails')}
              </Text>
              <Text style={styles.statusText}>
                <Text style={styles.boldText}>{t('stockManagement.stockCard.reason')}:</Text>{' '}
                {stock.reject_reason || t('common.notProvided')}
              </Text>
              <View style={styles.nameRoleContainer}>
                <Text style={styles.statusText}>
                  <Text style={styles.boldText}>{t('stockManagement.stockCard.rejectedBy')}: </Text>
                  {stock.approved_by
                    ? stock.approved_by
                      .split(' ')
                      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(' ')
                    : 'N/A'}
                </Text>
              </View>
              <Text style={styles.statusText}>
                <Text style={styles.boldText}>{t('stockManagement.stockCard.date')}:</Text>{' '}
                {stock.approved_date ? formatDate(stock.approved_date) : 'N/A'}
              </Text>
            </View>
          )}

          {/* Status Details - Approved */}
          {status === 'approved' && (
            <View style={[styles.statusContainer, styles.approvedContainer]}>
              <Text style={[styles.statusHeading, { color: '#4CAF50' }]}>
                {t('stockManagement.stockCard.approvalDetails')}
              </Text>
              <View style={styles.nameRoleContainer}>
                <Text style={styles.statusText}>
                  <Text style={styles.boldText}>{t('stockManagement.stockCard.approvedBy')}: </Text>
                  {stock.approved_by
                    ? stock.approved_by
                      .split(' ')
                      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(' ')
                    : 'N/A'}
                </Text>
              </View>
              <Text style={styles.statusText}>
                <Text style={styles.boldText}>{t('stockManagement.stockCard.date')}: </Text>{' '}
                {stock.approved_date ? formatDate(stock.approved_date) : 'N/A'}
              </Text>
            </View>
          )}

          {/* Footer */}
          <View style={styles.cardFooter}>
            {stock.sales_agent_name && (
              <View style={styles.agentContainer}>
                <Ionicons name="person-outline" size={12} color="#999" />
                <Text style={styles.agentText}>{stock.sales_agent_name}</Text>
              </View>
            )}
            {status === 'pending' && (
              <View style={[styles.actionButtons, styles.actionButtonsRight]}>
                <TouchableOpacity
                  onPress={() => setDeleteModalVisible(true)}
                  style={[styles.iconButton, styles.deleteButton]}>
                  <Ionicons name="trash-outline" size={18} color="#d32f2f" />
                  <Text style={styles.deleteButtonText}>{t('stockManagement.stockCard.delete')}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Product Detail Modal */}
      <Modal
        visible={!!selectedProduct}
        transparent
        animationIn="slideInUp"
        animationOut="slideOutDown"
        onRequestClose={closeModal}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.overlayTouchable}
            activeOpacity={1}
            onPress={closeModal}
          />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('stockManagement.stockCard.productDetails')}</Text>
              <TouchableOpacity onPress={closeModal}>
                <Ionicons name="close" size={24} color="#999" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('stockManagement.stockCard.productName')}</Text>
                <Text style={styles.detailValue}>
                  {selectedProduct?.product_name || '—'}
                </Text>
              </View>

              {selectedProduct?.product_code && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('stockManagement.stockCard.productCode')}</Text>
                  <Text style={styles.detailValue}>
                    {selectedProduct.product_code}
                  </Text>
                </View>
              )}

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('stockManagement.stockCard.quantity')}</Text>
                <Text style={styles.detailValue}>
                  {selectedProduct?.quantity || 0}
                </Text>
              </View>
              {selectedProduct?.original_price && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('stockManagement.stockCard.originalPrice')}</Text>
                  <Text style={styles.detailValue}>
                    {selectedProduct.original_price}
                  </Text>
                </View>
              )}

              {selectedProduct?.remarks && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('stockManagement.stockCard.remarks')}</Text>
                  <Text style={styles.detailValue}>
                    {selectedProduct.remarks}
                  </Text>
                </View>
              )}

              {/* Add more fields if available: brand, category, etc. */}
              {selectedProduct?.brand_name && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('stockManagement.stockCard.brand')}</Text>
                  <Text style={styles.detailValue}>
                    {selectedProduct.brand_name}
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
      <DeleteModal
        visible={deleteModalVisible}
        onClose={() => setDeleteModalVisible(false)}
        claimId={stockId}
        onDeleteSuccess={() => {
          setDeleteModalVisible(false);
          onDelete(stockId);
        }}
        Api={API.STOCK_DELETE(stockId)}
        message={t('stockManagement.alerts.confirmDelete', 'Do you really want to delete this stock?')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stockCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e8e8e8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  dateContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    borderBottomWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.08)',
    paddingBottom: 8,
  },
  dateText: {
    fontSize: 13,
    color: '#555',
  },
  stockIdContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  amountStatusContainer: {
    alignItems: 'flex-end',
  },
  statusBadge: status => ({
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600',
    color:
      status === 'approved'
        ? '#4CAF50'
        : status === 'pending'
          ? '#FFC107'
          : '#F44336',
  }),
  statusText: {
    fontSize: 13,
    color: '#555',
    marginTop: 2,
  },
  stockDetails: {
    borderTopWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    marginTop: 10,
    paddingTop: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  stockIdText: {
    fontSize: 12,
    flexDirection: 'row',
  },
  totalQtyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  totalQtyText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4CAF50',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    padding: 8,
    borderRadius: 8,
  },
  deleteButton: {
    backgroundColor: '#FFEBEE',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deleteButtonText: {
    color: '#d32f2f',
    fontSize: 14,
    fontWeight: '600',
  },
  productsContainer: {
    gap: 8,
  },
  productRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#E06C0E',
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  productCode: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
    flexDirection: 'row',
  },
  quantityBadge: {
    backgroundColor: '#E06C0E',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    minWidth: 40,
    alignItems: 'center',
  },
  quantityText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  remarksContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFBF0',
    padding: 10,
    borderRadius: 8,
    marginTop: 12,
    gap: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#FFC107',
  },
  remarksText: {
    fontSize: 13,
    color: '#555',
    flex: 1,
    lineHeight: 18,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButtonsRight: {
    marginLeft: 'auto',
  },
  agentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  agentText: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  overlayTouchable: {
    flex: 1,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  modalBody: {
    paddingBottom: 20,
  },
  detailRow: {
    marginBottom: 16,
  },
  detailLabel: {
    fontSize: 12,
    color: '#999',
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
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
  boldText: {
    fontWeight: '700',
  },
  idTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3, // slightly reduced
    borderRadius: 6,
    // marginBottom: 8, // removed marginBottom
    gap: 4,
    borderWidth: 1,
  },
  typeBadgeIn: {
    backgroundColor: '#dcfce7',
    borderColor: '#86efac',
  },
  typeBadgeOut: {
    backgroundColor: '#fee2e2',
    borderColor: '#fca5a5',
  },
  typeText: {
    fontSize: 10,
    fontWeight: '700', // bolder
    textTransform: 'uppercase', // cleaner look
    letterSpacing: 0.5,
  },
  typeTextIn: {
    color: '#15803d',
  },
  typeTextOut: {
    color: '#b91c1c',
  },
});
