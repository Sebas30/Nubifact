import Field from '../components/common/Field'
import { formatCOP } from '../utils/formatters'
import { useState, useEffect } from 'react'
import { Plus, Search, Package, Edit2, Trash2, AlertTriangle, Tag, Wrench } from 'lucide-react'
import useProducts from '../hooks/useProducts'
import PageHeader from '../components/PageHeader'
import { toast } from '../components/Toast'
import Pagination from '../components/common/Pagination'
import SelectField from '../components/common/SelectField'
import { UNITS_OF_MEASURE } from '../constants'
import { useCatalogs } from '../context/CatalogsContext'

const ITEMS_PER_PAGE = 10

const Input = ({ value, onChange, placeholder, type = 'text', name }) => (
  <input
    type={type}
    name={name}
    value={value}
    onChange={onChange}
    placeholder={placeholder}
    className="w-full px-3 py-2 rounded-lg text-sm border focus:outline-none transition-all"
    style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
    onFocus={e => e.target.style.borderColor = '#00D4FF'}
    onBlur={e => e.target.style.borderColor = '#E2E8F0'}
  />
)

const Select = ({ value, onChange, name, children }) => (
  <select
    name={name}
    value={value}
    onChange={onChange}
    className="w-full px-3 py-2 rounded-lg text-sm border focus:outline-none transition-all"
    style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
    onFocus={e => e.target.style.borderColor = '#00D4FF'}
    onBlur={e => e.target.style.borderColor = '#E2E8F0'}
  >
    {children}
  </select>
)

const emptyForm = {
  name: '',
  code: '',
  description: '',
  category: '',
  price: '',
  cost: '',
  tax_rate: 19,
  stock: '',
  stock_min: '',
  unit: 'Unidad',
  is_service: false,
}

