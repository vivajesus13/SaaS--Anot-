import { useState, useMemo, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useCartTotals } from "@/contexts/CartContext";
import { useStoreStatus } from "@/modules/storefront/contexts/StoreStatusContext";
import { useStorefrontData } from "@/modules/storefront/hooks/useStorefrontData";
import { useStorefrontUI, createVirtualProducts } from "@/modules/storefront/hooks/useStorefrontUI";
import { fetchStoreThemeColor } from "@/modules/storefront/api";
import { getStorefrontThemeVars } from "@/shared/lib/storefrontTheme";
import { useQuery } from "@tanstack/react-query";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import StorefrontSkeleton from "@/modules/storefront/components/StorefrontSkeleton";
import ClosedOverlay from "@/modules/storefront/components/ClosedOverlay";
import OrdersModal from "@/modules/storefront/components/OrdersModal";
import ReviewsModal from "@/modules/storefront/components/ReviewsModal";
import AboutModal from "@/modules/storefront/components/AboutModal";
import StorefrontHeader from "@/modules/storefront/components/StorefrontHeader";
import InlineStickyNav from "@/modules/storefront/components/InlineStickyNav";
import ProductGrid from "@/modules/storefront/components/ProductGrid";
import DesktopCartSidebar from "@/modules/storefront/components/DesktopCartSidebar";
import DesktopFixedNav from "@/modules/storefront/components/DesktopFixedNav";
import BottomNavigation from "@/modules/storefront/components/BottomNavigation";
import CartFloatingButton from "@/modules/storefront/components/CartFloatingButton";

