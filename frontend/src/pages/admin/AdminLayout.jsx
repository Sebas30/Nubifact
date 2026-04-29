import { useNavigate, useLocation, Outlet } from 'react-router-dom'
import { useAdminAuth } from '../../context/AdminAuthContext'
import CloudLogo from '../../components/CloudLogo'
import ParticlesBackground from '../../components/ParticlesBackground'
import { toast } from '../../components/Toast'
import {
    LayoutDashboard, Building2, LogOut,
    ChevronLeft, ChevronRight, ShieldCheck
} from 'lucide-react'
import { useState } from 'react'

const navItems = [
    { label: 'Dashboard', path: '/admin', icon: LayoutDashboard },
    { label: 'Empresas', path: '/admin/companies', icon: Building2 },
]

export default function AdminLayout() {
    const { admin, logout } = useAdminAuth()
    const navigate = useNavigate()
    const location = useLocation()
    const [collapsed, setCollapsed] = useState(false)

    const handleLogout = () => {
        logout()
        toast.info('Sesión cerrada', 'Hasta pronto')
        navigate('/admin/login')
    }

    const sidebarW = collapsed ? '64px' : '256px'
    const mainML = collapsed ? '64px' : '256px'

    return (
        <div className="flex min-h-screen" style={{ background: '#FFFFFF' }}>

            {/* Sidebar */}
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
                            <p className="text-xs leading-tight" style={{ color: '#4A5568' }}>Admin Panel</p>
                        </div>
                    )}
                </div>

                <nav className="relative z-10 flex flex-col gap-1 px-2 py-4 flex-1">
                    {navItems.map(item => {
                        const active = location.pathname === item.path ||
                            (item.path !== '/admin' && location.pathname.startsWith(item.path))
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
                                {admin?.name?.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs font-semibold truncate" style={{ color: '#F4F1EC' }}>{admin?.name}</p>
                                <div className="flex items-center gap-1">
                                    <ShieldCheck size={9} style={{ color: '#00D4FF' }} />
                                    <p className="text-xs" style={{ color: '#4A5568' }}>Administrador</p>
                                </div>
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

            {/* Main */}
            <main className="flex-1 min-h-screen transition-all duration-300"
                style={{ marginLeft: mainML, background: '#FFFFFF' }}>
                <Outlet />
            </main>
        </div>
    )
}