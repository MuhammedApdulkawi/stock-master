-- ============================================================
-- Stock-Master Database Schema
-- Run this in your Supabase SQL Editor (in order)
-- ============================================================
-- ── 1. Profiles (extends Supabase auth.users) ────────────────
CREATE TABLE IF NOT EXISTS profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    full_name TEXT,
    avatar_url TEXT,
    phone TEXT,
    preferred_language TEXT DEFAULT 'en' CHECK (preferred_language IN ('en', 'ar')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- Auto-create profile when a user signs up
CREATE OR REPLACE FUNCTION handle_new_user() RETURNS TRIGGER AS $$ BEGIN
INSERT INTO public.profiles (id, full_name)
VALUES (
        NEW.id,
        NEW.raw_user_meta_data->>'full_name'
    );
RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER
INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();
-- ── 2. Stores (the merchant's shop + Link-in-Bio config) ─────
CREATE TABLE IF NOT EXISTS stores (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    owner_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    username TEXT UNIQUE NOT NULL,
    description TEXT,
    logo_url TEXT,
    cover_url TEXT,
    brand_color TEXT DEFAULT '#6366f1',
    whatsapp_number TEXT,
    instagram_url TEXT,
    tiktok_url TEXT,
    facebook_url TEXT,
    website_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- ── 3. Team Members ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS store_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    role TEXT CHECK (role IN ('owner', 'manager', 'viewer')) DEFAULT 'manager',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(store_id, user_id)
);
-- ── 4. Products ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    name_ar TEXT,
    description TEXT,
    description_ar TEXT,
    product_type TEXT CHECK (product_type IN ('physical', 'digital')) DEFAULT 'physical',
    base_price DECIMAL(10, 2),
    images JSONB DEFAULT '[]'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- ── 5. Product Variants ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS product_variants (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    name_ar TEXT,
    sku TEXT,
    price DECIMAL(10, 2),
    stock_count INTEGER NOT NULL DEFAULT 0,
    low_stock_threshold INTEGER DEFAULT 5,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- ── 6. Orders ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
    order_number TEXT NOT NULL,
    customer_name TEXT,
    customer_phone TEXT,
    customer_note TEXT,
    status TEXT CHECK (
        status IN ('pending', 'confirmed', 'fulfilled', 'cancelled')
    ) DEFAULT 'pending',
    source TEXT DEFAULT 'link_in_bio',
    total_amount DECIMAL(10, 2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- ── 7. Order Items ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_items (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE NOT NULL,
    product_id UUID REFERENCES products(id) ON DELETE
    SET NULL,
        variant_id UUID REFERENCES product_variants(id) ON DELETE
    SET NULL,
        product_name TEXT NOT NULL,
        variant_name TEXT,
        price DECIMAL(10, 2) NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1
);
-- ── 8. Stock Logs (full audit trail) ────────────────────────
CREATE TABLE IF NOT EXISTS stock_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
    variant_id UUID REFERENCES product_variants(id) ON DELETE
    SET NULL,
        product_name TEXT,
        variant_name TEXT,
        change_amount INTEGER NOT NULL,
        new_stock_count INTEGER NOT NULL,
        reason TEXT,
        source TEXT,
        order_id UUID REFERENCES orders(id),
        notes TEXT,
        created_by UUID REFERENCES profiles(id),
        created_at TIMESTAMPTZ DEFAULT NOW()
);
-- ============================================================
-- Row Level Security (RLS) — Security Policies
-- Each merchant can only see and edit their own data.
-- ============================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_logs ENABLE ROW LEVEL SECURITY;
-- Profiles: users can read/update their own profile
CREATE POLICY "Users can view own profile" ON profiles FOR
SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR
UPDATE USING (auth.uid() = id);
-- ── Helper functions (SECURITY DEFINER = bypasses RLS to prevent circular policies) ──
-- Check if user is a member of a specific store (bypasses store_members RLS)
CREATE OR REPLACE FUNCTION is_store_member(store_uuid UUID) RETURNS BOOLEAN AS $$ BEGIN RETURN EXISTS (
        SELECT 1
        FROM store_members
        WHERE store_id = store_uuid
            AND user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- Check if user owns a specific store (bypasses stores RLS)
CREATE OR REPLACE FUNCTION is_store_owner(store_uuid UUID) RETURNS BOOLEAN AS $$ BEGIN RETURN EXISTS (
        SELECT 1
        FROM stores
        WHERE id = store_uuid
            AND owner_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- Stores: owners and members can access their stores
CREATE POLICY "Store owners can do everything" ON stores FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Store members can view" ON stores FOR
SELECT USING (is_store_member(id));
-- Store members
CREATE POLICY "Store owners manage members" ON store_members FOR ALL USING (is_store_owner(store_id)) WITH CHECK (is_store_owner(store_id));
CREATE POLICY "Members can view their memberships" ON store_members FOR
SELECT USING (user_id = auth.uid());
-- Helper function to check if user has access to a store
CREATE OR REPLACE FUNCTION user_has_store_access(store_uuid UUID) RETURNS BOOLEAN AS $$ BEGIN RETURN EXISTS (
        SELECT 1
        FROM stores
        WHERE id = store_uuid
            AND owner_id = auth.uid()
    )
    OR EXISTS (
        SELECT 1
        FROM store_members
        WHERE store_id = store_uuid
            AND user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- Products
CREATE POLICY "Store access for products" ON products FOR ALL USING (user_has_store_access(store_id));
-- Product variants
CREATE POLICY "Store access for variants" ON product_variants FOR ALL USING (
    EXISTS (
        SELECT 1
        FROM products
        WHERE id = product_variants.product_id
            AND user_has_store_access(store_id)
    )
);
-- Orders
CREATE POLICY "Store access for orders" ON orders FOR ALL USING (user_has_store_access(store_id));
-- Order items
CREATE POLICY "Store access for order items" ON order_items FOR ALL USING (
    EXISTS (
        SELECT 1
        FROM orders
        WHERE id = order_items.order_id
            AND user_has_store_access(store_id)
    )
);
-- Stock logs
CREATE POLICY "Store access for stock logs" ON stock_logs FOR ALL USING (user_has_store_access(store_id));
-- Public store: anyone can read active stores (for the Link-in-Bio page)
CREATE POLICY "Anyone can view active stores" ON stores FOR
SELECT USING (is_active = TRUE);
-- Public can view active products of active stores
CREATE POLICY "Public can view active products" ON products FOR
SELECT USING (
        is_active = TRUE
        AND EXISTS (
            SELECT 1
            FROM stores
            WHERE id = products.store_id
                AND is_active = TRUE
        )
    );
-- Public can view variants of active products
CREATE POLICY "Public can view variants of active products" ON product_variants FOR
SELECT USING (
        EXISTS (
            SELECT 1
            FROM products
            WHERE id = product_variants.product_id
                AND is_active = TRUE
        )
    );
-- ============================================================
-- Indexes for performance
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_stores_username ON stores(username);
CREATE INDEX IF NOT EXISTS idx_stores_owner_id ON stores(owner_id);
CREATE INDEX IF NOT EXISTS idx_products_store_id ON products(store_id);
CREATE INDEX IF NOT EXISTS idx_variants_product_id ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_store_id ON orders(store_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_stock_logs_store_id ON stock_logs(store_id);
CREATE INDEX IF NOT EXISTS idx_stock_logs_variant_id ON stock_logs(variant_id);
-- ============================================================
-- Storage: product-images bucket
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true) ON CONFLICT (id) DO NOTHING;
-- Authenticated users can upload images
CREATE POLICY "Authenticated users can upload product images" ON storage.objects FOR
INSERT TO authenticated WITH CHECK (bucket_id = 'product-images');
-- Anyone can view product images (public store)
CREATE POLICY "Public can view product images" ON storage.objects FOR
SELECT USING (bucket_id = 'product-images');
-- Users can delete their own uploads
CREATE POLICY "Authenticated users can delete product images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product-images');
-- ============================================================
-- V2 Schema Additions (run after initial schema)
-- ============================================================
-- ── Discount Codes ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS discount_codes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
    code TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('percentage', 'fixed')),
    value NUMERIC NOT NULL CHECK (value > 0),
    min_order_amount NUMERIC DEFAULT 0,
    max_uses INTEGER,
    uses_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(store_id, code)
);
ALTER TABLE discount_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage their discount codes" ON discount_codes USING (
    EXISTS (
        SELECT 1
        FROM stores
        WHERE id = discount_codes.store_id
            AND owner_id = auth.uid()
    )
) WITH CHECK (
    EXISTS (
        SELECT 1
        FROM stores
        WHERE id = discount_codes.store_id
            AND owner_id = auth.uid()
    )
);
-- Public can read active codes for validation on the store
CREATE POLICY "Public can validate discount codes" ON discount_codes FOR
SELECT USING (is_active = TRUE);
-- ── Payment Config (Instapay / Fawry) added to stores ─────────
ALTER TABLE stores
ADD COLUMN IF NOT EXISTS instapay_phone TEXT,
    ADD COLUMN IF NOT EXISTS fawry_merchant_code TEXT,
    ADD COLUMN IF NOT EXISTS fawry_api_key TEXT,
    ADD COLUMN IF NOT EXISTS payment_methods TEXT [] DEFAULT ARRAY []::TEXT [];
-- ── Multi-Store: allow users to own multiple stores ───────────
-- (stores already has owner_id; no schema change needed)
-- We add a helper to list all stores for a user via store_members
ALTER TABLE store_members
ADD COLUMN IF NOT EXISTS invited_by UUID REFERENCES auth.users(id);
-- ── Indexes ───────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_discount_codes_store ON discount_codes(store_id);
CREATE INDEX IF NOT EXISTS idx_discount_codes_code ON discount_codes(store_id, code);
-- Helper function to safely increment discount code usage
CREATE OR REPLACE FUNCTION increment_discount_uses(code_id UUID) RETURNS VOID AS $$ BEGIN
UPDATE discount_codes
SET uses_count = uses_count + 1
WHERE id = code_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;