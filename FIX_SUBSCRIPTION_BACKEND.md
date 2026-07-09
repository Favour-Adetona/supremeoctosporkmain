# Subscription Backend Fix - Complete Guide

## What Was Fixed

The subscription backend wasn't storing store ID, name, roles, emails, and passwords due to **RLS (Row Level Security) policy issues** and **missing error handling**.

### Issues Identified & Fixed:

1. ✅ **RLS Policies Blocking Inserts**
   - The `stores` table had RLS enabled but no INSERT policy for service role
   - The `users` table lacked proper INSERT policies
   - The `temporary_credentials` and `email_notifications` tables weren't fully configured
   - **Fix**: Added explicit policies allowing service role to insert/update all tables

2. ✅ **Missing Error Details in Logs**
   - Previous logs showed generic errors without details
   - Couldn't tell if it failed during store creation, user creation, or credentials storage
   - **Fix**: Added detailed error logging with error codes, messages, and hints

3. ✅ **Email Message Still Referenced "Temporary Password"**
   - Emails were saying "This is a temporary password" when users set their own
   - **Fix**: Updated email template to reflect actual password workflow

4. ✅ **Missing Form Validation Logging**
   - Form wasn't logging what data it was sending
   - Couldn't verify passwords were being transmitted
   - **Fix**: Added `[Subscription Form]` logs showing what's being submitted

## Implementation Changes

### 1. Updated `app/api/paystack/verify/route.ts`
- ✅ Added detailed error logging with error codes
- ✅ Added validation of store data after creation
- ✅ Added validation of auth user data after creation
- ✅ Added better error messaging for each step
- ✅ Improved staff creation loop with better logging
- ✅ Added expires_at and used flags to temporary_credentials

### 2. Updated `app/api/paystack/initialize/route.ts`
- ✅ Added password validation (min 8 chars for all staff)
- ✅ Better log prefix: `[Paystack Initialize]` instead of `[v0]`
- ✅ Added request body validation

### 3. Updated `components/subscription-form.tsx`
- ✅ Added `[Subscription Form]` logging
- ✅ Logs what data is being submitted
- ✅ Better error handling with detailed error messages
- ✅ Logs network response status

### 4. Updated `lib/email.tsx`
- ✅ Updated email template to say "Password:" instead of "Temporary Password:"
- ✅ Removed "set a permanent password" instructions
- ✅ Updated next steps to match actual workflow

### 5. New RLS Policy Migration - `scripts/014_fix_rls_policies.sql`
- ✅ Proper policies for all tables
- ✅ Service role can insert/update/select
- ✅ Users can only access their own store data

### 6. Updated `RUN_THIS_IN_SUPABASE.sql`
- ✅ Added RLS policy fixes
- ✅ Drops old conflicting policies
- ✅ Creates new policies allowing service role operations

## Step-by-Step Fix Instructions

