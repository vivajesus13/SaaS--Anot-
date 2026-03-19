/**
 * Checkout API — data access for the checkout summary flow.
 * Handles store lookup, coupon validation, order submission, and post-order processing.
 */
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { logger } from "@/shared/lib/logger";

// ── Store ──────────────────────────────────────────────────
export async function fetchCheckoutStore(slug: string) {
  const { data, error } = await supabase
    .from("v_public_stores")
    .select("id, slug, name, whatsapp, delivery_fee, min_order_value, primary_color")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// ── Coupon validation ──────────────────────────────────────
export async function fetchCouponByCode(storeId: string, code: string) {
  const { data, error } = await supabase
    .from("coupons")
    .select("*")
    .eq("store_id", storeId)
    .eq("code", code.toUpperCase().trim())
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchCouponUsageCount(couponId: string, customerPhone: string) {
  const cleanPhone = customerPhone.replace(/\D/g, "");
  const { data } = await supabase
    .from("coupon_usages")
    .select("id")
    .eq("coupon_id", couponId)
    .or(`customer_phone.eq.${cleanPhone},customer_phone.eq.${customerPhone}`);
  return data?.length || 0;
}

// ── Order submission ───────────────────────────────────────
export interface SubmitOrderParams {
  store_id: string;
  customer_name: string;
  customer_phone: string;
  order_type: string;
  items: Json;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  address: Json | null;
  payment_method: string | null;
  payment_change: number | null;
  notes: string | null;
  status: string;
}

export async function submitOrder(orderData: SubmitOrderParams) {
  try {
    const { data, error } = await supabase
      .from("orders")
      .insert(orderData)
      .select("id, order_number")
      .single();
    if (error) {
      logger.error('checkout', 'Order submission failed', {
        storeId: orderData.store_id,
        orderType: orderData.order_type,
        total: orderData.total,
        errorMessage: error.message,
        errorCode: error.code,
      });
      throw error;
    }
    logger.info('checkout', 'Order submitted successfully', {
      orderId: data.id,
      orderNumber: data.order_number,
      storeId: orderData.store_id,
    });
    return data;
  } catch (err) {
    if (!(err && typeof err === 'object' && 'code' in err)) {
      logger.error('checkout', 'Unexpected error during order submission', logger.serializeError(err));
    }
    throw err;
  }
}

export async function incrementCouponUsage(
  couponId: string,
  storeId: string,
  customerPhone: string,
  orderId: string,
) {
  const cleanPhone = customerPhone.replace(/\D/g, "");
  await supabase.rpc("increment_coupon_usage", {
    p_coupon_id: couponId,
    p_store_id: storeId,
    p_customer_phone: cleanPhone,
    p_order_id: orderId,
  });
}

// ── Loyalty reward redemption (post-order) ─────────────────
export async function processRewardRedemption(params: {
  storeId: string;
  customerPhone: string;
  rewardId: string;
  rewardName: string;
  pointsUsed: number;
  orderId: string;
  orderNumber: number;
}) {
  const cleanPhone = params.customerPhone.replace(/\D/g, "");

  // Deduct points
  const { data: currentPoints } = await supabase
    .from("customer_points")
    .select("total_points")
    .eq("store_id", params.storeId)
    .or(`customer_phone.eq.${cleanPhone},customer_phone.eq.${params.customerPhone}`)
    .maybeSingle();

  if (currentPoints) {
    await supabase
      .from("customer_points")
      .update({
        total_points: Math.max(0, currentPoints.total_points - params.pointsUsed),
        updated_at: new Date().toISOString(),
      })
      .eq("store_id", params.storeId)
      .or(`customer_phone.eq.${cleanPhone},customer_phone.eq.${params.customerPhone}`);
  }

  // Record transaction
  await supabase.from("point_transactions").insert({
    store_id: params.storeId,
    customer_phone: cleanPhone,
    points: -params.pointsUsed,
    type: "redeemed",
    description: `Resgate: ${params.rewardName} - Pedido #${params.orderNumber}`,
    reward_id: params.rewardId,
    order_id: params.orderId,
  });

  // Increment reward redemptions count
  const { data: rewardData } = await supabase
    .from("loyalty_rewards")
    .select("redemptions_count")
    .eq("id", params.rewardId)
    .maybeSingle();

  await supabase
    .from("loyalty_rewards")
    .update({ redemptions_count: (rewardData?.redemptions_count || 0) + 1 })
    .eq("id", params.rewardId);
}

// ── Loyalty auto-enroll (post-order) ───────────────────────
export async function processLoyaltyAutoEnroll(params: {
  storeId: string;
  customerPhone: string;
  customerCpf: string;
  customerName: string;
  subtotal: number;
  orderNumber: number;
}): Promise<number> {
  const cleanPhone = params.customerPhone.replace(/\D/g, "");

  // Check if loyalty is enabled
  const { data: settings } = await supabase
    .from("loyalty_settings")
    .select("is_enabled, points_per_currency, min_order_for_points, welcome_bonus, tiers_enabled, tier_bronze_min, tier_silver_min, tier_gold_min")
    .eq("store_id", params.storeId)
    .maybeSingle();

  if (!settings?.is_enabled) return 0;

  const minOrderForPoints = settings.min_order_for_points || 0;
  let pointsToAward = 0;
  if (params.subtotal >= minOrderForPoints) {
    pointsToAward = Math.floor(params.subtotal * (settings.points_per_currency || 1));
  }

  // Check existing customer by CPF
  const { data: existing } = await supabase
    .from("customer_points")
    .select("id, total_points, lifetime_points")
    .eq("store_id", params.storeId)
    .eq("customer_cpf", params.customerCpf)
    .maybeSingle();

  if (existing) {
    const newTotal = existing.total_points + pointsToAward;
    const newLifetime = existing.lifetime_points + pointsToAward;
    let newTier = "bronze";
    if (settings.tiers_enabled) {
      if (newLifetime >= (settings.tier_gold_min || 1500)) newTier = "gold";
      else if (newLifetime >= (settings.tier_silver_min || 500)) newTier = "silver";
    }

    await supabase
      .from("customer_points")
      .update({
        total_points: newTotal,
        lifetime_points: newLifetime,
        tier: newTier,
        customer_phone: cleanPhone,
        customer_name: params.customerName,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id);

    if (pointsToAward > 0) {
      await supabase.from("point_transactions").insert({
        store_id: params.storeId,
        customer_phone: cleanPhone,
        customer_cpf: params.customerCpf,
        points: pointsToAward,
        type: "earned",
        description: `Pedido #${params.orderNumber} - R$ ${params.subtotal.toFixed(2)}`,
      });
    }
    return pointsToAward;
  } else {
    // New customer
    const welcomeBonus = settings.welcome_bonus || 0;
    const totalInitial = pointsToAward + welcomeBonus;

    await supabase.from("customer_points").insert({
      store_id: params.storeId,
      customer_phone: cleanPhone,
      customer_cpf: params.customerCpf,
      customer_name: params.customerName,
      total_points: totalInitial,
      lifetime_points: totalInitial,
      tier: "bronze",
    });

    if (welcomeBonus > 0) {
      await supabase.from("point_transactions").insert({
        store_id: params.storeId,
        customer_phone: cleanPhone,
        customer_cpf: params.customerCpf,
        points: welcomeBonus,
        type: "bonus",
        description: "Bônus de boas-vindas",
      });
    }

    if (pointsToAward > 0) {
      await supabase.from("point_transactions").insert({
        store_id: params.storeId,
        customer_phone: cleanPhone,
        customer_cpf: params.customerCpf,
        points: pointsToAward,
        type: "earned",
        description: `Pedido #${params.orderNumber} - R$ ${params.subtotal.toFixed(2)}`,
      });
    }

    return totalInitial;
  }
}

// ── WhatsApp notification (fire-and-forget) ────────────────
export function notifyNewOrder(orderId: string) {
  supabase.functions.invoke("notificarNovoPedido", {
    body: { pedido_id: orderId },
  }).catch((err) => {
    logger.warn('integration', 'WhatsApp notification failed (non-blocking)', {
      orderId,
      ...logger.serializeError(err),
    });
  });
}
