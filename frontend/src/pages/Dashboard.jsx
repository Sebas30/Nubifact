import { formatCOP } from '../utils/formatters'

import { useState, useEffect } from 'react'

import { useAuth } from '../context/AuthContext'

import { useNavigate, useLocation, Outlet } from 'react-router-dom'

import { toast } from '../components/Toast'

import CloudLogo from '../components/CloudLogo'

import ParticlesBackground from '../components/ParticlesBackground'

import SubscriptionBanner from '../components/SubscriptionBanner'

import api from '../services/api'

import {

  LayoutDashboard, Users, FileText,

  Package, CreditCard, LogOut,

  ChevronLeft, ChevronRight, TrendingUp,

  BarChart2, Activity, UserCircle,

  CheckCircle, Clock, AlertCircle, ArrowRight,

  ReceiptText, Crown, UserCog, FileCheck 

} from 'lucide-react'

import {

  AreaChart, Area, BarChart, Bar,

  XAxis, YAxis, Tooltip, ResponsiveContainer,

  PieChart, Pie, Cell

} from 'recharts'



const navItems = [

  { label: 'Inicio', path: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'contador', 'vendedor'] },

  { label: 'Clientes', path: '/dashboard/clients', icon: Users, roles: ['admin', 'contador', 'vendedor'] },

  { label: 'Facturas', path: '/dashboard/invoices', icon: FileText, roles: ['admin', 'contador', 'vendedor'] },

  { label: 'Notas crédito', path: '/dashboard/credit-notes', icon: ReceiptText, roles: ['admin', 'contador'] },

    { label: 'Doc. soporte', path: '/dashboard/support-documents', icon: FileCheck, roles: ['admin', 'contador'] },

  { label: 'Notas de ajuste', path: '/dashboard/adjustment-notes', icon: ReceiptText, roles: ['admin', 'contador'] },

  { label: 'Inventario', path: '/dashboard/inventory', icon: Package, roles: ['admin', 'contador', 'vendedor'] },

  { label: 'Pagos', path: '/dashboard/payments', icon: CreditCard, roles: ['admin', 'contador'] },

  { label: 'Suscripción', path: '/dashboard/subscription', icon: Crown, roles: ['admin'] },

  { label: 'Usuarios', path: '/dashboard/users', icon: UserCog, roles: ['admin'] },

  { label: 'Perfil', path: '/dashboard/profile', icon: UserCircle, roles: ['admin', 'contador', 'vendedor'] },

]



