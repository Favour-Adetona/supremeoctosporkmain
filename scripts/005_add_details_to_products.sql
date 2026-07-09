-- Add details column to products table
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS details TEXT;

-- Update the existing creation script for future reference
-- (Note: v0 instructions say not to rewrite existing scripts, but to create new ones)
