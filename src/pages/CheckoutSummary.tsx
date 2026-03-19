import { useState, useCallback, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useCart, AppliedCoupon } from "@/contexts/CartContext";
import { useStoreStatus } from "@/modules/storefront/contexts/StoreStatusContext";
import { useQuery } from "@tanstack/react-query";
import { formatCurrency } from "@/shared/lib/formatters";
import { 
  MapPin, CreditCard, ShoppingBag, Truck, Store, 
  UtensilsCrossed, TicketPercent, X, Loader2, CheckCircle, AlertCircle, Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { motion } from "framer-motion";
import CheckoutLayout from "@/modules/storefront/components/checkout/CheckoutLayout";
import { OrderSuccessAnimation } from "@/modules/storefront/components/checkout/OrderSuccessAnimation";
import { LoyaltyRedemption } from "@/modules/storefront/components/checkout/LoyaltyRedemption";
import { MinOrderCompactBanner } from "@/modules/storefront/components/checkout/MinOrderBanner";
import {
  fetchCheckoutStore,
  fetchCouponByCode,
  fetchCouponUsageCount,
  submitOrder,
  incrementCouponUsage,
  processRewardRedemption,
  processLoyaltyAutoEnroll,
  notifyNewOrder,
} from "@/modules/storefront/api/checkoutApi";
import type { Json } from "@/integrations/supabase/types";

interface AppliedReward {
  rewardId: string;
  rewardName: string;
  pointsUsed: number;
  discountAmount: number;
  discountType: "fixed" | "percentage";
  discountValue: number;
}

const serviceIcons = {
  delivery: Truck,
  pickup: Store,
  dine_in: UtensilsCrossed,
};

const serviceLabels = {
  delivery: "Delivery",
  pickup: "Retirada no Local",
  dine_in: "Consumir no Local",
};

export default function CheckoutSummary() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { cart, incompleteOrder, clearCart, clearIncompleteOrder, updateIncompleteOrder, validateCartStock } = useCart();
  const { isOpen: isStoreOpen, nextOpeningTime } = useStoreStatus();
  const [observations, setObservations] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedOrderNumber, setCompletedOrderNumber] = useState<number | null>(null);
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);
  const [pendingOrderNumber, setPendingOrderNumber] = useState<number | null>(null);
  const [orderCompleted, setOrderCompleted] = useState(false);
  
  // Coupon states
  const [couponCode, setCouponCode] = useState("");
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(
    incompleteOrder?.coupon || null
  );
  
  // Loyalty reward state
  const [appliedReward, setAppliedReward] = useState<AppliedReward | null>(null);
  const [pointsEarned, setPointsEarned] = useState<number>(0);

  const { data: store } = useQuery({
    queryKey: ["store", slug],
    queryFn: () => fetchCheckoutStore(slug!),
    enabled: !!slug,
  });

  // Redirect if missing required data
  const shouldRedirectToPayment = !orderCompleted && !showSuccessAnimation && !incompleteOrder?.paymentMethod;
  const shouldRedirectToMenu = !orderCompleted && !showSuccessAnimation && !shouldRedirectToPayment && !incompleteOrder?.cart?.length;

  useEffect(() => {
    if (shouldRedirectToPayment) {
      navigate(`/cardapio/${slug}/finalizar/pagamento`, { replace: true });
    } else if (shouldRedirectToMenu) {
      navigate(`/cardapio/${slug}`, { replace: true });
    }
  }, [shouldRedirectToPayment, shouldRedirectToMenu, navigate, slug]);

  // Coupon logic
  const hasFreeShipping = appliedCoupon?.discount_type === "free_shipping" || appliedCoupon?.discount_type === "combined";
  const isDeliveryDiscount = appliedCoupon?.discount_type === "delivery_discount";
  
  const deliveryAreaFee = incompleteOrder.deliveryArea?.fee;
  const baseDeliveryFee = incompleteOrder.serviceType === "delivery" 
    ? (deliveryAreaFee !== undefined ? deliveryAreaFee : (store?.delivery_fee || 0)) 
    : 0;
  
  let deliveryFee = baseDeliveryFee;
  let deliveryDiscount = 0;
  if (hasFreeShipping) {
    deliveryFee = 0;
  } else if (isDeliveryDiscount && appliedCoupon) {
    deliveryDiscount = (baseDeliveryFee * appliedCoupon.discount_value) / 100;
    deliveryFee = Math.max(0, baseDeliveryFee - deliveryDiscount);
  }
  
  const deliveryAreaMinOrder = incompleteOrder.deliveryArea?.min_order_value;
  const minOrderValue = deliveryAreaMinOrder !== undefined && deliveryAreaMinOrder > 0 
    ? deliveryAreaMinOrder 
    : (store?.min_order_value || 0);
  const subtotal = incompleteOrder.totalPrice || 0;
  const couponDiscount = appliedCoupon?.discountAmount || 0;
  const loyaltyDiscount = appliedReward?.discountAmount || 0;
  const maxDiscount = subtotal;
  const discount = Math.min(couponDiscount + loyaltyDiscount, maxDiscount);
  const total = subtotal + deliveryFee - discount;
  const isMinOrderMet = subtotal >= minOrderValue;

  // Validate and apply coupon
  const handleApplyCoupon = async () => {
    if (!couponCode.trim() || !store) return;
    
    setIsValidatingCoupon(true);
    try {
      const coupon = await fetchCouponByCode(store.id, couponCode);
      
      if (!coupon) {
        toast.error("Cupom não encontrado ou inválido");
        return;
      }
      
      // Validity checks
      const now = new Date();
      if (coupon.valid_from && new Date(coupon.valid_from) > now) {
        toast.error("Este cupom ainda não está válido");
        return;
      }
      if (coupon.valid_until && new Date(coupon.valid_until) < now) {
        toast.error("Este cupom expirou");
        return;
      }
      if (coupon.max_uses && (coupon.uses_count || 0) >= coupon.max_uses) {
        toast.error("Este cupom atingiu o limite de usos");
        return;
      }
      
      // Per-customer usage check
      if (coupon.max_uses_per_customer && incompleteOrder?.customerPhone) {
        const usageCount = await fetchCouponUsageCount(coupon.id, incompleteOrder.customerPhone);
        if (usageCount >= coupon.max_uses_per_customer) {
          toast.error(`Você já usou este cupom ${coupon.max_uses_per_customer} vez(es)`);
          return;
        }
      }
      
      if (coupon.min_order_value && subtotal < coupon.min_order_value) {
        toast.error(`Pedido mínimo de ${formatCurrency(coupon.min_order_value)} para usar este cupom`);
        return;
      }

      // Category/product restrictions
      if (coupon.applies_to_category_id) {
        const hasMatchingItem = cart.some(item => item.category === coupon.applies_to_category_id);
        if (!hasMatchingItem) {
          toast.error("Este cupom é válido apenas para itens de uma categoria específica");
          return;
        }
      }
      if (coupon.applies_to_product_id) {
        const hasMatchingProduct = cart.some(item => 
          item.product_id === coupon.applies_to_product_id || item.id === coupon.applies_to_product_id
        );
        if (!hasMatchingProduct) {
          toast.error("Este cupom é válido apenas para um produto específico");
          return;
        }
      }
      
      // Calculate discount
      let discountAmount = 0;
      
      if (coupon.discount_type === "free_shipping") {
        discountAmount = 0;
      } else if (coupon.discount_type === "combined") {
        discountAmount = (subtotal * coupon.discount_value) / 100;
        discountAmount = Math.min(discountAmount, subtotal);
      } else if (coupon.discount_type === "delivery_discount") {
        discountAmount = 0;
      } else if (coupon.discount_type === "percentage") {
        discountAmount = (subtotal * coupon.discount_value) / 100;
        discountAmount = Math.min(discountAmount, subtotal);
      } else {
        discountAmount = Math.min(coupon.discount_value, subtotal);
      }
      
      const appliedData: AppliedCoupon = {
        id: coupon.id,
        code: coupon.code,
        discount_type: coupon.discount_type || "percentage",
        discount_value: coupon.discount_value,
        discountAmount,
      };
      
      setAppliedCoupon(appliedData);
      updateIncompleteOrder({ coupon: appliedData });
      setCouponCode("");
      
      if (coupon.discount_type === "free_shipping") {
        toast.success(`Cupom aplicado! Frete grátis 🚚`);
      } else if (coupon.discount_type === "combined") {
        toast.success(`Cupom aplicado! ${coupon.discount_value}% OFF + Frete grátis 🎁`);
      } else if (coupon.discount_type === "delivery_discount") {
        toast.success(`Cupom aplicado! ${coupon.discount_value}% OFF no frete 🚚`);
      } else {
        toast.success(`Cupom aplicado! Desconto de ${formatCurrency(discountAmount)}`);
      }
      
    } catch (error) {
      console.error("Error validating coupon:", error);
      toast.error("Erro ao validar cupom");
    } finally {
      setIsValidatingCoupon(false);
    }
  };
  
  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    updateIncompleteOrder({ coupon: null });
    toast.success("Cupom removido");
  };

  const ServiceIcon = serviceIcons[incompleteOrder.serviceType || "delivery"];

  const handleSubmitOrder = async () => {
    if (!store) {
      toast.error("Loja não encontrada");
      return;
    }

    if (!isMinOrderMet) {
      toast.error(`Pedido mínimo de ${formatCurrency(minOrderValue)}`);
      return;
    }

    const stockValidation = await validateCartStock();
    if (!stockValidation.valid) return;

    setIsSubmitting(true);
    
    try {
      const orderData = {
        store_id: store.id,
        customer_name: incompleteOrder.customerName || "",
        customer_phone: incompleteOrder.customerPhone || "",
        order_type: incompleteOrder.serviceType || "delivery",
        items: incompleteOrder.cart as unknown as Json,
        subtotal,
        delivery_fee: deliveryFee,
        discount,
        total,
        address: incompleteOrder.serviceType === "delivery" 
          ? (incompleteOrder.address || null) as unknown as Json
          : null,
        payment_method: incompleteOrder.paymentMethod || null,
        payment_change: incompleteOrder.changeAmount || null,
        notes: [
          appliedCoupon ? `[Cupom: ${appliedCoupon.code}]` : '',
          appliedReward ? `[Fidelidade: ${appliedReward.rewardName} - ${appliedReward.pointsUsed} pts]` : '',
          incompleteOrder.tableNumber ? `[Mesa: ${incompleteOrder.tableNumber}]` : '',
          observations
        ].filter(Boolean).join(' ').trim() || null,
        status: "pending",
      };

      const insertedOrder = await submitOrder(orderData);

      // Coupon usage
      if (appliedCoupon && insertedOrder?.id) {
        await incrementCouponUsage(
          appliedCoupon.id,
          store.id,
          incompleteOrder.customerPhone || "",
          insertedOrder.id,
        );
      }

      // Loyalty reward redemption
      if (appliedReward) {
        await processRewardRedemption({
          storeId: store.id,
          customerPhone: incompleteOrder.customerPhone || "",
          rewardId: appliedReward.rewardId,
          rewardName: appliedReward.rewardName,
          pointsUsed: appliedReward.pointsUsed,
          orderId: insertedOrder.id,
          orderNumber: insertedOrder.order_number,
        });
      }

      // Auto-enroll loyalty
      const customerCpf = incompleteOrder.customerCpf?.replace(/\D/g, '');
      if (customerCpf && customerCpf.length === 11) {
        try {
          const earned = await processLoyaltyAutoEnroll({
            storeId: store.id,
            customerPhone: incompleteOrder.customerPhone || "",
            customerCpf,
            customerName: incompleteOrder.customerName || "",
            subtotal,
            orderNumber: insertedOrder.order_number,
          });
          setPointsEarned(earned);
        } catch (loyaltyError) {
          console.error("Erro ao processar fidelidade:", loyaltyError);
        }
      }

      // WhatsApp notification (fire-and-forget)
      notifyNewOrder(insertedOrder.id);

      setOrderCompleted(true);
      setPendingOrderNumber(insertedOrder.order_number);
      setShowSuccessAnimation(true);
      
    } catch (error) {
      console.error("Erro ao enviar pedido:", error);
      toast.error("Erro ao processar pedido. Tente novamente.");
      setIsSubmitting(false);
    }
  };

  const generateWhatsAppMessage = useCallback((orderNum: number) => {
    const items = incompleteOrder.cart || [];
    const serviceLabel = serviceLabels[incompleteOrder.serviceType || "delivery"];
    
    let message = `🧾 *PEDIDO #${orderNum}*\n`;
    message += `━━━━━━━━━━━━━━━━━━\n\n`;
    message += `👤 *Cliente:* ${incompleteOrder.customerName}\n`;
    message += `📞 *Telefone:* ${incompleteOrder.customerPhone}\n`;
    message += `📦 *Tipo:* ${serviceLabel}\n`;
    
    if (incompleteOrder.serviceType === "dine_in" && incompleteOrder.tableNumber) {
      message += `🪑 *Mesa:* ${incompleteOrder.tableNumber}\n`;
    }
    
    if (incompleteOrder.serviceType === "delivery" && incompleteOrder.address) {
      const addr = incompleteOrder.address;
      message += `\n📍 *Endereço:*\n`;
      if (addr.neighborhood) message += `${addr.neighborhood}\n`;
      message += `${addr.street}, ${addr.number}`;
      if (addr.complement) message += ` - ${addr.complement}`;
      message += `\n`;
      if (addr.reference) message += `Ref: ${addr.reference}\n`;
    }
    
    message += `\n━━━━━━━━━━━━━━━━━━\n`;
    message += `📋 *ITENS DO PEDIDO*\n`;
    message += `━━━━━━━━━━━━━━━━━━\n\n`;
    
    items.forEach((item) => {
      const itemTotal = item.price * item.quantity;
      message += `${item.quantity}x ${item.name}\n`;
      if (item.description) {
        message += `   _${item.description}_\n`;
      } else if (item.category === "pizzas") {
        if (item.size) message += `   📏 ${item.size}\n`;
        if (item.flavors?.length) {
          message += `   🍕 ${item.flavors.map(f => f.name).join(" / ")}\n`;
        }
        if (item.extras?.border?.name) {
          message += `   🔘 Borda: ${item.extras.border.name}\n`;
        }
      }
      message += `   💰 ${formatCurrency(itemTotal)}\n\n`;
    });
    
    message += `━━━━━━━━━━━━━━━━━━\n`;
    message += `💳 *PAGAMENTO*\n`;
    message += `━━━━━━━━━━━━━━━━━━\n\n`;
    message += `*Forma:* ${incompleteOrder.paymentMethod}\n`;
    if (incompleteOrder.changeAmount) {
      message += `*Troco para:* ${formatCurrency(incompleteOrder.changeAmount)}\n`;
    }
    
    message += `\n━━━━━━━━━━━━━━━━━━\n`;
    message += `💵 *VALORES*\n`;
    message += `━━━━━━━━━━━━━━━━━━\n\n`;
    message += `Subtotal: ${formatCurrency(subtotal)}\n`;
    
    if (appliedCoupon && appliedCoupon.discountAmount > 0) {
      message += `Desconto (${appliedCoupon.code}): -${formatCurrency(appliedCoupon.discountAmount)}\n`;
    }
    if (appliedReward && appliedReward.discountAmount > 0) {
      message += `Fidelidade (${appliedReward.pointsUsed} pts): -${formatCurrency(appliedReward.discountAmount)}\n`;
    }
    if (incompleteOrder.serviceType === "delivery") {
      message += deliveryFee > 0
        ? `Taxa de Entrega: ${formatCurrency(deliveryFee)}\n`
        : `Taxa de Entrega: GRÁTIS 🎉\n`;
    }
    
    message += `\n*TOTAL: ${formatCurrency(total)}*\n`;
    if (observations) message += `\n📝 *Obs:* ${observations}\n`;
    
    const baseUrl = window.location.origin;
    const trackingUrl = `${baseUrl}/cardapio/${slug}/pedido/${orderNum}`;
    message += `\n━━━━━━━━━━━━━━━━━━\n`;
    message += `📲 *Acompanhe seu pedido por aqui:*\n`;
    message += trackingUrl;
    
    return message;
  }, [incompleteOrder, subtotal, appliedCoupon, appliedReward, deliveryFee, total, observations, slug]);

  const handleAnimationComplete = useCallback(() => {
    clearCart();
    clearIncompleteOrder();
    setShowSuccessAnimation(false);
    
    if (store?.whatsapp && pendingOrderNumber) {
      const message = generateWhatsAppMessage(pendingOrderNumber);
      const whatsappNumber = store.whatsapp.replace(/\D/g, '');
      const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank');
    }
    
    navigate(`/cardapio/${slug}/pedido/${pendingOrderNumber}`);
  }, [navigate, slug, pendingOrderNumber, clearCart, clearIncompleteOrder, store, generateWhatsAppMessage]);

  const isSimpleMode = false;

  if (shouldRedirectToPayment || shouldRedirectToMenu) return null;

  /* ─── Desktop sidebar: totals + submit CTA ─── */
  const summarySidebar = (
    <div className="space-y-4">
      <div className="bg-card border border-border rounded-xl p-4 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span className="text-foreground">{formatCurrency(subtotal)}</span>
        </div>
        {appliedCoupon && appliedCoupon.discountAmount > 0 && (
          <div className="flex justify-between text-sm text-primary">
            <span>Cupom ({appliedCoupon.code})</span>
            <span>-{formatCurrency(appliedCoupon.discountAmount)}</span>
          </div>
        )}
        {appliedReward && appliedReward.discountAmount > 0 && (
          <div className="flex justify-between text-sm text-primary">
            <span>Fidelidade ({appliedReward.pointsUsed} pts)</span>
            <span>-{formatCurrency(appliedReward.discountAmount)}</span>
          </div>
        )}
        {deliveryFee > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Taxa de Entrega</span>
            <span className="text-foreground">{formatCurrency(deliveryFee)}</span>
          </div>
        )}
        {deliveryFee === 0 && incompleteOrder.serviceType === "delivery" && (
          <div className="flex justify-between text-sm text-primary">
            <span>Entrega Grátis</span>
            <span>R$ 0,00</span>
          </div>
        )}
        <div className="flex justify-between text-lg font-bold pt-3 border-t border-border">
          <span className="text-foreground">Total</span>
          <span className="text-primary">{formatCurrency(total)}</span>
        </div>
        <MinOrderCompactBanner minOrderValue={minOrderValue} currentTotal={subtotal} />
      </div>
    </div>
  );

  const submitCta = (
    <div>
      {!isStoreOpen && (
        <div className="flex items-center gap-2 bg-destructive/10 text-destructive rounded-lg px-3 py-2 mb-3 text-sm">
          <Clock className="w-4 h-4 flex-shrink-0" />
          <span>Estabelecimento fechado.</span>
        </div>
      )}
      <Button
        onClick={handleSubmitOrder}
        disabled={isSubmitting || !isMinOrderMet || !isStoreOpen}
        className="w-full h-14 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl text-base gap-2 disabled:opacity-50"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Processando...
          </>
        ) : !isStoreOpen ? (
          <>
            <Clock className="w-5 h-5" />
            Estabelecimento Fechado
          </>
        ) : !isMinOrderMet ? (
          <>
            <AlertCircle className="w-5 h-5" />
            Pedido mínimo: {formatCurrency(minOrderValue)}
          </>
        ) : (
          <>
            <CheckCircle className="w-5 h-5" />
            Concluir Pedido · {formatCurrency(total)}
          </>
        )}
      </Button>
    </div>
  );

  return (
    <>
      <OrderSuccessAnimation 
        isVisible={showSuccessAnimation}
        onComplete={handleAnimationComplete}
        orderNumber={pendingOrderNumber || undefined}
        isSimpleMode={isSimpleMode}
        pointsEarned={pointsEarned}
      />
      
      <CheckoutLayout
        currentStep={3}
        title="Resumo do Pedido"
        subtitle="Revise antes de enviar"
        onBack={() => navigate(`/cardapio/${slug}/finalizar/pagamento`)}
        sidebar={<>{summarySidebar}{submitCta}</>}
        footer={submitCta}
      >
        {/* Dados do Cliente e Serviço */}
        <motion.section 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border rounded-xl p-4 space-y-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <ServiceIcon className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-foreground">
                {serviceLabels[incompleteOrder.serviceType || "delivery"]}
              </p>
              <p className="text-sm text-muted-foreground">{incompleteOrder.customerName}</p>
            </div>
          </div>

          {incompleteOrder.serviceType === "dine_in" && incompleteOrder.tableNumber && (
            <p className="text-sm text-muted-foreground pl-13">
              🪑 Mesa: {incompleteOrder.tableNumber}
            </p>
          )}

          {incompleteOrder.serviceType === "delivery" && incompleteOrder.address && (
            <div className="flex items-start gap-2 text-sm text-muted-foreground pt-2 border-t border-border">
              <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
              <div>
                {incompleteOrder.address.neighborhood && (
                  <p className="font-medium text-foreground">{incompleteOrder.address.neighborhood}</p>
                )}
                {incompleteOrder.address.street}, {incompleteOrder.address.number}
                {incompleteOrder.address.complement && ` - ${incompleteOrder.address.complement}`}
                {incompleteOrder.address.reference && (
                  <p className="text-xs mt-0.5">Ref: {incompleteOrder.address.reference}</p>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2 border-t border-border">
            <CreditCard className="w-4 h-4 text-primary" />
            <span>{incompleteOrder.paymentMethod}</span>
            {incompleteOrder.changeAmount && (
              <span className="text-xs">(Troco para {formatCurrency(incompleteOrder.changeAmount)})</span>
            )}
          </div>
        </motion.section>

        {/* Itens do Pedido */}
        <motion.section 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card border border-border rounded-xl p-4"
        >
          <div className="flex items-center gap-2 mb-3">
            <ShoppingBag className="w-5 h-5 text-primary" />
            <h2 className="font-semibold text-foreground">Itens do Pedido</h2>
            <span className="text-xs text-muted-foreground">({incompleteOrder.cart?.length} itens)</span>
          </div>

          <div className="space-y-3">
            {incompleteOrder.cart?.map((item, index) => (
              <div key={`${item.id}-${index}`} className="flex justify-between items-start py-2 border-b border-border last:border-0 last:pb-0">
                <div className="flex-1">
                  <p className="font-medium text-foreground">{item.quantity}x {item.name}</p>
                  {item.description && item.category !== "pizzas" && (
                    <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                      {item.description.split(", ").map((part, idx) => {
                        if (part.includes("Obs:")) {
                          const [options, notes] = part.split(" | Obs: ");
                          return (
                            <div key={idx}>
                              {options && !options.includes("Obs:") && <p>+ {options}</p>}
                              {(notes || options.replace("Obs: ", "")) && (
                                <p className="text-primary italic">📝 {notes || options.replace("Obs: ", "")}</p>
                              )}
                            </div>
                          );
                        }
                        return <p key={idx}>+ {part}</p>;
                      })}
                    </div>
                  )}
                  {item.category === "pizzas" && (
                    <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                      {item.size && <p>📏 {item.size}</p>}
                      {item.flavors?.length && <p>🍕 {item.flavors.map(f => f.name).join(" / ")}</p>}
                      {item.extras?.border && <p>🔘 Borda: {item.extras.border.name}</p>}
                    </div>
                  )}
                </div>
                <span className="font-medium text-foreground whitespace-nowrap">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Cupom de Desconto */}
        <motion.section 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-card border border-border rounded-xl p-4 space-y-3"
        >
          <div className="flex items-center gap-2">
            <TicketPercent className="w-5 h-5 text-primary" />
            <h2 className="font-semibold text-foreground">Cupom de Desconto</h2>
          </div>
          
          {appliedCoupon ? (
            <div className="flex items-center justify-between bg-primary/10 border border-primary/30 rounded-lg p-3">
              <div>
                <p className="font-mono font-bold text-primary">{appliedCoupon.code}</p>
                <p className="text-sm text-primary">
                  {appliedCoupon.discount_type === "free_shipping" ? (
                    <>🚚 Frete Grátis</>
                  ) : appliedCoupon.discount_type === "combined" ? (
                    <>🎁 -{appliedCoupon.discount_value}% + Frete Grátis ({formatCurrency(appliedCoupon.discountAmount)})</>
                  ) : appliedCoupon.discount_type === "delivery_discount" ? (
                    <>🚚 -{appliedCoupon.discount_value}% no Frete</>
                  ) : appliedCoupon.discount_type === "percentage" ? (
                    <>-{appliedCoupon.discount_value}% ({formatCurrency(appliedCoupon.discountAmount)})</>
                  ) : (
                    <>-{formatCurrency(appliedCoupon.discount_value)} ({formatCurrency(appliedCoupon.discountAmount)})</>
                  )}
                </p>
              </div>
              <Button 
                variant="ghost" 
                size="icon"
                onClick={handleRemoveCoupon}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Input
                placeholder="Digite o código"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="font-mono uppercase h-10"
                onKeyDown={(e) => e.key === "Enter" && handleApplyCoupon()}
              />
              <Button 
                onClick={handleApplyCoupon} 
                disabled={isValidatingCoupon || !couponCode.trim()}
                variant="secondary"
                className="shrink-0"
              >
                {isValidatingCoupon ? <Loader2 className="w-4 h-4 animate-spin" /> : "Aplicar"}
              </Button>
            </div>
          )}
        </motion.section>

        {/* Loyalty Redemption */}
        {store && (
          <LoyaltyRedemption
            storeId={store.id}
            customerCpf={incompleteOrder.customerCpf}
            subtotal={subtotal}
            onRewardApplied={setAppliedReward}
            appliedReward={appliedReward}
            onCpfChange={(cpf) => updateIncompleteOrder({ customerCpf: cpf })}
          />
        )}

        {/* Observações */}
        <motion.section 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-2"
        >
          <Label htmlFor="observations" className="text-sm font-medium">Observações (opcional)</Label>
          <Textarea
            id="observations"
            placeholder="Alguma observação sobre seu pedido? Ex: sem cebola, bem passado..."
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            className="min-h-[80px] resize-none"
          />
        </motion.section>

        {/* Totais */}
        <motion.section 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="bg-card border border-border rounded-xl p-4 space-y-2"
        >
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="text-foreground">{formatCurrency(subtotal)}</span>
          </div>
          {appliedCoupon && appliedCoupon.discountAmount > 0 && (
            <div className="flex justify-between text-sm text-primary">
              <span>Cupom ({appliedCoupon.code})</span>
              <span>-{formatCurrency(appliedCoupon.discountAmount)}</span>
            </div>
          )}
          {appliedReward && appliedReward.discountAmount > 0 && (
            <div className="flex justify-between text-sm text-primary">
              <span>Fidelidade ({appliedReward.pointsUsed} pts)</span>
              <span>-{formatCurrency(appliedReward.discountAmount)}</span>
            </div>
          )}
          {deliveryFee > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                Taxa de Entrega
                {incompleteOrder.deliveryArea && (
                  <span className="text-xs ml-1">({incompleteOrder.deliveryArea.name})</span>
                )}
              </span>
              <span className="text-foreground">
                {isDeliveryDiscount && deliveryDiscount > 0 ? (
                  <>
                    <span className="line-through text-muted-foreground mr-2">{formatCurrency(baseDeliveryFee)}</span>
                    <span className="text-primary">{formatCurrency(deliveryFee)}</span>
                  </>
                ) : (
                  formatCurrency(deliveryFee)
                )}
              </span>
            </div>
          )}
          {isDeliveryDiscount && deliveryDiscount > 0 && (
            <div className="flex justify-between text-sm text-primary">
              <span>Desconto no Frete ({appliedCoupon?.code})</span>
              <span>-{formatCurrency(deliveryDiscount)}</span>
            </div>
          )}
          {deliveryFee === 0 && incompleteOrder.serviceType === "delivery" && (
            <div className="flex justify-between text-sm text-primary">
              <span>
                Entrega Grátis
                {hasFreeShipping && baseDeliveryFee > 0 && (
                  <span className="text-xs ml-1 line-through text-muted-foreground">
                    ({formatCurrency(baseDeliveryFee)})
                  </span>
                )}
              </span>
              <span>R$ 0,00</span>
            </div>
          )}
          <div className="flex justify-between text-lg font-bold pt-3 border-t border-border">
            <span className="text-foreground">Total</span>
            <span className="text-primary">{formatCurrency(total)}</span>
          </div>
          
          <MinOrderCompactBanner 
            minOrderValue={minOrderValue}
            currentTotal={subtotal}
          />
        </motion.section>

      </CheckoutLayout>
    </>
  );
}
