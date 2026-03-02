import { getOrCreateStore } from "@/lib/actions/store";
import { getProducts } from "@/lib/actions/products";
import { ProductsClient } from "./products-client";
import { StoreSetupError } from "@/components/shared/store-setup-error";

export default async function ProductsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { store, error } = await getOrCreateStore();
  if (!store) return <StoreSetupError error={error} />;

  const products = await getProducts(store.id);

  return <ProductsClient storeId={store.id} initialProducts={products} locale={locale} />;
}
