import { useEffect, useState } from 'react'
import { CheckCircle, XCircle, AlertCircle, Info, X, AlertTriangle } from 'lucide-react'

const icons = {
  success: <CheckCircle size={18} />,
  error: <XCircle size={18} />,
  warning: <AlertCircle size={18} />,
  info: <Info size={18} />,
  confirm: <AlertTriangle size={18} />,
}

const colors = {
  success: { border: '#22C55E', icon: '#22C55E' },
  error: { border: '#EF4444', icon: '#EF4444' },
  warning: { border: '#F59E0B', icon: '#F59E0B' },
  info: { border: '#00D4FF', icon: '#00D4FF' },
  confirm: { border: '#F59E0B', icon: '#F59E0B' },
}

let toastFn = null
let confirmFn = null

export const toast = {
  success: (title, message) => toastFn?.({ type: 'success', title, message }),
  error: (title, message) => toastFn?.({ type: 'error', title, message }),
  warning: (title, message) => toastFn?.({ type: 'warning', title, message }),
  info: (title, message) => toastFn?.({ type: 'info', title, message }),
  confirm: (title, message, options = {}) => new Promise((resolve) =>
    confirmFn?.({ title, message, resolve, options })
  ),
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState([])
  const [confirm, setConfirm] = useState(null)

  useEffect(() => {
    toastFn = ({ type, title, message }) => {
      const id = Date.now()
      setToasts(prev => [...prev, { id, type, title, message }])
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id))
      }, 4000)
    }

    confirmFn = ({ title, message, resolve, options }) => {
      setConfirm({ title, message, resolve, options })
    }

    return () => {
      toastFn = null
      confirmFn = null
    }
  }, [])

  const remove = (id) => setToasts(prev => prev.filter(t => t.id !== id))

  const handleConfirm = (value) => {
    confirm?.resolve(value)
    setConfirm(null)
  }

  // Opciones del botón de confirmar con defaults
  const confirmLabel = confirm?.options?.confirmLabel || 'Eliminar'
  const confirmColor = confirm?.options?.confirmColor || '#EF4444'
  const confirmColorHover = confirm?.options?.confirmColorHover || '#DC2626'
  const cancelLabel = confirm?.options?.cancelLabel || 'Cancelar'
  const iconBg = confirm?.options?.iconBg || '#FEF9EC'
  const iconColor = confirm?.options?.iconColor || '#F59E0B'

  return (
    <>
      {/* Toasts */}
      <div className="fixed top-5 right-5 z-50 flex flex-col gap-3" style={{ minWidth: '320px', maxWidth: '380px' }}>
        {toasts.map(t => {
          const c = colors[t.type]
          return (
            <div
              key={t.id}
              className="flex items-start gap-3 px-4 py-3 rounded-xl border-l-4"
              style={{
                background: '#FFFFFF',
                borderLeftColor: c.border,
                boxShadow: '0 4px 24px rgba(0,0,0,0.08)'
              }}
            >
              <span style={{ color: c.icon, marginTop: '2px', flexShrink: 0 }}>
                {icons[t.type]}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{t.title}</p>
                {t.message && (
                  <p className="text-xs mt-0.5" style={{ color: '#64748B' }}>{t.message}</p>
                )}
              </div>
              <button
                onClick={() => remove(t.id)}
                className="flex-shrink-0 hover:opacity-60 transition-opacity"
                style={{ color: '#94A3B8', marginTop: '2px', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <X size={15} />
              </button>
            </div>
          )
        })}
      </div>

      {/* Modal de confirmación */}
      {confirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(11,30,63,0.25)' }}
        >
          <div
            className="w-full max-w-sm rounded-2xl p-6"
            style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', boxShadow: '0 8px 40px rgba(0,0,0,0.1)' }}
          >
            <div className="flex items-start gap-4 mb-5">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: iconBg }}
              >
                <AlertTriangle size={18} style={{ color: iconColor }} />
              </div>
              <div>
                <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>{confirm.title}</p>
                {confirm.message && (
                  <p className="text-xs mt-1" style={{ color: '#94A3B8' }}>{confirm.message}</p>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => handleConfirm(false)}
                className="px-4 py-2 rounded-lg text-sm transition-all"
                style={{ background: '#FFFFFF', color: '#64748B', border: '1px solid #E2E8F0', cursor: 'pointer' }}
                onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}
              >
                {cancelLabel}
              </button>
              <button
                onClick={() => handleConfirm(true)}
                className="px-4 py-2 rounded-lg text-sm font-semibold transition-all"
                style={{ background: confirmColor, color: '#FFFFFF', border: 'none', cursor: 'pointer' }}
                onMouseEnter={e => e.currentTarget.style.background = confirmColorHover}
                onMouseLeave={e => e.currentTarget.style.background = confirmColor}
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}