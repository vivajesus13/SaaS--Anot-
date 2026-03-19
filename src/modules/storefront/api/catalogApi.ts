/**
 * Catalog queries — categories, products, pizza, beverages, option groups.
 */
import { supabase } from "@/integrations/supabase/client";

// ============================================
// Store content (categories, products, option groups, etc.)
// ============================================

export async function fetchStoreContent(storeId: string) {
  const [
    categoriesResult, productsResult, optionGroupsResult, reviewsResult,
    inventoryCategoriesResult, inventoryProductsResult, flowStepsResult, standardSizesResult,
  ] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug, icon, image_url, use_sequential_flow, has_base_product, category_type, show_flavor_prices, display_mode, allow_quantity_selector")
      .eq("store_id", storeId).eq("is_active", true).order("display_order"),
    supabase
      .from("products")
      .select("id, name, description, price, promotional_price, image_url, category_id, is_featured, stock_quantity, min_stock_alert, has_stock_control")
      .eq("store_id", storeId).eq("is_available", true).order("display_order"),
    supabase
      .from("category_option_groups")
      .select("id, category_id, is_primary")
      .eq("store_id", storeId).eq("is_active", true),
    supabase.from("reviews").select("rating").eq("store_id", storeId),
    supabase
      .from("inventory_categories")
      .select("id, name, icon, is_active")
      .eq("store_id", storeId).eq("is_active", true).order("display_order"),
    supabase
      .from("inventory_products")
      .select("id, name, description, price, promotional_price, image_url, category_id, stock_quantity, min_stock_alert")
      .eq("store_id", storeId).eq("is_active", true).gt("stock_quantity", 0).order("display_order"),
    supabase
      .from("flow_configurations")
      .select("category_id, step_type, is_enabled, step_order, option_group_id")
      .eq("store_id", storeId),
    supabase
      .from("standard_sizes")
      .select("id, category_id, name, description, base_price, image_url, is_active")
      .eq("store_id", storeId).eq("is_active", true).order("display_order"),
  ]);

  if (categoriesResult.error) throw categoriesResult.error;
  if (productsResult.error) throw productsResult.error;
  if (optionGroupsResult.error) throw optionGroupsResult.error;

  return {
    categories: categoriesResult.data || [],
    products: productsResult.data || [],
    optionGroups: optionGroupsResult.data || [],
    reviews: reviewsResult.data || [],
    inventoryCategories: inventoryCategoriesResult.data || [],
    inventoryProducts: inventoryProductsResult.data || [],
    flowSteps: flowStepsResult.data || [],
    standardSizes: standardSizesResult.data || [],
  };
}

export async function fetchPrimaryGroupItems(groupIds: string[]) {
  if (groupIds.length === 0) return [];
  const { data } = await supabase
    .from("category_option_items")
    .select("id, group_id, name, additional_price, promotional_price, promotion_start_at, promotion_end_at, image_url, description")
    .in("group_id", groupIds)
    .eq("is_active", true)
    .order("display_order");
  return data || [];
}

// ============================================
// Prefetch helpers (category-type specific)
// ============================================

export async function fetchPizzaSizes(categoryId: string) {
  const { data, error } = await supabase
    .from("pizza_sizes")
    .select("*")
    .eq("category_id", categoryId).eq("is_active", true).order("display_order");
  if (error) throw error;
  return data || [];
}

export async function fetchPizzaFlavorsWithPrices(categoryId: string, sizeId: string) {
  const { data: flavors } = await supabase
    .from("pizza_flavors")
    .select("id, name, description, image_url, flavor_type, is_premium")
    .eq("category_id", categoryId).eq("is_active", true).order("display_order");

  if (!flavors?.length) return [];
  const flavorIds = flavors.map(f => f.id);
  const { data: prices } = await supabase
    .from("item_prices")
    .select("item_id, price, surcharge, is_available")
    .in("item_id", flavorIds)
    .eq("size_id", sizeId).eq("item_type", "flavor");

  const priceMap = new Map((prices || []).map((p: any) => [p.item_id, p]));
  return flavors.map((flavor: any) => {
    const pd = priceMap.get(flavor.id);
    return {
      id: flavor.id, name: flavor.name, description: flavor.description,
      image_url: flavor.image_url, flavor_type: flavor.flavor_type,
      is_premium: flavor.is_premium, price: pd?.price || 0, surcharge: pd?.surcharge || 0,
    };
  });
}

