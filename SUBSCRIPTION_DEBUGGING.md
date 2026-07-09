# Subscription Backend Debugging Guide

## Problem Statement
Backend authentication is failing to store store ID, name, roles, emails, and passwords after subscription.

## Root Cause Investigation

The issue could be at any of these points:

### 1. **Payment Verification Fails**
- Paystack webhook not receiving correct reference
- Paystack payment not marked as successful
- Metadata not being passed through correctly

### 2. **Store Creation Fails**
- RLS policies blocking inserts
- Database connection issues
- Duplicate store names or other constraint violations

### 3. **Auth User Creation Fails**
- Email already exists in auth.users
- Password format doesn't meet Supabase Auth requirements
- Service role key not configured correctly
- User metadata too large

### 4. **Profile Creation Fails**
- RLS policies blocking inserts
- Duplicate user IDs
- store_id doesn't exist (foreign key constraint)

### 5. **Credentials Storage Fails**
- temporary_credentials table permissions
- Missing required fields
- Email notifications logging errors

### 6. **Email Sending Fails**
- Resend API key not configured
- Invalid email address
- Email service rate limiting

## Step-by-Step Debugging

### Step 1: Check Environment Variables
\`\`\`bash
# Verify these are set in .env.local:
echo $SUPABASE_SERVICE_ROLE_KEY
echo $PAYSTACK_SECRET_KEY
echo $RESEND_API_KEY
echo $NEXT_PUBLIC_SUPABASE_URL
\`\`\`

### Step 2: Check Browser Console During Subscription
1. Go to `/subscribe`
2. Open Developer Tools (F12)
3. Fill out the form with test data:
   - Store Name: "Test Store XYZ"
   - Owner Email: "testowner@example.com"
   - Owner Password: "TestPassword123"
   - Staff Email: "staff@example.com"
   - Staff Password: "StaffPassword123"
4. Watch console for `[Subscription Form]` logs
5. Check for any errors in Network tab

### Step 3: Check Server Logs During Payment
1. Start dev server: `npm run dev`
2. Watch for `[Paystack Initialize]` logs
3. Proceed through Paystack payment
4. Watch for `[Paystack Verify]` logs when redirected

### Step 4: Query Database After Subscription
Run these queries in Supabase SQL Editor:

\`\`\`sql
-- See what was actually created
SELECT * FROM public.stores ORDER BY created_at DESC LIMIT 1;
SELECT * FROM public.users WHERE store_id IS NOT NULL ORDER BY created_at DESC LIMIT 5;
SELECT * FROM public.temporary_credentials WHERE store_id IS NOT NULL ORDER BY created_at DESC LIMIT 5;
SELECT * FROM public.email_notifications WHERE store_id IS NOT NULL ORDER BY created_at DESC LIMIT 5;
\`\`\`

### Step 5: Check Auth Users in Supabase Dashboard
1. Go to Supabase Dashboard
2. Navigate to Authentication → Users
3. Look for the email addresses you used during subscription
4. Check if they exist with correct metadata

## Common Issues & Fixes

### Issue: "Missing required fields: ownerEmail, ownerPassword, storeName"
**Cause**: Form is not sending password field correctly
**Fix**: 
1. Check subscription-form.tsx sends `ownerPassword` field
2. Verify form validation passes before submission
3. Check browser console for form validation errors

### Issue: "Admin password must be at least 8 characters"
**Cause**: Form validation not working client-side
**Fix**:
1. Add password field with minLength={8}
2. Verify form schema includes password validation
3. Show validation error before allowing submission

### Issue: Store created but no users/credentials
**Cause**: Auth user creation or profile creation failing silently
**Fix**:
1. Check Paystack Verify logs for "Owner auth creation error"
2. Run this query to see if auth user exists:
   \`\`\`sql
   SELECT email FROM auth.users WHERE email = 'your@email.com'
   \`\`\`
3. Check if email already exists (can't create duplicate)
4. Verify store_id was created successfully

### Issue: Email notifications table empty
**Cause**: Email sending failed or logging not called
**Fix**:
1. Check Paystack Verify logs for email sending status
2. Verify RESEND_API_KEY is valid
3. Check Resend dashboard for bounced emails
4. Verify RESEND_FROM_EMAIL is verified with Resend

### Issue: RLS policy blocking inserts
**Cause**: Service role key not bypassing RLS correctly
**Fix**:
1. Verify SUPABASE_SERVICE_ROLE_KEY in .env.local
2. Check that admin client is using service role key
3. Run this to verify RLS on stores table:
   \`\`\`sql
   SELECT tablename, policyname FROM pg_policies WHERE tablename = 'stores';
   \`\`\`

## Quick Test: Test Mode Payment

You can test with `test-success` reference without making a real payment:

1. In browser console, run:
   \`\`\`javascript
   window.location.href = '/api/paystack/verify?reference=test-success'
   \`\`\`
2. Check logs for account creation
3. Query database to verify data was stored

## Expected Data After Successful Subscription

### In `stores` table:
- id: UUID
- name: "Store name you entered"
- owner_email: "owner@email.com"
- subscription_status: "active"
- created_at: timestamp
- updated_at: timestamp

### In `users` table:
- id: UUID from auth.users
- email: owner email
- role: "admin" or "staff"
- store_id: UUID referencing stores.id
- password_setup_required: false
- created_at: timestamp

### In `temporary_credentials` table:
- id: UUID
- user_id: UUID
- store_id: UUID
- email: user email
- temporary_password: password they set
- role: "admin" or "staff"
- used: false
- expires_at: 7 days from now

### In `email_notifications` table:
- store_id: UUID
- user_id: UUID
- email: user email
- status: "sent" or "failed"
- resend_message_id: message ID from Resend
- created_at: timestamp

## Logging Added for Debugging

The verify endpoint now logs:
1. ✅ Store creation attempt (with errors if failed)
2. ✅ Owner auth user creation (with error details)
3. ✅ Owner profile creation (with error details)
4. ✅ Credentials storage (with error details)
5. ✅ Email sending attempt (with success/failure)
6. ✅ Staff account creation for each staff member

All logs are prefixed with `[Paystack Verify]` for easy filtering.

## Next Steps If Still Broken

1. **Collect logs**: 
   - Copy all `[Paystack Verify]` logs from server console
   - Copy any browser console errors
   - Screenshot of Supabase tables showing no data

2. **Test with simpler payload**:
   - Try with no staff members first
   - Use simple email/password combination
   - Verify store creation works alone

3. **Check Supabase service status**:
   - Visit status.supabase.com
   - Verify no ongoing incidents

4. **Check Paystack configuration**:
   - Verify secret key is correct (starts with `sk_`)
   - Test with Paystack test card: 4111111111111111

## Success Indicators

You'll know it's working when:
✅ Form submits without errors
✅ Redirected to Paystack payment page
✅ After payment, redirected to /subscribe/success
✅ Stores table has new entry
✅ Users table has owner + staff entries
✅ temporary_credentials has entries
✅ email_notifications shows "sent" status
✅ Can login with email + password to /login page
✅ Dashboard loads showing correct store name
