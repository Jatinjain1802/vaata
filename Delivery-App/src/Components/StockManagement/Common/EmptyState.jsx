// components/StockManagement/Common/EmptyState.js
import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

export default function EmptyState({
  icon,
  title,
  subtitle,
  showButton,
  buttonText,
  onButtonPress,
}) {
  return (
    <View style={styles.emptyContainer}>
      <Ionicons name={icon} size={80} color="#ddd" />
      <Text style={styles.emptyText}>{title}</Text>
      <Text style={styles.emptySubtext}>{subtitle}</Text>
      {showButton && (
        <TouchableOpacity style={styles.addFirstButton} onPress={onButtonPress}>
          <Ionicons name="add-circle" size={20} color="#fff" />
          <Text style={styles.addFirstButtonText}>{buttonText}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyContainer: {
    alignItems: 'center',
    marginTop: 60,
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 18,
    color: '#999',
    marginTop: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#bbb',
    marginTop: 8,
    textAlign: 'center',
  },
  addFirstButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E06C0E',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    marginTop: 24,
    // elevation: 3,
  },
  addFirstButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
    marginLeft: 8,
  },
});