export async function fetchPizzaEdgesWithPrices(categoryId: string, sizeId: string) {
  const { data: edges } = await supabase
    .from("pizza_edges")
    .select("id, name")
    .eq("category_id", categoryId).eq("is_active", true).order("display_order");

  if (!edges?.length) return [];
  const edgeIds = edges.map(e => e.id);
  const { data: prices } = await supabase
    .from("item_prices")
    .select("item_id, price")
    .in("item_id", edgeIds)
    .eq("size_id", sizeId).eq("item_type", "edge").eq("is_available", true);

  const priceMap = new Map((prices || []).map((p: any) => [p.item_id, p.price || 0]));
  return edges
    .filter(e => priceMap.has(e.id))
    .map((edge: any) => ({ id: edge.id, name: edge.name, price: priceMap.get(edge.id) || 0 }));
}

export async function fetchBeverageTypes(categoryId: string) {
  const { data, error } = await supabase
    .from("beverage_types")
    .select("id, name, description, icon, image_url, is_active, display_order")
    .eq("category_id", categoryId).eq("is_active", true).order("display_order");
  if (error) throw error;
  return data || [];
}

export async function fetchBeverageProducts(beverageTypeId: string) {
  const { data, error } = await supabase
    .from("beverage_products")
    .select("*")
    .eq("beverage_type_id", beverageTypeId).eq("is_active", true).order("display_order");
  if (error) throw error;
  return data || [];
}

export async function fetchStandardSizes(categoryId: string) {
  const { data, error } = await supabase
    .from("standard_sizes")
    .select("id, name, base_price, description, image_url")
    .eq("category_id", categoryId).eq("is_active", true).order("display_order");
  if (error) throw error;
  return data || [];
}

export async function fetchStandardItems(categoryId: string) {
  const { data, error } = await supabase
    .from("standard_items")
    .select("id, name, description, image_url, item_type, is_premium")
    .eq("category_id", categoryId).eq("is_active", true).order("display_order");
  if (error) throw error;
  return data || [];
}

export async function fetchStandardItemPrices(itemIds: string[]) {
  if (itemIds.length === 0) return [];
  const { data, error } = await supabase
    .from("item_prices")
    .select("item_id, size_id, price, is_available")
    .in("item_id", itemIds).eq("item_type", "standard_item").eq("is_available", true);
  if (error) throw error;
  return data || [];
}

export async function fetchCategorySettings(categoryId: string) {
  const { data, error } = await supabase
    .from("categories")
    .select("display_mode, allow_quantity_selector")
    .eq("id", categoryId).single();
  if (error) throw error;
  return data;
}

// ============================================
// Option groups + items (for ProductCustomizationModal)
// ============================================

export async function fetchOptionGroupsWithItems(categoryId: string, storeId: string) {
  const { data: groupsData, error: groupsError } = await supabase
    .from("category_option_groups")
    .select("id, name, selection_type, is_required, min_selections, max_selections, display_order, is_primary, show_item_images, display_mode, item_layout")
    .eq("category_id", categoryId)
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("display_order");

  if (groupsError) throw groupsError;
  const groups = groupsData || [];

  if (groups.length === 0) return { groups: [], itemsByGroup: {} };

  const groupIds = groups.map(g => g.id);
  const { data: itemsData, error: itemsError } = await supabase
    .from("category_option_items")
    .select("id, group_id, name, description, image_url, additional_price, promotional_price, promotion_start_at, promotion_end_at")
    .in("group_id", groupIds)
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("display_order");

  if (itemsError) throw itemsError;

  const itemsByGroup: Record<string, any[]> = {};
  (itemsData || []).forEach((item: any) => {
    if (!itemsByGroup[item.group_id]) itemsByGroup[item.group_id] = [];
    itemsByGroup[item.group_id].push(item);
  });
  return { groups, itemsByGroup };
}

