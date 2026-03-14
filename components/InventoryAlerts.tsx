'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { AlertCircle, Clock, CheckCircle, Trash2 } from 'lucide-react'
import { getDaysToExpiration, getExpirationStatus, formatDate, isMedicineOrFoodCategory } from '@/lib/utils'

interface AlertProduct {
  id: string
  name: string
  sku: string
  expiration_date: string | null
  stock: number
  daysToExpire: number | null
  status: string
}

export default function InventoryAlerts() {
  const [alerts, setAlerts] = useState<AlertProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([])

  useEffect(() => {
    fetchAlerts()
    // Actualizar alertas cada 30 minutos
    const interval = setInterval(fetchAlerts, 30 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  const fetchAlerts = async () => {
    setLoading(true)
    setError(false)
    try {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, sku, stock, expiration_date, categories(name)')
        .eq('active', true)
        .not('expiration_date', 'is', null)
        .order('expiration_date', { ascending: true })

      if (error) { setError(true); return }

      if (data) {
        const processedAlerts: AlertProduct[] = data
          .filter((p: any) => isMedicineOrFoodCategory(p.categories?.name))
          .map((product: any) => {
            const daysToExpire = getDaysToExpiration(product.expiration_date)
            return {
              id: product.id,
              name: product.name,
              sku: product.sku,
              expiration_date: product.expiration_date,
              stock: product.stock,
              daysToExpire,
              status: getExpirationStatus(daysToExpire).status
            }
          })
          .filter(alert => {
            // Mostrar alertas de vencimiento próximo, vencido, etc.
            return alert.status !== 'good' && alert.status !== 'none'
          })
          .filter(alert => !dismissedAlerts.includes(alert.id))

        setAlerts(processedAlerts)
      }
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  const dismissAlert = (productId: string) => {
    setDismissedAlerts([...dismissedAlerts, productId])
    setAlerts(alerts.filter(a => a.id !== productId))
  }

  const getAlertIcon = (status: string) => {
    switch (status) {
      case 'expired':
        return <AlertCircle className="text-red-600" size={20} />
      case 'expiring-today':
        return <AlertCircle className="text-red-500 animate-pulse" size={20} />
      case 'expiring-soon':
        return <Clock className="text-orange-600" size={20} />
      case 'expiring-month':
        return <Clock className="text-yellow-600" size={20} />
      default:
        return <CheckCircle className="text-green-600" size={20} />
    }
  }

  const getAlertBgColor = (status: string) => {
    switch (status) {
      case 'expired':
        return 'bg-red-50 border-red-200'
      case 'expiring-today':
        return 'bg-red-50 border-red-200'
      case 'expiring-soon':
        return 'bg-orange-50 border-orange-200'
      case 'expiring-month':
        return 'bg-yellow-50 border-yellow-200'
      default:
        return 'bg-green-50 border-green-200'
    }
  }

  const getAlertMessage = (daysToExpire: number | null, status: string) => {
    if (status === 'expired') {
      return `⚠️ VENCIDO hace ${Math.abs(daysToExpire || 0)} días`
    } else if (status === 'expiring-today') {
      return '🔴 VENCE HOY'
    } else if (status === 'expiring-soon') {
      return `⚠️ Vence en ${daysToExpire} días`
    } else if (status === 'expiring-month') {
      return `⏰ Vence en ${daysToExpire} días`
    }
    return 'Vigente'
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 animate-pulse">
        <div className="p-4 text-center text-slate-400 text-sm">Cargando alertas...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-red-200 overflow-hidden">
        <div className="bg-red-50 p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="text-red-500" />
            <p className="text-sm font-semibold text-red-700">No se pudieron cargar las alertas</p>
          </div>
          <button
            onClick={fetchAlerts}
            className="text-xs font-bold text-red-600 hover:text-red-800 underline transition-colors"
          >
            Reintentar
          </button>
        </div>
      </div>
    )
  }

  if (alerts.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-green-200 overflow-hidden">
        <div className="bg-green-500 p-4">
          <h2 className="text-white font-bold flex items-center gap-2">
            ✅ Todo en Orden
          </h2>
        </div>
        <div className="p-4 text-center text-slate-500">
          No hay productos próximos a vencer
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-red-100 overflow-hidden">
      <div className="bg-gradient-to-r from-red-500 to-orange-500 p-4">
        <h2 className="text-white font-bold flex items-center gap-2">
          ⚠️ Alertas de Vencimiento ({alerts.length})
        </h2>
      </div>
      <div className="p-4 space-y-3 max-h-[500px] overflow-y-auto">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={`rounded-lg border p-3 transition-all ${getAlertBgColor(alert.status)}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 flex-1">
                <div className="mt-1">{getAlertIcon(alert.status)}</div>
                <div className="flex-1">
                  <p className="font-semibold text-slate-800 text-sm">{alert.name}</p>
                  <p className="text-xs text-slate-500 mt-1">SKU: {alert.sku}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs font-bold text-slate-600">
                      {getAlertMessage(alert.daysToExpire, alert.status)}
                    </span>
                    <span className="text-xs text-slate-500">
                      • Vence: {formatDate(alert.expiration_date)}
                    </span>
                  </div>
                  <span className={`text-xs font-bold mt-2 inline-block px-2 py-1 rounded ${
                    alert.stock > 10
                      ? 'bg-green-100 text-green-700'
                      : alert.stock > 0
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    Stock: {alert.stock}
                  </span>
                </div>
              </div>
              <button
                onClick={() => dismissAlert(alert.id)}
                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-100 rounded transition"
                title="Descartar alerta"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}