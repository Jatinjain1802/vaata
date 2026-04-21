import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { API } from '../../Config/api';
import { useCart } from '../../Context/CartContext';
import CustomAlert from '../../Components/Common/CustomAlert';

import { useTranslation } from 'react-i18next';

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
              ? { backgroundColor: '#FFD700', color: '#000', fontWeight: 'bold' } // Highlight style
              : {}
          }>
          {part}
        </Text>
      ))}
    </Text>
  );
};

const ProductDetail = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute();
  const { product, searchQuery = '' } = route.params || {};
  const { addToCart, cartItemCount } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    onConfirm: null,
    confirmText: 'OK',
    cancelText: 'Cancel'
  });

  if (!product) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{t('productScreens.detail.noData')}</Text>
      </View>
    );
  }

  // Get product data with fallbacks
  const productName = product.product_name || product.name || t('productScreens.detail.unnamed');
  const productCode = product.product_code || product.sku;
  const productDescription = product.description;
  const categoryName = product.category_name || product.category;
  const sellingPrice = product.selling_price || product.price;
  const originalPrice = product.original_price;
  const discountPercentage = product.discount_percentage;
  const stockQuantity = product.stock_quantity || product.stock;
  const brandName = product.brand_name;

  // Get stock status
  const getStockStatus = stockQuantity => {
    if (!stockQuantity || stockQuantity === 0) return t('productScreens.detail.outOfStock');
    if (stockQuantity < 10) return t('productScreens.detail.lowStock');
    return t('productScreens.detail.inStock');
  };

  const getStockColor = stockStatus => {
    if (stockStatus === t('productScreens.detail.inStock')) return '#10B981';
    if (stockStatus === t('productScreens.detail.lowStock')) return '#F59E0B';
    return '#EF4444';
  };

  const stockStatus = typeof stockQuantity === 'number'
    ? getStockStatus(stockQuantity)
    : (product.stock || t('productScreens.detail.outOfStock'));
  const stockColor = getStockColor(stockStatus);

  // Format price with commas
  const formatPrice = price => {
    if (!price) return '0.00';
    const numPrice = parseFloat(price);
    return numPrice.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Get product image
  const getProductImage = () => {
    const productImage = product.product_images || product.image;
    if (!productImage) return null;

    if (Array.isArray(productImage) && productImage.length > 0) {
      return productImage[0];
    }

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
      setAlertConfig({
        visible: true,
        title: t('productScreens.detail.outOfStock'),
        message: t('productScreens.detail.outOfStock'),
        type: 'error',
        confirmText: t('common.ok') || 'OK',
      });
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
    setAlertConfig({
      visible: true,
      title: t('common.success'),
      message: t('productScreens.detail.addedToCart'),
      type: 'success',
      confirmText: t('productScreens.detail.viewCart'),
      cancelText: t('productScreens.detail.continueShopping'),
      onConfirm: () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
        navigation.navigate('Cart');
      },
    });
  };

  const handleQuantityChange = (change) => {
    const newQuantity = quantity + change;
    if (newQuantity < 1) return;
    if (stockQuantity && newQuantity > stockQuantity) {
      setAlertConfig({
        visible: true,
        title: t('common.error'),
        message: t('productScreens.detail.stockError', { count: stockQuantity }),
        type: 'warning',
        confirmText: t('common.ok') || 'OK',
      });
      return;
    }
    setQuantity(newQuantity);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Product Image Section */}
        <View style={styles.imageSection}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.productImage} />
          ) : (
            <View style={styles.placeholderImage}>
              <Icon name="image-outline" size={60} color="#ccc" />
            </View>
          )}
          {brandName && (
            <View style={styles.brandBadge}>
              <Icon name="certificate" size={16} style={{ marginRight: 6 }} color="#fff" />
              <Text style={styles.brandBadgeText}>{brandName}</Text>
            </View>
          )}
          <View
            style={[
              styles.stockBadge,
              { backgroundColor: stockColor },
            ]}>
            <Text style={styles.stockText}>{stockStatus}</Text>
          </View>
        </View>

        {/* Product Name and Price Section */}
        <View style={styles.headerSection}>
          <Text style={styles.productName}>
            <HighlightedText text={productName} query={searchQuery} />
          </Text>
          {productCode && (
            <View style={styles.skuContainer}>
              <Icon name="barcode" size={16} style={{ marginRight: 6 }} />
              <Text style={styles.productSku}>
                {t('productScreens.detail.sku')}{' '}
                <HighlightedText text={productCode} query={searchQuery} />
              </Text>
            </View>
          )}

          <View style={styles.priceSection}>
            {originalPrice && discountPercentage > 0 && (
              <View style={styles.originalPriceRow}>
                <Text style={styles.originalPrice}>₹{formatPrice(originalPrice)}</Text>
                <View style={styles.discountBadge}>
                  <Text style={styles.discountText}>{discountPercentage}% {t('productScreens.cart.off')}</Text>
                </View>
              </View>
            )}
            <View style={styles.sellingPriceContainer}>
              <Text style={styles.rupeeSymbol}>₹</Text>
              <Text style={styles.productPrice}>{formatPrice(sellingPrice)}</Text>
            </View>
          </View>
        </View>

        {/* Product Information Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons
              name="information-circle-outline"
              size={28}
              color="#E06C0E"
              style={styles.sectionIcon}
            />
            <Text style={styles.sectionHeader}>{t('productScreens.detail.productInfo')}</Text>
            <View style={styles.sectionLine} />
          </View>

          <View style={styles.detailCard}>
            {categoryName && (
              <View style={styles.detailRow}>
                <Icon name="tag-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('productScreens.detail.category')}</Text>
                  <Text style={styles.detailValue}>
                    <HighlightedText text={categoryName} query={searchQuery} />
                  </Text>
                </View>
              </View>
            )}

            {brandName && (
              <View style={styles.detailRow}>
                <Icon name="certificate" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('productScreens.detail.brand')}</Text>
                  <Text style={styles.detailValue}>
                    <HighlightedText text={brandName} query={searchQuery} />
                  </Text>
                </View>
              </View>
            )}

            {productCode && (
              <View style={styles.detailRow}>
                <Icon name="barcode" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('productScreens.detail.productCode')}</Text>
                  <Text style={styles.detailValue}>{productCode}</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Stock Information Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons
              name="cube-outline"
              size={28}
              color="#E06C0E"
              style={styles.sectionIcon}
            />
            <Text style={styles.sectionHeader}>{t('productScreens.detail.stockInfo')}</Text>
            <View style={styles.sectionLine} />
          </View>

          <View style={styles.detailCard}>
            <View style={styles.detailRow}>
              <View
                style={[styles.statusIndicator, { backgroundColor: stockColor }]}
              />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>{t('productScreens.detail.stockStatus')}</Text>
                <Text style={[styles.detailValue, { color: stockColor }]}>
                  {stockStatus}
                </Text>
              </View>
            </View>

            {typeof stockQuantity === 'number' && (
              <View style={styles.detailRow}>
                <Icon name="package-variant" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('productScreens.detail.availableQty')}</Text>
                  <Text style={styles.detailValue}>{stockQuantity} {t('productScreens.detail.units')}</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Pricing Information Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons
              name="cash-outline"
              size={28}
              color="#E06C0E"
              style={styles.sectionIcon}
            />
            <Text style={styles.sectionHeader}>{t('productScreens.detail.pricingInfo')}</Text>
            <View style={styles.sectionLine} />
          </View>

          <View style={styles.detailCard}>
            <View style={styles.detailRow}>
              <Icon name="currency-inr" size={20} color="#E06C0E" />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>{t('productScreens.detail.sellingPrice')}</Text>
                <Text style={styles.detailValue}>₹{formatPrice(sellingPrice)}</Text>
              </View>
            </View>

            {originalPrice && (
              <View style={styles.detailRow}>
                <Icon name="tag-outline" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('productScreens.detail.originalPrice')}</Text>
                  <Text style={[styles.detailValue, styles.strikethrough]}>
                    ₹{formatPrice(originalPrice)}
                  </Text>
                </View>
              </View>
            )}

            {discountPercentage > 0 && (
              <View style={styles.detailRow}>
                <Icon name="percent" size={20} color="#E06C0E" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>{t('productScreens.detail.discount')}</Text>
                  <Text style={styles.detailValue}>{discountPercentage}%</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Description Section */}
        {productDescription && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons
                name="document-text-outline"
                size={28}
                color="#E06C0E"
                style={styles.sectionIcon}
              />
              <Text style={styles.sectionHeader}>{t('productScreens.detail.description')}</Text>
              <View style={styles.sectionLine} />
            </View>

            <View style={styles.detailCard}>
              <Text style={styles.descriptionText}>
                <HighlightedText text={productDescription} query={searchQuery} />
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Add to Cart Button */}
      <View style={styles.footer}>
        <View style={styles.quantitySelector}>
          <TouchableOpacity
            style={styles.quantityButton}
            onPress={() => handleQuantityChange(-1)}
            disabled={quantity <= 1}>
            <Icon name="minus" size={20} color={quantity <= 1 ? '#ccc' : '#E06C0E'} />
          </TouchableOpacity>
          <Text style={styles.quantityText}>{quantity}</Text>
          <TouchableOpacity
            style={styles.quantityButton}
            onPress={() => handleQuantityChange(1)}
            disabled={stockQuantity && quantity >= stockQuantity}>
            <Icon
              name="plus"
              size={20}
              color={stockQuantity && quantity >= stockQuantity ? '#ccc' : '#E06C0E'}
            />
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[
            styles.addToCartButton,
            (!stockQuantity || stockQuantity === 0) && styles.addToCartButtonDisabled,
          ]}
          onPress={handleAddToCart}
          disabled={!stockQuantity || stockQuantity === 0}>
          <Icon name="cart-plus" size={24} color="#fff" />
          <Text style={styles.addToCartText}>{t('productScreens.detail.addToCart')}</Text>
          {cartItemCount > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cartItemCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
      <CustomAlert
        {...alertConfig}
        onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  imageSection: {
    width: '100%',
    height: 300,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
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
  brandBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(224, 108, 14, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  brandBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  stockBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  stockText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  headerSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  productName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  skuContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: 16,
    maxWidth: '100%',
  },
  productSku: {
    fontSize: 14,
    color: '#555',
    fontWeight: '500',
    flexShrink: 1,
  },
  priceSection: {
    marginTop: 8,
  },
  originalPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  originalPrice: {
    fontSize: 16,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    backgroundColor: '#E06C0E',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  discountText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '700',
  },
  sellingPriceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rupeeSymbol: {
    fontSize: 28,
    color: '#E06C0E',
    marginRight: 4,
    fontWeight: '700',
  },
  productPrice: {
    fontSize: 28,
    fontWeight: '700',
    color: '#E06C0E',
  },
  section: {
    marginBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionIcon: {
    marginRight: 8,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginRight: 10,
  },
  sectionLine: {
    flex: 1,
    height: 1,
    borderBottomWidth: 1,
    borderColor: '#D1D5DB',
  },
  detailCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  detailContent: {
    flex: 1,
    marginLeft: 12,
  },
  detailLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
  },
  statusIndicator: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginTop: 2,
  },
  descriptionText: {
    fontSize: 15,
    color: '#111827',
    lineHeight: 24,
  },
  strikethrough: {
    textDecorationLine: 'line-through',
    color: '#999',
  },
  errorText: {
    fontSize: 16,
    color: '#F44336',
    textAlign: 'center',
    marginTop: 50,
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
    alignItems: 'center',
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  quantityButton: {
    padding: 8,
  },
  quantityText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginHorizontal: 16,
    minWidth: 30,
    textAlign: 'center',
  },
  addToCartButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E06C0E',
    paddingVertical: 16,
    borderRadius: 8,
    gap: 8,
    position: 'relative',
  },
  addToCartButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  addToCartText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  cartBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  cartBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default ProductDetail;
