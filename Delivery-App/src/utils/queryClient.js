// utils/queryClient.js
// Centralized QueryClient instance for cache invalidation
import { QueryClient } from '@tanstack/react-query';

// Create and export QueryClient instance
// This will be used by QueryClientProvider in index.js
// and can be imported by utilities for cache invalidation
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry configuration
      retry: 2, // Retry failed requests 2 times
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
      
      // Cache configuration
      staleTime: 1000 * 30, // Consider data fresh for 30 seconds
      gcTime: 1000 * 60 * 5, // Keep in cache for 5 minutes (formerly cacheTime)
      
      // Refetch configuration
      refetchOnMount: true, // Refetch when component mounts
      refetchOnWindowFocus: false, // Don't refetch on window focus (mobile doesn't have windows)
      refetchOnReconnect: true, // Refetch when network reconnects
      
      // Error handling
      throwOnError: false, // Don't throw errors, handle them gracefully
    },
    mutations: {
      // Retry mutations once
      retry: 1,
      retryDelay: 1000,
    },
  },
});

