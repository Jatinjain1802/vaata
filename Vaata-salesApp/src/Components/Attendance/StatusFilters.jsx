import React from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

export default function StatusFilters({ statuses, activeStatus, setActiveStatus, setExpandedIndex }) {
  const { t } = useTranslation();
  return (
    <View style={styles.statusFilters}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {statuses.map((status, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.statusBtn, activeStatus === status && styles.activeStatusBtn]}
            onPress={() => {
              setActiveStatus(status);
              setExpandedIndex(null);
            }}>
            <Text style={[styles.statusText, activeStatus === status && styles.activeStatusText]}>
              {t(`attendance.status.${status === 'Half_Day' ? 'halfDay' : status.toLowerCase()}`)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  statusFilters: { flexDirection: 'row', marginBottom: 16 },
  statusBtn: { paddingVertical: 6, paddingHorizontal: 16, borderRadius: 20, borderWidth: 2, borderColor: '#E06C0E', marginRight: 10, marginTop: 5 },
  statusText: { fontSize: 13, color: '#E06C0E' },
  activeStatusBtn: { backgroundColor: '#E06C0E', borderColor: '#E06C0E' },
  activeStatusText: { color: '#fff' },
});
