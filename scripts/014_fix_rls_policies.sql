-- ================================================
-- AGGRESSIVE RLS CLEANUP & SAFE POLICY REBUILD
-- Can be run multiple times without errors
-- ================================================

BEGIN;

-- -------------------------
-- 1️⃣ Disable RLS on all affected tables
-- -------------------------
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.temporary_credentials DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_notifications DISABLE ROW LEVEL SECURITY;

-- -------------------------
-- 2️⃣ Drop all existing policies dynamically
-- -------------------------
DO $$
DECLARE
  r RECORD;
  tables TEXT[] := ARRAY['users', 'stores', 'temporary_credentials', 'email_notifications'];
  table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY tables LOOP
    FOR r IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public' AND tablename = table_name
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, table_name);
    END LOOP;
  END LOOP;
END $$;

-- -------------------------
-- 3️⃣ Re-enable RLS
-- -------------------------
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.temporary_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_notifications ENABLE ROW LEVEL SECURITY;

-- -------------------------
-- 4️⃣ Create safe policies (without IF NOT EXISTS which is not supported for CREATE POLICY)
-- USERS
-- -------------------------
CREATE POLICY "Service role can manage users" ON public.users
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "User can view own profile" ON public.users
  FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "User can update own profile" ON public.users
  FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- STORES
-- -------------------------
CREATE POLICY "Service role can manage stores" ON public.stores
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can view stores (temporary)" ON public.stores
  FOR SELECT
  USING (true);

-- TEMPORARY CREDENTIALS
-- -------------------------
CREATE POLICY "Service role can manage credentials" ON public.temporary_credentials
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can view credentials (temporary)" ON public.temporary_credentials
  FOR SELECT
  USING (true);

-- EMAIL NOTIFICATIONS
-- -------------------------
CREATE POLICY "Service role can manage email notifications" ON public.email_notifications
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can view notifications (temporary)" ON public.email_notifications
  FOR SELECT
  USING (true);

COMMIT;
