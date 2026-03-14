'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Category } from '@/lib/types'
import { useToast } from '@/components/ui/Toast'

interface CategoryModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  categoryToEdit?: Category | null
}

export default function CategoryModal({ isOpen, onClose, onSuccess, categoryToEdit }: CategoryModalProps) {
  const toast = useToast()
  const [loading, setLoading] = useState(false)
  
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  })

  useEffect(() => {
    if (categoryToEdit) {
      setFormData({
        name: categoryToEdit.name || '',
        description: categoryToEdit.description || ''
      })
    } else {
      setFormData({ name: '', description: '' })
    }
  }, [categoryToEdit, isOpen])

  if (!isOpen) return null

  const validate = (): string | null => {
    const name = formData.name.trim()
    const description = formData.description.trim()

    if (!name) return 'El nombre de la categoría es requerido'
    if (name.length < 2) return 'El nombre debe tener al menos 2 caracteres'
    if (name.length > 100) return 'El nombre no puede superar los 100 caracteres'
    if (description.length > 300) return 'La descripción no puede superar los 300 caracteres'

    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const validationError = validate()
    if (validationError) {
      toast.warning(validationError)
      setLoading(false)
      return
    }

    try {
      const dataToSend = {
        name: formData.name.trim(),
        description: formData.description.trim()
      }

      let error;

      if (categoryToEdit) {
        // ACTUALIZAR
        const result = await supabase
          .from('categories')
          .update(dataToSend)
          .eq('id', categoryToEdit.id)
        error = result.error
      } else {
        // CREAR
        const result = await supabase
          .from('categories')
          .insert([dataToSend])
        error = result.error
      }
      
      if (error) throw error
      
      onSuccess() 
      onClose() 
    } catch (error: any) {
      toast.error(`Error al guardar: ${error.message || 'Verifica los campos e intenta de nuevo'}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
        
        {/* Header del Modal */}
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-slate-50 to-emerald-50">
          <h3 className="text-xl font-black text-slate-800 tracking-tight">
            {categoryToEdit ? '✏️ Editar Categoría' : '➕ Nueva Categoría'}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500 transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          
          {/* Nombre */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Nombre de la categoría</label>
            <input 
              required 
              type="text" 
              placeholder="Ej. Medicamentos, Alimentos..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all" 
              maxLength={100}
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
            />
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Descripción (opcional)</label>
            <textarea 
              placeholder="Descripción breve de la categoría..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all resize-none h-24" 
              maxLength={300}
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
            />
          </div>

          {/* Botones de acción */}
          <div className="pt-6 flex flex-col gap-3">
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
              {categoryToEdit ? 'Actualizar' : 'Crear Categoría'}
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
