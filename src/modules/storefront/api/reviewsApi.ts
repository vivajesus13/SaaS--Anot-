/**
 * Reviews queries and mutations for the storefront.
 */
import { supabase } from "@/integrations/supabase/client";

export async function fetchReviews(storeId: string) {
  const { data } = await supabase
    .from("reviews")
    .select("id, customer_name, customer_phone, rating, feedback, store_response, response_at, created_at")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });
  return data || [];
}

export async function fetchReviewsWithUpdated(storeId: string) {
  const { data } = await supabase
    .from("reviews")
    .select("id, customer_name, rating, feedback, store_response, response_at, created_at, updated_at")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });
  return data || [];
}

export async function checkExistingReviewByPhone(storeId: string, phone: string) {
  const cleanPhone = phone.replace(/\D/g, "");
  const { data } = await supabase
    .from("reviews")
    .select("id")
    .eq("store_id", storeId)
    .eq("customer_phone", cleanPhone)
    .maybeSingle();
  return data;
}

export async function checkExistingReviewFull(storeId: string, phone: string) {
  const cleanPhone = phone.replace(/\D/g, "");
  const { data } = await supabase
    .from("reviews")
    .select("*")
    .eq("store_id", storeId)
    .eq("customer_phone", cleanPhone)
    .maybeSingle();
  return data;
}

export async function fetchCustomerNameByPhone(storeId: string, phone: string) {
  const cleanPhone = phone.replace(/\D/g, "");
  const { data } = await supabase
    .from("customers")
    .select("name")
    .eq("store_id", storeId)
    .eq("phone", cleanPhone)
    .maybeSingle();
  return data?.name || null;
}

export async function insertReview(params: {
  store_id: string;
  customer_phone: string;
  customer_name: string;
  rating: number;
  feedback: string | null;
}) {
  const { error } = await supabase.from("reviews").insert(params);
  if (error) throw error;
}

export async function updateReview(reviewId: string, params: {
  customer_name: string;
  rating: number;
  feedback: string | null;
}) {
  const { error } = await supabase
    .from("reviews")
    .update(params)
    .eq("id", reviewId);
  if (error) throw error;
}

export async function deleteReview(reviewId: string) {
  const { error } = await supabase.from("reviews").delete().eq("id", reviewId);
  if (error) throw error;
}

export function subscribeToReviews(storeId: string, onChange: () => void) {
  const channel = supabase
    .channel(`reviews-rt-${storeId}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "reviews", filter: `store_id=eq.${storeId}` }, onChange)
    .subscribe();
  return channel;
}

export function removeReviewsChannel(channel: any) {
  supabase.removeChannel(channel);
}
