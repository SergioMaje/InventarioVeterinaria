'use client'
import { Fragment, useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { TrendingUp, ChevronDown, ChevronRight } from 'lucide-react'
import { formatCOP, formatDate } from '@/lib/utils'

type Tab = 'daily' | 'monthly'

interface SaleItem {
  product_name: string
  quantity: number
  price: number
  subtotal: number
}

interface Sale {
  id: string
  created_at: string
  total: number
  sale_items: SaleItem[]
}

interface MonthGroup {
  key: string    // "2026-03"
  label: string  // "Marzo 2026"
  total: number
  count: number
  sales: Sale[]
}

function dayRange(dateStr: string) {
  const start = new Date(dateStr)
  start.setHours(0, 0, 0, 0)
  const end = new Date(dateStr)
  end.setHours(23, 59, 59, 999)
  return { start: start.toISOString(), end: end.toISOString() }
}

function monthLabel(key: string) {
  const [year, month] = key.split('-')
  const label = new Date(Number(year), Number(month) - 1, 1)
    .toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
}

function SaleDetailRows({ sale }: { sale: Sale }) {
  return (
    <tr>
      <td colSpan={5} className="px-6 pb-4 pt-1">
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 space-y-2">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Productos vendidos</p>
          {sale.sale_items?.map((item, i) => (
            <div key={i} className="flex justify-between items-center text-xs bg-white rounded-lg border border-slate-100 px-3 py-2">
              <span className="font-semibold text-slate-700">{item.product_name}</span>
              <span className="text-slate-500 font-mono">
                {item.quantity} × {formatCOP(Number(item.price))}
                {' = '}
                <span className="font-bold text-slate-800">{formatCOP(Number(item.subtotal))}</span>
              </span>
            </div>
          ))}
        </div>
      </td>
    </tr>
  )
}

export default function SalesHistory() {
  const todayStr = new Date().toISOString().slice(0, 10)

  const [activeTab, setActiveTab] = useState<Tab>('daily')
  const [expandedSale, setExpandedSale] = useState<string | null>(null)

  // Daily state
  const [selectedDate, setSelectedDate] = useState(todayStr)
  const [dailySales, setDailySales] = useState<Sale[]>([])
  const [dailyTotal, setDailyTotal] = useState(0)
  const [dailyLoading, setDailyLoading] = useState(false)

  // Monthly state
  const [monthGroups, setMonthGroups] = useState<MonthGroup[]>([])
  const [monthlyTotal, setMonthlyTotal] = useState(0)
  const [monthlyLoading, setMonthlyLoading] = useState(false)
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null)

  const fetchDaily = async (date: string) => {
    setDailyLoading(true)
    setExpandedSale(null)
    const { start, end } = dayRange(date)
    try {
      const { data, error } = await supabase
        .from('sales')
        .select('*, sale_items(*)')
        .gte('created_at', start)
        .lte('created_at', end)
        .order('created_at', { ascending: false })
      if (error) throw error
      if (data) {
        setDailySales(data)
        setDailyTotal(data.reduce((sum, s) => sum + (s.total || 0), 0))
      }
    } catch {
      // Error silencioso — la tabla muestra vacío
    } finally {
      setDailyLoading(false)
    }
  }

  const fetchMonthly = async () => {
    setMonthlyLoading(true)
    setExpandedSale(null)
    try {
      const { data, error } = await supabase
        .from('sales')
        .select('*, sale_items(*)')
        .order('created_at', { ascending: false })
      if (error) throw error
      if (data) {
        const groups: Record<string, MonthGroup> = {}
        for (const sale of data) {
          const key = sale.created_at.slice(0, 7)
          if (!groups[key]) {
            groups[key] = { key, label: monthLabel(key), total: 0, count: 0, sales: [] }
          }
          groups[key].total += sale.total || 0
          groups[key].count += 1
          groups[key].sales.push(sale)
        }
        const sorted = Object.values(groups).sort((a, b) => b.key.localeCompare(a.key))
        setMonthGroups(sorted)
        setMonthlyTotal(data.reduce((sum, s) => sum + (s.total || 0), 0))
      }
    } catch {
      // Error silencioso — la tabla muestra vacío
    } finally {
      setMonthlyLoading(false)
    }
  }

  useEffect(() => { fetchDaily(selectedDate) }, [selectedDate])
  useEffect(() => { if (activeTab === 'monthly') fetchMonthly() }, [activeTab])

  const toggleSale = (id: string) =>
    setExpandedSale(prev => (prev === id ? null : id))

  const toggleMonth = (key: string) => {
    setExpandedMonth(prev => (prev === key ? null : key))
    setExpandedSale(null)
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Historial de Ventas</h2>
          <p className="text-slate-500 text-sm mt-1">Registro de todas las transacciones realizadas</p>
        </div>
        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-2xl p-5 shadow-sm border border-emerald-200">
          <p className="text-slate-600 text-xs font-bold uppercase tracking-widest mb-1">
            {activeTab === 'daily' ? 'Total del Día' : 'Total General'}
          </p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-3xl font-black text-emerald-700">
              {formatCOP(activeTab === 'daily' ? dailyTotal : monthlyTotal)}
            </h3>
            <TrendingUp className="text-emerald-600" size={20} />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {(['daily', 'monthly'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${
              activeTab === tab
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab === 'daily' ? 'Diario' : 'Mensual'}
          </button>
        ))}
      </div>

      {/* ── DAILY TAB ── */}
      {activeTab === 'daily' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-bold text-slate-600">Fecha:</label>
            <input
              type="date"
              value={selectedDate}
              max={todayStr}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
            />
            <span className="text-xs text-slate-400">
              {dailySales.length} {dailySales.length === 1 ? 'venta' : 'ventas'}
            </span>
          </div>

          {dailyLoading ? (
            <div className="bg-white rounded-2xl p-8 text-center text-slate-400 shadow-sm border border-slate-200">
              Cargando...
            </div>
          ) : dailySales.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center text-slate-400 shadow-sm border border-slate-200">
              <p className="text-base font-semibold">Sin ventas este día</p>
              <p className="text-sm mt-1">No se registraron transacciones para la fecha seleccionada</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-widest font-black border-b border-slate-100">
                    <th className="px-4 py-3 w-8"></th>
                    <th className="px-6 py-3">Hora</th>
                    <th className="px-6 py-3">ID Venta</th>
                    <th className="px-6 py-3 text-center">Items</th>
                    <th className="px-6 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dailySales.map((sale) => (
                    <Fragment key={sale.id}>
                      <tr
                        onClick={() => toggleSale(sale.id)}
                        className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-4 text-slate-400">
                          {expandedSale === sale.id
                            ? <ChevronDown size={14} />
                            : <ChevronRight size={14} />}
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm font-semibold text-slate-700">{formatTime(sale.created_at)}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-xs text-slate-600 font-mono bg-slate-100 px-2 py-1 rounded w-fit">
                            {String(sale.id).slice(0, 8)}
                          </p>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-block bg-blue-100 text-blue-700 px-3 py-1 rounded-lg text-xs font-bold border border-blue-200">
                            {sale.sale_items?.length || 0} {sale.sale_items?.length !== 1 ? 'productos' : 'producto'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <p className="text-sm font-bold text-emerald-600">{formatCOP(Number(sale.total || 0))}</p>
                        </td>
                      </tr>
                      {expandedSale === sale.id && <SaleDetailRows sale={sale} />}
                    </Fragment>
                  ))}
                </tbody>
              </table>
              <div className="px-6 py-3 bg-emerald-50 border-t border-emerald-100 flex justify-between items-center">
                <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Total del día</span>
                <span className="text-lg font-black text-emerald-700">{formatCOP(dailyTotal)}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── MONTHLY TAB ── */}
      {activeTab === 'monthly' && (
        <div className="space-y-3">
          {monthlyLoading ? (
            <div className="bg-white rounded-2xl p-8 text-center text-slate-400 shadow-sm border border-slate-200">
              Cargando...
            </div>
          ) : monthGroups.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center text-slate-400 shadow-sm border border-slate-200">
              <p className="text-base font-semibold">No hay ventas registradas aún</p>
            </div>
          ) : (
            monthGroups.map((group) => (
              <div key={group.key} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">

                {/* Month header */}
                <button
                  onClick={() => toggleMonth(group.key)}
                  className="w-full flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {expandedMonth === group.key
                      ? <ChevronDown size={16} className="text-slate-400" />
                      : <ChevronRight size={16} className="text-slate-400" />}
                    <span className="font-black text-slate-800">{group.label}</span>
                    <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-xs font-bold border border-blue-200">
                      {group.count} {group.count === 1 ? 'venta' : 'ventas'}
                    </span>
                  </div>
                  <span className="text-base font-black text-emerald-700">{formatCOP(group.total)}</span>
                </button>

                {/* Month sales detail */}
                {expandedMonth === group.key && (
                  <div className="border-t border-slate-100">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-widest font-black border-b border-slate-100">
                          <th className="px-4 py-2 w-8"></th>
                          <th className="px-6 py-2">Fecha</th>
                          <th className="px-6 py-2">ID Venta</th>
                          <th className="px-6 py-2 text-center">Items</th>
                          <th className="px-6 py-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {group.sales.map((sale) => (
                          <Fragment key={sale.id}>
                            <tr
                              onClick={() => toggleSale(sale.id)}
                              className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                            >
                              <td className="px-4 py-3 text-slate-400">
                                {expandedSale === sale.id
                                  ? <ChevronDown size={14} />
                                  : <ChevronRight size={14} />}
                              </td>
                              <td className="px-6 py-3">
                                <p className="text-sm font-semibold text-slate-700">{formatDate(sale.created_at)}</p>
                                <p className="text-xs text-slate-400">{formatTime(sale.created_at)}</p>
                              </td>
                              <td className="px-6 py-3">
                                <p className="text-xs text-slate-600 font-mono bg-slate-100 px-2 py-1 rounded w-fit">
                                  {String(sale.id).slice(0, 8)}
                                </p>
                              </td>
                              <td className="px-6 py-3 text-center">
                                <span className="inline-block bg-blue-100 text-blue-700 px-3 py-1 rounded-lg text-xs font-bold border border-blue-200">
                                  {sale.sale_items?.length || 0} {sale.sale_items?.length !== 1 ? 'productos' : 'producto'}
                                </span>
                              </td>
                              <td className="px-6 py-3 text-right">
                                <p className="text-sm font-bold text-emerald-600">{formatCOP(Number(sale.total || 0))}</p>
                              </td>
                            </tr>
                            {expandedSale === sale.id && <SaleDetailRows sale={sale} />}
                          </Fragment>
                        ))}
                      </tbody>
                    </table>
                    <div className="px-6 py-3 bg-emerald-50 border-t border-emerald-100 flex justify-between items-center">
                      <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Total {group.label}</span>
                      <span className="text-base font-black text-emerald-700">{formatCOP(group.total)}</span>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

    </div>
  )
}
