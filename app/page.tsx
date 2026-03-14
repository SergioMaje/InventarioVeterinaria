'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Product, Category } from '@/lib/types'
import { useToast } from '@/components/ui/Toast'
import { useConfirmDialog } from '@/components/ui/ConfirmDialog'
import Sidebar from '@/components/Sidebar'
import InventoryStats from '@/components/InventoryStats'
import InventoryTable from '@/components/InventoryTable'
import ProductModal from '@/components/ProductModal'
import Categories from '@/components/Categories'
import SalesHistory from '@/components/SalesHistory'
import SalesPage from '@/components/SalesPage'
import ExpiringProducts from '@/components/ExpiringProducts'

export default function Home() {
  const toast = useToast()
  const { dialog: confirmDialog, confirm } = useConfirmDialog()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [categories, setCategories] = useState<Category[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [processingId, setProcessingId] = useState<string | null>(null)

  // 2. EXTRAEMOS LA FUNCIÓN PARA PODER REUTILIZARLA
  const fetchProducts = async () => {
    setLoading(true)
    try {
      // Ordenamos por id de forma descendente para que los nuevos salgan primero
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('active', true)
        .order('id', { ascending: false }) 
      
      if (error) throw error
      if (data) setProducts(data)
    } catch {
      // Error de red — la UI mantiene el estado anterior
    } finally {
      setLoading(false)
    }
  }

  // Función para eliminar productos (soft delete - marcar como inactivo)
  const handleDeleteProduct = (productId: string) => {
    confirm(
      {
        title: 'Eliminar producto',
        message: '¿Estás seguro de que deseas eliminar este producto? Esta acción no se puede deshacer.',
        confirmLabel: 'Eliminar',
        danger: true,
      },
      async () => {
        setProcessingId(productId)
        try {
          const { error } = await supabase
            .from('products')
            .update({ active: false })
            .eq('id', productId)

          if (error) throw error

          toast.success('Producto eliminado correctamente')
          await fetchProducts()
        } catch (err: any) {
          toast.error('Error al eliminar el producto: ' + (err?.message || 'Intenta nuevamente'))
        } finally {
          setProcessingId(null)
        }
      }
    )
  }

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true })
      
      if (error) throw error
      if (data) setCategories(data)
    } catch {
      // Error de red silencioso
    }
  }

  useEffect(() => {
    fetchProducts()
    fetchCategories()
  }, [])

  return (
    <div className="flex min-h-screen">
      {confirmDialog}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 ml-64 flex flex-col min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        {/* Header Premium */}
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-40 shadow-sm">
          <div className="flex items-center gap-4 flex-1">
            <h1 className="text-lg font-bold text-slate-800">Inventario Pegatos</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <button className="relative p-2 text-slate-500 hover:text-primary hover:bg-slate-100 rounded-lg transition">
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-1 right-1 size-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="h-6 w-px bg-slate-200"></div>
            <div className="flex items-center gap-2">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold leading-none text-slate-800">Dr. Montoya</p>
                <p className="text-[10px] text-slate-500 font-medium mt-0.5">Veterinaria</p>
              </div>
              <div className="size-9 rounded-lg bg-gradient-to-br from-blue-400 to-primary border-2 border-slate-200 overflow-hidden flex items-center justify-center text-white font-bold text-xs">
                DM
              </div>
            </div>
          </div>
        </header>

        <div className="p-6 flex-1 overflow-auto max-w-7xl">
          {/* Vista de Dashboard */}
          {activeTab === 'dashboard' && (
            <>
              <h2 className="text-2xl font-extrabold text-slate-900 mb-6">Dashboard</h2>
              <InventoryStats />
              <ExpiringProducts />
            </>
          )}

          {/* Vista de Productos */}
          {activeTab === 'productos' && (
            <>
              {/* Título y Botón */}
              <div className="flex items-end justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">Gestión de Productos</h2>
                  <p className="text-slate-500 text-sm mt-1">Busca, filtra y administra tu inventario</p>
                </div>
                
                {/* Botón para abrir modal */}
                <button 
                  onClick={() => {
                    setEditingProduct(null)
                    setIsModalOpen(true)
                  }}
                  className="flex items-center gap-2 px-5 py-2 bg-primary text-black rounded-lg text-sm font-bold shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all"
                >
                  <span className="material-symbols-outlined text-[18px]">add</span>
                  Añadir Producto
                </button>
              </div>

              {/* Búsqueda y Filtro por Categoría */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">search</span>
                  <input 
                    type="text"
                    placeholder="Buscar producto o SKU..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-white border border-slate-200 focus:ring-2 focus:ring-primary/20 focus:border-primary rounded-lg pl-10 pr-4 py-2.5 text-sm transition-all" 
                  />
                </div>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="bg-white border border-slate-200 focus:ring-2 focus:ring-primary/20 focus:border-primary rounded-lg px-4 py-2.5 text-sm transition-all"
                >
                  <option value="">Todas las categorías</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              
              {loading ? (
                 <div className="mt-8 text-center text-slate-500">Cargando datos...</div>
              ) : (
                 /* Tabla de productos */
                 <InventoryTable
                   products={products}
                   searchTerm={searchTerm}
                   selectedCategory={selectedCategory}
                   processingId={processingId}
                   onEdit={(product) => {
                     setEditingProduct(product)
                     setIsModalOpen(true)
                   }}
                   onDelete={handleDeleteProduct}
                 />
              )}
            </>
          )}

          {/* Vista de Categorías */}
          {activeTab === 'categorias' && (
            <Categories />
          )}

          {/* Vista de Venta */}
          {activeTab === 'vender' && (
            <SalesPage />
          )}

          {/* Vista de Historial de Ventas */}
          {activeTab === 'ventas' && (
            <SalesHistory />
          )}
        </div>
      </main>

      {/* 5. AÑADIMOS EL COMPONENTE MODAL AL FINAL */}
      <ProductModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={fetchProducts} // Cuando guarde con éxito, recargará la tabla
        productToEdit={editingProduct} 
      />
    </div>
  )
}