import Field from '../components/common/Field'
import { formatDate } from '../utils/formatters'
import { useState, useEffect } from 'react'
import { Users as UsersIcon, Plus, Edit2, Trash2, RefreshCw, Key, X, Shield, BookOpen, ShoppingBag } from 'lucide-react'
import api from '../services/api'
import { toast } from '../components/Toast'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'

const ROLES = [
    { value: 'admin', label: 'Administrador', icon: Shield, color: '#0B1E3F', bg: '#EFF6FF', border: '#BAE6FD', desc: 'Acceso total al sistema' },
    { value: 'contador', label: 'Contador', icon: BookOpen, color: '#0284C7', bg: '#F0FEFF', border: '#BAE6FD', desc: 'Facturas, notas crédito y pagos' },
    { value: 'vendedor', label: 'Vendedor', icon: ShoppingBag, color: '#15803D', bg: '#F0FDF4', border: '#86EFAC', desc: 'Crear facturas y clientes' },
]

const getRoleInfo = (role) => ROLES.find(r => r.value === role) || ROLES[2]

function RoleBadge({ role }) {
    const info = getRoleInfo(role)
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            padding: '2px 8px', borderRadius: '5px', fontSize: '10px', fontWeight: 700,
            background: info.bg, color: info.color, border: `1px solid ${info.border}`,
            whiteSpace: 'nowrap'
        }}>
            {info.label}
        </span>
    )
}

const inputStyle = {
    width: '100%', padding: '8px 12px', borderRadius: '8px',
    border: '1px solid #E2E8F0', color: '#0B1E3F', background: '#FFFFFF',
    fontSize: '13px', outline: 'none', boxSizing: 'border-box'
}

function CreateUserModal({ onClose, onSuccess }) {
    const [form, setForm] = useState({ name: '', email: '', password: '', role: 'vendedor' })
    const [saving, setSaving] = useState(false)

    const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

    const handleSubmit = async () => {
        if (!form.name || !form.email || !form.password)
            return toast.error('Error', 'Completa todos los campos obligatorios')
        if (form.password.length < 6)
            return toast.error('Error', 'La contraseña debe tener al menos 6 caracteres')
        setSaving(true)
        try {
            await api.post('/api/users/', form)
            toast.success('Listo', `Usuario ${form.name} creado correctamente`)
            onSuccess()
            onClose()
        } catch (err) {
            toast.error('Error', err.response?.data?.detail || 'No se pudo crear el usuario')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
            style={{ background: 'rgba(11,30,63,0.5)' }}
            onClick={e => { if (e.target === e.currentTarget) onClose() }}>
            <div className="rounded-2xl overflow-hidden" style={{ background: '#FFFFFF', maxWidth: '480px', width: '100%' }}>

                <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '2px solid #0B1E3F' }}>
                    <div>
                        <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Nuevo usuario</p>
                        <p className="text-xs" style={{ color: '#94A3B8' }}>Agrega un miembro al equipo</p>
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
                    <Field label="Nombre completo" name="name" placeholder="Juan Pérez" required
                        value={form.name} onChange={handleChange} />
                    <Field label="Correo electrónico" name="email" type="email" placeholder="usuario@empresa.com" required
                        value={form.email} onChange={handleChange} />
                    <Field label="Contraseña" name="password" type="password" placeholder="Mínimo 6 caracteres" required
                        value={form.password} onChange={handleChange} />

                    <div>
                        <label className="block text-xs font-semibold mb-2 uppercase tracking-wide" style={{ color: '#64748B' }}>
                            Rol *
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            {ROLES.map(role => {
                                const Icon = role.icon
                                const selected = form.role === role.value
                                return (
                                    <button key={role.value} type="button"
                                        onClick={() => setForm(p => ({ ...p, role: role.value }))}
                                        className="flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all"
                                        style={{
                                            background: selected ? role.bg : '#FAFAFA',
                                            border: `2px solid ${selected ? role.color : '#E2E8F0'}`,
                                            cursor: 'pointer'
                                        }}>
                                        <Icon size={16} style={{ color: selected ? role.color : '#94A3B8' }} />
                                        <p className="text-xs font-bold" style={{ color: selected ? role.color : '#64748B' }}>{role.label}</p>
                                        <p className="text-xs text-center leading-tight" style={{ color: selected ? role.color : '#94A3B8', opacity: 0.8, fontSize: '9px' }}>{role.desc}</p>
                                    </button>
                                )
                            })}
                        </div>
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
                        {saving ? 'Creando...' : 'Crear usuario'}
                    </button>
                </div>
            </div>
        </div>
    )
}

