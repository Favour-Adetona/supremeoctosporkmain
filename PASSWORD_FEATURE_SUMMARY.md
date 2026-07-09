# Subscription Flow: Custom Password Feature Implementation

## Overview
Implemented user-entered password functionality for subscription flow. Instead of auto-generating temporary passwords on the backend, users now set their own passwords during signup for both admin and staff accounts.

## Changes Made

### 1. **Subscription Form** (`components/subscription-form.tsx`)
- **Added to Zod Schema:**
  - `ownerPassword: z.string().min(8)` - Validates admin password is at least 8 characters
  
- **State Management:**
  - Added `staffPasswordInputs: string[]` state to track staff member passwords
  
- **Helper Functions:**
  - Added `updateStaffPassword()` handler for password input changes
  - Updated `addStaffEmail()` to also initialize empty password
  - Updated `removeStaffEmail()` to remove corresponding password
  
- **Form Fields:**
  - New "Admin Password" field with type="password"
  - Updated staff section to show password inputs alongside email inputs
  - Each staff member now has two fields: email and password (with password field hidden)
  - Added validation to ensure all staff members have passwords ≥ 8 characters
  
- **Form Submission:**
  - Changed payload structure from `{ ...values, staffEmails }` to proper format:
    \`\`\`json
    {
      "storeName": "...",
      "ownerEmail": "...",
      "ownerPassword": "...",
      "staff": [
        { "email": "staff@example.com", "password": "..." },
        ...
      ]
    }
    \`\`\`

### 2. **Paystack Initialize Endpoint** (`app/api/paystack/initialize/route.ts`)
- **Request Body Validation:**
  - Added validation for `ownerPassword` (must exist and be ≥ 8 chars)
  - Added validation for `staff[].password` (all must be ≥ 8 chars if provided)
  - Returns descriptive error messages if validation fails
  
- **Metadata Passing:**
  - Includes `ownerPassword` in Paystack metadata
  - Includes full `staff` array with email and password in metadata
  - All passwords are securely passed through Paystack webhook to verify endpoint
  
- **Logging:**
  - Updated log prefix from `[v0]` to `[Paystack Initialize]` for better debugging

### 3. **Paystack Verify Endpoint** (`app/api/paystack/verify/route.ts`)
- **Password Extraction:**
  - Extracts `ownerPassword` from metadata (instead of generating temporary)
  - Extracts `staff` array with passwords from metadata
  
- **Account Creation - Admin:**
  - Uses provided `ownerPassword` instead of `generateTempPassword()`
  - Sets `password_setup_required: false` (user set their own password)
  
- **Account Creation - Staff:**
  - Uses `staffMember.password` from metadata instead of generating
  - Sets `password_setup_required: false` for each staff member
  
- **Credentials Storage:**
  - Stores provided passwords in `temporary_credentials` table (named field still `temporary_password` but now contains the actual user password)
  - This allows audit trail of what passwords were created
  
- **Email Sending:**
  - Sends credentials emails with the user-provided passwords
  - Users receive their actual passwords, not temporary ones
  
- **Removed:**
  - Deleted `generateTempPassword()` function (no longer needed)

## Data Flow

\`\`\`
User fills subscription form
↓
Form validates all passwords are ≥ 8 chars
↓
POST /api/paystack/initialize with { storeName, ownerEmail, ownerPassword, staff: [{email, password}, ...] }
↓
Validates all passwords
↓
Paystack payment initialization with metadata containing passwords
↓
User pays via Paystack
↓
Paystack redirects to /api/paystack/verify?reference=...
↓
Backend extracts passwords from metadata
↓
Creates store + owner account with ownerPassword
↓
Creates staff accounts with their respective passwords
↓
Sends credential emails with actual passwords (not temporary)
↓
Redirects to success page
\`\`\`

## Database Changes
- `temporary_credentials` table now stores actual user passwords instead of generated temporary ones
- `password_setup_required` column set to `false` for all created accounts (users already have passwords)
- Email notifications table tracks which emails were sent

## Key Improvements
1. **Better UX**: Users remember their own passwords instead of using temporary ones
2. **Security**: No auto-generated temporary passwords to intercept
3. **Convenience**: Users can immediately log in with credentials they chose
4. **Audit Trail**: Passwords stored in database for reference

## Testing Checklist
- [ ] Fill subscription form with:
  - Store name: "Test Store"
  - Owner email: valid email
  - Owner password: 8+ characters
  - 1-2 staff members with email and password each
- [ ] Verify all password fields are required
- [ ] Verify minimum 8 character validation works
- [ ] Complete payment flow with test card (4111111111111111)
- [ ] Check Supabase for:
  - Store created
  - Owner user created with correct role
  - Staff users created
  - `temporary_credentials` has actual passwords
  - `email_notifications` logged successfully
- [ ] Verify login works with owner email + password
- [ ] Verify staff can login with their email + password
- [ ] Check email was received with correct credentials

## Rollback Notes
If reverting to temporary passwords:
1. Restore `generateTempPassword()` function
2. Update form to remove password fields
3. Change initialize endpoint to not expect passwords
4. Change verify endpoint to generate passwords again
5. Update test mode data in verify endpoint
