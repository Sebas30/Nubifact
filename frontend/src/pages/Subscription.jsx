import { formatCOP, formatDate } from '../utils/formatters'
import { useState, useEffect } from 'react'
import { Crown, Check, Clock, CreditCard, RefreshCw, ExternalLink, AlertCircle } from 'lucide-react'
import api from '../services/api'
import { toast } from '../components/Toast'
import PageHeader from '../components/PageHeader'
import Pagination from '../components/common/Pagination'

const ITEMS_PER_PAGE = 8

function StatusCard({ status }) {
    if (!status) return null

    const isActive = status.status === 'active'
    const isTrial = status.status === 'trial'

    const bg = isActive ? '#F0FDF4' : isTrial ? '#EFF6FF' : '#FEF2F2'
    const border = isActive ? '#86EFAC' : isTrial ? '#BAE6FD' : '#FCA5A5'
    const color = isActive ? '#15803D' : isTrial ? '#0284C7' : '#DC2626'
    const label = isActive
        ? '✓ Suscripción activa'
        : isTrial
            ? `Período de prueba — ${status.days_left} días restantes`
            : 'Suscripción vencida'

    return (
        <div className="rounded-xl p-5 mb-6" style={{ background: bg, border: `1px solid ${border}` }}>
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ background: bg, border: `1px solid ${border}` }}>
                        <Crown size={18} style={{ color }} />
                    </div>
                    <div>
                        <p className="text-sm font-bold" style={{ color }}>{label}</p>
                        {status.last_payment && (
                            <p className="text-xs" style={{ color, opacity: 0.8 }}>
                                Plan {status.last_payment.plan === 'monthly' ? 'mensual' : 'anual'} · Vence: {formatDate(status.last_payment.expires_at)}
                            </p>
                        )}
                        {isTrial && status.trial_ends_at && (
                            <p className="text-xs" style={{ color, opacity: 0.8 }}>
                                Termina el {formatDate(status.trial_ends_at)}
                            </p>
                        )}
                    </div>
                </div>
                {isActive && status.last_payment?.expires_at && (
                    <div className="text-right">
                        <p className="text-xs" style={{ color, opacity: 0.7 }}>Próxima renovación</p>
                        <p className="text-sm font-bold" style={{ color }}>{formatDate(status.last_payment.expires_at)}</p>
                    </div>
                )}
            </div>
        </div>
    )
}

function PlanCard({ plan, planKey, onSelect, loading }) {
    const isAnnual = planKey === 'annual'
    const monthlyEquivalent = isAnnual ? Math.round(plan.charged / 12) : null

    return (
        <div className="rounded-2xl p-6 flex flex-col"
            style={{
                border: isAnnual ? '2px solid #0B1E3F' : '1px solid #E2E8F0',
                background: isAnnual ? '#0B1E3F' : '#FFFFFF',
                position: 'relative',
                overflow: 'hidden'
            }}>

            {isAnnual && (
                <div className="absolute top-0 right-0">
                    <div className="px-4 py-1.5 rounded-bl-xl" style={{ background: '#00D4FF' }}>
                        <p style={{ fontSize: '10px', fontWeight: 700, color: '#0B1E3F' }}>2 MESES GRATIS</p>
                    </div>
                </div>
            )}

            <div className="mb-4">
                <div className="flex items-center gap-2 mb-3">
                    <Crown size={18} style={{ color: isAnnual ? '#00D4FF' : '#0B1E3F' }} />
                    <p className="text-base font-black" style={{ color: isAnnual ? '#FFFFFF' : '#0B1E3F' }}>
                        {plan.label}
                    </p>
                </div>
                <p className="text-3xl font-black mb-1" style={{ color: isAnnual ? '#00D4FF' : '#0B1E3F' }}>
                    {formatCOP(plan.charged)}
                </p>
                <p className="text-xs" style={{ color: isAnnual ? '#94A3B8' : '#64748B' }}>
                    {isAnnual ? `Equivale a ${formatCOP(monthlyEquivalent)}/mes` : 'por mes'}
                </p>
                {isAnnual && plan.savings && (
                    <p className="text-xs mt-1 font-semibold" style={{ color: '#00D4FF' }}>
                        Ahorras {formatCOP(plan.savings)} al año
                    </p>
                )}
            </div>

            <p className="text-xs mb-4" style={{ color: isAnnual ? '#94A3B8' : '#64748B' }}>
                {plan.description}
            </p>

            <div className="space-y-2 mb-6 flex-1">
                {(plan.features || []).map((feature, i) => (
                    <div key={i} className="flex items-start gap-2">
                        <Check size={13} style={{ color: isAnnual ? '#00D4FF' : '#15803D', flexShrink: 0, marginTop: '1px' }} />
                        <p className="text-xs" style={{ color: isAnnual ? '#CBD5E1' : '#64748B' }}>{feature}</p>
                    </div>
                ))}
            </div>

            <button
                onClick={() => onSelect(planKey)}
                disabled={loading === planKey}
                className="w-full py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2"
                style={{
                    background: loading === planKey ? '#F1F5F9' : isAnnual ? '#00D4FF' : '#0B1E3F',
                    color: loading === planKey ? '#94A3B8' : isAnnual ? '#0B1E3F' : '#00D4FF',
                    border: 'none',
                    cursor: loading === planKey ? 'not-allowed' : 'pointer'
                }}
                onMouseEnter={e => { if (loading !== planKey) e.currentTarget.style.opacity = '0.9' }}
                onMouseLeave={e => { e.currentTarget.style.opacity = '1' }}>
                {loading === planKey
                    ? <><RefreshCw size={14} className="animate-spin" /> Procesando...</>
                    : <><CreditCard size={14} /> Suscribirse {isAnnual ? 'anual' : 'mensual'}</>
                }
            </button>
        </div>
    )
}

