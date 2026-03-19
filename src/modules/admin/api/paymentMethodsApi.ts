/**
 * Admin payment methods API — CRUD for payment methods.
 */
import { supabase } from "@/integrations/supabase/client";

export async function fetchPaymentMethods(storeId: string) {
  const { data, error } = await supabase
    .from("payment_methods")
    .select("*")
    .eq("store_id", storeId)
    .order("display_order");
  if (error) throw error;
  return data || [];
}

export async function insertPaymentMethods(methods: Array<{
  store_id: string;
  name: string;
  description: string;
  icon_type: string;
  requires_change: boolean;
  is_active: boolean;
  display_order: number;
}>) {
  const { data, error } = await supabase
    .from("payment_methods")
    .insert(methods)
    .select();
  if (error) throw error;
  return data || [];
}

export async function insertPaymentMethod(method: {
  store_id: string;
  name: string;
  description: string;
  icon_type: string;
  is_active: boolean;
  requires_change: boolean;
  display_order: number;
}) {
  const { data, error } = await supabase
    .from("payment_methods")
    .insert(method)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updatePaymentMethod(
  id: string,
  params: {
    name: string;
    description: string | null;
    icon_type: string;
    is_active: boolean;
    requires_change: boolean;
    display_order: number;
  }
) {
  const { error } = await supabase.from("payment_methods").update(params).eq("id", id);
  if (error) throw error;
}

export async function deletePaymentMethod(id: string) {
  const { error } = await supabase.from("payment_methods").delete().eq("id", id);
  if (error) throw error;
}
