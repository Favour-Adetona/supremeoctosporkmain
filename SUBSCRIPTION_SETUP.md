# Subscription & User Management Setup Guide

## Issues Found & Fixed

### 1. **Missing Database Table: `temporary_credentials`**
The subscription verification endpoint was trying to insert credentials into a `temporary_credentials` table that didn't exist in your database schema.

**Fix Applied:**
- Created migration script: `scripts/013_create_temporary_credentials_table.sql`
- This script creates:
  - `temporary_credentials` table to store signup credentials
  - `email_notifications` table to log email attempts
  - Proper indexes and Row-Level Security (RLS) policies

**Action Required:**
Run the migration in your Supabase SQL editor:
\`\`\`bash
# Go to Supabase Dashboard → SQL Editor
# Copy & paste the contents of scripts/013_create_temporary_credentials_table.sql
# Execute the SQL
\`\`\`

### 2. **Enhanced Error Logging**
Updated the Paystack verification endpoint (`/api/paystack/verify/route.ts`) with comprehensive logging to help identify issues in the subscription flow.

**What was improved:**
- Better logging at each step of user/store creation
- Error details are now logged with context
- Missing metadata validation
- Consistent log prefixes `[Paystack Verify]` for easier debugging

## Subscription Flow Overview

\`\`\`
1. User fills subscription form (store name, owner email, staff emails)
   ↓
2. Form submits to POST /api/paystack/initialize
   ↓
3. Paystack payment is initialized and user is redirected to Paystack
   ↓
4. User completes payment
   ↓
5. Paystack redirects back to GET /api/paystack/verify?reference=...
   ↓
6. Verification endpoint:
   - Verifies payment with Paystack API
   - Creates store record in database
   - Creates owner account in Supabase Auth
   - Creates owner profile in users table
   - Stores temporary credentials
   - Sends email with login credentials to owner
   - Creates staff accounts (if any)
   - Sends emails to staff members
   ↓
7. User redirected to /subscribe/success page
   ↓
8. User receives email with temporary password
   ↓
9. User logs in with email + temporary password
   ↓
10. User is redirected to /setup-password (because password_setup_required = true)
   ↓
11. User sets permanent password
   ↓
12. User redirected to dashboard
\`\`\`

## Environment Variables Checklist

Verify these are set in your `.env.local`:

\`\`\`
✓ NEXT_PUBLIC_SUPABASE_URL=https://fvsepztubshwsbjgibwi.supabase.co
✓ NEXT_PUBLIC_SUPABASE_ANON_KEY=...
✓ SUPABASE_SERVICE_ROLE_KEY=... (needed for admin operations)
✓ PAYSTACK_SECRET_KEY=sk_test_... (for payment verification)
✓ RESEND_API_KEY=re_... (for email sending)
✓ RESEND_FROM_EMAIL=adetonsfave@gmail.com
✓ NEXT_PUBLIC_APP_URL=https://... (for login links in emails)
\`\`\`

## Testing the Subscription Flow

### Option 1: Full Test with Real Payment (Paystack Test Mode)
1. Go to `/subscribe` page
2. Fill in form:
   - Store Name: "Test Store"
   - Owner Email: Your test email
   - Staff Emails: (optional) Add test staff emails
3. Click Subscribe
4. On Paystack page, use test card:
   - Number: `4111 1111 1111 1111`
   - Expiry: Any future date
   - CVV: 123
5. Verify payment succeeded
6. Check your email for credentials
7. Log in with email + temporary password
8. Set permanent password

### Option 2: Test Mode with Dummy Data
1. For quick testing during development, use reference: `test-xyz`
2. The verify endpoint will use dummy data without calling Paystack API
3. Helps test user creation and email sending

## Troubleshooting

### Email Not Received
**Check:**
1. Verify `RESEND_API_KEY` is correct in `.env.local`
2. Verify `RESEND_FROM_EMAIL` is verified in Resend dashboard
3. Check email inbox (including spam folder)
4. Check Supabase logs for email sending errors
5. Check `email_notifications` table for sent/failed records

**Debug:**
- Look at server console for `[Paystack Verify] Sending credentials email` logs
- Look for `Failed to send` error messages

### User Not Created
**Check:**
1. Verify `SUPABASE_SERVICE_ROLE_KEY` is correct (not the anon key)
2. Check Supabase `users` and `auth.users` tables for the user
3. Check Supabase logs for auth creation errors

**Debug:**
- Look for `Owner auth creation error` or `Owner profile creation error` in logs
- Check that `temporary_credentials` table exists and is writable

### User Can't Set Password
**Check:**
1. User must receive email with temporary password
2. User must log in first (triggers password_setup_required redirect)
3. The `/setup-password` endpoint must work

**Debug:**
- Verify user has `password_setup_required = true` in users table
- Check the reset-password API endpoint for errors

### Staff Not Created
**Check:**
1. Staff emails must be valid in subscription form
2. Check `users` table for staff records
3. Check `auth.users` for staff accounts

**Debug:**
- Look for `Creating staff accounts` log message
- Look for `Staff auth creation error` messages
- Verify all staff emails were passed correctly

## Database Tables Reference

### stores
\`\`\`sql
id (UUID, PK)
name (VARCHAR)
owner_email (VARCHAR)
subscription_status (VARCHAR: active/inactive/canceled)
created_at (TIMESTAMP)
updated_at (TIMESTAMP)
\`\`\`

### users
\`\`\`sql
id (UUID, PK)  -- matches auth.users.id
email (VARCHAR)
username (VARCHAR)
name (VARCHAR)
role (VARCHAR: admin/staff)
store_id (UUID, FK → stores.id)
password_setup_required (BOOLEAN)
created_at (TIMESTAMP)
updated_at (TIMESTAMP)
\`\`\`

### temporary_credentials
\`\`\`sql
id (UUID, PK)
user_id (UUID, FK → auth.users.id)
store_id (UUID, FK → stores.id)
email (VARCHAR)
temporary_password (VARCHAR)
role (VARCHAR: admin/staff)
used (BOOLEAN)
used_at (TIMESTAMP)
created_at (TIMESTAMP)
expires_at (TIMESTAMP)
\`\`\`

### email_notifications (for audit/logging)
\`\`\`sql
id (UUID, PK)
store_id (UUID, FK → stores.id)
user_id (UUID, nullable)
user_email (VARCHAR)
recipient_name (VARCHAR)
recipient_role (VARCHAR)
email_type (VARCHAR: credentials/verification/etc)
subject (VARCHAR)
resend_message_id (VARCHAR)
status (VARCHAR: sent/failed/pending)
failure_reason (TEXT, nullable)
created_at (TIMESTAMP)
sent_at (TIMESTAMP, nullable)
\`\`\`

## Key Files Modified

1. **scripts/013_create_temporary_credentials_table.sql** (NEW)
   - Creates missing database tables
   - Sets up RLS policies

2. **app/api/paystack/verify/route.ts** (UPDATED)
   - Enhanced logging throughout the flow
   - Better error handling
   - Metadata validation

## Next Steps

1. **Run the migration** in Supabase SQL Editor
2. **Test the subscription flow** end-to-end
3. **Monitor the logs** in your server console for any errors
4. **Check email** (including spam folder)
5. **Verify user creation** in Supabase dashboard

## Support

If issues persist:
1. Check browser console (F12) for client-side errors
2. Check server console for backend logs (search for `[Paystack Verify]`)
3. Check Supabase logs for auth/database errors
4. Verify all environment variables are set correctly
5. Ensure the temporary_credentials table was created successfully
