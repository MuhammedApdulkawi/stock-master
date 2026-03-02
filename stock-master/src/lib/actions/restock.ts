"use server";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function getAllVariantsForRestock(storeId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("product_variants")
    .select(
      `
      id, name, stock_count, low_stock_threshold, sku, price, attributes,
      products!inner(id, name, store_id, is_active)
    `,
    )
    .eq("products.store_id", storeId)
    .order("stock_count", { ascending: true });

  return (data || []).map((v) => {
    const product = Array.isArray(v.products) ? v.products[0] : v.products;
    return {
      id: v.id,
      name: v.name,
      stock_count: v.stock_count,
      low_stock_threshold: v.low_stock_threshold,
      sku: v.sku,
      price: v.price,
      attributes: (v.attributes as Record<string, string>) ?? {},
      product_name: (product as { name: string } | null)?.name ?? "Unknown",
    };
  });
}

export async function batchUpdateStock(
  updates: Array<{
    variantId: string;
    storeId: string;
    newStock: number;
    reason: string;
  }>,
) {
  const supabase = await createClient();
  const errors: string[] = [];

  for (const u of updates) {
    if (u.newStock < 0) {
      errors.push(`Stock cannot be negative for variant ${u.variantId}`);
      continue;
    }

    const { data: variant } = await supabase
      .from("product_variants")
      .select("stock_count, name, product_id, products(name, store_id)")
      .eq("id", u.variantId)
      .single();

    if (!variant) {
      errors.push(`Variant ${u.variantId} not found`);
      continue;
    }

    const oldQty = variant.stock_count;
    const change = u.newStock - oldQty;

    const { error } = await supabase
      .from("product_variants")
      .update({ stock_count: u.newStock })
      .eq("id", u.variantId);

    if (error) {
      errors.push(error.message);
      continue;
    }

    // Log the change using correct column names matching stock_logs schema
    if (change !== 0) {
      const product = Array.isArray(variant.products)
        ? variant.products[0]
        : variant.products;
      const { error: logError } = await supabase.from("stock_logs").insert({
        store_id: u.storeId,
        variant_id: u.variantId,
        product_name: (product as any)?.name ?? "Unknown",
        variant_name: variant.name,
        change_amount: change,
        new_stock_count: u.newStock,
        reason: u.reason,
        source: "manual_restock",
      });
      if (logError) {
        console.error(
          "[batchUpdateStock] stock_logs insert failed:",
          logError.message,
        );
      }
    }
  }

  revalidatePath("/", "layout");
  return { errors };
}
