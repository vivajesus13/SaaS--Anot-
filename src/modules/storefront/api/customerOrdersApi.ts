/**
 * Customer-facing order queries for the storefront.
 */
import { supabase } from "@/integrations/supabase/client";

export async function fetchCustomerPendingOrdersCount(storeId: string, phone: string) {
  const cleanPhone = phone.replace(/\D/g, "");
  const { count } = await supabase
    .from("orders")
    .select("*", { count: "exact", head: true })
    .eq("store_id", storeId)
    .or(`customer_phone.eq.${cleanPhone},customer_phone.ilike.%${cleanPhone}%`)
    .in("status", ["pending", "confirmed", "preparing", "ready", "delivering"]);
  return count || 0;
}

export async function fetchCustomerOrders(storeId: string, phone: string) {
  const { data, error } = await supabase
    .rpc("get_customer_orders", {
      p_store_id: storeId,
      p_customer_phone: phone,
    });
  if (error) throw error;
  return data || [];
}

export async function fetchOrderTracking(orderNumber: number) {
  const { data, error } = await supabase
    .rpc("get_order_tracking", { p_order_number: orderNumber });
  if (error) throw error;
  return data?.[0] || null;
}

export function subscribeToOrderTracking(orderId: string, onChange: (payload: any) => void) {
  const channel = supabase
    .channel(`order-tracking-${orderId}`)
    .on("postgres_changes", {
      event: "UPDATE", schema: "public", table: "orders",
      filter: `id=eq.${orderId}`,
    }, onChange)
    .subscribe();
  return channel;
}

export async function checkCustomerReviewExists(storeId: string, phone: string) {
  const cleanPhone = phone.replace(/\D/g, "");
  const { data } = await supabase
    .from("reviews")
    .select("id")
    .eq("store_id", storeId)
    .eq("customer_phone", cleanPhone)
    .limit(1);
  return (data?.length || 0) > 0;
}
