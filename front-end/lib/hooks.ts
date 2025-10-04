// ==================== Custom React Hooks ====================
// This file contains TanStack Query hooks for managing server state

// Import TanStack Query hooks for data fetching and mutations
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// Import toast for displaying notifications
import { toast } from "sonner";
// Import API functions and types
import { productsApi, CreateProductRequest, Product } from "./api";

// ==================== useProducts Hook ====================
// Fetches all products from the backend and manages caching
export const useProducts = () => {
  return useQuery({
    // Query key - unique identifier for this query in the cache
    queryKey: ["products"],

    // Query function - fetches data from the API
    queryFn: async () => {
      try {
        // Call API to get all products
        const data = await productsApi.getProducts();
        // Ensure we always return an array (handle unexpected responses)
        return Array.isArray(data) ? data : [];
      } catch {
        // Return empty array on error to prevent crashes
        return [];
      }
    },

    // staleTime - how long cached data is considered fresh (5 minutes)
    // During this time, React Query won't refetch unless explicitly told to
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// ==================== useCreateProduct Hook ====================
// Mutation hook for creating a new product
export const useCreateProduct = () => {
  // Get query client to manipulate cache
  const queryClient = useQueryClient();

  return useMutation({
    // Mutation function - calls the API to create product
    mutationFn: (product: CreateProductRequest) =>
      productsApi.createProduct(product),

    // onSuccess - runs after successful API call
    onSuccess: (data) => {
      // Show success notification
      toast.success("Product created successfully!");

      // === Cache Management ===
      // Invalidate products query - marks it as stale
      // This will trigger a refetch when components using useProducts are rendered
      queryClient.invalidateQueries({ queryKey: ["products"] });

      // === Optimistic Update ===
      // Immediately add new product to cache (before refetch completes)
      // This makes the UI feel faster
      queryClient.setQueryData(["products"], (old: Product[] | undefined) => {
        if (Array.isArray(old)) {
          // Add new product to existing array
          return [...old, data.product];
        }
        // If no existing data, create new array with just this product
        return [data.product];
      });
    },

    // onError - runs if API call fails
    onError: (
      error: Error & { response?: { data?: { message?: string } } }
    ) => {
      // Show error notification with message from backend (if available)
      toast.error(error.response?.data?.message || "Failed to create product");
    },
  });
};

// ==================== useRemoveProduct Hook ====================
// Mutation hook for deleting a product
export const useRemoveProduct = () => {
  // Get query client to manipulate cache
  const queryClient = useQueryClient();

  return useMutation({
    // Mutation function - calls API to delete product by ID
    mutationFn: (productId: string) => productsApi.removeProduct(productId),

    // onSuccess - runs after successful API call
    onSuccess: (data) => {
      // Show success notification
      toast.success("Product removed successfully!");

      // === Cache Management ===
      // Invalidate products query to trigger refetch
      queryClient.invalidateQueries({ queryKey: ["products"] });

      // === Optimistic Update ===
      // Immediately remove product from cache (before refetch completes)
      queryClient.setQueryData(["products"], (old: Product[] | undefined) => {
        if (old) {
          // Filter out the deleted product
          return old.filter(
            (product: Product) => product.id !== data.productId
          );
        }
        return old;
      });
    },

    // onError - runs if API call fails
    onError: (
      error: Error & { response?: { data?: { message?: string } } }
    ) => {
      // Show error notification
      toast.error(error.response?.data?.message || "Failed to remove product");
    },
  });
};
