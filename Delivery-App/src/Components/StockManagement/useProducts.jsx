// hooks/useProducts.js
import { useQuery } from '@tanstack/react-query';
import { productService } from '../StockManagement/productService';

export const useProducts = (type = 'all') => {
  const {
    data: products = [],
    isLoading: loading,
    error,
    refetch: fetchProducts,
  } = useQuery({
    queryKey: ['products', type],
    queryFn: async () => {
      const data = type === 'demo'
        ? await productService.getDemoProducts()
        : type === 'excluding-demo'
          ? await productService.getProductsExcludingDemo()
          : await productService.getProducts();
      return data;
    },
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
    gcTime: 1000 * 60 * 10, // Keep in cache for 10 minutes (formerly cacheTime)
    retry: 2, // Retry failed requests 2 times
    retryDelay: 1000, // Wait 1 second between retries
  });

  return {
    products,
    loading,
    error: error?.message || null,
    fetchProducts,
  };
};
