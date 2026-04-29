import { formatCOP, formatDate } from '../utils/formatters'
import { useState, useEffect } from 'react'
import { DollarSign, CheckCircle, Clock, AlertCircle, Plus, Trash2, ChevronDown, ChevronUp, X } from 'lucide-react'
import api from '../services/api'
import { toast } from '../components/Toast'
import PageHeader from '../components/PageHeader'
import WompiLinkButton from '../components/WompiLinkButton'
import { ReceiptDownloadButton } from '../components/pdf/ReceiptPDF'
import { INTERNAL_PAYMENT_METHODS } from '../constants'


function PaymentStatusBadge({ status }) {
  const config = {
    paid: { label: 'Pagada', bg: '#F0FDF4', color: '#15803D', border: '#86EFAC', icon: <CheckCircle size={11} /> },
    partial: { label: 'Parcial', bg: '#EFF6FF', color: '#1D4ED8', border: '#93C5FD', icon: <AlertCircle size={11} /> },
    pending: { label: 'Pendiente', bg: '#FEF9EC', color: '#B45309', border: '#FDE68A', icon: <Clock size={11} /> },
  }
  const c = config[status] || config.pending
  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: '4px',
        fontSize: '10px', fontWeight: 600, padding: '2px 7px', borderRadius: '5px',
        background: c.bg, color: c.color, border: `1px solid ${c.border}`, whiteSpace: 'nowrap'
      }}>
        {c.icon}
        {c.label}
      </span>
    </div>
  )
}

function StatCard({ label, value, sub, color, icon: Icon }) {
  return (
    <div className="rounded-xl p-5" style={{ border: '1px solid #F1F5F9' }}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#94A3B8' }}>{label}</p>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: '#F8FAFC' }}>
          <Icon size={15} style={{ color }} />
        </div>
      </div>
      <p className="text-xl font-black" style={{ color: '#0B1E3F' }}>{value}</p>
      {sub && <p className="text-xs mt-1" style={{ color: '#94A3B8' }}>{sub}</p>}
    </div>
  )
}

function RegisterPaymentModal({ invoice, onClose, onSuccess }) {
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('cash')
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const pending = invoice.pending
  const inputStyle = {
    width: '100%', padding: '8px 12px', borderRadius: '8px',
    border: '1px solid #E2E8F0', color: '#0B1E3F', background: '#FFFFFF',
    fontSize: '14px', outline: 'none', boxSizing: 'border-box'
  }

  const handleSubmit = async () => {
    if (!amount || parseFloat(amount) <= 0) return toast.error('Error', 'Ingresa un monto válido')
    if (parseFloat(amount) > pending) return toast.error('Error', `El monto no puede superar el saldo pendiente de ${formatCOP(pending)}`)
    setSaving(true)
    try {
      await api.post('/api/payments/', {
        invoice_id: invoice.id,
        amount: parseFloat(amount),
        payment_method: method,
        reference: reference || null,
        notes: notes || null
      })
      toast.success('Pago registrado', `Se registró un pago de ${formatCOP(parseFloat(amount))}`)
      onSuccess()
      onClose()
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo registrar el pago')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ background: 'rgba(11,30,63,0.5)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="rounded-2xl overflow-hidden" style={{ background: '#FFFFFF', maxWidth: '480px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid #F1F5F9' }}>
          <div>
            <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Registrar pago</p>
            <p className="text-xs" style={{ color: '#94A3B8' }}>{invoice.reference_code} · {invoice.client?.name}</p>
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

          {/* Resumen */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Total factura', value: formatCOP(invoice.total), color: '#0B1E3F' },
              { label: 'Pagado', value: formatCOP(invoice.total_paid), color: '#15803D' },
              { label: 'Pendiente', value: formatCOP(pending), color: '#B45309' },
            ].map((item, i) => (
              <div key={i} className="rounded-lg p-3 text-center"
                style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                <p className="text-xs" style={{ color: '#94A3B8', marginBottom: '4px' }}>{item.label}</p>
                <p className="text-sm font-bold" style={{ color: item.color }}>{item.value}</p>
              </div>
            ))}
          </div>

          {/* Wompi link */}
          <div className="rounded-xl p-4" style={{ background: '#F5F3FF', border: '1px solid #DDD6FE' }}>
            <p className="text-xs font-semibold mb-1" style={{ color: '#7C3AED' }}>
              Cobrar en línea con Wompi
            </p>
            <p className="text-xs mb-3" style={{ color: '#94A3B8' }}>
              Genera un link y compártelo con tu cliente por WhatsApp, email o cualquier canal
            </p>
            <WompiLinkButton invoiceId={invoice.id} variant="button" />
          </div>

          {/* Separador */}
          <div className="flex items-center gap-3">
            <div style={{ flex: 1, height: '1px', background: '#F1F5F9' }} />
            <p className="text-xs" style={{ color: '#94A3B8' }}>o registrar pago manual</p>
            <div style={{ flex: 1, height: '1px', background: '#F1F5F9' }} />
          </div>

          {/* Monto */}
          <div>
            <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: '#64748B' }}>
              Monto *
            </label>
            <input
              type="number"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder={`Máximo ${formatCOP(pending)}`}
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#00D4FF'}
              onBlur={e => e.target.style.borderColor = '#E2E8F0'}
            />
            <button onClick={() => setAmount(String(pending))}
              className="text-xs px-3 py-1 rounded-lg transition-all mt-2"
              style={{ background: '#EFF6FF', color: '#0B1E3F', border: '1px solid #BAE6FD', cursor: 'pointer' }}>
              Pago total ({formatCOP(pending)})
            </button>
          </div>

          {/* Método */}
          <div>
            <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: '#64748B' }}>
              Método de pago *
            </label>
            <select value={method} onChange={e => setMethod(e.target.value)} style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#00D4FF'}
              onBlur={e => e.target.style.borderColor = '#E2E8F0'}>
              {INTERNAL_PAYMENT_METHODS.map(m => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>

          {/* Referencia */}
          <div>
            <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: '#64748B' }}>
              Referencia / Comprobante
            </label>
            <input type="text" value={reference} onChange={e => setReference(e.target.value)}
              placeholder="Ej: TRF-001, cheque #123..." style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#00D4FF'}
              onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
          </div>

          {/* Notas */}
          <div>
            <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: '#64748B' }}>
              Notas
            </label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)}
              placeholder="Observaciones del pago..." rows={2}
              style={{ ...inputStyle, resize: 'none' }}
              onFocus={e => e.target.style.borderColor = '#00D4FF'}
              onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
          </div>
        </div>

        {/* Botones */}
        <div className="px-6 pb-6 flex gap-3">
          <button onClick={onClose}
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
            {saving ? 'Registrando...' : 'Registrar pago manual'}
          </button>
        </div>
      </div>
    </div>
  )
}

