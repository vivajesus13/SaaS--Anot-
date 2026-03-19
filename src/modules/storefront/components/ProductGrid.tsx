// Product Grid - Minimal clean rows matching reference
import { formatCurrency } from "@/shared/lib/formatters";
import { memo, useMemo } from "react";
import { FavoriteButton } from "./FavoriteButton";
import { useFavorites } from "@/modules/storefront/hooks/useFavorites";

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  promotional_price: number | null;
  image_url: string | null;
  isVirtualProduct?: boolean;
  is_featured?: boolean | null;
  primaryOptionId?: string;
  stock_quantity?: number | null;
  min_stock_alert?: number | null;
  has_stock_control?: boolean | null;
}

interface ProductGridProps {
  products: Product[];
  onProductClick: (product: Product) => void;
  updatedProductIds?: Set<string>;
  storeId?: string;
  showFavorites?: boolean;
  filterFavoritesOnly?: boolean;
  displayMode?: "list" | "cards";
  fallbackImageUrl?: string | null;
}

// Clean minimal row - matches reference exactly
const ListProductCard = memo(function ListProductCard({
  product,
  index,
  onClick,
  fallbackImageUrl,
}: {
  product: Product;
  index: number;
  onClick: () => void;
  fallbackImageUrl?: string | null;
}) {
  const hasPromo = product.promotional_price !== null && product.promotional_price < product.price;
  const displayPrice = hasPromo ? product.promotional_price! : product.price;

  const hasStockControl = product.has_stock_control || product.id.startsWith('inv-');
  const isOutOfStock = hasStockControl &&
    product.stock_quantity !== null &&
    product.stock_quantity !== undefined &&
    product.stock_quantity <= 0;

  const imageUrl = product.image_url || fallbackImageUrl;

  return (
    <button
      className={`w-full flex items-start gap-3 py-4 text-left transition-colors active:bg-muted/30 ${isOutOfStock ? 'opacity-40 cursor-not-allowed' : ''}`}
      onClick={() => !isOutOfStock && onClick()}
      disabled={isOutOfStock}
    >
      {/* Text content */}
      <div className="flex-1 min-w-0 space-y-0.5">
        <h3 className="text-[15px] font-semibold leading-snug text-foreground line-clamp-2">
          {product.name}
        </h3>
        {product.description && (
          <p className="text-[13px] text-muted-foreground line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        )}
        <div className="flex items-center gap-2 pt-1.5">
          {hasPromo && (
            <span className="text-muted-foreground/50 line-through text-[13px]">
              {formatCurrency(product.price)}
            </span>
          )}
          <span className={`text-[15px] font-bold ${hasPromo ? 'text-destructive' : 'text-foreground'}`}>
            {formatCurrency(displayPrice)}
          </span>
        </div>
      </div>

      {/* Image */}
      {imageUrl && (
        <div className="relative w-[82px] h-[82px] rounded-lg overflow-hidden bg-muted flex-shrink-0">
          <img
            src={imageUrl}
            alt={product.name}
            className="w-full h-full object-cover"
            loading={index < 6 ? "eager" : "lazy"}
            decoding={index < 6 ? "sync" : "async"}
          />
          {isOutOfStock && (
            <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
              <span className="text-[10px] font-bold text-destructive">ESGOTADO</span>
            </div>
          )}
        </div>
      )}
    </button>
  );
});

// Grid Card Component
const GridProductCard = memo(function GridProductCard({
  product,
  index,
  onClick,
  isFavorite,
  onToggleFavorite,
  showFavorites,
}: {
  product: Product;
  index: number;
  onClick: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  showFavorites: boolean;
}) {
  const hasPromo = product.promotional_price !== null && product.promotional_price < product.price;
  const displayPrice = hasPromo ? product.promotional_price! : product.price;
  const discountPercent = hasPromo
    ? Math.round(((product.price - product.promotional_price!) / product.price) * 100)
    : 0;

  const hasStockControl = product.has_stock_control || product.id.startsWith('inv-');
  const isOutOfStock = hasStockControl &&
    product.stock_quantity !== null &&
    product.stock_quantity !== undefined &&
    product.stock_quantity <= 0;

  return (
    <div
      className={`flex flex-col cursor-pointer rounded-2xl overflow-hidden bg-card shadow-sm border border-border/30 transition-all duration-200 ${isOutOfStock ? 'opacity-50 cursor-not-allowed' : 'active:scale-[0.98]'}`}
      onClick={() => !isOutOfStock && onClick()}
    >
      <div className="relative aspect-[4/3] w-full bg-muted overflow-hidden">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover"
            loading={index < 8 ? "eager" : "lazy"}
            decoding={index < 8 ? "sync" : "async"}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-muted">
            <span className="text-4xl text-muted-foreground">🍽️</span>
          </div>
        )}
        {hasPromo && discountPercent > 0 && (
          <div className="absolute top-2 left-2 bg-destructive text-destructive-foreground text-[11px] font-bold px-2.5 py-1 rounded-full">
            -{discountPercent}%
          </div>
        )}
        {showFavorites && !product.isVirtualProduct && (
          <div onClick={(e) => e.stopPropagation()} className="absolute top-2 right-2">
            <FavoriteButton isFavorite={isFavorite} onToggle={onToggleFavorite} size="sm" />
          </div>
        )}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
            <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-foreground/80 text-background">Esgotado</span>
          </div>
        )}
      </div>
      <div className="p-3 flex flex-col gap-1">
        <h3 className="font-semibold text-foreground text-[14px] leading-tight line-clamp-2">{product.name}</h3>
        {product.description && (
          <p className="text-[12px] text-muted-foreground line-clamp-2 leading-snug">{product.description}</p>
        )}
        <div className="mt-1.5 flex items-center gap-2">
          {hasPromo && (
            <span className="text-muted-foreground/60 line-through text-[12px]">{formatCurrency(product.price)}</span>
          )}
          <span className={`font-bold text-[14px] ${hasPromo ? 'text-success' : 'text-foreground'}`}>
            {formatCurrency(displayPrice)}
          </span>
        </div>
      </div>
    </div>
  );
});

