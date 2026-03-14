/**
 * Determina si una categoría requiere fecha de vencimiento (medicina o alimento).
 * La comparación es insensible a mayúsculas/minúsculas.
 */
export const isMedicineOrFoodCategory = (categoryName: string | null | undefined): boolean => {
  if (!categoryName) return false
  const name = categoryName.toLowerCase().trim()
  return name === 'medicina' || name === 'alimento'
}

/**
 * Retorna el ícono correspondiente a una categoría.
 * La comparación es insensible a mayúsculas/minúsculas.
 */
export const getCategoryIcon = (categoryName: string | null | undefined): string => {
  if (!categoryName) return '📦'
  switch (categoryName.toLowerCase().trim()) {
    case 'medicina':
    case 'medicine':
    case 'medicamento':
      return '💊'
    case 'alimento':
    case 'food':
      return '🍖'
    case 'accesorio':
    case 'accessories':
      return '✂️'
    case 'vacuna':
    case 'vaccines':
      return '💉'
    default:
      return '📦'
  }
}

/**
 * Formatea un número a formato de pesos colombianos
 */
export const formatCOP = (amount: number): string => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

/**
 * Calcula los días faltantes para el vencimiento
 */
export const getDaysToExpiration = (expirationDate: string | null): number | null => {
  if (!expirationDate) return null
  
  const expDate = new Date(expirationDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const diffTime = expDate.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  
  return diffDays
}

/**
 * Determina el estado de vencimiento
 */
export const getExpirationStatus = (daysToExpiration: number | null) => {
  if (daysToExpiration === null) return { status: 'none', label: 'N/A', color: 'gray' }
  
  if (daysToExpiration < 0) {
    return { status: 'expired', label: 'VENCIDO', color: 'red' }
  } else if (daysToExpiration === 0) {
    return { status: 'expiring-today', label: 'VENCE HOY', color: 'red' }
  } else if (daysToExpiration <= 15) {
    return { status: 'expiring-soon', label: 'PRÓXIMO A VENCER', color: 'orange' }
  } else if (daysToExpiration <= 30) {
    return { status: 'expiring-month', label: 'VENCIMIENTO EN 30 DÍAS', color: 'yellow' }
  }
  
  return { status: 'good', label: 'VIGENTE', color: 'green' }
}

/**
 * Formatea una fecha en formato legible
 */
export const formatDate = (dateString: string | null): string => {
  if (!dateString) return 'N/A'
  
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('es-CO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

/**
 * Genera un recibo de venta con formato
 */
export const generateSaleReceipt = (saleData: any): string => {
  const { id, created_at, total, items } = saleData
  const date = formatDate(created_at)
  
  let receipt = `
╔════════════════════════════════════════╗
║        RECIBO DE VENTA                 ║
╚════════════════════════════════════════╝

ID VENTA: ${id}
FECHA: ${date}

────────────────────────────────────────
PRODUCTOS:
────────────────────────────────────────
`
  
  items?.forEach((item: any) => {
    receipt += `${item.product_name}
  Cantidad: ${item.quantity} x ${formatCOP(item.price)}
  Subtotal: ${formatCOP(item.subtotal || item.price * item.quantity)}

`
  })
  
  receipt += `────────────────────────────────────────
TOTAL: ${formatCOP(total)}
════════════════════════════════════════
`
  
  return receipt
}
