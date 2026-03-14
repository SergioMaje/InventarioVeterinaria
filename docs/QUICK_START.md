## 🚀 Guía Rápida de Uso - Sistema de Inventario con Alertas de Vencimiento

### 📱 Primeros Pasos

#### 1. **Configurar la Base de Datos**

Antes de usar la app, necesitas ejecutar los scripts SQL:

1. Abre Supabase Dashboard
2. Ve a "SQL Editor"
3. Copia el contenido de `database-setup.sql`
4. Pégalo en el editor
5. Ejecuta los comandos

✅ Esto crea las tablas de ventas y agrega el campo de vencimiento

---

### 💼 Flujo de Trabajo Diario

#### **Mañana: Agregar Productos**

```
1. Dashboard → [➕] Nuevo Producto
2. Rellena:
   - Nombre: "Amoxicilina 500mg"
   - SKU: "MED-001"
   - Categoría: "Medicina"
   - Stock: 50
   - Costo: 2500 COP
   - Precio de Venta: 8000 COP
   - Fecha Vencimiento: 2026-12-31  ← IMPORTANTE para medicina/alimento
3. Guarda
```

#### **Durante el Día: Realizar Ventas**

```
1. Ve a "Punto de Venta"
2. Busca el producto (por nombre o SKU)
3. Haz clic en [+ Agregar]
4. Ajusta cantidad con [-] [+]
5. Verifica el carrito a la derecha
6. Haz clic en [✓ Completar Venta]
7. ✅ Automáticamente:
   - Se crea el registro de venta
   - Se actualiza el inventario
   - Se muestran totales en COP
```

#### **Tarde: Revisar Alertas**

- Mira el panel "Alertas de Vencimiento"
- 🔴 = Vencido o vence hoy → Acción inmediata
- 🟠 = Próximo a vencer (≤15 días) → Organizar promociones
- 🟡 = Vence en mes → Control regular

#### **Fin de Día: Ver Reportes**

```
1. Ve a "Historial de Ventas"
2. Ve el total del día en COP
3. Haz clic en [Ver] para detalles de cada venta
4. Verifica qué productos se vendieron
```

---

### 🎯 Ejemplo Práctico: Venta de Medicamentos

**Escenario**: Tienes medicamentos que necesitas vender

**Paso 1: Agregar Medicamentos**
```
Amoxicilina 250mg
- SKU: MED-AMX-250
- Categoría: Medicina ✅ Importante
- Stock: 100
- Costo: 2.000 COP
- Precio: 7.500 COP
- Vencimiento: 2027-06-30 ✅ OBLIGATORIO
```

**Paso 2: Ver Alertas**
- No hay alerta (vence en más de 30 días) ✅

**Paso 3: Vender**
- Cliente: "Quiero 2 Amoxicilina"
- Busca "Amoxicilina" → [+ Agregar]
- Cambia cantidad a 2 → Total: $15.000
- [✓ Completar Venta]

**Resultado**:
- Stock: 100 → 98 ✅
- Venta registrada: $15.000 COP ✅
- Se puede ver en "Historial de Ventas" ✅

---

### 📊 Estados de Alertas

Cuando agregas una fecha de vencimiento, el sistema monitorea automáticamente:

| Años para Vencer | Estado | Visual | Acción |
|---|---|---|---|
| < 0 | 🔴 VENCIDO | Rojo brillante | Descartar producto |
| 0 | 🔴 HOY | Rojo + parpadea | Vender urgente |
| 1-15 | 🟠 PRONTO | Naranja | Promoción |
| 16-30 | 🟡 PRÓXIMO | Amarillo | Monitorear |
| > 30 | ✅ VIGENTE | Verde | Normal |

---

### 💡 Tips y Trucos

#### **Aumentar Ventas de Productos Próximos a Vencer**
1. Ve a Inventario
2. Filtra por "Medicina" o "Alimento"
3. Busca items con naranja 🟠
4. Reduce el precio para vender más rápido
5. Actualiza en "Editar" producto

#### **Auditar Inventario Rápidamente**
1. Ve a Punto de Venta → Busca por categoría
2. Revisa "Stock" vs "Vencimiento"
3. Identifica problemas