export async function checkUpsellExists(storeId: string, categoryId: string): Promise<boolean> {
  const { data } = await supabase
    .from("upsell_modals")
    .select("id")
    .eq("store_id", storeId)
    .eq("trigger_category_id", categoryId)
    .eq("is_active", true)
    .limit(1);
  return (data?.length || 0) > 0;
}

// ============================================
// Pizza flavors with join (for UnifiedFlowDrawer)
// ============================================

export async function fetchPizzaFlavorsForFlow(categoryId: string, sizeId: string) {
  const { data, error } = await supabase
    .from("pizza_flavors")
    .select(`
      id, name, description, image_url, flavor_type, is_premium,
      item_prices!inner(price, surcharge, is_available, size_id)
    `)
    .eq("category_id", categoryId)
    .eq("is_active", true)
    .eq("item_prices.item_type", "flavor")
    .order("display_order");

  if (error) {
    // Fallback: fetch flavors and prices separately if join fails
    return fetchPizzaFlavorsWithPrices(categoryId, sizeId);
  }

  return (data || []).map((flavor: any) => {
    const priceData = flavor.item_prices?.find(
      (p: any) => p.size_id === sizeId && p.is_available !== false
    );
    return {
      id: flavor.id, name: flavor.name, description: flavor.description,
      image_url: flavor.image_url, flavor_type: flavor.flavor_type,
      is_premium: flavor.is_premium, price: priceData?.price || 0, surcharge: priceData?.surcharge || 0,
    };
  });
}

// ============================================
// Doughs with prices
// ============================================

export async function fetchDoughsWithPrices(categoryId: string, sizeId: string) {
  if (!sizeId) return [];
  const { data: doughs } = await supabase
    .from("pizza_doughs")
    .select("id, name, description")
    .eq("category_id", categoryId)
    .eq("is_active", true)
    .order("display_order");

  if (!doughs?.length) return [];
  const doughIds = doughs.map(d => d.id);
  const { data: prices } = await supabase
    .from("item_prices")
    .select("item_id, price")
    .in("item_id", doughIds)
    .eq("size_id", sizeId)
    .eq("item_type", "dough")
    .eq("is_available", true);

  const priceMap = new Map((prices || []).map((p: any) => [p.item_id, p.price || 0]));
  return doughs
    .filter(d => priceMap.has(d.id))
    .map((dough: any) => ({
      id: dough.id, name: dough.name, description: dough.description,
      price: priceMap.get(dough.id) || 0,
    }));
}

// ============================================
// Additionals (flat list for upsell modals)
// ============================================

const EXCLUDED_GROUP_NAMES = [
  "borda", "bordas", "massa", "massas", "tamanho", "tamanhos", "sabor", "sabores"
];

export async function fetchCategoryAdditionals(storeId: string, categoryId: string) {
  const { data: groups, error: groupsError } = await supabase
    .from("category_option_groups")
    .select("id, name")
    .eq("store_id", storeId)
    .eq("category_id", categoryId)
    .eq("is_active", true)
    .eq("is_primary", false)
    .order("display_order");

  if (groupsError) throw groupsError;
  if (!groups || groups.length === 0) return [];

  const filteredGroups = groups.filter(g =>
    !EXCLUDED_GROUP_NAMES.includes(g.name.toLowerCase().trim())
  );
  if (filteredGroups.length === 0) return [];

  const groupIds = filteredGroups.map(g => g.id);
  const groupMap = new Map(filteredGroups.map(g => [g.id, g.name]));

  const { data: items, error: itemsError } = await supabase
    .from("category_option_items")
    .select("id, name, description, additional_price, image_url, group_id")
    .in("group_id", groupIds)
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("display_order");

  if (itemsError) throw itemsError;

  return (items || []).map((item: any) => ({
    id: item.id, name: item.name, description: item.description,
    price: item.additional_price || 0, image_url: item.image_url,
    group_name: groupMap.get(item.group_id) || "Adicionais",
  }));
}

