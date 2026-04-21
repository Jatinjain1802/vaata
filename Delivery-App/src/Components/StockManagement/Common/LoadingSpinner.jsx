// components/StockManagement/Common/LoadingSpinner.js
import React from 'react';
import {View, ActivityIndicator, Text, StyleSheet} from 'react-native';

export default function LoadingSpinner({message = 'Loading...'}) {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#E06C0E" />
      <Text style={styles.loadingText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    marginTop: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#777',
    marginTop: 12,
    fontSize: 14,
  },
});
