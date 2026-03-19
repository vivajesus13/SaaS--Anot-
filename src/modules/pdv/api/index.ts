/**
 * modules/pdv/api — barrel export
 */
export {
  insertOrder,
  updateTableStatus,
  deductLoyaltyPoints,
  fetchCheckoutPageData,
  checkLoyaltyEnabled,
  fetchCustomerPointsByCpf,
  fetchLoyaltyRewards,
  fetchTableOrderHistory,
  type PDVOrderInsertData,
} from "./pdvApi";
