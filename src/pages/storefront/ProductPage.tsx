import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, ChefHat } from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { useCartActions } from "@/contexts/CartContext";
import { useStorefrontData } from "@/modules/storefront/hooks/useStorefrontData";
import { createVirtualProducts } from "@/modules/storefront/hooks/useStorefrontUI";
import { fetchStoreThemeColor } from "@/modules/storefront/api";
import { getStorefrontThemeVars } from "@/shared/lib/storefrontTheme";
import { formatCurrency } from "@/shared/lib/formatters";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import StorefrontSkeleton from "@/modules/storefront/components/StorefrontSkeleton";

export default function StorefrontProductPage() {
  const { slug, productId } = useParams<{ slug: string; productId: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCartActions();
  const { store, content, loading } = useStorefrontData(slug);
  const [quantity, setQuantity] = useState(1);
  const isMobile = useIsMobile();

  const categories = content?.categories || [];
  const products = content?.products || [];
  const categoryHasOptions = content?.categoryHasOptions || new Map<string, boolean>();
  const primaryGroupItems = content?.primaryGroupItems || {};

  const { data: themeData } = useQuery({
    queryKey: ["store-theme-color", store?.id],
    queryFn: () => fetchStoreThemeColor(store!.id),
    enabled: !!store?.id,
    staleTime: 60 * 1000,
  });

  const storeThemeStyles = useMemo(() => getStorefrontThemeVars(themeData), [themeData]);

  const categoryProducts = useMemo(
    () => createVirtualProducts(categories, categoryHasOptions, primaryGroupItems),
    [categories, categoryHasOptions, primaryGroupItems],
  );

  const allProducts = useMemo(() => {
    const realProducts = products.map((product) => ({ ...product, isVirtualProduct: false }));
    return [...realProducts, ...categoryProducts];
  }, [products, categoryProducts]);

  const product = allProducts.find((item) => item.id === productId);
  const categoryName = categories.find((category) => category.id === product?.category_id)?.name ?? "Cardápio";

  const ingredients = useMemo(() => {
    const maybeIngredients = (product as any)?.ingredients;
    if (Array.isArray(maybeIngredients) && maybeIngredients.length > 0) return maybeIngredients;
    if (!product?.description) return [];

    const parsed = product.description
      .split(/[,;]+/)
      .map((ingredient) => ingredient.trim())
      .filter(Boolean);

    return parsed.length > 1 ? parsed : [];
  }, [product]);

  if (loading) return <StorefrontSkeleton />;

  if (!store || !product || !slug) {
    return (
      <div className="storefront-theme mx-auto min-h-screen max-w-lg md:max-w-2xl lg:max-w-3xl bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Produto não encontrado</p>
      </div>
    );
  }

  const basePrice = product.promotional_price ?? product.price;
  const totalPrice = basePrice * quantity;

  const handleAddToCart = async () => {
    const success = await addToCart({
      id: product.id,
      product_id: product.id,
      name: product.name,
      price: basePrice,
      quantity,
      category: categoryName,
      description: product.description || undefined,
      image_url: product.image_url || undefined,
    });

    if (!success) return;

    toast.success("Adicionado à sacola!");
    navigate(`/cardapio/${slug}`);
  };

  // Desktop: side-by-side layout. Mobile: stacked.
  return (
    <div className="storefront-theme mx-auto min-h-screen bg-background" style={storeThemeStyles}>
      {isMobile ? (
        /* ─── Mobile layout (original) ─── */
        <>
          <div className="relative h-72 w-full bg-muted">
            {product.image_url ? (
              <img src={product.image_url} alt={product.name} className="h-full w-full object-contain p-4" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-7xl">🍽️</div>
            )}
            <button
              onClick={() => navigate(-1)}
              className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-background/80 backdrop-blur-sm"
            >
              <ChevronLeft className="h-5 w-5 text-foreground" />
            </button>
          </div>

          <div className="relative -mt-4 rounded-t-3xl bg-background px-5 pt-5 pb-32">
            <div className="flex items-center gap-2">
              {store.logo_url && <img src={store.logo_url} alt={store.name} className="h-5 w-5 rounded-full object-cover" />}
              <span className="text-xs text-muted-foreground">{store.name}</span>
            </div>
            <h1 className="mt-1 text-xl font-bold text-foreground">{product.name}</h1>
            <div className="mt-3 flex items-center justify-between">
              <p className="text-xl font-bold text-foreground">{formatCurrency(totalPrice)}</p>
              <QuantityControl quantity={quantity} setQuantity={setQuantity} />
            </div>
            <ProductDetails description={product.description} ingredients={ingredients} />
          </div>

          <div className="fixed bottom-0 left-0 right-0 z-40 bg-background px-5 pb-6 pt-3">
            <div className="mx-auto max-w-lg">
              <button
                onClick={handleAddToCart}
                className="w-full rounded-full bg-primary py-3.5 text-sm font-bold text-primary-foreground"
              >
                Adicionar à Sacola
              </button>
            </div>
          </div>
        </>
      ) : (
        /* ─── Desktop layout: image left, details right ─── */
        <div className="max-w-4xl mx-auto px-6 py-8">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            Voltar ao cardápio
          </button>

          <div className="flex gap-10 items-start">
            {/* Product image */}
            <div className="w-[380px] h-[380px] flex-shrink-0 rounded-2xl bg-muted overflow-hidden flex items-center justify-center">
              {product.image_url ? (
                <img src={product.image_url} alt={product.name} className="w-full h-full object-contain p-6" />
              ) : (
                <span className="text-7xl">🍽️</span>
              )}
            </div>

            {/* Product info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                {store.logo_url && <img src={store.logo_url} alt={store.name} className="h-5 w-5 rounded-full object-cover" />}
                <span className="text-xs text-muted-foreground">{store.name}</span>
              </div>
              <h1 className="text-2xl font-bold text-foreground">{product.name}</h1>

              <div className="mt-4 flex items-center justify-between">
                <p className="text-2xl font-bold text-foreground">{formatCurrency(totalPrice)}</p>
                <QuantityControl quantity={quantity} setQuantity={setQuantity} />
              </div>

              <ProductDetails description={product.description} ingredients={ingredients} />

              <button
                onClick={handleAddToCart}
                className="mt-8 w-full rounded-full bg-primary py-3.5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Adicionar à Sacola · {formatCurrency(totalPrice)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Extracted sub-components ─── */

function QuantityControl({ quantity, setQuantity }: { quantity: number; setQuantity: React.Dispatch<React.SetStateAction<number>> }) {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => setQuantity((c) => Math.max(1, c - 1))}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="w-6 text-center font-semibold text-foreground">{quantity}</span>
      <button
        onClick={() => setQuantity((c) => c + 1)}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function ProductDetails({ description, ingredients }: { description: string | null; ingredients: string[] }) {
  return (
    <>
      {description && (
        <div className="mt-6">
          <h2 className="text-sm font-bold text-foreground">Sobre</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
        </div>
      )}
      {ingredients.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center gap-2">
            <ChefHat className="h-4 w-4 text-foreground" />
            <h2 className="text-sm font-bold text-foreground">Ingredientes</h2>
          </div>
          <ul className="mt-2 space-y-1">
            {ingredients.map((ingredient: string) => (
              <li key={ingredient} className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>•</span>
                {ingredient}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
