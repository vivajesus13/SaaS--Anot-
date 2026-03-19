// Product Detail Drawer — FSW Donalds-inspired reconstruction
// Full-page sheet on mobile, dialog on desktop
import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, ChefHat } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCartActions } from "@/contexts/CartContext";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { formatCurrency } from "@/shared/lib/formatters";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import DynamicUpsellModal from "./DynamicUpsellModal";

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  promotional_price: number | null;
  image_url: string | null;
  category_id?: string | null;
}

interface Props {
  product: Product;
  categoryName: string;
  storeId: string;
  storeName?: string;
  storeLogoUrl?: string | null;
  isOpen: boolean;
  onClose: () => void;
  onNavigateToCategory?: (categoryId: string) => void;
}

export default function ProductDetailDrawer({
  product,
  categoryName,
  storeId,
  storeName,
  storeLogoUrl,
  isOpen,
  onClose,
  onNavigateToCategory,
}: Props) {
  const { slug } = useParams<{ slug: string }>();
  const isMobile = useIsMobile();
  const [quantity, setQuantity] = useState(1);
  const [showUpsell, setShowUpsell] = useState(false);
  const { addToCart, openCartDrawer } = useCartActions();

  // Reset state when product changes
  useEffect(() => {
    if (isOpen) {
      setQuantity(1);
      setShowUpsell(false);
    }
  }, [isOpen, product.id]);

  const basePrice = product.promotional_price ?? product.price;
  const totalPrice = basePrice * quantity;

  const handleAddToCart = async () => {
    const success = await addToCart({
      id: product.id,
      product_id: product.id,
      name: product.name,
      price: basePrice,
      quantity: quantity,
      category: categoryName,
      description: product.description || undefined,
      image_url: product.image_url || undefined,
    });

    if (!success) return;

    toast.success("Adicionado ao carrinho!");

    // Check if upsell modals exist for this category
    if (product.category_id && storeId) {
      const { data: upsellModals } = await import("@/integrations/supabase/client").then(m =>
        m.supabase
          .from("upsell_modals")
          .select("id")
          .eq("store_id", storeId)
          .eq("trigger_category_id", product.category_id)
          .eq("is_active", true)
          .limit(1)
      );

      if (upsellModals && upsellModals.length > 0) {
        setShowUpsell(true);
      } else {
        onClose();
        openCartDrawer();
      }
    } else {
      onClose();
      openCartDrawer();
    }
  };

  const handleUpsellClose = () => {
    setShowUpsell(false);
    onClose();
    openCartDrawer();
  };

  // ── Product content — FSW Donalds aesthetic ──
  const productContent = (
    <div className="storefront-theme flex flex-col h-full min-h-0 bg-background">
      {/* Product Image — large, muted background */}
      <div className="relative h-72 w-full bg-muted flex-shrink-0 overflow-hidden">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-contain p-4"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center bg-muted">
            <span className="text-7xl">🍽️</span>
          </div>
        )}
        {/* Back button */}
        <button
          onClick={onClose}
          className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-background/80 backdrop-blur-sm transition-transform active:scale-90"
        >
          <ChevronLeft className="h-5 w-5 text-foreground" />
        </button>
      </div>

      {/* Floating rounded content section */}
      <div className="relative -mt-4 rounded-t-3xl bg-background flex-1 overflow-y-auto">
        <div className="px-5 pt-5 pb-32">
          {/* Store badge */}
          {(storeName || storeLogoUrl) && (
            <div className="flex items-center gap-2">
              {storeLogoUrl && (
                <img
                  src={storeLogoUrl}
                  alt={storeName || ""}
                  className="h-5 w-5 rounded-full object-cover"
                />
              )}
              <span className="text-xs text-muted-foreground">
                {storeName || categoryName}
              </span>
            </div>
          )}

          {/* Product name */}
          <h1 className="mt-1 text-xl font-bold text-foreground">{product.name}</h1>

          {/* Price + Quantity selector */}
          <div className="mt-3 flex items-center justify-between">
            <div>
              {product.promotional_price && product.promotional_price < product.price && (
                <p className="text-sm text-muted-foreground line-through">
                  {formatCurrency(product.price)}
                </p>
              )}
              <p className="text-xl font-bold text-foreground">
                {formatCurrency(totalPrice)}
              </p>
            </div>

            {/* Quantity controls — ChevronLeft/Right style */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-accent"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="w-6 text-center font-semibold text-foreground">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => q + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* About section */}
          {product.description && (
            <div className="mt-6">
              <h2 className="text-sm font-bold text-foreground">Sobre</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {product.description}
              </p>
            </div>
          )}

          {/* Ingredients section */}
          {product.description && (
            <div className="mt-6">
              <div className="flex items-center gap-2">
                <ChefHat className="h-4 w-4 text-foreground" />
                <h2 className="text-sm font-bold text-foreground">Ingredientes</h2>
              </div>
              <ul className="mt-2 space-y-1">
                {product.description.split(/[,;.]/).filter(i => i.trim()).map((ingredient, idx) => (
                  <li
                    key={idx}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <span className="text-muted-foreground">•</span>
                    {ingredient.trim()}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Fixed Add to Cart Button */}
      <div className="absolute bottom-0 left-0 right-0 z-40 bg-background px-5 pb-6 pt-3">
        <button
          onClick={handleAddToCart}
          className="w-full rounded-full bg-primary py-3.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Adicionar à Sacola
        </button>
      </div>
    </div>
  );

  return (
    <>
      {isMobile ? (
        <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
          <SheetContent side="bottom" className="storefront-theme h-[95vh] rounded-t-3xl p-0">
            <SheetHeader className="sr-only">
              <SheetTitle>{product.name}</SheetTitle>
            </SheetHeader>
            {productContent}
          </SheetContent>
        </Sheet>
      ) : (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
          <DialogContent className="storefront-theme max-w-lg p-0 overflow-hidden gap-0 max-h-[90vh]">
            <DialogHeader className="sr-only">
              <DialogTitle>{product.name}</DialogTitle>
            </DialogHeader>
            {productContent}
          </DialogContent>
        </Dialog>
      )}

      {/* Upsell Modal */}
      {showUpsell && product.category_id && storeId && (
        <DynamicUpsellModal
          storeId={storeId}
          triggerCategoryId={product.category_id}
          onClose={handleUpsellClose}
          onNavigateToCategory={onNavigateToCategory}
          onGoToCart={openCartDrawer}
        />
      )}
    </>
  );
}
