"use server";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function getProducts(storeId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(`*, variants:product_variants(*)`)
    .eq("store_id", storeId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) return [];
  return data || [];
}

export async function createProduct(
  storeId: string,
  data: {
    name: string;
    name_ar?: string;
    description?: string;
    description_ar?: string;
    product_type: "physical" | "digital";
    base_price?: number;
    images?: string[];
    variants: Array<{
      name: string;
      name_ar?: string;
      price?: number;
      stock_count: number;
      low_stock_threshold?: number;
      sku?: string;
    }>;
  },
) {
  if (!data.name.trim()) return { error: "Product name is required" };
  if (data.base_price != null && data.base_price < 0)
    return { error: "Price cannot be negative" };
  if (data.variants.length === 0)
    return { error: "At least one variant is required" };
  for (const v of data.variants) {
    if (!v.name.trim()) return { error: "All variants must have a name" };
    if (v.stock_count < 0) return { error: "Stock count cannot be negative" };
    if (v.price != null && v.price < 0)
      return { error: "Variant price cannot be negative" };
  }
  const supabase = await createClient();

  const { variants, ...productData } = data;

  const { data: product, error } = await supabase
    .from("products")
    .insert({
      store_id: storeId,
      ...productData,
      images: productData.images || [],
    })
    .select()
    .single();

  if (error) return { error: error.message };

  if (variants.length > 0) {
    const { error: variantError } = await supabase
      .from("product_variants")
      .insert(variants.map((v) => ({ product_id: product.id, ...v })));

    if (variantError) return { error: variantError.message };
  }

  revalidatePath("/", "layout");
  return { success: true, product };
}

export async function updateProduct(
  productId: string,
  data: {
    name?: string;
    name_ar?: string;
    description?: string;
    description_ar?: string;
    base_price?: number;
    is_active?: boolean;
    images?: string[];
  },
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq("id", productId);

  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function updateProductFull(
  productId: string,
  data: {
    name: string;
    name_ar?: string;
    description?: string;
    product_type: "physical" | "digital";
    base_price?: number;
    images?: string[];
    variants: Array<{
      id?: string;
      name: string;
      name_ar?: string;
      price?: number;
      stock_count: number;
      low_stock_threshold?: number;
      sku?: string;
    }>;
  },
) {
  const supabase = await createClient();
  const { variants, ...productData } = data;

  // Update product
  const { error } = await supabase
    .from("products")
    .update({ ...productData, updated_at: new Date().toISOString() })
    .eq("id", productId);

  if (error) return { error: error.message };

  // Upsert variants that have an id, insert new ones
  const existingVariants = variants.filter((v) => v.id);
  const newVariants = variants.filter((v) => !v.id);

  for (const variant of existingVariants) {
    await supabase
      .from("product_variants")
      .update({
        name: variant.name,
        name_ar: variant.name_ar,
        price: variant.price,
        stock_count: variant.stock_count,
        low_stock_threshold: variant.low_stock_threshold,
        sku: variant.sku,
      })
      .eq("id", variant.id!);
  }

  if (newVariants.length > 0) {
    await supabase
      .from("product_variants")
      .insert(newVariants.map((v) => ({ product_id: productId, ...v })));
  }

  revalidatePath("/", "layout");
  return { success: true };
}

export async function uploadProductImage(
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
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("product-images")
    .upload(fileName, imageFile, { cacheControl: "3600", upsert: false });

  if (uploadError) return { error: uploadError.message };

  const { data } = supabase.storage
    .from("product-images")
    .getPublicUrl(fileName);
  return { url: data.publicUrl };
}

export async function deleteProduct(productId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", productId);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function updateVariantStock(
  variantId: string,
  storeId: string,
  change: number,
  reason: string,
  source?: string,
) {
  const supabase = await createClient();

  const { data: variant } = await supabase
    .from("product_variants")
    .select("stock_count, name, product_id, products(name, store_id)")
    .eq("id", variantId)
    .single();

  if (!variant) return { error: "Variant not found" };

  const newStock = Math.max(0, variant.stock_count + change);

  const { error } = await supabase
    .from("product_variants")
    .update({ stock_count: newStock, updated_at: new Date().toISOString() })
    .eq("id", variantId);

  if (error) return { error: error.message };

  // Log the stock change
  const product = variant.products as any;
  await supabase.from("stock_logs").insert({
    store_id: storeId,
    variant_id: variantId,
    product_name: product?.name,
    variant_name: variant.name,
    change_amount: change,
    new_stock_count: newStock,
    reason,
    source: source || "manual",
  });

  revalidatePath("/", "layout");
  return { success: true, newStock };
}