// ============================================
// Option groups (full, for UnifiedFlowDrawer)
// ============================================

export async function fetchOptionGroupsFull(
  categoryId: string, storeId: string, itemId?: string | null
) {
  const { data: groups, error: groupsError } = await supabase
    .from("category_option_groups")
    .select("id, name, selection_type, is_required, min_selections, max_selections, show_item_images")
    .eq("category_id", categoryId)
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("display_order");

  if (groupsError) throw groupsError;
  if (!groups || groups.length === 0) return [];

  let hiddenGroupIds: Set<string> = new Set();
  if (itemId) {
    const { data: overrides } = await supabase
      .from("item_option_overrides")
      .select("option_group_id")
      .eq("item_id", itemId)
      .eq("store_id", storeId)
      .eq("is_hidden", true);
    if (overrides && overrides.length > 0) {
      hiddenGroupIds = new Set(overrides.map(o => o.option_group_id));
    }
  }

  const visibleGroups = groups.filter(g => !hiddenGroupIds.has(g.id));
  if (visibleGroups.length === 0) return [];

  const groupIds = visibleGroups.map(g => g.id);
  const { data: items, error: itemsError } = await supabase
    .from("category_option_items")
    .select("id, group_id, name, description, image_url, additional_price, promotional_price")
    .in("group_id", groupIds)
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("display_order");

  if (itemsError) throw itemsError;

  return visibleGroups.map(g => ({
    ...g,
    items: (items || [])
      .filter(i => i.group_id === g.id)
      .map(i => ({
        id: i.id, name: i.name, description: i.description,
        image_url: i.image_url, price: i.additional_price || 0,
        promotional_price: i.promotional_price,
      })),
  }));
}

// ============================================
// Additionals as option groups (for UnifiedFlowDrawer)
// ============================================

export async function fetchAdditionalsAsGroups(categoryId: string, storeId: string) {
  const { data: groups, error: groupsError } = await supabase
    .from("category_option_groups")
    .select("id, name, selection_type, is_required, min_selections, max_selections, show_item_images")
    .eq("category_id", categoryId)
    .eq("store_id", storeId)
    .eq("is_active", true)
    .eq("is_primary", false)
    .order("display_order");

  if (groupsError) throw groupsError;
  if (!groups || groups.length === 0) return [];

  const filteredGroups = groups.filter(g =>
    !EXCLUDED_GROUP_NAMES.includes(g.name.toLowerCase().trim())
  );
  if (filteredGroups.length === 0) return [];

  const groupIds = filteredGroups.map(g => g.id);
  const { data: items, error: itemsError } = await supabase
    .from("category_option_items")
    .select("id, group_id, name, description, image_url, additional_price, promotional_price")
    .in("group_id", groupIds)
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("display_order");

  if (itemsError) throw itemsError;

  return filteredGroups.map(g => ({
    ...g,
    items: (items || [])
      .filter(i => i.group_id === g.id)
      .map(i => ({
        id: i.id, name: i.name, description: i.description,
        image_url: i.image_url, price: i.additional_price || 0,
        promotional_price: i.promotional_price,
      })),
  }));
}

// ============================================
// Flow configurations
// ============================================

export async function fetchFlowConfigurations(categoryId: string, storeId: string) {
  const { data, error } = await supabase
    .from("flow_configurations")
    .select("*")
    .eq("category_id", categoryId)
    .eq("store_id", storeId)
    .eq("is_enabled", true)
    .order("step_order");
  if (error) throw error;
  return data || [];
}

// ============================================
// Upsell Modals
// ============================================

export async function fetchUpsellModals(storeId: string, triggerCategoryId: string) {
  const { data, error } = await (supabase as any)
    .from("upsell_modals")
    .select("*")
    .eq("store_id", storeId)
    .eq("is_active", true)
    .eq("trigger_category_id", triggerCategoryId)
    .order("display_order");
  if (error) throw error;
  return data || [];
}

