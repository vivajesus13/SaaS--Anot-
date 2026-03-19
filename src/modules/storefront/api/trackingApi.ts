/**
 * Tracking API — data access for order tracking page.
 */
import { supabase } from "@/integrations/supabase/client";

export interface TrackingOrder {
  id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string;
  order_type: string;
  status: string;
  items: TrackingOrderItem[];
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  address: any;
  payment_method: string;
  notes: string;
  created_at: string;
  updated_at: string;
  store_id: string;
}

export interface TrackingOrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

export interface StoreTimeSettings {
  estimated_prep_time: number;
  estimated_delivery_time: number;
  whatsapp: string | null;
  name: string;
  use_comanda_mode: boolean;
}

export interface LoyaltyInfo {
  pointsEarned: number;
  totalPoints: number;
  tierLabel: string | null;
}

/**
 * Fetch order via secure RPC and associated store settings.
 */
export async function fetchTrackingOrder(orderNumber: number): Promise<{
  order: TrackingOrder;
  storeSettings: StoreTimeSettings;
}> {
  const { data: rpcData, error } = await supabase
    .rpc("get_order_tracking", { p_order_number: orderNumber });

  if (error) throw error;

  const data = rpcData?.[0] || null;
  if (!data) throw new Error("Pedido não encontrado");

  const order: TrackingOrder = {
    ...data,
    items: Array.isArray(data.items) ? (data.items as unknown as TrackingOrderItem[]) : [],
  };

  // Fetch store settings
  const { data: storeData } = await supabase
    .from("v_public_stores")
    .select("estimated_prep_time, estimated_delivery_time, whatsapp, name, use_comanda_mode")
    .eq("id", data.store_id)
    .maybeSingle();

  const storeSettings: StoreTimeSettings = storeData
    ? {
        estimated_prep_time: (storeData as any).estimated_prep_time || 25,
        estimated_delivery_time: (storeData as any).estimated_delivery_time || 20,
        whatsapp: (storeData as any).whatsapp || null,
        name: (storeData as any).name || "",
        use_comanda_mode: (storeData as any).use_comanda_mode !== false,
      }
    : { estimated_prep_time: 25, estimated_delivery_time: 20, whatsapp: null, name: "", use_comanda_mode: true };

  return { order, storeSettings };
}

/**
 * Check loyalty points earned for a completed order.
 */
export async function fetchTrackingLoyaltyInfo(
  storeId: string,
  customerPhone: string,
  orderId: string,
): Promise<LoyaltyInfo | null> {
  const { data: settings } = await supabase
    .from("loyalty_settings")
    .select("is_enabled, tiers_enabled, tier_bronze_min, tier_silver_min, tier_gold_min")
    .eq("store_id", storeId)
    .eq("is_enabled", true)
    .maybeSingle();

  if (!settings) return null;

  const cleanPhone = customerPhone.replace(/\D/g, "");
  const { data: pointsData } = await supabase
    .from("customer_points")
    .select("total_points, lifetime_points, tier")
    .eq("store_id", storeId)
    .eq("customer_phone", cleanPhone)
    .maybeSingle();

  if (!pointsData) return null;

  const { data: transaction } = await supabase
    .from("point_transactions")
    .select("points, description")
    .eq("order_id", orderId)
    .eq("type", "earned")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!transaction) return null;

  let tierLabel: string | null = null;
  if (settings.tiers_enabled) {
    if (pointsData.lifetime_points >= settings.tier_gold_min) {
      tierLabel = "Ouro";
    } else if (pointsData.lifetime_points >= settings.tier_silver_min) {
      tierLabel = "Prata";
    } else {
      tierLabel = "Bronze";
    }
  }

  return {
    pointsEarned: transaction.points,
    totalPoints: pointsData.total_points,
    tierLabel,
  };
}

/**
 * Subscribe to realtime order updates.
 */
export function subscribeToTrackingOrder(
  orderId: string,
  onUpdate: (payload: any) => void,
) {
  const channel = supabase
    .channel(`order-tracking-${orderId}`)
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${orderId}` },
      onUpdate,
    )
    .subscribe();

  return channel;
}

export function removeTrackingChannel(channel: ReturnType<typeof supabase.channel>) {
  supabase.removeChannel(channel);
}
