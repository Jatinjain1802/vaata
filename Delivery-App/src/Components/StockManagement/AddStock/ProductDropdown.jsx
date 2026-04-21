import React, { useState } from 'react';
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
import { API } from '../../../Config/api';
import { useTranslation } from 'react-i18next';

export default function ProductDropdown({
  itemId,
  selectedProducts = {},
  products,
  productsLoading,
  onSelect,
  stockType = 'OUT', // Default to OUT if not provided
}) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const BASE_URL = API.PRODUCT_IMAGES;

  // Filter products safely
  const filteredProducts = products.filter(p =>
    p?.product_name?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Fallback image — no trailing spaces!
  const defaultImage = 'https://cdn-icons-png.flaticon.com/512/679/679720.png';

  const handleQuantityChange = (product, delta) => {
    const currentQty = selectedProducts[product.id]?.quantity || 0;
    let newQty = Math.max(0, currentQty + delta);

    // Prevent increasing beyond available stock - REMOVED per user request
    // if (delta > 0 && product.stock_quantity != null) {
    //   newQty = Math.min(newQty, product.stock_quantity);
    // }

    let newSelected;
    if (newQty === 0) {
      const { [product.id]: removed, ...rest } = selectedProducts;
      newSelected = rest;
    } else {
      newSelected = {
        ...selectedProducts,
        [product.id]: { product, quantity: newQty },
      };
    }
    onSelect(itemId, newSelected);
  };

  const handleRemoveProduct = productId => {
    const { [productId]: removed, ...rest } = selectedProducts;
    onSelect(itemId, rest);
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
          placeholder={t('productScreens.catalog.searchPlaceholder')}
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

      {productsLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#E06C0E" />
          <Text style={styles.loadingText}>{t('productScreens.catalog.loading')}</Text>
        </View>
      ) : (
        <View style={styles.productList}>
          {filteredProducts.length > 0 ? (
            filteredProducts.map(product => {
              const quantity = selectedProducts[product.id]?.quantity || 0;
              const stockQuantity = product.stock_quantity;
              const isMaxStockReached =
                stockQuantity != null && quantity >= stockQuantity;
              const imageUrl = product.product_images
                ? product.product_images.startsWith('http')
                  ? product.product_images
                  : `${BASE_URL}/${product.product_images}`
                : defaultImage;

              return (
                <View key={product.id} style={styles.dropdownItem}>
                  <View style={styles.itemRow}>
                    <Image
                      source={{ uri: imageUrl }}
                      style={styles.productImage}
                      onError={e => console.log('Image load error:', e)}
                    />
                    <View style={styles.productDetails}>
                      <View style={styles.productNameContainer}>
                        {highlightText(product?.product_name || t('productScreens.detail.unnamed'), searchQuery)}
                      </View>

                      {/* Show stock ONLY for Stock OUT (Deduct) operations */}
                      {stockType === 'OUT' && product.stock_quantity != null && (
                        <Text style={styles.dropdownItemDesc}>
                          {t('productScreens.detail.stock')}: {String(product.stock_quantity)}
                        </Text>
                      )}
                      {product.category_name && (
                        <View style={styles.categoryBadge}>
                          <Text style={styles.categoryText}>
                            {String(product.category_name)}
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.quantityContainer}>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => handleQuantityChange(product, -1)}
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
                        onPress={() => handleQuantityChange(product, 1)}>
                        <Ionicons
                          name="add"
                          size={20}
                          color={'#E06C0E'}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="cube-outline" size={48} color="#ccc" />
              <Text style={styles.emptyText}>
                {searchQuery ? t('productScreens.catalog.noProducts') : t('productScreens.catalog.noProductsAvailable')}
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
    flex: 1, // Takes remaining space
    paddingVertical: 12,
    fontSize: 14,
    color: '#333',
  },
  productList: {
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
  productImage: {
    width: 50,
    height: 50,
    borderRadius: 15,
    marginRight: 12,
  },
  productDetails: {
    flex: 1,
  },
  dropdownItemText: {
    fontSize: 15,
    color: '#333',
    fontWeight: '600',
  },
  dropdownItemDesc: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  categoryBadge: {
    backgroundColor: '#f4f4f4',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  categoryText: {
    fontSize: 11,
    color: '#E06C0E',
    fontWeight: '700',
    letterSpacing: 0.5,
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
  productNameContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});

