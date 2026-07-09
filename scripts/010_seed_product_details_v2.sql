-- Seed data for product details containing both text and digits (serial numbers, specifications, etc.)
UPDATE public.products SET details = 'Model: X-100, Serial: 99283-A, Batch: 2024-01' WHERE name = 'Paracetamol 500mg';
UPDATE public.products SET details = 'SKU: 8827, Size: 200ml, pH: 5.5' WHERE name = 'Cough Syrup';
UPDATE public.products SET details = 'Unit ID: 771, 100 units per box, Shelf: B-12' WHERE name = 'Bandages';
UPDATE public.products SET details = 'Ref: 4429, Grade: A1, 50ml capacity' WHERE name = 'Syringes';
UPDATE public.products SET details = 'ID: 552, Voltage: 1.5V, Type: AA' WHERE name = 'Digital Thermometer';

-- Adding a new batch with more technical details
INSERT INTO public.products (name, category, packaging, price, stock, low_stock_threshold, details)
VALUES 
('Medical Gloves', 'Supplies', 'Box of 100', 15.99, 120, 20, 'Product code: GLO-2024, Thickness: 0.5mm, ISO: 9001'),
('Antibacterial Spray', 'Health', '500ml Spray', 8.50, 45, 10, 'Concentration: 70%, Article: 882-99, Storage: 25C'),
('N95 Masks', 'PPE', 'Pack of 20', 25.00, 80, 15, 'Spec: N95-V1, Serial: M-7729-X, Filtration: 95%');
