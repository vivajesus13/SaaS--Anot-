/**
 * Loyalty Redemption API — data access for the checkout loyalty redemption component.
 */
import { supabase } from "@/integrations/supabase/client";

export async function fetchRedemptionLoyaltyEnabled(storeId: string): Promise<boolean> {
  const { data } = await supabase
    .from("loyalty_settings")
    .select("is_enabled")
    .eq("store_id", storeId)
    .eq("is_enabled", true)
    .maybeSingle();
  return !!data?.is_enabled;
}

export async function fetchRedemptionPointsByCpf(storeId: string, cpf: string) {
  const { data, error } = await supabase
    .from("customer_points")
    .select("total_points, customer_name, customer_cpf")
    .eq("store_id", storeId)
    .eq("customer_cpf", cpf)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchRedemptionRewards(storeId: string) {
  const { data } = await supabase
    .from("loyalty_rewards")
    .select("*")
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("points_required", { ascending: true });
  return data || [];
}
