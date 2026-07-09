-- COPY & PASTE THIS INTO SUPABASE SQL EDITOR
-- Go to: Supabase Dashboard → Your Project → SQL Editor → New Query

-- =====================================================
-- Step 1: Create temporary_credentials table
-- =====================================================

CREATE TABLE IF NOT EXISTS public.temporary_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  email VARCHAR NOT NULL,
  temporary_password VARCHAR NOT NULL,
  role VARCHAR NOT NULL CHECK (role IN ('admin', 'staff')),
  used BOOLEAN DEFAULT FALSE,
  used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '7 days'),
  UNIQUE(user_id)
);

-- Create indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_temporary_credentials_user_id ON public.temporary_credentials(user_id);
CREATE INDEX IF NOT EXISTS idx_temporary_credentials_store_id ON public.temporary_credentials(store_id);
CREATE INDEX IF NOT EXISTS idx_temporary_credentials_email ON public.temporary_credentials(email);

-- Enable RLS
ALTER TABLE public.temporary_credentials ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Drop policies if they already exist to make this script idempotent
DROP POLICY IF EXISTS "Users can view their own temporary credentials" ON public.temporary_credentials;
DROP POLICY IF EXISTS "Service role can insert temporary credentials" ON public.temporary_credentials;
DROP POLICY IF EXISTS "Service role can update temporary credentials" ON public.temporary_credentials;

CREATE POLICY "Users can view their own temporary credentials" 
ON public.temporary_credentials 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Service role can insert temporary credentials" 
ON public.temporary_credentials 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Service role can update temporary credentials" 
ON public.temporary_credentials 
FOR UPDATE 
USING (true);

-- =====================================================
-- Step 2: Create email_notifications table (if not exists)
-- =====================================================

CREATE TABLE IF NOT EXISTS public.email_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_email VARCHAR NOT NULL,
  recipient_name VARCHAR NOT NULL,
  recipient_role VARCHAR NOT NULL,
  email_type VARCHAR NOT NULL,
  subject VARCHAR NOT NULL,
  resend_message_id VARCHAR,
  status VARCHAR NOT NULL CHECK (status IN ('sent', 'failed', 'pending')),
  failure_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  sent_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_email_notifications_store_id ON public.email_notifications(store_id);
CREATE INDEX IF NOT EXISTS idx_email_notifications_user_id ON public.email_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_email_notifications_email ON public.email_notifications(user_email);

-- =====================================================
-- Step 3: Fix RLS Policies to Allow Subscription
-- =====================================================

-- CRITICAL: The stores table needs to allow INSERT for service role
-- If you see errors like "new row violates row-level security policy",
-- these policies fix it

-- Drop existing policies that may block inserts
DROP POLICY IF EXISTS "Users can view their own store" ON public.stores;
DROP POLICY IF EXISTS "All users can view products" ON public.products;
DROP POLICY IF EXISTS "Authenticated users can insert products" ON public.products;
DROP POLICY IF EXISTS "Service role can insert stores" ON public.stores;
DROP POLICY IF EXISTS "Service role can select stores" ON public.stores;
DROP POLICY IF EXISTS "Users can view their store" ON public.stores;

-- Re-create stores table policies
CREATE POLICY "Service role can insert stores" ON public.stores
  FOR INSERT 
  WITH CHECK (true);

CREATE POLICY "Service role can select stores" ON public.stores
  FOR SELECT
  USING (true);

CREATE POLICY "Users can view their store" ON public.stores
  FOR SELECT
  USING (id IN (SELECT store_id FROM public.users WHERE id = auth.uid() AND store_id IS NOT NULL));

-- Ensure users table allows insert/select
DROP POLICY IF EXISTS "Users can view users" ON public.users;
DROP POLICY IF EXISTS "Users can insert users" ON public.users;
DROP POLICY IF EXISTS "Service role can insert users" ON public.users;
DROP POLICY IF EXISTS "Service role can select users" ON public.users;
DROP POLICY IF EXISTS "Users can view store users" ON public.users;

CREATE POLICY "Service role can insert users" ON public.users
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Service role can select users" ON public.users
  FOR SELECT
  USING (true);

CREATE POLICY "Users can view store users" ON public.users
  FOR SELECT
  USING (store_id IN (SELECT store_id FROM public.users WHERE id = auth.uid() AND store_id IS NOT NULL));

-- Ensure temporary_credentials table allows all service role operations
DROP POLICY IF EXISTS "Service role can manage temporary credentials" ON public.temporary_credentials;

CREATE POLICY "Service role can manage temporary credentials" ON public.temporary_credentials
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Ensure email_notifications table allows all service role operations
ALTER TABLE public.email_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role can manage email notifications" ON public.email_notifications;

CREATE POLICY "Service role can manage email notifications" ON public.email_notifications
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- DONE! Tables are now ready for your subscription flow
-- =====================================================

-- To verify, run this:
SELECT 
  table_name 
FROM 
  information_schema.tables 
WHERE 
  table_schema = 'public' 
  AND table_name IN ('stores', 'users', 'temporary_credentials', 'email_notifications');
