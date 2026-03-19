/**
 * modules/billing — barrel export for billing/subscription domain.
 */
export {
  fetchSubscription,
  fetchSubscriptionStatus,
  createStripeCheckout,
  createStripePortalSession,
  createPixSubscription,
  isTrialExpired,
  isSubscriptionInactive,
  getTrialDaysRemaining,
  type SubscriptionRecord,
} from "./api/billingApi";
