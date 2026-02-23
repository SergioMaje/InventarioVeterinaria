'use client'

import React, { useState, useEffect } from 'react'
import { Package, ShoppingCart, TrendingUp, AlertTriangle, Plus, Search, Edit2, Trash2, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'

// --- Interfaces ---
interface Product {
  id: string
  name: string
  description: string
  sku: string
  category_id: string
  price: number
  cost: number
  stock: number
  min_stock: number
  created_at: string
  categories?: {
    name: string
  }
}

interface Category {
  id: string
  name: string
  description: string
}

interface CartItem extends Product {
  quantity: number
}

const InventoryApp = () => {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [modalType, setModalType] = useState('')
  const [currentItem, setCurrentItem] = useState<any>(null)
  const [cart, setCart] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadInitialData()
  }, [])

  const loadInitialData = async () => {
    setLoading(true)
    await Promise.all([loadProducts(), loadCategories()])
    setLoading(false)
  }

  const loadProducts = async () => {
    console.log("🔄 Intentando cargar productos..."); // 1. Veremos si la función arranca
    
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        categories (
          name
        )
      `)
      .order('name', { ascending: true });

    if (error) {
      // 2. Si Supabase se queja, esto nos dirá por qué (rojo en consola)
      console.error("🔴 ERROR DE SUPABASE:", error);
      alert("Error cargando: " + error.message);
    } else {
      // 3. Si no hay error, veremos cuántos datos llegaron
      console.log("✅ Datos recibidos:", data); 
      setProducts(data || []);
    }
  }

  const loadCategories = async () => {
    const { data } = await supabase.from('categories').select('*').order('name', { ascending: true })
    if (data) setCategories(data)
  }

  

  // --- Lógica de Negocio ---
  const stats = {
    totalProducts: products.length,
    totalStock: products.reduce((sum, p) => sum + (p.stock || 0), 0),
    lowStock: products.filter(p => p.stock <= p.min_stock).length,
    totalValue: products.reduce((sum, p) => sum + (p.stock * p.price), 0)
  }

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleSaveProduct = async (formData: any) => {
    const { error } = currentItem 
      ? await supabase.from('products').update(formData).eq('id', currentItem.id)
      : await supabase.from('products').insert([formData])
    
    if (error) alert('Error: ' + error.message)
    else {
      loadProducts()
      closeModal()
    }
  }

  const handleSaveCategory = async (formData: any) => {
    const { error } = currentItem 
      ? await supabase.from('categories').update(formData).eq('id', currentItem.id)
      : await supabase.from('categories').insert([formData])
    
    if (error) alert('Error: ' + error.message)
    else {
      loadCategories()
      closeModal()
    }
  }

  // --- Carrito y Ventas ---
  const addToCart = (product: Product) => {

    if(product.stock <= 0){
      alert('Este producto está totalmente agotado');
      return;
    }

    const existing = cart.find(item => item.id === product.id)
    if (existing) {
      if (existing.quantity >= product.stock) return alert('No hay más stock disponible')
      setCart(cart.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item))
    } else {
      setCart([...cart, { ...product, quantity: 1 }])
    }
  }

  const processSale = async () => {
    if (cart.length === 0) return

    setLoading(true);
    try {
      const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
      
      const { data: sale, error: saleError } = await supabase
        .from('sales').insert([{ total }]).select().single()
       
      if (saleError) throw saleError

      const saleItems = cart.map(item => ({   
         sale_id: sale.id,
         product_id: item.id,
         product_name: item.name,
         quantity: Number(item.quantity),
        price: Number(item.price), // Usamos price porque así está en tu SQL: price DECIMAL(12,2)
      subtotal: Number(item.price * item.quantity)
}));

console.log("Enviando a Supabase:", saleItems); // Esto te permitirá ver en la consola si los datos están bien

const { error: itemsError } = await supabase
  .from('sale_items')
  .insert(saleItems);
      if (itemsError) throw itemsError
      // Actualizar stock de productos
      setCart([])
      await loadProducts()
      alert('Venta realizada con éxito. El stock se actualizó automáticamente.')
      setActiveTab('dashboard')
    } catch (error: any) {
      alert('Error en la venta: ' + error.message)
    } finally{
      setLoading(false);
    }
  }

  const openModal = (type: string, item: any = null) => {
    setModalType(type); setCurrentItem(item); setShowModal(true)
  }
  const closeModal = () => { setShowModal(false); setCurrentItem(null) }

  if (loading) return <div className="flex h-screen items-center justify-center">Cargando Sistema...</div>

  return (
    <div className="min-h-screen bg-gray-50 pb-10">
      <header className="bg-white border-b p-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold text-blue-700">Inventario Pegatos</h1>
          <nav className="flex space-x-4">
            {['dashboard', 'productos', 'ventas', 'categorias'].map(tab => (
              <button 
                key={tab} 
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-2 rounded-md capitalize ${activeTab === tab ? 'bg-blue-100 text-blue-700 font-bold' : 'text-gray-500'}`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 mt-6">
        {/* DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <StatCard title="Total Variedad" value={stats.totalProducts} icon={<Package />} color="blue" />
              <StatCard title="Stock Total" value={stats.totalStock} icon={<TrendingUp />} color="green" />
              <StatCard title="Stock Bajo" value={stats.lowStock} icon={<AlertTriangle />} color="red" />
              <StatCard title="Valor Plantel" value={`$${stats.totalValue.toLocaleString()}`} icon={<ShoppingCart />} color="purple" />
            </div>
            {stats.lowStock > 0 && (
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <h3 className="text-red-800 font-bold flex items-center gap-2 mb-3"><AlertTriangle size={20}/> Crítico: Reponer Inventario</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                   {products.filter(p => p.stock <= p.min_stock).map(p => (
                     <div key={p.id} className="bg-white p-2 rounded shadow-sm flex justify-between">
                       <span>{p.name}</span>
                       <span className="font-bold text-red-600">{p.stock} left</span>
                     </div>
                   ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* PRODUCTOS */}
        {activeTab === 'productos' && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b flex justify-between items-center">
              <div className="relative w-64">
                <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                <input 
                  type="text" placeholder="Buscar..." 
                  className="pl-10 pr-4 py-2 border rounded-md w-full"
                  value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <button onClick={() => openModal('product')} className="bg-blue-600 text-white px-4 py-2 rounded-md flex items-center gap-2">
                <Plus size={18}/> Nuevo Producto
              </button>
            </div>
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="p-4 text-left">Nombre / SKU</th>
                  <th className="p-4 text-center">Stock</th>
                  <th className="p-4 text-right">Precio</th>
                  <th className="p-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y text-gray-700">
                {filteredProducts.map(p => {
                  const itemCarrito = cart.find(item => item.id === p.id);
                  const cantidadEnCarrito = itemCarrito ? itemCarrito.quantity : 0;
                  // Se calcula el stock disponible restando la cantidad en el carrito
                  const stockDisponible = p.stock - cantidadEnCarrito;
                  return (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="p-4">
                      <div className="font-bold">{p.name}</div>
                      {/*mostramos la categoría con un estilo sutil */}
                      <div className="text-xs font-medium text-blue-600 uppercase tracking-wider">{p.categories?.name || 'Sin categoría'}</div>
                      <div className="text-xs text-gray-400">{p.sku}</div>
                    </td>
                    <td className="p-4 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold ${stockDisponible <= p.min_stock ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                        {stockDisponible}
                      </span>
                    </td>
                    <td className="p-4 text-right">${p.price.toLocaleString()}</td>
                    <td className="p-4 text-center flex justify-center gap-3">
                      <button onClick={() => openModal('product', p)} className="text-blue-500"><Edit2 size={18}/></button>
                      <button onClick={async () => { if(confirm('¿Eliminar?')) await supabase.from('products').delete().eq('id', p.id); loadProducts(); }} className="text-red-400"><Trash2 size={18}/></button>
                    </td>
                  </tr>
                )})}
              </tbody>
            </table>
          </div>
        )}

        {/* VENTAS */}
        {activeTab === 'ventas' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-xl font-bold">Catálogo de Venta</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredProducts.filter(p => p.stock > 0).map(p => (
                  <div key={p.id} className="bg-white p-4 rounded-lg shadow-sm border flex justify-between items-center">
                    <div>
                      <p className="font-bold">{p.name}</p>
                      <p className="text-blue-600 font-bold">${p.price}</p>
                    </div>
                    <button onClick={() => addToCart(p)} className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700"><Plus/></button>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-md h-fit sticky top-4">
              <h3 className="text-xl font-bold border-b pb-2 mb-4">Carrito de Compra</h3>
              {cart.map(item => (
                <div key={item.id} className="flex justify-between items-center mb-3">
                  <span className="text-sm w-24 truncate">{item.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="bg-gray-100 px-2 rounded">{item.quantity}</span>
                  </div>
                  <span className="font-bold">${(item.price * item.quantity).toFixed(2)}</span>
                  <button onClick={() => setCart(cart.filter(i => i.id !== item.id))} className="text-red-400"><X size={16}/></button>
                </div>
              ))}
              <div className="border-t mt-4 pt-4">
                <div className="flex justify-between text-xl font-bold mb-4">
                  <span>Total:</span>
                  <span>${cart.reduce((s, i) => s + (i.price * i.quantity), 0).toFixed(2)}</span>
                </div>
                <button onClick={processSale} className="w-full bg-green-600 text-white py-3 rounded-lg font-bold">Completar Venta</button>
              </div>
            </div>
          </div>
        )}

        {/* CATEGORÍAS */}
        {activeTab === 'categorias' && (
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             <button onClick={() => openModal('category')} className="border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center text-gray-400 hover:border-blue-400 hover:text-blue-400 transition-all">
               <Plus size={40}/>
               <span className="font-bold">Nueva Categoría</span>
             </button>
             {categories.map(c => (
               <div key={c.id} className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex justify-between items-start">
                 <div>
                   <h4 className="font-bold text-lg">{c.name}</h4>
                   <p className="text-gray-500 text-sm">{c.description || 'Sin descripción'}</p>
                 </div>
                 <button onClick={() => openModal('category', c)} className="text-blue-500"><Edit2 size={16}/></button>
               </div>
             ))}
           </div>
        )}
      </main>

      {showModal && (
        <Modal 
          type={modalType} item={currentItem} categories={categories} 
          onClose={closeModal} onSave={modalType === 'category' ? handleSaveCategory : handleSaveProduct} 
        />
      )}
    </div>
  )
}

