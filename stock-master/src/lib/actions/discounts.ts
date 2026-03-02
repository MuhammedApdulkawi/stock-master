"use server";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function getDiscountCodes(storeId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("discount_codes")
    .select("*")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });
  return data || [];
}

export async function createDiscountCode(
  storeId: string,
  data: {
    code: string;
    type: "percentage" | "fixed";
    value: number;
    min_order_amount?: number;
    max_uses?: number;
    expires_at?: string;
  },
) {
  if (!data.code.trim()) return { error: "Discount code is required" };
  if (data.value <= 0)
    return { error: "Discount value must be greater than 0" };
  if (data.type === "percentage" && data.value > 100)
    return { error: "Percentage discount cannot exceed 100%" };
  if (data.min_order_amount != null && data.min_order_amount < 0)
    return { error: "Minimum order amount cannot be negative" };
  if (data.expires_at && new Date(data.expires_at) < new Date())
    return { error: "Expiry date must be in the future" };
  const supabase = await createClient();
  const { data: created, error } = await supabase
    .from("discount_codes")
    .insert({
      store_id: storeId,
      ...data,
      code: data.code.toUpperCase().trim(),
    })
    .select()
    .single();
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return created;
}

export async function toggleDiscountCode(id: string, isActive: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("discount_codes")
    .update({ is_active: isActive })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteDiscountCode(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("discount_codes").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { success: true };
}

// Called from the public store to validate a code
export async function validateDiscountCode(
  storeId: string,
  code: string,
  orderTotal: number,
) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("discount_codes")
    .select("*")
    .eq("store_id", storeId)
    .eq("code", code.toUpperCase().trim())
    .eq("is_active", true)
    .single();

  if (!data) return { error: "Invalid or expired code" };
  if (data.expires_at && new Date(data.expires_at) < new Date())
    return { error: "This code has expired" };
  if (data.max_uses !== null && data.uses_count >= data.max_uses)
    return { error: "This code has reached its usage limit" };
  if (data.min_order_amount && orderTotal < data.min_order_amount)
    return { error: `Minimum order amount is ${data.min_order_amount} EGP` };

  const discount =
    data.type === "percentage"
      ? Math.min((orderTotal * data.value) / 100, orderTotal)
      : Math.min(data.value, orderTotal);

  return { discount, code: data };
}

// Increment usage count after a successful order
export async function useDiscountCode(codeId: string) {
  const supabase = await createClient();
  await supabase.rpc("increment_discount_uses", { code_id: codeId });
}
