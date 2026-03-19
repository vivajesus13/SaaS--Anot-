/**
 * Dashboard API layer — centralizes Supabase queries for the admin dashboard.
 */
import { supabase } from "@/integrations/supabase/client";

// ============================================
// Dashboard home stats (via RPCs)
// ============================================

export async function fetchDashboardStats(storeId: string) {
  const [statsResult, recentResult, topResult] = await Promise.all([
    supabase.rpc("get_dashboard_stats", { p_store_id: storeId }),
    supabase.rpc("get_recent_orders", { p_store_id: storeId, p_limit: 5 }),
    supabase.rpc("get_top_products", { p_store_id: storeId, p_days: 30, p_limit: 5 }),
  ]);

  const s = (statsResult.data || {}) as Record<string, any>;

  return {
    stats: {
      todayOrders: s.today_orders || 0,
      todayRevenue: s.today_revenue || 0,
      totalProducts: s.total_products || 0,
      pendingOrders: s.pending_orders || 0,
      yesterdayOrders: s.yesterday_orders || 0,
      yesterdayRevenue: s.yesterday_revenue || 0,
    },
    recentOrders: (recentResult.data || []) as Array<{
      id: string;
      order_number: number;
      customer_name: string;
      total: number;
      status: string;
      created_at: string;
    }>,
    topProducts: ((topResult.data || []) as any[]).map((p: any) => ({
      name: p.product_name,
      quantity: Number(p.total_quantity),
      revenue: Number(p.total_revenue),
    })),
  };
}

// ============================================
// Store + subscription (used by useDashboardStore)
// ============================================

const STORE_SELECT = "id, name, slug, logo_url, onboarding_completed, use_comanda_mode, sidebar_color, is_open_override, printnode_auto_print, printnode_printer_id, printnode_max_retries, printer_width, address, whatsapp, phone, print_footer_message" as const;

export async function fetchDashboardStoreData(storeId: string) {
  const [storeRes, subRes] = await Promise.all([
    supabase.from("stores").select(STORE_SELECT).eq("id", storeId).maybeSingle(),
    supabase.from("subscriptions").select("status, trial_ends_at, created_at").eq("store_id", storeId).maybeSingle(),
  ]);

  return {
    store: storeRes.data,
    subscription: subRes.data,
    storeId,
  };
}

// ============================================
// Realtime
// ============================================

export function subscribeToDashboardOrders(storeId: string, onChange: () => void) {
  const channel = supabase
    .channel("dashboard-orders-rq")
    .on("postgres_changes", {
      event: "*", schema: "public", table: "orders",
      filter: `store_id=eq.${storeId}`
    }, onChange)
    .subscribe();
  return channel;
}

export function removeChannel(channel: ReturnType<typeof supabase.channel>) {
  supabase.removeChannel(channel);
}
