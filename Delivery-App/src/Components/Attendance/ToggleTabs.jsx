import React, { useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

export default function ToggleTabs({ toggleTab, setToggleTab }) {
  const { t } = useTranslation();
  const indicatorAnim = useRef(new Animated.Value(toggleTab === 'Summary' ? 0 : 1)).current;

  useEffect(() => {
    Animated.timing(indicatorAnim, {
      toValue: toggleTab === 'Summary' ? 0 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [toggleTab]);

  const translateX = indicatorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <>
      <View style={styles.toggleRow}>
        <TouchableOpacity style={styles.toggleTab} onPress={() => setToggleTab('Summary')}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.toggleText, toggleTab === 'Summary' && styles.activeToggleText]}>
            {t('attendance.summary')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.toggleTab} onPress={() => setToggleTab('Records')}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.toggleText, toggleTab === 'Records' && styles.activeToggleText]}>
            {t('attendance.records')}
          </Text>
        </TouchableOpacity>
      </View>
      <View style={styles.indicatorContainer}>
        <Animated.View style={[styles.indicator, { transform: [{ translateX }] }]} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  toggleRow: { flexDirection: 'row', justifyContent: 'space-around', position: 'relative' },
  toggleTab: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  toggleText: { fontSize: 14, color: '#aaa', fontWeight: '600' },
  activeToggleText: { color: 'black' },
  indicatorContainer: { flexDirection: 'row', width: '100%', height: 2, marginBottom: 20 },
  indicator: { width: '50%', height: 2, backgroundColor: '#E06C0E' },
});
