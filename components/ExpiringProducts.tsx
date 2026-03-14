'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getDaysToExpiration, getExpirationStatus, formatDate, getCategoryIcon } from '@/lib/utils'

interface ExpiringProduct {
  id: string
  name: string
  sku: string
  stock: number
  expiration_date: string
  categories: { name: string } | null
}

const STATUS_STYLES: Record<string, { row: string; badge: string; days: string }> = {
  expired:        { row: 'bg-red-50 border-red-200',    badge: 'bg-red-100 text-red-700',      days: 'text-red-600 font-black' },
  'expiring-today':{ row: 'bg-red-50 border-red-200',   badge: 'bg-red-100 text-red-700',      days: 'text-red-600 font-black' },
  'expiring-soon': { row: 'bg-orange-50 border-orange-200', badge: 'bg-orange-100 text-orange-700', days: 'text-orange-600 font-black' },
  'expiring-month':{ row: 'bg-yellow-50 border-yellow-200', badge: 'bg-yellow-100 text-yellow-700', days: 'text-yellow-700 font-bold' },
}

export default function ExpiringProducts() {
  const [products, setProducts] = useState<ExpiringProduct[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchExpiring = async () => {
      try {
        const thirtyDaysFromNow = new Date()
        thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)
        const cutoff = thirtyDaysFromNow.toISOString().split('T')[0]

        const { data, error } = await supabase
          .from('products')
          .select('id, name, sku, stock, expiration_date, categories(name)')
          .eq('active', true)
          .not('expiration_date', 'is', null)
          .lte('expiration_date', cutoff)
          .order('expiration_date', { ascending: true })

        if (error) throw error
        if (data) setProducts(data as ExpiringProduct[])
      } catch (err) {
        // Error de red silencioso — la UI muestra lista vacía
      } finally {
        setLoading(false)
      }
    }

    fetchExpiring()
  }, [])

  const expiredCount  = products.filter(p => (getDaysToExpiration(p.expiration_date) ?? 1) <= 0).length
  const soonCount     = products.filter(p => { const d = getDaysToExpiration(p.expiration_date); return d !== null && d > 0 && d <= 15 }).length

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 animate-pulse">
        <div className="h-4 bg-slate-100 rounded w-48 mb-4" />
        <div className="space-y-2">
          {[1, 2, 3].map(i => <div key={i} className="h-12 bg-slate-50 rounded-lg" />)}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <span className="text-xl">⏰</span>
          <div>
            <h3 className="text-sm font-black text-slate-800 leading-none">Próximos a vencer</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">Medicamentos y alimentos — próximos 30 días</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {expiredCount > 0 && (
            <span className="px-2 py-1 bg-red-100 text-red-700 text-[10px] font-black rounded-full uppercase">
              {expiredCount} vencido{expiredCount > 1 ? 's' : ''}
            </span>
          )}
          {soonCount > 0 && (
            <span className="px-2 py-1 bg-orange-100 text-orange-700 text-[10px] font-black rounded-full uppercase">
              {soonCount} urgente{soonCount > 1 ? 's' : ''}
            </span>
          )}
          {products.length === 0 && (
            <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-[10px] font-black rounded-full uppercase">
              Todo en orden
            </span>
          )}
        </div>
      </div>

      {/* Lista */}
      {products.length === 0 ? (
        <div className="py-10 text-center text-slate-400">
          <p className="text-3xl mb-2">✅</p>
          <p className="text-sm font-semibold">Ningún producto vence en los próximos 30 días</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
          {products.map(product => {
            const days = getDaysToExpiration(product.expiration_date)
            const { status, label } = getExpirationStatus(days)
            const styles = STATUS_STYLES[status] ?? { row: 'bg-white', badge: 'bg-slate-100 text-slate-600', days: 'text-slate-600 font-bold' }
            const daysLabel = days === null ? '—'
              : days < 0  ? `Vencido hace ${Math.abs(days)} día${Math.abs(days) !== 1 ? 's' : ''}`
              : days === 0 ? 'Vence hoy'
              : `${days} día${days !== 1 ? 's' : ''}`

            return (
              <div key={product.id} className={`flex items-center gap-3 px-5 py-3 border-l-4 ${styles.row}`}>
                {/* Icono categoría */}
                <div className="text-lg shrink-0">
                  {getCategoryIcon(product.categories?.name)}
                </div>

                {/* Info producto */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">{product.name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <span className="text-[9px] text-slate-400">{product.sku}</span>
                    {product.categories?.name && (
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${styles.badge}`}>
                        {product.categories.name}
                      </span>
                    )}
                  </div>
                </div>

                {/* Fecha vencimiento */}
                <div className="text-right shrink-0">
                  <p className={`text-xs ${styles.days}`}>{daysLabel}</p>
                  <p className="text-[9px] text-slate-400 mt-0.5">{formatDate(product.expiration_date)}</p>
                </div>

                {/* Badge estado */}
                <div className="shrink-0 hidden sm:block">
                  <span className={`text-[8px] font-black px-2 py-1 rounded-full uppercase whitespace-nowrap ${styles.badge}`}>
                    {label}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
