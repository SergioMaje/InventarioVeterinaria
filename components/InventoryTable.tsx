// components/InventoryTable.tsx
import { Edit2, Trash2 } from 'lucide-react'

const categoryIcons: Record<string, string> = {
  medicines: '💊',
  food: '🍖',
  accessories: '✂️',
  vaccines: '💉',
  general: '📦',
}

function getStatusStyle(stock: number, minStock: number) {
  if (stock <= 0) return { label: 'Out of Stock', class: 'bg-red-100 text-red-600' }
  if (stock <= minStock) return { label: 'Low Stock', class: 'bg-orange-100 text-orange-500' }
  return { label: 'In Stock', class: 'bg-green-100 text-green-600' }
}

// 1. MODIFICACIÓN: Añadimos onEdit a las props del componente
export default function InventoryTable({ 
  products, 
  onEdit 
}: { 
  products: any[], 
  onEdit: (product: any) => void 
}) {
  const getCategoryIcon = (category: string) => {
    const key = (category || '').toLowerCase()
    return categoryIcons[key] || '📦'
  }

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="px-7 py-5 flex justify-between items-center border-b border-gray-50">
        <div className="flex items-center gap-4">
          <h3 className="text-base font-bold text-slate-800">Inventario</h3>
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest border border-gray-200 px-2 py-0.5 rounded-md">
            Todos los Artículos
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button className="px-4 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-bold">Table</button>
          <button className="px-4 py-1.5 text-gray-400 text-xs font-bold hover:bg-gray-100 rounded-lg transition">Grid</button>
          <button className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg transition ml-1">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="3" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/><line x1="15" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Table */}
      <table className="w-full text-left">
        <thead>
          <tr className="bg-gray-50/60 text-gray-400 text-[10px] uppercase tracking-widest font-black">
            <th className="px-7 py-4">Nombre del Producto</th>
            <th className="px-6 py-4">Categoría</th>
            <th className="px-6 py-4">Stock Disponible</th>
            <th className="px-6 py-4">Precio Unitario</th>
            <th className="px-6 py-4">Estado</th>
            <th className="px-6 py-4">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {products.map((item) => {
            const status = getStatusStyle(item.stock, item.min_stock || 5)
            const category = item.categories?.name || item.category || 'General'
            return (
              <tr key={item.id} className="hover:bg-gray-50/40 transition-colors group">
                {/* Product Name */}
                <td className="px-7 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center text-base shrink-0">
                      {getCategoryIcon(category)}
                    </div>
                    <div>
                      <p className="font-bold text-slate-700 text-sm leading-tight">{item.name}</p>
                      <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                        Batch #{String(item.id).slice(0, 5)}
                      </p>
                    </div>
                  </div>
                </td>

                {/* Category */}
                <td className="px-6 py-4">
                  <span className="bg-gray-100 text-gray-500 text-[11px] font-semibold px-3 py-1 rounded-lg">
                    {category}
                  </span>
                </td>

                {/* Stock */}
                <td className="px-6 py-4">
                  <span className={`font-bold text-sm ${item.stock <= (item.min_stock || 5) ? 'text-orange-500' : 'text-slate-700'}`}>
                    {String(item.stock).padStart(2, '0')} Units
                  </span>
                </td>

                {/* Price */}
                <td className="px-6 py-4 font-bold text-sm text-slate-700">
                  ${Number(item.price || item.cost || 0).toFixed(2)}
                </td>

                {/* Status */}
                <td className="px-6 py-4">
                  <span className={`text-[10px] px-3 py-1.5 rounded-full font-black uppercase tracking-wide ${status.class}`}>
                    • {status.label}
                  </span>
                </td>

                {/* Actions */}
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {/* 2. MODIFICACIÓN: Conectamos el evento onClick al botón de editar */}
                    <button 
                      onClick={() => onEdit(item)} 
                      className="p-1.5 text-blue-400 hover:bg-blue-50 rounded-lg transition"
                    >
                      <Edit2 size={14} />
                    </button>
                    
                    <button className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {/* Pagination */}
      <div className="px-7 py-5 flex justify-between items-center border-t border-gray-50">
        <p className="text-xs text-gray-400 font-medium">
          Showing 1 to {Math.min(products.length, 10)} of {products.length.toLocaleString()} results
        </p>
        <div className="flex items-center gap-1">
          {[1, 2, 3].map(page => (
            <button
              key={page}
              className={`w-8 h-8 rounded-lg text-xs font-bold transition ${
                page === 1 ? 'bg-[#000080] text-white' : 'text-gray-400 hover:bg-gray-100'
              }`}
            >
              {page}
            </button>
          ))}
          <span className="text-gray-300 text-xs px-1">...</span>
          <button className="w-8 h-8 rounded-lg text-xs font-bold text-gray-400 hover:bg-gray-100 transition">
            124
          </button>
          <button className="w-8 h-8 rounded-lg text-xs font-bold text-gray-400 hover:bg-gray-100 transition">›</button>
        </div>
      </div>
    </div>
  )
}