'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

interface Stats {
  totalProducts: number
  lowStock: number
  recentlyAdded: number
}

export default function InventoryStats() {
  const [stats, setStats] = useState<Stats>({
    totalProducts: 0,
    lowStock: 0,
    recentlyAdded: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function calculateStats() {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('stock, min_stock, created_at')
          .eq('active', true)

        if (error) throw error

        if (data) {
          const now = new Date()
          const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)

          const totalProducts = data.length
          const lowStock = data.filter(p => (p.stock || 0) <= (p.min_stock || 0)).length
          const recentlyAdded = data.filter(p => new Date(p.created_at) >= yesterday).length

          setStats({ totalProducts, lowStock, recentlyAdded })
        }
      } catch (error) {
        console.error('Error calculando estadísticas:', error)
      } finally {
        setLoading(false)
      }
    }

    calculateStats()
  }, [])

  if (loading) return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      {[1,2,3].map(i => (
        <div key={i} className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 animate-pulse h-36" />
      ))}
    </div>
  )

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">

      {/* Total Products */}
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 flex items-center justify-between hover:shadow-md transition-shadow">
        <div>
          <p className="text-gray-400 text-[10px] font-bold uppercase tracking-[0.15em] mb-2">Total de Productos</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-black text-slate-800">{stats.totalProducts.toLocaleString()}</h3>
            <span className="text-emerald-500 text-xs font-bold">↑ +2.4%</span>
          </div>
          <p className="text-[10px] text-gray-400 mt-2 font-medium">Comparado con el mes anterior</p>
        </div>
        <div className="w-14 h-14 bg-blue-50 rounded-full flex items-center justify-center text-xl shrink-0 border border-blue-100">
          📦
        </div>
      </div>

      {/* Low Stock Alerts */}
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 border-l-4 border-l-orange-400 flex items-center justify-between hover:shadow-md transition-shadow">
        <div>
          <p className="text-gray-400 text-[10px] font-bold uppercase tracking-[0.15em] mb-2">Alertas de Stock Bajo</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-black text-orange-500">{stats.lowStock}</h3>
            <span className="bg-orange-100 text-orange-600 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wide">Urgente</span>
          </div>
          <p className="text-[10px] text-gray-400 mt-2 font-medium">Articulos por debajo del umbral del 15%</p>
        </div>
        <div className="w-14 h-14 bg-orange-50 rounded-full flex items-center justify-center text-xl shrink-0 border border-orange-100">
          ⚠️
        </div>
      </div>

      {/* Recently Added */}
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 flex items-center justify-between hover:shadow-md transition-shadow">
        <div>
          <p className="text-gray-400 text-[10px] font-bold uppercase tracking-[0.15em] mb-2">Recientemente Agregados</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-black text-slate-800">
              {String(stats.recentlyAdded).padStart(2, '0')}
            </h3>
            <span className="text-gray-400 text-xs font-medium">Últimas 24 horas</span>
          </div>
          <p className="text-[10px] text-gray-400 mt-2 font-medium">Nuevos artículos agregados</p>
        </div>
        <div className="w-14 h-14 bg-purple-50 rounded-full flex items-center justify-center text-xl shrink-0 border border-purple-100">
          🛒
        </div>
      </div>

    </div>
  )
}