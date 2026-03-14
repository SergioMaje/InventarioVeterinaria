-- ============================================
-- SUPABASE SETUP para InventoryApp
-- ============================================
-- Copia y ejecuta estos comandos en Supabase SQL Editor
-- Hacerlos de uno en uno si da error

-- ============================================
-- 1. ACTUALIZAR TABLA PRODUCTS (si ya existe)
-- ============================================

-- Agregar campos faltantes
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS cost DECIMAL(12, 2) DEFAULT 0;

ALTER TABLE products 
ADD COLUMN IF NOT EXISTS expiration_date DATE DEFAULT NULL;

ALTER TABLE products 
ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;

-- Crear índices para performance
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(active);
CREATE INDEX IF NOT EXISTS idx_products_expiration_date ON products(expiration_date);

-- ============================================
-- 2. CREAR TABLA CATEGORIES (si no existe)
-- ============================================

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Insertar categorías iniciales
INSERT INTO categories (name, description) 
VALUES 
  ('General', 'Productos generales'),
  ('Medicina', 'Medicamentos y medicinas'),
  ('Alimento', 'Productos de alimento'),
  ('Accesorios', 'Accesorios diversos'),
  ('Vacunas', 'Vacunas veterinarias')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- 3. AGREGAR RELACIÓN CATEGORIA EN PRODUCTS
-- ============================================

-- Verificar si la restricción ya existe
ALTER TABLE products
ADD CONSTRAINT fk_products_category_id 
FOREIGN KEY (category_id) REFERENCES categories(id)
ON DELETE SET NULL
ON UPDATE CASCADE;

-- (Si la anterior da error, intenta con esta variante:)
-- ALTER TABLE ONLY products
-- ADD CONSTRAINT fk_products_category_id FOREIGN KEY (category_id) 
-- REFERENCES categories(id) ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================
-- 4. CREAR TABLA SALES
-- ============================================

CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  total DECIMAL(12, 2) NOT NULL,
  status TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'cancelled')),
  payment_method TEXT DEFAULT 'cash',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sales_status ON sales(status);

-- ============================================
-- 5. CREAR TABLA SALE_ITEMS
-- ============================================

CREATE TABLE IF NOT EXISTS sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  product_name TEXT NOT NULL,
  product_sku TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price DECIMAL(12, 2) NOT NULL,
  subtotal DECIMAL(12, 2) NOT NULL,
  category TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_product_id ON sale_items(product_id);

-- ============================================
-- 6. (OPCIONAL) TRIGGER PARA ACTUALIZAR updated_at
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW() AT TIME ZONE 'UTC';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar trigger a sales
DROP TRIGGER IF EXISTS update_sales_updated_at ON sales;
CREATE TRIGGER update_sales_updated_at
BEFORE UPDATE ON sales
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Aplicar trigger a products
DROP TRIGGER IF EXISTS update_products_updated_at ON products;
CREATE TRIGGER update_products_updated_at
BEFORE UPDATE ON products
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 7. VERIFICACIÓN - Ejecuta esto para confirmar
-- ============================================

-- Ver estructura de products
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'products'
ORDER BY ordinal_position;

-- Ver categorías
SELECT * FROM categories;

-- Ver si sales existe
SELECT EXISTS (
  SELECT 1 FROM information_schema.tables 
  WHERE table_name = 'sales'
) as sales_exists;

-- Ver si sale_items existe
SELECT EXISTS (
  SELECT 1 FROM information_schema.tables 
  WHERE table_name = 'sale_items'
) as sale_items_exists;

-- ============================================
-- 8. (OPCIONAL) LIMPIAR DATOS DE PRUEBA
-- ============================================

-- Si necesitas limpiar todo para empezar de nuevo:
-- DELETE FROM sale_items;
-- DELETE FROM sales;
-- DELETE FROM products;
-- DELETE FROM categories;

-- ============================================
-- 9. (OPCIONAL) CONSULTAS ÚTILES
-- ============================================

-- Ver productos próximos a vencer
-- SELECT name, sku, expiration_date, 
--        (expiration_date - CURRENT_DATE) as days_to_expire
-- FROM products
-- WHERE expiration_date IS NOT NULL 
-- AND active = true
-- AND (expiration_date - CURRENT_DATE) <= 30
-- ORDER BY expiration_date ASC;

-- Ver total de ventas del día
-- SELECT DATE(created_at) as fecha, 
--        COUNT(*) as cantidad_ventas,
--        SUM(total) as total_vendido
-- FROM sales
-- WHERE status = 'completed'
-- AND DATE(created_at) = CURRENT_DATE
-- GROUP BY DATE(created_at);

-- Ver productos más vendidos
-- SELECT si.product_name, 
--        SUM(si.quantity) as cantidad_vendida,
--        SUM(si.subtotal) as ingresos_totales
-- FROM sale_items si
-- GROUP BY si.product_name
-- ORDER BY cantidad_vendida DESC
-- LIMIT 10;

-- ============================================
-- FIN DE SCRIPTS
-- ============================================
-- ¡Todos los cambios ya están listos!