export async function fetchUpsellModalProducts(storeId: string, modal: any) {
  let categoryIds: string[] = [];
  if (modal.target_category_id) {
    categoryIds = [modal.target_category_id];
  } else if (modal.modal_type === "drink") {
    const { data: cats } = await supabase
      .from("categories")
      .select("id, name")
      .eq("store_id", storeId)
      .eq("is_active", true);
    categoryIds = (cats || [])
      .filter((c: any) =>
        c.name.toLowerCase().includes("bebida") ||
        c.name.toLowerCase().includes("drink") ||
        c.name.toLowerCase().includes("refrigerante") ||
        c.name.toLowerCase().includes("suco")
      )
      .map((c: any) => c.id);
    if (categoryIds.length === 0) return [];
  }

  let query = supabase
    .from("products")
    .select("id, name, price, promotional_price, image_url, category_id")
    .eq("store_id", storeId)
    .eq("is_available", true);

  if (categoryIds.length > 0) {
    query = query.in("category_id", categoryIds);
  }

  const { data, error } = await query
    .order("is_featured", { ascending: false })
    .limit(modal.max_products || 6);
  if (error) throw error;

  if (data && data.length > 0) {
    const uniqueCatIds = [...new Set(data.map((p: any) => p.category_id).filter(Boolean))] as string[];
    const { data: catsData } = await supabase
      .from("categories")
      .select("id, name")
      .in("id", uniqueCatIds);
    const catMap = new Map((catsData || []).map((c: any) => [c.id, c.name]));
    return data.map((p: any) => ({
      id: p.id, name: p.name, price: p.price, promotional_price: p.promotional_price,
      image_url: p.image_url, category_id: p.category_id || "",
      category_name: catMap.get(p.category_id!) || "Produto",
    }));
  }
  return [];
}

export async function fetchCategoryUpsells(categoryId: string, storeId: string) {
  const { data, error } = await supabase
    .from("upsell_modals")
    .select("*")
    .eq("store_id", storeId)
    .eq("trigger_category_id", categoryId)
    .eq("is_active", true)
    .not("modal_type", "in", '("edge","dough","additional")')
    .order("display_order");

  if (error) throw error;
  if (!data || data.length === 0) return [];

  const upsells = [];
  for (const modal of data) {
    let products: any[] = [];
    if (modal.target_category_id) {
      const { data: prods } = await supabase
        .from("products")
        .select("id, name, price, promotional_price, image_url, category_id")
        .eq("category_id", modal.target_category_id)
        .eq("store_id", storeId)
        .eq("is_available", true)
        .order("is_featured", { ascending: false })
        .limit(modal.max_products || 6);
      if (prods) {
        const { data: cat } = await supabase
          .from("categories")
          .select("name")
          .eq("id", modal.target_category_id)
          .single();
        products = prods.map((p: any) => ({
          id: p.id, name: p.name, price: p.price, promotional_price: p.promotional_price,
          image_url: p.image_url, category_name: cat?.name || "Produto",
        }));
      }
    }
    upsells.push({
      id: modal.id, title: modal.title, description: modal.description,
      icon: modal.icon, button_text: modal.button_text,
      secondary_button_text: modal.secondary_button_text,
      target_category_id: modal.target_category_id,
      primary_redirect_category_id: modal.primary_redirect_category_id,
      secondary_redirect_category_id: modal.secondary_redirect_category_id,
      products,
    });
  }
  return upsells;
}

// ============================================
// Item prices (generic)
// ============================================

export async function fetchItemPrices(itemIds: string[], itemType: string) {
  if (itemIds.length === 0) return [];
  const { data, error } = await supabase
    .from("item_prices")
    .select("item_id, size_id, price, is_available")
    .in("item_id", itemIds)
    .eq("item_type", itemType)
    .eq("is_available", true);
  if (error) throw error;
  return data || [];
}
