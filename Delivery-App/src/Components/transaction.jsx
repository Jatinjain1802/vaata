import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { useActivityLogs } from '../hooks/useActivityLogs';

const parseMetadata = (metadata) => {
  try {
    if (typeof metadata === 'string') {
      return JSON.parse(metadata);
    }
    return metadata || {};
  } catch (error) {
    return {};
  }
};

export default function TransactionHistory() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { activities, isLoading, isError } = useActivityLogs();

  // Show only first 4 activities for home screen preview
  const recentActivities = activities.slice(0, 4);

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{t('activities.title')}</Text>
        <TouchableOpacity onPress={() => navigation.navigate('RecentHistory')}>
          <Text style={styles.seeAll}>{t('activities.seeAll')}</Text>
        </TouchableOpacity>
      </View>

      {/* Loading State */}
      {isLoading && recentActivities.length === 0 && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#E06C0E" />
          <Text style={styles.loadingText}>{t('activities.loading')}</Text>
        </View>
      )}

      {/* Error State */}
      {isError && recentActivities.length === 0 && (
        <View style={styles.emptyContainer}>
          <Icon name="alert-circle" size={24} color="#F44336" />
          <Text style={styles.errorText}>{t('activities.unableToLoad')}</Text>
        </View>
      )}

      {/* Empty State */}
      {!isLoading && !isError && recentActivities.length === 0 && (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconWrapper}>
            <Icon name="inbox" size={30} color="#D0D0D0" />
          </View>
          <Text style={styles.emptyText}>{t('activities.noActivities')}</Text>
          <Text style={styles.emptySubtext}>{t('activities.noActivitiesSub')}</Text>
        </View>
      )}

      {/* Activity List - Show only 4 items */}
      {recentActivities.map((item, index) => {
        const metadata = parseMetadata(item.metadata);

        const CardContent = (
          <View style={styles.row}>
            <View style={styles.iconCircle}>
              <Icon name={item.icon || 'edit-2'} size={18} color="#E06C0E" />
            </View>

            <View style={styles.details}>
              <Text style={styles.mainText} numberOfLines={1}>
                {t(`activities.types.${item.activity_type}`) || item.title}
              </Text>
              <Text style={styles.subText} numberOfLines={2}>
                {t(`activities.subtitles.${item.activity_type}`, metadata) || item.subtitle || ''}
              </Text>
            </View>

            <Text style={styles.time}>{item.time || t('activities.justNow')}</Text>
          </View>
        );

        return (
          <View key={item.id}>
            {CardContent}

            {/* Divider */}
            {index !== recentActivities.length - 1 && (
              <View style={styles.divider} />
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 0,
    padding: 25,
    paddingBottom: 50,
    backgroundColor: '#fefefe', 
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#222',
  },
  seeAll: {
    fontSize: 14,
    fontWeight: '500',
    color: '#E06C0E',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFF2E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  details: {
    flex: 1,
  },
  mainText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
    marginBottom: 4,
  },
  subText: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
    flexShrink: 1,
  },
  time: {
    fontSize: 13,
    color: '#E06C0E',
    marginLeft: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#eee',
    marginTop: -10,
    marginBottom: 10,
    marginLeft: 60,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 30,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  emptyIconWrapper: {
    width: 65,
    height: 65,
    borderRadius: 40,
    backgroundColor: '#F8F8F8',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666666',
    marginTop: 4,
  },
  emptySubtext: {
    fontSize: 13,
    color: '#999999',
    marginTop: 6,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    color: '#F44336',
    marginTop: 8,
  },
});
