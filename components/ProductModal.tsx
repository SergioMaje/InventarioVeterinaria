'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

interface ProductModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  productToEdit?: any 
}

export default function ProductModal({ isOpen, onClose, onSuccess, productToEdit }: ProductModalProps) {
  const [loading, setLoading] = useState(false)
  
  // 1. Estado inicial incluyendo SKU
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: 'General',
    stock: 0,
    cost: 0,
    active: true
  })

  // 2. Efecto para cargar datos si estamos editando
  useEffect(() => {
    if (productToEdit) {
      setFormData({
        name: productToEdit.name || '',
        sku: productToEdit.sku || '',
        category: productToEdit.category || 'General',
        stock: productToEdit.stock || 0,
        cost: productToEdit.cost || 0,
        active: productToEdit.active !== false
      })
    } else {
      setFormData({ name: '', sku: '', category: 'General', stock: 0, cost: 0, active: true })
    }
  }, [productToEdit, isOpen])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // 3. Objeto limpio para enviar a Supabase (evitando errores de columnas inexistentes)
      const dataToSend = {
        name: formData.name,
        sku: formData.sku,      // Obligatorio según tu error
        stock: formData.stock,
        cost: formData.cost,    // Asegúrate que en Supabase se llame 'cost' y no 'price'
        active: formData.active
      }

      let error;

      if (productToEdit) {
        // ACTUALIZAR
        const result = await supabase
          .from('products')
          .update(dataToSend)
          .eq('id', productToEdit.id)
        error = result.error
      } else {
        // CREAR
        const result = await supabase
          .from('products')
          .insert([dataToSend])
        error = result.error
      }
      
      if (error) throw error
      
      onSuccess() 
      onClose() 
    } catch (error: any) {
      console.error('Error de Supabase:', error)
      alert(`Error al guardar: ${error.message || 'Verifica los campos obligatorios'}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden border border-slate-100">
        
        {/* Header del Modal */}
        <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
          <h3 className="text-xl font-black text-slate-800 tracking-tight">
            {productToEdit ? 'Editar Producto' : 'Nuevo Producto'}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500 transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          
          {/* Nombre */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Nombre del producto</label>
            <input 
              required 
              type="text" 
              placeholder="Ej. Amoxicilina 250mg"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all" 
              value={formData.name} 
              onChange={(e) => setFormData({...formData, name: e.target.value})} 
            />
          </div>

          {/* SKU - El campo que faltaba */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Código SKU / Lote</label>
            <input 
              required 
              type="text" 
              placeholder="Ej. MED-001"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all" 
              value={formData.sku} 
              onChange={(e) => setFormData({...formData, sku: e.target.value})} 
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Stock */}
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Stock Inicial</label>
              <input 
                required 
                type="number" 
                min="0"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 outline-none transition-all"
                value={formData.stock} 
                onChange={(e) => {
                // Convertimos a número inmediatamente. 
                // Number() se encarga de eliminar los ceros a la izquierda.
                const val = Number(e.target.value);
                setFormData({...formData, stock: val});
                }}
              />
            </div>
            {/* Costo */}
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Precio Costo ($)</label>
              <input 
                required 
                type="number" 
                min="0" 
                step="0.01"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 outline-none transition-all"
                value={formData.cost} 
                onChange={(e) => {
                // Usamos parseFloat para permitir decimales, pero Number() para limpiar la entrada
                const val = e.target.value === '' ? 0 : Number(e.target.value);
                setFormData({...formData, cost: val});
                }}
              />
            </div>
          </div>

          {/* Botones de acción */}
          <div className="pt-6 flex flex-col gap-3">
            <button 
              type="submit" 
              disabled={loading} 
              className="w-full py-3 bg-primary text-white rounded-xl text-sm font-bold shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <span className="animate-spin border-2 border-white/30 border-t-white rounded-full size-4"></span>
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