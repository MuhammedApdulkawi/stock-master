"use server";
import { createClient } from "@/lib/supabase/server";
import { generateOrderNumber } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import { updateVariantStock } from "./products";

export async function createOrder(
  storeId: string,
  data: {
    customer_name?: string;
    customer_phone?: string;
    customer_note?: string;
    source: string;
    items: Array<{
      product_id: string;
      variant_id: string;
      product_name: string;
      variant_name: string;
      price: number;
      quantity: number;
    }>;
  },
) {
  if (!data.items || data.items.length === 0)
    return { error: "Order must contain at least one item" };
  for (const item of data.items) {
    if (item.quantity < 1) return { error: "Quantity must be at least 1" };
    if (item.price < 0) return { error: "Price cannot be negative" };
  }
  const supabase = await createClient();

  const totalAmount = data.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const orderNumber = generateOrderNumber();

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      store_id: storeId,
      order_number: orderNumber,
      customer_name: data.customer_name,
      customer_phone: data.customer_phone,
      customer_note: data.customer_note,
      source: data.source,
      total_amount: totalAmount,
      status: "pending",
    })
    .select()
    .single();

  if (error) return { error: error.message };

  // Insert order items
  const { error: itemsError } = await supabase
    .from("order_items")
    .insert(data.items.map((item) => ({ order_id: order.id, ...item })));

  if (itemsError) return { error: itemsError.message };

  // Deduct stock for each item
  for (const item of data.items) {
    await updateVariantStock(
      item.variant_id,
      storeId,
      -item.quantity,
      "sale",
      data.source,
    );
  }

  revalidatePath("/", "layout");
  return { success: true, order };
}

export async function getRecentOrders(storeId: string, limit = 10) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select(`*, items:order_items(*)`)
    .eq("store_id", storeId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return data || [];
}

const VALID_ORDER_STATUSES = [
  "pending",
  "confirmed",
  "fulfilled",
  "cancelled",
] as const;

export async function updateOrderStatus(orderId: string, status: string) {
  if (!VALID_ORDER_STATUSES.includes(status as any)) {
    return { error: `Invalid status: ${status}` };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("orders")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", orderId);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { success: true };
}
