// components/StockManagement/AddStock/index.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  ScrollView,
  RefreshControl
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import DateSelector from './DateSelector';
import ProductDropdown from './ProductDropdown';
import { createStock, updateStock } from './StockApi';
import { activityLogger } from '../../../utils/activityLogger';
import Toast from 'react-native-toast-message';
import { useTranslation } from 'react-i18next';

export default function AddStock({
  user,
  products,
  productsLoading,
  selectedStock,
  onSubmit,
  onCancel,
  onSuccess,
  showAlert,
  onRefresh,
}) {
  const { t } = useTranslation();
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0],
  );
  const [stockType, setStockType] = useState('OUT'); // Default to OUT
  const [selectedProducts, setSelectedProducts] = useState({});
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  const onRefreshHandler = async () => {
    if (onRefresh) {
      setRefreshing(true);
      await onRefresh();
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (selectedStock) {
      // For editing single stock
      setSelectedProducts({
        [selectedStock.product_id]: {
          product: {
            id: selectedStock.product_id,
            product_name: selectedStock.product_name,
            product_code: selectedStock.product_code,
          },
          quantity: selectedStock.quantity,
        },
      });
      setRemarks(selectedStock.remarks || '');
      setStockType(selectedStock.type || 'OUT');
      setSelectedDate(
        selectedStock.date?.split('T')[0] ||
        new Date().toISOString().split('T')[0],
      );
    }
  }, [selectedStock]);

  const handleSelectProducts = (itemId, products) => {
    setSelectedProducts(products);
  };

  const handleSubmit = async () => {
    const productEntries = Object.values(selectedProducts);

    console.log('🔍 ===== FORM SUBMISSION STARTED =====');
    console.log(
      '📦 Selected Products Object:',
      JSON.stringify(selectedProducts, null, 2),
    );
    console.log(
      '📦 Product Entries Array:',
      JSON.stringify(productEntries, null, 2),
    );
    console.log('👤 User ID:', user.id);
    console.log('📅 Selected Date:', selectedDate);
    console.log('📝 Remarks:', remarks);

    // Validation
    if (productEntries.length === 0) {
      if (showAlert) {
        return showAlert(
          t('stockManagement.addStockScreen.validation.error'),
          t('stockManagement.addStockScreen.validation.selectProduct'),
          'warning'
        );
      }
      return;
    }

    // Validate quantities
    const invalidItems = productEntries.filter(
      ({ quantity }) => !quantity || quantity <= 0,
    );

    if (invalidItems.length > 0) {
      if (showAlert) {
        return showAlert(
          t('stockManagement.addStockScreen.validation.error'),
          t('stockManagement.addStockScreen.validation.validQuantity'),
          'warning'
        );
      }
      return;
    }

    setIsSubmitting(true);

    try {
      if (selectedStock) {
        // ========== UPDATE SINGLE STOCK ==========
        const firstProduct = productEntries[0];
        const payload = {
          product_id: firstProduct.product.id,
          quantity: Number(firstProduct.quantity),
          remarks: remarks,
          date: selectedDate,
          type: stockType,
        };

        console.log('🔄 ===== UPDATE MODE =====');
        console.log('🆔 Stock Transaction ID:', selectedStock.id);
        console.log(
          '📤 UPDATE Stock Payload:',
          JSON.stringify(payload, null, 2),
        );

        const response = await updateStock(selectedStock.id, payload);

        console.log('UPDATE Response:', JSON.stringify(response, null, 2));

        // Log activity after successful stock update
        activityLogger.logStockUpdated(firstProduct.product.product_name);

        Toast.show({
          type: 'success',
          text1: t('stockManagement.addStockScreen.success.updated'),
          position: 'top',
          visibilityTime: 2000,
          topOffset: 50,
        });

        if (onSuccess) onSuccess();
        if (onCancel) onCancel();
      } else {
        // ========== CREATE BULK STOCKS ==========
        const payload = {
          stocks: productEntries.map(({ product, quantity }) => ({
            product_code: product.product_code,
            product_name: product.product_name,
            quantity: Number(quantity),
            remarks: remarks,
          })),
          sales_agent_id: user.id,
          date: selectedDate,
          type: stockType,
        };

        console.log('✨ ===== CREATE MODE =====');
        console.log(
          '📤 CREATE BULK Stocks Payload:',
          JSON.stringify(payload, null, 2),
        );
        console.log('📊 Total products to submit:', payload.stocks.length);
        console.log('🔢 Individual stock items:');
        payload.stocks.forEach((stock, index) => {
          console.log(
            `  ${index + 1}. ${stock.product_name} (${stock.product_code
            }) - Qty: ${stock.quantity}`,
          );
        });

        const response = await createStock(payload);

        console.log('✅ CREATE Response:', JSON.stringify(response, null, 2));

        // Log activity for each stock created
        // Log activity for stock request creation
        activityLogger.logStockRequestCreated(payload.stocks.length);

        Toast.show({
          type: 'success',
          text1: t('stockManagement.addStockScreen.success.created'),
          position: 'top',
          visibilityTime: 2000,
          topOffset: 50,
        });

        // Reset form
        setSelectedProducts({});
        setRemarks('');
        setSelectedDate(new Date().toISOString().split('T')[0]);
        if (onSuccess) onSuccess();
      }

      console.log('🎉 ===== SUBMISSION COMPLETED =====');
    } catch (error) {
      console.error('❌ ===== SUBMISSION FAILED =====');
      console.error('Error details:', error);
      console.error('Error response:', error.response?.data);

      const errorMessage = error.response?.data?.message ||
        error.message ||
        t('stockManagement.addStockScreen.error.submit');

      if (showAlert) {
        showAlert('Error', errorMessage, 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.formScroll}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefreshHandler} colors={['#E06C0E']} />
        }
      >
        <DateSelector value={selectedDate} onChange={setSelectedDate} />

        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.label}>{t('stockManagement.addStockScreen.stockRequestType')}</Text>
            <TouchableOpacity onPress={() => setShowInfo(!showInfo)}>
              <Ionicons
                name={showInfo ? "information-circle" : "information-circle-outline"}
                size={22}
                color="#E06C0E"
              />
            </TouchableOpacity>
          </View>

          {showInfo && (
            <View style={styles.infoBox}>
              <View style={styles.infoRow}>
                <Ionicons name="arrow-up-circle" size={16} color="#991b1b" />
                <Text style={styles.infoText}>
                  <Text style={{ fontWeight: '700', color: '#991b1b' }}>{t('stockManagement.stockReturn')}:</Text> {t('stockManagement.addStockScreen.stockReturnInfo')}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="arrow-down-circle" size={16} color="#166534" />
                <Text style={styles.infoText}>
                  <Text style={{ fontWeight: '700', color: '#166534' }}>{t('stockManagement.stockReceive')}:</Text> {t('stockManagement.addStockScreen.stockReceiveInfo')}
                </Text>
              </View>
            </View>
          )}
          <View style={styles.segmentedControl}>
            <TouchableOpacity
              style={[
                styles.segmentBtn,
                stockType === 'IN' && styles.activeSegmentBtnIn,
              ]}
              onPress={() => setStockType('IN')}>
              <View style={styles.segmentContent}>
                <Ionicons
                  name="arrow-down-circle"
                  size={18}
                  color={stockType === 'IN' ? '#166534' : '#666'}
                />
                <Text style={[
                  styles.segmentText,
                  stockType === 'IN' && styles.activeSegmentTextIn
                ]}>
                  {t('stockManagement.stockReturn')}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.segmentBtn,
                stockType === 'OUT' && styles.activeSegmentBtnOut,
              ]}
              onPress={() => setStockType('OUT')}>
              <View style={styles.segmentContent}>
                <Ionicons
                  name="arrow-up-circle"
                  size={18}
                  color={stockType === 'OUT' ? '#991b1b' : '#666'}
                />
                <Text style={[
                  styles.segmentText,
                  stockType === 'OUT' && styles.activeSegmentTextOut
                ]}>
                  {t('stockManagement.stockReceive')}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitle}>
            <Ionicons name="cube" size={18} color="#E06C0E" />
            <Text style={styles.label}>{t('stockManagement.addStockScreen.products')}</Text>
          </View>
        </View>

        {/* Product Dropdown for selecting multiple products */}
        <View style={styles.productCard}>
          <ProductDropdown
            itemId="main"
            selectedProducts={selectedProducts}
            products={products}
            productsLoading={productsLoading}
            onSelect={handleSelectProducts}
            stockType={stockType}
          />
        </View>

        {Object.keys(selectedProducts).length > 0 && (
          <View style={styles.remarksCard}>
            <Text style={styles.label}>{t('stockManagement.addStockScreen.remarks')}</Text>
            <TextInput
              style={styles.remarksInput}
              multiline
              numberOfLines={3}
              value={remarks}
              onChangeText={setRemarks}
              placeholder={t('stockManagement.addStockScreen.remarksPlaceholder')}
              placeholderTextColor="#999"
            />
          </View>
        )}
      </ScrollView>

      <View style={styles.fixedButtonContainer}>
        <TouchableOpacity
          style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}>
          {isSubmitting ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Text style={styles.submitText}>
                {selectedStock ? t('stockManagement.addStockScreen.updateStock') : t('stockManagement.addStockScreen.submitAll')}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {selectedStock && (
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={onCancel}
            disabled={isSubmitting}>
            <Text style={styles.cancelText}>{t('stockManagement.addStockScreen.cancel')}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  formScroll: {
    flex: 1,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 3,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e8e8e8',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoBox: {
    backgroundColor: '#FFF8F0',
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#E06C0E',
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 13,
    color: '#555',
    flex: 1,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    padding: 4,
    marginTop: 12,
    height: 48,
  },
  segmentBtn: {
    flex: 1,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  activeSegmentBtnIn: {
    backgroundColor: '#dcfce7', // Light green bg
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  activeSegmentBtnOut: {
    backgroundColor: '#fee2e2', // Light red bg
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  activeSegmentTextIn: {
    color: '#166534', // Dark green text
    fontWeight: '700',
  },
  activeSegmentTextOut: {
    color: '#991b1b', // Dark red text
    fontWeight: '700',
  },
  label: {
    fontSize: 18,
    color: '#666',
    fontWeight: '600',
  },
  productCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e8e8e8',
  },
  remarksCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e8e8e8',
  },
  remarksInput: {
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    fontSize: 14,
    color: '#333',
    height: 80,
    textAlignVertical: 'top',
    marginTop: 8,
  },
  submitBtn: {
    backgroundColor: '#E06C0E',
    borderRadius: 50,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    shadowColor: '#E06C0E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 18,
  },
  cancelBtn: {
    backgroundColor: '#fff',
    borderRadius: 50,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  cancelText: {
    color: '#666',
    fontWeight: '600',
    fontSize: 16,
  },
  fixedButtonContainer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: 'transparent',
  },
});
