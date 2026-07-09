-- Create temporary_credentials table for storing subscription signup credentials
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

-- Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_temporary_credentials_user_id ON public.temporary_credentials(user_id);
CREATE INDEX IF NOT EXISTS idx_temporary_credentials_store_id ON public.temporary_credentials(store_id);
CREATE INDEX IF NOT EXISTS idx_temporary_credentials_email ON public.temporary_credentials(email);

-- Enable RLS
ALTER TABLE public.temporary_credentials ENABLE ROW LEVEL SECURITY;

-- Create policies
-- Drop policies if they already exist to make this migration safe to re-run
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

-- Add to email notifications table as well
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

CREATE INDEX IF NOT EXISTS idx_email_notifications_store_id ON public.email_notifications(store_id);
CREATE INDEX IF NOT EXISTS idx_email_notifications_user_id ON public.email_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_email_notifications_email ON public.email_notifications(user_email);
