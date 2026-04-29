import Field from '../components/common/Field'
import { useState, useEffect, useRef } from 'react'
import { User, Building2, Hash, Lock, Plus, Trash2, Edit2, RefreshCw, CreditCard, Eye, EyeOff, CheckCircle, XCircle, Upload, ImageIcon } from 'lucide-react'
import api from '../services/api'
import { toast } from '../components/Toast'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'
import { BACKEND, DIAN_DOCUMENT_TYPES } from '../constants'

const SecretField = ({ label, name, placeholder, value, onChange }) => {
  const [show, setShow] = useState(false)
  return (
    <div>
      <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: '#64748B' }}>
        {label}
      </label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'} name={name} value={value} onChange={onChange}
          placeholder={placeholder}
          className="w-full px-3 py-2 pr-10 rounded-lg text-sm border focus:outline-none transition-all"
          style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
          onFocus={e => e.target.style.borderColor = '#00D4FF'}
          onBlur={e => e.target.style.borderColor = '#E2E8F0'}
        />
        <button type="button" onClick={() => setShow(s => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}>
          {show ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      </div>
    </div>
  )
}

const Section = ({ icon: Icon, title, subtitle, children, iconBg = '#EFF6FF', iconColor = '#0B1E3F' }) => (
  <div className="rounded-xl p-6" style={{ border: '1px solid #F1F5F9' }}>
    <div className="flex items-center gap-3 mb-5">
      <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: iconBg }}>
        <Icon size={17} style={{ color: iconColor }} />
      </div>
      <div>
        <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>{title}</p>
        {subtitle && <p className="text-xs" style={{ color: '#94A3B8' }}>{subtitle}</p>}
      </div>
    </div>
    {children}
  </div>
)

const SaveButton = ({ onClick, loading, label = 'Guardar cambios' }) => (
  <div className="flex justify-end mt-4">
    <button onClick={onClick} disabled={loading}
      className="px-5 py-2 rounded-lg text-sm font-bold transition-all"
      style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: loading ? 'not-allowed' : 'pointer' }}
      onMouseEnter={e => { if (!loading) e.currentTarget.style.opacity = '0.85' }}
      onMouseLeave={e => { if (!loading) e.currentTarget.style.opacity = '1' }}>
      {loading ? 'Guardando...' : label}
    </button>
  </div>
)

function GatewayStatusBadge({ configured, enabled }) {
  if (!configured) return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10px', fontWeight: 600, padding: '2px 8px', borderRadius: '5px', background: '#F8FAFC', color: '#94A3B8', border: '1px solid #E2E8F0' }}>
      <XCircle size={10} /> Sin configurar
    </span>
  )
  if (!enabled) return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10px', fontWeight: 600, padding: '2px 8px', borderRadius: '5px', background: '#FEF9EC', color: '#B45309', border: '1px solid #FDE68A' }}>
      <XCircle size={10} /> Deshabilitada
    </span>
  )
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10px', fontWeight: 600, padding: '2px 8px', borderRadius: '5px', background: '#F0FDF4', color: '#15803D', border: '1px solid #86EFAC' }}>
      <CheckCircle size={10} /> Activa
    </span>
  )
}

