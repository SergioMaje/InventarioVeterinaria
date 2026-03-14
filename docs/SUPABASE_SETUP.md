## 🔧 Guía de Configuración - Supabase para InventoryApp

### ⚠️ El Problema

El InventoryApp no funciona correctamente porque **faltan campos en la tabla `products`** o los campos no se están guardando correctamente.

---

## 📋 Campos Requeridos en Cada Tabla

### 1. Tabla `products` - ACTUALIZAR

La tabla debe tener EXACTAMENTE estos campos:

```sql
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  sku TEXT UNIQUE NOT NULL,
  category_id UUID REFERENCES categories(id),
  price DECIMAL(12, 2) NOT NULL,
  cost DECIMAL(12, 2),
  stock INTEGER DEFAULT 0,
  min_stock INTEGER DEFAULT 5,
  expiration_date DATE,  -- ✅ IMPORTANTE: Para medicina y alimento
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Crear índices
CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_products_active ON products(active);
```

### 2. Tabla `categories` - DEBE EXISTIR

```sql
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Agregar categorías iniciales
INSERT INTO categories (name, description) VALUES
('General', 'Productos generales'),
('Medicina', 'Medicamentos y medicinas'),
('Alimento', 'Productos de alimento'),
('Accesorios', 'Accesorios diversos'),
('Vacunas', 'Vacunas veterinarias');
```

### 3. Tabla `sales` - CREAR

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

### 4. Tabla `sale_items` - CREAR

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

## 🚀 Pasos para Configurar Supabase (POR PASOS)

### PASO 1: Agregar Campo `expiration_date` a `products`

Si la tabla `products` ya existe, ejecuta:

```sql
-- Agregar el campo si no existe
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS expiration_date DATE DEFAULT NULL;

-- Agregar el campo 'cost' si no existe
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS cost DECIMAL(12, 2) DEFAULT 0;

-- Agregar el campo 'active' si no existe
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;

-- Crear índices
CREATE INDEX IF NOT EXISTS idx_products_expiration_date ON products(expiration_date);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(active);
```

### PASO 2: Verificar que `categories` exista

```sql
-- Ver si la tabla existe
SELECT EXISTS (
  SELECT 1 FROM information_schema.tables 
  WHERE table_name = 'categories'
);

-- Si no existe, crearla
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
```

### PASO 3: Crear tabla `sales`

```sql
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
```

### PASO 4: Crear tabla `sale_items`

```sql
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
```

---

## 🔗 Actualizar la Relación (Clave Foránea)

Asegúrate de que `products` tenga una relación con `categories`:

```sql
-- Si no existe la clave foránea, agregarla
ALTER TABLE products
ADD CONSTRAINT fk_products_category_id 
FOREIGN KEY (category_id) REFERENCES categories(id);
```

---

## ✅ Checklist de Configuración

- [ ] Ejecuté el SQL para agregar `expiration_date` a products
- [ ] Ejecuté el SQL para agregar `cost` y `active` a products
- [ ] La tabla `categories` existe con las 5 categorías iniciales
- [ ] La tabla `sales` fue creada
- [ ] La tabla `sale_items` fue creada
- [ ] Los índices fueron creados
- [ ] Existe la relación `category_id` en products → categories

---

## 🐛 Si Aún No Funciona

### Problema: "Error al crear producto"

**Solución:**
1. Abre la consola del navegador (F12)
2. Ve a la pestaña "Console"
3. Copia el error exacto que ves
4. Verifica que los campos del SQL coincidan con los que intentas guardar

### Problema: "No puedo seleccionar categoría"

**Solución:**
```sql
-- Verifica que las categorías existan
SELECT * FROM categories;

-- Si no hay nada, inserta:
INSERT INTO categories (name, description) VALUES
('General', 'Productos generales'),
('Medicina', 'Medicamentos y medicinas'),
('Alimento', 'Productos de alimento');
```

### Problema: "El vencimiento no aparece"

**Solución:**
1. Verifica que el campo `expiration_date` existe en products:
```sql
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'products' AND column_name = 'expiration_date';
```

2. Si no aparece, ejecuta:
```sql
ALTER TABLE products ADD COLUMN expiration_date DATE DEFAULT NULL;
```

### Problema: "El stock no se actualiza después de vender"

**Solución:**
1. Verifica que `sale_items` tenga la relación correcta con `products`
2. Verifica que `products` tenga el campo `active`
3. Mira la consola (F12) para ver el error exacto

---

## 📊 Estructura Final de Tablas

