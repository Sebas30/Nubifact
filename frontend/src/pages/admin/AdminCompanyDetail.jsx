import { formatCOP, formatDate } from '../../utils/formatters'
import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Building2, Crown, Power, Trash2, RefreshCw, CheckCircle, Clock, AlertCircle, X, Users } from 'lucide-react'
import adminApi from '../../services/adminApi'
import { toast } from '../../components/Toast'

function SubStatusBadge({ status }) {
    const map = {
        active: { label: 'Activa', bg: '#F0FDF4', color: '#15803D', border: '#86EFAC' },
        trial: { label: 'Trial', bg: '#EFF6FF', color: '#0284C7', border: '#BAE6FD' },
        expired: { label: 'Vencida', bg: '#FEF2F2', color: '#DC2626', border: '#FCA5A5' },
        paid: { label: 'Pagado', bg: '#F0FDF4', color: '#15803D', border: '#86EFAC' },
        pending: { label: 'Pendiente', bg: '#FEF9EC', color: '#B45309', border: '#FDE68A' },
        failed: { label: 'Fallido', bg: '#FEF2F2', color: '#DC2626', border: '#FCA5A5' },
    }
    const m = map[status] || { label: status, bg: '#F8FAFC', color: '#64748B', border: '#E2E8F0' }
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            padding: '2px 8px', borderRadius: '5px', fontSize: '10px', fontWeight: 700,
            background: m.bg, color: m.color, border: `1px solid ${m.border}`, whiteSpace: 'nowrap'
        }}>
            {m.label}
        </span>
    )
}

