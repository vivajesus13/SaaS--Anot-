/**
 * Loyalty program queries for the storefront.
 */
import { supabase } from "@/integrations/supabase/client";

export async function fetchLoyaltySettings(storeId: string) {
  const { data, error } = await supabase
    .from("loyalty_settings")
    .select("points_per_currency, welcome_bonus, tiers_enabled, tier_bronze_min, tier_bronze_bonus, tier_silver_min, tier_silver_bonus, tier_gold_min, tier_gold_bonus")
    .eq("store_id", storeId)
    .eq("is_enabled", true)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchLoyaltySettingsBasic(storeId: string) {
  const { data } = await supabase
    .from("loyalty_settings")
    .select("is_enabled, tiers_enabled, tier_bronze_min, tier_silver_min, tier_gold_min")
    .eq("store_id", storeId)
    .eq("is_enabled", true)
    .maybeSingle();
  return data;
}

export async function fetchLoyaltyRewards(storeId: string) {
  const { data } = await supabase
    .from("loyalty_rewards")
    .select("id, name, description, points_required, reward_type, reward_value, is_percentage")
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("points_required", { ascending: true });
  return data || [];
}

export async function fetchCustomerPoints(storeId: string, phone: string) {
  const cleanPhone = phone.replace(/\D/g, "");
  const { data } = await supabase
    .from("customer_points")
    .select("total_points, lifetime_points, tier")
    .eq("store_id", storeId)
    .eq("customer_phone", cleanPhone)
    .maybeSingle();
  return data;
}

export async function fetchPointTransactions(storeId: string, phone: string, limit = 20) {
  const cleanPhone = phone.replace(/\D/g, "");
  const { data } = await supabase
    .from("point_transactions")
    .select("id, points, type, description, created_at")
    .eq("store_id", storeId)
    .eq("customer_phone", cleanPhone)
    .order("created_at", { ascending: false })
    .limit(limit);
  return data || [];
}

export function subscribeToLoyaltyPoints(storeId: string, onChange: (payload: any) => void) {
  return supabase
    .channel('loyalty-points-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'customer_points', filter: `store_id=eq.${storeId}` }, onChange)
    .subscribe();
}

export function subscribeToPointTransactions(storeId: string, onChange: (payload: any) => void) {
  return supabase
    .channel('loyalty-transactions-realtime')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'point_transactions', filter: `store_id=eq.${storeId}` }, onChange)
    .subscribe();
}

export function removeLoyaltyChannel(channel: any) {
  supabase.removeChannel(channel);
}

export async function fetchCustomerPointsByCpf(storeId: string, cpf: string) {
  const cleanCpf = cpf.replace(/\D/g, "");
  const { data, error } = await supabase
    .from("customer_points")
    .select("total_points, customer_name, customer_cpf")
    .eq("store_id", storeId)
    .eq("customer_cpf", cleanCpf)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchLoyaltySettingsEnabled(storeId: string) {
  const { data } = await supabase
    .from("loyalty_settings")
    .select("is_enabled")
    .eq("store_id", storeId)
    .eq("is_enabled", true)
    .maybeSingle();
  return !!data?.is_enabled;
}

export async function fetchLoyaltyRewardsFull(storeId: string) {
  const { data } = await supabase
    .from("loyalty_rewards")
    .select("*")
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("points_required", { ascending: true });
  return data || [];
}

export async function fetchOrderPointTransaction(orderId: string) {
  const { data } = await supabase
    .from("point_transactions")
    .select("points, description")
    .eq("order_id", orderId)
    .eq("type", "earned")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data;
}
