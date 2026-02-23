'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Sidebar from '@/components/Sidebar'
import InventoryStats from '@/components/InventoryStats'
import InventoryTable from '@/components/InventoryTable'
import ProductModal from '@/components/ProductModal'  

export default function Home() {
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  
  // 1. NUEVOS ESTADOS PARA EL MODAL
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<any>(null)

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
    } catch (err) {
      console.error('Error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <main className="flex-1 ml-64 flex flex-col min-h-screen">
        {/* Header */}
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-40">
          <div className="relative w-full max-w-xl group">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">search</span>
            <input className="w-full bg-background-light border-none focus:ring-2 focus:ring-primary/20 rounded-xl pl-10 pr-4 py-2.5 text-sm" placeholder="Search products, batches..." type="text"/>
          </div>
          
          <div className="flex items-center gap-6">
            <button className="relative p-2 text-slate-500 hover:text-primary">
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-2 right-2 size-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="h-8 w-px bg-slate-200"></div>
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold leading-none">Dr. Indira Montoya</p>
                <p className="text-[10px] text-slate-500 font-medium mt-1">Médica Veterinaria</p>
              </div>
              <div className="size-10 rounded-full bg-slate-200 border-2 border-primary/10 overflow-hidden bg-cover" style={{backgroundImage: "url('https://ui-avatars.com/api/?name=Indira+Montoya&background=000080&color=fff')"}}></div>
            </div>
          </div>
        </header>

        <div className="p-8 flex-1">
          {/* Título y Botón */}
          <div className="flex items-end justify-between mb-8">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mb-1">
                <span>Administración</span>
                <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                <span className="text-primary">Descripción del Inventario</span>
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900">Administración de Inventario</h2>
            </div>
            
            {/* 3. CONECTAMOS EL BOTÓN PARA ABRIR EL MODAL */}
            <button 
              onClick={() => {
                setEditingProduct(null) // Nos aseguramos de que esté vacío para crear uno nuevo
                setIsModalOpen(true)
              }}
              className="flex items-center gap-2 px-6 py-2.5 bg-primary text-black rounded-xl text-sm font-bold shadow-lg hover:scale-[1.02] transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">add_box</span>
              Añadir Producto
            </button>
          </div>

          <InventoryStats />
          
          {loading ? (
             <div className="mt-8 text-center text-slate-500">Cargando datos...</div>
          ) : (
             /* 4. LE PASAMOS LA FUNCIÓN ONEDIT A LA TABLA */
             <InventoryTable 
               products={products} 
               onEdit={(product) => {
                 setEditingProduct(product) // Le pasamos los datos del producto a editar
                 setIsModalOpen(true)
               }} 
             />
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