#### **Generar Reportes**
En "Historial de Ventas" puedes:
- Ver ventas por fecha
- Desglosaré productos vendidos
- Calcular ingresos por período

---

### ⚠️ Problemas Comunes y Soluciones

#### **"Las alertas no aparecen"**
```
✓ Verifica que el producto tenga categoría "Medicina" o "Alimento"
✓ Verifica que tenga una fecha de vencimiento
✓ Recarga la página (F5)
```

#### **"El inventario no se actualiza después de vender"**
```
✓ Verifica que aparezca "✅ Venta realizada exitosamente"
✓ Ve a Inventario y recarga
✓ Verifica que el stock disminuyó
```

#### **"Los precios no se muestran en COP"**
```
✓ Verifica que estés en la sección de Venta
✓ Los precios deben mostrar así: $8.500 (sin decimales)
✓ Recarga la página
```

#### **"No puedo agregar fecha de vencimiento"**
```
✓ Solo está disponible para Medicina y Alimento
✓ Es opcional (puedo dejarlo en blanco)
✓ Se ejecutó el SQL setup? Ve database-setup.sql
```

---

### 📋 Mantenimiento Semanal

**Cada Lunes:**
```
□ Revisar productos vencidos (🔴)
□ Desechar si es necesario
□ Actualizar inventario
```

**Cada Viernes:**
```
□ Revisar total de ventas
□ Analizar qué vendió más
□ Planificar compras para próxima semana
```

**Cada Mes:**
```
□ Exportar historial de ventas
□ Calcular promedio diario
□ Revisar ganancia vs costo
```

---

### 🔐 Datos Importantes

**Lo que la app GUARDA automáticamente:**
- ✅ Cada venta (ID, fecha, hora, total)
- ✅ Qué se vendió en cada venta
- ✅ Stock actual de cada producto
- ✅ Cambios en el inventario

**Lo que tú DEBE VALIDAR:**
- ✓ Precios correctos antes de vender
- ✓ Stock correcto (contar físicamente a veces)
- ✓ Fechas de vencimiento correctas

---

### 🎓 Ejemplo Completo por Día

**LUNES 8:00 AM**
```
1. Abro la app → Veo dashboard
2. En "Alertas": hay 3 productos próximos a vencer 🟠
3. Voy a Inventario y los busco
4. Decidido: hago promoción hoy
5. Bajo precio de esos 3 productos
```

**LUNES 9:00 AM - 5:00 PM**
```
1. Clientes compran → Usó "Punto de Venta"
2. Cada venta se registra automáticamente
3. Inventario se actualiza en tiempo real
4. Total del día en COP se suma
```

**LUNES 5:00 PM**
```
1. Voy a "Historial de Ventas"
2. Veo: Total vendido HOY = $125.480 COP
3. Hago clic en "Ver" → Veo qué vendí
4. Los 3 productos promocionados vendieron bien ✅
5. Mañana bajo más el precio
```

**MARTES 8:00 AM**
```
1. Veo nuevos productos próximos a vencer
2. Ciclo se repite
3. Inventario se mantiene actualizado
```

---

## 🎯 Checklist de Configuración Final

Antes de usar la app al 100%:

- [ ] Ejecuté los scripts SQL en Supabase
- [ ] Los campos se ven en Supabase (expiration_date en products)
- [ ] Las tablas sales y sale_items existen
- [ ] Agregué al menos 1 producto con fecha vencimiento
- [ ] Realicé al menos 1 venta de prueba
- [ ] El inventario se actualizó dopo de vender
- [ ] Los precios muestran en COP (ej: $8.500)
- [ ] Las alertas aparecen en el dashboard
- [ ] La venta aparece en "Historial de Ventas"

---

## ✉️ ¿Preguntas?

Si algo no funciona:
1. Verifica que los scripts SQL se ejecutaron
2. Recarga la página (Ctrl+F5)
3. Verifica la consola del navegador (F12)
4. Revisa que los datos estén en Supabase

¡La app está lista para usar! 🎉
