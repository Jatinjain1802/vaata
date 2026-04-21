// hooks/useDayPlans.js
// Custom hook for day plans with TanStack Query
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API } from '../Config/api';

/**
 * Transform raw API data to UI-friendly format
 */
const transformDayPlanData = (data) => {
    const shops = data.flatMap(plan =>
        (plan.leads || []).map((lead, index) => {
            // Parse lat/lng and validate they are valid numbers
            let lat = null;
            let lng = null;

            // Handle different data types (string, number, null, undefined)
            if (lead.lat != null && lead.lat !== '') {
                const parsedLat = typeof lead.lat === 'string' ? parseFloat(lead.lat) : Number(lead.lat);
                if (!isNaN(parsedLat) && parsedLat >= -90 && parsedLat <= 90) {
                    lat = parsedLat;
                }
            }

            if (lead.lng != null && lead.lng !== '') {
                const parsedLng = typeof lead.lng === 'string' ? parseFloat(lead.lng) : Number(lead.lng);
                if (!isNaN(parsedLng) && parsedLng >= -180 && parsedLng <= 180) {
                    lng = parsedLng;
                }
            }

            // Only include location if both lat and lng are valid numbers
            const hasValidLocation = lat != null && lng != null;

            // Debug log for first shop
            if (index === 0) {
                console.log(`📍 [DAY PLAN] Sample lead data:`, {
                    shop_name: lead.shop_name,
                    raw_lat: lead.lat,
                    raw_lng: lead.lng,
                    parsed_lat: lat,
                    parsed_lng: lng,
                    hasValidLocation
                });
            }

            // Format datetime for display
            const formatDateTime = (dateTimeStr) => {
                if (!dateTimeStr) return null;
                const date = new Date(dateTimeStr);
                return date.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                });
            };

            return {
                shopId: lead.id, // Store the real shop ID for API calls
                id: `${plan.id}-${lead.id}`,
                shopName: lead.shop_name,
                shopOwner: lead.person_name,
                address: lead.address || `${lead.city}, ${lead.state}`,
                contact: lead.phone,
                scheduledTime: '09:00 AM - 06:00 PM', // Default
                visitSequence: index + 1,
                status: lead.visit_status || plan.status, // Use individual visit status if available
                visitId: lead.visitId || null,
                checkInTime: formatDateTime(lead.checkInTime),
                checkOutTime: formatDateTime(lead.checkOutTime),
                distance: '--- km',
                shopType: 'Retail',
                priority: 'Medium',
                crmNotes: plan.remarks,
                assignedBy: plan.created_by,
                visitDuration: '30 min',
                location: hasValidLocation ? {
                    lat: lat,
                    lng: lng,
                } : null,
                vehicleNumber: plan.vehicle_number,
                vehicleType: plan.vehicle_type,
                checkInImage: lead.empSelfiePic ? `${API.SHOP_VISIT_IMAGES}${lead.empSelfiePic}` : null,
            };
        })
    );

    const firstPlan = data[0] || {};
    const meta = {
        vehicleNumber: firstPlan.vehicle_number,
        vehicleType: firstPlan.vehicle_type,
        remarks: firstPlan.remarks,
        id: firstPlan.id,
        status: firstPlan.status,
    };

    return { shops, meta };
};

/**
 * Fetch day plans from API
 */