function StatusBadge({ status }) {
    const map = {
        paid: { label: 'Pagado', bg: '#F0FDF4', color: '#15803D', border: '#86EFAC' },
        pending: { label: 'Pendiente', bg: '#FEF9EC', color: '#B45309', border: '#FDE68A' },
        failed: { label: 'Fallido', bg: '#FEF2F2', color: '#DC2626', border: '#FCA5A5' },
        error: { label: 'Error', bg: '#FEF2F2', color: '#DC2626', border: '#FCA5A5' },
    }
    const m = map[status] || { label: status, bg: '#F8FAFC', color: '#64748B', border: '#E2E8F0' }
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            padding: '2px 10px', borderRadius: '5px', fontSize: '10px', fontWeight: 700,
            background: m.bg, color: m.color, border: `1px solid ${m.border}`,
            whiteSpace: 'nowrap'
        }}>
            {m.label}
        </span>
    )
}

export default function Subscription() {
    const [status, setStatus] = useState(null)
    const [plans, setPlans] = useState(null)
    const [history, setHistory] = useState([])
    const [loading, setLoading] = useState(null)
    const [loadingData, setLoadingData] = useState(true)
    const [paymentLink, setPaymentLink] = useState(null)
    const [page, setPage] = useState(1)

    useEffect(() => { fetchAll() }, [])

    const fetchAll = async () => {
        setLoadingData(true)
        try {
            const [statusRes, plansRes, historyRes] = await Promise.all([
                api.get('/api/subscriptions/status'),
                api.get('/api/subscriptions/plans'),
                api.get('/api/subscriptions/history'),
            ])
            setStatus(statusRes.data)
            setPlans(plansRes.data)
            setHistory(historyRes.data)
        } catch {
            toast.error('Error', 'No se pudo cargar la información de suscripción')
        } finally {
            setLoadingData(false)
        }
    }

    const handleSelectPlan = async (planKey) => {
        setLoading(planKey)
        setPaymentLink(null)
        try {
            const res = await api.post('/api/subscriptions/create-link', { plan: planKey })
            setPaymentLink(res.data)
            window.open(res.data.wompi_url, '_blank')
        } catch (err) {
            toast.error('Error', err.response?.data?.detail || 'No se pudo crear el link de pago')
        } finally {
            setLoading(null)
        }
    }

    const totalPages = Math.ceil(history.length / ITEMS_PER_PAGE)
    const paginated = history.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

    if (loadingData) return (
        <div className="flex items-center justify-center min-h-screen" style={{ background: '#FFFFFF' }}>
            <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando...</p>
        </div>
    )

    return (
        <div className="p-8 min-h-screen" style={{ background: '#FFFFFF' }}>
            <PageHeader title="Suscripción" subtitle="Gestiona tu plan de Nubifact" />

            {/* Estado actual */}
            <StatusCard status={status} />

            {/* Link de pago generado */}
            {paymentLink && (
                <div className="rounded-xl p-5 mb-6" style={{ background: '#F0FDF4', border: '1px solid #86EFAC' }}>
                    <div className="flex items-start gap-3">
                        <Check size={16} style={{ color: '#15803D', flexShrink: 0, marginTop: '1px' }} />
                        <div className="flex-1">
                            <p className="text-sm font-bold mb-1" style={{ color: '#15803D' }}>Link de pago generado</p>
                            <p className="text-xs mb-3" style={{ color: '#166534' }}>
                                Se abrió una nueva pestaña con el link de pago. Si no se abrió, haz clic aquí:
                            </p>
                            <a href={paymentLink.wompi_url} target="_blank" rel="noreferrer"
                                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all inline-flex"
                                style={{ background: '#15803D', color: '#FFFFFF', textDecoration: 'none' }}
                                onMouseEnter={e => e.currentTarget.style.background = '#166534'}
                                onMouseLeave={e => e.currentTarget.style.background = '#15803D'}>
                                <ExternalLink size={13} /> Ir al pago
                            </a>
                            <p className="text-xs mt-3" style={{ color: '#94A3B8' }}>
                                Referencia: {paymentLink.reference} · Total: {formatCOP(paymentLink.amount_charged)}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Planes */}
            {plans && (
                <div className="mb-8">
                    <h2 className="text-sm font-bold uppercase tracking-widest mb-4" style={{ color: '#0B1E3F' }}>
                        Planes disponibles
                    </h2>
                    <div className="grid grid-cols-2 gap-6">
                        <PlanCard plan={plans.monthly} planKey="monthly" onSelect={handleSelectPlan} loading={loading} />
                        <PlanCard plan={plans.annual} planKey="annual" onSelect={handleSelectPlan} loading={loading} />
                    </div>
                </div>
            )}

            {/* Historial */}
            <div>
                <h2 className="text-sm font-bold uppercase tracking-widest mb-4" style={{ color: '#0B1E3F' }}>
                    Historial de pagos
                </h2>
                {history.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 rounded-xl" style={{ border: '1px solid #F1F5F9' }}>
                        <Clock size={24} style={{ color: '#CBD5E1', marginBottom: '8px' }} />
                        <p className="text-sm" style={{ color: '#94A3B8' }}>Aún no tienes pagos registrados</p>
                    </div>
                ) : (
                    <>
                        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #F1F5F9' }}>
                            <div className="grid px-6 py-3"
                                style={{ gridTemplateColumns: '2fr 0.8fr 1fr 0.8fr 1.2fr', background: '#FAFAFA', borderBottom: '1px solid #F1F5F9' }}>
                                {['Referencia', 'Plan', 'Total', 'Estado', 'Fecha'].map((h, i) => (
                                    <span key={i} className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#94A3B8', textAlign: i === 3 ? 'center' : 'left' }}>{h}</span>
                                ))}
                            </div>
                            {paginated.map((sub, i) => (
                                <div key={sub.id}
                                    className="grid px-6 py-3.5 items-center transition-all"
                                    style={{ gridTemplateColumns: '2fr 0.8fr 1fr 0.8fr 1.2fr', borderBottom: i < paginated.length - 1 ? '1px solid #F8FAFC' : 'none', background: '#FFFFFF' }}
                                    onMouseEnter={e => e.currentTarget.style.background = '#FAFAFA'}
                                    onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}>
                                    <p className="text-xs font-mono truncate pr-2" style={{ color: '#64748B' }}>{sub.reference}</p>
                                    <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>
                                        {sub.plan === 'monthly' ? 'Mensual' : 'Anual'}
                                    </p>
                                    <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>
                                        {formatCOP(sub.amount_charged)}
                                    </p>
                                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                                        <StatusBadge status={sub.status} />
                                    </div>
                                    <p className="text-sm" style={{ color: '#64748B' }}>
                                        {sub.paid_at ? formatDate(sub.paid_at) : formatDate(sub.created_at)}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <Pagination
                            page={page}
                            totalPages={totalPages}
                            totalItems={history.length}
                            pageSize={ITEMS_PER_PAGE}
                            onPageChange={setPage}
                            itemLabel="pagos"
                        />
                    </>
                )}
            </div>
        </div>
    )
}