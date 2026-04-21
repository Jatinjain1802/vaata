import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/Feather';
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

export default function RecentHistory() {
  const { t } = useTranslation();
  const {
    activities,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
    isFetching,
  } = useActivityLogs();

  const renderItem = ({ item }) => {
    const metadata = parseMetadata(item.metadata);
    return (
      <View style={styles.row}>
        <View style={styles.iconCircle}>
          <Icon name={item.icon || 'edit-2'} size={16} color="#E06C0E" />
        </View>

        <View style={styles.details}>
          <Text style={styles.title} numberOfLines={1}>
            {t(`activities.types.${item.activity_type}`) || item.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            {t(`activities.subtitles.${item.activity_type}`, metadata) || item.subtitle || ''}
          </Text>
        </View>

        <Text style={styles.time}>{item.time || t('activities.justNow')}</Text>
      </View>
    )
  };

  const renderEmpty = () => {
    if (isError) {
      return (
        <View style={styles.emptyContainer}>
          <Icon name="alert-circle" size={48} color="#F44336" />
          <Text style={styles.emptyText}>{t('activities.errorLoading')}</Text>
          <Text style={styles.emptySubtext}>{error || t('common.defaultError')}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => refetch()}
            activeOpacity={0.7}>
            <Icon name="refresh-cw" size={16} color="#E06C0E" />
            <Text style={styles.retryButtonText}>{t('activities.retry')}</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Icon name="inbox" size={48} color="#ccc" />
        <Text style={styles.emptyText}>{t('activities.noActivities')}</Text>
        <Text style={styles.emptySubtext}>{t('activities.noActivitiesSub')}</Text>
      </View>
    );
  };

  // Loading state
  if (isLoading && activities.length === 0) {
    return (
      <View style={[styles.container, styles.centerContainer]}>
        <ActivityIndicator size="large" color="#E06C0E" />
        <Text style={styles.loadingText}>{t('activities.loading')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={activities}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={activities.length === 0 ? styles.emptyListContainer : { paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              // Only refetch if not already fetching/refetching
              if (!isRefetching && !isFetching) {
                refetch();
              }
            }}
            colors={['#E06C0E']}
            tintColor="#E06C0E"
            enabled={!isRefetching && !isFetching} // Disable if already refreshing
          />
        }
        // Show loading indicator at top while refetching
        ListHeaderComponent={
          isRefetching && activities.length > 0 ? (
            <View style={styles.refetchIndicator}>
              <ActivityIndicator size="small" color="#E06C0E" />
              <Text style={styles.refetchText}>{t('activities.refreshing')}</Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  centerContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 18,
  },
  iconCircle: {
    width: 45,
    height: 45,
    borderRadius: 22,
    backgroundColor: '#FFF2E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  details: {
    flex: 1,
  },
  title: {
    fontSize: 16.5,
    fontWeight: '400',
    color: '#000',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
    flexShrink: 1,
  },
  time: {
    fontSize: 12.5,
    color: '#E06C0E',
    marginLeft: 8,
    marginTop: 8,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
  emptyListContainer: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#666',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#FFF2E8',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E06C0E',
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E06C0E',
    marginLeft: 8,
  },
  refetchIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  refetchText: {
    fontSize: 12,
    color: '#E06C0E',
    marginLeft: 8,
  },
});