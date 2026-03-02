import { getOrCreateStore } from "@/lib/actions/store";
import { StoreClient } from "./store-client";
import { StoreSetupError } from "@/components/shared/store-setup-error";

export default async function StorePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { store, error } = await getOrCreateStore();
  if (!store) return <StoreSetupError error={error} />;

  return <StoreClient store={store} locale={locale} />;
}
