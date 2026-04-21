import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { API } from '../../Config/api';
import { useCart } from '../../Context/CartContext';

const { width } = Dimensions.get('window');

const HighlightedText = ({ text, query }) => {
  if (!query || !query.trim() || !text) return <Text>{text}</Text>;

  const parts = text.split(new RegExp(`(${query})`, 'gi'));
  return (
    <Text>
      {parts.map((part, i) => (
        <Text
          key={i}
          style={
            part.toLowerCase() === query.toLowerCase()
              ? { backgroundColor: '#FFD700', color: '#000', fontWeight: 'bold' }
              : {}
          }>
          {part}
        </Text>
      ))}
    </Text>
  );
};

const ProductCard = ({ product, layoutMode, searchQuery = '', onPress, navigation }) => {
  const { addToCart, cartItemCount } = useCart();
  const [quantity, setQuantity] = useState(1);
  // Get stock status based on stock_quantity
  const getStockStatus = stockQuantity => {
    if (!stockQuantity || stockQuantity === 0) return 'Out of Stock';
    if (stockQuantity < 10) return 'Low Stock';
    return 'In Stock';
  };

  const getStockColors = stockStatus => {
    if (stockStatus === 'In Stock') return { bg: '#D1FAE5', text: '#065F46' };
    if (stockStatus === 'Low Stock') return { bg: '#FEF3C7', text: '#92400E' };
    return { bg: '#FEE2E2', text: '#991B1B' };
  };

  // Format price with commas
  const formatPrice = price => {
    if (!price) return '0.00';
    const numPrice = parseFloat(price);
    return numPrice.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Get product data with fallbacks for API field names
  const productName = product.product_name || product.name || 'Unnamed Product';
  const productCode = product.product_code || product.sku;
  const productDescription = product.description;
  const categoryName = product.category_name || product.category;
  const sellingPrice = product.selling_price || product.price;
  const originalPrice = product.original_price;
  const discountPercentage = product.discount_percentage;
  const stockQuantity = product.stock_quantity || product.stock;
  const stockStatus = typeof stockQuantity === 'number'
    ? getStockStatus(stockQuantity)
    : (product.stock || 'Out of Stock');
  const brandName = product.brand_name;

  // Construct image URL if product has an image path
  // Handle product_images as string, array, or null
  const getProductImage = () => {
    const productImage = product.product_images || product.image;
    if (!productImage) return null;

    // If it's an array, take the first image
    if (Array.isArray(productImage) && productImage.length > 0) {
      return productImage[0];
    }

    // If it's a string
    if (typeof productImage === 'string') {
      return productImage;
    }

    return null;
  };

  const productImagePath = getProductImage();
  const imageUrl = productImagePath
    ? `${API.PRODUCT_IMAGES}/${productImagePath}`
    : null;

  const handleAddToCart = () => {
    if (!stockQuantity || stockQuantity === 0) {
      return;
    }

    const productData = {
      id: product.id || product.product_id,
      product_id: product.id || product.product_id,
      product_name: productName,
      product_code: productCode,
      selling_price: sellingPrice,
      price: sellingPrice,
      category_id: product.category_id,
      product_images: productImagePath,
      image: productImagePath,
    };

    addToCart(productData, quantity);
    // Reset quantity after adding
    setQuantity(1);
  };

  const handleQuantityChange = (change, e) => {
    e?.stopPropagation();
    const newQuantity = quantity + change;
    if (newQuantity < 1) return;
    if (stockQuantity && newQuantity > stockQuantity) {
      return;
    }
    setQuantity(newQuantity);
  };

  return (
    <TouchableOpacity
      style={[
        styles.productCard,
        layoutMode === 'grid' && styles.productCardGrid,
      ]}
      onPress={onPress}
      activeOpacity={0.7}>
      {/* Stock Badge - Top Right of Card */}
      <View
        style={[
          styles.stockBadge,
          { backgroundColor: getStockColors(stockStatus).bg },
        ]}>
        <Text style={[styles.stockText, { color: getStockColors(stockStatus).text }]}>
          {stockStatus}
        </Text>
      </View>

      {/* Product Image */}
      <View
        style={[
          styles.productImageContainer,
          layoutMode === 'grid' && styles.productImageContainerGrid,
        ]}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.productImage} />
        ) : (
          <View style={styles.placeholderImage}>
            <Icon name="image-outline" size={40} color="#ccc" />
          </View>
        )}

      </View>

      {/* Product Info */}
      <View
        style={[
          styles.productInfo,
          layoutMode === 'grid' && styles.productInfoGrid,
        ]}>
        <Text
          style={[
            styles.productName,
            layoutMode === 'grid' && styles.productNameGrid,
          ]}
          numberOfLines={2}>
          <HighlightedText text={productName} query={searchQuery} />
        </Text>

        {categoryName && (
          <View style={styles.categoryContainer}>
            <Icon name="tag-outline" size={12} color="#666" style={styles.categoryIcon} />
            <Text
              style={[
                styles.categoryName,
                layoutMode === 'grid' && styles.categoryNameGrid,
              ]}
              numberOfLines={1}>
              <HighlightedText text={categoryName} query={searchQuery} />
            </Text>
          </View>
        )}

        {productCode && (
          <View style={styles.categoryContainer}>
            <Icon name="barcode" size={12} color="#666" style={styles.categoryIcon} />
            <Text
              style={[
                styles.categoryName,
                layoutMode === 'grid' && styles.categoryNameGrid,
              ]}
              numberOfLines={1}>
              <HighlightedText text={productCode} query={searchQuery} />
            </Text>
          </View>
        )}

        <View style={styles.priceContainer}>
          {originalPrice && Number(discountPercentage) > 0 && (
            <View style={styles.priceRow}>
              <Text style={styles.originalPriceSmall}>
                ₹{formatPrice(originalPrice)}
              </Text>
              <View style={styles.discountBadgeSmall}>
                <Text style={styles.discountTextSmall}>
                  {discountPercentage}% OFF
                </Text>
              </View>
            </View>
          )}
          <View style={styles.sellingPriceContainer}>
            <Text style={styles.rupeeSymbol}>₹</Text>
            <Text style={styles.productPrice}>{formatPrice(sellingPrice)}</Text>
          </View>
        </View>

        {/* Add to Cart Section */}
        <View style={[styles.cartSection, layoutMode === 'grid' && styles.cartSectionGrid]}>
          <View style={[styles.quantitySelector, layoutMode === 'grid' && styles.quantitySelectorGrid]}>
            <TouchableOpacity
              style={[
                styles.quantityButton,
                quantity <= 1 && styles.quantityButtonDisabled,
              ]}
              onPress={(e) => handleQuantityChange(-1, e)}
              disabled={quantity <= 1}>
              <Icon
                name="minus"
                size={16}
                color={quantity <= 1 ? '#ccc' : '#E06C0E'}
              />
            </TouchableOpacity>
            <Text style={styles.quantityText}>{quantity}</Text>
            <TouchableOpacity
              style={[
                styles.quantityButton,
                stockQuantity && quantity >= stockQuantity && styles.quantityButtonDisabled,
              ]}
              onPress={(e) => handleQuantityChange(1, e)}
              disabled={stockQuantity && quantity >= stockQuantity}>
              <Icon
                name="plus"
                size={16}
                color={stockQuantity && quantity >= stockQuantity ? '#ccc' : '#E06C0E'}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.addToCartButton,
              layoutMode === 'grid' && styles.addToCartButtonGrid,
              (!stockQuantity || stockQuantity === 0) && styles.addToCartButtonDisabled,
            ]}
            onPress={(e) => {
              e.stopPropagation();
              handleAddToCart();
            }}
            disabled={!stockQuantity || stockQuantity === 0}>
            <Icon
              name="cart-plus"
              size={20}
              color="#fff"
            />

          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  productCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    flexDirection: 'row',
    position: 'relative',
  },
  productCardGrid: {
    width: (width - 48) / 2, // (Screen Width - Container Padding 32 - Gap 16) / 2
    flexDirection: 'column',
    padding: 10,
  },
  productImageContainer: {
    width: 100,
    height: 100,
    backgroundColor: '#f9fafb',
    position: 'relative',
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 12,
  },
  productImageContainerGrid: {
    width: '100%',
    height: 140,
    marginRight: 0,
    marginBottom: 8,
  },
  productImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  placeholderImage: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
  },
  stockBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 12,
    zIndex: 10,
  },

  stockText: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  productInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  productInfoGrid: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  productName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  productNameGrid: {
    fontSize: 14,
    marginBottom: 8,
  },
  categoryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  categoryIcon: {
    marginRight: 4,
  },
  categoryName: {
    fontSize: 12,
    color: '#666',
  },
  categoryNameGrid: {
    fontSize: 11,
  },
  priceContainer: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  originalPriceSmall: {
    fontSize: 11,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  discountBadgeSmall: {
    backgroundColor: '#E06C0E',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
  },
  discountTextSmall: {
    fontSize: 9,
    color: '#fff',
    fontWeight: '700',
  },
  sellingPriceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rupeeSymbol: {
    fontSize: 16,
    color: '#E06C0E',
    marginRight: 2,
    fontWeight: '700',
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#E06C0E',
  },
  cartSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 8,
  },
  cartSectionGrid: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 8,
  },
  quantitySelectorGrid: {
    width: '100%',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    marginBottom: 4,
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 6,
    paddingHorizontal: 4,
    backgroundColor: '#fff',
  },
  quantityButton: {
    padding: 6,
  },
  quantityButtonDisabled: {
    opacity: 0.5,
  },
  quantityText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginHorizontal: 12,
    minWidth: 20,
    textAlign: 'center',
  },
  addToCartButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E06C0E',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 6,
  },
  addToCartButtonGrid: {
    flex: 0,
    width: '100%',
    paddingVertical: 8,
    justifyContent: 'center',
  },
  addToCartButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  addToCartText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default ProductCard;

