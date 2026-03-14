'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Category, Product } from '@/lib/types'
import { useToast } from '@/components/ui/Toast'

interface ProductModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  productToEdit?: Product | null
}

export default function ProductModal({ isOpen, onClose, onSuccess, productToEdit }: ProductModalProps) {
  const toast = useToast()
  const [loading, setLoading] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [duplicateProduct, setDuplicateProduct] = useState<Pick<Product, 'id' | 'name' | 'sku' | 'stock' | 'price'> | null>(null)

  // 1. Estado inicial incluyendo SKU, cost, price y expiration_date
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category_id: '',
    stock: 0,
    cost: 0,
    price: 0,
    expiration_date: '',
    active: true
  })

  // Cargar categorías de Supabase cada vez que el modal se abre
  useEffect(() => {
    if (!isOpen) return
    const loadCategories = async () => {
      const { data } = await supabase.from('categories').select('*').order('name')
      if (data) setCategories(data)
    }
    loadCategories()
  }, [isOpen])

  // Obtener el nombre de la categoría seleccionada (comparación insensible a mayúsculas)
  const selectedCategory = categories.find(c => c.id === formData.category_id)
  const categoryName = selectedCategory?.name?.toLowerCase() ?? ''
  const isMedicineOrFood = categoryName === 'medicina' || categoryName === 'alimento'

  // 2. Efecto para cargar datos si estamos editando
  useEffect(() => {
    setDuplicateProduct(null)
    if (productToEdit) {
      setFormData({
        name: productToEdit.name || '',
        sku: productToEdit.sku || '',
        category_id: productToEdit.category_id || '',
        stock: productToEdit.stock || 0,
        cost: productToEdit.cost || 0,
        price: productToEdit.price || 0,
        expiration_date: productToEdit.expiration_date || '',
        active: productToEdit.active !== false
      })
    } else {
      setFormData({
        name: '',
        sku: '',
        category_id: '',
        stock: 0,
        cost: 0,
        price: 0,
        expiration_date: '',
        active: true
      })
    }
  }, [productToEdit, isOpen])

  if (!isOpen) return null

  const validate = (): string | null => {
    const name = formData.name.trim()
    const sku = formData.sku.trim()

    if (!name) return 'El nombre del producto es requerido'
    if (name.length < 2) return 'El nombre debe tener al menos 2 caracteres'
    if (name.length > 150) return 'El nombre no puede superar los 150 caracteres'

    if (!sku) return 'El SKU es requerido'
    if (sku.length < 2) return 'El SKU debe tener al menos 2 caracteres'
    if (sku.length > 50) return 'El SKU no puede superar los 50 caracteres'

    if (!formData.category_id) return 'Debes seleccionar una categoría'

    if (formData.price <= 0) return 'El precio de venta debe ser mayor a 0'
    if (formData.cost < 0) return 'El costo no puede ser negativo'
    if (formData.stock < 0) return 'El stock no puede ser negativo'

    if (isMedicineOrFood) {
      if (!formData.expiration_date) return `La fecha de vencimiento es obligatoria para ${selectedCategory?.name}`
      const today = new Date(); today.setHours(0, 0, 0, 0)
      if (new Date(formData.expiration_date) <= today) return 'La fecha de vencimiento debe ser una fecha futura'
    }

    return null
  }

  const buildDataToSend = () => ({
    name: formData.name.trim(),
    sku: formData.sku.trim().toUpperCase(),
    stock: formData.stock,
    cost: formData.cost,
    price: formData.price,
    category_id: formData.category_id,
    expiration_date: formData.expiration_date || null,
    active: formData.active
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setDuplicateProduct(null)

    const validationError = validate()
    if (validationError) {
      toast.warning(validationError)
      setLoading(false)
      return
    }

    try {
      const dataToSend = buildDataToSend()

      // Si es producto NUEVO, verificar si ya existe uno con el mismo nombre
      if (!productToEdit) {
        const { data: existing } = await supabase
          .from('products')
          .select('id, name, sku, stock, price')
          .ilike('name', formData.name.trim())
          .single()

        if (existing) {
          setDuplicateProduct(existing)
          setLoading(false)
          return
        }
      }

      await saveProduct(dataToSend, productToEdit?.id ?? null)
    } catch (error: any) {
      toast.error(`Error al guardar: ${error.message || 'Verifica los campos e intenta de nuevo'}`)
    } finally {
      setLoading(false)
    }
  }

  const saveProduct = async (dataToSend: object, editId: string | null) => {
    let error;
    if (editId) {
      const result = await supabase.from('products').update(dataToSend).eq('id', editId)
      error = result.error
    } else {
      const result = await supabase.from('products').insert([dataToSend])
      error = result.error
    }
    if (error) throw error
    onSuccess()
    onClose()
  }

  const handleUpdateExisting = async () => {
    if (!duplicateProduct) return
    setLoading(true)
    try {
      await saveProduct(buildDataToSend(), duplicateProduct.id)
    } catch (error: any) {
      toast.error(`Error al actualizar: ${error.message || 'Intenta de nuevo'}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
        
        {/* Header del Modal */}
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-slate-50 to-blue-50">
          <h3 className="text-base font-black text-slate-800 tracking-tight">
            {productToEdit ? '✏️ Editar' : '➕ Nuevo'}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500 transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          
          {/* Nombre */}
          <div>
            <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1 ml-1">Nombre</label>
            <input 
              required 
              type="text" 
              placeholder="Ej. Amoxicilina 250mg"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all" 
              maxLength={150}
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
            />
          </div>

          {/* SKU */}
          <div>
            <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1 ml-1">SKU</label>
            <input 
              required 
              type="text" 
              placeholder="Ej. MED-001"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all" 
              maxLength={50}
              value={formData.sku}
              onChange={(e) => setFormData({...formData, sku: e.target.value.toUpperCase()})}
            />
          </div>

          {/* Categoría */}
          <div>
            <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1 ml-1">Categoría *</label>
            <select
              required
              value={formData.category_id}
              onChange={(e) => setFormData({...formData, category_id: e.target.value})}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all"
            >
              <option value="">-- Seleccionar categoría --</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* Stock */}
            <div>
              <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1 ml-1">Stock</label>
              <input 
                required 
                type="number" 
                min="0"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-2 outline-none transition-all"
                value={formData.stock} 
                onChange={(e) => {
                const val = Number(e.target.value);
                setFormData({...formData, stock: val});
                }}
              />
            </div>
            {/* Costo */}
            <div>
              <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1 ml-1">Costo</label>
              <input 
                required 
                type="number" 
                min="0" 
                step="0.01"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-2 outline-none transition-all"
                value={formData.cost} 
                onChange={(e) => {
                const val = e.target.value === '' ? 0 : Number(e.target.value);
                setFormData({...formData, cost: val});
                }}
              />
            </div>
          </div>

          {/* Precio de Venta */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Precio de Venta ($)</label>
            <input 
              required 
              type="number" 
              min="0" 
              step="0.01"
              placeholder="Ej. 15.99"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all" 
              value={formData.price} 
              onChange={(e) => {
                const val = e.target.value === '' ? 0 : Number(e.target.value);
                setFormData({...formData, price: val});
              }}
            />
          </div>

          {/* Fecha de Vencimiento (obligatoria para medicina/alimento) */}
          {isMedicineOrFood && (
            <div>
              <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1 ml-1">
                📅 Fecha de Vencimiento * <span className="text-red-600">(Obligatoria)</span>
              </label>
              <input 
                required={isMedicineOrFood}
                type="date" 
                className="w-full bg-yellow-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all"
                value={formData.expiration_date}
                onChange={(e) => setFormData({...formData, expiration_date: e.target.value})}
              />
              <p className="text-[8px] text-orange-600 mt-1 ml-1">
                ⚠️ Este campo es obligatorio para {selectedCategory?.name}
              </p>
            </div>
          )}

          {/* Fecha de Vencimiento (opcional para otros) */}
          {!isMedicineOrFood && (
            <div>
              <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1 ml-1">
                Fecha de Vencimiento (opcional)
              </label>
              <input 
                type="date" 
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all"
                value={formData.expiration_date}
                onChange={(e) => setFormData({...formData, expiration_date: e.target.value})}
              />
            </div>
          )}

          {/* Banner: producto duplicado encontrado */}
          {duplicateProduct && (
            <div className="rounded-xl border border-orange-300 bg-orange-50 p-3 space-y-2">
              <p className="text-xs font-bold text-orange-700">
                Ya existe un producto con ese nombre:
              </p>
              <div className="text-[11px] text-orange-600 space-y-0.5">
                <p><span className="font-semibold">Nombre:</span> {duplicateProduct.name}</p>
                <p><span className="font-semibold">SKU:</span> {duplicateProduct.sku}</p>
                <p><span className="font-semibold">Stock:</span> {duplicateProduct.stock} &nbsp;|&nbsp; <span className="font-semibold">Precio:</span> ${duplicateProduct.price}</p>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleUpdateExisting}
                  disabled={loading}
                  className="flex-1 py-2 bg-orange-500 text-white text-xs font-bold rounded-lg hover:bg-orange-600 disabled:opacity-50 transition-all"
                >
                  Actualizar el existente
                </button>
                <button
                  type="button"
                  onClick={() => setDuplicateProduct(null)}
                  className="flex-1 py-2 bg-white border border-orange-300 text-orange-600 text-xs font-bold rounded-lg hover:bg-orange-50 transition-all"
                >
                  Cambiar nombre
                </button>
              </div>
            </div>
          )}

          {/* Botones de acción */}
          <div className="pt-2 flex flex-col gap-3">
            <button 
              type="submit" 
              disabled={loading} 
              className="w-full py-3 bg-primary text-black rounded-xl text-sm font-bold shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <span className="animate-spin border-2 border-white/30 border-t-black rounded-full size-4"></span>
              ) : (
                <span className="material-symbols-outlined text-lg">save</span>
              )}
              {productToEdit ? 'Actualizar Cambios' : 'Registrar Producto'}
            </button>
            <button 
              type="button" 
              onClick={onClose} 
              className="w-full py-2 text-slate-400 text-xs font-bold hover:text-slate-600 transition-colors"
            >
              Descartar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}