import { getLocale } from "next-intl/server";
import { getOrCreateStore } from "@/lib/actions/store";
import { getDiscountCodes } from "@/lib/actions/discounts";
import { DiscountsClient } from "./discounts-client";
import { StoreSetupError } from "@/components/shared/store-setup-error";

export default async function DiscountsPage() {
  const locale = await getLocale();
  const { store, error } = await getOrCreateStore();
  if (!store) return <StoreSetupError error={error} />;

  const codes = await getDiscountCodes(store.id);

  return <DiscountsClient codes={codes} storeId={store.id} locale={locale} />;
}
