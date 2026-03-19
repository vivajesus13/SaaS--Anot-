import { useCart, useCartTotals } from "@/contexts/CartContext";
import { formatCurrency } from "@/shared/lib/formatters";
import { ShoppingBag } from "lucide-react";

/**
 * Compact order summary shown in the desktop sidebar during checkout steps.
 * Shows cart items count and subtotal to keep the user oriented.
 */
export default function CheckoutOrderSummary() {
  const { cart, serviceType } = useCart();
  const { totalPrice } = useCartTotals();

  if (cart.length === 0) return null;

  return (
    <div className="bg-card rounded-xl border border-border p-4 space-y-3">
      <div className="flex items-center gap-2">
        <ShoppingBag className="w-4 h-4 text-primary" />
        <h3 className="font-semibold text-foreground text-sm">Seu Pedido</h3>
        <span className="text-xs text-muted-foreground ml-auto">
          {cart.length} {cart.length === 1 ? "item" : "itens"}
        </span>
      </div>

      <div className="space-y-2 max-h-48 overflow-y-auto">
        {cart.map((item, index) => (
          <div key={`${item.id}-${index}`} className="flex justify-between items-start text-sm">
            <span className="text-muted-foreground">
              {item.quantity}x {item.name}
            </span>
            <span className="text-foreground font-medium whitespace-nowrap ml-2">
              {formatCurrency(item.price * item.quantity)}
            </span>
          </div>
        ))}
      </div>

      <div className="border-t border-border pt-2 flex justify-between text-sm">
        <span className="text-muted-foreground">Subtotal</span>
        <span className="font-semibold text-foreground">{formatCurrency(totalPrice)}</span>
      </div>

      {serviceType === "delivery" && (
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Taxa de entrega</span>
          <span>A calcular</span>
        </div>
      )}
    </div>
  );
}