function ProductGrid({
  products,
  onProductClick,
  updatedProductIds,
  storeId,
  showFavorites = true,
  filterFavoritesOnly = false,
  displayMode = "list",
  fallbackImageUrl,
}: ProductGridProps) {
  const { isFavorite, toggleFavorite } = useFavorites(storeId);

  const displayProducts = useMemo(() => {
    if (!filterFavoritesOnly) return products;
    return products.filter(p => isFavorite(p.id));
  }, [products, filterFavoritesOnly, isFavorite]);

  if (displayProducts.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground p-4">
        <div className="text-4xl mb-3">{filterFavoritesOnly ? "💔" : "😔"}</div>
        <p className="font-medium text-foreground">
          {filterFavoritesOnly ? "Nenhum favorito ainda" : "Nada encontrado"}
        </p>
        <p className="text-sm text-muted-foreground mt-1">
          {filterFavoritesOnly ? "Toque no ❤️ para adicionar favoritos" : "Tente outra busca"}
        </p>
      </div>
    );
  }

  // Grid Mode
  if (displayMode === "cards") {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4 pb-4">
        {displayProducts.map((product, index) => (
          <GridProductCard
            key={product.id}
            product={product}
            index={index}
            onClick={() => onProductClick(product)}
            isFavorite={isFavorite(product.id)}
            onToggleFavorite={() => toggleFavorite(product.id)}
            showFavorites={showFavorites}
          />
        ))}
      </div>
    );
  }

  // List Mode - Clean minimal rows with subtle dividers
  return (
    <div className="px-4">
      {displayProducts.map((product, index) => (
        <div key={product.id}>
          <ListProductCard
            product={product}
            index={index}
            onClick={() => onProductClick(product)}
            fallbackImageUrl={fallbackImageUrl}
          />
          {index < displayProducts.length - 1 && (
            <div className="h-px bg-border/30" />
          )}
        </div>
      ))}
    </div>
  );
}

export default memo(ProductGrid);
