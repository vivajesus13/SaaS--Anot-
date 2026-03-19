/**
 * Promotions queries for the storefront.
 */
import { supabase } from "@/integrations/supabase/client";

export async function fetchActivePromotions(storeId: string) {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("store_promotions")
    .select("id, title, description, image_url, original_price, promotional_price, badge_text, is_featured, starts_at, ends_at")
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("display_order");

  if (error) throw error;

  return (data || []).filter((p: any) => {
    if (p.starts_at && new Date(p.starts_at) > new Date(now)) return false;
    if (p.ends_at && new Date(p.ends_at) < new Date(now)) return false;
    return true;
  });
}
