// ──────────────────────────────────────────────────────────────────────────────
// Stock-Master — Shared TypeScript Types
// ──────────────────────────────────────────────────────────────────────────────

export type Locale = "en" | "ar";

export type UserRole = "owner" | "manager" | "viewer";

export type ProductType = "physical" | "digital";

export type OrderStatus = "pending" | "confirmed" | "fulfilled" | "cancelled";

export type SaleSource =
  | "link_in_bio"
  | "instagram_dm"
  | "tiktok"
  | "facebook"
  | "website"
  | "other";

// ── Database Row Types ────────────────────────────────────────────────────────

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  preferred_language: Locale;
  created_at: string;
  updated_at: string;
}

export interface Store {
  id: string;
  owner_id: string;
  name: string;
  username: string;
  description: string | null;
  logo_url: string | null;
  cover_url: string | null;
  brand_color: string;
  whatsapp_number: string | null;
  instagram_url: string | null;
  tiktok_url: string | null;
  facebook_url: string | null;
  website_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StoreMember {
  id: string;
  store_id: string;
  user_id: string;
  role: UserRole;
  created_at: string;
  profile?: Profile;
}

export interface Product {
  id: string;
  store_id: string;
  name: string;
  name_ar: string | null;
  description: string | null;
  description_ar: string | null;
  product_type: ProductType;
  base_price: number | null;
  images: string[];
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  variants?: ProductVariant[];
}

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  name_ar: string | null;
  sku: string | null;
  price: number | null;
  stock_count: number;
  low_stock_threshold: number;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  store_id: string;
  order_number: string;
  customer_name: string | null;
  customer_phone: string | null;
  customer_note: string | null;
  status: OrderStatus;
  source: SaleSource;
  total_amount: number | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  variant_name: string | null;
  price: number;
  quantity: number;
}

export interface StockLog {
  id: string;
  store_id: string;
  variant_id: string | null;
  product_name: string | null;
  variant_name: string | null;
  change_amount: number;
  new_stock_count: number;
  reason: string | null;
  source: SaleSource | null;
  order_id: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
}

// ── Computed / UI Types ───────────────────────────────────────────────────────

export interface ProductWithStock extends Product {
  total_stock: number;
  is_low_stock: boolean;
  variant_count: number;
}

export interface DashboardStats {
  total_products: number;
  low_stock_products: number;
  out_of_stock_products: number;
  orders_today: number;
  orders_this_week: number;
  total_orders: number;
}

export interface CartItem {
  product_id: string;
  variant_id: string;
  product_name: string;
  variant_name: string;
  price: number;
  quantity: number;
  max_stock: number;
}
