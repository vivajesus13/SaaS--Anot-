/**
 * StorefrontProviders — Cart + StoreStatus contexts.
 * Only wraps storefront routes to avoid loading cart/store-status
 * logic on dashboard and landing pages.
 */
import React, { Suspense } from "react";
import { CartProvider } from "@/contexts/CartContext";
import { StoreStatusProvider } from "@/modules/storefront/contexts/StoreStatusContext";
import StorefrontSkeleton from "@/modules/storefront/components/StorefrontSkeleton";
import { ModuleBoundary } from "@/shared/components/ModuleBoundary";

export function StorefrontProviders({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <StoreStatusProvider>
        <Suspense fallback={<StorefrontSkeleton />}>
          <ModuleBoundary name="Storefront">
            {children}
          </ModuleBoundary>
        </Suspense>
      </StoreStatusProvider>
    </CartProvider>
  );
}
