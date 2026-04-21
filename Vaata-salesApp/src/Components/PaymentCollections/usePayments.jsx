// Components/PaymentCollections/usePayments.jsx
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAllPaymentRequests, createPaymentRequest, getPaymentProofUrl } from '../../services/paymentService';

export const usePayments = (filters = {}) => {
  const queryClient = useQueryClient();
  const queryKey = ['payments', 'requests', { ...filters, page: undefined }]; // Exclude page from queryKey for infinite query

  const {
    data,
    isLoading: requestsLoading,
    isFetching,
    isFetchingNextPage,
    error: requestsError,
    fetchNextPage,
    hasNextPage,
    refetch: fetchPaymentRequests,
  } = useInfiniteQuery({
    queryKey,
    queryFn: async ({ pageParam = 1, signal }) => {
      const response = await getAllPaymentRequests({ ...filters, page: pageParam }, signal);

      const items = response?.data || [];
      const pagination = response?.pagination || {};

      return {
        items: items.map(request => ({
          id: request.id?.toString(),
          request_id: request.id,
          order_id: request.order_id,
          customer_id: request.customer_id,
          customerName: request.customer_name || 'N/A',
          invoiceNumber: request.order_id ? `ORD-${request.order_id}` : 'N/A',
          amount: parseFloat(request.amount) || 0,
          paymentMethod: request.payment_method?.toLowerCase() || 'cash',
          status: request.status?.toLowerCase() || 'pending',
          payment_date: request.payment_date,
          notes: request.notes || '',
          payment_proof: request.payment_proof ? getPaymentProofUrl(request.payment_proof) : null,
          collected_by_name: request.collected_by_name,
          collected_by_id: request.collected_by_id,
          rejection_reason: request.rejection_reason,
          created_at: request.created_at,
          updated_at: request.updated_at,
        })),
        pagination: pagination,
        nextPage: pageParam < pagination.totalPages ? pageParam + 1 : undefined,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialPageParam: 1,
    staleTime: 1000 * 60, // 1 minute
  });

  const createRequestMutation = useMutation({
    mutationFn: createPaymentRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
  });

  const allPayments = data?.pages.flatMap(page => page.items) || [];
  const totalCount = data?.pages[0]?.pagination?.total || 0;

  return {
    allPayments,
    totalCount,
    pagination: data?.pages[data.pages.length - 1]?.pagination,
    loading: requestsLoading,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    error: requestsError?.message || null,
    fetchNextPage,
    refetch: fetchPaymentRequests,
    createPaymentRequest: (data) => createRequestMutation.mutateAsync(data),
    submitting: createRequestMutation.isPending,
  };
};

