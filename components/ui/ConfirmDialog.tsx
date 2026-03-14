'use client'
import { useState, ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'

interface ConfirmOptions {
  title: string
  message: string
  confirmLabel?: string
  danger?: boolean
}

interface ConfirmDialogProps extends ConfirmOptions {
  onConfirm: () => void
  onCancel: () => void
}

function ConfirmDialogUI({ title, message, confirmLabel = 'Confirmar', danger = false, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm border border-slate-200 overflow-hidden">
        <div className={`p-5 border-b border-slate-100 flex items-center gap-3 ${danger ? 'bg-red-50' : 'bg-slate-50'}`}>
          <div className={`p-2 rounded-full ${danger ? 'bg-red-100' : 'bg-orange-100'}`}>
            <AlertTriangle size={18} className={danger ? 'text-red-600' : 'text-orange-500'} />
          </div>
          <h3 className="text-sm font-black text-slate-800">{title}</h3>
        </div>
        <div className="p-5">
          <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
        </div>
        <div className="px-5 pb-5 flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 py-2.5 text-sm font-bold text-white rounded-lg transition-colors ${
              danger ? 'bg-red-500 hover:bg-red-600' : 'bg-orange-500 hover:bg-orange-600'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export function useConfirmDialog(): {
  dialog: ReactNode
  confirm: (opts: ConfirmOptions, onConfirm: () => void) => void
} {
  const [state, setState] = useState<(ConfirmOptions & { onConfirm: () => void }) | null>(null)

  const confirm = (opts: ConfirmOptions, onConfirm: () => void) => {
    setState({ ...opts, onConfirm })
  }

  const handleConfirm = () => {
    const fn = state?.onConfirm
    setState(null)
    fn?.()
  }

  const dialog = state ? (
    <ConfirmDialogUI
      {...state}
      onConfirm={handleConfirm}
      onCancel={() => setState(null)}
    />
  ) : null

  return { dialog, confirm }
}
