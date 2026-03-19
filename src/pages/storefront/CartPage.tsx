import { useParams } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { useQuery } from "@tanstack/react-query";
import { fetchStoreMinOrder, fetchDeliveryAreas } from "@/modules/storefront/api/storeApi";
import { formatCurrency } from "@/shared/lib/formatters";
import { ArrowLeft, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import CartItem from "@/modules/storefront/components/cart/CartItem";
import EmptyCart from "@/modules/storefront/components/cart/EmptyCart";
import { useSafeNavigate } from "@/shared/hooks/useSafeNavigate";
import { useIsMobile } from "@/shared/hooks/use-mobile";

export default function CartPage() {
  const { slug } = useParams<{ slug: string }>();
  const { navigate, safeGoBack } = useSafeNavigate();
  const isMobile = useIsMobile();
  const {
    cart,
    updateQuantity,
    removeFromCart,
    totalItems,
    totalPrice,
    serviceType,
    clearIncompleteOrder,
    updateIncompleteOrder
  } = useCart();

  const { data: store } = useQuery({
    queryKey: ["store-cart", slug],
    queryFn: () => fetchStoreMinOrder(slug!),
    enabled: !!slug,
  });

  const { data: deliveryAreas } = useQuery({
    queryKey: ["delivery-areas-cart", store?.id],
    queryFn: () => fetchDeliveryAreas(store!.id),
    enabled: !!store?.id,
  });

  const handleCheckout = async () => {
    clearIncompleteOrder();

    const baseOrderData = {
      cart,
      serviceType,
      totalPrice,
    };

    if (serviceType === 'delivery') {
      const savedUserData = localStorage.getItem('checkoutData');
      if (savedUserData) {
        try {
          const parsedData = JSON.parse(savedUserData);
          if (parsedData.address && parsedData.address.neighborhood) {
            const matchingArea = deliveryAreas?.find(
              (area) => area.name.toLowerCase() === parsedData.address.neighborhood.toLowerCase()
            );
            const deliveryFee = matchingArea?.fee || 0;

            updateIncompleteOrder({
              ...baseOrderData,
              deliveryFee,
              finalTotal: totalPrice + deliveryFee,
              customerName: parsedData.customerName,
              customerPhone: parsedData.customerPhone,
              address: parsedData.address,
            });
            navigate(`/cardapio/${slug}/finalizar/endereco`);
            return;
          }
        } catch (e) {
          console.error("Erro nos dados salvos, limpando.", e);
          localStorage.removeItem('checkoutData');
        }
      }

      updateIncompleteOrder({
        ...baseOrderData,
        deliveryFee: 0,
        finalTotal: totalPrice,
      });
      navigate(`/cardapio/${slug}/finalizar`);

    } else {
      updateIncompleteOrder({
        ...baseOrderData,
        deliveryFee: 0,
        finalTotal: totalPrice,
      });
      navigate(`/cardapio/${slug}/finalizar/endereco`);
    }
  };

  const handleAddMoreItems = () => {
    navigate(`/cardapio/${slug}`);
  };

  const handleSelectDrink = () => {
    navigate(`/cardapio/${slug}`, { state: { selectCategory: 'bebidas' } });
  };

  if (cart.length === 0) {
    return <EmptyCart />;
  }

  /* ─── Order summary panel (reused on mobile footer + desktop sidebar) ─── */
  const orderSummaryContent = (
    <div className="bg-card rounded-xl border border-border p-4 space-y-3">
      <h3 className="font-semibold text-foreground text-sm">Resumo</h3>
      <div className="space-y-2">
        <div className="flex justify-between text-foreground text-sm">
          <span>Subtotal</span>
          <span>{formatCurrency(totalPrice)}</span>
        </div>
        {serviceType === 'delivery' && (
          <div className="flex justify-between text-muted-foreground text-sm">
            <span>Taxa de entrega</span>
            <span>A calcular</span>
          </div>
        )}
      </div>
    </div>
  );

  const checkoutCta = (
    <Button
      onClick={handleCheckout}
      className="w-full h-14 rounded-2xl text-lg font-semibold shadow-lg"
    >
      <div className="flex items-center justify-between w-full px-2">
        <div className="text-left">
          <span className="text-xs opacity-80 block">Total</span>
          <span className="font-bold">{formatCurrency(totalPrice)}</span>
        </div>
        <span>Finalizar Pedido</span>
      </div>
    </Button>
  );

  const drinkSuggestion = !cart.some(item => item.category === 'bebidas') && (
    <div className="p-4 rounded-2xl bg-accent/50 border border-accent">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-2xl">🥤</span>
        <h3 className="font-semibold text-foreground">Que tal uma bebida?</h3>
      </div>
      <p className="text-sm text-muted-foreground mb-3">
        Complete seu pedido com uma bebida gelada!
      </p>
      <Button
        onClick={handleSelectDrink}
        size="sm"
        className="w-full rounded-lg h-8 text-xs"
      >
        Escolher Bebida
      </Button>
    </div>
  );

  const cartItemsList = (
    <div className="space-y-4">
      {cart.map((item) => (
        <div key={item.id}>
          <CartItem
            item={item}
            onUpdateQuantity={updateQuantity}
            onRemove={removeFromCart}
          />
        </div>
      ))}

      <Button
        variant="outline"
        onClick={handleAddMoreItems}
        className="w-full h-12 border-dashed border-2 text-muted-foreground hover:text-foreground"
      >
        <PlusCircle className="w-5 h-5 mr-2" />
        Adicionar mais itens
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-muted font-storefront antialiased">
      {/* Header */}
      <div className="bg-card border-b border-border">
        <div className={isMobile ? "max-w-2xl mx-auto px-4 py-4" : "max-w-4xl mx-auto px-6 py-4"}>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => safeGoBack(`/cardapio/${slug}`)}
            className="rounded-lg w-8 h-8"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className={isMobile ? "text-center -mt-6" : "text-center -mt-6"}>
            <h1 className="text-xl font-bold text-foreground">Seu Pedido</h1>
            <p className="text-sm text-muted-foreground">
              {totalItems} {totalItems === 1 ? 'item' : 'itens'}
            </p>
          </div>
        </div>
      </div>

      {/* Desktop: 2-column layout */}
      {!isMobile ? (
        <div className="max-w-4xl mx-auto px-6 py-6">
          <div className="flex gap-8 items-start">
            {/* Left: cart items */}
            <div className="flex-1 min-w-0 space-y-4">
              {cartItemsList}
              {drinkSuggestion}
            </div>

            {/* Right: sticky summary + CTA */}
            <div className="w-[320px] flex-shrink-0 sticky top-[80px] space-y-4">
              {orderSummaryContent}
              {checkoutCta}
            </div>
          </div>
        </div>
      ) : (
        /* Mobile: single column */
        <>
          <div className="max-w-2xl mx-auto pb-48">
            <div className="p-4 space-y-4">
              {cartItemsList}
            </div>

            {drinkSuggestion && <div className="mx-4">{drinkSuggestion}</div>}

            <div className="m-4">
              {orderSummaryContent}
            </div>
          </div>

          {/* Mobile fixed checkout button */}
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background to-transparent pt-8 safe-bottom">
            <div className="max-w-2xl mx-auto">
              {checkoutCta}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
