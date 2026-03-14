## 🔧 Diagnóstico Rápido - ¿Qué Falta?

Ejecuta CADA UNA de estas consultas en Supabase SQL Editor para identificar qué falta.

---

## 📋 Test 1: ¿Existen la tabla `products` y sus campos?

```sql
SELECT column_name, data_type 
FROM information_schema.columns
WHERE table_name = 'products'
ORDER BY ordinal_position;
```

**Esperado:** Debe mostrar TODAS estas columnas:
- ✅ id
- ✅ name
- ✅ sku
- ✅ category_id
- ✅ price
- ✅ cost ← SI NO EXISTE, AGREGAR
- ✅ stock
- ✅ min_stock
- ✅ expiration_date ← SI NO EXISTE, AGREGAR
- ✅ active ← SI NO EXISTE, AGREGAR
- ✅ created_at
- ✅ updated_at

**Si falta alguna:**
```sql
ALTER TABLE products ADD COLUMN cost DECIMAL(12,2) DEFAULT 0;
ALTER TABLE products ADD COLUMN expiration_date DATE DEFAULT NULL;
ALTER TABLE products ADD COLUMN active BOOLEAN DEFAULT true;
```

---

## 📋 Test 2: ¿Existe la tabla `categories`?

```sql
SELECT * FROM categories LIMIT 1;
```

**Esperado:** Debe retornar al menos 1 fila

**Si falla (error: "relation categories does not exist"):**
```sql
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO categories (name, description) VALUES
('General', 'Productos generales'),
('Medicina', 'Medicamentos y medicinas'),
('Alimento', 'Productos de alimento'),
('Accesorios', 'Accesorios diversos'),
('Vacunas', 'Vacunas veterinarias');
```

---

## 📋 Test 3: ¿Está la relación category_id en products?

```sql
SELECT constraint_name FROM information_schema.table_constraints
WHERE table_name = 'products' AND constraint_type = 'FOREIGN KEY';
```

**Esperado:** Debe mostrar la constraint `fk_products_category_id`

**Si no aparece:**
```sql
ALTER TABLE products
ADD CONSTRAINT fk_products_category_id 
FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL;
```

---

## 📋 Test 4: ¿Existe la tabla `sales`?

```sql
SELECT * FROM sales LIMIT 1;
```

**Esperado:** Debe retornar 0 ó más filas (si es vacia está ok)

**Si falla (error: "relation sales does not exist"):**
```sql
CREATE TABLE sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  total DECIMAL(12, 2) NOT NULL,
  status TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'cancelled')),
  payment_method TEXT DEFAULT 'cash',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_sales_created_at ON sales(created_at DESC);
CREATE INDEX idx_sales_status ON sales(status);
```

---

## 📋 Test 5: ¿Existe la tabla `sale_items`?

```sql
SELECT * FROM sale_items LIMIT 1;
```

**Esperado:** Debe retornar 0 ó más filas (si es vacia está ok)

**Si falla (error: "relation sale_items does not exist"):**
```sql
CREATE TABLE sale_items (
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

CREATE INDEX idx_sale_items_sale_id ON sale_items(sale_id);
CREATE INDEX idx_sale_items_product_id ON sale_items(product_id);
```

---

## 📋 Test 6: ¿Cuántos productos hay?

```sql
SELECT COUNT(*) as total_productos FROM products;
```

**Esperado:** Un número (puede ser 0 si no hay productos)

---

## 📋 Test 7: ¿Cuántas categorías hay?

```sql
SELECT name FROM categories;
```

**Esperado:** Debe mostrar:
- General
- Medicina
- Alimento
- Accesorios
- Vacunas

**Si están todas:** ✅ OK

---

## 🎯 Checklist de Diagnóstico

Ejecuta cada test y marca ✅ o ❌

### Test 1: Columns en products
- [ ] column_name = id
- [ ] column_name = name
- [ ] column_name = sku
- [ ] column_name = category_id
- [ ] column_name = price
- [ ] column_name = cost ← **MÁS IMPORTANTE**
- [ ] column_name = stock
- [ ] column_name = min_stock
- [ ] column_name = expiration_date ← **MÁS IMPORTANTE**
- [ ] column_name = active ← **MÁS IMPORTANTE**

### Test 2: Table categories
- [ ] Existe
- [ ] Tiene al menos 1 fila

### Test 3: Foreign Key
- [ ] fk_products_category_id existe

### Test 4: Table sales
- [ ] Existe

### Test 5: Table sale_items
- [ ] Existe

### Test 6: Productos
- [ ] Retorna un número

### Test 7: Categorías
- [ ] General ✅
- [ ] Medicina ✅
- [ ] Alimento ✅
- [ ] Accesorios ✅
- [ ] Vacunas ✅

---

## ⚡ Solución Rápida

Si todo está ❌, ejecuta TODO esto de una vez:

```sql
-- Agregar campos faltantes
ALTER TABLE products ADD COLUMN IF NOT EXISTS cost DECIMAL(12,2) DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS expiration_date DATE DEFAULT NULL;
ALTER TABLE products ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;

-- Crear categories
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO categories (name, description) VALUES
('General', 'General'),('Medicina', 'Medicamentos'),('Alimento', 'Alimentos'),
('Accesorios', 'Accesorios'),('Vacunas', 'Vacunas')
ON CONFLICT (name) DO NOTHING;

-- Relación
ALTER TABLE products ADD CONSTRAINT fk_products_category_id 
FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL;

-- Crear sales
CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  total DECIMAL(12, 2) NOT NULL,
  status TEXT DEFAULT 'completed',
  payment_method TEXT DEFAULT 'cash',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Crear sale_items
CREATE TABLE IF NOT EXISTS sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  product_name TEXT NOT NULL,
  product_sku TEXT,
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(12, 2) NOT NULL,
  subtotal DECIMAL(12, 2) NOT NULL,
  category TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_expiration_date ON products(expiration_date);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id);
```

---

## 🔍 Debug: Errores en Consola

Si ves errores en la consola (F12 → Console):

### Error: "ERROR: column \"cost\" does not exist"
**Solución:**
```sql
ALTER TABLE products ADD COLUMN cost DECIMAL(12,2) DEFAULT 0;
```

### Error: "ERROR: relation \"categories\" does not exist"
**Solución:** Ejecuta todo el script de arriba

### Error: "23502 not-null violation"
**Solución:** El campo cost o category_id no puede ser null
```sql
UPDATE products SET cost = 0 WHERE cost IS NULL;
UPDATE products SET category_id = (SELECT id FROM categories LIMIT 1) WHERE category_id IS NULL;
```

---

## ✅ Cuando Todo Esté Correcto

Debes ver:

✅ Test 1: 12+ columnas en products
✅ Test 2: Conexión OK con categories
✅ Test 3: FK existe
✅ Test 4: Tabla sales existe
✅ Test 5: Tabla sale_items existe
✅ Test 6: COUNT retorna número
✅ Test 7: 5 categorías

**LUEGO:**
- Recarga el navegador
- Intenta crear un producto
- ¡Debe funcionar!

---

¡Haz los tests y avísame si algo falla! 🚀