// --- Componentes Auxiliares ---

const StatCard = ({ title, value, icon, color }: any) => (
  <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
    <div className={`p-3 rounded-lg bg-${color}-100 text-${color}-600`}>{icon}</div>
    <div>
      <p className="text-sm text-gray-500 font-medium">{title}</p>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
    </div>
  </div>
)

const Modal = ({ type, item, categories, onClose, onSave }: any) => {
  const [formData, setFormData] = useState(item || { name: '', sku: '', price: '', stock: '', min_stock: 5, category_id: '' })

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl">
        <h2 className="text-xl font-bold mb-6 text-gray-800">{item ? 'Editar' : 'Crear'} {type === 'category' ? 'Categoría' : 'Producto'}</h2>
        <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }} className="space-y-4">
          <input 
            className="w-full border p-3 rounded-lg" placeholder="Nombre" required
            value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}
          />
          {type === 'product' && (
            <>
              <input className="w-full border p-3 rounded-lg" placeholder="SKU" required value={formData.sku} onChange={e => setFormData({...formData, sku: e.target.value})} />
              <div className="grid grid-cols-2 gap-3">
                <input className="border p-3 rounded-lg" type="number" placeholder="Precio" required value={formData.price} onChange={e => setFormData({...formData, price: Number(e.target.value)})} />
                <input className="border p-3 rounded-lg" type="number" placeholder="Stock" required value={formData.stock} onChange={e => setFormData({...formData, stock: Number(e.target.value)})} />
              </div>
              <select className="w-full border p-3 rounded-lg" value={formData.category_id} onChange={e => setFormData({...formData, category_id: e.target.value})}>
                <option value="">Seleccionar Categoría</option>
                {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </>
          )}
          {type === 'category' && (
             <textarea className="w-full border p-3 rounded-lg" placeholder="Descripción" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
          )}
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 py-3 text-gray-500 font-bold">Cancelar</button>
            <button type="submit" className="flex-1 py-3 bg-blue-600 text-white rounded-lg font-bold">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default InventoryApp