// Dashboard Home - Anotô SaaS - Simplified (KPIs + Recent Orders + Top Products)
import { useState } from "react";
import { useOutletContext, Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useEffect } from "react";
import { 
  ShoppingBag, Package,
  ExternalLink, Copy,
  BarChart3, ArrowUpRight, ArrowDownRight, TrendingUp,
  Clock,
} from "lucide-react";
import TrialExpiringAlert from "@/modules/admin/components/TrialExpiringAlert";
import { TrialInfoModal } from "@/modules/admin/components/TrialInfoModal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fetchDashboardStats, subscribeToDashboardOrders, removeChannel } from "@/modules/dashboard/api";
import { getTrialDaysRemaining } from "@/modules/billing";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import TopProductsChart from "@/modules/admin/components/charts/TopProductsChart";
import { cn } from "@/shared/lib/utils";
import type { DashboardContext } from "@/types";

interface DashboardStats {
  todayOrders: number;
  todayRevenue: number;
  totalProducts: number;
  pendingOrders: number;
  yesterdayOrders: number;
  yesterdayRevenue: number;
}

interface RecentOrder {
  id: string;
  order_number: number;
  customer_name: string;
  total: number;
  status: string;
  created_at: string;
}

interface ProductStats {
  name: string;
  quantity: number;
  revenue: number;
}

// ============================================
// Data fetching delegated to dashboard/api
// ============================================

// Status config using semantic tokens
const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "info" }> = {
  pending: { label: "Pendente", variant: "warning" },
  confirmed: { label: "Confirmado", variant: "info" },
  preparing: { label: "Preparando", variant: "info" },
  ready: { label: "Pronto", variant: "success" },
  delivering: { label: "Em entrega", variant: "info" },
  completed: { label: "Concluído", variant: "secondary" },
  canceled: { label: "Cancelado", variant: "destructive" },
};

// ============================================
// Component
// ============================================