function UpdateSubModal({ company, onClose, onSuccess }) {
    const [form, setForm] = useState({ subscription_status: company.subscription_status, days: 30 })
    const [saving, setSaving] = useState(false)

    const handleSubmit = async () => {
        setSaving(true)
        try {
            await adminApi.put(`/api/admin/companies/${company.id}/subscription`, {
                subscription_status: form.subscription_status,
                days: parseInt(form.days)
            })
            toast.success('Listo', 'Suscripción actualizada correctamente')
            onSuccess()
            onClose()
        } catch (err) {
            toast.error('Error', err.response?.data?.detail || 'No se pudo actualizar')
        } finally {
            setSaving(false)
        }
    }

    const selectStyle = {
        width: '100%', padding: '8px 12px', borderRadius: '8px',
        border: '1px solid #E2E8F0', color: '#0B1E3F', background: '#FFFFFF',
        fontSize: '13px', outline: 'none'
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
            style={{ background: 'rgba(11,30,63,0.5)' }}
            onClick={e => { if (e.target === e.currentTarget) onClose() }}>
            <div className="rounded-2xl overflow-hidden" style={{ background: '#FFFFFF', maxWidth: '440px', width: '100%' }}>
                <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <div>
                        <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Actualizar suscripción</p>
                        <p className="text-xs" style={{ color: '#94A3B8' }}>{company.name}</p>
                    </div>
                    <button onClick={onClose}
                        className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                        style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <X size={15} />
                    </button>
                </div>
                <div className="p-6 space-y-4">
                    <div>
                        <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: '#64748B' }}>
                            Nuevo estado
                        </label>
                        <select value={form.subscription_status}
                            onChange={e => setForm(p => ({ ...p, subscription_status: e.target.value }))}
                            style={selectStyle}
                            onFocus={e => e.target.style.borderColor = '#00D4FF'}
                            onBlur={e => e.target.style.borderColor = '#E2E8F0'}>
                            <option value="trial">Trial</option>
                            <option value="active">Activa</option>
                            <option value="expired">Vencida</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: '#64748B' }}>
                            {form.subscription_status === 'trial' ? 'Días de trial' : form.subscription_status === 'active' ? 'Días de acceso' : 'N/A'}
                        </label>
                        <input type="number" value={form.days} min="1" max="365"
                            onChange={e => setForm(p => ({ ...p, days: e.target.value }))}
                            disabled={form.subscription_status === 'expired'}
                            className="w-full px-3 py-2 rounded-lg text-sm border focus:outline-none transition-all"
                            style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: form.subscription_status === 'expired' ? '#F8FAFC' : '#FFFFFF' }}
                            onFocus={e => e.target.style.borderColor = '#00D4FF'}
                            onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
                    </div>
                </div>
                <div className="flex gap-3 px-6 pb-6">
                    <button onClick={onClose}
                        className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all"
                        style={{ background: '#FFFFFF', color: '#64748B', border: '1px solid #E2E8F0', cursor: 'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                        onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}>
                        Cancelar
                    </button>
                    <button onClick={handleSubmit} disabled={saving}
                        className="flex-1 py-2.5 rounded-xl text-sm font-bold transition-all"
                        style={{ background: saving ? '#F1F5F9' : '#0B1E3F', color: saving ? '#94A3B8' : '#00D4FF', border: 'none', cursor: saving ? 'not-allowed' : 'pointer' }}
                        onMouseEnter={e => { if (!saving) e.currentTarget.style.background = '#13315C' }}
                        onMouseLeave={e => { if (!saving) e.currentTarget.style.background = '#0B1E3F' }}>
                        {saving ? 'Guardando...' : 'Guardar cambios'}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default function AdminCompanyDetail() {
    const { id } = useParams()
    const navigate = useNavigate()
    const [company, setCompany] = useState(null)
    const [loading, setLoading] = useState(true)
    const [toggling, setToggling] = useState(false)
    const [showSubModal, setShowSubModal] = useState(false)

    useEffect(() => { fetchCompany() }, [id])

    const fetchCompany = async () => {
        setLoading(true)
        try {
            const res = await adminApi.get(`/api/admin/companies/${id}`)
            setCompany(res.data)
        } catch {
            toast.error('Error', 'No se pudo cargar la empresa')
            navigate('/admin/companies')
        } finally {
            setLoading(false)
        }
    }

    const handleToggle = async () => {
        const action = company.is_active ? 'desactivar' : 'activar'
        const actionLabel = company.is_active ? 'Desactivar' : 'Activar'
        const confirmColor = company.is_active ? '#B45309' : '#15803D'
        const confirmColorHover = company.is_active ? '#92400E' : '#166534'

        const confirmed = await toast.confirm(
            `¿${actionLabel} empresa?`,
            `Se ${action}á el acceso de "${company.name}" al sistema`,
            { confirmLabel: actionLabel, confirmColor, confirmColorHover }
        )
        if (!confirmed) return
        setToggling(true)
        try {
            await adminApi.put(`/api/admin/companies/${id}/toggle`)
            toast.success('Listo', `Empresa ${action}da correctamente`)
            fetchCompany()
        } catch (err) {
            toast.error('Error', err.response?.data?.detail || 'No se pudo actualizar')
        } finally {
            setToggling(false)
        }
    }

    const handleDelete = async () => {
        const confirmed = await toast.confirm(
            '¿Eliminar empresa?',
            `Se eliminará permanentemente "${company.name}" y todos sus datos`,
            { confirmLabel: 'Eliminar', confirmColor: '#EF4444', confirmColorHover: '#DC2626' }
        )
        if (!confirmed) return
        try {
            await adminApi.delete(`/api/admin/companies/${id}`)
            toast.success('Listo', 'Empresa eliminada')
            navigate('/admin/companies')
        } catch (err) {
            toast.error('Error', err.response?.data?.detail || 'No se pudo eliminar')
        }
    }

    if (loading) return (
        <div className="flex items-center justify-center min-h-screen">
            <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando...</p>
        </div>
    )

    if (!company) return null

    return (
        <div className="p-8">

            {/* Header */}
            <div className="flex items-start justify-between mb-8">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/admin/companies')}
                        className="w-9 h-9 rounded-lg flex items-center justify-center transition-all"
                        style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#64748B' }}
                        onMouseEnter={e => { e.currentTarget.style.background = '#F8FAFC'; e.currentTarget.style.borderColor = '#00D4FF' }}
                        onMouseLeave={e => { e.currentTarget.style.background = '#FFFFFF'; e.currentTarget.style.borderColor = '#E2E8F0' }}>
                        <ArrowLeft size={16} />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold" style={{ color: '#0B1E3F' }}>{company.name}</h1>
                        <p className="text-sm mt-0.5" style={{ color: '#64748B' }}>NIT: {company.tax_id} · {company.email}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={() => setShowSubModal(true)}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
                        style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: 'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#13315C'}
                        onMouseLeave={e => e.currentTarget.style.background = '#0B1E3F'}>
                        <Crown size={14} /> Gestionar suscripción
                    </button>
                    <button onClick={handleToggle} disabled={toggling}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
                        style={{
                            background: company.is_active ? '#FEF9EC' : '#F0FDF4',
                            color: company.is_active ? '#B45309' : '#15803D',
                            border: `1px solid ${company.is_active ? '#FDE68A' : '#86EFAC'}`,
                            cursor: toggling ? 'not-allowed' : 'pointer'
                        }}>
                        {toggling ? <RefreshCw size={14} className="animate-spin" /> : <Power size={14} />}
                        {company.is_active ? 'Desactivar' : 'Activar'}
                    </button>
                    <button onClick={handleDelete}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
                        style={{ background: '#FEF2F2', color: '#DC2626', border: '1px solid #FCA5A5', cursor: 'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#FEE2E2'}
                        onMouseLeave={e => e.currentTarget.style.background = '#FEF2F2'}>
                        <Trash2 size={14} /> Eliminar
                    </button>
                </div>
            </div>

            {/* Info + Stats */}
            <div className="grid grid-cols-4 gap-4 mb-6">
                {[
                    {
                        label: 'Estado suscripción',
                        value: company.subscription_label,
                        icon: company.subscription_status === 'active' ? CheckCircle : company.subscription_status === 'trial' ? Clock : AlertCircle,
                        color: company.subscription_status === 'active' ? '#15803D' : company.subscription_status === 'trial' ? '#0284C7' : '#DC2626',
                        bg: company.subscription_status === 'active' ? '#F0FDF4' : company.subscription_status === 'trial' ? '#EFF6FF' : '#FEF2F2',
                    },
                    { label: 'Total ingresos', value: formatCOP(company.total_revenue), icon: Crown, color: '#0B1E3F', bg: '#EFF6FF' },
                    { label: 'Usuarios', value: company.users_count, icon: Users, color: '#0B1E3F', bg: '#EFF6FF' },
                    { label: 'Registro', value: formatDate(company.created_at), icon: Building2, color: '#0B1E3F', bg: '#EFF6FF' },
                ].map((m, i) => {
                    const Icon = m.icon
                    return (
                        <div key={i} className="rounded-xl p-5" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                            <div className="flex items-center justify-between mb-2">
                                <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#64748B' }}>{m.label}</p>
                                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: m.bg }}>
                                    <Icon size={15} style={{ color: m.color }} />
                                </div>
                            </div>
                            <p className="text-lg font-black" style={{ color: '#0B1E3F' }}>{m.value}</p>
                        </div>
                    )
                })}
            </div>

            <div className="grid grid-cols-2 gap-6">

                {/* Historial suscripciones */}
                <div>
                    <h2 className="text-sm font-bold uppercase tracking-widest mb-4" style={{ color: '#0B1E3F' }}>
                        Historial de suscripciones
                    </h2>
                    {company.subscriptions?.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8 rounded-xl" style={{ border: '1px solid #F1F5F9', background: '#FFFFFF' }}>
                            <Crown size={20} style={{ color: '#CBD5E1', marginBottom: '8px' }} />
                            <p className="text-sm" style={{ color: '#94A3B8' }}>Sin suscripciones</p>
                        </div>
                    ) : (
                        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #F1F5F9', background: '#FFFFFF' }}>
                            <div className="grid px-4 py-3"
                                style={{ gridTemplateColumns: '1fr 1fr 0.8fr 1fr', background: '#FAFAFA', borderBottom: '1px solid #F1F5F9' }}>
                                {['Plan', 'Monto', 'Estado', 'Fecha pago'].map((h, i) => (
                                    <span key={i} className="text-xs font-semibold uppercase tracking-wide"
                                        style={{ color: '#94A3B8', textAlign: i === 2 ? 'center' : 'left' }}>{h}</span>
                                ))}
                            </div>
                            {company.subscriptions.map((sub, i) => (
                                <div key={sub.id}
                                    className="grid px-4 py-3 items-center"
                                    style={{ gridTemplateColumns: '1fr 1fr 0.8fr 1fr', borderBottom: i < company.subscriptions.length - 1 ? '1px solid #F8FAFC' : 'none' }}>
                                    <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>
                                        {sub.plan === 'monthly' ? 'Mensual' : sub.plan === 'annual' ? 'Anual' : sub.plan}
                                    </p>
                                    <p className="text-sm" style={{ color: '#64748B' }}>{formatCOP(sub.amount_charged)}</p>
                                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                                        <SubStatusBadge status={sub.status} />
                                    </div>
                                    <p className="text-sm" style={{ color: '#64748B' }}>{formatDate(sub.paid_at)}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Usuarios */}
                <div>
                    <h2 className="text-sm font-bold uppercase tracking-widest mb-4" style={{ color: '#0B1E3F' }}>
                        Usuarios de la empresa
                    </h2>
                    {company.users?.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8 rounded-xl" style={{ border: '1px solid #F1F5F9', background: '#FFFFFF' }}>
                            <Users size={20} style={{ color: '#CBD5E1', marginBottom: '8px' }} />
                            <p className="text-sm" style={{ color: '#94A3B8' }}>Sin usuarios</p>
                        </div>
                    ) : (
                        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #F1F5F9', background: '#FFFFFF' }}>
                            <div className="grid px-4 py-3"
                                style={{ gridTemplateColumns: '1.5fr 2fr 1fr', background: '#FAFAFA', borderBottom: '1px solid #F1F5F9' }}>
                                {['Nombre', 'Email', 'Rol'].map((h, i) => (
                                    <span key={i} className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#94A3B8' }}>{h}</span>
                                ))}
                            </div>
                            {company.users.map((user, i) => (
                                <div key={user.id}
                                    className="grid px-4 py-3 items-center"
                                    style={{ gridTemplateColumns: '1.5fr 2fr 1fr', borderBottom: i < company.users.length - 1 ? '1px solid #F8FAFC' : 'none' }}>
                                    <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{user.name}</p>
                                    <p className="text-sm truncate" style={{ color: '#64748B' }}>{user.email}</p>
                                    <span style={{
                                        display: 'inline-flex', padding: '2px 8px', borderRadius: '5px',
                                        fontSize: '10px', fontWeight: 700,
                                        background: '#EFF6FF', color: '#0B1E3F', border: '1px solid #BAE6FD'
                                    }}>
                                        {user.role || 'admin'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {showSubModal && (
                <UpdateSubModal
                    company={company}
                    onClose={() => setShowSubModal(false)}
                    onSuccess={fetchCompany}
                />
            )}
        </div>
    )
}