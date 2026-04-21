// components/StockManagement/TabSwitcher.js
import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

import { useTranslation } from 'react-i18next';

export default function TabSwitcher({ activeTab, onTabChange }) {
  const { t } = useTranslation();
  const indicatorAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(indicatorAnim, {
      toValue: activeTab === 'Stock List' ? 0 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [activeTab]);

  const tabs = [
    { id: 'Stock List', label: t('stockManagement.stockList'), icon: 'list' },
    { id: 'Add Stock', label: t('stockManagement.addStock'), icon: 'add-circle' },
  ];

  return (
    <>
      <View style={styles.toggleRow}>
        {tabs.map(tab => (
          <TouchableOpacity
            key={tab.id}
            style={styles.toggleTab}
            onPress={() => onTabChange(tab.id)}>
            <Text
              style={[
                styles.toggleText,
                activeTab === tab.id && styles.activeToggleText,
              ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.indicatorContainer}>
        <Animated.View
          style={[
            styles.indicator,
            {
              transform: [
                {
                  translateX: indicatorAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 200],
                  }),
                },
              ],
            },
          ]}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    position: 'relative',
  },
  toggleTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  toggleText: {
    fontSize: 14,
    color: '#aaa',
    fontWeight: '600',
  },
  activeToggleText: {
    color: 'black',
  },
  indicatorContainer: {
    flexDirection: 'row',
    width: '100%',
    height: 2,
    marginBottom: 20,
  },
  indicator: {
    width: '50%',
    height: 2,
    backgroundColor: '#E06C0E',
  },
});
