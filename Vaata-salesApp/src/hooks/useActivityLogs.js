// hooks/useActivityLogs.js
// Custom hook for activity logs with TanStack Query
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchMyActivityLogs } from '../services/activityLogsService';

/**
 * Custom hook to fetch and manage activity logs
 * Industry-level implementation with TanStack Query
 * 
 * Features:
 * - Automatic caching
 * - Refetch on focus
 * - Retry logic
 * - Error handling
 * - Optimistic updates
 */
export const useActivityLogs = () => {
  const queryClient = useQueryClient();

  // Query key for activity logs
  const queryKey = ['activityLogs', 'my'];

  // Main query hook
  const {
    data: activities = [],
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
    isFetching,
    dataUpdatedAt,
  } = useQuery({
    queryKey: queryKey,
    queryFn: async () => {
      // Check if user is authenticated
      const authToken = await AsyncStorage.getItem('authToken');
      if (!authToken) {
        return [];
      }
      return await fetchMyActivityLogs();
    },
    // Cache configuration
    staleTime: 1000 * 60 * 2, // Consider data fresh for 2 minutes (increased to reduce API calls)
    gcTime: 1000 * 60 * 10, // Keep in cache for 10 minutes (increased from 5 minutes)

    // Retry configuration
    retry: 2, // Retry failed requests 2 times
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff

    // Refetch configuration - Optimized to prevent unnecessary refetches
    refetchOnMount: false, // Don't auto-refetch on mount, useFocusEffect handles it intelligently
    refetchOnWindowFocus: false, // Don't refetch on window focus (mobile doesn't have windows)
    refetchOnReconnect: false, // Don't auto-refetch on reconnect, let user manually refresh if needed

    // Error handling
    throwOnError: false, // Don't throw errors, handle them gracefully

    // Placeholder data
    placeholderData: [], // Show empty array while loading
  });

  // Refetch when screen comes into focus (React Navigation)
  // Only refetch if data is stale (older than staleTime) OR if no data exists
  useFocusEffect(
    useCallback(() => {
      // Only proceed if we have a valid dataUpdatedAt timestamp
      if (!dataUpdatedAt) {
        // No data exists, fetch it
        queryClient.invalidateQueries({
          queryKey: queryKey,
          refetchType: 'active'
        });
        return;
      }

      // Check if data is stale
      const now = Date.now();
      const dataAge = now - dataUpdatedAt;
      const staleTimeMs = 1000 * 60 * 2; // 2 minutes - increased to reduce unnecessary calls

      // Only invalidate if data is actually stale (older than 2 minutes)
      if (dataAge > staleTimeMs) {
        queryClient.invalidateQueries({
          queryKey: queryKey,
          refetchType: 'active' // Only refetch active queries
        });
      }
      // If data is fresh (less than 2 minutes old), do nothing - use cached data
    }, [queryClient, queryKey, dataUpdatedAt])
  );

  /**
   * Manually refresh activity logs
   */
  const refreshActivities = useCallback(async () => {
    await refetch();
  }, [refetch]);

  /**
   * Invalidate and refetch activity logs
   * Useful after creating a new activity
   */
  const invalidateAndRefetch = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKey });
  }, [queryClient, queryKey]);

  return {
    activities,
    isLoading,
    isError,
    error: error?.message || null,
    refetch: refreshActivities,
    isRefetching,
    isFetching,
    invalidateAndRefetch,
  };
};

