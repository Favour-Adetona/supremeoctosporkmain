# ⚡ Quick Fix Checklist - Subscription Backend

## The Problem
✗ Backend not storing store ID, name, roles, emails, and passwords after subscription

## The Root Cause
✗ RLS (Row Level Security) policies blocking inserts via service role

## The Solution - 4 Easy Steps

### Step 1: Run Database Migration (2 minutes)
- [ ] Open Supabase Dashboard → Your Project → SQL Editor → New Query
- [ ] Copy-paste entire contents of: `RUN_THIS_IN_SUPABASE.sql`
- [ ] Click "Run"
- [ ] Verify: No errors, shows "completed successfully"

### Step 2: Restart Dev Server (1 minute)
- [ ] Stop current server (Ctrl+C in terminal)
- [ ] Run: `npm run dev`
- [ ] Wait for "ready - started server on"

### Step 3: Test Subscription (5 minutes)
- [ ] Go to: http://localhost:3000/subscribe
- [ ] Fill form:
  - Store Name: "Test Store"
  - Owner Email: "test@yourmail.com"
  - Owner Password: "TestPassword123"
  - (Optional) Add Staff: "staff@yourmail.com" / "StaffPassword123"
- [ ] Click "Subscribe & Pay ₦10,000"
- [ ] Open DevTools (F12) → Console
- [ ] Look for logs starting with `[Subscription Form]`
- [ ] Use test card: 4111111111111111
- [ ] Verify redirect to success page

### Step 4: Check Database (3 minutes)
- [ ] In Supabase → SQL Editor → New Query
- [ ] Run this verification query:
\`\`\`sql
SELECT 'stores' as table_name, COUNT(*) as count FROM public.stores
UNION ALL
SELECT 'users', COUNT(*) FROM public.users WHERE store_id IS NOT NULL
UNION ALL
SELECT 'temporary_credentials', COUNT(*) FROM public.temporary_credentials
UNION ALL
SELECT 'email_notifications', COUNT(*) FROM public.email_notifications;
\`\`\`
- [ ] All counts should be > 0

## Expected Results

### Browser Console Should Show
\`\`\`
[Subscription Form] Submitting subscription with data: {...}
[Subscription Form] Payment initialized successfully, redirecting to Paystack...
\`\`\`

### Server Console Should Show
\`\`\`
[Paystack Initialize] Initializing transaction for: test@yourmail.com
[Paystack Initialize] Transaction initialized: ...
[Paystack Verify] Creating store and accounts for: {...}
[Paystack Verify] Store created successfully with ID: ...
[Paystack Verify] Owner auth account created with ID: ...
[Paystack Verify] Owner profile created successfully
[Paystack Verify] Owner credentials stored successfully
[Paystack Verify] Owner email sent successfully
\`\`\`

### Database Should Show
- **stores**: 1+ rows with your store name
- **users**: 2+ rows (owner + staff) with store_id
- **temporary_credentials**: 2+ rows with passwords
- **email_notifications**: 2+ rows with status "sent"

## ✅ Success Indicators
- ✅ No errors in console
- ✅ Redirected to success page after payment
- ✅ Store shows up in database
- ✅ Can login with email + password at `/login`
- ✅ Dashboard shows correct store name
- ✅ Staff can login and see data

## 🆘 If Still Not Working

### Check 1: RLS Policies Applied?
\`\`\`sql
SELECT policyname FROM pg_policies WHERE tablename = 'stores';
\`\`\`
Should include: `Service role can insert stores`

### Check 2: Service Role Key Set?
Check `.env.local` has:
\`\`\`
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiI...
\`\`\`

### Check 3: Auth User Already Exists?
\`\`\`sql
SELECT email FROM auth.users WHERE email = 'test@yourmail.com';
\`\`\`
If exists, use different email for testing

### Check 4: Tables Exist?
\`\`\`sql
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('stores', 'users', 'temporary_credentials');
\`\`\`

## 📚 Detailed Guides
- Full explanation: `FIX_SUBSCRIPTION_BACKEND.md`
- Debugging guide: `SUBSCRIPTION_DEBUGGING.md`
- SQL queries: `DEBUG_SUBSCRIPTION.sql`

## 🎯 What Changed
1. Added RLS policies allowing service role inserts
2. Enhanced error logging in backend
3. Updated email templates
4. Better form validation

## ⏱️ Total Time: ~15 minutes
