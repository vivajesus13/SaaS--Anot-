/**
 * DashboardLayout — Composition shell for the admin dashboard.
 * 
 * All logic is delegated to focused hooks:
 * - useDashboardStore: store + subscription loading
 * - useDashboardAuth: auth redirects, route access, logout
 * - useDashboardRealtime: real-time store updates
 * - useDashboardKeyboardShortcuts: keyboard shortcuts
 * - useStoreStatusToggle: open/close store logic
 * - useStockNotifications: stock alerts
 * - usePendingOrdersCount: pending orders badge
 */
import { useState, Suspense, useEffect } from "react";
import { Outlet, useLocation, Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import AdminSidebar from "@/modules/admin/components/AdminSidebar";
import { PageTransition } from "@/modules/admin/components/PageTransition";
import { FixedQuickActions } from "@/modules/admin/components/FixedQuickActions";
import { DashboardBottomNav } from "@/modules/admin/components/DashboardBottomNav";
import { MobileMoreDrawer } from "@/modules/admin/components/MobileMoreDrawer";
import { SubscriptionBlockOverlay } from "@/modules/admin/components/SubscriptionBlockOverlay";
import MobilePreviewFrame from "@/modules/admin/components/MobilePreviewFrame";
import { preloadDashboardRoutes } from "@/shared/lib/navigationConfig";
import { useStockNotifications } from "@/modules/orders/hooks/useStockNotifications";
import { usePendingOrdersCount } from "@/modules/orders/hooks/usePendingOrdersCount";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { useDashboardStore } from "@/modules/dashboard/hooks/useDashboardStore";
import { useDashboardAuth } from "@/modules/dashboard/hooks/useDashboardAuth";
import { useDashboardRealtime } from "@/modules/dashboard/hooks/useDashboardRealtime";
import { useDashboardKeyboardShortcuts } from "@/modules/dashboard/hooks/useDashboardKeyboardShortcuts";
import { useStoreStatusToggle } from "@/modules/dashboard/hooks/useStoreStatusToggle";
import { isTrialExpired as billingIsTrialExpired, isSubscriptionInactive as billingIsSubscriptionInactive } from "@/modules/billing";
import { ModuleBoundary } from "@/shared/components/ModuleBoundary";

export default function DashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();

  // ===== Data loading =====
  const { data, isLoading } = useDashboardStore();
  const store = data?.store ?? null;
  const subscription = data?.subscription ?? null;

  // ===== Auth gate & route access =====
  const { isStaffLoggedIn, isSuperAdmin, staffLoading, handleLogout } = useDashboardAuth({
    store,
    loading: isLoading,
  });

  // ===== Store status toggle =====
  const {
    showCloseStoreDialog, setShowCloseStoreDialog,
    handleToggleStoreStatus, confirmCloseStore,
    updateStoreInCache, refreshStore,
  } = useStoreStatusToggle(store);

  // ===== Real-time, shortcuts, notifications =====
  useDashboardRealtime(store?.id);
  useDashboardKeyboardShortcuts();
  useStockNotifications({ storeId: store?.id ?? null });
  const pendingOrdersCount = usePendingOrdersCount(store?.id ?? null);

  // ===== UI state =====
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [sidebarColorPreview, setSidebarColorPreview] = useState<string | null>(null);

  // Preload routes once
  useEffect(() => { preloadDashboardRoutes(); }, []);

  // ===== Loading state =====
  if (isLoading || staffLoading) {
    return <DashboardSkeleton />;
  }

  const trialExpired = billingIsTrialExpired(subscription?.status, subscription?.trial_ends_at);
  const subscriptionInactive = billingIsSubscriptionInactive(subscription?.status, subscription?.trial_ends_at);
  const isOnSubscriptionPage = location.pathname === "/dashboard/subscription";

  if (subscriptionInactive && !isOnSubscriptionPage && !isStaffLoggedIn && !isSuperAdmin) {
    return (
      <SubscriptionBlockOverlay
        isTrialExpired={trialExpired}
        onGoToSubscription={() => navigate("/dashboard/subscription")}
        onLogout={handleLogout}
      />
    );
  }

  const showMobileNav = isMobile;

  return (
    <SidebarProvider defaultOpen>
      <div className={cn("h-screen flex w-full overflow-hidden", showMobileNav && "pb-16")}>
        {/* Sidebar - hidden on mobile */}
        {!isMobile && (
          <AdminSidebar
            store={sidebarColorPreview ? { ...store!, sidebar_color: sidebarColorPreview } : store}
            pendingOrdersCount={pendingOrdersCount}
            onLogout={handleLogout}
            onToggleStoreStatus={handleToggleStoreStatus}
            onPreviewClick={() => setShowMobilePreview(prev => !prev)}
          />
        )}

        {/* Close store confirmation */}
        <AlertDialog open={showCloseStoreDialog} onOpenChange={setShowCloseStoreDialog}>
          <AlertDialogContent className="max-w-sm">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-base">Fechar a loja?</AlertDialogTitle>
              <AlertDialogDescription className="text-xs">
                Ao fechar a loja, os clientes não poderão fazer novos pedidos até que você abra novamente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="h-8 text-xs">Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmCloseStore}
                className="h-8 text-xs bg-destructive hover:bg-destructive/90"
              >
                Fechar loja
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Main Content */}
        <SidebarInset className="overflow-y-auto overflow-x-hidden">
          {!isStaffLoggedIn && (
            <FixedQuickActions
              store={store}
              onStoreUpdate={(updates) => updateStoreInCache(updates)}
            />
          )}

          <div className={cn(
            "md:p-5 p-3",
            showMobileNav ? "pt-2 pb-24" : "pt-3",
          )}>
            {/* Subscription Warning */}
            {subscriptionInactive && location.pathname !== "/dashboard/subscription" && (
              <div className="mb-4 p-2.5 bg-destructive/10 border border-destructive/20 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-destructive text-[13px]">
                    {trialExpired ? "Período de teste expirou" : "Assinatura inativa"}
                  </p>
                  <p className="text-xs text-muted-foreground">Renove para continuar usando</p>
                </div>
                <Button asChild size="sm" variant="destructive" className="h-7 text-xs">
                  <Link to="/dashboard/subscription">Renovar</Link>
                </Button>
              </div>
            )}

            {/* Page Content */}
            <PageTransition key={location.pathname}>
              <Suspense fallback={<div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
                <ModuleBoundary name="DashboardPage">
                  <Outlet context={{ store, subscription, refreshStore, setSidebarColorPreview }} />
                </ModuleBoundary>
              </Suspense>
            </PageTransition>
          </div>
        </SidebarInset>

        {/* Mobile Bottom Navigation */}
        {showMobileNav && (
          <DashboardBottomNav
            isStoreOpen={store?.is_open_override ?? false}
            pendingOrdersCount={pendingOrdersCount}
            sidebarColor={store?.sidebar_color ?? null}
            onMoreClick={() => setSidebarOpen(true)}
          />
        )}

        {/* Mobile More Drawer */}
        <MobileMoreDrawer
          open={sidebarOpen && isMobile}
          onClose={() => setSidebarOpen(false)}
          store={store}
          onLogout={handleLogout}
        />
      </div>

      {/* Floating Draggable Mobile Preview */}
      {showMobilePreview && store?.slug && (
        <MobilePreviewFrame
          slug={store.slug}
          onClose={() => setShowMobilePreview(false)}
        />
      )}
    </SidebarProvider>
  );
}

// ===== Skeleton (extracted for readability) =====
function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-background flex">
      <div className="hidden md:block w-[16rem] border-r p-4 space-y-3">
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-6 w-3/4 rounded" />
        <Skeleton className="h-6 w-1/2 rounded" />
        <Skeleton className="h-6 w-2/3 rounded" />
      </div>
      <div className="flex-1 p-4 md:p-5 space-y-4">
        <Skeleton className="h-5 w-40 mb-1" />
        <Skeleton className="h-3 w-60 mb-4" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl md:block hidden" />
          <Skeleton className="h-24 rounded-xl md:block hidden" />
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    </div>
  );
}
