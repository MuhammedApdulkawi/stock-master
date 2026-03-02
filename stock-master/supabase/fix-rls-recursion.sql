-- ============================================================
-- FIX: Circular RLS Policy (infinite recursion on "stores")
-- Run this in your Supabase SQL Editor to fix blank pages
-- ============================================================
-- Step 1: Create SECURITY DEFINER helper functions
-- These bypass RLS to prevent the circular dependency
CREATE OR REPLACE FUNCTION is_store_member(store_uuid UUID) RETURNS BOOLEAN AS $$ BEGIN RETURN EXISTS (
        SELECT 1
        FROM store_members
        WHERE store_id = store_uuid
            AND user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
CREATE OR REPLACE FUNCTION is_store_owner(store_uuid UUID) RETURNS BOOLEAN AS $$ BEGIN RETURN EXISTS (
        SELECT 1
        FROM stores
        WHERE id = store_uuid
            AND owner_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- Step 2: Drop the broken circular policies
DROP POLICY IF EXISTS "Store members can view" ON stores;
DROP POLICY IF EXISTS "Store owners manage members" ON store_members;
DROP POLICY IF EXISTS "Store owners can do everything" ON stores;
-- Step 3: Recreate policies using SECURITY DEFINER functions (no circular dependency)
CREATE POLICY "Store owners can do everything" ON stores FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Store members can view" ON stores FOR
SELECT USING (is_store_member(id));
CREATE POLICY "Store owners manage members" ON store_members FOR ALL USING (is_store_owner(store_id)) WITH CHECK (is_store_owner(store_id));