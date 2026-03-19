// Hook to prefetch category data AND images in the background for instant navigation
import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { preloadImages } from "@/shared/lib/imageCache";
import type { Category } from "./useStorefrontData";
import {
  fetchPizzaSizes,
  fetchBeverageTypes,
  fetchStandardSizes,
  fetchStandardItems,
  fetchStandardItemPrices,
  fetchCategorySettings,
} from "@/modules/storefront/api";

interface PrefetchParams {
  categories: Category[];
  storeId: string | undefined;
}

export function useStorefrontPrefetch({ categories, storeId }: PrefetchParams) {
  const queryClient = useQueryClient();
  const prefetchedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!storeId || categories.length === 0) return;

    // Prefetch all category data in background with low priority
    const prefetchAll = async () => {
      for (const category of categories) {
        // Skip already prefetched categories
        if (prefetchedRef.current.has(category.id)) continue;
        prefetchedRef.current.add(category.id);

        const categoryType = category.category_type;

        // Use requestIdleCallback for low-priority prefetching (or setTimeout fallback)
        const scheduleTask = (fn: () => void) => {
          if ("requestIdleCallback" in window) {
            (window as any).requestIdleCallback(fn, { timeout: 3000 });
          } else {
            setTimeout(fn, 100);
          }
        };

        if (categoryType === "pizza") {
          scheduleTask(async () => {
            const sizes = await queryClient.fetchQuery({
              queryKey: ["pizza-sizes", category.id],
              queryFn: () => fetchPizzaSizes(category.id),
              staleTime: 5 * 60 * 1000,
            });
            if (sizes && sizes.length > 0) {
              const imageUrls = sizes.map((s: any) => s.image_url).filter(Boolean);
              preloadImages(imageUrls);
            }
          });
        } else if (categoryType === "beverages") {
          scheduleTask(async () => {
            const types = await queryClient.fetchQuery({
              queryKey: ["beverage-types", category.id],
              queryFn: () => fetchBeverageTypes(category.id),
              staleTime: 2 * 60 * 1000,
            });
            if (types && types.length > 0) {
              const imageUrls = types.map((t: any) => t.image_url).filter(Boolean);
              preloadImages(imageUrls);
            }
          });
        } else if (categoryType === "standard") {
          scheduleTask(async () => {
            // Prefetch settings
            queryClient.prefetchQuery({
              queryKey: ["category-settings", category.id],
              queryFn: () => fetchCategorySettings(category.id),
              staleTime: 5 * 60 * 1000,
            });

            // Prefetch sizes and their images
            const sizes = await queryClient.fetchQuery({
              queryKey: ["standard-sizes", category.id],
              queryFn: () => fetchStandardSizes(category.id),
              staleTime: 5 * 60 * 1000,
            });
            if (sizes && sizes.length > 0) {
              const sizeImageUrls = sizes.map((s: any) => s.image_url).filter(Boolean);
              preloadImages(sizeImageUrls);
            }

            // Prefetch items and their images + prices
            const items = await queryClient.fetchQuery({
              queryKey: ["standard-items", category.id],
              queryFn: () => fetchStandardItems(category.id),
              staleTime: 5 * 60 * 1000,
            });

            if (items && items.length > 0) {
              const itemImageUrls = items.map((i: any) => i.image_url).filter(Boolean);
              preloadImages(itemImageUrls);

              const itemIds = items.map((i: any) => i.id);
              queryClient.prefetchQuery({
                queryKey: ["standard-item-prices", category.id],
                queryFn: () => fetchStandardItemPrices(itemIds),
                staleTime: 5 * 60 * 1000,
              });
            }
          });
        }
      }
    };

    // Start prefetching after a small delay to not block initial render
    const timeoutId = setTimeout(prefetchAll, 300);

    return () => clearTimeout(timeoutId);
  }, [categories, storeId, queryClient]);
}
