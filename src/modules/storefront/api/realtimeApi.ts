/**
 * Realtime subscriptions for the storefront domain.
 */
import { supabase } from "@/integrations/supabase/client";

export function subscribeToStorefrontChanges(
  storeId: string,
  onStoreChange: () => void,
  onContentChange: (payload?: any) => void,
) {
  const channel = supabase
    .channel('storefront-realtime')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'stores', filter: `id=eq.${storeId}` }, onStoreChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'products', filter: `store_id=eq.${storeId}` }, onContentChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'categories', filter: `store_id=eq.${storeId}` }, onContentChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'category_option_items', filter: `store_id=eq.${storeId}` }, onContentChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_products', filter: `store_id=eq.${storeId}` }, onContentChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'beverage_types', filter: `store_id=eq.${storeId}` }, onContentChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'beverage_products', filter: `store_id=eq.${storeId}` }, onContentChange)
    .subscribe();

  return channel;
}

export function subscribeToCustomerOrders(storeId: string, onChange: () => void) {
  const channel = supabase
    .channel("customer-orders")
    .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `store_id=eq.${storeId}` }, onChange)
    .subscribe();
  return channel;
}

export function subscribeToOptionItemsChanges(onUpdate: (payload: any) => void) {
  const channel = supabase
    .channel('option-items-realtime')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'category_option_items' }, onUpdate)
    .subscribe();
  return channel;
}

export function removeChannel(channel: ReturnType<typeof supabase.channel>) {
  supabase.removeChannel(channel);
}
