import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PublicStoreClient } from "./public-store-client";
import type { Metadata } from "next";

async function getPublicStore(username: string) {
  const supabase = await createClient();

  const { data: store } = await supabase
    .from("stores")
    .select("*")
    .eq("username", username)
    .eq("is_active", true)
    .single();

  if (!store) return null;

  const { data: products } = await supabase
    .from("products")
    .select(`*, variants:product_variants(*)`)
    .eq("store_id", store.id)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  return { store, products: products || [] };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const data = await getPublicStore(username);
  if (!data) return { title: "Store Not Found" };

  return {
    title: `${data.store.name} — Shop Now`,
    description: data.store.description || `Shop ${data.store.name} on Stock-Master`,
    openGraph: {
      title: data.store.name,
      description: data.store.description || "",
      images: data.store.logo_url ? [data.store.logo_url] : [],
    },
  };
}

export default async function PublicStorePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const data = await getPublicStore(username);

  if (!data) return notFound();

  return <PublicStoreClient store={data.store} products={data.products} />;
}
