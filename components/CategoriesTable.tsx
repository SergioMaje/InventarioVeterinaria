import { Edit2, Trash2 } from 'lucide-react'
import type { Category } from '@/lib/types'

export default function CategoriesTable({
  categories,
  onEdit,
  onDelete
}: {
  categories: Category[],
  onEdit: (category: Category) => void,
  onDelete: (categoryId: string) => void
}) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 flex justify-between items-center border-b border-slate-100 bg-gradient-to-r from-slate-50 to-slate-100">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-bold text-slate-800">Categorías</h3>
          <span className="text-[9px] font-black text-slate-500 uppercase tracking-wider border border-slate-300 px-2 py-0.5 rounded bg-white">
            {categories.length} Items
          </span>
        </div>
      </div>

      {/* Table */}
      <table className="w-full text-left">
        <thead>
          <tr className="bg-slate-50 text-slate-600 text-[10px] uppercase tracking-widest font-black border-b border-slate-100">
            <th className="px-5 py-2.5">Nombre</th>
            <th className="px-5 py-2.5">Descripción</th>
            <th className="px-5 py-2.5 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {categories.length === 0 ? (
            <tr>
              <td colSpan={3} className="px-5 py-4 text-center text-slate-400 text-sm">
                No hay categorías
              </td>
            </tr>
          ) : (
            categories.map((category) => (
              <tr key={category.id} className="hover:bg-slate-50/60 transition-colors group">
                <td className="px-5 py-2.5">
                  <p className="font-bold text-slate-700 text-xs">{category.name}</p>
                </td>

                <td className="px-5 py-2.5">
                  <p className="text-[10px] text-slate-500">
                    {category.description ? category.description.substring(0, 30) + (category.description.length > 30 ? '...' : '') : '-'}
                  </p>
                </td>

                <td className="px-5 py-2.5 text-right">
                  <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => onEdit(category)} 
                      className="p-1 text-blue-500 hover:bg-blue-100 rounded transition duration-200"
                      title="Editar categoría"
                    >
                      <Edit2 size={14} />
                    </button>
                    
                    <button 
                      onClick={() => onDelete(category.id)}
                      className="p-1 text-red-500 hover:bg-red-100 rounded transition duration-200"
                      title="Eliminar categoría"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
