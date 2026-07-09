-- Create email_notifications table for tracking credential emails sent to users
CREATE TABLE IF NOT EXISTS email_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL,
  user_email TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_name TEXT,
  recipient_role TEXT CHECK (recipient_role IN ('admin', 'staff')),
  email_type TEXT DEFAULT 'credentials' CHECK (email_type IN ('credentials', 'password_reset', 'welcome')),
  status TEXT DEFAULT 'sent' CHECK (status IN ('pending', 'sent', 'failed', 'bounced')),
  subject TEXT,
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  resend_message_id TEXT,
  failure_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
  CONSTRAINT valid_email CHECK (user_email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$')
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_email_notifications_store_id ON email_notifications(store_id);
CREATE INDEX IF NOT EXISTS idx_email_notifications_user_id ON email_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_email_notifications_user_email ON email_notifications(user_email);
CREATE INDEX IF NOT EXISTS idx_email_notifications_status ON email_notifications(status);
CREATE INDEX IF NOT EXISTS idx_email_notifications_sent_at ON email_notifications(sent_at);

-- Enable Row Level Security
ALTER TABLE email_notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Users can only see notifications related to their store
CREATE POLICY "Users can view email notifications for their store"
  ON email_notifications
  FOR SELECT
  USING (
    store_id IN (
      SELECT store_id FROM users WHERE id = auth.uid()
    )
  );

-- Admins can view all email notifications for their store
CREATE POLICY "Admins can manage email notifications for their store"
  ON email_notifications
  FOR ALL
  USING (
    store_id IN (
      SELECT store_id FROM users WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Create a function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_email_notifications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS email_notifications_updated_at_trigger ON email_notifications;
CREATE TRIGGER email_notifications_updated_at_trigger
BEFORE UPDATE ON email_notifications
FOR EACH ROW
EXECUTE FUNCTION update_email_notifications_updated_at();
