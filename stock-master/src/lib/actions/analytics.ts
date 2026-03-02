"use server";
import { createClient } from "@/lib/supabase/server";

export async function getAnalytics(storeId: string, days = 30) {
  const supabase = await createClient();
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data: orders } = await supabase
    .from("orders")
    .select(`*, order_items(*)`)
    .eq("store_id", storeId)
    .gte("created_at", since.toISOString())
    .order("created_at", { ascending: true });

  const allOrders = orders || [];

  // Revenue by day
  const revenueByDay: Record<string, number> = {};
  const ordersByDay: Record<string, number> = {};
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    revenueByDay[key] = 0;
    ordersByDay[key] = 0;
  }
  for (const order of allOrders) {
    if (order.status === "cancelled") continue;
    const key = order.created_at.slice(0, 10);
    if (revenueByDay[key] !== undefined) {
      revenueByDay[key] += Number(order.total_amount) || 0;
      ordersByDay[key] = (ordersByDay[key] || 0) + 1;
    }
  }

  const dailyRevenue = Object.entries(revenueByDay).map(([date, revenue]) => ({
    date,
    revenue,
    orders: ordersByDay[date] || 0,
  }));

  // Revenue by channel
  const channelMap: Record<string, number> = {};
  for (const order of allOrders) {
    if (order.status === "cancelled") continue;
    const ch = order.source || "other";
    channelMap[ch] = (channelMap[ch] || 0) + (Number(order.total_amount) || 0);
  }
  const byChannel = Object.entries(channelMap)
    .map(([channel, revenue]) => ({ channel, revenue }))
    .sort((a, b) => b.revenue - a.revenue);

  // Best-selling products
  const productSales: Record<
    string,
    { name: string; qty: number; revenue: number }
  > = {};
  for (const order of allOrders) {
    if (order.status === "cancelled") continue;
    for (const item of order.order_items || []) {
      const key = item.product_id;
      if (!productSales[key]) {
        productSales[key] = { name: item.product_name, qty: 0, revenue: 0 };
      }
      productSales[key].qty += item.quantity;
      productSales[key].revenue += item.price * item.quantity;
    }
  }
  const bestSellers = Object.entries(productSales)
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  // Totals
  const totalRevenue = allOrders
    .filter((o) => o.status !== "cancelled")
    .reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
  const totalOrders = allOrders.filter((o) => o.status !== "cancelled").length;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const pendingOrders = allOrders.filter((o) => o.status === "pending").length;

  return {
    dailyRevenue,
    byChannel,
    bestSellers,
    totalRevenue,
    totalOrders,
    avgOrderValue,
    pendingOrders,
  };
}
