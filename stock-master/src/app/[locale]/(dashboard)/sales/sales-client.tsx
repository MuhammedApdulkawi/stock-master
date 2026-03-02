"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ShoppingCart, CheckCircle, Clock, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createOrder } from "@/lib/actions/orders";
import { updateOrderStatus } from "@/lib/actions/orders";
import { useToast } from "@/hooks/use-toast";

const CHANNELS = [
  "instagram_dm",
  "tiktok",
  "facebook",
  "website",
  "link_in_bio",
  "other",
] as const;

export function SalesClient({
  storeId,
  products,
  initialOrders,
  locale,
}: {
  storeId: string;
  products: any[];
  initialOrders: any[];
  locale: string;
}) {
  const t = useTranslations("sales");
  const to = useTranslations("orders");
  const { toast } = useToast();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [orders, setOrders] = useState(initialOrders);

  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [channel, setChannel] = useState<string>("instagram_dm");
  const [customerName, setCustomerName] = useState("");
  const [notes, setNotes] = useState("");
  const [success, setSuccess] = useState(false);

  const selectedProduct = products.find(p => p.id === selectedProductId);
  const selectedVariant = selectedProduct?.variants?.find((v: any) => v.id === selectedVariantId);

  const handleProductChange = (productId: string) => {
    setSelectedProductId(productId);
    setSelectedVariantId("");
  };

  const handleSubmit = () => {
    if (!selectedProductId || !selectedVariantId) return;
    // Validate quantity
    const maxStock = getVariantStock();
    if (quantity < 1 || quantity > maxStock) {
      toast({ variant: "destructive", title: "Invalid quantity", description: `Quantity must be between 1 and ${maxStock}` });
      return;
    }

    startTransition(async () => {
      const result = await createOrder(storeId, {
        customer_name: customerName || undefined,
        customer_note: notes || undefined,
        source: channel,
        items: [{
          product_id: selectedProductId,
          variant_id: selectedVariantId,
          product_name: selectedProduct?.name || "",
          variant_name: selectedVariant?.name || "",
          price: selectedVariant?.price || selectedProduct?.base_price || 0,
          quantity,
        }],
      });

      if (result.error) {
        toast({ variant: "destructive", title: "Error", description: result.error });
      } else {
        toast({ variant: "success", title: t("saleLogged") });
        setSuccess(true);
        // Reset form
        setSelectedProductId("");
        setSelectedVariantId("");
        setQuantity(1);
        setCustomerName("");
        setNotes("");
        setTimeout(() => setSuccess(false), 3000);
        router.refresh();
      }
    });
  };

  const handleStatusUpdate = (orderId: string, status: string) => {
    startTransition(async () => {
      const result = await updateOrderStatus(orderId, status);
      if (result.error) {
        toast({ variant: "destructive", title: "Error", description: result.error });
      } else {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
      }
    });
  };

  const getVariantStock = () => {
    if (!selectedVariant) return 0;
    return selectedVariant.stock_count;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>
        <p className="text-muted-foreground text-sm mt-1">{t("subtitle")}</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Log Sale Form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 text-primary" />
              {t("title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {success && (
              <div className="flex items-center gap-2 rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-800">
                <CheckCircle className="h-4 w-4" />
                {t("saleLogged")}
              </div>
            )}

            {/* Product */}
            <div className="space-y-1.5">
              <Label>{t("selectProduct")}</Label>
              <Select value={selectedProductId} onValueChange={handleProductChange}>
                <SelectTrigger>
                  <SelectValue placeholder={t("selectProduct")} />
                </SelectTrigger>
                <SelectContent>
                  {products.filter(p => p.is_active).map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Variant */}
            {selectedProduct && (
              <div className="space-y-1.5">
                <Label>{t("selectVariant")}</Label>
                <Select value={selectedVariantId} onValueChange={setSelectedVariantId}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("selectVariant")} />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedProduct.variants?.map((v: any) => (
                      <SelectItem key={v.id} value={v.id} disabled={v.stock_count === 0}>
                        {v.name} ({v.stock_count} in stock)
                        {v.price ? ` — ${v.price} EGP` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Quantity */}
            <div className="space-y-1.5">
              <Label>{t("quantity")}</Label>
              <Input
                type="number"
                min={1}
                max={getVariantStock()}
                value={quantity}
                onChange={e => setQuantity(parseInt(e.target.value) || 1)}
              />
              {selectedVariant && (
                <p className="text-xs text-muted-foreground">{getVariantStock()} {t("stockAvailable")}</p>
              )}
            </div>

            {/* Channel */}
            <div className="space-y-1.5">
              <Label>{t("channel")}</Label>
              <Select value={channel} onValueChange={setChannel}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CHANNELS.map(ch => (
                    <SelectItem key={ch} value={ch}>{t(`channels.${ch}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Customer Name */}
            <div className="space-y-1.5">
              <Label>{t("customerName")}</Label>
              <Input
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                placeholder="Ahmed Mohamed"
              />
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <Label>{t("notes")}</Label>
              <Textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Color preference, delivery address, special requests..."
                className="resize-none"
                rows={2}
              />
            </div>

            <Button
              className="w-full"
              onClick={handleSubmit}
              disabled={isPending || !selectedProductId || !selectedVariantId || quantity < 1}
            >
              {t("logSale")}
            </Button>
          </CardContent>
        </Card>

        {/* Recent Orders */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              {t("recentSales")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {orders.length === 0 ? (
              <div className="text-center py-8">
                <Package className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">{t("noSales")}</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {orders.map((order: any) => (
                  <div key={order.id} className="border rounded-lg p-3 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium">{order.order_number}</p>
                        <p className="text-xs text-muted-foreground">
                          {order.customer_name || t("anonymous")} · {t(`channels.${order.source}` as any)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold">{order.total_amount || 0} EGP</p>
                        <Badge
                          variant={
                            order.status === "fulfilled" ? "success" :
                            order.status === "cancelled" ? "destructive" :
                            order.status === "confirmed" ? "info" : "warning"
                          }
                          className="text-xs"
                        >
                          {to(`statuses.${order.status}` as any)}
                        </Badge>
                      </div>
                    </div>

                    {/* Quick status update */}
                    {order.status === "pending" && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs flex-1 border-green-200 text-green-700 hover:bg-green-50"
                          onClick={() => handleStatusUpdate(order.id, "confirmed")}
                        >
                          {t("confirmOrder")}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs flex-1 border-red-200 text-red-700 hover:bg-red-50"
                          onClick={() => handleStatusUpdate(order.id, "cancelled")}
                        >
                          {t("cancelOrder")}
                        </Button>
                      </div>
                    )}
                    {order.status === "confirmed" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs w-full border-green-200 text-green-700 hover:bg-green-50"
                        onClick={() => handleStatusUpdate(order.id, "fulfilled")}
                      >
                        {t("markFulfilled")} ✓
                      </Button>
                    )}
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