export default function Profile() {
  const { user: currentUser } = useAuth()
  const role = currentUser?.role || 'vendedor'
  const isAdmin = role === 'admin'
  const isContador = role === 'contador'
  const isVendedor = role === 'vendedor'

  const [loading, setLoading] = useState(true)
  const [savingUser, setSavingUser] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [savingCompany, setSavingCompany] = useState(false)
  const [savingRange, setSavingRange] = useState(false)
  const [savingGateway, setSavingGateway] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [deletingLogo, setDeletingLogo] = useState(false)
  const [deletingRange, setDeletingRange] = useState(null)
  const [updatingCurrent, setUpdatingCurrent] = useState(null)
  const [showRangeModal, setShowRangeModal] = useState(false)
  const [showCurrentModal, setShowCurrentModal] = useState(null)
  const [ranges, setRanges] = useState([])
  const [loadingRanges, setLoadingRanges] = useState(true)
  const [logoPreview, setLogoPreview] = useState(null)
  const fileInputRef = useRef(null)

  const [userData, setUserData] = useState({ name: '', email: '' })
  const [passwordData, setPasswordData] = useState({ current_password: '', new_password: '', confirm_password: '' })
  const [companyData, setCompanyData] = useState({ name: '', tax_id: '', email: '', phone: '', address: '', city: '' })
  const [logoUrl, setLogoUrl] = useState(null)
  const [rangeForm, setRangeForm] = useState({ document: '01', prefix: '', resolution_number: '', current: '' })
  const [newCurrent, setNewCurrent] = useState('')
  const [wompiData, setWompiData] = useState({ public_key: '', private_key: '', events_key: '', integrity_key: '', is_enabled: false, is_test: true })
  const [wompiStatus, setWompiStatus] = useState({ configured: false, enabled: false, is_test: true })

  useEffect(() => {
    fetchProfile()
    if (isAdmin) {
      fetchRanges()
      fetchWompi()
    }
  }, [])

  const fetchProfile = async () => {
    try {
      const res = await api.get('/api/profile/me')
      setUserData({ name: res.data.user.name, email: res.data.user.email })
      setCompanyData({
        name: res.data.company.name,
        tax_id: res.data.company.tax_id,
        email: res.data.company.email,
        phone: res.data.company.phone,
        address: res.data.company.address,
        city: res.data.company.city,
      })
      setLogoUrl(res.data.company.logo_url || null)
    } catch {
      toast.error('Error', 'No se pudo cargar el perfil')
    } finally {
      setLoading(false)
    }
  }

  const fetchRanges = async () => {
    setLoadingRanges(true)
    try {
      const res = await api.get('/api/profile/ranges')
      setRanges(res.data?.data?.data || [])
    } catch {
      toast.error('Error', 'No se pudieron cargar los rangos')
    } finally {
      setLoadingRanges(false)
    }
  }

  const fetchWompi = async () => {
    try {
      const res = await api.get('/api/profile/gateways/wompi')
      setWompiStatus({
        configured: res.data.has_private_key || false,
        enabled: res.data.is_enabled || false,
        is_test: res.data.is_test ?? true,
      })
      setWompiData(prev => ({
        ...prev,
        is_enabled: res.data.is_enabled || false,
        is_test: res.data.is_test ?? true,
      }))
    } catch { }
  }

  const handleSaveUser = async () => {
    if (!userData.name || !userData.email) return toast.error('Error', 'Nombre y email son obligatorios')
    setSavingUser(true)
    try {
      await api.put('/api/profile/me/user', userData)
      toast.success('Listo', 'Datos de usuario actualizados')
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo actualizar')
    } finally {
      setSavingUser(false)
    }
  }

  const handleSavePassword = async () => {
    if (!passwordData.current_password || !passwordData.new_password)
      return toast.error('Error', 'Completa todos los campos')
    if (passwordData.new_password !== passwordData.confirm_password)
      return toast.error('Error', 'Las contraseñas no coinciden')
    if (passwordData.new_password.length < 6)
      return toast.error('Error', 'La nueva contraseña debe tener al menos 6 caracteres')
    setSavingPassword(true)
    try {
      await api.put('/api/profile/me/password', {
        current_password: passwordData.current_password,
        new_password: passwordData.new_password
      })
      toast.success('Listo', 'Contraseña actualizada correctamente')
      setPasswordData({ current_password: '', new_password: '', confirm_password: '' })
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo actualizar la contraseña')
    } finally {
      setSavingPassword(false)
    }
  }

  const handleSaveCompany = async () => {
    if (!companyData.name) return toast.error('Error', 'El nombre de la empresa es obligatorio')
    setSavingCompany(true)
    try {
      await api.put('/api/profile/me/company', companyData)
      toast.success('Listo', 'Datos de empresa actualizados')
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo actualizar')
    } finally {
      setSavingCompany(false)
    }
  }

  const handleSaveWompi = async () => {
    setSavingGateway(true)
    try {
      const payload = {}
      if (wompiData.public_key) payload.public_key = wompiData.public_key
      if (wompiData.private_key) payload.private_key = wompiData.private_key
      if (wompiData.events_key) payload.events_key = wompiData.events_key
      if (wompiData.integrity_key) payload.integrity_key = wompiData.integrity_key
      payload.is_enabled = wompiData.is_enabled
      payload.is_test = wompiData.is_test
      await api.put('/api/profile/gateways/wompi', payload)
      toast.success('Listo', 'Configuración de Wompi guardada')
      setWompiData(prev => ({ ...prev, public_key: '', private_key: '', events_key: '', integrity_key: '' }))
      fetchWompi()
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo guardar la configuración')
    } finally {
      setSavingGateway(false)
    }
  }

  const handleDeleteWompi = async () => {
    const confirmed = await toast.confirm(
      '¿Eliminar configuración?',
      'Se eliminarán todas las llaves de Wompi de tu cuenta',
      { confirmLabel: 'Eliminar', confirmColor: '#EF4444', confirmColorHover: '#DC2626' }
    )
    if (!confirmed) return
    try {
      await api.delete('/api/profile/gateways/wompi')
      toast.success('Listo', 'Configuración de Wompi eliminada')
      setWompiStatus({ configured: false, enabled: false, is_test: true })
      setWompiData({ public_key: '', private_key: '', events_key: '', integrity_key: '', is_enabled: false, is_test: true })
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo eliminar')
    }
  }

  const handleLogoChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) { toast.error('Error', 'El logo no puede superar 2MB'); return }
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
    if (!allowed.includes(file.type)) { toast.error('Error', 'Solo se permiten imágenes JPG, PNG, WEBP o SVG'); return }
    const reader = new FileReader()
    reader.onload = e => setLogoPreview(e.target.result)
    reader.readAsDataURL(file)
  }

  const handleUploadLogo = async () => {
    const file = fileInputRef.current?.files[0]
    if (!file) return
    setUploadingLogo(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await api.post('/api/profile/me/logo', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      setLogoUrl(res.data.logo_url)
      setLogoPreview(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      toast.success('Listo', 'Logo actualizado correctamente')
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo subir el logo')
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleDeleteLogo = async () => {
    const confirmed = await toast.confirm(
      '¿Eliminar logo?',
      'Se eliminará el logo y se usará el logo de Nubifact por defecto',
      { confirmLabel: 'Eliminar', confirmColor: '#EF4444', confirmColorHover: '#DC2626' }
    )
    if (!confirmed) return
    setDeletingLogo(true)
    try {
      await api.delete('/api/profile/me/logo')
      setLogoUrl(null)
      setLogoPreview(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      toast.success('Listo', 'Logo eliminado')
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo eliminar el logo')
    } finally {
      setDeletingLogo(false)
    }
  }

  const handleCreateRange = async () => {
    if (!rangeForm.prefix || !rangeForm.resolution_number || !rangeForm.current)
      return toast.error('Error', 'Completa todos los campos del rango')
    setSavingRange(true)
    try {
      await api.post('/api/profile/ranges', { ...rangeForm, current: parseInt(rangeForm.current) })
      toast.success('Listo', 'Rango creado correctamente')
      setShowRangeModal(false)
      setRangeForm({ document: '01', prefix: '', resolution_number: '', current: '' })
      fetchRanges()
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo crear el rango')
    } finally {
      setSavingRange(false)
    }
  }

  const handleDeleteRange = async (range) => {
    const confirmed = await toast.confirm(
      '¿Eliminar rango?', `Se eliminará el rango "${range.prefix}"`,
      { confirmLabel: 'Eliminar', confirmColor: '#EF4444', confirmColorHover: '#DC2626' }
    )
    if (!confirmed) return
    setDeletingRange(range.id)
    try {
      await api.delete(`/api/profile/ranges/${range.id}`)
      toast.success('Listo', 'Rango eliminado')
      fetchRanges()
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo eliminar')
    } finally {
      setDeletingRange(null)
    }
  }

  const handleUpdateCurrent = async () => {
    if (!newCurrent) return toast.error('Error', 'Ingresa el nuevo consecutivo')
    setUpdatingCurrent(showCurrentModal.id)
    try {
      await api.patch(`/api/profile/ranges/${showCurrentModal.id}/current`, { current: parseInt(newCurrent) })
      toast.success('Listo', 'Consecutivo actualizado')
      setShowCurrentModal(null)
      setNewCurrent('')
      fetchRanges()
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo actualizar')
    } finally {
      setUpdatingCurrent(null)
    }
  }

  const logoSrc = logoPreview || (logoUrl ? `${BACKEND}${logoUrl}` : null)

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen" style={{ background: '#FFFFFF' }}>
      <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando perfil...</p>
    </div>
  )

  return (
    <div className="p-8 min-h-screen" style={{ background: '#FFFFFF' }}>
      <PageHeader
        title="Perfil"
        subtitle={
          isAdmin ? 'Administra tu cuenta, empresa, rangos y pasarelas de pago'
            : isContador ? 'Administra tu cuenta y datos de la empresa'
              : 'Administra tu cuenta personal'
        }
      />

      <div className="space-y-6">

        {/* Fila 1: Usuario y Contraseña — visible para TODOS */}
        <div className="grid gap-6" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <Section icon={User} title="Datos del usuario" subtitle="Información de tu cuenta">
            <div className="space-y-3">
              <Field label="Nombre completo" name="name" value={userData.name}
                onChange={e => setUserData(p => ({ ...p, name: e.target.value }))}
                placeholder="Tu nombre" required />
              <Field label="Correo electrónico" name="email" type="email" value={userData.email}
                onChange={e => setUserData(p => ({ ...p, email: e.target.value }))}
                placeholder="correo@empresa.com" required />
            </div>
            <SaveButton onClick={handleSaveUser} loading={savingUser} />
          </Section>

          <Section icon={Lock} title="Contraseña" subtitle="Cambia tu contraseña de acceso">
            <div className="space-y-3">
              <Field label="Contraseña actual" name="current_password" type="password"
                value={passwordData.current_password}
                onChange={e => setPasswordData(p => ({ ...p, current_password: e.target.value }))}
                placeholder="••••••••" required />
              <Field label="Nueva contraseña" name="new_password" type="password"
                value={passwordData.new_password}
                onChange={e => setPasswordData(p => ({ ...p, new_password: e.target.value }))}
                placeholder="Mínimo 6 caracteres" required />
              <Field label="Confirmar contraseña" name="confirm_password" type="password"
                value={passwordData.confirm_password}
                onChange={e => setPasswordData(p => ({ ...p, confirm_password: e.target.value }))}
                placeholder="Repite la nueva contraseña" required />
            </div>
            <SaveButton onClick={handleSavePassword} loading={savingPassword} label="Cambiar contraseña" />
          </Section>
        </div>

        {/* Fila 2: Empresa + Logo — visible para ADMIN y CONTADOR */}
        {(isAdmin || isContador) && (
          <div className="grid gap-6" style={{ gridTemplateColumns: isAdmin ? '2fr 1fr' : '1fr' }}>
            <Section icon={Building2} title="Datos de la empresa" subtitle="Información fiscal y de contacto">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-3">
                  <Field label="Razón social" name="name" value={companyData.name}
                    onChange={e => setCompanyData(p => ({ ...p, name: e.target.value }))}
                    placeholder="Nombre de la empresa" required
                    disabled={isContador} />
                </div>
                <Field label="NIT" name="tax_id" value={companyData.tax_id}
                  onChange={e => setCompanyData(p => ({ ...p, tax_id: e.target.value }))}
                  placeholder="900123456-1" disabled={isContador} />
                <Field label="Email empresa" name="email" type="email" value={companyData.email}
                  onChange={e => setCompanyData(p => ({ ...p, email: e.target.value }))}
                  placeholder="empresa@correo.com" disabled={isContador} />
                <Field label="Teléfono" name="phone" value={companyData.phone}
                  onChange={e => setCompanyData(p => ({ ...p, phone: e.target.value }))}
                  placeholder="3001234567" disabled={isContador} />
                <Field label="Ciudad" name="city" value={companyData.city}
                  onChange={e => setCompanyData(p => ({ ...p, city: e.target.value }))}
                  placeholder="Bogotá" disabled={isContador} />
                <div className="col-span-2">
                  <Field label="Dirección" name="address" value={companyData.address}
                    onChange={e => setCompanyData(p => ({ ...p, address: e.target.value }))}
                    placeholder="Calle 10 # 20-30" disabled={isContador} />
                </div>
              </div>
              {isAdmin && <SaveButton onClick={handleSaveCompany} loading={savingCompany} />}
              {isContador && (
                <p className="text-xs mt-3" style={{ color: '#94A3B8' }}>
                  Solo el administrador puede modificar los datos de la empresa.
                </p>
              )}
            </Section>

            {/* Logo — solo ADMIN */}
            {isAdmin && (
              <Section icon={ImageIcon} title="Logo de empresa" subtitle="Se muestra en tus facturas">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-full rounded-xl flex items-center justify-center overflow-hidden"
                    style={{ height: '130px', background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                    {logoSrc ? (
                      <img src={logoSrc} alt="Logo empresa"
                        style={{ maxWidth: '100%', maxHeight: '110px', objectFit: 'contain' }} />
                    ) : (
                      <div className="flex flex-col items-center gap-2">
                        <svg width="48" height="34" viewBox="0 0 36 26" fill="none">
                          <path d="M28 22H8C4.13 22 1 18.87 1 15C1 11.8 3.1 9.1 6.02 8.22C6.01 8.15 6 8.07 6 8C6 4.69 8.69 2 12 2C13.5 2 14.87 2.56 15.92 3.47C16.9 2.55 18.22 2 19.7 2C22.84 2 25.4 4.4 25.68 7.46C26.4 7.16 27.18 7 28 7C31.31 7 34 9.69 34 13C34 17.87 31.31 22 28 22Z" fill="#00D4FF" fillOpacity="0.15" />
                          <path d="M28 21H8C4.69 21 2 18.31 2 15C2 12.24 3.88 9.92 6.44 9.22C6.15 8.52 6 7.77 6 7C6 4.24 8.24 2 11 2C12.3 2 13.48 2.5 14.36 3.32C15.28 2.5 16.48 2 17.8 2C20.6 2 22.9 4.1 23.16 6.84C24.02 6.31 25.04 6 26.12 6C29.09 6 31.5 8.41 31.5 11.38C31.5 15.9 29.09 21 28 21Z" stroke="#0B1E3F" strokeWidth="1.5" />
                        </svg>
                        <p style={{ fontSize: '11px', fontWeight: 700, color: '#0B1E3F' }}>
                          Nubi<span style={{ color: '#00D4FF' }}>fact</span>
                        </p>
                        <p style={{ fontSize: '9px', color: '#94A3B8' }}>Logo por defecto</p>
                      </div>
                    )}
                  </div>

                  <input ref={fileInputRef} type="file"
                    accept="image/jpeg,image/png,image/webp,image/svg+xml"
                    onChange={handleLogoChange} style={{ display: 'none' }} />

                  {logoPreview ? (
                    <div className="w-full space-y-2">
                      <p style={{ fontSize: '10px', color: '#64748B', textAlign: 'center' }}>Logo seleccionado — listo para subir</p>
                      <button onClick={handleUploadLogo} disabled={uploadingLogo}
                        className="w-full py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all"
                        style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: uploadingLogo ? 'not-allowed' : 'pointer' }}
                        onMouseEnter={e => { if (!uploadingLogo) e.currentTarget.style.background = '#13315C' }}
                        onMouseLeave={e => { if (!uploadingLogo) e.currentTarget.style.background = '#0B1E3F' }}>
                        <Upload size={13} />{uploadingLogo ? 'Subiendo...' : 'Subir logo'}
                      </button>
                      <button onClick={() => { setLogoPreview(null); if (fileInputRef.current) fileInputRef.current.value = '' }}
                        className="w-full py-2 rounded-lg text-sm font-semibold transition-all"
                        style={{ background: '#FFFFFF', color: '#64748B', border: '1px solid #E2E8F0', cursor: 'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                        onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}>
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <div className="w-full space-y-2">
                      <button onClick={() => fileInputRef.current?.click()}
                        className="w-full py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all"
                        style={{ background: '#F8FAFC', color: '#0B1E3F', border: '1px dashed #CBD5E1', cursor: 'pointer' }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.background = '#F0FEFF' }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = '#CBD5E1'; e.currentTarget.style.background = '#F8FAFC' }}>
                        <Upload size={13} />{logoUrl ? 'Cambiar logo' : 'Subir logo'}
                      </button>
                      {logoUrl && (
                        <button onClick={handleDeleteLogo} disabled={deletingLogo}
                          className="w-full py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all"
                          style={{ background: '#FFFFFF', color: '#EF4444', border: '1px solid #FCA5A5', cursor: deletingLogo ? 'not-allowed' : 'pointer' }}
                          onMouseEnter={e => { if (!deletingLogo) e.currentTarget.style.background = '#FEF2F2' }}
                          onMouseLeave={e => { if (!deletingLogo) e.currentTarget.style.background = '#FFFFFF' }}>
                          <Trash2 size={13} />{deletingLogo ? 'Eliminando...' : 'Eliminar logo'}
                        </button>
                      )}
                      <p style={{ fontSize: '9px', color: '#94A3B8', textAlign: 'center' }}>JPG, PNG, WEBP o SVG · Máx. 2MB</p>
                    </div>
                  )}
                </div>
              </Section>
            )}
          </div>
        )}

        {/* Fila 3: Rangos y Pasarelas — solo ADMIN */}
        {isAdmin && (
          <div className="grid gap-6" style={{ gridTemplateColumns: '1fr 1fr' }}>

            {/* Rangos DIAN */}
            <Section icon={Hash} title="Rangos de numeración DIAN" subtitle="Gestiona tus rangos de facturación">
              <button onClick={() => setShowRangeModal(true)}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg text-sm font-semibold mb-4 transition-all"
                style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: 'pointer' }}
                onMouseEnter={e => e.currentTarget.style.background = '#13315C'}
                onMouseLeave={e => e.currentTarget.style.background = '#0B1E3F'}>
                <Plus size={15} /> Crear nuevo rango
              </button>

              {loadingRanges ? (
                <div className="flex items-center justify-center py-8">
                  <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando rangos...</p>
                </div>
              ) : ranges.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 rounded-xl" style={{ border: '1px dashed #E2E8F0' }}>
                  <Hash size={24} style={{ color: '#CBD5E1', marginBottom: '8px' }} />
                  <p className="text-sm" style={{ color: '#94A3B8' }}>No hay rangos registrados</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {ranges.map(range => (
                    <div key={range.id} className="rounded-xl p-4" style={{ border: '1px solid #F1F5F9', background: '#FAFAFA' }}>
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>{range.prefix}</p>
                            <span className="text-xs px-2 py-0.5 rounded-md" style={{
                              background: range.is_active ? '#F0FDF4' : '#F8FAFC',
                              color: range.is_active ? '#15803D' : '#64748B',
                              border: `1px solid ${range.is_active ? '#86EFAC' : '#CBD5E1'}`
                            }}>
                              {range.is_active ? 'Activo' : 'Inactivo'}
                            </span>
                          </div>
                          <p className="text-xs" style={{ color: '#64748B' }}>
                            {range.document} · Res. {range.resolution_number}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => { setShowCurrentModal(range); setNewCurrent(String(range.current)) }}
                            title="Actualizar consecutivo"
                            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                            style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                            onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                            <Edit2 size={12} />
                          </button>
                          <button onClick={() => handleDeleteRange(range)} disabled={deletingRange === range.id}
                            title="Eliminar rango"
                            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                            style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                            onMouseEnter={e => { e.currentTarget.style.background = '#FEF2F2'; e.currentTarget.style.borderColor = '#FCA5A5'; e.currentTarget.style.color = '#EF4444' }}
                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                            {deletingRange === range.id ? <RefreshCw size={12} className="animate-spin" /> : <Trash2 size={12} />}
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: 'Desde', value: range.from },
                          { label: 'Hasta', value: range.to },
                          { label: 'Actual', value: range.current },
                        ].map((item, i) => (
                          <div key={i} className="rounded-lg p-2 text-center" style={{ background: '#FFFFFF', border: '1px solid #F1F5F9' }}>
                            <p className="text-xs" style={{ color: '#94A3B8' }}>{item.label}</p>
                            <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>{item.value?.toLocaleString('es-CO')}</p>
                          </div>
                        ))}
                      </div>
                      {range.start_date && (
                        <p className="text-xs mt-2" style={{ color: '#94A3B8' }}>
                          Vigencia: {range.start_date} → {range.end_date}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Section>

            {/* Pasarelas — solo ADMIN */}
            <Section icon={CreditCard} title="Pasarelas de pago" subtitle="Configura tus métodos de cobro en línea" iconBg="#EFF6FF" iconColor="#0B1E3F">
              <div className="rounded-xl p-4" style={{ border: '1px solid #BAE6FD', background: '#FAFAFA' }}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: '#0B1E3F' }}>
                      <CreditCard size={14} style={{ color: '#00D4FF' }} />
                    </div>
                    <div>
                      <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Wompi</p>
                      <p className="text-xs" style={{ color: '#94A3B8' }}>Pagos en línea Colombia</p>
                    </div>
                  </div>
                  <GatewayStatusBadge configured={wompiStatus.configured} enabled={wompiStatus.enabled} />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: '#FFFFFF', border: '1px solid #F1F5F9' }}>
                    <div>
                      <p className="text-xs font-semibold" style={{ color: '#0B1E3F' }}>Modo</p>
                      <p className="text-xs" style={{ color: '#94A3B8' }}>{wompiData.is_test ? 'Sandbox — Sin cobros reales' : 'Producción — Cobros reales'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs" style={{ color: '#94A3B8' }}>Pruebas</span>
                      <button onClick={() => setWompiData(p => ({ ...p, is_test: !p.is_test }))}
                        className="relative inline-flex items-center rounded-full transition-all"
                        style={{ width: '36px', height: '20px', background: wompiData.is_test ? '#E2E8F0' : '#0B1E3F', border: 'none', cursor: 'pointer', padding: 0 }}>
                        <span style={{ display: 'block', width: '16px', height: '16px', borderRadius: '50%', background: '#FFFFFF', transform: wompiData.is_test ? 'translateX(2px)' : 'translateX(18px)', transition: 'transform 0.2s' }} />
                      </button>
                      <span className="text-xs" style={{ color: '#94A3B8' }}>Producción</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: '#FFFFFF', border: '1px solid #F1F5F9' }}>
                    <div>
                      <p className="text-xs font-semibold" style={{ color: '#0B1E3F' }}>Estado</p>
                      <p className="text-xs" style={{ color: '#94A3B8' }}>{wompiData.is_enabled ? 'Los clientes pueden pagar con Wompi' : 'Pasarela deshabilitada'}</p>
                    </div>
                    <button onClick={() => setWompiData(p => ({ ...p, is_enabled: !p.is_enabled }))}
                      className="relative inline-flex items-center rounded-full transition-all"
                      style={{ width: '36px', height: '20px', background: wompiData.is_enabled ? '#0B1E3F' : '#E2E8F0', border: 'none', cursor: 'pointer', padding: 0 }}>
                      <span style={{ display: 'block', width: '16px', height: '16px', borderRadius: '50%', background: '#FFFFFF', transform: wompiData.is_enabled ? 'translateX(18px)' : 'translateX(2px)', transition: 'transform 0.2s' }} />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#64748B' }}>
                      Llaves API — Dejar vacío para no cambiar
                    </p>
                    <SecretField label="Llave pública" name="public_key" placeholder={wompiStatus.configured ? '••••••••••••• (guardada)' : 'pub_test_...'} value={wompiData.public_key} onChange={e => setWompiData(p => ({ ...p, public_key: e.target.value }))} />
                    <SecretField label="Llave privada" name="private_key" placeholder={wompiStatus.configured ? '••••••••••••• (guardada)' : 'prv_test_...'} value={wompiData.private_key} onChange={e => setWompiData(p => ({ ...p, private_key: e.target.value }))} />
                    <SecretField label="Llave de eventos" name="events_key" placeholder={wompiStatus.configured ? '••••••••••••• (guardada)' : 'test_events_...'} value={wompiData.events_key} onChange={e => setWompiData(p => ({ ...p, events_key: e.target.value }))} />
                    <SecretField label="Llave de integridad" name="integrity_key" placeholder={wompiStatus.configured ? '••••••••••••• (guardada)' : 'test_integrity_...'} value={wompiData.integrity_key} onChange={e => setWompiData(p => ({ ...p, integrity_key: e.target.value }))} />
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button onClick={handleSaveWompi} disabled={savingGateway}
                      className="flex-1 py-2 rounded-lg text-sm font-bold transition-all"
                      style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: savingGateway ? 'not-allowed' : 'pointer' }}
                      onMouseEnter={e => { if (!savingGateway) e.currentTarget.style.background = '#13315C' }}
                      onMouseLeave={e => { if (!savingGateway) e.currentTarget.style.background = '#0B1E3F' }}>
                      {savingGateway ? 'Guardando...' : 'Guardar configuración'}
                    </button>
                    {wompiStatus.configured && (
                      <button onClick={handleDeleteWompi}
                        className="w-9 h-9 rounded-lg flex items-center justify-center transition-all flex-shrink-0"
                        style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                        title="Eliminar configuración"
                        onMouseEnter={e => { e.currentTarget.style.background = '#FEF2F2'; e.currentTarget.style.borderColor = '#FCA5A5'; e.currentTarget.style.color = '#EF4444' }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-xl p-4 mt-3" style={{ border: '1px dashed #E2E8F0' }}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: '#F8FAFC' }}>
                    <CreditCard size={14} style={{ color: '#CBD5E1' }} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: '#CBD5E1' }}>Más pasarelas próximamente</p>
                    <p className="text-xs" style={{ color: '#E2E8F0' }}>Bold, PayU, MercadoPago...</p>
                  </div>
                </div>
              </div>
            </Section>
          </div>
        )}
      </div>

      {/* Modal crear rango */}
      {showRangeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ background: 'rgba(11,30,63,0.5)' }}
          onClick={e => { if (e.target === e.currentTarget) setShowRangeModal(false) }}>
          <div className="rounded-2xl overflow-hidden" style={{ background: '#FFFFFF', maxWidth: '480px', width: '100%' }}>
            <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '2px solid #0B1E3F' }}>
              <div>
                <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Crear rango de numeración</p>
                <p className="text-xs" style={{ color: '#94A3B8' }}>Registro ante la DIAN vía Factus</p>
              </div>
              <button onClick={() => setShowRangeModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>✕</button>
            </div>
            <div className="p-6 space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: '#64748B' }}>Tipo de documento *</label>
                <select value={rangeForm.document} onChange={e => setRangeForm(p => ({ ...p, document: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg text-sm border focus:outline-none transition-all"
                  style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                  onFocus={e => e.target.style.borderColor = '#00D4FF'} onBlur={e => e.target.style.borderColor = '#E2E8F0'}>
                  {DIAN_DOCUMENT_TYPES.map(dt => (
                    <option key={dt.value} value={dt.value}>{dt.label}</option>
                  ))}
                </select>
              </div>
              <Field label="Prefijo" name="prefix" value={rangeForm.prefix} onChange={e => setRangeForm(p => ({ ...p, prefix: e.target.value }))} placeholder="Ej: SETP, FV, FE..." required />
              <Field label="Número de resolución" name="resolution_number" value={rangeForm.resolution_number} onChange={e => setRangeForm(p => ({ ...p, resolution_number: e.target.value }))} placeholder="Ej: 18760000009" required />
              <Field label="Consecutivo inicial" name="current" type="number" value={rangeForm.current} onChange={e => setRangeForm(p => ({ ...p, current: e.target.value }))} placeholder="Ej: 984000000" required />
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button onClick={() => setShowRangeModal(false)}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all"
                style={{ background: '#FFFFFF', color: '#64748B', border: '1px solid #E2E8F0', cursor: 'pointer' }}
                onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}>Cancelar</button>
              <button onClick={handleCreateRange} disabled={savingRange}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold transition-all"
                style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: savingRange ? 'not-allowed' : 'pointer' }}
                onMouseEnter={e => { if (!savingRange) e.currentTarget.style.background = '#13315C' }}
                onMouseLeave={e => { if (!savingRange) e.currentTarget.style.background = '#0B1E3F' }}>
                {savingRange ? 'Creando...' : 'Crear rango'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal actualizar consecutivo */}
      {showCurrentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ background: 'rgba(11,30,63,0.5)' }}
          onClick={e => { if (e.target === e.currentTarget) { setShowCurrentModal(null); setNewCurrent('') } }}>
          <div className="rounded-2xl overflow-hidden" style={{ background: '#FFFFFF', maxWidth: '400px', width: '100%' }}>
            <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '2px solid #0B1E3F' }}>
              <div>
                <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Actualizar consecutivo</p>
                <p className="text-xs" style={{ color: '#94A3B8' }}>Rango {showCurrentModal.prefix}</p>
              </div>
              <button onClick={() => { setShowCurrentModal(null); setNewCurrent('') }}
                className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>✕</button>
            </div>
            <div className="p-6">
              <div className="rounded-xl p-4 mb-4" style={{ background: '#F8FAFC' }}>
                <p className="text-xs" style={{ color: '#94A3B8' }}>Consecutivo actual</p>
                <p className="text-lg font-bold" style={{ color: '#0B1E3F' }}>{showCurrentModal.current?.toLocaleString('es-CO')}</p>
              </div>
              <Field label="Nuevo consecutivo" type="number" value={newCurrent}
                onChange={e => setNewCurrent(e.target.value)} placeholder="Ingresa el nuevo valor" required />
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button onClick={() => { setShowCurrentModal(null); setNewCurrent('') }}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all"
                style={{ background: '#FFFFFF', color: '#64748B', border: '1px solid #E2E8F0', cursor: 'pointer' }}
                onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}>Cancelar</button>
              <button onClick={handleUpdateCurrent} disabled={!!updatingCurrent}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold transition-all"
                style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: updatingCurrent ? 'not-allowed' : 'pointer' }}
                onMouseEnter={e => { if (!updatingCurrent) e.currentTarget.style.background = '#13315C' }}
                onMouseLeave={e => { if (!updatingCurrent) e.currentTarget.style.background = '#0B1E3F' }}>
                {updatingCurrent ? 'Actualizando...' : 'Actualizar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}