export default function Inventory() {
  const { products, loading, refetch, createProduct, updateProduct, deleteProduct, getCategories } = useProducts()
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const { catalogs: { taxRates } } = useCatalogs()
  const [filterType, setFilterType] = useState('')
  const [page, setPage] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [categories, setCategories] = useState([])

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {})
  }, [products])

  const filtered = products.filter(p => {
    const matchSearch = p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.code?.toLowerCase().includes(search.toLowerCase())
    const matchCategory = !filterCategory || p.category === filterCategory
    const matchType = !filterType ||
      (filterType === 'product' && !p.is_service) ||
      (filterType === 'service' && p.is_service)
    return matchSearch && matchCategory && matchType
  })

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)
  const paginated = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  const stockLow = products.filter(p => !p.is_service && p.stock <= p.stock_min && p.stock_min > 0).length

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setShowModal(true)
  }

  const openEdit = (product) => {
    setEditing(product)
    setForm({
      name: product.name || '',
      code: product.code || '',
      description: product.description || '',
      category: product.category || '',
      price: product.price || '',
      cost: product.cost || '',
      tax_rate: product.tax_rate ?? 19,
      stock: product.stock || '',
      stock_min: product.stock_min || '',
      unit: product.unit || 'Unidad',
      is_service: product.is_service || false,
    })
    setShowModal(true)
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleSubmit = async () => {
    if (!form.name) return toast.error('Error', 'El nombre es obligatorio')
    if (!form.price) return toast.error('Error', 'El precio es obligatorio')
    setSaving(true)
    try {
      const payload = {
        ...form,
        price: parseFloat(form.price) || 0,
        cost: parseFloat(form.cost) || 0,
        tax_rate: parseFloat(form.tax_rate) || 0,
        stock: parseFloat(form.stock) || 0,
        stock_min: parseFloat(form.stock_min) || 0,
      }
      if (editing) {
        await updateProduct(editing.id, payload)
        toast.success('Actualizado', 'Producto actualizado correctamente')
      } else {
        await createProduct(payload)
        toast.success('Creado', 'Producto creado correctamente')
      }
      setShowModal(false)
      refetch()
      getCategories().then(setCategories)
    } catch {
      toast.error('Error', 'No se pudo guardar el producto')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (product) => {
    const confirmed = await toast.confirm(
      '¿Eliminar producto?',
      `"${product.name}" será eliminado del inventario`
    )
    if (!confirmed) return
    try {
      await deleteProduct(product.id)
      toast.success('Eliminado', 'Producto eliminado correctamente')
      refetch()
    } catch {
      toast.error('Error', 'No se pudo eliminar el producto')
    }
  }

  return (
    <div className="p-8 min-h-screen" style={{ background: '#FFFFFF' }}>
      <PageHeader
        title="Inventario"
        subtitle={`${products.length} producto${products.length !== 1 ? 's' : ''} registrado${products.length !== 1 ? 's' : ''}`}
        action="Nuevo producto"
        actionIcon={Plus}
        onAction={openCreate}
      />

      {/* Alerta stock bajo */}
      {stockLow > 0 && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl mb-5"
          style={{ background: '#FEF9EC', border: '1px solid #FDE68A' }}>
          <AlertTriangle size={16} style={{ color: '#B45309', flexShrink: 0 }} />
          <p className="text-sm" style={{ color: '#B45309' }}>
            <strong>{stockLow} producto{stockLow > 1 ? 's' : ''}</strong> con stock bajo o agotado
          </p>
        </div>
      )}

      {/* Filtros */}
      <div className="flex items-center gap-3 mb-5">
        <div className="relative" style={{ maxWidth: '280px', flex: 1 }}>
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#CBD5E1' }} />
          <input
            type="text"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="Buscar por nombre o código..."
            className="w-full pl-10 pr-4 py-2 rounded-lg text-sm border focus:outline-none transition-all"
            style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
            onFocus={e => e.target.style.borderColor = '#00D4FF'}
            onBlur={e => e.target.style.borderColor = '#E2E8F0'}
          />
        </div>

        <select
          value={filterCategory}
          onChange={e => { setFilterCategory(e.target.value); setPage(1) }}
          className="px-3 py-2 rounded-lg text-sm border focus:outline-none transition-all"
          style={{ borderColor: '#E2E8F0', color: '#64748B', background: '#FFFFFF' }}
          onFocus={e => e.target.style.borderColor = '#00D4FF'}
          onBlur={e => e.target.style.borderColor = '#E2E8F0'}
        >
          <option value="">Todas las categorías</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        <select
          value={filterType}
          onChange={e => { setFilterType(e.target.value); setPage(1) }}
          className="px-3 py-2 rounded-lg text-sm border focus:outline-none transition-all"
          style={{ borderColor: '#E2E8F0', color: '#64748B', background: '#FFFFFF' }}
          onFocus={e => e.target.style.borderColor = '#00D4FF'}
          onBlur={e => e.target.style.borderColor = '#E2E8F0'}
        >
          <option value="">Todos los tipos</option>
          <option value="product">Productos</option>
          <option value="service">Servicios</option>
        </select>
      </div>

      {/* Tabla */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando inventario...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 rounded-xl" style={{ border: '1px solid #F1F5F9' }}>
          <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ background: '#F8FAFC' }}>
            <Package size={20} style={{ color: '#CBD5E1' }} />
          </div>
          <p className="text-sm font-medium mb-1" style={{ color: '#0B1E3F' }}>
            {search || filterCategory || filterType ? 'Sin resultados' : 'Aún no hay productos'}
          </p>
          <p className="text-xs" style={{ color: '#94A3B8' }}>
            {search || filterCategory || filterType ? 'Intenta con otro filtro' : 'Agrega tu primer producto al inventario'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #F1F5F9' }}>
          <div className="grid px-6 py-3"
            style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 1fr 80px', background: '#FAFAFA', borderBottom: '1px solid #F1F5F9' }}>
            {['Producto', 'Categoría', 'Precio', 'Costo', 'Stock', 'IVA', ''].map((h, i) => (
              <span key={i} className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#94A3B8' }}>{h}</span>
            ))}
          </div>

          {paginated.map((product, i) => {
            const isLow = !product.is_service && product.stock_min > 0 && product.stock <= product.stock_min
            return (
              <div key={product.id}
                className="grid px-6 py-3.5 items-center transition-all"
                style={{
                  gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 1fr 80px',
                  borderBottom: i < paginated.length - 1 ? '1px solid #F8FAFC' : 'none',
                  background: '#FFFFFF'
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#FAFAFA'}
                onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: product.is_service ? '#F0F9FF' : '#F0FDF4' }}>
                    {product.is_service
                      ? <Wrench size={14} style={{ color: '#0284C7' }} />
                      : <Package size={14} style={{ color: '#16A34A' }} />
                    }
                  </div>
                  <div>
                    <p className="text-sm font-medium" style={{ color: '#0B1E3F' }}>{product.name}</p>
                    {product.code && (
                      <p className="text-xs" style={{ color: '#94A3B8' }}>{product.code}</p>
                    )}
                  </div>
                </div>

                <div>
                  {product.category ? (
                    <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-md"
                      style={{ background: '#F1F5F9', color: '#64748B', width: 'fit-content' }}>
                      <Tag size={10} />
                      {product.category}
                    </span>
                  ) : (
                    <span className="text-xs" style={{ color: '#CBD5E1' }}>—</span>
                  )}
                </div>

                <span className="text-sm font-medium" style={{ color: '#0B1E3F' }}>{formatCOP(product.price)}</span>
                <span className="text-sm" style={{ color: '#64748B' }}>{formatCOP(product.cost)}</span>

                <div>
                  {product.is_service ? (
                    <span className="text-xs" style={{ color: '#94A3B8' }}>N/A</span>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      {isLow && <AlertTriangle size={12} style={{ color: '#F59E0B' }} />}
                      <span className="text-sm font-medium" style={{ color: isLow ? '#F59E0B' : '#0B1E3F' }}>
                        {product.stock} {product.unit}
                      </span>
                    </div>
                  )}
                </div>

                <span className="text-sm" style={{ color: '#64748B' }}>{product.tax_rate}%</span>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEdit(product)}
                    title="Editar"
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                    style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}
                  >
                    <Edit2 size={13} />
                  </button>
                  <button
                    onClick={() => handleDelete(product)}
                    title="Eliminar"
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                    style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#FEF2F2'; e.currentTarget.style.borderColor = '#FCA5A5'; e.currentTarget.style.color = '#EF4444' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={ITEMS_PER_PAGE}
        onPageChange={setPage}
        itemLabel="productos"
      />

      {/* Modal crear/editar */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ background: 'rgba(11,30,63,0.5)' }}
          onClick={e => { if (e.target === e.currentTarget) setShowModal(false) }}>
          <div className="rounded-2xl overflow-hidden"
            style={{ background: '#FFFFFF', maxWidth: '620px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>

            <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid #F1F5F9' }}>
              <div>
                <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>
                  {editing ? 'Editar producto' : 'Nuevo producto'}
                </p>
                <p className="text-xs" style={{ color: '#94A3B8' }}>
                  {editing ? 'Modifica los datos del producto' : 'Completa los datos para agregar al inventario'}
                </p>
              </div>
              <button onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5">

              {/* Tipo */}
              <div className="flex gap-3">
                {[
                  { label: 'Producto físico', value: false, icon: Package, color: '#16A34A', bg: '#F0FDF4' },
                  { label: 'Servicio', value: true, icon: Wrench, color: '#0284C7', bg: '#F0F9FF' },
                ].map(opt => {
                  const Icon = opt.icon
                  const active = form.is_service === opt.value
                  return (
                    <button key={String(opt.value)}
                      onClick={() => setForm(prev => ({ ...prev, is_service: opt.value }))}
                      className="flex items-center gap-2 flex-1 px-4 py-3 rounded-xl text-sm font-semibold transition-all"
                      style={{
                        background: active ? opt.bg : '#FAFAFA',
                        border: active ? `1.5px solid ${opt.color}` : '1px solid #E2E8F0',
                        color: active ? opt.color : '#94A3B8',
                        cursor: 'pointer'
                      }}>
                      <Icon size={16} />
                      {opt.label}
                    </button>
                  )
                })}
              </div>

              {/* Datos básicos */}
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Field label="Nombre" required>
                    <Input name="name" value={form.name} onChange={handleChange} placeholder="Ej: Camiseta manga corta" />
                  </Field>
                </div>
                <Field label="Código / referencia">
                  <Input name="code" value={form.code} onChange={handleChange} placeholder="Ej: PROD-001" />
                </Field>
                <Field label="Categoría">
                  <Input name="category" value={form.category} onChange={handleChange} placeholder="Ej: Ropa, Software..." />
                </Field>
                <div className="col-span-2">
                  <Field label="Descripción">
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      placeholder="Descripción opcional del producto..."
                      rows={2}
                      className="w-full px-3 py-2 rounded-lg text-sm border focus:outline-none transition-all resize-none"
                      style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                      onFocus={e => e.target.style.borderColor = '#00D4FF'}
                      onBlur={e => e.target.style.borderColor = '#E2E8F0'}
                    />
                  </Field>
                </div>
              </div>

              {/* Precios */}
              <div>
                <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: '#00D4FF' }}>Precios</p>
                <div className="grid grid-cols-3 gap-3">
                  <Field label="Precio de venta" required>
                    <Input type="number" name="price" value={form.price} onChange={handleChange} placeholder="0" />
                  </Field>
                  <Field label="Costo">
                    <Input type="number" name="cost" value={form.cost} onChange={handleChange} placeholder="0" />
                  </Field>
                  <Field label="IVA %">
                    <SelectField name="tax_rate" value={form.tax_rate} onChange={handleChange}
                      options={taxRates.map(t => ({ value: Number(t.value), label: t.label }))} />
                  </Field>
                </div>
              </div>

              {/* Stock — solo si es producto */}
              {!form.is_service && (
                <div>
                  <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: '#00D4FF' }}>Stock</p>
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="Stock actual">
                      <Input type="number" name="stock" value={form.stock} onChange={handleChange} placeholder="0" />
                    </Field>
                    <Field label="Stock mínimo">
                      <Input type="number" name="stock_min" value={form.stock_min} onChange={handleChange} placeholder="0" />
                    </Field>
                    <Field label="Unidad">
                      <SelectField name="unit" value={form.unit} onChange={handleChange}
                        options={UNITS_OF_MEASURE.map(u => ({ value: u, label: u }))} />
                    </Field>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 pb-6 flex gap-3">
              <button onClick={() => setShowModal(false)}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all"
                style={{ background: '#FFFFFF', color: '#64748B', border: '1px solid #E2E8F0', cursor: 'pointer' }}
                onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}>
                Cancelar
              </button>
              <button onClick={handleSubmit} disabled={saving}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold transition-all"
                style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: saving ? 'not-allowed' : 'pointer' }}
                onMouseEnter={e => { if (!saving) e.currentTarget.style.background = '#13315C' }}
                onMouseLeave={e => { if (!saving) e.currentTarget.style.background = '#0B1E3F' }}>
                {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Crear producto'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}