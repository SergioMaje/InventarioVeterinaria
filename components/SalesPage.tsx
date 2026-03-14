'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Product } from '@/lib/types'
import { useToast } from '@/components/ui/Toast'
import { ShoppingCart, Trash2, Plus, Minus, CheckCircle, AlertCircle } from 'lucide-react'
import { formatCOP, getDaysToExpiration, getExpirationStatus, formatDate } from '@/lib/utils'

interface CartItem {
  id: string
  name: string
  sku: string
  price: number
  quantity: number
  stock: number
  category?: string
  expiration_date?: string
}


export default function SalesPage() {
  const toast = useToast()
  const [products, setProducts] = useState<Product[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [totalSale, setTotalSale] = useState(0)

  useEffect(() => {
    fetchProducts()
  }, [])

  const fetchProducts = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          sku,
          price,
          cost,
          stock,
          category_id,
          active,
          expiration_date,
          categories (name)
        `)
        .eq('active', true)
        .gt('stock', 0)
        .order('name', { ascending: true })
      
      if (error) throw error
      if (data) setProducts(data)
    } catch (err) {
      throw err
    } finally {
      setLoading(false)
    }
  }

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Agregar producto al carrito
  const addToCart = (product: Product) => {
    const existingItem = cart.find(item => item.id === product.id)
    
    if (existingItem) {
      if (existingItem.quantity < product.stock) {
        updateCartQuantity(product.id, existingItem.quantity + 1)
      } else {
        toast.warning('No hay más stock disponible')
      }
    } else {
      setCart([...cart, {
        id: product.id,
        name: product.name,
        sku: product.sku,
        price: product.price || product.cost,
        quantity: 1,
        stock: product.stock,
        category: product.categories?.name || 'Otros',
        expiration_date: product.expiration_date
      }])
    }
  }

  // Actualizar cantidad en el carrito
  const updateCartQuantity = (productId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(productId)
    } else {
      const product = products.find(p => p.id === productId)
      if (newQuantity <= (product?.stock || 0)) {
        setCart(cart.map(item =>
          item.id === productId ? { ...item, quantity: newQuantity } : item
        ))
      } else {
        toast.warning('No hay stock suficiente')
      }
    }
  }

  // Eliminar del carrito
  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.id !== productId))
  }

  // Calcular total
  useEffect(() => {
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
    setTotalSale(total)
  }, [cart])

  // Procesar la venta
  const processSale = async () => {
    if (cart.length === 0) {
      toast.warning('El carrito está vacío')
      return
    }

    setLoading(true)
    try {
      const items = cart.map(item => ({
        product_id: item.id,
        product_name: item.name,
        product_sku: item.sku,
        quantity: item.quantity,
        unit_price: item.price,
        subtotal: item.price * item.quantity,
        category: item.category ?? 'Otros',
      }))

      const { error } = await supabase.rpc('process_sale', {
        p_total: totalSale,
        p_payment_method: 'cash',
        p_items: items,
      })

      if (error) throw error

      toast.success(`Venta realizada! Total: ${formatCOP(totalSale)} — ${cart.length} producto${cart.length !== 1 ? 's' : ''}`)
      setCart([])
      await fetchProducts()
    } catch (err: any) {
      const errorMsg = err?.message || 'Error desconocido al procesar la venta'
      toast.error('Error al procesar la venta: ' + errorMsg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Productos disponibles */}
      <div className="lg:col-span-2 space-y-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 mb-1">Punto de Venta</h2>
          <p className="text-slate-500 text-sm">Selecciona productos para vender</p>
        </div>

        {/* Búsqueda */}
        <div className="sticky top-0 z-10">
          <div className="relative bg-white rounded-xl border border-slate-200 shadow-sm">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">search</span>
            <input
              type="text"
              placeholder="Buscar por nombre o SKU..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-transparent border-none pl-10 pr-4 py-3 focus:ring-2 focus:ring-primary/20 outline-none rounded-xl"
            />
          </div>
        </div>

        {/* Grid de productos */}
        {loading ? (
          <div className="text-center py-12 text-slate-500">Cargando productos...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            {searchTerm ? 'No se encontraron productos' : 'No hay productos disponibles'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-lg border border-slate-200 p-4 hover:shadow-md hover:border-primary transition-all"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="font-bold text-slate-800 text-sm">{product.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">SKU: {product.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary text-lg">{formatCOP(Number(product.price || product.cost))}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold px-2 py-1 rounded-lg ${
                    product.stock > 5 
                      ? 'bg-emerald-100 text-emerald-700' 
                      : product.stock > 0 
                      ? 'bg-orange-100 text-orange-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    Stock: {product.stock}
                  </span>

                  <button
                    onClick={() => addToCart(product)}
                    disabled={product.stock <= 0}
                    className="px-3 py-1.5 bg-primary text-black rounded-lg text-xs font-bold hover:shadow-md disabled:opacity-50 transition-all"
                  >
                    <Plus size={14} className="inline mr-1" />
                    Agregar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Resumen del carrito */}
      <div className="lg:col-span-1">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden sticky top-24 space-y-0">
          {/* Header */}
          <div className="bg-gradient-to-r from-primary to-blue-700 p-4 text-white">
            <div className="flex items-center gap-2">
              <ShoppingCart size={20} />
              <span className="font-bold">Carrito</span>
              <span className="ml-auto bg-white/20 px-2 py-1 rounded-lg text-sm font-bold">
                {cart.length}
              </span>
            </div>
          </div>

          {/* Items */}
          <div className="p-4 max-h-[400px] overflow-y-auto space-y-3 border-b border-slate-100">
            {cart.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <ShoppingCart size={32} className="mx-auto opacity-20 mb-2" />
                <p className="text-sm">Carrito vacío</p>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.id} className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-semibold text-slate-800 text-sm">{item.name}</p>
                      <p className="text-xs text-slate-500">{formatCOP(Number(item.price))} c/u</p>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="p-1 text-red-500 hover:bg-red-100 rounded transition"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 bg-white rounded-lg border border-slate-200">
                      <button
                        onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                        className="p-1 text-slate-600 hover:text-primary transition"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-6 text-center font-bold text-sm">{item.quantity}</span>
                      <button
                        onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                        className="p-1 text-slate-600 hover:text-primary transition"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <span className="font-bold text-slate-800 text-sm">
                      {formatCOP(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Total */}
          <div className="p-4 bg-slate-50 border-t border-slate-100">
            <div className="flex justify-between items-center mb-4">
              <span className="text-slate-600 font-semibold">Total:</span>
              <span className="text-2xl font-black text-primary">{formatCOP(totalSale)}</span>
            </div>

            <button
              onClick={processSale}
              disabled={cart.length === 0 || loading}
              className="w-full py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-bold rounded-lg hover:shadow-lg disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              <ShoppingCart size={18} />
              Completar Venta
            </button>

            <button
              onClick={() => setCart([])}
              disabled={cart.length === 0}
              className="w-full mt-2 py-2 text-slate-600 font-semibold rounded-lg hover:bg-slate-100 disabled:opacity-50 transition-all"
            >
              Limpiar carrito
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
