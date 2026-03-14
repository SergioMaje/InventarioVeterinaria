'use client'

import React, { useState, useEffect } from 'react'
import { Package, ShoppingCart, TrendingUp, AlertTriangle, Plus, Search, Edit2, Trash2, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { isMedicineOrFoodCategory } from '@/lib/utils'
import type { Product, Category } from '@/lib/types'
import { useToast } from '@/components/ui/Toast'
import { useConfirmDialog } from '@/components/ui/ConfirmDialog'

interface CartItem extends Product {
  quantity: number
}

const InventoryApp = () => {
  const toast = useToast()
  const { dialog: confirmDialog, confirm } = useConfirmDialog()
  const [activeTab, setActiveTab] = useState('dashboard')
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [modalType, setModalType] = useState('')
  const [currentItem, setCurrentItem] = useState<Product | Category | null>(null)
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
    const { data, error } = await supabase
      .from('products')
      .select(`
        id,
        name,
        description,
        sku,
        category_id,
        price,
        cost,
        stock,
        min_stock,
        expiration_date,
        active,
        created_at,
        categories (
          name
        )
      `)
      .order('name', { ascending: true });

    if (error) {
      toast.error('Error cargando productos')
    } else {
      setProducts(data || [])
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

  const handleSaveProduct = async (formData: Partial<Product>) => {
    try {
      // Validar que la categoría esté seleccionada
      if (!formData.category_id || formData.category_id === '') {
        toast.warning('Debe seleccionar una categoría')
        return
      }

      const selectedCat = categories.find(c => c.id === formData.category_id)
      const isMedicineOrFood = isMedicineOrFoodCategory(selectedCat?.name)

      if (isMedicineOrFood && (!formData.expiration_date || formData.expiration_date === '')) {
        toast.warning('La fecha de vencimiento es obligatoria para medicina y alimento')
        return
      }

      const dataToSave = {
        name: formData.name,
        sku: formData.sku,
        price: Number(formData.price),
        cost: Number(formData.cost) || 0,
        stock: Number(formData.stock),
        min_stock: Number(formData.min_stock) || 5,
        category_id: formData.category_id,
        expiration_date: formData.expiration_date || null,
        active: true
      }

      const { error } = currentItem
        ? await supabase.from('products').update(dataToSave).eq('id', currentItem.id)
        : await supabase.from('products').insert([dataToSave])

      if (error) {
        toast.error('Error al guardar: ' + error.message)
      } else {
        await loadProducts()
        closeModal()
      }
    } catch (err: any) {
      toast.error('Error al guardar: ' + err.message)
    }
  }

  const handleSaveCategory = async (formData: Partial<Category>) => {
    const { error } = currentItem
      ? await supabase.from('categories').update(formData).eq('id', currentItem.id)
      : await supabase.from('categories').insert([formData])

    if (error) toast.error('Error: ' + error.message)
    else {
      loadCategories()
      closeModal()
    }
  }

  // --- Carrito y Ventas ---
  const addToCart = (product: Product) => {

    if (product.stock <= 0) {
      toast.warning('Este producto está totalmente agotado')
      return
    }

    const existing = cart.find(item => item.id === product.id)
    if (existing) {
      if (existing.quantity >= product.stock) { toast.warning('No hay más stock disponible'); return }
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
      
      // 1. Crear la venta
      const { data: sale, error: saleError } = await supabase
        .from('sales').insert([{ total, status: 'completed' }]).select().single()

      if (saleError) throw saleError

      // 2. Crear items de la venta
      const saleItems = cart.map(item => ({
        sale_id: sale.id,
        product_id: item.id,
        product_name: item.name,
        product_sku: item.sku,
        quantity: Number(item.quantity),
        unit_price: Number(item.price),
        subtotal: Number(item.price * item.quantity),
        category: Array.isArray(item.categories) ? item.categories[0]?.name : item.categories?.name || 'general'
      }))

      const { error: itemsError } = await supabase.from('sale_items').insert(saleItems)
      if (itemsError) throw itemsError

      // 3. Actualizar stock de cada producto
      for (const cartItem of cart) {
        const product = products.find(p => p.id === cartItem.id)
        const newStock = (product?.stock || 0) - cartItem.quantity

        if (newStock <= 0) {
          const { error: updateError } = await supabase
            .from('products')
            .update({ stock: 0, active: false })
            .eq('id', cartItem.id)
          if (updateError) throw updateError
        } else {
          const { error: updateError } = await supabase
            .from('products')
            .update({ stock: newStock })
            .eq('id', cartItem.id)
          if (updateError) throw updateError
        }
      }

      setCart([])
      await loadProducts()
      toast.success(`Venta realizada exitosamente por $${total.toLocaleString()}`)
      setActiveTab('dashboard')
    } catch (error: any) {
      toast.error('Error en la venta: ' + error.message)
    } finally {
      setLoading(false);
    }
  }

  const openModal = (type: string, item: Product | Category | null = null) => {
    setModalType(type); setCurrentItem(item); setShowModal(true)
  }
  const closeModal = () => { setShowModal(false); setCurrentItem(null) }

  if (loading) return <div className="flex h-screen items-center justify-center">Cargando Sistema...</div>

  return (
    <div className="min-h-screen bg-gray-50 pb-10">
      {confirmDialog}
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
                  const stockDisponible = p.stock - cantidadEnCarrito;
                  
                  // Calcular días para vencer
                  let daysToExpire = null;
                  let expirationStatus = null;
                  if (p.expiration_date) {
                    const expDate = new Date(p.expiration_date);
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const diffTime = expDate.getTime() - today.getTime();
                    daysToExpire = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    
                    if (daysToExpire < 0) expirationStatus = '🔴 VENCIDO';
                    else if (daysToExpire === 0) expirationStatus = '🔴 HOY';
                    else if (daysToExpire <= 15) expirationStatus = '🟠 PRONTO';
                    else if (daysToExpire <= 30) expirationStatus = '🟡 PRÓXIMO';
                    else expirationStatus = '✅ OK';
                  }
                  
                  return (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="p-4">
                      <div className="font-bold">{p.name}</div>
                      <div className="text-xs font-medium text-blue-600 uppercase tracking-wider">
                        {Array.isArray(p.categories) ? p.categories[0]?.name : p.categories?.name || 'Sin categoría'}
                      </div>
                      <div className="text-xs text-gray-400">{p.sku}</div>
                      {p.expiration_date && (
                        <div className="text-xs font-semibold mt-1">
                          {expirationStatus} {new Date(p.expiration_date).toLocaleDateString('es-CO')}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold ${stockDisponible <= p.min_stock ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                        {stockDisponible}
                      </span>
                    </td>
                    <td className="p-4 text-right">${p.price.toLocaleString()}</td>
                    <td className="p-4 text-center flex justify-center gap-3">
                      <button onClick={() => openModal('product', p)} className="text-blue-500 hover:text-blue-700"><Edit2 size={18}/></button>
                      <button onClick={() => confirm({ title: 'Eliminar producto', message: `¿Eliminar "${p.name}"?`, confirmLabel: 'Eliminar', danger: true }, async () => { const { error } = await supabase.from('products').update({ active: false }).eq('id', p.id); if (error) toast.error('Error: ' + error.message); else await loadProducts(); })} className="text-red-400 hover:text-red-600"><Trash2 size={18}/></button>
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

const colorClasses: Record<string, string> = {
  blue: 'bg-blue-100 text-blue-600',
  green: 'bg-green-100 text-green-600',
  red: 'bg-red-100 text-red-600',
  purple: 'bg-purple-100 text-purple-600'
}

interface StatCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  color: string
}

const StatCard = ({ title, value, icon, color }: StatCardProps) => (
  <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
    <div className={`p-3 rounded-lg ${colorClasses[color]}`}>{icon}</div>
    <div>
      <p className="text-sm text-gray-500 font-medium">{title}</p>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
    </div>
  </div>
)

interface ModalProps {
  type: string
  item: Product | Category | null
  categories: Category[]
  onClose: () => void
  onSave: (data: Partial<Product> | Partial<Category>) => void
}

const Modal = ({ type, item, categories, onClose, onSave }: ModalProps) => {
  const toast = useToast()
  const [formData, setFormData] = useState({
    name: item?.name || '',
    sku: item?.sku || '',
    price: item?.price || '',
    cost: item?.cost || '',
    stock: item?.stock || '',
    min_stock: item?.min_stock || 5,
    category_id: item?.category_id || '',
    expiration_date: item?.expiration_date || '',
    description: item?.description || ''
  })

  const selectedCategory = categories.find((c) => c.id === formData.category_id)
  const isMedicineOrFood = isMedicineOrFoodCategory(selectedCategory?.name)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Validar categoría obligatoria
    if (type === 'product' && (!formData.category_id || formData.category_id === '')) {
      toast.warning('Debe seleccionar una categoría')
      return
    }

    if (type === 'product' && isMedicineOrFood && (!formData.expiration_date || formData.expiration_date === '')) {
      toast.warning('La fecha de vencimiento es obligatoria para medicina y alimento')
      return
    }

    onSave(formData)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-6 text-gray-800">
          {item ? '✏️ Editar' : '➕ Crear'} {type === 'category' ? 'Categoría' : 'Producto'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nombre */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Nombre *</label>
            <input 
              className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
              placeholder="Ej. Amoxicilina 500mg" 
              required
              value={formData.name} 
              onChange={e => setFormData({...formData, name: e.target.value})}
            />
          </div>

          {type === 'product' && (
            <>
              {/* SKU */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">SKU *</label>
                <input 
                  className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                  placeholder="Ej. MED-001" 
                  required 
                  value={formData.sku} 
                  onChange={e => setFormData({...formData, sku: e.target.value})} 
                />
              </div>

              {/* Categoría - OBLIGATORIA */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Categoría * <span className="text-red-600">(Obligatoria)</span>
                </label>
                <select 
                  className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  value={formData.category_id} 
                  onChange={e => setFormData({...formData, category_id: e.target.value})}
                  required
                >
                  <option value="">-- Seleccionar categoría --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Fecha de Vencimiento - CONDICIONAL */}
              {isMedicineOrFood && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    📅 Fecha de Vencimiento * <span className="text-red-600">(Obligatoria para {selectedCategory?.name})</span>
                  </label>
                  <input 
                    type="date"
                    className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-yellow-50"
                    value={formData.expiration_date}
                    onChange={e => setFormData({...formData, expiration_date: e.target.value})}
                    required={isMedicineOrFood}
                  />
                  <p className="text-xs text-gray-500 mt-1">⚠️ Este campo es obligatorio para medicina y alimento</p>
                </div>
              )}

              {/* Precios y Stock */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Costo *</label>
                  <input 
                    className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                    type="number" 
                    placeholder="2500" 
                    required 
                    value={formData.cost} 
                    onChange={e => setFormData({...formData, cost: e.target.value})} 
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Precio de Venta *</label>
                  <input 
                    className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                    type="number" 
                    placeholder="8000" 
                    required 
                    value={formData.price} 
                    onChange={e => setFormData({...formData, price: e.target.value})} 
                  />
                </div>
              </div>

              {/* Stock */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Stock *</label>
                  <input 
                    className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                    type="number" 
                    placeholder="50" 
                    required 
                    value={formData.stock} 
                    onChange={e => setFormData({...formData, stock: e.target.value})} 
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Stock Mínimo</label>
                  <input 
                    className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                    type="number" 
                    placeholder="5" 
                    value={formData.min_stock} 
                    onChange={e => setFormData({...formData, min_stock: e.target.value})} 
                  />
                </div>
              </div>
            </>
          )}

          {type === 'category' && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Descripción</label>
              <textarea 
                className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                placeholder="Descripción de la categoría..." 
                value={formData.description} 
                onChange={e => setFormData({...formData, description: e.target.value})} 
                rows={3}
              />
            </div>
          )}

          {/* Botones */}
          <div className="flex gap-3 pt-4 border-t">
            <button type="button" onClick={onClose} className="flex-1 py-3 text-gray-600 font-bold hover:bg-gray-100 rounded-lg transition">
              ❌ Cancelar
            </button>
            <button type="submit" className="flex-1 py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition">
              ✅ Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default InventoryApp