export default function StorefrontPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { totalItems } = useCartTotals();
  const { setStoreData, isOpen: isStoreOpen } = useStoreStatus();
  const { store, content, loading } = useStorefrontData(slug);

  const categories = content?.categories || [];
  const products = content?.products || [];
  const categoryHasOptions = content?.categoryHasOptions || new Map<string, boolean>();
  const primaryGroupItems = content?.primaryGroupItems || {};
  const reviewStats = content?.reviewStats;

  const [ordersModalOpen, setOrdersModalOpen] = useState(false);
  const [reviewsModalOpen, setReviewsModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const ui = useStorefrontUI(
    store?.id,
    store?.schedule,
    store?.is_open_override ?? null,
    store?.open_hour ?? null,
    store?.close_hour ?? null,
  );

  const { data: themeData } = useQuery({
    queryKey: ["store-theme-color", store?.id],
    queryFn: () => fetchStoreThemeColor(store!.id),
    enabled: !!store?.id,
    staleTime: 60 * 1000,
  });

  const storeThemeStyles = useMemo(() => getStorefrontThemeVars(themeData), [themeData]);

  // Auto-select first category
  useEffect(() => {
    if (categories.length > 0 && !selectedCategoryId) {
      setSelectedCategoryId(categories[0].id);
    }
  }, [categories, selectedCategoryId]);

  // Sync store data to context
  useEffect(() => {
    if (!store) return;
    setStoreData({
      schedule: store.schedule,
      is_open_override: store.is_open_override,
      open_hour: store.open_hour,
      close_hour: store.close_hour,
    });
  }, [store, setStoreData]);

  const categoryProducts = useMemo(
    () => createVirtualProducts(categories, categoryHasOptions, primaryGroupItems),
    [categories, categoryHasOptions, primaryGroupItems],
  );

  const allProducts = useMemo(() => {
    const realProducts = products.map((product) => ({ ...product, isVirtualProduct: false }));
    return [...realProducts, ...categoryProducts];
  }, [products, categoryProducts]);

  const currentProducts = useMemo(() => {
    if (!selectedCategoryId && !searchQuery) return [];

    const hasSingleCategory = categories.length === 1;
    const singleCategoryId = hasSingleCategory ? categories[0]?.id : null;

    return allProducts
      .filter((product) => {
        const isUncategorized = product.category_id === null || product.category_id === undefined;
        const matchesCategory = !selectedCategoryId ||
          product.category_id === selectedCategoryId ||
          (hasSingleCategory && selectedCategoryId === singleCategoryId && isUncategorized);

        const matchesSearch = !searchQuery ||
          product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.description?.toLowerCase().includes(searchQuery.toLowerCase());

        return matchesCategory && matchesSearch;
      })
      .sort((a: any, b: any) => (a.display_order ?? 9999) - (b.display_order ?? 9999));
  }, [allProducts, selectedCategoryId, searchQuery, categories]);

  const handleProductClick = useCallback((product: any) => {
    navigate(`/cardapio/${slug}/produto/${product.id}`);
  }, [navigate, slug]);

  const handleCategorySelect = useCallback((categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setSearchQuery("");
  }, []);

  const handleDesktopNavigate = useCallback((tab: "inicio" | "promocoes" | "pedidos" | "perfil") => {
    if (tab === "promocoes") navigate(`/cardapio/${slug}/promocoes`);
    else if (tab === "pedidos") setOrdersModalOpen(true);
    else if (tab === "perfil") setAboutModalOpen(true);
  }, [navigate, slug]);

  if (loading) return <StorefrontSkeleton />;

  if (!store) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">Loja não encontrada</h1>
          <p className="text-muted-foreground">Verifique o link e tente novamente.</p>
        </div>
      </div>
    );
  }

  const currentCategory = categories.find((c) => c.id === selectedCategoryId);
  const isDesktop = !isMobile; // md+ breakpoint (768px)

  return (
    <div className="storefront-theme min-h-screen bg-background" style={storeThemeStyles}>
      {/* Desktop top nav */}
      {isDesktop && (
        <DesktopFixedNav
          onNavigate={handleDesktopNavigate}
          activeNav="inicio"
        />
      )}

      {/* Main container */}
      <div className={isDesktop ? "max-w-6xl mx-auto px-6 pt-14" : ""}>
        {/* Header / Banner */}
        <StorefrontHeader
          store={store}
          reviewStats={reviewStats}
          onStoreInfoClick={() => setAboutModalOpen(true)}
        />

        {/* Sticky category nav */}
        <InlineStickyNav
          categories={categories}
          activeCategoryId={selectedCategoryId}
          onCategorySelect={handleCategorySelect}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        {!isStoreOpen && <ClosedOverlay nextOpeningTime={ui.nextOpeningTime} />}

        {/* Desktop: 2-column layout — Products + Cart Sidebar */}
        {isDesktop ? (
          <div className="flex gap-6 items-start pb-12">
            {/* Main content area */}
            <div className="flex-1 min-w-0">
              {currentCategory && (
                <div className="px-4 pt-3 pb-1">
                  <h2 className="text-lg font-bold text-foreground">{currentCategory.name}</h2>
                </div>
              )}
              <ProductGrid
                products={currentProducts}
                onProductClick={handleProductClick}
                storeId={store.id}
                displayMode="list"
                fallbackImageUrl={null}
              />
            </div>

            {/* Cart sidebar — sticky on desktop */}
            <div className="w-[300px] flex-shrink-0 sticky top-[80px]">
              <DesktopCartSidebar />
            </div>
          </div>
        ) : (
          /* Mobile: single column */
          <>
            {currentCategory && (
              <div className="px-5 pt-1 pb-2">
                <h2 className="text-lg font-bold text-foreground">{currentCategory.name}</h2>
              </div>
            )}
            <div className="pb-32">
              <ProductGrid
                products={currentProducts}
                onProductClick={handleProductClick}
                storeId={store.id}
                displayMode="list"
                fallbackImageUrl={null}
              />
            </div>
          </>
        )}
      </div>

      {/* Mobile: floating cart button + bottom nav */}
      {!isDesktop && (
        <>
          <CartFloatingButton totalItems={totalItems} storeSlug={slug || ""} />
          <BottomNavigation
            activeTab={ui.activeTab}
            onTabChange={ui.handleTabChange}
            onProfileClick={() => setAboutModalOpen(true)}
          />
        </>
      )}

      {/* Modals */}
      {store && ordersModalOpen && (
        <OrdersModal open={ordersModalOpen} onOpenChange={setOrdersModalOpen} storeId={store.id} storeName={store.name} />
      )}
      {store && reviewsModalOpen && (
        <ReviewsModal open={reviewsModalOpen} onOpenChange={setReviewsModalOpen} storeId={store.id} storeName={store.name} />
      )}
      {store && aboutModalOpen && (
        <AboutModal open={aboutModalOpen} onOpenChange={setAboutModalOpen} store={store} />
      )}
    </div>
  );
}
