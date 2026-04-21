import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  TextInput,
  Modal,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useCart } from '../../Context/CartContext';
import { API } from '../../Config/api';
import { useTranslation } from 'react-i18next';
import CustomAlert from '../../Components/Common/CustomAlert';

const CartScreen = () => {
  const navigation = useNavigation();
  const {
    cartItems,
    appliedOffer,
    appliedCoupon,
    cartCalculation,
    loading,
    updateQuantity,
    removeFromCart,
    clearCart,
    getApplicableOffers,
    getApplicableCoupons,
    applyOffer,
    applyCoupon,
    removeOffer,
    removeCoupon,
    calculateCartTotal,
  } = useCart();
  const { t } = useTranslation();

  const [availableOffers, setAvailableOffers] = useState([]);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [showOffersModal, setShowOffersModal] = useState(false);
  const [showCouponsModal, setShowCouponsModal] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    onConfirm: null,
    showCancel: false,
  });

  const showAlert = (title, message, type = 'info', onConfirm = null, showCancel = false) => {
    setAlertConfig({ visible: true, title, message, type, onConfirm, showCancel });
  };

  const hideAlert = () => {
    setAlertConfig(prev => ({ ...prev, visible: false }));
  };

  useEffect(() => {
    if (cartItems.length > 0) {
      loadOffersAndCoupons();
      calculateCartTotal(appliedOffer?.id || null, appliedCoupon?.code || null);
    }
  }, [cartItems]);

  const loadOffersAndCoupons = async () => {
    setLoadingOffers(true);
    setLoadingCoupons(true);
    try {
      const offers = await getApplicableOffers();
      const coupons = await getApplicableCoupons();
      setAvailableOffers(offers);
      setAvailableCoupons(coupons);
    } catch (error) {
      console.error('Error loading offers/coupons:', error);
    } finally {
      setLoadingOffers(false);
      setLoadingCoupons(false);
    }
  };

  const formatPrice = (price) => {
    if (!price) return '0.00';
    const numPrice = parseFloat(price);
    return numPrice.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const handleApplyCouponCode = async () => {
    if (!couponCode.trim()) {
      showAlert(t('common.error'), t('productScreens.cart.errors.enterCoupon'), 'error');
      return;
    }

    try {
      const coupons = await getApplicableCoupons();
      const coupon = coupons.find(c => c.code.toLowerCase() === couponCode.trim().toLowerCase());

      if (coupon) {
        await applyCoupon(coupon);
        setCouponCode('');
        setShowCouponsModal(false);
        showAlert(t('common.success'), t('productScreens.cart.success.couponApplied'), 'success');
      } else {
        showAlert(t('common.error'), t('productScreens.cart.errors.invalidCoupon'), 'error');
      }
    } catch (error) {
      showAlert(t('common.error'), t('productScreens.cart.errors.applyFailed'), 'error');
    }
  };

  const handleRemoveOffer = async () => {
    await removeOffer();
    showAlert(t('common.success'), t('productScreens.cart.success.offerRemoved'), 'success');
  };

  const handleRemoveCoupon = async () => {
    await removeCoupon();
    showAlert(t('common.success'), t('productScreens.cart.success.couponRemoved'), 'success');
  };

  const handleClearCart = () => {
    showAlert(
      t('productScreens.cart.clearCartTitle'),
      t('productScreens.cart.clearCartMessage'),
      'warning',
      () => {
        clearCart();
        navigation.goBack();
      },
      true
    );
  };

  if (cartItems.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Icon name="cart-off" size={80} color="#ccc" />
        <Text style={styles.emptyText}>{t('productScreens.cart.emptyTitle')}</Text>
        <TouchableOpacity
          style={styles.browseButton}
          onPress={() => navigation.navigate('ProductCatalog')}>
          <Text style={styles.browseButtonText}>{t('productScreens.cart.browseProducts')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const subtotal = cartCalculation?.subtotal || cartItems.reduce(
    (sum, item) => sum + (parseFloat(item.unit_price) || 0) * (item.quantity || 1),
    0
  );
  const offerDiscount = parseFloat(cartCalculation?.offer_discount || 0);
  const couponDiscount = parseFloat(cartCalculation?.coupon_discount || 0);
  const totalDiscount = parseFloat(cartCalculation?.total_discount || 0);
  const finalTotal = parseFloat(cartCalculation?.final_total || subtotal);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Cart Items */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('productScreens.cart.title')} ({cartItems.length})</Text>
            <TouchableOpacity onPress={handleClearCart}>
              <Text style={styles.clearText}>{t('productScreens.cart.clear')}</Text>
            </TouchableOpacity>
          </View>

          {cartItems.map((item, index) => (
            <View key={index} style={styles.cartItem}>
              <View style={styles.itemImageContainer}>
                {item.image ? (
                  <Image
                    source={{ uri: `${API.PRODUCT_IMAGES}/${item.image}` }}
                    style={styles.itemImage}
                  />
                ) : (
                  <View style={styles.placeholderImage}>
                    <Icon name="image-outline" size={30} color="#ccc" />
                  </View>
                )}
              </View>

              <View style={styles.itemDetails}>
                <Text style={styles.itemName}>
                  {item.product_name}
                </Text>
                <Text style={styles.itemCode}>
                  {t('productScreens.cart.code')} {item.product_code}
                </Text>
                <Text style={styles.itemPrice}>₹{formatPrice(item.unit_price)}</Text>

                <View style={styles.quantityContainer}>
                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={() => updateQuantity(item.product_id, item.quantity - 1)}>
                    <Icon name="minus" size={20} color="#E06C0E" />
                  </TouchableOpacity>
                  <Text style={styles.quantityText}>{item.quantity}</Text>
                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={() => updateQuantity(item.product_id, item.quantity + 1)}>
                    <Icon name="plus" size={20} color="#E06C0E" />
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removeFromCart(item.product_id)}>
                <Icon name="delete-outline" size={24} color="#EF4444" />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* Offers Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('productScreens.cart.availableOffers')}</Text>
            {appliedOffer && (
              <TouchableOpacity onPress={handleRemoveOffer}>
                <Text style={styles.removeText}>{t('productScreens.cart.remove')}</Text>
              </TouchableOpacity>
            )}
          </View>

          {appliedOffer ? (
            <View style={styles.appliedCard}>
              <View style={styles.appliedCardHeader}>
                <Icon name="tag" size={20} color="#10B981" />
                <Text style={styles.appliedTitle}>{t('productScreens.cart.appliedOffer')}</Text>
              </View>
              <Text style={styles.appliedName}>{appliedOffer.title}</Text>
              {appliedOffer.description && (
                <Text style={styles.appliedDesc}>{appliedOffer.description}</Text>
              )}
              <Text style={styles.appliedDiscount}>
                {t('productScreens.cart.discount')} {appliedOffer.discount_type === 'percentage'
                  ? `${appliedOffer.discount_value}%`
                  : `₹${formatPrice(appliedOffer.discount_value)}`}
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setShowOffersModal(true)}
              disabled={loadingOffers}>
              {loadingOffers ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Icon name="tag-outline" size={20} color="#fff" />
                  <Text style={styles.actionButtonText}>
                    {availableOffers.length > 0
                      ? t('productScreens.cart.viewOffers', { count: availableOffers.length })
                      : t('productScreens.cart.noOffers')}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Coupons Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('productScreens.cart.coupons')}</Text>
            {appliedCoupon && (
              <TouchableOpacity onPress={handleRemoveCoupon}>
                <Text style={styles.removeText}>{t('productScreens.cart.remove')}</Text>
              </TouchableOpacity>
            )}
          </View>

          {appliedCoupon ? (
            <View style={styles.appliedCard}>
              <View style={styles.appliedCardHeader}>
                <Icon name="ticket-percent" size={20} color="#10B981" />
                <Text style={styles.appliedTitle}>{t('productScreens.cart.appliedCoupon')}</Text>
              </View>
              <Text style={styles.appliedName}>{appliedCoupon.code}</Text>
              {appliedCoupon.description && (
                <Text style={styles.appliedDesc}>{appliedCoupon.description}</Text>
              )}
              <Text style={styles.appliedDiscount}>
                {t('productScreens.cart.discount')} {appliedCoupon.discount_type === 'PERCENTAGE'
                  ? `${appliedCoupon.discount_value}%`
                  : `₹${formatPrice(appliedCoupon.discount_value)}`}
              </Text>
            </View>
          ) : (
            <>
              <TextInput
                style={styles.couponInput}
                placeholder={t('productScreens.cart.enterCoupon')}
                value={couponCode}
                onChangeText={setCouponCode}
                autoCapitalize="characters"
              />
              <TouchableOpacity
                style={[styles.actionButton, styles.applyCouponButton]}
                onPress={handleApplyCouponCode}>
                <Text style={styles.actionButtonText}>{t('productScreens.cart.applyCoupon')}</Text>
              </TouchableOpacity>
              {availableCoupons.length > 0 && (
                <TouchableOpacity
                  style={styles.viewCouponsButton}
                  onPress={() => setShowCouponsModal(true)}>
                  <Text style={styles.viewCouponsText}>
                    {t('productScreens.cart.viewCoupons', { count: availableCoupons.length })}
                  </Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>

        {/* Price Summary */}
        <View style={styles.summarySection}>
          <Text style={styles.summaryTitle}>{t('productScreens.cart.priceSummary')}</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{t('productScreens.cart.subtotal')}</Text>
            <Text style={styles.summaryValue}>₹{formatPrice(subtotal)}</Text>
          </View>
          {offerDiscount > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{t('productScreens.cart.offerDiscount')}</Text>
              <Text style={[styles.summaryValue, styles.discountText]}>
                -₹{formatPrice(offerDiscount)}
              </Text>
            </View>
          )}
          {couponDiscount > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{t('productScreens.cart.couponDiscount')}</Text>
              <Text style={[styles.summaryValue, styles.discountText]}>
                -₹{formatPrice(couponDiscount)}
              </Text>
            </View>
          )}
          <View style={styles.finalTotalRow}>
            <Text style={styles.finalTotalLabel}>{t('productScreens.cart.finalTotal')}</Text>
            <Text style={styles.finalTotalValue}>₹{formatPrice(finalTotal)}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Offers Modal */}
      <Modal
        visible={showOffersModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowOffersModal(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('productScreens.cart.availableOffers')}</Text>
              <TouchableOpacity onPress={() => setShowOffersModal(false)}>
                <Icon name="close" size={24} color="#111827" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll}>
              {availableOffers.length === 0 ? (
                <Text style={styles.noItemsText}>{t('productScreens.cart.noOffers')}</Text>
              ) : (
                availableOffers.map((offer, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.offerCard}
                    onPress={async () => {
                      await applyOffer(offer);
                      setShowOffersModal(false);
                    }}>
                    <View style={styles.offerCardHeader}>
                      <Icon name="tag" size={24} color="#E06C0E" />
                      <View style={styles.offerInfo}>
                        <Text style={styles.offerTitle}>{offer.title}</Text>
                        {offer.description && (
                          <Text style={styles.offerDesc}>{offer.description}</Text>
                        )}
                        <Text style={styles.offerDiscount}>
                          {offer.discount_type === 'percentage'
                            ? `${offer.discount_value}% ${t('productScreens.cart.off')}`
                            : `₹${formatPrice(offer.discount_value)} ${t('productScreens.cart.off')}`}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Coupons Modal */}
      <Modal
        visible={showCouponsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCouponsModal(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('productScreens.cart.availableCoupons')}</Text>
              <TouchableOpacity onPress={() => setShowCouponsModal(false)}>
                <Icon name="close" size={24} color="#111827" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll}>
              {availableCoupons.length === 0 ? (
                <Text style={styles.noItemsText}>{t('productScreens.cart.noCoupons')}</Text>
              ) : (
                availableCoupons.map((coupon, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.offerCard}
                    onPress={async () => {
                      await applyCoupon(coupon);
                      setShowCouponsModal(false);
                    }}>
                    <View style={styles.offerCardHeader}>
                      <Icon name="ticket-percent" size={24} color="#E06C0E" />
                      <View style={styles.offerInfo}>
                        <Text style={styles.offerTitle}>{coupon.code}</Text>
                        {coupon.description && (
                          <Text style={styles.offerDesc}>{coupon.description}</Text>
                        )}
                        <Text style={styles.offerDiscount}>
                          {coupon.discount_type === 'PERCENTAGE'
                            ? `${coupon.discount_value}% ${t('productScreens.cart.off')}`
                            : `₹${formatPrice(coupon.discount_value)} ${t('productScreens.cart.off')}`}
                        </Text>
                        {coupon.min_order_value > 0 && (
                          <Text style={styles.minOrderText}>
                            {t('productScreens.cart.minOrder')} ₹{formatPrice(coupon.min_order_value)}
                          </Text>
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={hideAlert}
        onConfirm={alertConfig.onConfirm}
        showCancel={alertConfig.showCancel}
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
  },
  emptyText: {
    fontSize: 18,
    color: '#6B7280',
    marginTop: 16,
    marginBottom: 24,
  },
  browseButton: {
    backgroundColor: '#E06C0E',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  browseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  clearText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
  },
  removeText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
  },
  cartItem: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  itemImageContainer: {
    width: 60,
    height: 60,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
    marginRight: 12,
  },
  itemImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  placeholderImage: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemDetails: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 8, // Add padding to prevent text touching buttons
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
    flexWrap: 'wrap', // Allow text to wrap
  },
  itemCode: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E06C0E',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8, // Add margin to separate from price
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E06C0E',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  quantityText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginHorizontal: 12,
    minWidth: 24,
    textAlign: 'center',
  },
  removeButton: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E06C0E',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  applyCouponButton: {
    marginTop: 8,
  },
  viewCouponsButton: {
    marginTop: 8,
    paddingVertical: 8,
  },
  viewCouponsText: {
    color: '#E06C0E',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  couponInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  appliedCard: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#10B981',
    borderRadius: 8,
    padding: 12,
  },
  appliedCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  appliedTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
  appliedName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  appliedDesc: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  appliedDiscount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
  summarySection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  discountText: {
    color: '#10B981',
  },
  finalTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  finalTotalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  finalTotalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#E06C0E',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  modalScroll: {
    padding: 16,
  },
  offerCard: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  offerCardHeader: {
    flexDirection: 'row',
    gap: 12,
  },
  offerInfo: {
    flex: 1,
  },
  offerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  offerDesc: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  offerDiscount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E06C0E',
  },
  minOrderText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  noItemsText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    padding: 32,
  },
});

export default CartScreen;

