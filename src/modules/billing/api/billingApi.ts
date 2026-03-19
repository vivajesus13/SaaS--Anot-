/**
 * billingApi.ts — Centralized billing/subscription data access.
 * All direct Supabase queries and edge-function calls related to billing go here.
 */
import { supabase } from "@/integrations/supabase/client";

// ─── Types ───────────────────────────────────────────────────

export interface SubscriptionRecord {
  status: string;
  plan?: string;
  trial_ends_at?: string | null;
  current_period_end?: string | null;
  payment_method?: string | null;
  pix_qr_code_url?: string | null;
  pix_code?: string | null;
  pix_expires_at?: string | null;
  stripe_customer_id?: string | null;
  created_at?: string | null;
}

// ─── Queries ─────────────────────────────────────────────────

export async function fetchSubscription(storeId: string): Promise<SubscriptionRecord | null> {
  const { data } = await supabase
    .from("subscriptions")
    .select("status, plan, trial_ends_at, current_period_end, payment_method, pix_qr_code_url, pix_code, pix_expires_at, stripe_customer_id, created_at")
    .eq("store_id", storeId)
    .maybeSingle();
  return data as SubscriptionRecord | null;
}

export async function fetchSubscriptionStatus(storeId: string) {
  const { data } = await supabase
    .from("subscriptions")
    .select("status, trial_ends_at")
    .eq("store_id", storeId)
    .maybeSingle();
  return data as { status: string; trial_ends_at: string | null } | null;
}

// ─── Stripe Checkout ─────────────────────────────────────────

export async function createStripeCheckout(params: {
  plan: "monthly" | "annual";
  storeId: string;
  email?: string;
}) {
  const { data, error } = await supabase.functions.invoke("stripe-checkout", {
    body: {
      plan: params.plan,
      storeId: params.storeId,
      email: params.email,
    },
  });
  if (error) throw error;
  return data as { url?: string; sessionId?: string };
}

// ─── Stripe Portal ───────────────────────────────────────────

export async function createStripePortalSession(storeId: string) {
  const { data, error } = await supabase.functions.invoke("stripe-portal", {
    body: { storeId },
  });
  if (error) throw error;
  return data as { url?: string };
}

// ─── PIX ─────────────────────────────────────────────────────

export async function createPixSubscription(params: {
  plan: "monthly" | "annual";
  storeId: string;
  email?: string;
}) {
  const { data, error } = await supabase.functions.invoke("pix-create-subscription", {
    body: {
      plan: params.plan,
      storeId: params.storeId,
      email: params.email,
    },
  });
  if (error) throw error;
  return data as {
    success?: boolean;
    pixQrCode?: string;
    pixCode?: string;
    expiresAt?: string;
    amount?: number;
  };
}

// ─── Subscription Status Helpers ─────────────────────────────

export function isTrialExpired(status: string | undefined, trialEndsAt: string | null | undefined): boolean {
  if (status !== "trial" || !trialEndsAt) return false;
  return new Date(trialEndsAt) < new Date();
}

export function isSubscriptionInactive(status: string | undefined, trialEndsAt: string | null | undefined): boolean {
  if (!status) return false;
  const inactiveStatuses = ["canceled", "unpaid", "expired", "past_due"];
  if (inactiveStatuses.includes(status)) return true;
  return isTrialExpired(status, trialEndsAt);
}

export function getTrialDaysRemaining(trialEndsAt: string | null | undefined): number | null {
  if (!trialEndsAt) return null;
  const trialEnd = new Date(trialEndsAt);
  const now = new Date();
  const diff = Math.ceil((trialEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}
