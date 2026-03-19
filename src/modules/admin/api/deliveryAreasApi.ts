/**
 * Admin delivery areas API — CRUD for delivery areas.
 */
import { supabase } from "@/integrations/supabase/client";

export async function fetchDeliveryAreas(storeId: string) {
  const { data, error } = await supabase
    .from("delivery_areas")
    .select("*")
    .eq("store_id", storeId)
    .order("display_order", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function insertDeliveryArea(params: {
  store_id: string;
  name: string;
  fee: number;
  min_order_value: number;
  estimated_time: number;
  display_order: number;
}) {
  const { error } = await supabase.from("delivery_areas").insert(params);
  if (error) throw error;
}

export async function updateDeliveryArea(
  id: string,
  params: {
    name: string;
    fee: number;
    min_order_value: number;
    estimated_time: number;
    is_active: boolean;
  }
) {
  const { error } = await supabase.from("delivery_areas").update(params).eq("id", id);
  if (error) throw error;
}

export async function deleteDeliveryArea(id: string) {
  const { error } = await supabase.from("delivery_areas").delete().eq("id", id);
  if (error) throw error;
}
