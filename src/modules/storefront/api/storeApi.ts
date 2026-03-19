/**
 * Store-level queries — store metadata, theme, loyalty check.
 */
import { supabase } from "@/integrations/supabase/client";

export async function fetchStoreBySlug(slug: string) {
  const { data, error } = await supabase
    .from("v_public_stores")
    .select("id, name, slug, logo_url, banner_url, banner_mobile_url, primary_color, secondary_color, font_family, address, phone, whatsapp, instagram, open_hour, close_hour, is_open_override, about_us, estimated_prep_time, estimated_delivery_time, google_maps_link, schedule, min_order_value")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchStoreIdBySlug(slug: string): Promise<string | null> {
  const { data } = await supabase
    .from("v_public_stores")
    .select("id")
    .eq("slug", slug)
    .single();
  return data?.id || null;
}

export async function fetchStoreBasicBySlug(slug: string) {
  const { data } = await supabase
    .from("v_public_stores")
    .select("id, name")
    .eq("slug", slug)
    .single();
  return data;
}

export async function fetchStoreForReviews(slug: string) {
  const { data } = await supabase
    .from("v_public_stores")
    .select("id, name, slug, logo_url, primary_color")
    .eq("slug", slug)
    .maybeSingle();
  return data;
}

export async function fetchStoreThemeColor(storeId: string) {
  const { data } = await supabase
    .from("v_public_stores")
    .select("sidebar_color")
    .eq("id", storeId)
    .maybeSingle();
  return (data as any)?.sidebar_color as string | null;
}

export async function fetchStoreTimeSettings(storeId: string) {
  const { data } = await supabase
    .from("v_public_stores")
    .select("estimated_prep_time, estimated_delivery_time, whatsapp, name, use_comanda_mode")
    .eq("id", storeId)
    .maybeSingle();
  if (!data) return null;
  const d = data as any;
  return {
    estimated_prep_time: d.estimated_prep_time || 25,
    estimated_delivery_time: d.estimated_delivery_time || 20,
    whatsapp: d.whatsapp || null,
    name: d.name || "",
    use_comanda_mode: d.use_comanda_mode !== false,
  };
}

export async function fetchLoyaltyEnabled(storeId: string): Promise<boolean> {
  const { data } = await supabase
    .from("loyalty_settings")
    .select("is_enabled")
    .eq("store_id", storeId)
    .eq("is_enabled", true)
    .maybeSingle();
  return !!data;
}

export async function fetchStoreMinOrder(slug: string) {
  const { data, error } = await supabase
    .from("v_public_stores")
    .select("id, min_order_value")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchDeliveryAreas(storeId: string) {
  const { data, error } = await supabase
    .from("delivery_areas")
    .select("*")
    .eq("store_id", storeId)
    .eq("is_active", true);
  if (error) throw error;
  return data || [];
}
