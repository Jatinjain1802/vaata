import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import { formatDate } from '../../utils/DateFormatter'
import { useTranslation } from 'react-i18next';

const getStatusColor = (status) => {
  const statusMap = {
    pending: '#FFC107',
    approved: '#4CAF50',
    rejected: '#F44336',
  }
  return statusMap[status?.toLowerCase()] || '#6B7280'
}

const CollateralCard = ({ item, isExpanded, onToggle, searchText, highlightText }) => {
  const status = item.status?.toLowerCase()
  const statusColor = getStatusColor(item.status)
  const { t } = useTranslation();

  // Support both old format (single collateral) and new format (multiple collaterals)
  const collaterals = item.collaterals || (item.type ? [{ type: item.type, quantity: item.quantity, name: item.type }] : [])
  const totalQuantity = collaterals.reduce((sum, c) => sum + (c.quantity || 0), 0)

  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={onToggle}>
        <View style={styles.dateContainer}>
          <Text style={styles.requestDate}>
            {item.requestedDate ? formatDate(item.requestedDate) : 'N/A'}
          </Text>
          <Ionicons
            name={isExpanded ? 'chevron-up-outline' : 'chevron-down-outline'}
            size={20}
            color="#bbb"
          />
        </View>

        <View style={styles.codeContainer}>
          <Ionicons name="document-text-outline" size={16} style={{ marginRight: 6 }} />
          <Text style={styles.collateralCode}>
            {highlightText ? highlightText(item.collateralCode || 'N/A', searchText) : (item.collateralCode || 'N/A')}
          </Text>
        </View>

        {/* Collaterals List */}
        <View style={styles.collateralsList}>
          {collaterals.length > 0 ? (
            collaterals.map((collateral, index) => (
              <View key={collateral.id || index} style={styles.collateralItem}>
                <Text style={styles.collateralName}>
                  {highlightText
                    ? highlightText(collateral.name || collateral.type || t('marketingCollaterals.collateral'), searchText)
                    : (collateral.name || collateral.type || t('marketingCollaterals.collateral'))}
                </Text>
                <View style={styles.collateralMeta}>
                  <Text style={styles.collateralType}>
                    {collateral.type
                      ? collateral.type.charAt(0).toUpperCase() + collateral.type.slice(1)
                      : ''}
                  </Text>
                  <Text style={styles.collateralQuantity}>
                    {t('marketingCollaterals.qty')}: {collateral.quantity || 0}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.collateralType}>{t('marketingCollaterals.noCollaterals')}</Text>
          )}
        </View>

        <View style={styles.quantityStatusContainer}>
          <Text style={styles.totalQuantityText}>
            {t('marketingCollaterals.totalQty')}: {totalQuantity}
          </Text>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {item.status === 'pending' ? t('marketingCollaterals.pending') :
              item.status === 'approved' ? t('marketingCollaterals.approved') :
                item.status === 'rejected' ? t('marketingCollaterals.rejected') : (item.status?.charAt(0).toUpperCase() + item.status?.slice(1) || t('marketingCollaterals.pending'))}
          </Text>
        </View>
      </TouchableOpacity>

      {isExpanded && (
        <View style={styles.cardDetails}>
          <View style={styles.descriptionRow}>
            <Text style={styles.detailText}>
              {highlightText ? highlightText(item.description || t('marketingCollaterals.noDescription'), searchText) : (item.description || t('marketingCollaterals.noDescription'))}
            </Text>
          </View>

          {status === 'rejected' && (
            <View style={[styles.statusContainer, styles.rejectedContainer]}>
              <Text style={[styles.statusHeading, { color: '#F44336' }]}>
                {t('marketingCollaterals.rejectionDetails')}
              </Text>
              <Text style={styles.statusText}>
                <Text style={styles.boldText}>{t('marketingCollaterals.reason')}:</Text>{' '}
                {item.rejectionReason || t('marketingCollaterals.notProvided')}
              </Text>
              <View style={styles.nameRoleContainer}>
                <Text style={styles.statusText}>
                  <Text style={styles.boldText}>{t('marketingCollaterals.rejectedBy')}: </Text>
                  {item.approvedBy
                    ? item.approvedBy
                      .split(' ')
                      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(' ')
                    : 'N/A'}
                </Text>
                {item.approvedByRole && (
                  <View style={styles.roleBadge}>
                    <Text style={styles.roleBadgeText}>
                      {item.approvedByRole
                        .split(' ')
                        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                        .join(' ')}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.statusText}>
                <Text style={styles.boldText}>{t('marketingCollaterals.date')}:</Text>{' '}
                {item.approvedDate ? formatDate(item.approvedDate) : 'N/A'}
              </Text>
            </View>
          )}

          {status === 'approved' && (
            <View style={[styles.statusContainer, styles.approvedContainer]}>
              <Text style={[styles.statusHeading, { color: '#4CAF50' }]}>
                {t('marketingCollaterals.approvalDetails')}
              </Text>
              <View style={styles.nameRoleContainer}>
                <Text style={styles.statusText}>
                  <Text style={styles.boldText}>{t('marketingCollaterals.approvedBy')}: </Text>
                  {item.approvedBy
                    ? item.approvedBy
                      .split(' ')
                      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(' ')
                    : 'N/A'}
                </Text>
                {item.approvedByRole && (
                  <View style={styles.roleBadge}>
                    <Text style={styles.roleBadgeText}>
                      {item.approvedByRole
                        .split(' ')
                        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                        .join(' ')}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.statusText}>
                <Text style={styles.boldText}>{t('marketingCollaterals.date')}: </Text>{' '}
                {item.approvedDate ? formatDate(item.approvedDate) : 'N/A'}
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 16,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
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
  requestDate: {
    fontSize: 13,
    color: '#555',
  },
  codeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 4,
  },
  collateralCode: {
    fontSize: 12,
    color: '#333',
  },
  collateralType: {
    fontWeight: '700',
    fontSize: 15,
    color: '#333',
    marginBottom: 8,
  },
  collateralsList: {
    marginBottom: 8,
  },
  collateralItem: {
    backgroundColor: '#F9FAFB',
    padding: 8,
    borderRadius: 8,
    marginBottom: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#E06C0E',
  },
  collateralName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  collateralMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  collateralType: {
    fontSize: 12,
    color: '#666',
    textTransform: 'capitalize',
  },
  collateralQuantity: {
    fontSize: 12,
    color: '#E06C0E',
    fontWeight: '600',
  },
  quantityStatusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  totalQuantityText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cardDetails: {
    borderTopWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    marginTop: 10,
    paddingTop: 8,
  },
  descriptionRow: {
    marginTop: 2,
  },
  detailText: {
    fontSize: 13,
    color: '#555',
    marginTop: 2,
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
})

export default CollateralCard

