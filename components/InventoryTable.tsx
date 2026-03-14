import { Edit2, Trash2, AlertCircle, Loader2 } from 'lucide-react'
import { formatCOP, getDaysToExpiration, getExpirationStatus, formatDate, getCategoryIcon } from '@/lib/utils'
import type { Product } from '@/lib/types'

function getStatusStyle(stock: number, minStock: number) {
  if (stock <= 0) return { label: 'Sin stock', class: 'bg-red-100 text-red-600' }
  if (stock <= minStock) return { label: 'Stock bajo', class: 'bg-orange-100 text-orange-500' }
  return { label: 'En stock', class: 'bg-green-100 text-green-600' }
}

const EXPIRATION_COLOR: Record<string, string> = {
  expired:         'text-red-600',
  'expiring-today':'text-red-600',
  'expiring-soon': 'text-orange-600',
  'expiring-month':'text-yellow-600',
  good:            'text-green-600',
  none:            'text-slate-400',
}

export default function InventoryTable({
  products,
  onEdit,
  onDelete,
  searchTerm = '',
  selectedCategory = '',
  processingId = null,
}: {
  products: Product[],
  onEdit: (product: Product) => void,
  onDelete: (productId: string) => void,
  searchTerm?: string,
  selectedCategory?: string,
  processingId?: string | null,
}) {

  const filteredProducts = products.filter(product => {
    const matchesSearch = 
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesCategory = !selectedCategory || 
      product.category_id === selectedCategory ||
      product.category === selectedCategory
    
    return matchesSearch && matchesCategory
  })

  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 flex justify-between items-center border-b border-slate-100 bg-gradient-to-r from-slate-50 to-slate-100">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-bold text-slate-800">Inventario</h3>
          <span className="text-[9px] font-black text-slate-500 uppercase tracking-wider border border-slate-300 px-2 py-0.5 rounded bg-white">
            {products.length} Items
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button className="px-3 py-1 bg-slate-800 text-white rounded text-xs font-bold hover:bg-slate-900 transition">Tabla</button>
          <button className="px-3 py-1 text-slate-500 text-xs font-bold hover:bg-slate-100 rounded transition">Grid</button>
        </div>
      </div>

      {/* Table */}
      <table className="w-full text-left">
        <thead>
          <tr className="bg-slate-50 text-slate-600 text-[10px] uppercase tracking-widest font-black border-b border-slate-100">
            <th className="px-5 py-2.5 text-left">Producto</th>
            <th className="px-5 py-2.5 text-center">Categ.</th>
            <th className="px-5 py-2.5 text-right">Stock</th>
            <th className="px-5 py-2.5 text-right">Precio</th>
            <th className="px-5 py-2.5 text-center">Vencimiento</th>
            <th className="px-5 py-2.5 text-center">Estado</th>
            <th className="px-5 py-2.5 text-center">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filteredProducts.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-5 py-4 text-center text-slate-400 text-sm">
                No hay productos que coincidan con tu búsqueda
              </td>
            </tr>
          ) : (
            filteredProducts.map((item) => {
            const status = getStatusStyle(item.stock, item.min_stock || 5)
            const category = item.categories?.name || item.category || 'General'
            const daysToExpire = getDaysToExpiration(item.expiration_date)
            const expirationStatus = getExpirationStatus(daysToExpire)
            
            return (
              <tr key={item.id} className="hover:bg-slate-50/60 transition-colors group">
                {/* Product Name */}
                <td className="px-5 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-sm shrink-0 border border-blue-200">
                      {getCategoryIcon(category)}
                    </div>
                    <div>
                      <p className="font-bold text-slate-700 text-xs">{item.name}</p>
                      <p className="text-[10px] text-slate-400 font-medium">
                        {item.sku}
                      </p>
                    </div>
                  </div>
                </td>

                {/* Category */}
                <td className="px-5 py-2.5 text-center">
                  <span className="inline-block bg-slate-100 text-slate-600 text-[10px] font-semibold px-2 py-1 rounded border border-slate-200">
                    {category}
                  </span>
                </td>

                {/* Stock */}
                <td className="px-5 py-2.5 text-right">
                  <span className={`font-bold text-xs ${item.stock <= (item.min_stock || 5) ? 'text-orange-600' : 'text-emerald-600'}`}>
                    {item.stock}
                  </span>
                </td>

                {/* Price */}
                <td className="px-5 py-2.5 font-bold text-xs text-slate-700 text-right">
                  {formatCOP(Number(item.price || item.cost || 0))}
                </td>

                {/* Expiration */}
                <td className="px-5 py-2.5 text-center">
                  {item.expiration_date ? (
                    <div className="flex items-center justify-center gap-1">
                      {expirationStatus.status !== 'good' && expirationStatus.status !== 'none' && (
                        <AlertCircle size={12} className={EXPIRATION_COLOR[expirationStatus.status] ?? 'text-slate-400'} />
                      )}
                      <div>
                        <p className="text-[9px] font-semibold text-slate-700">
                          {formatDate(item.expiration_date)}
                        </p>
                        {daysToExpire !== null && (
                          <p className={`text-[8px] font-bold ${EXPIRATION_COLOR[expirationStatus.status] ?? 'text-slate-400'}`}>
                            {daysToExpire < 0 ? `Vencido hace ${Math.abs(daysToExpire)}d` : `${daysToExpire}d`}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <span className="text-[9px] text-slate-400">N/A</span>
                  )}
                </td>

                {/* Status */}
                <td className="px-5 py-2.5 text-center">
                  <span className={`text-[9px] px-2 py-1 rounded-full font-black uppercase inline-block ${status.class}`}>
                    {status.label}
                  </span>
                </td>

                {/* Actions */}
                <td className="px-5 py-2.5 text-center">
                  {processingId === item.id ? (
                    <div className="flex items-center justify-center">
                      <Loader2 size={14} className="animate-spin text-slate-400" />
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => onEdit(item)}
                        disabled={processingId !== null}
                        className="p-1 text-blue-500 hover:bg-blue-100 rounded transition duration-200 disabled:opacity-40"
                        title="Editar producto"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => onDelete(item.id)}
                        disabled={processingId !== null}
                        className="p-1 text-red-500 hover:bg-red-100 rounded transition duration-200 disabled:opacity-40"
                        title="Eliminar producto"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            )
          })
          )}
        </tbody>
      </table>

      {/* Footer */}
      <div className="px-5 py-2.5 border-t border-slate-100 bg-slate-50">
        <p className="text-[10px] text-slate-500 font-medium">
          {filteredProducts.length} de {products.length} productos
        </p>
      </div>
    </div>
  )
}