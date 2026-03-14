-- ============================================
-- SCRIPT PARA CREAR TODAS LAS TABLAS
-- Ejecuta esto en Supabase SQL Editor
-- ============================================

-- 1. CREAR TABLA CATEGORIES (si no existe)
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT now()
);

-- 2. CREAR TABLA PRODUCTS (si no existe)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  sku TEXT UNIQUE NOT NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  price DECIMAL(12, 2) NOT NULL,
  cost DECIMAL(12, 2) DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  min_stock INTEGER DEFAULT 5,
  expiration_date DATE,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- 3. CREAR TABLA SALES (si no existe)
CREATE TABLE IF NOT EXISTS public.sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  total DECIMAL(12, 2) NOT NULL,
  status TEXT DEFAULT 'completed',
  payment_method TEXT DEFAULT 'cash',
  created_at TIMESTAMP DEFAULT now()
);

-- 4. CREAR TABLA SALE_ITEMS (si no existe)
CREATE TABLE IF NOT EXISTS public.sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  product_sku TEXT,
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(12, 2) NOT NULL,
  subtotal DECIMAL(12, 2) NOT NULL,
  category TEXT,
  created_at TIMESTAMP DEFAULT now()
);

-- 5. CREAR ÍNDICES PARA MEJORAR RENDIMIENTO
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_sku ON public.products(sku);
CREATE INDEX IF NOT EXISTS idx_products_expiration ON public.products(expiration_date);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON public.sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_product_id ON public.sale_items(product_id);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON public.sales(created_at);

-- 6. INSERTAR CATEGORÍAS POR DEFECTO
INSERT INTO public.categories (name, description) 
VALUES 
  ('Medicina', 'Medicamentos y productos farmacéuticos'),
  ('Alimento', 'Productos alimenticios perecederos'),
  ('Electrónica', 'Dispositivos y equipos electrónicos'),
  ('Ropa', 'Prendas de vestir'),
  ('Hogar', 'Artículos para el hogar'),
  ('Belleza', 'Productos de cuidado personal'),
  ('Otros', 'Otros productos');

-- ============================================
-- VERIFICACIÓN: Ejecuta estas queries para verificar
-- ============================================

-- Ver todas las categorías
SELECT * FROM public.categories;

-- Ver estructura de products
SELECT column_name, data_type FROM information_schema.columns 
WHERE table_name = 'products' ORDER BY ordinal_position;

-- Ver estructura de sales
SELECT column_name, data_type FROM information_schema.columns 
WHERE table_name = 'sales' ORDER BY ordinal_position;

-- Ver estructura de sale_items
SELECT column_name, data_type FROM information_schema.columns 
WHERE table_name = 'sale_items' ORDER BY ordinal_position;
