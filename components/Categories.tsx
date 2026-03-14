'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Category } from '@/lib/types'
import { useToast } from '@/components/ui/Toast'
import { useConfirmDialog } from '@/components/ui/ConfirmDialog'
import CategoriesTable from './CategoriesTable'
import CategoryModal from './CategoryModal'

export default function Categories() {
  const toast = useToast()
  const { dialog: confirmDialog, confirm } = useConfirmDialog()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)

  const fetchCategories = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true })

      if (error) throw error
      if (data) setCategories(data)
    } catch {
      toast.error('Error cargando categorías')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCategories()
  }, [])

  const handleDeleteCategory = (categoryId: string) => {
    confirm(
      {
        title: 'Eliminar categoría',
        message: '¿Estás seguro de que deseas eliminar esta categoría?',
        confirmLabel: 'Eliminar',
        danger: true,
      },
      async () => {
        try {
          setLoading(true)
          const { error } = await supabase
            .from('categories')
            .delete()
            .eq('id', categoryId)

          if (error) throw error

          toast.success('Categoría eliminada correctamente')
          await fetchCategories()
        } catch (err: any) {
          toast.error('Error al eliminar la categoría: ' + (err?.message || 'Intenta nuevamente'))
        } finally {
          setLoading(false)
        }
      }
    )
  }

  return (
    <div className="space-y-6">
      {confirmDialog}
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Gestión de Categorías</h2>
          <p className="text-slate-500 text-sm mt-1">Organiza tus productos por categorías</p>
        </div>
        
        <button 
          onClick={() => {
            setEditingCategory(null)
            setIsModalOpen(true)
          }}
          className="flex items-center gap-2 px-6 py-2.5 bg-primary text-black rounded-lg text-sm font-bold shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Nueva Categoría
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-white rounded-2xl p-8 text-center text-slate-500 shadow-sm border border-slate-200">Cargando categorías...</div>
      ) : (
        <CategoriesTable 
          categories={categories} 
          onEdit={(category) => {
            setEditingCategory(category)
            setIsModalOpen(true)
          }} 
          onDelete={handleDeleteCategory}
        />
      )}

      {/* Modal */}
      <CategoryModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={fetchCategories}
        categoryToEdit={editingCategory} 
      />
    </div>
  )
}
