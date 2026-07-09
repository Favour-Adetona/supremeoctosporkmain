-- Database Debugging & Verification Script
-- Run this in Supabase SQL Editor to verify subscription data was created

-- Check 1: View all stores
SELECT 'Stores' AS check_type, COUNT(*) AS count, json_agg(json_build_object(
  'id', id, 
  'name', name, 
  'owner_email', owner_email, 
  'subscription_status', subscription_status,
  'created_at', created_at
)) AS data
FROM public.stores;

-- Check 2: View all users
SELECT 'Users' AS check_type, COUNT(*) AS count, json_agg(json_build_object(
  'id', id, 
  'email', email, 
  'role', role, 
  'store_id', store_id,
  'password_setup_required', password_setup_required,
  'created_at', created_at
)) AS data
FROM public.users
WHERE store_id IS NOT NULL;

-- Check 3: View temporary credentials
SELECT 'Temporary Credentials' AS check_type, COUNT(*) AS count, json_agg(json_build_object(
  'id', id,
  'email', email,
  'role', role,
  'store_id', store_id,
  'user_id', user_id,
  'used', used,
  'created_at', created_at,
  'expires_at', expires_at
)) AS data
FROM public.temporary_credentials
WHERE store_id IS NOT NULL;

-- Check 4: View email notifications
SELECT 'Email Notifications' AS check_type, COUNT(*) AS count, json_agg(json_build_object(
  'id', id,
  'store_id', store_id,
  'email', email,
  'status', status,
  'created_at', created_at,
  'failure_reason', failure_reason
)) AS data
FROM public.email_notifications
WHERE store_id IS NOT NULL
ORDER BY created_at DESC
LIMIT 10;

-- Check 5: Verify store-user relationship
SELECT 
  s.id as store_id,
  s.name as store_name,
  s.owner_email,
  u.id as user_id,
  u.email as user_email,
  u.role,
  u.password_setup_required
FROM public.stores s
LEFT JOIN public.users u ON s.id = u.store_id
ORDER BY s.created_at DESC;

-- Check 6: Auth users (Note: This requires checking Supabase Auth directly)
-- You'll need to check the Authentication section in Supabase dashboard for this

-- TROUBLESHOOTING QUERIES:

-- If stores are created but no users, run this to check for errors:
SELECT * FROM public.audit_trail 
WHERE details LIKE '%error%' OR details LIKE '%Error%'
ORDER BY created_at DESC
LIMIT 20;

-- Check if there are duplicate emails (which would cause auth.createUser to fail):
SELECT email, COUNT(*) as count 
FROM auth.users 
GROUP BY email 
HAVING COUNT(*) > 1;

-- Check the raw auth users table:
SELECT id, email, created_at, user_metadata
FROM auth.users
ORDER BY created_at DESC
LIMIT 20;

-- View RLS policies to ensure they aren't blocking writes:
SELECT * FROM pg_policies 
WHERE tablename IN ('stores', 'users', 'temporary_credentials');