function PaymentHistoryRow({ invoiceId, onDelete }) {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get(`/api/payments/invoice/${invoiceId}`)
      .then(res => setPayments(res.data))
      .catch(() => { })
      .finally(() => setLoading(false))
  }, [invoiceId])

  const handleDelete = async (paymentId) => {
    const confirmed = await toast.confirm(
      '¿Eliminar pago?',
      'Se eliminará este pago y se recalculará el saldo de la factura',
      { confirmLabel: 'Eliminar', confirmColor: '#EF4444', confirmColorHover: '#DC2626' }
    )
    if (!confirmed) return
    try {
      await api.delete(`/api/payments/${paymentId}`)
      toast.success('Listo', 'Pago eliminado correctamente')
      setPayments(prev => prev.filter(p => p.id !== paymentId))
      if (onDelete) onDelete()
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo eliminar')
    }
  }

  if (loading) return (
    <tr><td colSpan={6} style={{ padding: '10px 0' }}>
      <p style={{ fontSize: '12px', color: '#94A3B8' }}>Cargando pagos...</p>
    </td></tr>
  )

  if (payments.length === 0) return (
    <tr><td colSpan={6} style={{ padding: '10px 0' }}>
      <p style={{ fontSize: '12px', color: '#94A3B8' }}>Sin pagos registrados</p>
    </td></tr>
  )

  return payments.map(p => (
    <tr key={p.id}>
      <td style={{ padding: '8px 12px 8px 0' }}>
        <span style={{
          fontSize: '11px', padding: '2px 8px', borderRadius: '5px',
          background: p.source === 'wompi' ? '#F5F3FF' : '#F8FAFC',
          color: p.source === 'wompi' ? '#7C3AED' : '#64748B',
          border: `1px solid ${p.source === 'wompi' ? '#DDD6FE' : '#E2E8F0'}`
        }}>
          {INTERNAL_PAYMENT_METHODS.find(m => m.value === p.payment_method)?.label || p.payment_method}
          {p.source === 'wompi' && ' ✓'}
        </span>
      </td>
      <td style={{ padding: '8px 12px' }}>
        <p style={{ fontSize: '12px', color: '#64748B' }}>{p.reference || '—'}</p>
        {p.notes && <p style={{ fontSize: '11px', color: '#94A3B8' }}>{p.notes}</p>}
      </td>
      <td style={{ padding: '8px 12px' }}>
        <p style={{ fontSize: '13px', fontWeight: 700, color: '#15803D' }}>{formatCOP(p.amount)}</p>
      </td>
      <td style={{ padding: '8px 12px' }}>
        <p style={{ fontSize: '12px', color: '#94A3B8' }}>{formatDate(p.created_at)}</p>
      </td>
      <td style={{ padding: '8px 4px' }}>
        <ReceiptDownloadButton paymentId={p.id} />
      </td>
      <td style={{ padding: '8px 0' }}>
        <button onClick={() => handleDelete(p.id)}
          className="w-6 h-6 rounded-lg flex items-center justify-center transition-all"
          style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
          onMouseEnter={e => { e.currentTarget.style.background = '#FEF2F2'; e.currentTarget.style.borderColor = '#FCA5A5'; e.currentTarget.style.color = '#EF4444' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
          <Trash2 size={11} />
        </button>
      </td>
    </tr>
  ))
}

export default function Payments() {
  const [invoices, setInvoices] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [expandedId, setExpandedId] = useState(null)
  const [selectedInvoice, setSelectedInvoice] = useState(null)

  useEffect(() => { fetchAll() }, [])

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [invRes, statsRes] = await Promise.all([
        api.get('/api/payments/invoices'),
        api.get('/api/payments/stats')
      ])
      setInvoices(invRes.data)
      setStats(statsRes.data)
    } catch {
      toast.error('Error', 'No se pudieron cargar los datos de pagos')
    } finally {
      setLoading(false)
    }
  }

  const filtered = invoices.filter(inv => {
    const matchSearch =
      inv.reference_code?.toLowerCase().includes(search.toLowerCase()) ||
      inv.client?.name?.toLowerCase().includes(search.toLowerCase()) ||
      inv.factus_number?.toLowerCase().includes(search.toLowerCase())
    const matchFilter = filter === 'all' || inv.payment_status === filter
    return matchSearch && matchFilter
  })

  return (
    <div className="p-8 min-h-screen" style={{ background: '#FFFFFF' }}>
      <PageHeader title="Pagos" subtitle="Gestiona el estado de pago de tus facturas" />

      {stats && (
        <div className="grid grid-cols-4 gap-4 mb-6">
          <StatCard label="Total facturado" value={formatCOP(stats.total_invoiced)}
            sub={`${stats.total_invoices} facturas validadas`} color="#0B1E3F" icon={DollarSign} />
          <StatCard label="Total recaudado" value={formatCOP(stats.total_paid)}
            sub={`${stats.count_paid} facturas pagadas`} color="#15803D" icon={CheckCircle} />
          <StatCard label="Cartera pendiente" value={formatCOP(stats.total_pending)}
            sub={`${stats.count_pending} facturas pendientes`} color="#B45309" icon={Clock} />
          <StatCard label="Pago parcial" value={`${stats.count_partial} facturas`}
            sub="Con abonos registrados" color="#1D4ED8" icon={AlertCircle} />
        </div>
      )}

      <div className="flex items-center gap-3 mb-5">
        <div style={{ maxWidth: '300px', flex: 1 }}>
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Buscar por cliente o referencia..."
            className="w-full px-4 py-2 rounded-lg text-sm border focus:outline-none transition-all"
            style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
            onFocus={e => e.target.style.borderColor = '#00D4FF'}
            onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
        </div>
        <div className="flex items-center gap-2">
          {[
            { value: 'all', label: 'Todas' },
            { value: 'pending', label: 'Pendientes' },
            { value: 'partial', label: 'Parciales' },
            { value: 'paid', label: 'Pagadas' },
          ].map(f => (
            <button key={f.value} onClick={() => setFilter(f.value)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
              style={{
                background: filter === f.value ? '#0B1E3F' : '#F8FAFC',
                color: filter === f.value ? '#00D4FF' : '#64748B',
                border: `1px solid ${filter === f.value ? '#0B1E3F' : '#E2E8F0'}`,
                cursor: 'pointer'
              }}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando pagos...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 rounded-xl"
          style={{ border: '1px solid #F1F5F9' }}>
          <DollarSign size={24} style={{ color: '#CBD5E1', marginBottom: '12px' }} />
          <p className="text-sm font-medium" style={{ color: '#0B1E3F' }}>Sin facturas</p>
          <p className="text-xs" style={{ color: '#94A3B8' }}>No hay facturas validadas con ese filtro</p>
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #F1F5F9' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#FAFAFA', borderBottom: '1px solid #F1F5F9' }}>
                {['Factura', 'Cliente', 'Total', 'Recaudado', 'Estado', 'Acciones'].map((h, i) => (
                  <th key={i} style={{
                    padding: '10px 24px', textAlign: 'left',
                    fontSize: '11px', fontWeight: 600,
                    textTransform: 'uppercase', color: '#94A3B8', letterSpacing: '0.05em'
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((inv) => (
                <>
                  <tr
                    key={inv.id}
                    style={{
                      borderBottom: expandedId === inv.id ? 'none' : '1px solid #F8FAFC',
                      background: expandedId === inv.id ? '#F8FAFC' : '#FFFFFF',
                    }}
                    onMouseEnter={e => { if (expandedId !== inv.id) e.currentTarget.style.background = '#FAFAFA' }}
                    onMouseLeave={e => { if (expandedId !== inv.id) e.currentTarget.style.background = '#FFFFFF' }}
                  >
                    <td style={{ padding: '14px 24px' }}>
                      <p style={{ fontSize: '13px', fontWeight: 600, color: '#0B1E3F' }}>{inv.reference_code}</p>
                      <p style={{ fontSize: '11px', color: '#94A3B8' }}>{inv.factus_number || '—'}</p>
                    </td>
                    <td style={{ padding: '14px 24px' }}>
                      <p style={{ fontSize: '13px', color: '#0B1E3F' }}>{inv.client?.name || '—'}</p>
                      <p style={{ fontSize: '11px', color: '#94A3B8' }}>{inv.client?.email || ''}</p>
                    </td>
                    <td style={{ padding: '14px 24px' }}>
                      <p style={{ fontSize: '13px', fontWeight: 600, color: '#0B1E3F' }}>{formatCOP(inv.total)}</p>
                    </td>
                    <td style={{ padding: '14px 24px' }}>
                      <p style={{ fontSize: '13px', fontWeight: 600, color: '#15803D' }}>{formatCOP(inv.total_paid)}</p>
                      {inv.pending > 0 && (
                        <p style={{ fontSize: '11px', color: '#B45309' }}>Falta: {formatCOP(inv.pending)}</p>
                      )}
                    </td>
                    <td style={{ padding: '14px 24px' }}>
                      <PaymentStatusBadge status={inv.payment_status} />
                    </td>
                    <td style={{ padding: '14px 24px' }}>
                      <div className="flex items-center gap-1.5">

                        {/* Registrar pago */}
                        {inv.payment_status !== 'paid' && (
                          <button
                            onClick={() => setSelectedInvoice(inv)}
                            title="Registrar pago"
                            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                            style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                            onMouseEnter={e => { e.currentTarget.style.background = '#F0FDF4'; e.currentTarget.style.borderColor = '#86EFAC'; e.currentTarget.style.color = '#15803D' }}
                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}
                          >
                            <Plus size={13} />
                          </button>
                        )}

                        {/* Generar link Wompi */}
                        {inv.payment_status !== 'paid' && (
                          <WompiLinkButton invoiceId={inv.id} variant="icon" />
                        )}

                        {/* Ver historial */}
                        <button
                          onClick={() => setExpandedId(expandedId === inv.id ? null : inv.id)}
                          title="Ver historial de pagos"
                          className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                          style={{
                            background: expandedId === inv.id ? '#EFF6FF' : 'transparent',
                            border: `1px solid ${expandedId === inv.id ? '#00D4FF' : '#E2E8F0'}`,
                            cursor: 'pointer',
                            color: expandedId === inv.id ? '#0B1E3F' : '#94A3B8'
                          }}
                          onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                          onMouseLeave={e => {
                            if (expandedId !== inv.id) {
                              e.currentTarget.style.background = 'transparent'
                              e.currentTarget.style.borderColor = '#E2E8F0'
                              e.currentTarget.style.color = '#94A3B8'
                            }
                          }}
                        >
                          {expandedId === inv.id ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                      </div>
                    </td>
                  </tr>

                  {expandedId === inv.id && (
                    <tr key={`history-${inv.id}`}
                      style={{ background: '#F8FAFC', borderBottom: '1px solid #F1F5F9' }}>
                      <td colSpan={6} style={{ padding: '0 24px 16px 48px' }}>
                        <p style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94A3B8', marginBottom: '12px' }}>
                          Historial de pagos
                        </p>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                          <thead>
                            <tr>
                              {['Método', 'Referencia / Notas', 'Monto', 'Fecha', '', ''].map((h, i) => (
                                <th key={i} style={{
                                  padding: '4px 12px 8px 0', textAlign: 'left',
                                  fontSize: '10px', fontWeight: 600,
                                  textTransform: 'uppercase', color: '#CBD5E1'
                                }}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            <PaymentHistoryRow invoiceId={inv.id} onDelete={fetchAll} />
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedInvoice && (
        <RegisterPaymentModal
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
          onSuccess={fetchAll}
        />
      )}
    </div>
  )
}