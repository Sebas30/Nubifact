import Field from '../components/common/Field'
import { useState, useEffect } from 'react'
import api from '../services/api'
import { toast } from '../components/Toast'
import {
  UserPlus, Search, Pencil, Trash2,
  Users, Building2, Hash, User, Phone, Mail, MapPin, Map, X
} from 'lucide-react'
import Pagination from '../components/common/Pagination'

const ITEMS_PER_PAGE = 8

export default function Clients() {
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [form, setForm] = useState({
    name: '', tax_id: '', email: '', phone: '',
    address: '', city: '', contact_name: ''
  })

  useEffect(() => { fetchClients() }, [])

  const fetchClients = async () => {
    try {
      const res = await api.get('/api/clients/')
      setClients(res.data)
    } catch {
      toast.error('Error', 'No se pudieron cargar los clientes')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editing) {
        await api.put(`/api/clients/${editing.id}`, form)
        toast.success('Cliente actualizado', `${form.name} fue actualizado correctamente`)
      } else {
        await api.post('/api/clients/', form)
        toast.success('Cliente creado', `${form.name} fue agregado correctamente`)
      }
      resetForm()
      fetchClients()
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo guardar el cliente')
    }
  }

  const handleEdit = (client) => {
    setEditing(client)
    setForm({
      name: client.name || '',
      tax_id: client.tax_id || '',
      email: client.email || '',
      phone: client.phone || '',
      address: client.address || '',
      city: client.city || '',
      contact_name: client.contact_name || ''
    })
    setShowForm(true)
  }

  const handleDelete = async (client) => {
    const confirmed = await toast.confirm(
      `¿Eliminar a ${client.name}?`,
      'Esta acción no se puede deshacer'
    )
    if (!confirmed) return
    try {
      await api.delete(`/api/clients/${client.id}`)
      toast.success('Cliente eliminado', `${client.name} fue eliminado`)
      fetchClients()
    } catch {
      toast.error('Error', 'No se pudo eliminar el cliente')
    }
  }

  const resetForm = () => {
    setForm({ name: '', tax_id: '', email: '', phone: '', address: '', city: '', contact_name: '' })
    setEditing(null)
    setShowForm(false)
  }

  const filtered = clients.filter(c =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.tax_id?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase()) ||
    c.city?.toLowerCase().includes(search.toLowerCase())
  )

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)
  const paginated = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  return (
    <div className="p-8 min-h-screen" style={{ background: '#FFFFFF' }}>

      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: '#0B1E3F' }}>Clientes</h1>
          <p className="text-sm mt-1" style={{ color: '#94A3B8' }}>
            {clients.length} cliente{clients.length !== 1 ? 's' : ''} registrado{clients.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true) }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
          style={{ background: '#FFFFFF', color: '#0B1E3F', border: '1px solid #E2E8F0', cursor: 'pointer' }}
          onMouseEnter={e => {
            e.currentTarget.style.background = '#00D4FF'
            e.currentTarget.style.borderColor = '#00D4FF'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = '#FFFFFF'
            e.currentTarget.style.borderColor = '#E2E8F0'
          }}
        >
          <UserPlus size={15} />
          Nuevo cliente
        </button>
      </div>

      {/* Modal formulario */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(11,30,63,0.25)' }}
        >
          <div
            className="w-full max-w-xl rounded-2xl p-7 relative"
            style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-base font-bold" style={{ color: '#0B1E3F' }}>
                  {editing ? 'Editar cliente' : 'Nuevo cliente'}
                </h2>
                <p className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>
                  {editing ? 'Modifica los datos del cliente' : 'Completa los datos del nuevo cliente'}
                </p>
              </div>
              <button
                onClick={resetForm}
                className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                style={{ color: '#94A3B8', border: 'none', background: 'transparent', cursor: 'pointer' }}
                onMouseEnter={e => e.currentTarget.style.background = '#F1F5F9'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Field label="Nombre empresa" name="name" placeholder="Mi Empresa S.A.S" icon={Building2} value={form.name} onChange={handleChange} />
                </div>
                <Field label="NIT" name="tax_id" placeholder="900123456-1" icon={Hash} value={form.tax_id} onChange={handleChange} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Contacto" name="contact_name" placeholder="Juan Pérez" icon={User} value={form.contact_name} onChange={handleChange} />
                <Field label="Teléfono" name="phone" placeholder="3001234567" icon={Phone} value={form.phone} onChange={handleChange} />
                <Field label="Correo" name="email" type="email" placeholder="correo@empresa.com" icon={Mail} value={form.email} onChange={handleChange} />
                <Field label="Ciudad" name="city" placeholder="Medellín" icon={Map} value={form.city} onChange={handleChange} />
              </div>

              <Field label="Dirección" name="address" placeholder="Calle 10 # 20-30" icon={MapPin} value={form.address} onChange={handleChange} />

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 rounded-lg text-sm transition-all"
                  style={{ background: '#FFFFFF', color: '#64748B', border: '1px solid #E2E8F0', cursor: 'pointer' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                  onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-semibold transition-all"
                  style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: 'pointer' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#13315C'}
                  onMouseLeave={e => e.currentTarget.style.background = '#0B1E3F'}
                >
                  {editing ? 'Guardar cambios' : 'Crear cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Buscador */}
      <div className="relative mb-5" style={{ maxWidth: '340px' }}>
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#CBD5E1' }} />
        <input
          type="text"
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
          placeholder="Buscar cliente..."
          className="w-full pl-10 pr-4 py-2 rounded-lg text-sm border focus:outline-none transition-all"
          style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
          onFocus={e => e.target.style.borderColor = '#00D4FF'}
          onBlur={e => e.target.style.borderColor = '#E2E8F0'}
        />
      </div>

      {/* Contenido */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando clientes...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center py-24 rounded-xl"
          style={{ border: '1px solid #F1F5F9' }}
        >
          <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ background: '#F8FAFC' }}>
            <Users size={20} style={{ color: '#CBD5E1' }} />
          </div>
          <p className="text-sm font-medium mb-1" style={{ color: '#0B1E3F' }}>
            {search ? 'Sin resultados' : 'Aún no hay clientes'}
          </p>
          <p className="text-xs" style={{ color: '#94A3B8' }}>
            {search ? 'Intenta con otro término' : 'Crea tu primer cliente para comenzar'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #F1F5F9' }}>
          <div
            className="grid px-6 py-3"
            style={{
              gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 80px',
              background: '#FAFAFA',
              borderBottom: '1px solid #F1F5F9'
            }}
          >
            {['Empresa', 'NIT', 'Contacto', 'Teléfono', 'Ciudad', ''].map((h, i) => (
              <span key={i} className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#94A3B8' }}>
                {h}
              </span>
            ))}
          </div>

          {paginated.map((client, i) => (
            <div
              key={client.id}
              className="grid px-6 py-3.5 items-center transition-all"
              style={{
                gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 80px',
                borderBottom: i < paginated.length - 1 ? '1px solid #F8FAFC' : 'none',
                background: '#FFFFFF'
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#FAFAFA'}
              onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}
            >
              <div>
                <p className="text-sm font-medium" style={{ color: '#0B1E3F' }}>{client.name}</p>
                {client.email && (
                  <p className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>{client.email}</p>
                )}
              </div>
              <span className="text-sm" style={{ color: '#64748B' }}>{client.tax_id || '—'}</span>
              <span className="text-sm" style={{ color: '#64748B' }}>{client.contact_name || '—'}</span>
              <span className="text-sm" style={{ color: '#64748B' }}>{client.phone || '—'}</span>
              <span className="text-sm" style={{ color: '#64748B' }}>{client.city || '—'}</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleEdit(client)}
                  title="Editar"
                  className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                  style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = '#EFF6FF'
                    e.currentTarget.style.borderColor = '#00D4FF'
                    e.currentTarget.style.color = '#0B1E3F'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.borderColor = '#E2E8F0'
                    e.currentTarget.style.color = '#94A3B8'
                  }}
                >
                  <Pencil size={13} />
                </button>
                <button
                  onClick={() => handleDelete(client)}
                  title="Eliminar"
                  className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                  style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = '#FEF2F2'
                    e.currentTarget.style.borderColor = '#FCA5A5'
                    e.currentTarget.style.color = '#EF4444'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.borderColor = '#E2E8F0'
                    e.currentTarget.style.color = '#94A3B8'
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={ITEMS_PER_PAGE}
        onPageChange={setPage}
        itemLabel="clientes"
      />
    </div>
  )
}