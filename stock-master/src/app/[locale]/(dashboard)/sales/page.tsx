import { getOrCreateStore } from "@/lib/actions/store";
import { getProducts } from "@/lib/actions/products";
import { getRecentOrders } from "@/lib/actions/orders";
import { SalesClient } from "./sales-client";
import { StoreSetupError } from "@/components/shared/store-setup-error";

export default async function SalesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { store, error } = await getOrCreateStore();
  if (!store) return <StoreSetupError error={error} />;

  const [products, recentOrders] = await Promise.all([
    getProducts(store.id),
    getRecentOrders(store.id, 20),
  ]);

  return (
    <SalesClient
      storeId={store.id}
      products={products}
      initialOrders={recentOrders}
      locale={locale}
    />
  );
}
