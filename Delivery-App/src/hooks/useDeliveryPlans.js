// hooks/useDeliveryPlans.js
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API } from '../Config/api';

/**
 * Transform raw API data to UI-friendly format for Delivery Agent
 */
const transformDeliveryPlanData = (data) => {
    // Each plan has an 'orders' array (added in the updated controller)
    const deliveries = data.flatMap(plan =>
        (plan.orders || []).map((order, index) => {
            return {
                orderId: order.id,
                orderUid: order.order_uid,
                id: `${plan.id}-${order.id}`,
                planId: plan.id,
                shopName: order.customer_name || 'Unknown', // Using the joined customer name
                shopOwner: order.customer_name || 'Unknown',
                address: order.customer_address || order.shipping_address,
                contact: order.customer_phone,
                scheduledTime: '10:00 AM - 05:00 PM', // Default range
                visitSequence: index + 1,
                status: (order.delivery_status === 'Planned' || !order.delivery_status) ? 'Pending' : order.delivery_status,
                orderStatus: order.status,
                paymentStatus: order.payment_status,
                paymentMethod: order.payment_method,
                totalAmount: order.total,
                paidAmount: order.paid_amount || 0,
                balance: Math.max(0, (Number(order.total) || 0) - (Number(order.paid_amount) || 0)),
                items: order.items || [], // Items are included by the orders controller
                crmNotes: plan.remarks,
                assignedBy: plan.agent_name,
                location: order.latitude ? {
                    lat: Number(order.latitude),
                    lng: Number(order.longitude)
                } : null,
                vehicleNumber: plan.vehicle_no,
                vehicleType: plan.vehicle_type,
            };
        })
    );

    const firstPlan = data[0] || {};
    const meta = {
        vehicleNumber: firstPlan.vehicle_no,
        vehicleType: firstPlan.vehicle_type,
        remarks: firstPlan.area_zone, // Using area_zone as a descriptive remark
        id: firstPlan.id,
        status: firstPlan.status,
    };

    return { deliveries, meta };
};

/**
 * Fetch delivery plans from API
 */
const fetchDeliveryPlansAPI = async (date) => {
    const agentId = await AsyncStorage.getItem('userId');
    const token = await AsyncStorage.getItem('authToken');

    if (!agentId || !token) {
        console.error("No agentId or token found");
        return { deliveries: [], meta: {} };
    }

    const formattedDate = date.toISOString().split('T')[0];
    const url = API.DELIVERY_PLAN_GET_ALL(agentId, formattedDate);

    console.log(`[FRONTEND] Fetching Delivery Plans...`);
    console.log(`[FRONTEND] URL: ${url}`);
    console.log(`[FRONTEND] Params: { agentId: ${agentId}, date: ${formattedDate} }`);
    console.log(`[FRONTEND] Auth Token Exists: ${!!token}`);

    const response = await axios.get(
        url,
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    console.log(`[FRONTEND] API Success! Raw Data Length:`, response.data.length);
    console.log(`[FRONTEND] Full Payload:`, JSON.stringify(response.data, null, 2));

    const transformed = transformDeliveryPlanData(response.data);
    console.log(`[FRONTEND] Transformed Deliveries:`, transformed.deliveries.length);
    return transformed;
};

/**
 * Custom hook to fetch and manage delivery plans
 */
export const useDeliveryPlans = (selectedDate) => {
    const queryClient = useQueryClient();
    const formattedDate = selectedDate.toISOString().split('T')[0];
    const queryKey = ['deliveryPlans', formattedDate];

    const {
        data = { deliveries: [], meta: {} },
        isLoading,
        isError,
        error,
        refetch,
        isRefetching,
        isFetching,
        dataUpdatedAt,
    } = useQuery({
        queryKey: queryKey,
        queryFn: () => fetchDeliveryPlansAPI(selectedDate),
        staleTime: 1000 * 60 * 2, // 2 minutes
        placeholderData: { deliveries: [], meta: {} },
    });

    useFocusEffect(
        useCallback(() => {
            if (!dataUpdatedAt) {
                queryClient.invalidateQueries({ queryKey });
                return;
            }

            const now = Date.now();
            if (now - dataUpdatedAt > 1000 * 60 * 2) {
                queryClient.invalidateQueries({ queryKey });
            }
        }, [queryClient, formattedDate, dataUpdatedAt])
    );

    return {
        deliveryPlans: data?.deliveries || [],
        planMeta: data?.meta || {},
        isLoading: isLoading || isFetching,
        isRefetching,
        isError,
        error: error?.message || null,
        refetch,
    };
};
