/**
 * Orders API layer — centralizes Supabase queries for the orders domain.
 */
import { supabase } from "@/integrations/supabase/client";

// ============================================
// Queries
// ============================================

const PAGE_SIZE = 50;

interface OrdersQueryParams {
  storeId: string;
  startDate: string;
  endDate: string;
  page: number;
}

export async function fetchOrdersPage({ storeId, startDate, endDate, page }: OrdersQueryParams) {
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const { data, error, count } = await supabase
    .from("orders")
    .select("*", { count: "exact" })
    .eq("store_id", storeId)
    .gte("created_at", startDate)
    .lte("created_at", endDate)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) throw error;
  return { orders: data || [], totalCount: count || 0 };
}

export async function fetchPendingOrdersCount(storeId: string) {
  const { count } = await supabase
    .from("orders")
    .select("*", { count: "exact", head: true })
    .eq("store_id", storeId)
    .in("status", ["pending", "confirmed", "preparing"]);
  return count || 0;
}

export async function deleteOrder(orderId: string) {
  const { error } = await supabase.from("orders").delete().eq("id", orderId);
  if (error) throw error;
}

// ============================================
// Mutations via Edge Functions
// ============================================

export async function updateOrderStatus(orderId: string, newStatus: string) {
  const { data, error } = await supabase.functions.invoke("atualizar_status_pedido", {
    body: { pedido_id: orderId, novo_status: newStatus },
  });
  if (error) throw error;
  if (!data?.success) throw new Error(data?.error || "Erro ao atualizar status");
  return data;
}

// ============================================
// Realtime
// ============================================

export function subscribeToOrders(storeId: string, onChange: (payload: any) => void) {
  const channel = supabase
    .channel("orders-changes-rq")
    .on("postgres_changes", {
      event: "*", schema: "public", table: "orders",
      filter: `store_id=eq.${storeId}`
    }, onChange)
    .subscribe();
  return channel;
}

export function subscribeToPendingOrders(storeId: string, onChange: () => void) {
  const channel = supabase
    .channel("pending-orders-count")
    .on("postgres_changes", {
      event: "*", schema: "public", table: "orders",
      filter: `store_id=eq.${storeId}`,
    }, onChange)
    .subscribe();
  return channel;
}

export function removeChannel(channel: ReturnType<typeof supabase.channel>) {
  supabase.removeChannel(channel);
}
