// ============================================
// Tipos compartidos de la aplicación
// ============================================

export interface Category {
  id: string
  name: string
  description: string | null
  type?: string
  created_at?: string
}

export interface Product {
  id: string
  name: string
  description?: string | null
  sku: string
  category_id: string | null
  supplier_id?: string | null
  type?: string
  cost: number
  price: number
  stock: number
  min_stock?: number
  has_expiration?: boolean
  expiration_date?: string | null
  batch_number?: string | null
  presentation?: string | null
  requires_prescription?: boolean
  active: boolean
  created_at?: string
  updated_at?: string
  // Relación join con categories
  categories?: { name: string } | null
}
