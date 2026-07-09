-- This script updates existing products with detailed descriptions
-- and adds new products with descriptions to showcase the "details" field.

-- Update existing products if they exist
UPDATE public.products 
SET details = 'Alcohol-based hand sanitizer with 70% ethanol and moisturizing aloe vera extract.'
WHERE name = 'Hand Sanitizer';

UPDATE public.products 
SET details = '1000mg pure Vitamin C tablets for immune support. Fast-dissolving formula.'
WHERE name = 'Vitamin C';

UPDATE public.products 
SET details = 'Fragrance-free moisturizing cream for sensitive skin. Contains ceramides and hyaluronic acid.'
WHERE name = 'Moisturizing Cream';

-- Insert new products with detailed descriptions
INSERT INTO public.products (name, category, packaging, price, stock, low_stock_threshold, expiry_date, image, details) VALUES
  ('N95 Face Mask', 'Equipments', 'Box of 10', 2500, 100, 20, NOW() + INTERVAL '5 years', '/placeholder.svg?height=100&width=100', 'High-filtration surgical mask with adjustable nose clip and comfortable ear loops.'),
  ('Digital Thermometer', 'Equipments', 'Single Unit', 12000, 15, 5, NULL, '/placeholder.svg?height=100&width=100', 'Instant-read infrared thermometer with LCD display and memory function.'),
  ('Adhesive Bandages', 'Equipments', 'Box of 50', 1500, 45, 10, NOW() + INTERVAL '3 years', '/placeholder.svg?height=100&width=100', 'Water-resistant flexible fabric bandages in assorted sizes for minor cuts and scrapes.')
ON CONFLICT (name) DO UPDATE SET details = EXCLUDED.details;
