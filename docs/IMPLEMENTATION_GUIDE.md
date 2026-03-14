## 📋 Guía de Implementación - Sistema de Ventas y Alertas de Vencimiento

### 🎯 Resumen de Cambios Implementados

Tu aplicación ahora tiene:
1. ✅ **Sistema de Ventas Completo** - Carrito de compra y procesamiento de órdenes
2. ✅ **Formato en Pesos Colombianos (COP)** - Todos los precios muestran en COP
3. ✅ **Alertas de Vencimiento** - Para medicina y alimento
4. ✅ **Actualización de Inventario** - Descuenta automáticamente stock al vender
5. ✅ **Historial de Ventas** - Registro completo con detalles

---

## 🗄️ Configuración de la Base de Datos en Supabase

### Campos Requeridos en la Tabla `products`

Asegúrate de que tu tabla `products` tenga estos campos:

```sql
-- Campos básicos (probablemente ya existen)
- id (uuid, primary key)
- name (text)
- sku (text, unique)
- category (text) -- 'medicine', 'medicines', 'food', 'alimento', 'vaccines', 'accessories', 'general'
- stock (integer)
- cost (numeric) -- Precio de costo
- price (numeric) -- Precio de venta en COP
- active (boolean)
- created_at (timestamp)
- updated_at (timestamp)

-- Campo NUEVO para vencimiento
- expiration_date (date, nullable) -- Fecha de vencimiento del producto
```

### Script SQL para Agregar el Campo (si no existe)

```sql
-- Conecta a tu Supabase y ejecuta esto
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS expiration_date DATE DEFAULT NULL;

-- Crear índice para optimizar búsquedas
CREATE INDEX IF NOT EXISTS idx_products_expiration_date 
ON products(expiration_date) 
WHERE expiration_date IS NOT NULL;
```

### Tabla `sales` (para registrar ventas)

```sql
CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  total NUMERIC NOT NULL,
  status TEXT DEFAULT 'completed',
  sale_date TIMESTAMP DEFAULT NOW(),
  payment_method TEXT DEFAULT 'cash',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Tabla `sale_items` (detalle de ventas)

```sql
CREATE TABLE IF NOT EXISTS sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  product_name TEXT NOT NULL,
  product_sku TEXT,
  quantity INTEGER NOT NULL,
  unit_price NUMERIC NOT NULL,
  subtotal NUMERIC NOT NULL,
  category TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Crear índices para velocidad
CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_product_id ON sale_items(product_id);
```

---

## 🎨 Cambios en los Componentes

### 1. **ProductModal.tsx** ✅
- Nuevo campo: Fecha de Vencimiento (opcional)
- Selector de categoría mejorado
- Maneja `expiration_date` en la base de datos

### 2. **SalesPage.tsx** ✅
- Todos los precios en formato COP
- Carrito actualizado
- Procesa ventas y actualiza inventario automáticamente

### 3. **InventoryTable.tsx** ✅
- Muestra fechas de vencimiento
- Indicadores visuales de productos próximos a vencer
- Precios en formato COP

### 4. **InventoryAlerts.tsx** ✅
- Alertas automáticas para:
  - Productos vencidos 🔴
  - Productos que vencen hoy 🔴
  - Productos próximos a vencer (15 días) 🟠
  - Productos con vencimiento en 30 días 🟡
- Permite descartar alertas

### 5. **SalesHistory.tsx** ✅
- Historial de todas las ventas
- Total en COP
- Detalles de cada venta desglosi

ados

### 6. **lib/utils.ts** ✅ (Nuevo archivo)
- `formatCOP()` - Formatea números a pesos colombianos
- `getDaysToExpiration()` - Calcula días para vencer
- `getExpirationStatus()` - Determina estado de vencimiento
- `formatDate()` - Formatea fechas

---

## 📊 Categorías Soportadas

```javascript
const categories = [
  { value: 'general', label: 'General' },
  { value: 'medicine', label: 'Medicina' },
  { value: 'medicines', label: 'Medicinas' },
  { value: 'food', label: 'Alimento' },
  { value: 'alimento', label: 'Alimentación' },
  { value: 'vaccines', label: 'Vacunas' },
  { value: 'accessories', label: 'Accesorios' }
]
```

---

## 🚀 Cómo Usar

### 1. **Agregar Productos con Vencimiento**
1. Ve a "Agregar Producto"
2. Rellena nombre, SKU, precios
3. **Importante**: Para medicina/alimento, ingresa la fecha de vencimiento
4. Guarda el producto

### 2. **Realizar Ventas**
1. Ve a "Punto de Venta"
2. Selecciona productos del carrito
3. Ajusta cantidades
4. Haz clic en "Completar Venta"
5. El inventario se actualiza automáticamente

### 3. **Ver Alertas de Vencimiento**
- Las alertas aparecen automáticamente en el dashboard
- Se actualizan cada 30 minutos
- Puedes descartar alertas individuales

### 4. **Ver Historial de Ventas**
- Ve a "Historial de Ventas"
- Todos los montos están en COP
- Haz clic en "Ver" para detalles de cada venta

---

## 🔄 Flujo de Venta

```
Seleccionar Producto
    ↓
Agregar al Carrito
    ↓
Ajustar Cantidad
    ↓
Hacer Clic en "Completar Venta"
    ↓
✅ Se crea registro en tabla 'sales'
✅ Se agregan items en tabla 'sale_items'
✅ Se actualiza stock en tabla 'products'
✅ Se muestran totales en COP
```

---

## ⚠️ Alertas de Vencimiento

Los productos se muestran con alertas cuando:

| Estado | Condición | Color |
|--------|-----------|-------|
| 🔴 VENCIDO | Días < 0 | Rojo |
| 🔴 VENCE HOY | Días = 0 | Rojo |
| 🟠 Próximo a vencer | Días ≤ 15 | Naranja |
| 🟡 Vencimiento en 30 días | Días ≤ 30 | Amarillo |
| ✅ Vigente | Días > 30 | Verde |

---

## 💰 Formato de Pesos Colombianos

Todos los precios se formatean automáticamente:
- **Entrada**: `15280`
- **Salida**: `$15.280`

El formato usa:
- Separador de miles: `.`
- Sin decimales (redondea)
- Símbolo: `$`
- Idioma: Español Colombia

---

## 🐛 Troubleshooting

### Los precios no se actualizan en COP
- Verifica que `lib/utils.ts` está importado correctamente
- Asegúrate de usar `formatCOP()` para formatear

### Las alertas no aparecen
- Verifica que los productos tienen `expiration_date`
- Asegúrate de que la categoría es 'medicine', 'medicines', 'food' o 'alimento'
- Ejecuta la consulta SQL para agregar el campo si es necesario

### El inventario no se actualiza después de vender
- Verifica que la tabla `sale_items` existe
- Comprueba que `active` se actualiza a `false` cuando stock = 0

---

## ✅ Checklist de Implementación

- [ ] Agregué el campo `expiration_date` a la tabla `products`
- [ ] Las tablas `sales` y `sale_items` existen
- [ ] Probé agregar un producto con fecha de vencimiento
- [ ] Probé completar una venta
- [ ] Verifico que el inventario se actualiza
- [ ] Los precios se muestran en COP
- [ ] Las alertas aparecen en el dashboard

---

## 📝 Notas Adicionales

- Los precios se almacenan en la BD como números normales
- El formato COP se aplica solo en la UI
- Las ventas se registran automáticamente con timestamp
- El stock no puede ser negativo, se marca como inactivo en cambio

¡Con esto tu sistema de inventario con alertas de vencimiento está completo! 🎉
