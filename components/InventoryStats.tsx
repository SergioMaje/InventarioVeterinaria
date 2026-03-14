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
  const [error, setError] = useState(false)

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
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }

    calculateStats()
  }, [])

  if (loading) return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {[1, 2, 3].map(i => (
        <div key={i} className="bg-white rounded-lg p-5 shadow-sm border border-slate-200 animate-pulse h-28" />
      ))}
    </div>
  )

  if (error) return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {[1, 2, 3].map(i => (
        <div key={i} className="bg-red-50 rounded-lg p-5 shadow-sm border border-red-200 h-28 flex items-center justify-center">
          <p className="text-xs text-red-500 font-semibold">Error al cargar</p>
        </div>
      ))}
    </div>
  )

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">

      {/* Total Products */}
      <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-5 shadow-sm border border-blue-200 hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-slate-600 text-xs font-bold uppercase tracking-wider mb-1">Total de Productos</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-black text-slate-800">{stats.totalProducts}</h3>
              <span className="text-emerald-600 text-xs font-bold">+2.4%</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Mes anterior</p>
          </div>
          <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-base shadow-sm border border-blue-200">
            📦
          </div>
        </div>
      </div>

      {/* Low Stock Alerts */}
      <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-5 shadow-sm border-l-4 border-l-orange-400 border border-orange-200 hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-slate-600 text-xs font-bold uppercase tracking-wider mb-1">Stock Bajo</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-black text-orange-600">{stats.lowStock}</h3>
              <span className="bg-orange-200 text-orange-700 px-2 py-0.5 rounded text-[8px] font-black uppercase">Urgente</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Bajo nivel</p>
          </div>
          <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-base shadow-sm border border-orange-200">
            ⚠️
          </div>
        </div>
      </div>

      {/* Recently Added */}
      <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-lg p-5 shadow-sm border border-emerald-200 hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-slate-600 text-xs font-bold uppercase tracking-wider mb-1">Recientemente</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-black text-slate-800">
                {String(stats.recentlyAdded).padStart(2, '0')}
              </h3>
              <span className="text-slate-500 text-xs font-medium">24h</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Nuevos artículos</p>
          </div>
          <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-base shadow-sm border border-emerald-200">
            ✨
          </div>
        </div>
      </div>

    </div>
  )
}