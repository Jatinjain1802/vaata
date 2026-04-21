import React, { useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
} from 'react-native';

export default function ToggleRecords({ toggleRecord, setToggleRecord }) {
  const { t } = useTranslation();
  // We only animate between Calendar and ListView
  const isToggleView = toggleRecord === 'Calender_View' || toggleRecord === 'List_View';

  const bgAnim = useRef(new Animated.Value(toggleRecord === 'Calender_View' ? 0 : 1)).current;

  useEffect(() => {
    if (isToggleView) {
      Animated.timing(bgAnim, {
        toValue: toggleRecord === 'Calender_View' ? 0 : 1,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }
  }, [toggleRecord, isToggleView]);

  // Use percentage-based interpolation for reliable animation
  const translateX = bgAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {/* Left Side: Calendar / List Toggle */}
        <View style={styles.toggleWrapper}>
          <View style={styles.toggleRow}>
            <View style={styles.indicatorContainer}>
              <Animated.View
                style={[
                  styles.backgroundHighlight,
                  {
                    transform: [{ translateX }],
                    opacity: isToggleView ? 1 : 0
                  }
                ]}
              />
            </View>

            <TouchableOpacity
              style={styles.toggleTab}
              onPress={() => setToggleRecord('Calender_View')}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  styles.toggleText,
                  toggleRecord === 'Calender_View' && styles.activeToggleText
                ]}>
                {t('attendance.calendarView')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.toggleTab}
              onPress={() => setToggleRecord('List_View')}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  styles.toggleText,
                  toggleRecord === 'List_View' && styles.activeToggleText
                ]}>
                {t('attendance.listView')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Right Side: Leave History Button */}
        <TouchableOpacity
          style={[
            styles.leaveHistoryBtn,
            toggleRecord === 'Leave_History' && styles.activeLeaveHistoryBtn
          ]}
          onPress={() => setToggleRecord('Leave_History')}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              styles.leaveHistoryText,
              toggleRecord === 'Leave_History' && styles.activeLeaveHistoryText
            ]}>
            {t('attendance.leaveHistoryLabel')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  toggleWrapper: {
    flex: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderRadius: 30,
    overflow: 'hidden',
    position: 'relative',
    height: 40,
  },
  indicatorContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  backgroundHighlight: {
    width: '50%',
    height: '100%',
    backgroundColor: '#676767ff',
    borderRadius: 30,
    position: 'absolute',
    left: 0,
    top: 0,
  },
  toggleTab: {
    flex: 1,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  toggleText: {
    fontSize: 12, // Reduced from 13
    color: '#666',
    fontWeight: '600',
    textAlign: 'center',
  },
  activeToggleText: {
    color: '#fff',
  },

  // Independent Leave History Button Styles
  leaveHistoryBtn: {
    paddingHorizontal: 12,
    minHeight: 40,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E06C0E',
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    maxWidth: '45%', // Prevent it from taking too much space
  },
  activeLeaveHistoryBtn: {
    backgroundColor: '#E06C0E',
  },
  leaveHistoryText: {
    fontSize: 12, // Reduced from 13
    fontWeight: '600',
    color: '#E06C0E',
    textAlign: 'center',
  },
  activeLeaveHistoryText: {
    color: '#fff',
  },
});
