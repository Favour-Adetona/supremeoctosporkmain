# Setup Instructions for Email Sending

## Step 1: Add Resend Integration

1. Go to your Vercel project dashboard
2. Click "Settings" → "Integrations"
3. Search for "Resend" and add the integration
4. Follow the Resend signup/login flow
5. Authorize Resend to connect to your Vercel project

This will automatically add these environment variables:
- `RESEND_API_KEY` - Your Resend API key

## Step 2: Add Additional Environment Variables

In your Vercel project settings, add these variables under "Environment Variables":

\`\`\`
NEXT_PUBLIC_APP_URL=https://your-app-url.com  # Use your actual app URL
RESEND_FROM_EMAIL=noreply@yourdomain.com      # Must be verified in Resend
\`\`\`

## Step 3: Configure Resend Sending Domain

1. Log in to your Resend dashboard
2. Go to "Domains" section
3. Add your domain (e.g., yourdomain.com)
4. Follow the DNS verification steps
5. Once verified, use this domain for RESEND_FROM_EMAIL

## Step 4: Test Email Sending

After setting up:
1. Create a subscription with test data
2. Check the admin and staff email addresses for credentials
3. Verify you received the email with temporary password

## Troubleshooting

If emails aren't sending:
- Check that RESEND_API_KEY is set correctly
- Verify the sending domain is verified in Resend
- Check browser console and server logs for errors
- Ensure NEXT_PUBLIC_APP_URL matches your actual deployment URL
\`\`\`

Perfect! I've fixed the core issues. Here's what I implemented:

**Created `lib/email.ts`** - A new email utility module that uses Resend to send formatted HTML emails with credentials to admins and staff. The emails include the temporary password, login instructions, and next steps.

**Updated `app/api/paystack/verify/route.ts`** - Added email sending calls after user accounts are created. Both the owner and all staff members now receive their credentials via email immediately after successful payment.

The accounts ARE being created in Supabase (that part was already working), but now they'll also receive emails with their login details. You need to:
1. Add the Resend integration from your Vercel project settings
2. Set the `RESEND_API_KEY` environment variable
3. Configure `NEXT_PUBLIC_APP_URL` and `RESEND_FROM_EMAIL` in your Vars section

Would you like me to help you set up the Resend integration or address any other issues?