const CustomTooltip = ({ active, payload, label, formatter }) => {

  if (!active || !payload?.length) return null

  return (

    <div style={{ background: '#0B1E3F', border: 'none', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', color: '#F4F1EC' }}>

      <p style={{ color: '#94A3B8', marginBottom: '4px', fontSize: '11px' }}>{label}</p>

      {payload.map((p, i) => (

        <p key={i} style={{ color: '#00D4FF', fontWeight: 700 }}>{formatter ? formatter(p.value) : p.value}</p>

      ))}

    </div>

  )

}



export default function Dashboard() {

  const { user, logout } = useAuth()

  const navigate = useNavigate()

  const location = useLocation()

  const [collapsed, setCollapsed] = useState(false)

  const [totalClients, setTotalClients] = useState(0)

  const [facturasMes, setFacturasMes] = useState(0)

  const [ingresosMes, setIngresosMes] = useState(0)

  const [areaData, setAreaData] = useState([])

  const [barData, setBarData] = useState([])

  const [paymentStats, setPaymentStats] = useState(null)

  const [loadingStats, setLoadingStats] = useState(true)

  const isHome = location.pathname === '/dashboard'

  const userRole = user?.role || 'admin'

  const canSeePayments = ['admin', 'contador'].includes(userRole)



  useEffect(() => {

    if (isHome) fetchStats()

  }, [isHome])



  const fetchStats = async () => {

    setLoadingStats(true)

    try {

      const requests = [

        api.get('/api/clients/'),

        api.get('/api/invoices/stats/dashboard'),

      ]

      if (canSeePayments) requests.push(api.get('/api/payments/stats'))



      const [clientsRes, statsRes, payStatsRes] = await Promise.all(requests)

      setTotalClients(clientsRes.data.length)

      setFacturasMes(statsRes.data.facturas_mes)

      setIngresosMes(statsRes.data.ingresos_mes)

      setAreaData(statsRes.data.meses.map(m => ({ mes: m.mes, ingresos: m.ingresos })))

      setBarData(statsRes.data.meses.map(m => ({ mes: m.mes, facturas: m.facturas })))

      if (payStatsRes) setPaymentStats(payStatsRes.data)

    } catch {

      setTotalClients(0)

    } finally {

      setLoadingStats(false)

    }

  }



  const allMetrics = [

    { label: 'Total clientes', value: totalClients.toString(), hint: 'clientes registrados', icon: Users, accent: '#0B1E3F', accentBg: '#EFF6FF', roles: ['admin', 'contador', 'vendedor'] },

    { label: 'Facturas del mes', value: facturasMes.toString(), hint: 'facturas validadas', icon: FileText, accent: '#0B1E3F', accentBg: '#EFF6FF', roles: ['admin', 'contador', 'vendedor'] },

    { label: 'Ingresos del mes', value: formatCOP(ingresosMes), hint: 'pesos colombianos', icon: TrendingUp, accent: '#15803D', accentBg: '#F0FDF4', roles: ['admin', 'contador', 'vendedor'] },

    { label: 'Cartera pendiente', value: paymentStats ? formatCOP(paymentStats.total_pending) : '', hint: `${paymentStats?.count_pending || 0} facturas por cobrar`, icon: AlertCircle, accent: '#B45309', accentBg: '#FEF9EC', roles: ['admin', 'contador'] },

  ]



  const metrics = allMetrics.filter(m => m.roles.includes(userRole))



  const pieData = paymentStats ? [

    { name: 'Pagadas', value: paymentStats.count_paid, color: '#0B1E3F' },

    { name: 'Parciales', value: paymentStats.count_partial, color: '#00D4FF' },

    { name: 'Pendientes', value: paymentStats.count_pending, color: '#94A3B8' },

  ].filter(d => d.value > 0) : []



  const recaudoData = paymentStats ? [

    { label: 'Recaudado', value: paymentStats.total_paid, color: '#0B1E3F' },

    { label: 'Pendiente', value: paymentStats.total_pending, color: '#00D4FF' },

  ] : []



  const totalFacturado = paymentStats ? paymentStats.total_invoiced : 0

  const porcentajeRecaudado = totalFacturado > 0 ? Math.round((paymentStats.total_paid / totalFacturado) * 100) : 0



  const quickActions = [

    { label: 'Nueva factura', desc: 'Emite una factura electrónica', icon: FileText, path: '/dashboard/invoices/new', roles: ['admin', 'contador', 'vendedor'] },

    { label: 'Nuevo cliente', desc: 'Registra un cliente nuevo', icon: Users, path: '/dashboard/clients', roles: ['admin', 'contador', 'vendedor'] },

    { label: 'Ver pagos', desc: 'Revisa los cobros pendientes', icon: CreditCard, path: '/dashboard/payments', roles: ['admin', 'contador'] },

    { label: 'Notas crédito', desc: 'Gestiona notas crédito', icon: ReceiptText, path: '/dashboard/credit-notes', roles: ['admin', 'contador'] },

    { label: 'Ver inventario', desc: 'Consulta tu stock', icon: Package, path: '/dashboard/inventory', roles: ['admin', 'contador', 'vendedor'] },

    { label: 'Gestionar usuarios', desc: 'Administra tu equipo', icon: UserCog, path: '/dashboard/users', roles: ['admin'] },

  ].filter(item => item.roles.includes(userRole)).slice(0, 3)



  const handleLogout = () => {

    logout()

    toast.info('Sesión cerrada', 'Hasta pronto')

    navigate('/login')

  }



  const sidebarW = collapsed ? '64px' : '256px'

  const mainML = collapsed ? '64px' : '256px'



  return (

    <div className="flex min-h-screen" style={{ background: '#FFFFFF' }}>



      {/*  SIDEBAR  */}

      <aside className="flex flex-col fixed top-0 left-0 h-full z-20 transition-all duration-300"

        style={{ background: '#0B1E3F', width: sidebarW, overflow: 'hidden', position: 'fixed' }}>

        <ParticlesBackground />



        <div className="relative z-10 flex items-center px-4 py-5 border-b"

          style={{ borderColor: '#13315C', gap: collapsed ? '0' : '12px', justifyContent: collapsed ? 'center' : 'flex-start' }}>

          <CloudLogo size={collapsed ? 28 : 40} />

          {!collapsed && (

            <div>

              <p className="text-base font-black tracking-tight leading-tight" style={{ color: '#F4F1EC' }}>

                Nubi<span style={{ color: '#00D4FF' }}>fact</span>

              </p>

              <p className="text-xs leading-tight" style={{ color: '#4A5568' }}>Sistema de gestión</p>

            </div>

          )}

        </div>



        <nav className="relative z-10 flex flex-col gap-1 px-2 py-4 flex-1">

          {navItems

            .filter(item => item.roles.includes(userRole))

            .map(item => {

              const active = location.pathname === item.path ||

                (item.path !== '/dashboard' && location.pathname.startsWith(item.path))

              const Icon = item.icon

              return (

                <button key={item.path} onClick={() => navigate(item.path)}

                  title={collapsed ? item.label : ''}

                  className="flex items-center gap-3 rounded-lg text-sm font-medium transition-all w-full"

                  style={{

                    background: active ? '#13315C' : 'transparent',

                    color: active ? '#00D4FF' : '#8899AA',

                    cursor: 'pointer', border: 'none',

                    padding: collapsed ? '10px 0' : '10px 12px',

                    justifyContent: collapsed ? 'center' : 'flex-start'

                  }}

                  onMouseEnter={e => { if (!active) e.currentTarget.style.background = '#13315C55' }}

                  onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent' }}>

                  <Icon size={17} />

                  {!collapsed && item.label}

                </button>

              )

            })}

        </nav>



        {!collapsed && (

          <div className="relative z-10 px-4 py-3 border-t" style={{ borderColor: '#13315C' }}>

            <div className="flex items-center gap-3 mb-3">

              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0"

                style={{ background: '#13315C', color: '#00D4FF' }}>

                {user?.user?.charAt(0).toUpperCase()}

              </div>

              <div className="min-w-0">

                <p className="text-xs font-semibold truncate" style={{ color: '#F4F1EC' }}>{user?.user}</p>

                <p className="text-xs truncate" style={{ color: '#4A5568' }}>{user?.email || 'Administrador'}</p>

              </div>

            </div>

            <button onClick={handleLogout}

              className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-all"

              style={{ color: '#8899AA', background: 'transparent', border: 'none', cursor: 'pointer' }}

              onMouseEnter={e => { e.currentTarget.style.background = '#13315C55'; e.currentTarget.style.color = '#F4F1EC' }}

              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#8899AA' }}>

              <LogOut size={15} />Cerrar sesión

            </button>

          </div>

        )}



        {collapsed && (

          <div className="relative z-10 flex justify-center py-3 border-t" style={{ borderColor: '#13315C' }}>

            <button onClick={handleLogout} title="Cerrar sesión"

              className="p-2 rounded-lg transition-all"

              style={{ color: '#8899AA', background: 'transparent', border: 'none', cursor: 'pointer' }}

              onMouseEnter={e => { e.currentTarget.style.background = '#13315C55' }}

              onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}>

              <LogOut size={17} />

            </button>

          </div>

        )}

      </aside>



      {/* Botón colapsar */}

      <button onClick={() => setCollapsed(!collapsed)}

        className="fixed z-30 w-6 h-6 rounded-full flex items-center justify-center shadow-md transition-all duration-300"

        style={{ background: '#00D4FF', border: 'none', cursor: 'pointer', color: '#0B1E3F', top: '80px', left: collapsed ? '52px' : '244px' }}>

        {collapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}

      </button>



      {/*  MAIN  */}

      <main className="flex-1 min-h-screen transition-all duration-300" style={{ marginLeft: mainML, background: '#FFFFFF' }}>

        <SubscriptionBanner />



        {isHome ? (

          <div className="p-8">



            {/* Header */}

            <div className="mb-8">

              <h1 className="text-2xl font-bold" style={{ color: '#0B1E3F' }}>Bienvenido, {user?.user}</h1>

              <p className="text-sm mt-1" style={{ color: '#64748B' }}>Resumen de tu empresa al día de hoy</p>

            </div>



            {/* Métricas */}

            <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: `repeat(${metrics.length}, 1fr)` }}>

              {metrics.map((m, i) => {

                const Icon = m.icon

                return (

                  <div key={i} className="rounded-xl p-5" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>

                    <div className="flex items-center justify-between mb-3">

                      <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#64748B' }}>{m.label}</p>

                      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: m.accentBg }}>

                        <Icon size={15} style={{ color: m.accent }} />

                      </div>

                    </div>

                    {loadingStats ? (

                      <div className="h-8 rounded-lg animate-pulse mb-1" style={{ background: '#F1F5F9', width: '60%' }} />

                    ) : (

                      <p className="text-2xl font-black mb-1 truncate" style={{ color: '#0B1E3F' }}>{m.value}</p>

                    )}

                    <p className="text-xs" style={{ color: '#94A3B8' }}>{m.hint}</p>

                  </div>

                )

              })}

            </div>



            {/* Accesos rápidos */}

            <div className="grid grid-cols-3 gap-3 mb-6">

              {quickActions.map((item, i) => {

                const Icon = item.icon

                return (

                  <button key={i} onClick={() => navigate(item.path)}

                    className="flex items-center justify-between p-4 rounded-xl text-left transition-all w-full"

                    style={{ background: '#FAFAFA', border: '1px solid #E2E8F0', cursor: 'pointer' }}

                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.background = '#F0FEFF' }}

                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.background = '#FAFAFA' }}>

                    <div className="flex items-center gap-3">

                      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: '#EFF6FF' }}>

                        <Icon size={15} style={{ color: '#0B1E3F' }} />

                      </div>

                      <div>

                        <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{item.label}</p>

                        <p className="text-xs" style={{ color: '#94A3B8' }}>{item.desc}</p>

                      </div>

                    </div>

                    <ArrowRight size={14} style={{ color: '#CBD5E1' }} />

                  </button>

                )

              })}

            </div>



            {/* Gráficas  visibles para todos */}

            <div className="grid grid-cols-2 gap-6 mb-6">

              <div className="rounded-xl p-6" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>

                <div className="flex items-center gap-2 mb-4">

                  <Activity size={15} style={{ color: '#00D4FF' }} />

                  <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Ingresos mensuales</p>

                </div>

                {loadingStats ? (

                  <div className="h-44 rounded-lg animate-pulse" style={{ background: '#F1F5F9' }} />

                ) : (

                  <ResponsiveContainer width="100%" height={180}>

                    <AreaChart data={areaData}>

                      <defs>

                        <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">

                          <stop offset="5%" stopColor="#00D4FF" stopOpacity={0.15} />

                          <stop offset="95%" stopColor="#00D4FF" stopOpacity={0} />

                        </linearGradient>

                      </defs>

                      <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />

                      <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false}

                        tickFormatter={v => v === 0 ? '0' : `$${(v / 1000).toFixed(0)}k`} />

                      <Tooltip content={<CustomTooltip formatter={v => formatCOP(v)} />} />

                      <Area type="monotone" dataKey="ingresos" stroke="#00D4FF" strokeWidth={2} fill="url(#colorIngresos)" />

                    </AreaChart>

                  </ResponsiveContainer>

                )}

              </div>



              <div className="rounded-xl p-6" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>

                <div className="flex items-center gap-2 mb-4">

                  <BarChart2 size={15} style={{ color: '#00D4FF' }} />

                  <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Facturas emitidas</p>

                </div>

                {loadingStats ? (

                  <div className="h-44 rounded-lg animate-pulse" style={{ background: '#F1F5F9' }} />

                ) : (

                  <ResponsiveContainer width="100%" height={180}>

                    <BarChart data={barData} barSize={24}>

                      <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />

                      <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} allowDecimals={false} />

                      <Tooltip content={<CustomTooltip formatter={v => `${v} facturas`} />} />

                      <Bar dataKey="facturas" fill="#0B1E3F" radius={[5, 5, 0, 0]} />

                    </BarChart>

                  </ResponsiveContainer>

                )}

              </div>

            </div>



            {/* Estado de cartera  solo admin y contador */}

            {canSeePayments && (

              <div className="rounded-xl p-6" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>

                <div className="flex items-center justify-between mb-6">

                  <div className="flex items-center gap-2">

                    <CreditCard size={15} style={{ color: '#00D4FF' }} />

                    <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Estado de cartera</p>

                  </div>

                  <button onClick={() => navigate('/dashboard/payments')}

                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"

                    style={{ background: '#F8FAFC', color: '#64748B', border: '1px solid #E2E8F0', cursor: 'pointer' }}

                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}

                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#64748B' }}>

                    Ver pagos <ArrowRight size={11} />

                  </button>

                </div>



                {loadingStats ? (

                  <div className="h-48 rounded-lg animate-pulse" style={{ background: '#F1F5F9' }} />

                ) : !paymentStats || paymentStats.total_invoices === 0 ? (

                  <div className="flex flex-col items-center justify-center py-12" style={{ color: '#94A3B8' }}>

                    <CreditCard size={28} style={{ marginBottom: '8px', color: '#CBD5E1' }} />

                    <p className="text-sm">Sin datos de pagos aún</p>

                  </div>

                ) : (

                  <div className="grid gap-6" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>



                    {/* Dona */}

                    <div>

                      <p className="text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: '#94A3B8' }}>Facturas por estado</p>

                      <ResponsiveContainer width="100%" height={180}>

                        <PieChart>

                          <Pie data={pieData} cx="50%" cy="50%" innerRadius={48} outerRadius={72} paddingAngle={3} dataKey="value">

                            {pieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}

                          </Pie>

                          <Tooltip content={({ active, payload }) => {

                            if (!active || !payload?.length) return null

                            const d = payload[0].payload

                            return (

                              <div style={{ background: '#0B1E3F', borderRadius: '8px', padding: '8px 12px', fontSize: '12px' }}>

                                <p style={{ color: '#00D4FF', fontWeight: 700 }}>{d.name}</p>

                                <p style={{ color: '#F4F1EC' }}>{d.value} facturas</p>

                              </div>

                            )

                          }} />

                        </PieChart>

                      </ResponsiveContainer>

                      <div className="flex flex-col gap-1.5 mt-2">

                        {[

                          { label: 'Pagadas', count: paymentStats.count_paid, color: '#0B1E3F', bg: '#EFF6FF' },

                          { label: 'Parciales', count: paymentStats.count_partial, color: '#00D4FF', bg: '#F0FEFF' },

                          { label: 'Pendientes', count: paymentStats.count_pending, color: '#64748B', bg: '#F8FAFC' },

                        ].map((s, i) => (

                          <div key={i} className="flex items-center justify-between px-3 py-1.5 rounded-lg" style={{ background: s.bg }}>

                            <div className="flex items-center gap-2">

                              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: s.color }} />

                              <span style={{ fontSize: '11px', color: s.color, fontWeight: 600 }}>{s.label}</span>

                            </div>

                            <span style={{ fontSize: '11px', fontWeight: 700, color: s.color }}>{s.count}</span>

                          </div>

                        ))}

                      </div>

                    </div>



                    {/* Barras horizontales */}

                    <div>

                      <p className="text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: '#94A3B8' }}>Recaudo vs pendiente</p>

                      <ResponsiveContainer width="100%" height={180}>

                        <BarChart data={recaudoData} barSize={40} layout="vertical">

                          <XAxis type="number" tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false}

                            tickFormatter={v => `$${(v / 1000000).toFixed(1)}M`} />

                          <YAxis type="category" dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={70} />

                          <Tooltip content={({ active, payload }) => {

                            if (!active || !payload?.length) return null

                            return (

                              <div style={{ background: '#0B1E3F', borderRadius: '8px', padding: '8px 12px', fontSize: '12px' }}>

                                <p style={{ color: '#F4F1EC', fontWeight: 700 }}>{formatCOP(payload[0].value)}</p>

                              </div>

                            )

                          }} />

                          <Bar dataKey="value" radius={[0, 5, 5, 0]}>

                            {recaudoData.map((entry, index) => <Cell key={index} fill={entry.color} />)}

                          </Bar>

                        </BarChart>

                      </ResponsiveContainer>

                    </div>



                    {/* KPIs */}

                    <div className="flex flex-col gap-3">

                      <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#94A3B8' }}>Indicadores clave</p>

                      <div className="rounded-xl p-4" style={{ background: '#EFF6FF', border: '1px solid #BAE6FD' }}>

                        <div className="flex items-center gap-2 mb-2">

                          <CheckCircle size={13} style={{ color: '#0B1E3F' }} />

                          <p className="text-xs font-semibold" style={{ color: '#0B1E3F' }}>Tasa de recaudo</p>

                        </div>

                        <p className="text-3xl font-black" style={{ color: '#0B1E3F' }}>{porcentajeRecaudado}%</p>

                        <div className="mt-2 rounded-full overflow-hidden" style={{ height: '4px', background: '#E2E8F0' }}>

                          <div style={{ width: `${porcentajeRecaudado}%`, height: '100%', background: '#00D4FF', borderRadius: '999px', transition: 'width 0.5s' }} />

                        </div>

                        <p className="text-xs mt-1" style={{ color: '#64748B' }}>del total facturado</p>

                      </div>

                      <div className="rounded-xl p-4" style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>

                        <div className="flex items-center gap-2 mb-1">

                          <TrendingUp size={13} style={{ color: '#0B1E3F' }} />

                          <p className="text-xs font-semibold" style={{ color: '#64748B' }}>Total facturado</p>

                        </div>

                        <p className="text-lg font-black" style={{ color: '#0B1E3F' }}>{formatCOP(paymentStats.total_invoiced)}</p>

                      </div>

                      <div className="rounded-xl p-4" style={{ background: '#F0FEFF', border: '1px solid #BAE6FD' }}>

                        <div className="flex items-center gap-2 mb-1">

                          <Clock size={13} style={{ color: '#00D4FF' }} />

                          <p className="text-xs font-semibold" style={{ color: '#0B1E3F' }}>Por cobrar</p>

                        </div>

                        <p className="text-lg font-black" style={{ color: '#0B1E3F' }}>{formatCOP(paymentStats.total_pending)}</p>

                      </div>

                    </div>

                  </div>

                )}

              </div>

            )}



          </div>

        ) : (

          <Outlet />

        )}

      </main>

    </div>

  )

}

