-- ============================================
-- SCRIPTS SQL PARA CONFIGURAR SUPABASE
-- ============================================
-- Ejecuta estos comandos en el SQL Editor de Supabase

-- 1. AGREGAR CAMPO DE VENCIMIENTO A PRODUCTOS (si no existe)
-- ============================================
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS expiration_date DATE DEFAULT NULL;

-- Crear índice para optimizar búsquedas
CREATE INDEX IF NOT EXISTS idx_products_expiration_date 
ON products(expiration_date) 
WHERE expiration_date IS NOT NULL;

-- Crear índice para categoría (para alertas)
CREATE INDEX IF NOT EXISTS idx_products_category 
ON products(category) 
WHERE active = true;


-- 2. CREAR TABLA DE VENTAS
-- ============================================
CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  total NUMERIC(12, 2) NOT NULL,
  status TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'cancelled')),
  sale_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  payment_method TEXT DEFAULT 'cash' CHECK (payment_method IN ('cash', 'card', 'transfer', 'other')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear índices para sales
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sales_status ON sales(status);


-- 3. CREAR TABLA DE DETALLES DE VENTAS
-- ============================================
CREATE TABLE IF NOT EXISTS sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  product_name TEXT NOT NULL,
  product_sku TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12, 2) NOT NULL,
  subtotal NUMERIC(12, 2) NOT NULL,
  category TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear índices para sale_items
CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_product_id ON sale_items(product_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_created_at ON sale_items(created_at DESC);


-- 4. CREAR VISTA PARA PRODUCTOS PRÓXIMOS A VENCER (opcional pero recomendado)
-- ============================================
CREATE OR REPLACE VIEW products_expiring_soon AS
SELECT 
  p.id,
  p.name,
  p.sku,
  p.category,
  p.stock,
  p.expiration_date,
  (p.expiration_date - CURRENT_DATE) AS days_to_expire,
  CASE
    WHEN (p.expiration_date - CURRENT_DATE) < 0 THEN 'expired'
    WHEN (p.expiration_date - CURRENT_DATE) = 0 THEN 'expiring_today'
    WHEN (p.expiration_date - CURRENT_DATE) <= 15 THEN 'expiring_soon'
    WHEN (p.expiration_date - CURRENT_DATE) <= 30 THEN 'expiring_month'
    ELSE 'good'
  END AS expiration_status
FROM products p
WHERE p.active = true 
  AND p.expiration_date IS NOT NULL
  AND (p.expiration_date - CURRENT_DATE) <= 30
ORDER BY p.expiration_date ASC;


-- 5. CREAR FUNCIÓN PARA TRIGGER DE ACTUALIZACIÓN (opcional)
-- ============================================
-- Esta función permite que updated_at se actualice automáticamente

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Crear trigger para sales
CREATE TRIGGER update_sales_updated_at
BEFORE UPDATE ON sales
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- 6. CREAR TABLA PARA AUDITORÍA DE INVENTARIO (opcional)
-- ============================================
CREATE TABLE IF NOT EXISTS inventory_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id),
  action TEXT NOT NULL CHECK (action IN ('created', 'updated', 'decreased', 'increased', 'sold')),
  old_stock INTEGER,
  new_stock INTEGER,
  quantity_changed INTEGER,
  reason TEXT,
  sale_id UUID REFERENCES sales(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear índices para inventory_logs
CREATE INDEX IF NOT EXISTS idx_inventory_logs_product_id ON inventory_logs(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_logs_created_at ON inventory_logs(created_at DESC);


-- 7. CONSULTAS ÚTILES PARA REPORTES
-- ============================================

-- Resumen de ventas por día
-- SELECT 
--   DATE(created_at) as fecha,
--   COUNT(*) as cantidad_ventas,
--   SUM(total) as ventas_totales
-- FROM sales
-- WHERE status = 'completed'
-- GROUP BY DATE(created_at)
-- ORDER BY fecha DESC;

-- Productos más vendidos
-- SELECT 
--   si.product_name,
--   SUM(si.quantity) as cantidad_vendida,
--   SUM(si.subtotal) as ingresos
-- FROM sale_items si
-- GROUP BY si.product_name
-- ORDER BY cantidad_vendida DESC;

-- Productos con bajo stock
-- SELECT 
--   id, name, sku, stock, category
-- FROM products
-- WHERE active = true
--   AND stock <= (COALESCE(min_stock, 5))
-- ORDER BY stock ASC;

-- Productos próximos a vencer
-- SELECT 
--   id, name, sku, stock, expiration_date,
--   (expiration_date - CURRENT_DATE) as days_left
-- FROM products
-- WHERE active = true
--   AND expiration_date IS NOT NULL
--   AND (expiration_date - CURRENT_DATE) <= 30
-- ORDER BY expiration_date ASC;


-- 8. CONFIGURAR POLÍTICAS DE SEGURIDAD (Row Level Security) - OPCIONAL
-- ============================================
-- Descomentar si tienes RLS habilitado

/*
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_logs ENABLE ROW LEVEL SECURITY;

-- Política para que usuarios vean todos los sales (edita según necesidad)
CREATE POLICY "Allow read access to all sales" ON sales
  FOR SELECT USING (true);

CREATE POLICY "Allow insert sales" ON sales
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow read access to all sale_items" ON sale_items
  FOR SELECT USING (true);

CREATE POLICY "Allow insert sale_items" ON sale_items
  FOR INSERT WITH CHECK (true);
*/

-- ============================================
-- FIN DE SCRIPTS
-- ============================================
-- Ejecuta cada bloque según sea necesario
-- Los campos IF NOT EXISTS evitarán errores si ya existen
