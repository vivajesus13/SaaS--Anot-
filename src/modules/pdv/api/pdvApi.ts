/**
 * pdvApi.ts — Centralized data access for PDV domain.
 * Encapsulates Supabase queries used by PDV pages, hooks, and components.
 */
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

// ─── Types ───────────────────────────────────────────────────

export interface PDVOrderInsertData {
  store_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  order_type: string;
  items: Json;
  subtotal: number;
  total: number;
  discount?: number;
  delivery_fee?: number;
  payment_method?: string | null;
  status?: string;
  order_source?: string;
  table_id?: string | null;
  paid?: boolean;
  address?: Json | null;
  notes?: string | null;
  staff_id?: string | null;
}

// ─── Order Submission ────────────────────────────────────────

export async function insertOrder(orderData: PDVOrderInsertData) {
  const { data, error } = await supabase
    .from("orders")
    .insert(orderData)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateTableStatus(tableId: string, status: string) {
  const { error } = await supabase
    .from("tables")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", tableId);
  if (error) throw error;
}

// ─── Loyalty Points (PDV-specific deduction) ─────────────────

export async function deductLoyaltyPoints(storeId: string, customerCpf: string, pointsToDeduct: number) {
  const { data: currentPoints } = await supabase
    .from("customer_points")
    .select("total_points")
    .eq("store_id", storeId)
    .eq("customer_cpf", customerCpf)
    .single();

  if (currentPoints) {
    const { error } = await supabase
      .from("customer_points")
      .update({
        total_points: Math.max(0, currentPoints.total_points - pointsToDeduct),
      })
      .eq("store_id", storeId)
      .eq("customer_cpf", customerCpf);
    if (error) throw error;
  }
}

// ─── Checkout Page Data Loading ──────────────────────────────

export async function fetchCheckoutPageData(storeId: string) {
  const [tablesRes, areasRes, paymentsRes] = await Promise.all([
    supabase
      .from("tables")
      .select("id, number, status")
      .eq("store_id", storeId)
      .eq("is_active", true)
      .order("number"),
    supabase
      .from("delivery_areas")
      .select("id, name, fee, min_order_value, estimated_time")
      .eq("store_id", storeId)
      .eq("is_active", true)
      .order("display_order"),
    supabase
      .from("payment_methods")
      .select("id, name, icon_type")
      .eq("store_id", storeId)
      .eq("is_active", true)
      .order("display_order"),
  ]);

  return {
    tables: tablesRes.data || [],
    deliveryAreas: areasRes.data || [],
    paymentMethods: paymentsRes.data || [],
  };
}

// ─── Loyalty Queries (used by PDVLoyaltyRedemption) ──────────

export async function checkLoyaltyEnabled(storeId: string): Promise<boolean> {
  const { data } = await supabase
    .from("loyalty_settings")
    .select("is_enabled")
    .eq("store_id", storeId)
    .eq("is_enabled", true)
    .maybeSingle();
  return !!data?.is_enabled;
}

export async function fetchCustomerPointsByCpf(storeId: string, cpf: string) {
  const { data, error } = await supabase
    .from("customer_points")
    .select("total_points, customer_name, customer_cpf")
    .eq("store_id", storeId)
    .eq("customer_cpf", cpf)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchLoyaltyRewards(storeId: string) {
  const { data } = await supabase
    .from("loyalty_rewards")
    .select("*")
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("points_required", { ascending: true });
  return data || [];
}

// ─── Table History ───────────────────────────────────────────

export async function fetchTableOrderHistory(storeId: string, tableId: string) {
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("store_id", storeId)
    .eq("table_id", tableId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return data || [];
}