const fetchDayPlansAPI = async (date) => {
    const employeeId = await AsyncStorage.getItem('userId');
    const token = await AsyncStorage.getItem('authToken');

    if (!employeeId || !token) {
        console.error("No employeeId or token found");
        return { shops: [], meta: {} };
    }

    // Format date to YYYY-MM-DD
    const formattedDate = date.toISOString().split('T')[0];

    const response = await axios.get(
        API.DAY_PLAN_WITH_DETAILS(formattedDate, employeeId),
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    const transformedData = transformDayPlanData(response.data);

    // Debug: Log shops with and without valid locations
    const shopsWithLocation = transformedData.shops.filter(s => s.location != null);
    const shopsWithoutLocation = transformedData.shops.filter(s => s.location == null);
    console.log(`Day Plan: ${transformedData.shops.length} shops total`);
    console.log(`Shops with valid location: ${shopsWithLocation.length}`);
    if (shopsWithoutLocation.length > 0) {
        console.warn(`Shops without valid location: ${shopsWithoutLocation.length}`,
            shopsWithoutLocation.map(s => ({ name: s.shopName, id: s.id })));
    }

    return transformedData;
};

/**
 * Custom hook to fetch and manage day plans
 * Industry-level implementation with TanStack Query
 * 
 * Features:
 * - Automatic caching by date
 * - Smart refetch on focus (only when stale)
 * - Retry logic
 * - Error handling
 * 
 * @param {Date} selectedDate - The date to fetch day plans for
 */
export const useDayPlans = (selectedDate) => {
    const queryClient = useQueryClient();

    // Format date for query key
    const formattedDate = selectedDate.toISOString().split('T')[0];

    // Query key includes the date for per-date caching
    const queryKey = ['dayPlans', formattedDate];

    // Check if future date - to prevent API calls
    const isFutureDate = (() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const selected = new Date(selectedDate);
        selected.setHours(0, 0, 0, 0);
        return selected > today;
    })();

    // Main query hook
    const {
        data = { shops: [], meta: {} },
        isLoading,
        isError,
        error,
        refetch,
        isRefetching,
        isFetching,
        dataUpdatedAt,
    } = useQuery({
        queryKey: queryKey,
        queryFn: () => fetchDayPlansAPI(selectedDate),

        // Prevent API calls for future dates
        enabled: !isFutureDate,

        // Cache configuration - data is fresh for 2 minutes
        staleTime: 1000 * 60 * 2, // 2 minutes
        gcTime: 1000 * 60 * 10, // Keep in cache for 10 minutes

        // Retry configuration
        retry: 2,
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),

        // Refetch configuration - optimized to prevent unnecessary refetches
        refetchOnMount: false, // useFocusEffect handles this intelligently
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,

        // Error handling
        throwOnError: false,

        // Placeholder data
        placeholderData: { shops: [], meta: {} },
    });

    // Smart refetch on focus - only if data is stale or doesn't exist AND not future date
    useFocusEffect(
        useCallback(() => {
            // Skip for future dates
            if (isFutureDate) return;

            // If no data exists, fetch it
            if (!dataUpdatedAt) {
                queryClient.invalidateQueries({
                    queryKey: queryKey,
                    refetchType: 'active'
                });
                return;
            }

            // Check if data is stale (older than 2 minutes)
            const now = Date.now();
            const dataAge = now - dataUpdatedAt;
            const staleTimeMs = 1000 * 60 * 2; // 2 minutes

            if (dataAge > staleTimeMs) {
                console.log(`[DAY PLAN] Data is stale (${Math.round(dataAge / 1000)}s old), refreshing...`);
                queryClient.invalidateQueries({
                    queryKey: queryKey,
                    refetchType: 'active'
                });
            } else {
                console.log(`[DAY PLAN] Using cached data (${Math.round(dataAge / 1000)}s old, still fresh)`);
            }
        }, [queryClient, formattedDate, dataUpdatedAt, isFutureDate])
    );

    /**
     * Manually refresh day plans
     */
    const refreshDayPlans = useCallback(async () => {
        await refetch();
    }, [refetch]);

    /**
     * Force invalidate and refetch day plans
     * Useful after check-in/check-out to refresh the list
     */
    const invalidateAndRefetch = useCallback(() => {
        queryClient.invalidateQueries({ queryKey: queryKey });
    }, [queryClient, formattedDate]);

    /**
     * Invalidate all day plan queries (for all dates)
     * Useful when you need to refresh everything
     */
    const invalidateAllDayPlans = useCallback(() => {
        queryClient.invalidateQueries({ queryKey: ['dayPlans'] });
    }, [queryClient]);

    return {
        dayPlans: data?.shops || [],
        planMeta: data?.meta || {},
        isLoading: isLoading || isFetching,
        isRefetching,
        isError,
        error: error?.message || null,
        refetch: refreshDayPlans,
        invalidateAndRefetch,
        invalidateAllDayPlans,
    };
};

