/**
 * useOrderTracking — orchestrates data fetching, realtime, and loyalty for OrderTrackingPage.
 */
import { useState, useEffect, useMemo, useCallback } from "react";
import { addMinutes, differenceInMinutes } from "date-fns";
import {
  fetchTrackingOrder,
  fetchTrackingLoyaltyInfo,
  subscribeToTrackingOrder,
  removeTrackingChannel,
  type TrackingOrder,
  type StoreTimeSettings,
  type LoyaltyInfo,
} from "@/modules/storefront/api/trackingApi";

export type { TrackingOrder, StoreTimeSettings, LoyaltyInfo };

export function useOrderTracking(orderNumber: string | undefined) {
  const [order, setOrder] = useState<TrackingOrder | null>(null);
  const [storeSettings, setStoreSettings] = useState<StoreTimeSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [hasShownReviewPrompt, setHasShownReviewPrompt] = useState(false);
  const [loyaltyInfo, setLoyaltyInfo] = useState<LoyaltyInfo | null>(null);
  const [hasCheckedLoyalty, setHasCheckedLoyalty] = useState(false);

  // Tick every minute for countdown
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Initial load
  useEffect(() => {
    if (!orderNumber) return;
    let cancelled = false;

    (async () => {
      try {
        const result = await fetchTrackingOrder(parseInt(orderNumber));
        if (cancelled) return;
        setOrder(result.order);
        setStoreSettings(result.storeSettings);
      } catch (err: any) {
        if (!cancelled) setError(err?.message || "Erro ao carregar pedido");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [orderNumber]);

  // Realtime subscription
  useEffect(() => {
    if (!order?.id) return;

    const channel = subscribeToTrackingOrder(order.id, (payload) => {
      const updated = payload.new as any;
      setOrder((prev) =>
        prev
          ? { ...prev, ...updated, items: Array.isArray(updated.items) ? updated.items : prev.items }
          : null,
      );
    });

    return () => removeTrackingChannel(channel);
  }, [order?.id]);

  // Auto-show review modal on completion
  useEffect(() => {
    if (order?.status === "completed" && !hasShownReviewPrompt) {
      const timer = setTimeout(() => {
        setShowReviewModal(true);
        setHasShownReviewPrompt(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [order?.status, hasShownReviewPrompt]);

  // Check loyalty points on completion
  useEffect(() => {
    if (order?.status !== "completed" || !order.store_id || !order.customer_phone || hasCheckedLoyalty) return;
    setHasCheckedLoyalty(true);

    fetchTrackingLoyaltyInfo(order.store_id, order.customer_phone, order.id)
      .then((info) => { if (info) setLoyaltyInfo(info); })
      .catch((err) => console.error("Error checking loyalty points:", err));
  }, [order?.status, order?.store_id, order?.customer_phone, order?.id, hasCheckedLoyalty]);

  // Time estimates
  const timeEstimates = useMemo(() => {
    if (!order || !storeSettings) return null;

    const prepTime = storeSettings.estimated_prep_time || 25;
    const deliveryTime = storeSettings.estimated_delivery_time || 20;
    let total = prepTime;
    if (order.order_type === "delivery") total = prepTime + deliveryTime;

    const orderCreatedAt = new Date(order.created_at);
    const estimatedCompletionTime = addMinutes(orderCreatedAt, total);
    const minutesElapsed = differenceInMinutes(currentTime, orderCreatedAt);
    const minutesRemaining = Math.max(0, total - minutesElapsed);
    const progressPercent = Math.min(100, (minutesElapsed / total) * 100);

    return {
      preparation: prepTime,
      delivery: order.order_type === "delivery" ? deliveryTime : 0,
      total,
      estimatedCompletionTime,
      minutesElapsed,
      minutesRemaining,
      progressPercent,
    };
  }, [order, storeSettings, currentTime]);

  const openReviewModal = useCallback(() => setShowReviewModal(true), []);
  const closeReviewModal = useCallback(() => setShowReviewModal(false), []);

  return {
    order,
    storeSettings,
    loading,
    error,
    timeEstimates,
    loyaltyInfo,
    showReviewModal,
    openReviewModal,
    closeReviewModal,
  };
}
