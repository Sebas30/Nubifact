import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'
import { toast } from '../../components/Toast'
import { Mail, Lock } from 'lucide-react'
import CloudLogo from '../../components/CloudLogo'
import ParticlesBackground from '../../components/ParticlesBackground'

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const year = new Date().getFullYear()
  const [authError, setAuthError] = useState('')

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await api.post('/api/auth/login', form)
      login({
        user: res.data.user,
        email: res.data.email,
        company_id: res.data.company_id,
        role: res.data.role
      }, res.data.access_token)
      toast.success('Bienvenido', `Hola ${res.data.user}`)
      navigate('/dashboard')
    } catch (err) {
      toast.error('Error al iniciar sesión', 'Correo o contraseña incorrectos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const error = localStorage.getItem('auth_error')
    if (error) {
      setAuthError(error)
      localStorage.removeItem('auth_error')
    }
  }, [])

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
              Sistema de gestión empresarial
            </p>
          </div>

          <h2 className="text-2xl font-bold leading-snug mb-3" style={{ color: '#F4F1EC' }}>
            Gestiona tu empresa<br />
            <span style={{ color: '#00D4FF' }}>desde un solo lugar</span>
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: '#8899AA' }}>
            Facturación electrónica DIAN, CRM, inventario y pagos en línea para empresas colombianas.
          </p>

          <div className="mt-8 space-y-3">
            {[
              'Facturación electrónica DIAN',
              'CRM y gestión de clientes',
              'Pagos en línea con ePayco',
              'Reportes en tiempo real',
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

          <h2 className="text-2xl font-bold mb-1" style={{ color: '#0B1E3F' }}>Bienvenido de nuevo</h2>
          <p className="text-sm mb-8" style={{ color: '#64748B' }}>Ingresa tus credenciales para continuar</p>

          {authError && (
            <div className="rounded-xl px-4 py-3 mb-6 flex items-start gap-3"
              style={{ background: '#FEF2F2', border: '1px solid #FCA5A5' }}>
              <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{ background: '#FEE2E2' }}>
                <span style={{ fontSize: '10px', color: '#DC2626', fontWeight: 700 }}>!</span>
              </div>
              <div>
                <p className="text-sm font-semibold mb-0.5" style={{ color: '#DC2626' }}>Cuenta desactivada</p>
                <p className="text-xs" style={{ color: '#B91C1C' }}>{authError}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wide" style={{ color: '#0B1E3F' }}>
                Correo electrónico
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#94A3B8' }} />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="correo@empresa.com"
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
                  name="password"
                  value={form.password}
                  onChange={handleChange}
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
              style={{
                background: '#FFFFFF',
                color: '#0B1E3F',
                border: '1.5px solid #E2E8F0',
                cursor: 'pointer'
              }}
              onMouseEnter={e => {
                e.target.style.background = '#00D4FF'
                e.target.style.borderColor = '#00D4FF'
                e.target.style.color = '#0B1E3F'
              }}
              onMouseLeave={e => {
                e.target.style.background = '#FFFFFF'
                e.target.style.borderColor = '#E2E8F0'
                e.target.style.color = '#0B1E3F'
              }}
            >
              {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
            </button>
          </form>

          <p className="text-sm text-center mt-6" style={{ color: '#64748B' }}>
            ¿No tienes cuenta?{' '}
            <Link to="/register" className="font-semibold hover:underline" style={{ color: '#00D4FF' }}>
              Regístrate aquí
            </Link>
          </p>

          <div className="mt-12 pt-6 border-t text-center" style={{ borderColor: '#F1F5F9' }}>
            <p className="text-xs" style={{ color: '#94A3B8' }}>
              © {year} Nubifact · Todos los derechos reservados
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}