function EditUserModal({ user, onClose, onSuccess }) {
    const [form, setForm] = useState({ name: user.name, role: user.role, is_active: user.is_active })
    const [saving, setSaving] = useState(false)

    const handleSubmit = async () => {
        if (!form.name) return toast.error('Error', 'El nombre es obligatorio')
        setSaving(true)
        try {
            await api.put(`/api/users/${user.id}`, form)
            toast.success('Listo', 'Usuario actualizado correctamente')
            onSuccess()
            onClose()
        } catch (err) {
            toast.error('Error', err.response?.data?.detail || 'No se pudo actualizar')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
            style={{ background: 'rgba(11,30,63,0.5)' }}
            onClick={e => { if (e.target === e.currentTarget) onClose() }}>
            <div className="rounded-2xl overflow-hidden" style={{ background: '#FFFFFF', maxWidth: '480px', width: '100%' }}>

                <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '2px solid #0B1E3F' }}>
                    <div>
                        <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Editar usuario</p>
                        <p className="text-xs" style={{ color: '#94A3B8' }}>{user.email}</p>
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
                            Nombre completo *
                        </label>
                        <input type="text" value={form.name}
                            onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                            placeholder="Nombre completo" style={inputStyle}
                            onFocus={e => e.target.style.borderColor = '#00D4FF'}
                            onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold mb-2 uppercase tracking-wide" style={{ color: '#64748B' }}>Rol</label>
                        <div className="grid grid-cols-3 gap-2">
                            {ROLES.map(role => {
                                const Icon = role.icon
                                const selected = form.role === role.value
                                return (
                                    <button key={role.value} type="button"
                                        onClick={() => setForm(p => ({ ...p, role: role.value }))}
                                        className="flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all"
                                        style={{
                                            background: selected ? role.bg : '#FAFAFA',
                                            border: `2px solid ${selected ? role.color : '#E2E8F0'}`,
                                            cursor: 'pointer'
                                        }}>
                                        <Icon size={16} style={{ color: selected ? role.color : '#94A3B8' }} />
                                        <p className="text-xs font-bold" style={{ color: selected ? role.color : '#64748B' }}>{role.label}</p>
                                        <p className="text-xs text-center leading-tight" style={{ color: selected ? role.color : '#94A3B8', opacity: 0.8, fontSize: '9px' }}>{role.desc}</p>
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                        <div>
                            <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>Estado del usuario</p>
                            <p className="text-xs" style={{ color: '#94A3B8' }}>{form.is_active ? 'El usuario puede iniciar sesión' : 'El usuario no puede iniciar sesión'}</p>
                        </div>
                        <button onClick={() => setForm(p => ({ ...p, is_active: !p.is_active }))}
                            className="relative inline-flex items-center rounded-full transition-all"
                            style={{ width: '40px', height: '22px', background: form.is_active ? '#0B1E3F' : '#E2E8F0', border: 'none', cursor: 'pointer', padding: 0 }}>
                            <span style={{ display: 'block', width: '18px', height: '18px', borderRadius: '50%', background: '#FFFFFF', transform: form.is_active ? 'translateX(20px)' : 'translateX(2px)', transition: 'transform 0.2s' }} />
                        </button>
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

function ChangePasswordModal({ user, onClose }) {
    const [password, setPassword] = useState('')
    const [saving, setSaving] = useState(false)

    const handleSubmit = async () => {
        if (!password || password.length < 6)
            return toast.error('Error', 'La contraseña debe tener al menos 6 caracteres')
        setSaving(true)
        try {
            await api.put(`/api/users/${user.id}/password`, { new_password: password })
            toast.success('Listo', 'Contraseña actualizada correctamente')
            onClose()
        } catch (err) {
            toast.error('Error', err.response?.data?.detail || 'No se pudo actualizar la contraseña')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
            style={{ background: 'rgba(11,30,63,0.5)' }}
            onClick={e => { if (e.target === e.currentTarget) onClose() }}>
            <div className="rounded-2xl overflow-hidden" style={{ background: '#FFFFFF', maxWidth: '400px', width: '100%' }}>

                <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '2px solid #0B1E3F' }}>
                    <div>
                        <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Cambiar contraseña</p>
                        <p className="text-xs" style={{ color: '#94A3B8' }}>{user.name}</p>
                    </div>
                    <button onClick={onClose}
                        className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                        style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <X size={15} />
                    </button>
                </div>

                <div className="p-6">
                    <div className="rounded-xl p-4 mb-4" style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                        <p className="text-xs" style={{ color: '#94A3B8' }}>Usuario</p>
                        <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>{user.name}</p>
                        <p className="text-xs" style={{ color: '#64748B' }}>{user.email}</p>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: '#64748B' }}>
                            Nueva contraseña *
                        </label>
                        <input type="password" value={password}
                            onChange={e => setPassword(e.target.value)}
                            placeholder="Mínimo 6 caracteres" style={inputStyle}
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
                        {saving ? 'Guardando...' : 'Cambiar contraseña'}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default function Users() {
    const { user: currentUser } = useAuth()
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [showCreate, setShowCreate] = useState(false)
    const [editUser, setEditUser] = useState(null)
    const [passwordUser, setPasswordUser] = useState(null)
    const [deleting, setDeleting] = useState(null)

    const isAdmin = currentUser?.role === 'admin'

    useEffect(() => { fetchUsers() }, [])

    const fetchUsers = async () => {
        setLoading(true)
        try {
            const res = await api.get('/api/users/')
            setUsers(res.data)
        } catch {
            toast.error('Error', 'No se pudieron cargar los usuarios')
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async (user) => {
        const confirmed = await toast.confirm(
            '¿Eliminar usuario?',
            `Se eliminará permanentemente a "${user.name}"`,
            { confirmLabel: 'Eliminar', confirmColor: '#EF4444', confirmColorHover: '#DC2626' }
        )
        if (!confirmed) return
        setDeleting(user.id)
        try {
            await api.delete(`/api/users/${user.id}`)
            toast.success('Listo', 'Usuario eliminado correctamente')
            fetchUsers()
        } catch (err) {
            toast.error('Error', err.response?.data?.detail || 'No se pudo eliminar')
        } finally {
            setDeleting(null)
        }
    }



    if (loading) return (
        <div className="flex items-center justify-center min-h-screen" style={{ background: '#FFFFFF' }}>
            <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando usuarios...</p>
        </div>
    )

    return (
        <div className="p-8 min-h-screen" style={{ background: '#FFFFFF' }}>
            <PageHeader
                title="Usuarios"
                subtitle={`${users.length} usuario${users.length !== 1 ? 's' : ''} en tu empresa`}
            />

            {/* Roles info */}
            <div className="grid grid-cols-3 gap-4 mb-6">
                {ROLES.map((role, i) => {
                    const Icon = role.icon
                    const count = users.filter(u => u.role === role.value).length
                    return (
                        <div key={i} className="rounded-xl p-4 flex items-center gap-4"
                            style={{ background: role.bg, border: `1px solid ${role.border}` }}>
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                                style={{ background: '#FFFFFF' }}>
                                <Icon size={18} style={{ color: role.color }} />
                            </div>
                            <div>
                                <p className="text-sm font-bold" style={{ color: role.color }}>{role.label}</p>
                                <p className="text-xs" style={{ color: role.color, opacity: 0.7 }}>{role.desc}</p>
                            </div>
                            <div className="ml-auto">
                                <p className="text-2xl font-black" style={{ color: role.color }}>{count}</p>
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* Tabla */}
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold uppercase tracking-widest" style={{ color: '#0B1E3F' }}>
                    Equipo de trabajo
                </h2>
                {isAdmin && (
                    <button onClick={() => setShowCreate(true)}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all"
                        style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: 'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#13315C'}
                        onMouseLeave={e => e.currentTarget.style.background = '#0B1E3F'}>
                        <Plus size={15} /> Nuevo usuario
                    </button>
                )}
            </div>

            {users.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 rounded-xl" style={{ border: '1px solid #F1F5F9' }}>
                    <UsersIcon size={28} style={{ color: '#CBD5E1', marginBottom: '8px' }} />
                    <p className="text-sm" style={{ color: '#94A3B8' }}>No hay usuarios registrados</p>
                </div>
            ) : (
                <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #F1F5F9' }}>
                    <div className="grid px-6 py-3"
                        style={{ gridTemplateColumns: '2fr 2fr 0.8fr 0.7fr 1fr 100px', background: '#FAFAFA', borderBottom: '1px solid #F1F5F9' }}>
                        {['Nombre', 'Email', 'Rol', 'Estado', 'Desde', ''].map((h, i) => (
                            <span key={i} className="text-xs font-semibold uppercase tracking-wide"
                                style={{ color: '#94A3B8', textAlign: i === 2 || i === 3 ? 'center' : 'left' }}>{h}</span>
                        ))}
                    </div>

                    {users.map((user, i) => {
                        const isSelf = user.email === currentUser?.email
                        return (
                            <div key={user.id}
                                className="grid px-6 py-3.5 items-center transition-all"
                                style={{ gridTemplateColumns: '2fr 2fr 0.8fr 0.7fr 1fr 100px', borderBottom: i < users.length - 1 ? '1px solid #F8FAFC' : 'none', background: '#FFFFFF' }}
                                onMouseEnter={e => e.currentTarget.style.background = '#FAFAFA'}
                                onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}>

                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0"
                                        style={{ background: '#EFF6FF', color: '#0B1E3F' }}>
                                        {user.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>
                                            {user.name}
                                            {isSelf && <span className="ml-2 text-xs font-normal" style={{ color: '#00D4FF' }}>(tú)</span>}
                                        </p>
                                    </div>
                                </div>

                                <p className="text-sm truncate" style={{ color: '#64748B' }}>{user.email}</p>

                                <div style={{ display: 'flex', justifyContent: 'center' }}>
                                    <RoleBadge role={user.role} />
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'center' }}>
                                    <span style={{
                                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                        padding: '2px 8px', borderRadius: '5px', fontSize: '10px', fontWeight: 700,
                                        background: user.is_active ? '#EFF6FF' : '#FEF2F2',
                                        color: user.is_active ? '#0B1E3F' : '#DC2626',
                                        border: `1px solid ${user.is_active ? '#BAE6FD' : '#FCA5A5'}`,
                                        whiteSpace: 'nowrap'
                                    }}>
                                        {user.is_active ? 'Activo' : 'Inactivo'}
                                    </span>
                                </div>

                                <p className="text-sm" style={{ color: '#64748B' }}>{formatDate(user.created_at)}</p>

                                <div className="flex items-center gap-1.5 justify-end">
                                    {isAdmin && !isSelf && (
                                        <>
                                            <button onClick={() => setEditUser(user)}
                                                title="Editar usuario"
                                                className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                                                style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                                                onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                                                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                                                <Edit2 size={12} />
                                            </button>
                                            <button onClick={() => setPasswordUser(user)}
                                                title="Cambiar contraseña"
                                                className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                                                style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                                                onMouseEnter={e => { e.currentTarget.style.background = '#FEF9EC'; e.currentTarget.style.borderColor = '#FDE68A'; e.currentTarget.style.color = '#B45309' }}
                                                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                                                <Key size={12} />
                                            </button>
                                            <button onClick={() => handleDelete(user)}
                                                disabled={deleting === user.id}
                                                title="Eliminar usuario"
                                                className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                                                style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: deleting === user.id ? 'not-allowed' : 'pointer', color: '#94A3B8' }}
                                                onMouseEnter={e => { if (deleting !== user.id) { e.currentTarget.style.background = '#FEF2F2'; e.currentTarget.style.borderColor = '#FCA5A5'; e.currentTarget.style.color = '#EF4444' } }}
                                                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                                                {deleting === user.id ? <RefreshCw size={12} className="animate-spin" /> : <Trash2 size={12} />}
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {showCreate && <CreateUserModal onClose={() => setShowCreate(false)} onSuccess={fetchUsers} />}
            {editUser && <EditUserModal user={editUser} onClose={() => setEditUser(null)} onSuccess={fetchUsers} />}
            {passwordUser && <ChangePasswordModal user={passwordUser} onClose={() => setPasswordUser(null)} />}
        </div>
    )
}