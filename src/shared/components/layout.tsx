/**
 * Shared responsive layout primitives.
 *
 * These components encode the project's breakpoint strategy so individual
 * pages don't scatter ad-hoc container / padding logic everywhere.
 *
 * Breakpoint strategy (aligned with tailwind.config.ts):
 *   sm  640px   — large phones / small tablets
 *   md  768px   — tablets
 *   lg  1024px  — small desktops / landscape tablets
 *   xl  1280px  — desktops
 *   2xl 1400px  — large desktops
 */

import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

/* ────────────────────────────────────────────────────────────────────────────
 * StorefrontContainer
 *
 * Responsive wrapper for all public storefront pages.
 * Mobile: full width · Tablet: max-w-2xl · Desktop: max-w-3xl
 * Keeps the focused, mobile-first feel while eliminating the "phone in a box"
 * appearance on larger screens.
 * ──────────────────────────────────────────────────────────────────────────── */

interface StorefrontContainerProps extends HTMLAttributes<HTMLDivElement> {
  /** Extra Tailwind classes merged after defaults */
  children: ReactNode;
}

export const StorefrontContainer = forwardRef<HTMLDivElement, StorefrontContainerProps>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-3xl min-h-screen bg-background",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  ),
);
StorefrontContainer.displayName = "StorefrontContainer";

/* ────────────────────────────────────────────────────────────────────────────
 * StorefrontSection
 *
 * Consistent horizontal padding for content inside StorefrontContainer.
 * ──────────────────────────────────────────────────────────────────────────── */

export const StorefrontSection = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("px-4 md:px-6 lg:px-8", className)}
      {...props}
    >
      {children}
    </div>
  ),
);
StorefrontSection.displayName = "StorefrontSection";

/* ────────────────────────────────────────────────────────────────────────────
 * CheckoutContainer
 *
 * Slightly wider than the old max-w-lg for better tablet/desktop usability
 * while still keeping checkout forms comfortably narrow.
 * ──────────────────────────────────────────────────────────────────────────── */

export const CheckoutContainer = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("mx-auto w-full max-w-lg md:max-w-xl", className)}
      {...props}
    >
      {children}
    </div>
  ),
);
CheckoutContainer.displayName = "CheckoutContainer";

/* ────────────────────────────────────────────────────────────────────────────
 * DashboardContentArea
 *
 * Inner content wrapper for dashboard pages. Normalises padding and max-width
 * so individual pages don't need to repeat spacing logic.
 * ──────────────────────────────────────────────────────────────────────────── */

export const DashboardContentArea = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("w-full max-w-7xl mx-auto", className)}
      {...props}
    >
      {children}
    </div>
  ),
);
DashboardContentArea.displayName = "DashboardContentArea";

/* ────────────────────────────────────────────────────────────────────────────
 * FixedBottomBar
 *
 * Reusable fixed footer bar (cart CTA, checkout CTA, etc.) with safe-area
 * handling and consistent max-width.
 * ──────────────────────────────────────────────────────────────────────────── */

interface FixedBottomBarProps extends HTMLAttributes<HTMLDivElement> {
  /** Container max-width variant */
  variant?: "storefront" | "checkout";
}

export const FixedBottomBar = forwardRef<HTMLDivElement, FixedBottomBarProps>(
  ({ className, variant = "storefront", children, ...props }, ref) => {
    const maxW = variant === "checkout" ? "max-w-lg md:max-w-xl" : "max-w-lg md:max-w-2xl lg:max-w-3xl";
    return (
      <div
        ref={ref}
        className={cn(
          "fixed bottom-0 left-0 right-0 z-40 p-4 bg-card/95 backdrop-blur-sm border-t border-border safe-bottom",
          className,
        )}
        style={{ paddingBottom: "calc(16px + env(safe-area-inset-bottom, 0px))" }}
        {...props}
      >
        <div className={cn("mx-auto", maxW)}>{children}</div>
      </div>
    );
  },
);
FixedBottomBar.displayName = "FixedBottomBar";
