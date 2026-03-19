/**
 * Admin reviews API — CRUD for store reviews in admin panel.
 */
import { supabase } from "@/integrations/supabase/client";

export async function fetchAdminReviewsCount(storeId: string) {
  const { count } = await supabase
    .from("reviews")
    .select("*", { count: "exact", head: true })
    .eq("store_id", storeId);
  return count || 0;
}

export async function fetchAdminReviews(storeId: string, from: number, to: number) {
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false })
    .range(from, to);
  if (error) throw error;
  return data || [];
}

export async function updateReviewResponse(reviewId: string, responseText: string | null) {
  const { error } = await supabase
    .from("reviews")
    .update({
      store_response: responseText,
      response_at: responseText ? new Date().toISOString() : null,
    })
    .eq("id", reviewId);
  if (error) throw error;
}

export function subscribeToAdminReviews(storeId: string, onChange: () => void) {
  const channel = supabase
    .channel("admin-reviews")
    .on("postgres_changes", { event: "*", schema: "public", table: "reviews", filter: `store_id=eq.${storeId}` }, onChange)
    .subscribe();
  return channel;
}

export function removeChannel(channel: any) {
  supabase.removeChannel(channel);
}
