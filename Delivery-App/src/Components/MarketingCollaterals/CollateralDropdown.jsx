import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { API } from '../../Config/api';

const defaultImage = 'https://cdn-icons-png.flaticon.com/512/679/679720.png';

export default function CollateralDropdown({
  itemId,
  selectedCollaterals = {}, // { collateralId: { collateral, quantity } }
  collaterals,
  collateralsLoading,
  onSelect,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [localCollaterals, setLocalCollaterals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch collaterals functionality
  useEffect(() => {
    // If collaterals are passed via props, use them
    if (collaterals && collaterals.length > 0) {
      setLocalCollaterals(collaterals);
      return;
    }

    // Otherwise fetch them
    const fetchCollaterals = async () => {
      try {
        setLoading(true);
        console.log('🔄 Fetching collaterals in Dropdown...');
        const response = await axios.get(API.GET_ALL_MARKETING_COLLATERALS);
        const rawData = response.data?.data || response.data || [];

        const mappedCollaterals = rawData
          .filter(item => item.status === 'Active' && item.is_deleted === 0)
          .map(item => ({
            id: item.id,
            name: item.collateral_name || 'Unnamed Collateral',
            type: item.type || '',
            description: item.description || '',
            available: item.quantity || 0,
            collateral_id: item.collateral_id,
            img: item.img,
          }));

        setLocalCollaterals(mappedCollaterals);
      } catch (err) {
        console.error('Error fetching collaterals:', err);
        setError('Failed to load collaterals');
      } finally {
        setLoading(false);
      }
    };

    fetchCollaterals();
  }, [collaterals]);

  const activeCollaterals = collaterals && collaterals.length > 0 ? collaterals : localCollaterals;
  const isLoading = collateralsLoading || loading;

  // Filter collaterals safely
  const filteredCollaterals = (activeCollaterals || []).filter(
    c =>
      c?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c?.type?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c?.description?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const handleQuantityChange = (collateral, delta) => {
    const currentQty = selectedCollaterals[collateral.id]?.quantity || 0;
    let newQty = Math.max(0, currentQty + delta);

    // Prevent increasing beyond available stock if applicable
    if (delta > 0 && collateral.available != null) {
      newQty = Math.min(newQty, collateral.available);
    }

    let newSelected;
    if (newQty === 0) {
      const { [collateral.id]: removed, ...rest } = selectedCollaterals;
      newSelected = rest;
    } else {
      newSelected = {
        ...selectedCollaterals,
        [collateral.id]: { collateral, quantity: newQty },
      };
    }

    // Immediate update
    onSelect(itemId, newSelected);
  };

  // Helper to highlight text found in search
  const highlightText = (text, query) => {
    if (!text) return <Text style={styles.dropdownItemText}>{text}</Text>;
    if (!query || !query.trim()) return <Text style={styles.dropdownItemText}>{text}</Text>;

    const textStr = String(text);
    const textLower = textStr.toLowerCase();
    const queryLower = query.toLowerCase().trim();

    if (!textLower.includes(queryLower)) {
      return <Text style={styles.dropdownItemText}>{textStr}</Text>;
    }

    const parts = [];
    let lastIndex = 0;
    let index = textLower.indexOf(queryLower, lastIndex);

    while (index !== -1) {
      if (index > lastIndex) {
        parts.push(<Text key={`text-${lastIndex}`} style={styles.dropdownItemText}>{textStr.substring(lastIndex, index)}</Text>);
      }
      parts.push(
        <Text key={`highlight-${index}`} style={[styles.dropdownItemText, styles.highlightedText]}>
          {textStr.substring(index, index + queryLower.length)}
        </Text>
      );
      lastIndex = index + queryLower.length;
      index = textLower.indexOf(queryLower, lastIndex);
    }
    if (lastIndex < textStr.length) {
      parts.push(<Text key={`text-${lastIndex}`} style={styles.dropdownItemText}>{textStr.substring(lastIndex)}</Text>);
    }

    return <Text>{parts}</Text>;
  };

  return (
    <View style={styles.container}>
      <View style={[styles.searchContainer, searchQuery.length > 0 && styles.searchContainerActive]}>
        <Ionicons name="search" size={20} color={searchQuery.length > 0 ? "#E06C0E" : "#999"} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search collaterals..."
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color="#999" />
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? ( // Use the combined loading state
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#E06C0E" />
          <Text style={styles.loadingText}>Loading collaterals...</Text>
        </View>
      ) : (
        <View style={styles.listContainer}>
          {filteredCollaterals.length > 0 ? (
            filteredCollaterals.map(collateral => {
              const quantity = selectedCollaterals[collateral.id]?.quantity || 0;
              const available = collateral.available;
              const isMaxReached = available != null && quantity >= available;

              // Construct image URL
              const imageUrl = collateral.img
                ? `${API.BASE_URL}/${collateral.img}`
                : defaultImage;

              return (
                <View key={collateral.id} style={styles.dropdownItem}>
                  <View style={styles.itemRow}>
                    <View style={styles.collateralImageContainer}>
                      <Image
                        source={{ uri: imageUrl }}
                        style={styles.collateralImage}
                        resizeMode="cover"
                      />
                    </View>
                    <View style={styles.collateralDetails}>
                      <View style={styles.nameContainer}>
                        {highlightText(collateral?.name || 'Unnamed Collateral', searchQuery)}
                      </View>

                      <Text style={styles.dropdownItemType}>
                        {String(collateral?.type || '')}
                      </Text>

                      {collateral.description && (
                        <Text style={styles.dropdownItemDesc} numberOfLines={2}>
                          {String(collateral.description)}
                        </Text>
                      )}

                      {collateral.available != null && (
                        <Text style={styles.dropdownItemStock}>
                          Available: {String(collateral.available)}
                        </Text>
                      )}
                    </View>

                    <View style={styles.quantityContainer}>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => handleQuantityChange(collateral, -1)}
                        disabled={quantity <= 0}>
                        <Ionicons
                          name="remove"
                          size={20}
                          color={quantity > 0 ? '#E06C0E' : '#ccc'}
                        />
                      </TouchableOpacity>
                      <Text style={styles.quantityText}>{quantity}</Text>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => handleQuantityChange(collateral, 1)}
                        disabled={isMaxReached}>
                        <Ionicons
                          name="add"
                          size={20}
                          color={isMaxReached ? '#ccc' : '#E06C0E'}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-outline" size={48} color="#ccc" />
              <Text style={styles.emptyText}>
                {searchQuery
                  ? 'No collaterals found'
                  : 'No collaterals available'}
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    margin: 16,
  },
  searchContainerActive: {
    borderColor: '#E06C0E',
    backgroundColor: '#FFF2E8',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    color: '#333',
  },
  listContainer: {
    borderTopWidth: 1,
    borderTopColor: '#f5f5f5',
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  collateralImageContainer: {
    width: 50,
    height: 50,
    borderRadius: 15,
    marginRight: 12,
    overflow: 'hidden',
  },
  collateralImage: {
    width: '100%',
    height: '100%',
    borderRadius: 15,
  },
  collateralDetails: {
    flex: 1,
    marginRight: 8,
  },
  nameContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dropdownItemText: {
    fontSize: 15,
    color: '#333',
    fontWeight: '600',
  },
  dropdownItemType: {
    fontSize: 12,
    color: '#E06C0E',
    fontWeight: '600',
    marginTop: 2,
    textTransform: 'capitalize',
    flexWrap: 'wrap', // Allow wrapping
  },
  dropdownItemDesc: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
    flexWrap: 'wrap', // Allow wrapping
  },
  dropdownItemStock: {
    fontSize: 11,
    color: '#666',
    marginTop: 4,
    fontWeight: '500',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    paddingHorizontal: 4,
  },
  quantityButton: {
    padding: 8,
  },
  quantityText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    minWidth: 30,
    textAlign: 'center',
  },
  loadingContainer: {
    padding: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#777',
    marginTop: 8,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    marginTop: 12,
  },
  highlightedText: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    fontWeight: '700',
  },
});


















