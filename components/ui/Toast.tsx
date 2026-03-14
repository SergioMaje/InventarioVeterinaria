'use client'
import { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'

type ToastType = 'success' | 'error' | 'warning' | 'info'

interface ToastItem {
  id: number
  message: string
  type: ToastType
}

interface ToastContextValue {
  success: (message: string) => void
  error: (message: string) => void
  warning: (message: string) => void
  info: (message: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

let nextId = 0

const STYLES: Record<ToastType, { container: string; icon: ReactNode }> = {
  success: {
    container: 'bg-white border-l-4 border-emerald-500 text-slate-800',
    icon: <CheckCircle size={18} className="text-emerald-500 shrink-0" />,
  },
  error: {
    container: 'bg-white border-l-4 border-red-500 text-slate-800',
    icon: <XCircle size={18} className="text-red-500 shrink-0" />,
  },
  warning: {
    container: 'bg-white border-l-4 border-orange-400 text-slate-800',
    icon: <AlertTriangle size={18} className="text-orange-400 shrink-0" />,
  },
  info: {
    container: 'bg-white border-l-4 border-blue-500 text-slate-800',
    icon: <Info size={18} className="text-blue-500 shrink-0" />,
  },
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: () => void }) {
  const { container, icon } = STYLES[toast.type]
  return (
    <div className={`flex items-start gap-3 px-4 py-3 rounded-lg shadow-lg pointer-events-auto ${container}`}>
      {icon}
      <p className="text-sm font-medium flex-1 leading-snug">{toast.message}</p>
      <button onClick={onDismiss} className="text-slate-400 hover:text-slate-600 transition shrink-0">
        <X size={14} />
      </button>
    </div>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const addToast = useCallback((message: string, type: ToastType) => {
    const id = ++nextId
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => dismiss(id), 4000)
  }, [dismiss])

  const value: ToastContextValue = {
    success: (m) => addToast(m, 'success'),
    error:   (m) => addToast(m, 'error'),
    warning: (m) => addToast(m, 'warning'),
    info:    (m) => addToast(m, 'info'),
  }

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed top-4 right-4 z-[200] w-full max-w-sm space-y-2 pointer-events-none">
        {toasts.map(t => (
          <ToastCard key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast debe usarse dentro de <ToastProvider>')
  return ctx
}