```
┌─────────────────────────────────────────┐
│           CATEGORIES                    │
├─────────────────────────────────────────┤
│ id (UUID) - Primary Key                 │
│ name (TEXT) - Unique                    │
│ description (TEXT)                      │
│ created_at (TIMESTAMP)                  │
└─────────────────────────────────────────┘
           ▲
           │ (FK: category_id)
           │
┌─────────────────────────────────────────┐
│           PRODUCTS                      │
├─────────────────────────────────────────┤
│ id (UUID) - Primary Key                 │
│ name (TEXT)                             │
│ sku (TEXT) - Unique                     │
│ category_id (UUID) - Foreign Key        │
│ price (DECIMAL)                         │
│ cost (DECIMAL)                          │
│ stock (INTEGER)                         │
│ min_stock (INTEGER)                     │
│ expiration_date (DATE) ✨ IMPORTANTE    │
│ active (BOOLEAN)                        │
│ created_at (TIMESTAMP)                  │
│ updated_at (TIMESTAMP)                  │
└─────────────────────────────────────────┘
           ▲
           │ (FK: product_id)
           │
┌─────────────────────────────────────────┐
│           SALES                         │
├─────────────────────────────────────────┤
│ id (UUID) - Primary Key                 │
│ total (DECIMAL)                         │
│ status (TEXT)                           │
│ payment_method (TEXT)                   │
│ created_at (TIMESTAMP)                  │
│ updated_at (TIMESTAMP)                  │
└─────────────────────────────────────────┘
           ▲
           │ (FK: sale_id)
           │
┌─────────────────────────────────────────┐
│           SALE_ITEMS                    │
├─────────────────────────────────────────┤
│ id (UUID) - Primary Key                 │
│ sale_id (UUID) - Foreign Key            │
│ product_id (UUID) - Foreign Key         │
│ product_name (TEXT)                     │
│ product_sku (TEXT)                      │
│ quantity (INTEGER)                      │
│ unit_price (DECIMAL)                    │
│ subtotal (DECIMAL)                      │
│ category (TEXT)                         │
│ created_at (TIMESTAMP)                  │
└─────────────────────────────────────────┘
```

---

## 💡 Cambios en el InventoryApp

Se han actualizado los siguientes archivos:

### ✅ InventoryApp.tsx

**Cambios implementados:**

1. **handleSaveProduct()** - Mejorado:
   - ✅ Valida que la categoría sea obligatoria
   - ✅ Valida vencimiento solo para Medicina y Alimento
   - ✅ Agrega mejor manejo de errores con console.log
   - ✅ Envía campos: name, sku, price, cost, stock, min_stock, category_id, expiration_date, active

2. **Modal.tsx** - Reescrito:
   - ✅ Categoría es **OBLIGATORIA**
   - ✅ Campo de vencimiento **SOLO aparece para Medicina y Alimento**
   - ✅ Campos mejor organizados con labels
   - ✅ Validaciones en el formulario
   - ✅ Diseño mejorado

3. **processSale()** - Corrección:
   - ✅ Ahora **actualiza el stock** de cada producto
   - ✅ Agrega console.log para debugging
   - ✅ Registra correctamente product_sku y category
   - ✅ Marca como inactive cuando stock = 0

4. **Tabla de Productos** - Actualización:
   - ✅ Muestra fecha de vencimiento
   - ✅ Muestra indicador de urgencia (🔴🟠🟡✅)
   - ✅ Calcula días para vencer automáticamente

---

## 🎯 Cómo Probar

### 1. Crear un Producto:
```
1. Click en "Nuevo Producto"
2. Nombre: "Amoxicilina 500mg"
3. SKU: "MED-001"
4. ⭐ OBLIGATORIO: Selecciona categoría "Medicina"
   → Automáticamente aparece campo de vencimiento
5. Fecha: 2027-12-31
6. Costo: 2500
7. Precio: 8000
8. Stock: 50
9. Guardar

✅ Debe funcionar sin errores
```

### 2. Realizar una Venta:
```
1. Ve a "Ventas"
2. Pick "Amoxicilina"
3. Click en [+]
4. Carrito muestra: "Amoxicilina x 1 = $8.000"
5. Click en "Completar Venta"

✅ Debe mostrar: "✅ Venta realizada exitosamente"
✅ Stock debe cambiar de 50 a 49
```

### 3. Verificar Stock Actualizado:
```
1. Ve a "Productos"
2. Busca "Amoxicilina"
3. Stock debe mostrar 49 (no 50)

✅ Listo
```

---

## 📞 Comandos SQL Útiles

### Ver estructura actual de products:
```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'products'
ORDER BY ordinal_position;
```

### Ver todas las categorías:
```sql
SELECT * FROM categories;
```

### Ver últimas 5 ventas:
```sql
SELECT * FROM sales ORDER BY created_at DESC LIMIT 5;
```

### Ver detalles de una venta:
```sql
SELECT * FROM sale_items WHERE sale_id = 'UUID-AQUI' ORDER BY created_at DESC;
```

### Ver productos próximos a vencer:
```sql
SELECT name, sku, expiration_date, 
       (expiration_date - CURRENT_DATE) as days_to_expire
FROM products
WHERE expiration_date IS NOT NULL 
AND active = true
ORDER BY expiration_date ASC;
```

---

¡Ejecuta los scripts SQL en orden y todo debería funcionar! 🚀
