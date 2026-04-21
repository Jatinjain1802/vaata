// components/StockManagement/AddStock/ProductItem.js
import React from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import ProductDropdown from './ProductDropdown';

export default function ProductItem({
  item,
  index,
  products,
  productsLoading,
  canRemove,
  onUpdate,
  onRemove,
  onSelectProduct,
}) {
  return (
    <View style={styles.productItemCard}>
      <View style={styles.productItemHeader}>
        <Text style={styles.productItemNumber}>
          <Ionicons name="pricetag" size={14} color="#E06C0E" /> Item{' '}
          {index + 1}
        </Text>
        {canRemove && (
          <TouchableOpacity
            onPress={() => onRemove(item.id)}
            style={styles.removeButton}>
            <Ionicons name="close-circle" size={22} color="#d32f2f" />
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.label}>Product Name*</Text>
      <ProductDropdown
        itemId={item.id}
        selectedProductName={item.product_name}
        products={products}
        productsLoading={productsLoading}
        onSelect={onSelectProduct}
      />

      <Text style={styles.label}>Remarks (Optional)</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        multiline
        numberOfLines={3}
        value={item.remarks}
        onChangeText={text => onUpdate(item.id, 'remarks', text)}
        placeholder="Add any additional notes..."
        placeholderTextColor="#999"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  productItemCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e8e8e8',
    // elevation: 2,
  },
  productItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  productItemNumber: {
    fontSize: 15,
    fontWeight: '700',
    color: '#E06C0E',
  },
  removeButton: {
    padding: 4,
  },
  label: {
    fontSize: 13,
    color: '#666',
    marginTop: 12,
    marginBottom: 6,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    fontSize: 14,
    color: '#333',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
});
