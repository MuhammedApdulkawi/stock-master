import { getOrCreateStore } from "@/lib/actions/store";
import { getProducts } from "@/lib/actions/products";
import { getLocale } from "next-intl/server";
import { ImportClient } from "./import-client";
import { StoreSetupError } from "@/components/shared/store-setup-error";

export default async function ImportPage() {
  const locale = await getLocale();
  const { store, error } = await getOrCreateStore();
  if (!store) return <StoreSetupError error={error} />;

  const products = await getProducts(store.id);

  return <ImportClient products={products} storeId={store.id} locale={locale} />;
}