export default function DashboardHome() {
  const { store, subscription } = useOutletContext<DashboardContext>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [trialModalOpen, setTrialModalOpen] = useState(false);

  const { data: dashData, isLoading: loading } = useQuery({
    queryKey: ["dashboard-stats", store?.id],
    queryFn: () => fetchDashboardStats(store.id),
    enabled: !!store?.id,
    refetchInterval: 60_000,
  });

  const stats = dashData?.stats ?? {
    todayOrders: 0, todayRevenue: 0, totalProducts: 0,
    pendingOrders: 0, yesterdayOrders: 0, yesterdayRevenue: 0,
  };
  const recentOrders = dashData?.recentOrders ?? [];
  const topProducts = dashData?.topProducts ?? [];

  // Real-time: invalidate on order changes
  useEffect(() => {
    if (!store?.id) return;
    const channel = subscribeToDashboardOrders(store.id, () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats", store.id] });
    });
    return () => { removeChannel(channel); };
  }, [store?.id, queryClient]);

  const copyStoreLink = () => {
    const url = `${window.location.origin}/cardapio/${store?.slug}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copiado!");
  };

  const trialDaysLeft = getTrialDaysRemaining(subscription?.trial_ends_at) ?? 0;

  const getVariation = (today: number, yesterday: number) => {
    if (yesterday === 0) return today > 0 ? 100 : 0;
    return Math.round(((today - yesterday) / yesterday) * 100);
  };

  const ordersVariation = getVariation(stats.todayOrders, stats.yesterdayOrders);
  const revenueVariation = getVariation(stats.todayRevenue, stats.yesterdayRevenue);

  return (
    <div className="space-y-4 md:space-y-5">
      {/* Trial Info Modal */}
      <TrialInfoModal
        open={trialModalOpen}
        onOpenChange={setTrialModalOpen}
        trialEndsAt={subscription?.trial_ends_at}
        createdAt={subscription?.created_at}
        onGoToSubscription={() => navigate("/dashboard/subscription")}
      />

      {/* Trial Expiring Alert */}
      {subscription?.status === "trial" && trialDaysLeft <= 3 && trialDaysLeft >= 0 && (
        <TrialExpiringAlert daysRemaining={trialDaysLeft} />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="admin-page-title">Dashboard</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
          </p>
        </div>
        
        <div className="flex items-center gap-1.5">
          {subscription?.status === "trial" && trialDaysLeft > 0 && (
            <button 
              onClick={() => setTrialModalOpen(true)}
              className="px-2 py-1 bg-warning/15 text-warning-foreground hover:bg-warning/25 rounded-md transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-medium">
                {trialDaysLeft}d trial
              </span>
            </button>
          )}
          <Button variant="outline" size="sm" onClick={copyStoreLink} className="h-7 text-[10px] px-2">
            <Copy className="w-3 h-3 mr-1" />
            <span className="hidden sm:inline">Copiar link</span>
            <span className="sm:hidden">Link</span>
          </Button>
          <Button asChild variant="outline" size="sm" className="h-7 text-[10px] px-2">
            <a href={`/cardapio/${store?.slug}`} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="w-3 h-3 mr-1" />
              <span className="hidden sm:inline">Ver cardápio</span>
              <span className="sm:hidden">Ver</span>
            </a>
          </Button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-3">
        {/* Pedidos */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-border bg-card">
            <CardContent className="p-3 md:p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] md:text-xs text-muted-foreground font-medium uppercase tracking-wide">Pedidos</p>
                  <p className="text-lg md:text-2xl font-bold mt-1 text-foreground">{stats.todayOrders}</p>
                </div>
                {ordersVariation !== 0 && (
                  <div className={cn(
                    "flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-md",
                    ordersVariation > 0
                      ? "text-success bg-success/10"
                      : "text-destructive bg-destructive/10"
                  )}>
                    {ordersVariation > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {Math.abs(ordersVariation)}%
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Faturamento */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 }}>
          <Card className="border-border bg-card">
            <CardContent className="p-3 md:p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] md:text-xs text-muted-foreground font-medium uppercase tracking-wide">Faturamento</p>
                  <p className="text-lg md:text-2xl font-bold mt-1 text-foreground">
                    R$ {stats.todayRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                  </p>
                </div>
                {revenueVariation !== 0 && (
                  <div className={cn(
                    "flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-md",
                    revenueVariation > 0
                      ? "text-success bg-success/10"
                      : "text-destructive bg-destructive/10"
                  )}>
                    {revenueVariation > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {Math.abs(revenueVariation)}%
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Produtos */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}>
          <Card className="border-border bg-card">
            <CardContent className="p-3 md:p-4">
              <div>
                <p className="text-[10px] md:text-xs text-muted-foreground font-medium uppercase tracking-wide">Produtos</p>
                <p className="text-lg md:text-2xl font-bold mt-1 text-foreground">{stats.totalProducts}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Pendentes */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.09 }}>
          <Card className={cn(
            "border-border bg-card",
            stats.pendingOrders > 0 && "border-warning bg-warning/5"
          )}>
            <CardContent className="p-3 md:p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] md:text-xs text-muted-foreground font-medium uppercase tracking-wide">Pendentes</p>
                  <p className="text-lg md:text-2xl font-bold mt-1 text-foreground">{stats.pendingOrders}</p>
                </div>
                {stats.pendingOrders > 0 && (
                  <Button asChild size="sm" variant="ghost" className="h-6 text-[10px] px-1.5">
                    <Link to="/dashboard/orders">Ver</Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Two Column: Recent Orders + Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Recent Orders */}
        <Card className="lg:col-span-2 border-border bg-card">
          <CardHeader className="pb-2 pt-4 px-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-foreground">Últimos Pedidos</CardTitle>
              <Button asChild variant="ghost" size="sm" className="h-6 text-[10px] px-2">
                <Link to="/dashboard/orders">Ver todos</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0 px-4 pb-4">
            {recentOrders.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <ShoppingBag className="w-8 h-8 mx-auto mb-2 opacity-20" />
                <p className="text-sm font-medium">Nenhum pedido ainda</p>
                <p className="text-xs mt-1">Os pedidos aparecerão aqui em tempo real</p>
              </div>
            ) : (
              <div className="space-y-1">
                {recentOrders.map((order) => {
                  const config = statusConfig[order.status] || { label: order.status, variant: "secondary" as const };
                  return (
                    <div
                      key={order.id}
                      className="flex items-center justify-between p-2.5 rounded-lg hover:bg-muted/50 transition-colors group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <span className="text-primary font-bold text-[11px]">#{order.order_number}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-foreground truncate">{order.customer_name}</p>
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <Clock className="w-3 h-3" />
                            <span className="text-[11px]">
                              {format(new Date(order.created_at), "HH:mm", { locale: ptBR })}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0 ml-3 flex items-center gap-2">
                        <Badge variant={config.variant} className="text-[10px] px-1.5 py-0.5">
                          {config.label}
                        </Badge>
                        <p className="font-semibold text-sm text-foreground min-w-[60px] text-right">
                          R$ {order.total.toFixed(0)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Products */}
        <Card className="border-border bg-card">
          <CardHeader className="pb-2 pt-4 px-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5 text-foreground">
                <BarChart3 className="w-4 h-4" />
                Mais Vendidos
              </CardTitle>
              <Button asChild variant="ghost" size="sm" className="h-6 text-[10px] px-2">
                <Link to="/dashboard/analytics">
                  <TrendingUp className="w-3 h-3 mr-0.5" />
                  Analytics
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0 px-2 pb-2">
            {topProducts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Package className="w-8 h-8 mx-auto mb-2 opacity-20" />
                <p className="text-sm font-medium">Sem dados ainda</p>
                <p className="text-xs mt-1">Vendas aparecerão aqui</p>
              </div>
            ) : (
              <TopProductsChart data={topProducts} />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
