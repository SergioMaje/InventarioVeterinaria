## 📖 Solución: Errores de Conexión Supabase - Inventory App

### 🎯 El Problema

Tu InventoryApp intenta crear/editar productos pero falla porque:

1. ❌ **Faltan campos** en la tabla `products` (cost, expiration_date, active)
2. ❌ **No existe tabla** `categories`
3. ❌ **No existen tablas** `sales` y `sale_items`
4. ❌ **Validación débil** del formulario modal

---

## ✅ Solución en 5 Pasos

### PASO 1: Ejecutar Scripts SQL en Supabase

1. Abre **Supabase Dashboard**
2. Ve a **SQL Editor**
3. Copia TODO el contenido de: `inventory-app-setup.sql`
4. Pégalo en el editor
5. Haz clic en **"Run"** (▶ verde)

⏱️ **Tiempo:** 2 minutos

---

### PASO 2: Verificar que Todo se Creó

Ejecuta esta consulta:

```sql
SELECT * FROM categories;
```

**Debes ver 5 categorías:**
- General
- Medicina
- Alimento
- Accesorios
- Vacunas

Si ves esto, ✅ todo está bien.

---

### PASO 3: Recargar la App

```
1. Cierra tu app (Ctrl+C en terminal)
2. npm run dev
3. Abre http://localhost:3000
```

---

### PASO 4: Probar Crear un Producto

```
1. Click "Nuevo Producto"
2. Nombre: "Test Amoxicilina"
3. SKU: "TEST-001"
4. 🔴 AHORA ES OBLIGATORIO: Selecciona categoria "Medicina"
   👉 Verás que automáticamente aparece un campo de FECHA
5. Fecha de vencimiento: 2027-12-31
6. Costo: 1000
7. Precio: 5000
8. Stock: 100
9. Stock Mínimo: 10
10. ✅ Guarda

Si funciona sin errores → ¡LISTO!
```

---

### PASO 5: Probar Venta

```
1. Ve a tab "Ventas"
2. Busca tu producto "Test Amoxicilina"
3. Haz click en [+] para agregar al carrito
4. Click "Completar Venta"
5. Debe mostrar: "✅ Venta realizada exitosamente"
6. Ve a "Productos" y verifica que el stock bajó de 100 a 99

Si funciona → ¡TODO ESTÁ CORRECTO!
```

---

## 🔍 If Something Goes Wrong

### Error: "Column category_id does not exist"

```sql
-- Ejecuta esto en SQL Editor
ALTER TABLE products ADD COLUMN category_id UUID DEFAULT NULL;
ALTER TABLE products ADD CONSTRAINT fk_products_category_id 
FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL;
```

### Error: "relation \"categories\" does not exist"

```sql
-- Crea la tabla
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Inserta datos
INSERT INTO categories (name, description) VALUES
('General', 'General'),
('Medicina', 'Medicamentos'),
('Alimento', 'Alimentos');
```

### Error: "products table does not have active column"

```sql
ALTER TABLE products ADD COLUMN active BOOLEAN DEFAULT true;
ALTER TABLE products ADD COLUMN cost DECIMAL(12,2) DEFAULT 0;
ALTER TABLE products ADD COLUMN expiration_date DATE DEFAULT NULL;
```

### El campo de vencimiento no aparece al seleccionar Medicina

**Verifca:**
- Seleccionaste "Medicina" (con M mayúscula)
- La página se recargó después de ejecutar el SQL
- Abre consola (F12) → Console → busca errores rojos

### La app carga pero no se ven productos

En la consola (F12), busca un error rojo. Es probablemente:
- El SQL no se ejecutó correctamente
- Supabase no tiene las tablas

**Solución:**
1. Ejecuta el SQL otra vez completo
2. Recarga la página (Ctrl+F5)

---

## 📋 Cambios en el Código

El InventoryApp.tsx fue actualizado con:

### ✨ Modal Mejorado:
```javascript
// ✅ La categoría es OBLIGATORIA
// ✅ El campo de vencimiento aparece SOLO si seleccionas Medicina o Alimento
// ✅ Validaciones más claras
// ✅ Mejor manejo de errores
```

