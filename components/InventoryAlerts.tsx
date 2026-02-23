'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase' // Asegúrate de que esta ruta sea correcta

export default function InventoryAlerts() {
  const [alerts, setAlerts] = useState<any[]>([])

  useEffect(() => {
    async function fetchAlerts() {
      // Consultamos la VISTA que creaste en Supabase
      const { data, error } = await supabase
        .from('products_expiring_soon')
        .select('*')
      
      if (!error && data) setAlerts(data)
    }
    fetchAlerts()
  }, [])

  if (alerts.length === 0) return null

  return (
    <div className="bg-white rounded-xl shadow-sm border border-red-100 overflow-hidden">
      <div className="bg-red-500 p-4">
        <h2 className="text-white font-bold flex items-center gap-2">
          ⚠️ Alertas de Vencimiento
        </h2>
      </div>
      <div className="p-4 space-y-4 max-h-[400px] overflow-y-auto">
        {alerts.map((item) => (
          <div key={item.id} className="border-b border-gray-100 pb-3 last:border-0">
            <p className="font-medium text-gray-800">{item.name}</p>
            <div className="flex justify-between text-sm mt-1">
              <span className="text-gray-500">Días para vencer:</span>
              <span className="font-bold text-red-600">{item.days_to_expire} días</span>
            </div>
            <p className="text-xs text-gray-400 mt-1">F. Vencimiento: {item.expiration_date}</p>
          </div>
        ))}
      </div>
    </div>
  )
}