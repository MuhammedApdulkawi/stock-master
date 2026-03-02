import { getOrCreateStore } from "@/lib/actions/store";
import { getAnalytics } from "@/lib/actions/analytics";
import { AnalyticsClient } from "./analytics-client";
import { StoreSetupError } from "@/components/shared/store-setup-error";

export default async function AnalyticsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { store, error } = await getOrCreateStore();
  if (!store) return <StoreSetupError error={error} />;

  const analytics = await getAnalytics(store.id, 30);

  return <AnalyticsClient analytics={analytics} storeId={store.id} locale={locale} />;
}