### Step 1: Run RLS Policy Migration in Supabase

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Navigate to your project → SQL Editor
3. Click "New Query"
4. Copy the entire contents of `RUN_THIS_IN_SUPABASE.sql`
5. Paste into the SQL editor
6. Click "Run"
7. You should see:
   \`\`\`
   ✓ You have completed this request successfully
   \`\`\`

### Step 2: Verify Policies Were Applied

In the same SQL editor, run this verification query:

\`\`\`sql
-- Check RLS policies on stores table
SELECT schemaname, tablename, policyname, permissive, roles, qual, with_check
FROM pg_policies 
WHERE tablename = 'stores'
ORDER BY policyname;

-- Should show:
-- - Service role can insert stores
-- - Service role can select stores  
-- - Users can view their store
\`\`\`

### Step 3: Restart Dev Server

\`\`\`bash
# Stop the current server (Ctrl+C)
# Then restart:
npm run dev
\`\`\`

### Step 4: Test Subscription Flow

1. Go to `http://localhost:3000/subscribe`
2. Fill out the form:
   \`\`\`
   Store Name: Test Store XYZ
   Owner Email: testowner@example.com
   Owner Password: TestPassword123
   Add Staff:
     Email: staff1@example.com
     Password: StaffPassword123
   \`\`\`
3. Click "Subscribe & Pay ₦10,000"
4. **Open browser DevTools (F12)** → Console
5. Look for these logs:
   \`\`\`
   [Subscription Form] Submitting subscription with data: {...}
   [Subscription Form] Payment initialized successfully, redirecting to Paystack...
   [Paystack Initialize] Initializing transaction for: testowner@example.com
   [Paystack Initialize] Transaction initialized: ...
   \`\`\`
6. Continue through Paystack (use test card: 4111111111111111)
7. Check server console for:
   \`\`\`
   [Paystack Verify] Verifying payment reference: ...
   [Paystack Verify] Creating store and accounts for: {...}
   [Paystack Verify] Store created successfully with ID: ...
   [Paystack Verify] Creating owner auth user for: testowner@example.com
   [Paystack Verify] Owner auth account created with ID: ...
   [Paystack Verify] Creating owner profile in users table...
   [Paystack Verify] Owner profile created successfully
   [Paystack Verify] Storing owner credentials...
   [Paystack Verify] Owner credentials stored successfully
   [Paystack Verify] Sending credentials email to owner: ...
   [Paystack Verify] Owner email sent successfully
   [Paystack Verify] Creating 1 staff accounts...
   [Paystack Verify] Creating staff account 1 for: staff1@example.com
   [Paystack Verify] Staff auth account created with ID: ...
   [Paystack Verify] Account creation completed. Staff created: 1
   \`\`\`

### Step 5: Verify Data in Supabase

1. Go to Supabase Dashboard
2. Check these tables:
   - **stores**: Should have 1 new row with your store name
   - **users**: Should have 2 rows (owner + staff) with store_id set
   - **temporary_credentials**: Should have 2 rows with your passwords
   - **email_notifications**: Should show "sent" status

Run this query to verify:

\`\`\`sql
-- Verify subscription data
SELECT 
  s.id as store_id,
  s.name as store_name,
  s.owner_email,
  COUNT(DISTINCT u.id) as user_count,
  COUNT(DISTINCT tc.id) as credentials_count
FROM public.stores s
LEFT JOIN public.users u ON s.id = u.store_id
LEFT JOIN public.temporary_credentials tc ON s.id = tc.store_id
WHERE s.created_at > NOW() - INTERVAL '1 hour'
GROUP BY s.id, s.name, s.owner_email
ORDER BY s.created_at DESC;
\`\`\`

### Step 6: Test Login

1. Go to `http://localhost:3000/login`
2. Enter:
   \`\`\`
   Email: testowner@example.com
   Password: TestPassword123
   \`\`\`
3. Should successfully log in
4. Should redirect to `/dashboard`
5. Should see store name and basic info

## Troubleshooting

### Issue: Still getting "row violates row-level security policy"

**Check**: Are you running the latest RUN_THIS_IN_SUPABASE.sql?

\`\`\`sql
-- Check current policies
SELECT policyname FROM pg_policies WHERE tablename = 'stores';
\`\`\`

You should see at least:
- `Service role can insert stores`
- `Service role can select stores`

If missing, run the migration again.

### Issue: Store creates but no users

**Check logs for**: `[Paystack Verify] Owner auth creation error`

Possible causes:
1. Email already exists: 
   \`\`\`sql
   SELECT email FROM auth.users WHERE email = 'testowner@example.com';
   \`\`\`
   If exists, delete it first or use different email

2. Service role key not working:
   - Verify SUPABASE_SERVICE_ROLE_KEY in .env.local is correct
   - It should start with `eyJhbGciOiJIUzI1NiI...`

### Issue: Data created but email shows wrong password

**This is now fixed**: Email will show the password user entered, not a generated temp password.

### Issue: Can't login with the password I entered

**Check**:
1. Verify password was stored: 
   \`\`\`sql
   SELECT email, temporary_password FROM public.temporary_credentials 
   WHERE email = 'your@email.com' LIMIT 1;
   \`\`\`
2. Verify auth user exists:
   \`\`\`sql
   SELECT email FROM auth.users WHERE email = 'your@email.com';
   \`\`\`
3. Try resetting password via `/forgot-password`

## What Should Happen Now

✅ Users fill subscription form with custom passwords
✅ Form validates passwords (8+ characters)
✅ Payment is processed via Paystack
✅ After payment:
  - Store record created
  - Owner auth user created with their password
  - Owner profile created in users table
  - Credentials stored for audit trail
  - Email sent with their actual password
  - Staff accounts created similarly
✅ Users can immediately login with their email + password
✅ Dashboard shows correct store name and data
✅ Staff can login and see store data

## Files Modified

1. `app/api/paystack/verify/route.ts` - Enhanced error logging, better handling
2. `app/api/paystack/initialize/route.ts` - Password validation, better logs
3. `components/subscription-form.tsx` - Added logging, better error display
4. `lib/email.tsx` - Updated email template for actual passwords
5. `RUN_THIS_IN_SUPABASE.sql` - Added RLS policy fixes
6. `scripts/014_fix_rls_policies.sql` - New migration with all policies

## Next Steps

1. ✅ Run the RLS migration in Supabase
2. ✅ Restart dev server
3. ✅ Test subscription flow
4. ✅ Verify data in Supabase
5. ✅ Test login with new account

If you still encounter issues, collect these and share:
- Full browser console logs (starting with [Subscription Form])
- Full server console logs (starting with [Paystack Initialize] and [Paystack Verify])
- Screenshot of Supabase tables showing what was/wasn't created
- The email address and password you tried to use
