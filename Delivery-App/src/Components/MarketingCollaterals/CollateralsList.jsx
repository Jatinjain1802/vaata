import React, { useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native'
import Ionicons from 'react-native-vector-icons/Ionicons'
import CollateralCard from './CollateralCard'
import { useTranslation } from 'react-i18next';

const CollateralsList = ({
  collaterals = [],
  isLoading = false,
  error = null,
  onRefresh,
  searchText,
  highlightText
}) => {
  const [expandedIndex, setExpandedIndex] = useState(null)
  const { t } = useTranslation();

  return (
    <View>
      {/* Loading State */}
      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#E06C0E" />
        </View>
      )}

      {/* Error Message */}
      {error && !isLoading && (
        <View style={styles.emptyContainer}>
          <View style={styles.iconContainer}>
            <Ionicons
              name="alert-circle-outline"
              size={38}
              color="#E06C0E"
            />
          </View>
          <Text style={styles.errorText}>
            {t('marketingCollaterals.failedToLoad')}
          </Text>
          <TouchableOpacity onPress={onRefresh}>
            <Text style={styles.retryText}>{t('marketingCollaterals.retry')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Collaterals List */}
      {!isLoading && !error && (
        <>
          {collaterals.length > 0 ? (
            collaterals.map((item, index) => (
              <CollateralCard
                key={item.id || index}
                item={item}
                isExpanded={expandedIndex === index}
                onToggle={() =>
                  setExpandedIndex(expandedIndex === index ? null : index)
                }
                searchText={searchText}
                highlightText={highlightText}
              />
            ))
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={64} color="#bbb" />
              <Text style={styles.emptyText}>{t('marketingCollaterals.noCollaterals')}</Text>
            </View>
          )}
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  loadingContainer: {
    marginTop: 20,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 8,
  },
  iconContainer: {
    backgroundColor: '#FFF4E8',
    borderRadius: 50,
    padding: 14,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 15,
    color: '#E06C0E',
    textAlign: 'center',
  },
  retryText: {
    backgroundColor: '#E06C0E',
    paddingVertical: 4,
    paddingHorizontal: 30,
    color: '#fff',
    marginTop: 15,
    borderRadius: 20,
  },
})

export default CollateralsList

