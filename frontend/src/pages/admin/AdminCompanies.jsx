import Field from '../../components/common/Field'
import { formatCOP, formatDate } from '../../utils/formatters'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Plus, Building2, Eye, ChevronLeft, ChevronRight, X } from 'lucide-react'
import adminApi from '../../services/adminApi'
import { toast } from '../../components/Toast'

const ITEMS_PER_PAGE = 10

const inputStyle = {
    width: '100%', padding: '8px 12px', borderRadius: '8px',
    border: '1px solid #E2E8F0', color: '#0B1E3F', background: '#FFFFFF',
    fontSize: '13px', outline: 'none', boxSizing: 'border-box'
}

const selectStyle = {
    ...inputStyle, cursor: 'pointer'
}

// ← FUERA del modal para evitar re-render en cada keystroke
function SubStatusBadge({ status }) {
    const map = {
        active: { label: 'Activa', bg: '#EFF6FF', color: '#0B1E3F', border: '#BAE6FD' },
        trial: { label: 'Trial', bg: '#F0FEFF', color: '#0284C7', border: '#BAE6FD' },
        expired: { label: 'Vencida', bg: '#FEF2F2', color: '#DC2626', border: '#FCA5A5' },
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

function CreateCompanyModal({ onClose, onSuccess }) {
    const [form, setForm] = useState({
        company_name: '', tax_id: '', email: '', password: '',
        user_name: '', phone: '', city: '', address: '',
        subscription_status: 'trial', trial_days: 30
    })
    const [saving, setSaving] = useState(false)

    const handleChange = (e) => {
        const { name, value } = e.target
        setForm(p => ({ ...p, [name]: value }))
    }

    const handleSubmit = async () => {
        if (!form.company_name || !form.tax_id || !form.email || !form.password || !form.user_name)
            return toast.error('Error', 'Completa los campos obligatorios')
        setSaving(true)
        try {
            await adminApi.post('/api/admin/companies', { ...form, trial_days: parseInt(form.trial_days) })
            toast.success('Listo', 'Empresa creada correctamente')
            onSuccess()
            onClose()
        } catch (err) {
            toast.error('Error', err.response?.data?.detail || 'No se pudo crear la empresa')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
            style={{ background: 'rgba(11,30,63,0.6)' }}
            onClick={e => { if (e.target === e.currentTarget) onClose() }}>
            <div className="rounded-2xl overflow-hidden"
                style={{ background: '#FFFFFF', maxWidth: '700px', width: '100%' }}>

                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4"
                    style={{ borderBottom: '2px solid #0B1E3F' }}>
                    <div>
                        <p className="text-base font-bold" style={{ color: '#0B1E3F' }}>Nueva empresa</p>
                        <p className="text-xs" style={{ color: '#94A3B8' }}>Completa los datos para crear la empresa y su usuario</p>
                    </div>
                    <button onClick={onClose}
                        className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                        style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <X size={15} />
                    </button>
                </div>

                {/* Body — 3 columnas sin scroll */}
                <div className="p-6 space-y-5">

                    {/* Fila 1 — Empresa */}
                    <div className="rounded-xl p-4" style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                        <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: '#00D4FF' }}>Empresa</p>
                        <div className="grid grid-cols-4 gap-3">
                            <div className="col-span-2">
                                <Field label="Razón social" name="company_name" placeholder="Empresa S.A.S" required
                                    value={form.company_name} onChange={handleChange} />
                            </div>
                            <Field label="NIT" name="tax_id" placeholder="900123456-1" required
                                value={form.tax_id} onChange={handleChange} />
                            <Field label="Ciudad" name="city" placeholder="Bogotá"
                                value={form.city} onChange={handleChange} />
                            <div className="col-span-2">
                                <Field label="Teléfono" name="phone" placeholder="3001234567"
                                    value={form.phone} onChange={handleChange} />
                            </div>
                            <div className="col-span-2">
                                <Field label="Dirección" name="address" placeholder="Calle 10 # 20-30"
                                    value={form.address} onChange={handleChange} />
                            </div>
                        </div>
                    </div>

                    {/* Fila 2 — Usuario + Suscripción en la misma fila */}
                    <div className="grid grid-cols-2 gap-4">

                        {/* Usuario */}
                        <div className="rounded-xl p-4" style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                            <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: '#00D4FF' }}>Usuario admin</p>
                            <div className="space-y-3">
                                <Field label="Nombre completo" name="user_name" placeholder="Juan Pérez" required
                                    value={form.user_name} onChange={handleChange} />
                                <Field label="Email" name="email" type="email" placeholder="empresa@correo.com" required
                                    value={form.email} onChange={handleChange} />
                                <Field label="Contraseña" name="password" type="password" placeholder="Mínimo 6 caracteres" required
                                    value={form.password} onChange={handleChange} />
                            </div>
                        </div>

                        {/* Suscripción */}
                        <div className="rounded-xl p-4" style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                            <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: '#00D4FF' }}>Suscripción</p>
                            <div className="space-y-3">
                                <div>
                                    <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: '#64748B' }}>
                                        Estado inicial
                                    </label>
                                    <select name="subscription_status" value={form.subscription_status} onChange={handleChange}
                                        style={{ ...inputStyle, cursor: 'pointer' }}
                                        onFocus={e => e.target.style.borderColor = '#00D4FF'}
                                        onBlur={e => e.target.style.borderColor = '#E2E8F0'}>
                                        <option value="trial">Trial</option>
                                        <option value="active">Activa</option>
                                        <option value="expired">Vencida</option>
                                    </select>
                                </div>
                                {form.subscription_status === 'trial' && (
                                    <div>
                                        <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: '#64748B' }}>
                                            Días de trial
                                        </label>
                                        <input type="number" name="trial_days" value={form.trial_days} onChange={handleChange}
                                            min="1" max="365" style={inputStyle}
                                            onFocus={e => e.target.style.borderColor = '#00D4FF'}
                                            onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
                                    </div>
                                )}

                                {/* Preview */}
                                <div className="rounded-xl p-3 mt-2" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                                    <p className="text-xs font-semibold mb-2" style={{ color: '#94A3B8' }}>Resumen</p>
                                    <div className="space-y-1.5">
                                        {[
                                            { label: 'Empresa', value: form.company_name || '—' },
                                            { label: 'NIT', value: form.tax_id || '—' },
                                            { label: 'Plan', value: form.subscription_status === 'trial' ? `Trial ${form.trial_days} días` : form.subscription_status === 'active' ? 'Activa' : 'Vencida' },
                                        ].map((item, i) => (
                                            <div key={i} className="flex items-center justify-between">
                                                <span className="text-xs" style={{ color: '#94A3B8' }}>{item.label}</span>
                                                <span className="text-xs font-semibold truncate ml-2" style={{ color: '#0B1E3F', maxWidth: '140px' }}>{item.value}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex gap-3 px-6 py-4" style={{ borderTop: '1px solid #F1F5F9' }}>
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
                        {saving ? 'Creando...' : 'Crear empresa'}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default function AdminCompanies() {
    const navigate = useNavigate()
    const [companies, setCompanies] = useState([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [page, setPage] = useState(1)
    const [showCreate, setShowCreate] = useState(false)

    useEffect(() => { fetchCompanies() }, [search, statusFilter])

    const fetchCompanies = async () => {
        setLoading(true)
        try {
            const params = new URLSearchParams()
            if (search) params.append('search', search)
            if (statusFilter !== 'all') params.append('status_filter', statusFilter)
            const res = await adminApi.get(`/api/admin/companies?${params}`)
            setCompanies(res.data)
            setPage(1)
        } catch {
            toast.error('Error', 'No se pudieron cargar las empresas')
        } finally {
            setLoading(false)
        }
    }

    const totalPages = Math.ceil(companies.length / ITEMS_PER_PAGE)
    const paginated = companies.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

    return (
        <div className="p-8">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: '#0B1E3F' }}>Empresas</h1>
                    <p className="text-sm mt-1" style={{ color: '#64748B' }}>{companies.length} empresas registradas</p>
                </div>
                <button onClick={() => setShowCreate(true)}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all"
                    style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: 'pointer' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#13315C'}
                    onMouseLeave={e => e.currentTarget.style.background = '#0B1E3F'}>
                    <Plus size={15} /> Nueva empresa
                </button>
            </div>

            {/* Filtros */}
            <div className="flex gap-3 mb-5">
                <div className="relative" style={{ maxWidth: '320px', flex: 1 }}>
                    <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#CBD5E1' }} />
                    <input type="text" value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Buscar empresa, NIT o email..."
                        className="w-full pl-10 pr-4 py-2 rounded-lg text-sm border focus:outline-none transition-all"
                        style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                        onFocus={e => e.target.style.borderColor = '#00D4FF'}
                        onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
                </div>
                <div className="flex gap-2">
                    {[
                        { value: 'all', label: 'Todas' },
                        { value: 'active', label: 'Activas' },
                        { value: 'trial', label: 'Trial' },
                        { value: 'expired', label: 'Vencidas' },
                    ].map(f => (
                        <button key={f.value} onClick={() => setStatusFilter(f.value)}
                            className="px-4 py-2 rounded-lg text-sm font-semibold transition-all"
                            style={{
                                background: statusFilter === f.value ? '#0B1E3F' : '#FFFFFF',
                                color: statusFilter === f.value ? '#00D4FF' : '#64748B',
                                border: '1px solid #E2E8F0', cursor: 'pointer'
                            }}>
                            {f.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Tabla */}
            {loading ? (
                <div className="flex items-center justify-center py-24">
                    <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando empresas...</p>
                </div>
            ) : companies.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 rounded-xl"
                    style={{ border: '1px solid #F1F5F9', background: '#FFFFFF' }}>
                    <Building2 size={24} style={{ color: '#CBD5E1', marginBottom: '8px' }} />
                    <p className="text-sm" style={{ color: '#94A3B8' }}>Sin resultados</p>
                </div>
            ) : (
                <>
                    <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #F1F5F9', background: '#FFFFFF' }}>
                        <div className="grid px-6 py-3"
                            style={{ gridTemplateColumns: '2fr 1.5fr 0.7fr 0.6fr 1fr 1fr 48px', background: '#FAFAFA', borderBottom: '1px solid #F1F5F9' }}>
                            {['Empresa', 'Email', 'Estado', 'Activa', 'Ingresos', 'Registro', ''].map((h, i) => (
                                <span key={i} className="text-xs font-semibold uppercase tracking-wide"
                                    style={{ color: '#94A3B8', textAlign: i === 2 || i === 3 ? 'center' : 'left' }}>{h}</span>
                            ))}
                        </div>

                        {paginated.map((company, i) => (
                            <div key={company.id}
                                className="grid px-6 py-3.5 items-center transition-all"
                                style={{ gridTemplateColumns: '2fr 1.5fr 0.7fr 0.6fr 1fr 1fr 48px', borderBottom: i < paginated.length - 1 ? '1px solid #F8FAFC' : 'none', background: '#FFFFFF' }}
                                onMouseEnter={e => e.currentTarget.style.background = '#FAFAFA'}
                                onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}>
                                <div>
                                    <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{company.name}</p>
                                    <p className="text-xs" style={{ color: '#94A3B8' }}>NIT: {company.tax_id}</p>
                                </div>
                                <p className="text-sm truncate" style={{ color: '#64748B' }}>{company.email}</p>
                                <div style={{ display: 'flex', justifyContent: 'center' }}>
                                    <SubStatusBadge status={company.subscription_status} />
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'center' }}>
                                    <span style={{
                                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                        padding: '2px 8px', borderRadius: '5px', fontSize: '10px', fontWeight: 700,
                                        background: company.is_active ? '#EFF6FF' : '#FEF2F2',
                                        color: company.is_active ? '#0B1E3F' : '#DC2626',
                                        border: `1px solid ${company.is_active ? '#BAE6FD' : '#FCA5A5'}`,
                                        whiteSpace: 'nowrap'
                                    }}>
                                        {company.is_active ? 'Sí' : 'No'}
                                    </span>
                                </div>
                                <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{formatCOP(company.total_revenue)}</p>
                                <p className="text-sm" style={{ color: '#64748B' }}>{formatDate(company.created_at)}</p>
                                <button onClick={() => navigate(`/admin/companies/${company.id}`)}
                                    title="Ver detalle"
                                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                                    style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                                    onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                                    <Eye size={13} />
                                </button>
                            </div>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center justify-between mt-5">
                            <p className="text-xs" style={{ color: '#94A3B8' }}>
                                {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min(page * ITEMS_PER_PAGE, companies.length)} de {companies.length} empresas
                            </p>
                            <div className="flex items-center gap-1.5">
                                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                                    style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', color: page === 1 ? '#CBD5E1' : '#0B1E3F', cursor: page === 1 ? 'not-allowed' : 'pointer' }}>
                                    <ChevronLeft size={14} />
                                </button>
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                                    <button key={n} onClick={() => setPage(n)}
                                        className="w-7 h-7 rounded-lg text-xs font-semibold transition-all"
                                        style={{ background: page === n ? '#0B1E3F' : '#FFFFFF', color: page === n ? '#00D4FF' : '#64748B', border: '1px solid #E2E8F0', cursor: 'pointer' }}>
                                        {n}
                                    </button>
                                ))}
                                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                                    style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', color: page === totalPages ? '#CBD5E1' : '#0B1E3F', cursor: page === totalPages ? 'not-allowed' : 'pointer' }}>
                                    <ChevronRight size={14} />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}

            {showCreate && (
                <CreateCompanyModal
                    onClose={() => setShowCreate(false)}
                    onSuccess={fetchCompanies}
                />
            )}
        </div>
    )
}