import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Text, RefreshControl } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useProducts } from '../../Components/StockManagement/useProducts';
import CategoryFilter from '../../Components/ProductCatalog/CategoryFilter';
import SearchBar from '../../Components/ProductCatalog/SearchBar';
import ProductCard from '../../Components/ProductCatalog/ProductCard';
import LoadingSpinner from '../../Components/StockManagement/Common/LoadingSpinner';
import EmptyState from '../../Components/StockManagement/Common/EmptyState';
import { useCart } from '../../Context/CartContext';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { useTranslation } from 'react-i18next';

const LAYOUT_MODE_KEY = 'productCatalogLayoutMode';

const ProductCatalog = ({ navigation }) => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutMode, setLayoutMode] = useState('list'); // 'list' or 'grid'
  const [selectedCategory, setSelectedCategory] = useState('All');

  const { products, loading, error, fetchProducts } = useProducts(); // Use default - all products
  const { cartItemCount, cartSubtotal } = useCart();

  useEffect(() => {
    const loadLayoutMode = async () => {
      try {
        const savedLayoutMode = await AsyncStorage.getItem(LAYOUT_MODE_KEY);
        if (savedLayoutMode && (savedLayoutMode === 'list' || savedLayoutMode === 'grid')) {
          setLayoutMode(savedLayoutMode);
        }
      } catch (error) {
        console.log('Error loading layout mode:', error);
      }
    };
    loadLayoutMode();
  }, []);

  // Save layoutMode to AsyncStorage whenever it changes
  useEffect(() => {
    const saveLayoutMode = async () => {
      try {
        await AsyncStorage.setItem(LAYOUT_MODE_KEY, layoutMode);
      } catch (error) {
        console.log('Error saving layout mode:', error);
      }
    };
    saveLayoutMode();
  }, [layoutMode]);

  // Extract unique categories from products (excluding Demo category)
  const categories = useMemo(() => {
    const uniqueCategories = new Set();
    if (products && products.length > 0) {
      products.forEach(product => {
        const category = product.category_name || product.categoryName || product.category;
        // Exclude Demo category from the category list
        if (category && !category.toLowerCase().includes('demo')) {
          uniqueCategories.add(category);
        }
      });
    }
    return ['All', ...Array.from(uniqueCategories)];
  }, [products]);

  // Filter products based on category and search query
  const filteredProducts = useMemo(() => {
    if (!products || products.length === 0) return [];

    let filtered = products;

    // First, exclude Demo category products
    filtered = filtered.filter(product => {
      const category = product.category_name || product.categoryName || product.category;
      return !category || !category.toLowerCase().includes('demo');
    });

    // Filter by category
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(
        product =>
          (product.category_name || product.categoryName || product.category) === selectedCategory,
      );
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        product =>
          (product.product_name || product.name || product.productName || '')
            .toLowerCase()
            .includes(query) ||
          (product.description || '')
            .toLowerCase()
            .includes(query) ||
          (product.product_code || product.sku || '')
            .toLowerCase()
            .includes(query) ||
          (product.brand_name || '')
            .toLowerCase()
            .includes(query),
      );
    }

    return filtered;
  }, [products, selectedCategory, searchQuery]);

  const handleProductPress = product => {
    navigation.navigate('ProductDetail', { product, searchQuery });
  };

  const handleLayoutToggle = () => {
    setLayoutMode(layoutMode === 'list' ? 'grid' : 'list');
  };

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProducts();
    setRefreshing(false);
  }, [fetchProducts]);

  if (loading && !refreshing) {
    return (
      <View style={styles.container}>
        <LoadingSpinner message={t('productScreens.catalog.loading')} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <EmptyState
          icon="alert-circle-outline"
          title={t('productScreens.catalog.errorTitle')}
          subtitle={error?.message || t('productScreens.catalog.errorSubtitle')}
          showButton={true}
          buttonText={t('productScreens.catalog.retry')}
          onButtonPress={fetchProducts}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#E06C0E']}
            tintColor="#E06C0E"
          />
        }>
        {/* Category Filter */}
        <CategoryFilter
          categories={categories}
          selectedCategory={selectedCategory}
          onCategorySelect={setSelectedCategory}
        />

        {/* Search Bar and Layout Toggle */}
        <SearchBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          layoutMode={layoutMode}
          onLayoutToggle={handleLayoutToggle}
        />

        {/* Products Display */}
        {filteredProducts.length > 0 ? (
          <View
            style={[
              layoutMode === 'grid' ? styles.gridContainer : styles.listContainer,
            ]}>
            {filteredProducts.map((product, index) => (
              <ProductCard
                key={product.id || product._id || index}
                product={product}
                layoutMode={layoutMode}
                searchQuery={searchQuery}
                onPress={() => handleProductPress(product)}
                navigation={navigation}
              />
            ))}
          </View>
        ) : (
          <EmptyState
            icon="cube-outline"
            title={t('productScreens.catalog.noProducts')}
            subtitle={
              searchQuery || selectedCategory !== 'All'
                ? t('productScreens.catalog.adjustFilters')
                : t('productScreens.catalog.noProductsAvailable')
            }
          />
        )}
      </ScrollView>

      {/* Floating Cart Button - Always Visible */}
      <TouchableOpacity
        style={styles.floatingCartButton}
        onPress={() => navigation.navigate('Cart')}
        activeOpacity={0.8}>
        <Icon name="cart" size={28} color="#fff" />
        {Number(cartItemCount) > 0 && (
          <View style={styles.cartBadge}>
            <Text style={styles.cartBadgeText}>
              {cartItemCount > 99 ? '99+' : cartItemCount}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  // Grid and List Containers
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  listContainer: {
    flexDirection: 'column',
  },
  floatingCartButton: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    width: 56,
    height: 56,
    backgroundColor: '#E06C0E',
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: '#fff',
  },
  cartBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
});

export default ProductCatalog;

