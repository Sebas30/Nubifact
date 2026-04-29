import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, X, Crown } from 'lucide-react'
import api from '../services/api'

export default function SubscriptionBanner() {
    const navigate = useNavigate()
    const [status, setStatus] = useState(null)
    const [dismissed, setDismissed] = useState(false)

    useEffect(() => {
        api.get('/api/subscriptions/status')
            .then(res => setStatus(res.data))
            .catch(() => { })
    }, [])

    if (!status || dismissed) return null
    if (status.status === 'active') return null

    const isTrial = status.status === 'trial'
    const isExpired = status.status === 'expired'
    const isWarning = isTrial && status.days_left <= 7

    const bg = isExpired ? '#FEF2F2' : isWarning ? '#FEF9EC' : '#EFF6FF'
    const border = isExpired ? '#FCA5A5' : isWarning ? '#FDE68A' : '#BAE6FD'
    const color = isExpired ? '#DC2626' : isWarning ? '#B45309' : '#0284C7'
    const iconColor = isExpired ? '#EF4444' : isWarning ? '#F59E0B' : '#0284C7'

    return (
        <div className="flex items-center justify-between px-5 py-3 mb-0"
            style={{ background: bg, border: `1px solid ${border}`, borderRadius: 0, borderLeft: 'none', borderRight: 'none' }}>
            <div className="flex items-center gap-3">
                <AlertCircle size={16} style={{ color: iconColor, flexShrink: 0 }} />
                <div>
                    <p className="text-sm font-semibold" style={{ color }}>
                        {isExpired
                            ? 'Tu suscripción ha vencido'
                            : isTrial && status.days_left <= 1
                                ? '¡Tu período de prueba termina hoy!'
                                : isTrial
                                    ? `Período de prueba: ${status.days_left} días restantes`
                                    : status.message
                        }
                    </p>
                    <p className="text-xs" style={{ color, opacity: 0.8 }}>
                        {isExpired
                            ? 'Activa tu suscripción para seguir usando Nubifact sin interrupciones.'
                            : 'Al finalizar el período de prueba necesitarás una suscripción activa.'
                        }
                    </p>
                </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
                <button
                    onClick={() => navigate('/dashboard/subscription')}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all"
                    style={{ background: isExpired ? '#DC2626' : '#0B1E3F', color: '#FFFFFF', border: 'none', cursor: 'pointer' }}
                    onMouseEnter={e => e.currentTarget.style.opacity = '0.9'}
                    onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
                    <Crown size={13} />
                    {isExpired ? 'Activar ahora' : 'Ver planes'}
                </button>
                {isTrial && (
                    <button onClick={() => setDismissed(true)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                        style={{ background: 'transparent', border: `1px solid ${border}`, cursor: 'pointer', color }}
                        onMouseEnter={e => e.currentTarget.style.opacity = '0.7'}
                        onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
                        <X size={13} />
                    </button>
                )}
            </div>
        </div>
    )
}