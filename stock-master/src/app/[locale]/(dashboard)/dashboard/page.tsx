import { getTranslations } from "next-intl/server";
import { getUser } from "@/lib/actions/auth";
import { getOrCreateStore, getDashboardStats } from "@/lib/actions/store";
import { getRecentOrders } from "@/lib/actions/orders";
import { getProducts } from "@/lib/actions/products";
import { createClient } from "@/lib/supabase/server";
import {
  Package,
  AlertTriangle,
  XCircle,
  ShoppingBag,
  TrendingUp,
  BarChart3,
  ArrowRight,
  CheckCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { StoreSetupError } from "@/components/shared/store-setup-error";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations("dashboard");
  const tc = await getTranslations("common");

  const user = await getUser();
  const { store, error } = await getOrCreateStore();
  if (!store) return <StoreSetupError error={error} />;

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user!.id)
    .single();

  const [stats, recentOrders, products] = await Promise.all([
    getDashboardStats(store.id),
    getRecentOrders(store.id, 5),
    getProducts(store.id),
  ]);

  // Get low stock products
  const lowStockProducts = products
    .flatMap(p =>
      (p.variants || [])
        .filter((v: any) => v.stock_count > 0 && v.stock_count <= v.low_stock_threshold)
        .map((v: any) => ({ product: p, variant: v }))
    )
    .slice(0, 5);

  const statCards = [
    { label: t("stats.totalProducts"), value: stats.total_products, icon: Package, color: "text-blue-600", bg: "bg-blue-50" },
    { label: t("stats.lowStock"), value: stats.low_stock_products, icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50" },
    { label: t("stats.outOfStock"), value: stats.out_of_stock_products, icon: XCircle, color: "text-red-600", bg: "bg-red-50" },
    { label: t("stats.ordersToday"), value: stats.orders_today, icon: ShoppingBag, color: "text-green-600", bg: "bg-green-50" },
    { label: t("stats.ordersThisWeek"), value: stats.orders_this_week, icon: TrendingUp, color: "text-purple-600", bg: "bg-purple-50" },
    { label: t("stats.totalOrders"), value: stats.total_orders, icon: BarChart3, color: "text-primary", bg: "bg-primary/10" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          {t("welcome")}, {profile?.full_name?.split(" ")[0] || "there"} 👋
        </h1>
        <p className="text-muted-foreground mt-1">
          {store.name} · <a href={`/s/${store.username}`} target="_blank" className="text-primary hover:underline">/s/{store.username}</a>
        </p>
      </div>

      {/* Setup Checklist - shown until all steps are complete */}
      {(stats.total_products === 0 || !store.whatsapp_number || stats.total_orders === 0) && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-semibold text-foreground">{t("setup.title")}</h2>
                <p className="text-sm text-muted-foreground mt-0.5">{t("setup.subtitle")}</p>
              </div>
              <span className="text-sm font-bold text-primary shrink-0">
                {[stats.total_products > 0, !!store.whatsapp_number, stats.total_orders > 0].filter(Boolean).length}/3
              </span>
            </div>
            <div className="space-y-2">
              {([
                { done: stats.total_products > 0, label: t("setup.step1"), desc: t("setup.step1Desc"), href: `/${locale}/products` },
                { done: !!store.whatsapp_number, label: t("setup.step2"), desc: t("setup.step2Desc"), href: `/${locale}/store` },
                { done: stats.total_orders > 0, label: t("setup.step4"), desc: t("setup.step4Desc"), href: `/${locale}/sales` },
              ] as { done: boolean; label: string; desc: string; href: string }[]).map(({ done, label, desc, href }) => (
                <Link key={href} href={done ? "#" : href} className={done ? "pointer-events-none" : ""}>
                  <div className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${
                    done ? "opacity-60" : "bg-white/70 hover:bg-white dark:bg-background/40 cursor-pointer"
                  }`}>
                    <div className={`h-5 w-5 rounded-full flex items-center justify-center shrink-0 ${
                      done ? "bg-green-500" : "border-2 border-muted-foreground/30"
                    }`}>
                      {done && <CheckCircle className="h-5 w-5 text-white" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${done ? "line-through text-muted-foreground" : "text-foreground"}`}>{label}</p>
                      <p className="text-xs text-muted-foreground">{desc}</p>
                    </div>
                    {!done && <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />}
                  </div>
                </Link>
              ))}
              {/* Share store - always a CTA */}
              <a href={`/s/${store.username}`} target="_blank" rel="noopener noreferrer">
                <div className="flex items-center gap-3 rounded-lg px-3 py-2.5 bg-white/70 hover:bg-white dark:bg-background/40 transition-colors cursor-pointer">
                  <div className="h-5 w-5 rounded-full border-2 border-primary flex items-center justify-center shrink-0">
                    <div className="h-2 w-2 rounded-full bg-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{t("setup.step3")}</p>
                    <p className="text-xs text-muted-foreground font-mono">/s/{store.username}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </div>
              </a>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <Card key={label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">{label}</p>
                  <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
                </div>
                <div className={`h-10 w-10 rounded-lg ${bg} flex items-center justify-center`}>
                  <Icon className={`h-5 w-5 ${color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">{t("recentOrders")}</CardTitle>
            <Link href={`/${locale}/sales`}>
              <Button variant="ghost" size="sm" className="text-primary h-7 text-xs">
                View all <ArrowRight className="h-3 w-3 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="pt-0">
            {recentOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">{t("noOrders")}</p>
            ) : (
              <div className="space-y-3">
                {recentOrders.map((order: any) => (
                  <div key={order.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="text-sm font-medium">{order.order_number}</p>
                      <p className="text-xs text-muted-foreground">{order.customer_name || "Customer"} · {order.source}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{order.total_amount} EGP</p>
                      <Badge
                        variant={
                          order.status === "fulfilled" ? "success" :
                          order.status === "cancelled" ? "destructive" :
                          order.status === "confirmed" ? "info" : "warning"
                        }
                        className="text-xs"
                      >
                        {order.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Low Stock Alert */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              {t("lowStockAlert")}
            </CardTitle>
            <Link href={`/${locale}/products`}>
              <Button variant="ghost" size="sm" className="text-primary h-7 text-xs">
                View all <ArrowRight className="h-3 w-3 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="pt-0">
            {lowStockProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">{t("noLowStock")}</p>
            ) : (
              <div className="space-y-3">
                {lowStockProducts.map(({ product, variant }: any) => (
                  <div key={variant.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="text-sm font-medium">{product.name}</p>
                      <p className="text-xs text-muted-foreground">{variant.name}</p>
                    </div>
                    <Badge variant="warning" className="text-xs">
                      {variant.stock_count} left
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
