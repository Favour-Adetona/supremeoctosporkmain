# Subscription Flow - Issues Found & Fixed

## Summary

Your subscription flow had **3 main issues**:

### 1. ❌ Missing Database Table: `temporary_credentials`
The verification endpoint tried to store credentials in a table that didn't exist.

✅ **Fixed:** Created migration script `scripts/013_create_temporary_credentials_table.sql`

### 2. ❌ Missing Email Notifications Table
No way to track email sending status.

✅ **Fixed:** Added `email_notifications` table in the same migration

### 3. ❌ Poor Error Logging
Hard to debug when things failed.

✅ **Fixed:** Enhanced `app/api/paystack/verify/route.ts` with detailed logging

---

## What You Need To Do

### Step 1: Run Database Migration
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Go to **SQL Editor**
4. Create a new query
5. Copy the contents of `scripts/013_create_temporary_credentials_table.sql`
6. Execute the SQL

### Step 2: Test the Subscription Flow

**Test with Dummy Payment (Fast - for development):**
- Go to `/subscribe`
- Fill form and submit
- Use test reference: `test-xyz` in URL: `/api/paystack/verify?reference=test-xyz`
- Check if user is created and email is sent

**Test with Real Payment (Production-like):**
- Go to `/subscribe`
- Fill form: Store name, owner email, staff emails
- Click Subscribe button
- Complete Paystack payment with test card:
  - Card: `4111 1111 1111 1111`
  - Expiry: Any future date
  - CVV: `123`
- Should receive email with login credentials
- Log in and set permanent password

### Step 3: Verify Everything Works

✅ **Expected Behavior:**
1. Payment is processed through Paystack
2. Store is created in database
3. Owner account is created in Supabase Auth
4. Owner profile is created in users table
5. Temporary credentials are stored
6. Email is sent to owner with credentials
7. Staff accounts are created (if provided)
8. Staff emails are sent
9. User logs in with email + temporary password
10. User is prompted to set permanent password
11. User is redirected to dashboard

---

## File Changes

### New Files
- `scripts/013_create_temporary_credentials_table.sql` - Database migrations
- `SUBSCRIPTION_SETUP.md` - Complete setup & troubleshooting guide

### Modified Files
- `app/api/paystack/verify/route.ts` - Enhanced logging and error handling

---

## Configuration Check

Make sure these are in your `.env.local`:

\`\`\`
SUPABASE_SERVICE_ROLE_KEY=... ✅ (needed for creating users)
PAYSTACK_SECRET_KEY=sk_test_... ✅ (for verifying payments)
RESEND_API_KEY=re_... ✅ (for sending emails)
RESEND_FROM_EMAIL=adetonsfave@gmail.com ✅ (verified in Resend)
\`\`\`

---

## Debugging Tips

**If emails aren't sent:**
- Check `email_notifications` table for failed entries
- Verify `RESEND_API_KEY` is correct
- Check spam folder
- Look for error logs: `[Paystack Verify] Failed to send`

**If users aren't created:**
- Check `users` and `auth.users` tables
- Check for `[Paystack Verify] Owner auth creation error` logs
- Verify `SUPABASE_SERVICE_ROLE_KEY` is the service role (not anon key)

**If password setup fails:**
- User must log in first (to trigger the redirect)
- User must have `password_setup_required = true`
- Check `/api/auth/reset-password` endpoint

---

## Need More Help?

See `SUBSCRIPTION_SETUP.md` for:
- Detailed subscription flow diagram
- Complete troubleshooting guide
- Database schema reference
- Testing procedures
