// Components/StockManagement/useStocks.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { stockService } from './stockService';

export const useStocks = (userId, showAlert) => {
  const queryClient = useQueryClient();
  const queryKey = ['stocks', userId];

  // 1. Fetch Stocks Query
  const {
    data: stocks = [],
    isLoading: loading,
    error: queryError,
    refetch: fetchStocks,
  } = useQuery({
    queryKey: queryKey,
    queryFn: () => stockService.getStocks(userId),
    enabled: !!userId, // Only run if userId exists
    staleTime: 1000 * 60 * 1, // 1 minute stale time
  });

  // 2. Create Stock Mutation
  const createStockMutation = useMutation({
    mutationFn: stockService.createBulkStocks,
    onSuccess: (data) => {
      console.log('✅ useStocks: Stocks created, refreshing list...');
      if (showAlert) showAlert('Success', 'Stocks added successfully', 'success');
      queryClient.invalidateQueries({ queryKey: queryKey });
    },
    onError: (err) => {
      console.error('❌ useStocks: Error creating stocks:', err.message);
      if (showAlert) showAlert('Error', `Failed to add stocks\n${err.message}`, 'error');
    },
  });

  // 3. Update Stock Mutation
  const updateStockMutation = useMutation({
    mutationFn: (payload) => stockService.updateStock(payload.id, payload),
    onSuccess: () => {
      console.log('✅ useStocks: Stock updated, refreshing list...');
      if (showAlert) showAlert('Success', 'Stock updated successfully', 'success');
      queryClient.invalidateQueries({ queryKey: queryKey });
    },
    onError: (err) => {
      console.error('❌ useStocks: Error updating stock:', err.message);
      if (showAlert) showAlert('Error', `Failed to update stock\n${err.message}`, 'error');
    },
  });

  // 4. Delete Stock Mutation
  const deleteStockMutation = useMutation({
    mutationFn: stockService.deleteStock,
    onSuccess: (_, variables, context) => { // onSuccess(data, variables, context)
      console.log('🗑️ useStocks: Stock deleted, refreshing list...');
      queryClient.invalidateQueries({ queryKey: queryKey });
      // Handling the "onSuccessCallback" if it was passed via mutation variables isn't standard in the hook return.
      // We will adapt the component to just rely on query invalidation, or handle callback in the mutate call.
    },
    onError: (err) => {
      console.error('❌ useStocks: Error deleting stock:', err.message);
      if (showAlert) showAlert('Error', `Failed to delete stock\n${err.message}`, 'error');
    }
  });

  // Wrappers to maintain compatibility or simplify component usage
  const createStocks = (payload) => createStockMutation.mutateAsync(payload);

  const updateStock = (payload) => updateStockMutation.mutateAsync(payload);

  const deleteStock = (id, onSuccessCallback) => {
    deleteStockMutation.mutate(id, {
      onSuccess: () => {
        if (onSuccessCallback) onSuccessCallback();
      }
    });
  };

  return {
    stocks,
    loading: loading || createStockMutation.isPending || updateStockMutation.isPending || deleteStockMutation.isPending,
    error: queryError?.message || null,
    fetchStocks,
    createStocks,
    updateStock,
    deleteStock,
    refetchStocks: fetchStocks, // Alias for clarity
  };
};

