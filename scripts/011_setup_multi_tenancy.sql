-- 1. Create stores table
CREATE TABLE IF NOT EXISTS public.stores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  owner_email TEXT NOT NULL,
  subscription_status TEXT DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Add store_id to existing tables
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES public.stores(id);
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES public.stores(id);
ALTER TABLE public.wholesalers ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES public.stores(id);
ALTER TABLE public.sales ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES public.stores(id);
ALTER TABLE public.stock_adjustments ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES public.stores(id);
ALTER TABLE public.audit_trail ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES public.stores(id);

-- 3. Add password_setup_required flag to users
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS password_setup_required BOOLEAN DEFAULT FALSE;

-- 4. Update handle_new_user trigger to support store_id
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, username, name, role, store_id, password_setup_required)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'username', NEW.email),
    COALESCE(NEW.raw_user_meta_data ->> 'name', NEW.email),
    COALESCE(NEW.raw_user_meta_data ->> 'role', 'staff'),
    (NEW.raw_user_meta_data ->> 'store_id')::UUID,
    COALESCE((NEW.raw_user_meta_data ->> 'password_setup_required')::BOOLEAN, FALSE)
  )
  ON CONFLICT (id) DO UPDATE SET
    store_id = EXCLUDED.store_id,
    password_setup_required = EXCLUDED.password_setup_required;
  
  RETURN NEW;
END;
$$;

-- 5. Enable RLS and set policies for stores
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own store" ON public.stores
  FOR SELECT USING (id IN (SELECT store_id FROM public.users WHERE id = auth.uid()));

-- 6. Update RLS policies for all tables to isolate by store_id
-- Products
DROP POLICY IF EXISTS "All users can view products" ON public.products;
CREATE POLICY "Users can view their store products" ON public.products
  FOR SELECT USING (store_id IN (SELECT store_id FROM public.users WHERE id = auth.uid()));

DROP POLICY IF EXISTS "Authenticated users can insert products" ON public.products;
CREATE POLICY "Users can insert their store products" ON public.products
  FOR INSERT WITH CHECK (store_id IN (SELECT store_id FROM public.users WHERE id = auth.uid()));

-- Repeat for Sales, Wholesalers, etc. (Abbreviated for brevity but follows same pattern)
