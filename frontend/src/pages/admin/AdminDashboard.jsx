import { formatCOP, formatDate } from '../../utils/formatters'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Building2, TrendingUp, Crown, AlertCircle,
    Clock, ArrowRight, CheckCircle, Activity, BarChart2
} from 'lucide-react'
import adminApi from '../../services/adminApi'
import {
    AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, Tooltip, ResponsiveContainer
} from 'recharts'

const CustomTooltip = ({ active, payload, label, formatter }) => {
    if (!active || !payload?.length) return null
    return (
        <div style={{ background: '#0B1E3F', borderRadius: '8px', padding: '8px 12px', fontSize: '12px' }}>
            <p style={{ color: '#94A3B8', marginBottom: '4px', fontSize: '11px' }}>{label}</p>
            {payload.map((p, i) => (
                <p key={i} style={{ color: '#00D4FF', fontWeight: 700 }}>
                    {formatter ? formatter(p.value) : p.value}
                </p>
            ))}
        </div>
    )
}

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

export default function AdminDashboard() {
    const navigate = useNavigate()
    const [stats, setStats] = useState(null)
    const [chartData, setChartData] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        Promise.all([
            adminApi.get('/api/admin/stats'),
            adminApi.get('/api/admin/stats/chart'),
        ]).then(([statsRes, chartRes]) => {
            setStats(statsRes.data)
            setChartData(chartRes.data)
        }).catch(() => { }).finally(() => setLoading(false))
    }, [])

    if (loading) return (
        <div className="flex items-center justify-center min-h-screen">
            <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando...</p>
        </div>
    )

    const pieData = stats ? [
        { name: 'Activas', value: stats.active_companies, color: '#0B1E3F' },
        { name: 'Trial', value: stats.trial_companies, color: '#00D4FF' },
        { name: 'Vencidas', value: stats.expired_companies, color: '#94A3B8' },
    ].filter(d => d.value > 0) : []

    return (
        <div className="p-8">
            <div className="mb-8">
                <h1 className="text-2xl font-bold" style={{ color: '#0B1E3F' }}>Panel de administración</h1>
                <p className="text-sm mt-1" style={{ color: '#64748B' }}>Resumen general de Nubifact</p>
            </div>

            {/* Fila 1 — 4 métricas compactas */}
            <div className="grid grid-cols-4 gap-4 mb-6">
                {[
                    { label: 'Total empresas', value: stats?.total_companies, icon: Building2, color: '#0B1E3F', bg: '#EFF6FF' },
                    { label: 'Activas', value: stats?.active_companies, icon: CheckCircle, color: '#0B1E3F', bg: '#EFF6FF' },
                    { label: 'En trial', value: stats?.trial_companies, icon: Clock, color: '#0284C7', bg: '#F0FEFF' },
                    { label: 'Vencidas', value: stats?.expired_companies, icon: AlertCircle, color: '#DC2626', bg: '#FEF2F2' },
                ].map((m, i) => {
                    const Icon = m.icon
                    return (
                        <div key={i} className="rounded-xl p-4" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                            <div className="flex items-center justify-between mb-2">
                                <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#94A3B8' }}>{m.label}</p>
                                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: m.bg }}>
                                    <Icon size={13} style={{ color: m.color }} />
                                </div>
                            </div>
                            <p className="text-3xl font-black" style={{ color: '#0B1E3F' }}>{m.value ?? '—'}</p>
                        </div>
                    )
                })}
            </div>

            {/* Fila 2 — Gráficas principales */}
            <div className="grid grid-cols-3 gap-6 mb-6">

                {/* Ingresos mensuales */}
                <div className="col-span-2 rounded-xl p-6" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                    <div className="flex items-center justify-between mb-5">
                        <div className="flex items-center gap-2">
                            <Activity size={15} style={{ color: '#00D4FF' }} />
                            <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Ingresos mensuales</p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs" style={{ color: '#94A3B8' }}>Total acumulado</p>
                            <p className="text-sm font-black" style={{ color: '#0B1E3F' }}>{formatCOP(stats?.total_revenue)}</p>
                        </div>
                    </div>
                    <ResponsiveContainer width="100%" height={200}>
                        <AreaChart data={chartData}>
                            <defs>
                                <linearGradient id="adminIngresos" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#00D4FF" stopOpacity={0.15} />
                                    <stop offset="95%" stopColor="#00D4FF" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false}
                                tickFormatter={v => v === 0 ? '0' : `$${(v / 1000).toFixed(0)}k`} />
                            <Tooltip content={<CustomTooltip formatter={v => formatCOP(v)} />} />
                            <Area type="monotone" dataKey="ingresos" stroke="#00D4FF" strokeWidth={2} fill="url(#adminIngresos)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Dona — distribución empresas */}
                <div className="rounded-xl p-6" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                    <div className="flex items-center gap-2 mb-5">
                        <Crown size={15} style={{ color: '#00D4FF' }} />
                        <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Distribución</p>
                    </div>
                    <ResponsiveContainer width="100%" height={160}>
                        <PieChart>
                            <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={68} paddingAngle={3} dataKey="value">
                                {pieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                            </Pie>
                            <Tooltip content={({ active, payload }) => {
                                if (!active || !payload?.length) return null
                                const d = payload[0].payload
                                return (
                                    <div style={{ background: '#0B1E3F', borderRadius: '8px', padding: '8px 12px', fontSize: '12px' }}>
                                        <p style={{ color: '#00D4FF', fontWeight: 700 }}>{d.name}</p>
                                        <p style={{ color: '#F4F1EC' }}>{d.value} empresas</p>
                                    </div>
                                )
                            }} />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="flex flex-col gap-2 mt-3">
                        {[
                            { label: 'Activas', value: stats?.active_companies, color: '#0B1E3F', bg: '#EFF6FF' },
                            { label: 'Trial', value: stats?.trial_companies, color: '#00D4FF', bg: '#F0FEFF' },
                            { label: 'Vencidas', value: stats?.expired_companies, color: '#94A3B8', bg: '#F8FAFC' },
                        ].map((s, i) => (
                            <div key={i} className="flex items-center justify-between px-3 py-1.5 rounded-lg" style={{ background: s.bg }}>
                                <div className="flex items-center gap-2">
                                    <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: s.color }} />
                                    <span style={{ fontSize: '11px', color: s.color, fontWeight: 600 }}>{s.label}</span>
                                </div>
                                <span style={{ fontSize: '11px', fontWeight: 700, color: s.color }}>{s.value}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Fila 3 — Empresas nuevas + KPIs ingresos */}
            <div className="grid grid-cols-3 gap-6 mb-6">

                {/* Empresas nuevas por mes */}
                <div className="col-span-2 rounded-xl p-6" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                    <div className="flex items-center gap-2 mb-5">
                        <BarChart2 size={15} style={{ color: '#00D4FF' }} />
                        <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Empresas registradas por mes</p>
                    </div>
                    <ResponsiveContainer width="100%" height={180}>
                        <BarChart data={chartData} barSize={28}>
                            <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                            <Tooltip content={<CustomTooltip formatter={v => `${v} empresas`} />} />
                            <Bar dataKey="empresas" fill="#0B1E3F" radius={[5, 5, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* KPIs ingresos */}
                <div className="flex flex-col gap-4">
                    {[
                        { label: 'Ingresos este mes', value: formatCOP(stats?.monthly_revenue), icon: TrendingUp, color: '#0B1E3F', bg: '#EFF6FF', border: '#BAE6FD' },
                        { label: 'Ingresos totales', value: formatCOP(stats?.total_revenue), icon: Crown, color: '#0B1E3F', bg: '#F0FEFF', border: '#BAE6FD' },
                        { label: 'Total suscripciones', value: stats?.total_subscriptions, icon: CheckCircle, color: '#0B1E3F', bg: '#EFF6FF', border: '#BAE6FD' },
                    ].map((m, i) => {
                        const Icon = m.icon
                        return (
                            <div key={i} className="rounded-xl p-4 flex-1" style={{ background: m.bg, border: `1px solid ${m.border}` }}>
                                <div className="flex items-center gap-2 mb-1">
                                    <Icon size={13} style={{ color: m.color }} />
                                    <p className="text-xs font-semibold" style={{ color: '#64748B' }}>{m.label}</p>
                                </div>
                                <p className="text-xl font-black" style={{ color: '#0B1E3F' }}>{m.value ?? '—'}</p>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Tabla últimas empresas */}
            <div>
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold uppercase tracking-widest" style={{ color: '#0B1E3F' }}>
                        Últimas empresas registradas
                    </h2>
                    <button onClick={() => navigate('/admin/companies')}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                        style={{ background: '#FFFFFF', color: '#64748B', border: '1px solid #E2E8F0', cursor: 'pointer' }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#64748B' }}>
                        Ver todas <ArrowRight size={11} />
                    </button>
                </div>

                {!stats?.recent_companies?.length ? (
                    <div className="flex flex-col items-center justify-center py-12 rounded-xl"
                        style={{ border: '1px solid #F1F5F9', background: '#FFFFFF' }}>
                        <Building2 size={24} style={{ color: '#CBD5E1', marginBottom: '8px' }} />
                        <p className="text-sm" style={{ color: '#94A3B8' }}>Sin empresas registradas aún</p>
                    </div>
                ) : (
                    <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #F1F5F9', background: '#FFFFFF' }}>
                        <div className="grid px-6 py-3"
                            style={{ gridTemplateColumns: '2fr 1.5fr 0.8fr 1fr 1fr', background: '#FAFAFA', borderBottom: '1px solid #F1F5F9' }}>
                            {['Empresa', 'Email', 'Estado', 'Ingresos', 'Registro'].map((h, i) => (
                                <span key={i} className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#94A3B8' }}>{h}</span>
                            ))}
                        </div>
                        {stats.recent_companies.map((company, i) => (
                            <div key={company.id}
                                className="grid px-6 py-3.5 items-center transition-all cursor-pointer"
                                style={{ gridTemplateColumns: '2fr 1.5fr 0.8fr 1fr 1fr', borderBottom: i < stats.recent_companies.length - 1 ? '1px solid #F8FAFC' : 'none', background: '#FFFFFF' }}
                                onClick={() => navigate(`/admin/companies/${company.id}`)}
                                onMouseEnter={e => e.currentTarget.style.background = '#FAFAFA'}
                                onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}>
                                <div>
                                    <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{company.name}</p>
                                    <p className="text-xs" style={{ color: '#94A3B8' }}>NIT: {company.tax_id}</p>
                                </div>
                                <p className="text-sm truncate" style={{ color: '#64748B' }}>{company.email}</p>
                                <div style={{ display: 'flex' }}>
                                    <SubStatusBadge status={company.subscription_status} />
                                </div>
                                <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{formatCOP(company.total_revenue)}</p>
                                <p className="text-sm" style={{ color: '#64748B' }}>{formatDate(company.created_at)}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}