### ✨ handleSaveProduct Mejorado:
```javascript
// ✅ Valida categoría obligatoria
// ✅ Valida vencimiento para medicina/alimento
// ✅ Envía todos los campos correctos
// ✅ console.log para debugging
```

### ✨ processSale Arreglado:
```javascript
// ✅ Ahora ACTUALIZA el stock correctamente
// ✅ Registra product_sku y category
// ✅ Marca productos como inactive cuando stock = 0
// ✅ Mejor manejo de errores
```

### ✨ Tabla de Productos Mejorada:
```javascript
// ✅ Muestra fecha de vencimiento
// ✅ Calcula días para vencer
// ✅ Muestra indicador: 🔴 VENCIDO, 🟠 PRONTO, 🟡 PRÓXIMO, ✅ OK
```

---

## 🎓 Ejemplo Completo Working:

### Crear Producto:
```
✅ Nombre: "Ibuprofeno 400mg"
✅ SKU: "MED-IBU-400"
✅ Categoría: "Medicina" ← OBLIGATORIO
✅ Vencimiento: "2027-12-31" ← APARECE AUTOMÁTICAMENTE
✅ Costo: 2000
✅ Precio: 7500
✅ Stock: 200
✅ Guardar
```

### Ver Producto en Tabla:
```
Ibuprofeno 400mg | Medicina | 200 | $7.500 | ✅ OK 31/12/27
```

### Realizar Venta:
```
1. Ve a "Ventas"
2. Agregas "Ibuprofeno" x 5 al carrito
3. Total: $37.500
4. Completar Venta
5. ✅ "Venta realizada exitosamente por $37.500"
6. Stock automáticamente: 200 → 195
```

---

## 🧪 Checklist de Verificación

- [ ] Ejecuté el SQL en Supabase
- [ ] Veo 5 categorías en la BD
- [ ] La tabla `sales` existe
- [ ] La tabla `sale_items` existe
- [ ] El campo `expiration_date` existe en products
- [ ] El campo `cost` existe en products
- [ ] El campo `active` existe en products
- [ ] Recargué la app (npm run dev)
- [ ] Creo un producto sin errores
- [ ] Selecciono categoría "Medicina"
- [ ] Aparece el campo de vencimiento automáticamente
- [ ] Guardo el producto exitosamente
- [ ] Realizo una venta
- [ ] El stock se actualiza correctamente

---

## 🚨 Si Aún Falla

### 1. Abre la Consola (F12)

```
Ctrl+F12 → Console → Busca error rojo
Copia el error exacto
```

### 2. Verifica el SQL

```sql
-- En Supabase SQL Editor:
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'products' AND column_name IN ('cost', 'expiration_date', 'active');

-- Debe retornar 3 filas. Si retorna menos, ejecuta:
ALTER TABLE products ADD COLUMN cost DECIMAL(12,2) DEFAULT 0;
ALTER TABLE products ADD COLUMN expiration_date DATE DEFAULT NULL;
ALTER TABLE products ADD COLUMN active BOOLEAN DEFAULT true;
```

### 3. Verifica las Categorías

```sql
SELECT * FROM categories LIMIT 5;
-- Debe mostrar: General, Medicina, Alimento, Accesorios, Vacunas
```

### 4. Reinicia Todo

```
1. Recarga página (Ctrl+F5)
2. Cierra navegador
3. Abre de nuevo
4. Intenta crear producto
```

---

## 📞 Resumen Rápido

| Problema | Solución |
|----------|----------|
| No se crea producto | Ejecuta el SQL, recarga página |
| No aparece vencimiento | Selecciona "Medicina" exactamente |
| Stock no se actualiza | Verifica que sale_items existe |
| Error en consola | Copia el error → busca en este documento |

---

## ✅ Listo!

Una vez hagas estos pasos:

1. ✅ Tu app funcionará sin errores
2. ✅ La categoría será obligatoria
3. ✅ El vencimiento aparecerá solo para medicina/alimento
4. ✅ Las ventas se guardarán correctamente
5. ✅ El stock se actualizará automáticamente

**¡Adelante! 🚀**
