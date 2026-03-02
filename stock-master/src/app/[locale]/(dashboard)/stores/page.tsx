import { getLocale } from "next-intl/server";
import { getMyStores } from "@/lib/actions/store";
import { StoresClient } from "./stores-client";

export default async function StoresPage() {
  const locale = await getLocale();
  const stores = await getMyStores();

  return <StoresClient stores={stores} locale={locale} />;
}
