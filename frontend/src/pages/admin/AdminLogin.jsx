import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../../context/AdminAuthContext'
import adminApi from '../../services/adminApi'
import { Mail, Lock, ShieldCheck } from 'lucide-react'
import CloudLogo from '../../components/CloudLogo'
import ParticlesBackground from '../../components/ParticlesBackground'
import { toast } from '../../components/Toast'

export default function AdminLogin() {
    const navigate = useNavigate()
    const { login } = useAdminAuth()
    const [form, setForm] = useState({ email: '', password: '' })
    const [loading, setLoading] = useState(false)
    const year = new Date().getFullYear()

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        try {
            const res = await adminApi.post('/api/admin/login', form)
            login(res.data.access_token, { name: res.data.name, email: res.data.email })
            toast.success('Bienvenido', `Hola ${res.data.name}`)
            navigate('/admin')
        } catch (err) {
            toast.error('Error al iniciar sesión', err.response?.data?.detail || 'Credenciales inválidas')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen flex" style={{ background: '#FFFFFF' }}>

            {/* Panel izquierdo */}
            <div className="hidden lg:flex w-5/12 flex-col justify-between p-12 relative overflow-hidden" style={{ background: '#0B1E3F' }}>
                <ParticlesBackground />

                <div className="relative z-10">
                    <div className="mb-10">
                        <div className="flex items-center gap-4">
                            <CloudLogo size={72} />
                            <h1 className="text-6xl font-black tracking-tight" style={{ color: '#F4F1EC' }}>
                                Nubi<span style={{ color: '#00D4FF' }}>fact</span>
                            </h1>
                        </div>
                        <p className="text-xs tracking-widest uppercase mt-3" style={{ color: '#00D4FF' }}>
                            Panel de administración
                        </p>
                    </div>

                    <h2 className="text-2xl font-bold leading-snug mb-3" style={{ color: '#F4F1EC' }}>
                        Control total<br />
                        <span style={{ color: '#00D4FF' }}>de tu plataforma</span>
                    </h2>
                    <p className="text-sm leading-relaxed" style={{ color: '#8899AA' }}>
                        Gestiona empresas, suscripciones e ingresos de Nubifact desde un solo lugar.
                    </p>

                    <div className="mt-8 space-y-3">
                        {[
                            'Gestión de empresas registradas',
                            'Control de suscripciones',
                            'Seguimiento de ingresos',
                            'Activar y desactivar accesos',
                        ].map((item, i) => (
                            <div key={i} className="flex items-center gap-3">
                                <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: '#00D4FF' }} />
                                <span className="text-sm" style={{ color: '#8899AA' }}>{item}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <p className="relative z-10 text-xs" style={{ color: '#4A5568' }}>
                    © {year} Nubifact · Todos los derechos reservados
                </p>
            </div>

            {/* Panel derecho */}
            <div className="w-full lg:w-7/12 flex items-center justify-center p-8" style={{ background: '#FFFFFF' }}>
                <div className="w-full max-w-sm">

                    <div className="flex lg:hidden items-center gap-3 mb-10 justify-center">
                        <CloudLogo dark size={36} />
                        <span className="text-2xl font-black" style={{ color: '#0B1E3F' }}>
                            Nubi<span style={{ color: '#00D4FF' }}>fact</span>
                        </span>
                    </div>

                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#EFF6FF' }}>
                            <ShieldCheck size={18} style={{ color: '#0B1E3F' }} />
                        </div>
                        <h2 className="text-2xl font-bold" style={{ color: '#0B1E3F' }}>Administrador</h2>
                    </div>
                    <p className="text-sm mb-8" style={{ color: '#64748B' }}>Acceso exclusivo al panel de control de Nubifact</p>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wide" style={{ color: '#0B1E3F' }}>
                                Correo electrónico
                            </label>
                            <div className="relative">
                                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#94A3B8' }} />
                                <input
                                    type="email"
                                    value={form.email}
                                    onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                                    placeholder="admin@nubifact.com"
                                    required
                                    className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm border focus:outline-none transition-all"
                                    style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                                    onFocus={e => e.target.style.borderColor = '#00D4FF'}
                                    onBlur={e => e.target.style.borderColor = '#E2E8F0'}
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wide" style={{ color: '#0B1E3F' }}>
                                Contraseña
                            </label>
                            <div className="relative">
                                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#94A3B8' }} />
                                <input
                                    type="password"
                                    value={form.password}
                                    onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                                    placeholder="••••••••"
                                    required
                                    className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm border focus:outline-none transition-all"
                                    style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                                    onFocus={e => e.target.style.borderColor = '#00D4FF'}
                                    onBlur={e => e.target.style.borderColor = '#E2E8F0'}
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-2.5 rounded-lg text-sm font-bold tracking-wide transition-all active:scale-95 mt-2"
                            style={{ background: '#FFFFFF', color: '#0B1E3F', border: '1.5px solid #E2E8F0', cursor: 'pointer' }}
                            onMouseEnter={e => { e.currentTarget.style.background = '#00D4FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                            onMouseLeave={e => { e.currentTarget.style.background = '#FFFFFF'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#0B1E3F' }}>
                            {loading ? 'Ingresando...' : 'Ingresar al panel'}
                        </button>
                    </form>

                    <div className="mt-12 pt-6 border-t text-center" style={{ borderColor: '#F1F5F9' }}>
                        <p className="text-xs" style={{ color: '#94A3B8' }}>
                            © {year} Nubifact · Panel de administración
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}