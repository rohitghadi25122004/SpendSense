-- ===============================================
-- SPENDSENSE DATABASE FIX SCRIPT (FINAL)
-- ===============================================
-- Run this in your Supabase SQL Editor.

-- STEP 1: Add the missing 'profession' column to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS profession TEXT;

-- STEP 2: Add missing columns for Profile Photo and Currency
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS avatar_url TEXT,
ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'INR';

-- STEP 3: Add the missing 'raw_sms_text' column to expenses
ALTER TABLE public.expenses 
ADD COLUMN IF NOT EXISTS raw_sms_text TEXT;

-- STEP 4: Fix the 'ON CONFLICT' error for Category Seeding
-- We first ensure the 'name' column is unique, then insert the data.

-- 3a. Make the 'name' column unique (if it's not already)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'categories_name_key'
    ) THEN
        ALTER TABLE public.categories ADD CONSTRAINT categories_name_key UNIQUE (name);
    END IF;
END $$;

-- 3b. Safe Insert with ON CONFLICT
INSERT INTO public.categories (name, icon, color_hex)
VALUES 
    ('Food', 'coffee', '#f59e0b'),
    ('Shopping', 'shopping-cart', '#3b82f6'),
    ('Transport', 'car', '#10b981'),
    ('Housing', 'home', '#6366f1'),
    ('Essentials', 'wallet', '#8b5cf6'),
    ('Bills', 'credit-card', '#ef4444'),
    ('General', 'box', '#94a3b8')
ON CONFLICT (name) DO NOTHING;

-- STEP 5: Reset RLS Policies (Optional but helps during dev)
-- Only run this if your app can't fetch data.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Allow all access to profiles" ON public.profiles;
    DROP POLICY IF EXISTS "Allow all access to categories" ON public.categories;
    DROP POLICY IF EXISTS "Allow all access to expenses" ON public.expenses;
    
    CREATE POLICY "Allow all access to profiles" ON public.profiles FOR ALL USING (true);
    CREATE POLICY "Allow all access to categories" ON public.categories FOR ALL USING (true);
    CREATE POLICY "Allow all access to expenses" ON public.expenses FOR ALL USING (true);
END $$;
-- STEP 6: Add 'device_id' for cross-device isolation
ALTER TABLE public.expenses 
ADD COLUMN IF NOT EXISTS device_id TEXT;
