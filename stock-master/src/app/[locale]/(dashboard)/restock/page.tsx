import { getLocale } from "next-intl/server";
import { getOrCreateStore } from "@/lib/actions/store";
import { getAllVariantsForRestock } from "@/lib/actions/restock";
import { RestockClient } from "./restock-client";
import { StoreSetupError } from "@/components/shared/store-setup-error";

export default async function RestockPage() {
  const locale = await getLocale();
  const { store, error } = await getOrCreateStore();
  if (!store) return <StoreSetupError error={error} />;

  const variants = await getAllVariantsForRestock(store.id);

  return <RestockClient variants={variants} storeId={store.id} locale={locale} />;
}
