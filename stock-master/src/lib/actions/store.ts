"use server";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "./auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";

export async function getMyStores() {
  const supabase = await createClient();
  const user = await getUser();
  if (!user) return [];

  // Get stores the user owns
  const { data: ownedStores } = await supabase
    .from("stores")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true });

  // Get stores the user is a member of
  const { data: memberRows } = await supabase
    .from("store_members")
    .select("store_id, role, stores(*)")
    .eq("user_id", user.id);

  const memberStores = (memberRows || [])
    .map((r: any) => ({ ...r.stores, _role: r.role }))
    .filter(Boolean);

  return [...(ownedStores || []), ...memberStores];
}

export async function createStore(name: string) {
  const supabase = await createClient();
  const user = await getUser();
  if (!user) return { error: "Not authenticated" };

  const username = name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "-")
    .replace(/-+/g, "-");

  const { data, error } = await supabase
    .from("stores")
    .insert({
      owner_id: user.id,
      name,
      username: `${username}-${Date.now().toString(36)}`,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  return { success: true, store: data };
}

export async function setActiveStore(storeId: string) {
  const cookieStore = await cookies();
  cookieStore.set("activeStoreId", storeId, {
    httpOnly: false,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/", "layout");
  return { success: true };
}

export async function getOrCreateStore(): Promise<{
  store: any | null;
  error: string | null;
}> {
  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/en/login");

  // Check for active store cookie (agency mode)
  const cookieStore = await cookies();
  const activeStoreId = cookieStore.get("activeStoreId")?.value;

  if (activeStoreId) {
    const { data: activeStore, error: activeErr } = await supabase
      .from("stores")
      .select("*")
      .eq("id", activeStoreId)
      .eq("owner_id", user.id)
      .single();
    if (activeStore) return { store: activeStore, error: null };
    if (activeErr) {
      console.error(
        "[getOrCreateStore] Active store lookup failed:",
        activeErr.message,
      );
    }
  }

  const { data: store, error: fetchErr } = await supabase
    .from("stores")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .single();

  if (store) return { store, error: null };

  if (fetchErr && fetchErr.code !== "PGRST116") {
    // PGRST116 = "no rows found" (expected for new users) — anything else is a real error
    console.error(
      "[getOrCreateStore] Store fetch failed:",
      fetchErr.message,
      fetchErr.code,
    );
    return {
      store: null,
      error: `Database error: ${fetchErr.message}. Make sure you have run the schema.sql in your Supabase SQL Editor.`,
    };
  }

  // Create a default store on first login
  const email = user.email || "user";
  const username = email
    .split("@")[0]
    .replace(/[^a-z0-9]/gi, "-")
    .toLowerCase();

  const { data: newStore, error: insertErr } = await supabase
    .from("stores")
    .insert({
      owner_id: user.id,
      name: "My Store",
      username: `${username}-${Date.now().toString(36)}`,
    })
    .select()
    .single();

  if (insertErr) {
    console.error(
      "[getOrCreateStore] Store creation failed:",
      insertErr.message,
      insertErr.code,
    );
    return {
      store: null,
      error: `Could not create your store: ${insertErr.message}. Make sure the database schema is applied.`,
    };
  }

  return { store: newStore, error: null };
}

export async function updateStore(
  storeId: string,
  data: {
    name?: string;
    username?: string;
    description?: string;
    brand_color?: string;
    whatsapp_number?: string;
    instagram_url?: string;
    tiktok_url?: string;
    facebook_url?: string;
    website_url?: string;
    logo_url?: string;
  },
) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("stores")
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq("id", storeId);

  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  return { success: true };
}

export async function getDashboardStats(storeId: string) {
  const supabase = await createClient();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);

  const [
    { data: products },
    { data: variants },
    { count: totalOrders },
    { count: ordersToday },
    { count: ordersThisWeek },
  ] = await Promise.all([
    supabase
      .from("products")
      .select("id")
      .eq("store_id", storeId)
      .eq("is_active", true),
    supabase
      .from("product_variants")
      .select(
        "stock_count, low_stock_threshold, product_id, products!inner(store_id)",
      )
      .eq("products.store_id", storeId),
    supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("store_id", storeId),
    supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("store_id", storeId)
      .gte("created_at", today.toISOString()),
    supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("store_id", storeId)
      .gte("created_at", weekAgo.toISOString()),
  ]);

  const allVariants = variants || [];
  const lowStock = allVariants.filter(
    (v) => v.stock_count > 0 && v.stock_count <= v.low_stock_threshold,
  ).length;
  const outOfStock = allVariants.filter((v) => v.stock_count === 0).length;

  return {
    total_products: products?.length || 0,
    low_stock_products: lowStock,
    out_of_stock_products: outOfStock,
    orders_today: ordersToday || 0,
    orders_this_week: ordersThisWeek || 0,
    total_orders: totalOrders || 0,
  };
}

export async function uploadStoreImage(
  file: FormData,
): Promise<{ url?: string; error?: string }> {
  const supabase = await createClient();
  const imageFile = file.get("file") as File;
  if (!imageFile) return { error: "No file provided" };

  // Validate file type
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!allowedTypes.includes(imageFile.type)) {
    return { error: "Only JPEG, PNG, WebP, and GIF images are allowed" };
  }
  // Validate file size (5MB)
  if (imageFile.size > 5 * 1024 * 1024) {
    return { error: "Image must be under 5MB" };
  }

  const ext = imageFile.name.split(".").pop();
  const fileName = `store-logos/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("product-images")
    .upload(fileName, imageFile, { cacheControl: "3600", upsert: false });

  if (uploadError) return { error: uploadError.message };

  const { data } = supabase.storage
    .from("product-images")
    .getPublicUrl(fileName);
  return { url: data.publicUrl };
}
export async function updatePaymentSettings(
  storeId: string,
  data: {
    instapay_phone?: string;
    fawry_merchant_code?: string;
    fawry_api_key?: string;
    payment_methods?: string[];
  },
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("stores")
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq("id", storeId);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { success: true };
}
