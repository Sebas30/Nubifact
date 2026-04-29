import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'
import { toast } from '../../components/Toast'
import { Mail, Lock, Building2, Hash, User, Phone, MapPin, Map } from 'lucide-react'
import CloudLogo from '../../components/CloudLogo'
import ParticlesBackground from '../../components/ParticlesBackground'

export default function Register() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({
    company_name: '', tax_id: '', email: '',
    password: '', user_name: '', phone: '',
    address: '', city: ''
  })
  const [loading, setLoading] = useState(false)
  const year = new Date().getFullYear()

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await api.post('/api/auth/register', form)
      login({
        user: res.data.user,
        company: res.data.company,
        role: 'admin'
      }, res.data.access_token)
      toast.success('Cuenta creada', `Bienvenido a Nubifact, ${res.data.user}`)
      navigate('/dashboard')
    } catch (err) {
      toast.error('Error al registrarse', err.response?.data?.detail || 'Inténtalo de nuevo')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = "w-full pl-10 pr-4 py-2.5 rounded-lg text-sm border focus:outline-none transition-all"
  const inputStyle = { borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }

  const Field = ({ label, name, type = 'text', placeholder, icon: Icon }) => (
    <div>
      <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wide" style={{ color: '#0B1E3F' }}>
        {label}
      </label>
      <div className="relative">
        <Icon size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#94A3B8' }} />
        <input
          type={type}
          name={name}
          value={form[name]}
          onChange={handleChange}
          placeholder={placeholder}
          required
          className={inputClass}
          style={inputStyle}
          onFocus={e => e.target.style.borderColor = '#00D4FF'}
          onBlur={e => e.target.style.borderColor = '#E2E8F0'}
        />
      </div>
    </div>
  )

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
            Empieza hoy mismo<br />
            <span style={{ color: '#00D4FF' }}>es gratis los primeros 30 días</span>
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: '#8899AA' }}>
            Crea tu cuenta en menos de 2 minutos y empieza a gestionar tu empresa de forma profesional.
          </p>

          <div className="mt-8 space-y-4">
            {[
              { step: '01', text: 'Crea tu cuenta con los datos de tu empresa' },
              { step: '02', text: 'Agrega tus clientes y productos' },
              { step: '03', text: 'Emite tu primera factura electrónica DIAN' },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-4">
                <span className="text-xs font-black mt-0.5" style={{ color: '#00D4FF' }}>{item.step}</span>
                <span className="text-sm" style={{ color: '#8899AA' }}>{item.text}</span>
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
        <div className="w-full max-w-lg">

          <div className="flex lg:hidden items-center gap-3 mb-8 justify-center">
            <CloudLogo dark size={36} />
            <span className="text-2xl font-black" style={{ color: '#0B1E3F' }}>
              Nubi<span style={{ color: '#00D4FF' }}>fact</span>
            </span>
          </div>

          <h2 className="text-2xl font-bold mb-1" style={{ color: '#0B1E3F' }}>Crear cuenta</h2>
          <p className="text-sm mb-6" style={{ color: '#64748B' }}>Completa los datos de tu empresa para comenzar</p>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Sección empresa — 3 campos en una fila */}
            <div>
              <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: '#00D4FF' }}>
                Datos de la empresa
              </p>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Field label="Nombre de la empresa" name="company_name" placeholder="Mi Empresa S.A.S" icon={Building2} />
                </div>
                <Field label="NIT" name="tax_id" placeholder="900123456-1" icon={Hash} />
              </div>
            </div>

            {/* Sección administrador — 2+2 campos */}
            <div>
              <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: '#00D4FF' }}>
                Datos del administrador
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Tu nombre" name="user_name" placeholder="Juan Pérez" icon={User} />
                <Field label="Teléfono" name="phone" placeholder="3001234567" icon={Phone} />
                <Field label="Correo electrónico" name="email" type="email" placeholder="correo@empresa.com" icon={Mail} />
                <Field label="Contraseña" name="password" type="password" placeholder="••••••••" icon={Lock} />
              </div>
            </div>

            {/* Sección ubicación — 2 campos en una fila */}
            <div>
              <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: '#00D4FF' }}>
                Ubicación
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Dirección" name="address" placeholder="Calle 10 # 20-30" icon={MapPin} />
                <Field label="Ciudad" name="city" placeholder="Medellín" icon={Map} />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg text-sm font-bold tracking-wide transition-all active:scale-95"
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
              {loading ? 'Creando cuenta...' : 'Crear cuenta'}
            </button>
          </form>

          <p className="text-sm text-center mt-5" style={{ color: '#64748B' }}>
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="font-semibold hover:underline" style={{ color: '#00D4FF' }}>
              Inicia sesión aquí
            </Link>
          </p>

          <div className="mt-8 pt-6 border-t text-center" style={{ borderColor: '#F1F5F9' }}>
            <p className="text-xs" style={{ color: '#94A3B8' }}>
              © {year} Nubifact · Todos los derechos reservados
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}