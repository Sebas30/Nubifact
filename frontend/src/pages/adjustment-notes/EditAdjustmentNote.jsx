import Field from '../../components/common/Field'
import LogoPreview from '../../components/common/LogoPreview'
import InfoRow from '../../components/common/InfoRow'
import { formatCOP, parseApiError } from '../../utils/formatters'
import { PAYMENT_METHODS, BACKEND } from '../../constants'
import { useCatalogs } from '../../context/CatalogsContext'
import SelectField from '../../components/common/SelectField'
import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Trash2, Send, Download, Save } from 'lucide-react'
import { PDFDownloadLink } from '@react-pdf/renderer'
import api from '../../services/api'
import { toast } from '../../components/Toast'
import useCompany from '../../hooks/useCompany'
import PageHeader from '../../components/PageHeader'
import { AdjustmentNotePDFDocument } from '../../components/pdf/AdjustmentNotePDF'

const CORRECTION_CONCEPTS = [
  { code: 1, label: 'Devolución parcial de bienes y/o no prestación parcial del servicio' },
  { code: 2, label: 'Anulación de documento soporte' },
  { code: 3, label: 'Rebaja o descuento parcial' },
  { code: 4, label: 'Ajuste de precio' },
  { code: 5, label: 'Otros' },
]

const selectStyle = {
  width: '100%', padding: '8px 12px', borderRadius: '8px',
  border: '1px solid #E2E8F0', color: '#0B1E3F', background: '#FFFFFF',
  fontSize: '14px', outline: 'none',
}

export default function EditAdjustmentNote() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { company, logoBase64 } = useCompany()
  const [loadingData, setLoadingData] = useState(true)
  const [loading, setLoading] = useState(false)
  const [savingDraft, setSavingDraft] = useState(false)
  const [ranges, setRanges] = useState([])
  const [originalNote, setOriginalNote] = useState(null)
  const [form, setForm] = useState({
    numbering_range_id: '',
    correction_concept_code: 2,
    observation: '',
    payment_method_code: '10',
  })
  const [items, setItems] = useState([])
  const { catalogs: { paymentMethods, taxRates }, paymentMethodsMap } = useCatalogs()

  useEffect(() => {
    api.get('/api/invoices/numbering-ranges')
      .then(res => {
        const all = res.data?.data?.data || []
        const naRanges = all.filter(r =>
          r.document?.toLowerCase().includes('ajuste') ||
          r.prefix?.startsWith('NA')
        )
        setRanges(naRanges.length > 0 ? naRanges : all)
      })
      .catch(() => toast.error('Error', 'No se pudieron cargar los rangos'))

    api.get(`/api/adjustment-notes/${id}`)
      .then(res => {
        const cn = res.data
        setOriginalNote(cn)
        setForm({
          numbering_range_id: String(cn.numbering_range_id || ''),
          correction_concept_code: cn.correction_concept_code || 2,
          observation: cn.observation || '',
          payment_method_code: cn.payment_method_code || '10',
        })
        setItems((cn.items || []).map(item => ({
          code_reference: item.code_reference || '',
          name: item.name,
          note: item.note || '',
          quantity: item.quantity,
          price: item.price,
          discount: item.discount || 0,
          discount_rate: item.discount_rate || 0,
          tax_rate: String(item.tax_rate?.toFixed ? item.tax_rate.toFixed(2) : '19.00'),
          unit_measure_id: item.unit_measure_id || 70,
          standard_code_id: item.standard_code_id || 1,
          is_excluded: item.is_excluded || 0,
          tribute_id: item.tribute_id || 1,
          withholding_taxes: item.withholding_taxes || []
        })))
      })
      .catch(() => {
        toast.error('Error', 'No se pudo cargar la nota de ajuste')
        navigate('/dashboard/adjustment-notes')
      })
      .finally(() => setLoadingData(false))
  }, [id])

  const calcItem = (item) => {
    const subtotal = (parseFloat(item.price) || 0) * (parseFloat(item.quantity) || 1) * (1 - (parseFloat(item.discount_rate) || 0) / 100)
    const tax = subtotal * ((parseFloat(item.tax_rate) || 0) / 100)
    return { subtotal, tax, total: subtotal + tax }
  }

  const totals = items.reduce((acc, item) => {
    const c = calcItem(item)
    return { subtotal: acc.subtotal + c.subtotal, tax: acc.tax + c.tax, total: acc.total + c.total }
  }, { subtotal: 0, tax: 0, total: 0 })

  const handleItemChange = (index, field, value) => {
    setItems(prev => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
  }

  const removeItem = (index) => {
    if (items.length === 1) return toast.error('Error', 'Debe haber al menos un ítem')
    setItems(prev => prev.filter((_, i) => i !== index))
  }

  const buildPayload = () => ({
    support_document_id: originalNote?.support_document_id,
    numbering_range_id: form.numbering_range_id ? parseInt(form.numbering_range_id) : null,
    correction_concept_code: parseInt(form.correction_concept_code),
    observation: form.observation || '',
    payment_method_code: form.payment_method_code,
    items: items.map((item, index) => ({
      code_reference: item.code_reference || `ITEM-${String(index + 1).padStart(3, '0')}`,
      name: item.name,
      note: item.note || '',
      quantity: parseFloat(item.quantity) || 1,
      price: parseFloat(item.price) || 0,
      discount: parseFloat(item.discount) || 0,
      discount_rate: parseFloat(item.discount_rate) || 0,
      tax_rate: String(item.tax_rate),
      unit_measure_id: parseInt(item.unit_measure_id) || 70,
      standard_code_id: parseInt(item.standard_code_id) || 1,
      is_excluded: parseInt(item.is_excluded) || 0,
      tribute_id: parseInt(item.tribute_id) || 1,
      withholding_taxes: item.withholding_taxes || []
    }))
  })

  const handleSaveDraft = async () => {
    if (items.length === 0) return toast.error('Error', 'Agrega al menos un ítem')
    setSavingDraft(true)
    try {
      await api.put(`/api/adjustment-notes/draft/${id}`, buildPayload())
      toast.success('Borrador guardado', 'Los cambios fueron guardados correctamente')
      navigate('/dashboard/adjustment-notes')
    } catch (err) {
      toast.error('Error', parseApiError(err))
    } finally {
      setSavingDraft(false)
    }
  }

  const handleSubmit = async () => {
    if (!form.numbering_range_id) return toast.error('Error', 'Selecciona un rango de numeración')
    if (items.length === 0) return toast.error('Error', 'Agrega al menos un ítem')
    if (items.some(i => !i.name || !i.price)) return toast.error('Error', 'Completa todos los ítems')
    setLoading(true)
    try {
      await api.put(`/api/adjustment-notes/draft/${id}`, buildPayload())
      await api.post(`/api/adjustment-notes/${id}/retry`)
      toast.success('Nota de ajuste emitida', 'Validada correctamente en la DIAN')
      navigate('/dashboard/adjustment-notes')
    } catch (err) {
      toast.error('Error', parseApiError(err))
    } finally {
      setLoading(false)
    }
  }

  const selectedRange = ranges.find(r => r.id === parseInt(form.numbering_range_id))
  const conceptLabel = CORRECTION_CONCEPTS.find(c => c.code === parseInt(form.correction_concept_code))?.label || '—'
  const paymentLabel = paymentMethodsMap[form.payment_method_code] || PAYMENT_METHODS[form.payment_method_code] || 'Efectivo'
  const client = originalNote?.client || {}
  const supportDoc = originalNote?.support_document || {}

  const draftCreditNote = {
    reference_code: originalNote?.reference_code || 'BORRADOR',
    factus_number: null,
    status: 'draft',
    numbering_range_id: form.numbering_range_id || '—',
    correction_concept_code: parseInt(form.correction_concept_code),
    observation: form.observation,
    payment_method_code: form.payment_method_code,
    subtotal: totals.subtotal,
    tax_amount: totals.tax,
    total: totals.total,
    cufe: null,
    qr_link: null,
    created_at: originalNote?.created_at || new Date().toISOString(),
  }

  if (loadingData) return (
    <div className="flex items-center justify-center min-h-screen" style={{ background: '#FFFFFF' }}>
      <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando nota de ajuste...</p>
    </div>
  )

  return (
    <div className="p-8 min-h-screen" style={{ background: '#FFFFFF' }}>
      <PageHeader
        title="Editar nota de ajuste"
        subtitle={`Borrador: ${originalNote?.reference_code}`}
        backPath="/dashboard/adjustment-notes"
      />

      <div className="grid gap-6" style={{ gridTemplateColumns: '1fr 1fr' }}>

        {/* ── FORMULARIO ─────────────────────────────────────────────── */}
        <div className="space-y-5">

          {/* Documento soporte original */}
          <div className="rounded-xl p-5" style={{ border: '1px solid #F1F5F9' }}>
            <p className="text-xs font-black uppercase tracking-widest mb-4" style={{ color: '#00D4FF' }}>Documento soporte original</p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Referencia', value: supportDoc?.reference_code || '—' },
                { label: 'Número DIAN', value: supportDoc?.factus_number || '—' },
                { label: 'Proveedor', value: client?.name || '—' },
              ].map((item, i) => (
                <div key={i} className="rounded-xl p-3 text-center" style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                  <p className="text-xs mb-1" style={{ color: '#94A3B8' }}>{item.label}</p>
                  <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Datos del proveedor (DIAN) */}
          <div className="rounded-xl p-5" style={{ border: '1px solid #F1F5F9' }}>
            <p className="text-xs font-black uppercase tracking-widest mb-4" style={{ color: '#00D4FF' }}>Datos del proveedor (DIAN)</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg p-2.5" style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                <p className="text-xs mb-0.5" style={{ color: '#94A3B8' }}>Nombre / Razón Social</p>
                <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{client?.name || '—'}</p>
              </div>
              <div className="rounded-lg p-2.5" style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                <p className="text-xs mb-0.5" style={{ color: '#94A3B8' }}>NIT / CC</p>
                <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{client?.tax_id || '—'}</p>
              </div>
              <div className="rounded-lg p-2.5" style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                <p className="text-xs mb-0.5" style={{ color: '#94A3B8' }}>Correo electrónico</p>
                <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{client?.email || '—'}</p>
              </div>
              <div className="rounded-lg p-2.5" style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                <p className="text-xs mb-0.5" style={{ color: '#94A3B8' }}>Teléfono</p>
                <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{client?.phone || '—'}</p>
              </div>
              <div className="rounded-lg p-2.5" style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                <p className="text-xs mb-0.5" style={{ color: '#94A3B8' }}>Dirección</p>
                <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{client?.address || '—'}</p>
              </div>
              <div className="rounded-lg p-2.5" style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                <p className="text-xs mb-0.5" style={{ color: '#94A3B8' }}>Ciudad</p>
                <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{client?.city || '—'}</p>
              </div>
            </div>
          </div>

          {/* Configuración */}
          <div className="rounded-xl p-5" style={{ border: '1px solid #F1F5F9' }}>
            <p className="text-xs font-black uppercase tracking-widest mb-4" style={{ color: '#00D4FF' }}>Configuración</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Rango de numeración" required>
                <select value={form.numbering_range_id}
                  onChange={e => setForm(p => ({ ...p, numbering_range_id: e.target.value }))}
                  style={selectStyle}
                  onFocus={e => e.target.style.borderColor = '#00D4FF'}
                  onBlur={e => e.target.style.borderColor = '#E2E8F0'}>
                  <option value="">Seleccionar rango...</option>
                  {ranges.map(r => (
                    <option key={r.id} value={r.id}>{r.prefix} — {r.document}</option>
                  ))}
                </select>
              </Field>
              <Field label="Concepto de corrección" required>
                <select value={form.correction_concept_code}
                  onChange={e => setForm(p => ({ ...p, correction_concept_code: e.target.value }))}
                  style={selectStyle}
                  onFocus={e => e.target.style.borderColor = '#00D4FF'}
                  onBlur={e => e.target.style.borderColor = '#E2E8F0'}>
                  {CORRECTION_CONCEPTS.map(c => (
                    <option key={c.code} value={c.code}>{c.code}. {c.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Método de pago">
                <SelectField value={form.payment_method_code}
                  onChange={e => setForm(p => ({ ...p, payment_method_code: e.target.value }))}
                  options={paymentMethods} />
              </Field>
              <Field label="Observación">
                <input type="text" value={form.observation}
                  onChange={e => setForm(p => ({ ...p, observation: e.target.value }))}
                  placeholder="Motivo de la nota de ajuste..."
                  className="w-full px-3 py-2 rounded-lg text-sm border focus:outline-none transition-all"
                  style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                  onFocus={e => e.target.style.borderColor = '#00D4FF'}
                  onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
              </Field>
            </div>
          </div>

          {/* Items */}
          <div className="rounded-xl p-5" style={{ border: '1px solid #F1F5F9' }}>
            <p className="text-xs font-black uppercase tracking-widest mb-4" style={{ color: '#00D4FF' }}>Ítems de la nota de ajuste</p>
            <div className="grid gap-1 mb-2" style={{ gridTemplateColumns: '2.5fr 0.8fr 1fr 0.7fr 1fr 32px' }}>
              {['Descripción', 'Cant.', 'Precio', 'IVA %', 'Nota / Motivo', ''].map((h, i) => (
                <span key={i} className="text-xs font-semibold uppercase" style={{ color: '#94A3B8' }}>{h}</span>
              ))}
            </div>
            {items.map((item, index) => {
              const c = calcItem(item)
              return (
                <div key={index} className="mb-3 p-3 rounded-xl" style={{ background: '#FAFAFA', border: '1px solid #F1F5F9' }}>
                  <div className="grid gap-2 mb-2" style={{ gridTemplateColumns: '2.5fr 0.8fr 1fr 0.7fr 1fr 32px', alignItems: 'center' }}>
                    <input value={item.name}
                      onChange={e => handleItemChange(index, 'name', e.target.value)}
                      placeholder="Nombre del producto"
                      className="px-2.5 py-1.5 rounded-lg text-xs border focus:outline-none transition-all"
                      style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                      onFocus={e => e.target.style.borderColor = '#00D4FF'}
                      onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
                    <input type="number" value={item.quantity} min="0.01" step="0.01"
                      onChange={e => handleItemChange(index, 'quantity', e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg text-xs border focus:outline-none transition-all"
                      style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                      onFocus={e => e.target.style.borderColor = '#00D4FF'}
                      onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
                    <input type="number" value={item.price} min="0"
                      onChange={e => handleItemChange(index, 'price', e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg text-xs border focus:outline-none transition-all"
                      style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                      onFocus={e => e.target.style.borderColor = '#00D4FF'}
                      onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
                    <SelectField value={item.tax_rate}
                      onChange={e => handleItemChange(index, 'tax_rate', e.target.value)}
                      options={taxRates}
                      className="px-2 py-1.5 rounded-lg text-xs" />
                    <input value={item.note}
                      onChange={e => handleItemChange(index, 'note', e.target.value)}
                      placeholder="Motivo..."
                      className="px-2.5 py-1.5 rounded-lg text-xs border focus:outline-none transition-all"
                      style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                      onFocus={e => e.target.style.borderColor = '#00D4FF'}
                      onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
                    <button onClick={() => removeItem(index)} disabled={items.length === 1}
                      className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                      style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: items.length === 1 ? 'not-allowed' : 'pointer', color: '#CBD5E1' }}
                      onMouseEnter={e => { if (items.length > 1) { e.currentTarget.style.background = '#FEF2F2'; e.currentTarget.style.borderColor = '#FCA5A5'; e.currentTarget.style.color = '#EF4444' } }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#CBD5E1' }}>
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <div className="flex justify-end">
                    <p className="text-xs font-bold" style={{ color: '#0B1E3F' }}>
                      Total ítem: {formatCOP(c.total)}
                    </p>
                  </div>
                </div>
              )
            })}

            {/* Totales */}
            <div className="rounded-xl p-4 mt-2" style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
              <div className="flex justify-end">
                <div style={{ width: '220px' }}>
                  {[{ label: 'Subtotal', value: totals.subtotal }, { label: 'IVA', value: totals.tax }].map((r, i) => (
                    <div key={i} className="flex justify-between mb-2">
                      <span className="text-xs" style={{ color: '#64748B' }}>{r.label}</span>
                      <span className="text-xs" style={{ color: '#0B1E3F' }}>{formatCOP(r.value)}</span>
                    </div>
                  ))}
                  <div style={{ height: '1px', background: '#E2E8F0', margin: '8px 0' }} />
                  <div className="flex justify-between">
                    <span className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Total nota de ajuste</span>
                    <span className="text-sm font-bold" style={{ color: '#0B1E3F' }}>{formatCOP(totals.total)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Botones */}
          <div className="flex gap-3">
            <PDFDownloadLink
              document={
                <AdjustmentNotePDFDocument
                  creditNote={draftCreditNote}
                  invoice={supportDoc}
                  company={company}
                  client={client}
                  items={items}
                  qrDataUrl={null}
                  logoBase64={logoBase64}
                />
              }
              fileName={`NA-Borrador-${originalNote?.reference_code || 'editar'}.pdf`}
              style={{ textDecoration: 'none', flex: 1 }}
            >
              {({ loading: pdfLoading }) => (
                <button className="w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all"
                  style={{ background: '#FFFFFF', color: '#64748B', border: '1px solid #E2E8F0', cursor: pdfLoading ? 'not-allowed' : 'pointer' }}
                  onMouseEnter={e => { if (!pdfLoading) e.currentTarget.style.background = '#F8FAFC' }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#FFFFFF' }}>
                  <Download size={15} />{pdfLoading ? 'Preparando...' : 'PDF borrador'}
                </button>
              )}
            </PDFDownloadLink>

            <button onClick={handleSaveDraft} disabled={savingDraft}
              className="py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all"
              style={{ background: savingDraft ? '#F1F5F9' : '#FFFFFF', color: savingDraft ? '#94A3B8' : '#0B1E3F', border: '1px solid #E2E8F0', cursor: savingDraft ? 'not-allowed' : 'pointer', flex: 1 }}
              onMouseEnter={e => { if (!savingDraft) e.currentTarget.style.background = '#F8FAFC' }}
              onMouseLeave={e => { if (!savingDraft) e.currentTarget.style.background = '#FFFFFF' }}>
              <Save size={15} />{savingDraft ? 'Guardando...' : 'Guardar borrador'}
            </button>

            <button onClick={handleSubmit} disabled={loading}
              className="py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all"
              style={{ background: loading ? '#F1F5F9' : '#0B1E3F', color: loading ? '#94A3B8' : '#00D4FF', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', flex: 2 }}
              onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#13315C' }}
              onMouseLeave={e => { if (!loading) e.currentTarget.style.background = '#0B1E3F' }}>
              <Send size={15} />{loading ? 'Emitiendo...' : 'Emitir nota de ajuste'}
            </button>
          </div>
        </div>

        {/* ── PREVIEW ────────────────────────────────────────────────── */}
        <div className="sticky top-8" style={{ alignSelf: 'start' }}>
          <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #E2E8F0' }}>

            <div style={{ background: '#FFFFFF', borderBottom: '2px solid #0B1E3F', padding: '18px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <LogoPreview logoUrl={company?.logo_url} />
                <p style={{ fontSize: '7px', color: '#94A3B8', letterSpacing: '1px', textTransform: 'uppercase', margin: '0 0 6px' }}>Nota de ajuste electrónica</p>
                {company && (
                  <div>
                    <p style={{ fontSize: '10px', fontWeight: 700, color: '#0B1E3F', margin: '0 0 1px' }}>{company.name}</p>
                    {company.tax_id && <p style={{ fontSize: '8px', color: '#64748B', margin: '0 0 1px' }}>NIT: {company.tax_id}</p>}
                    {company.city && <p style={{ fontSize: '8px', color: '#64748B', margin: 0 }}>{company.city}</p>}
                  </div>
                )}
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: '7px', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 2px' }}>Nota de ajuste</p>
                <p style={{ fontSize: '14px', fontWeight: 900, color: '#0B1E3F', margin: '0 0 2px' }}>
                  {selectedRange ? `${selectedRange.prefix}XXXXXXXXX` : originalNote?.reference_code || 'Borrador'}
                </p>
                <p style={{ fontSize: '8px', color: '#64748B', margin: '0 0 5px' }}>
                  {new Date().toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' })}
                </p>
                <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '7px', fontWeight: 700, background: '#FEF9EC', color: '#B45309', border: '1px solid #FDE68A' }}>BORRADOR</span>
              </div>
            </div>

            <div style={{ padding: '14px 24px' }}>

              {/* Ref factura */}
              <div style={{ background: '#F8FAFC', borderRadius: '7px', padding: '10px 12px', marginBottom: '12px', border: '1px solid #F1F5F9' }}>
                <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 5px' }}>Nota de ajuste a documento soporte</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                  {[
                    { l: 'Doc. Soporte', v: supportDoc?.reference_code || '—' },
                    { l: 'Número DIAN', v: supportDoc?.factus_number || '—' },
                    { l: 'Concepto', v: (CORRECTION_CONCEPTS.find(c => c.code === parseInt(form.correction_concept_code))?.label || '—').slice(0, 18) + '...' },
                  ].map((r, i) => (
                    <div key={i}>
                      <p style={{ fontSize: '7px', color: '#94A3B8', margin: '0 0 1px' }}>{r.l}</p>
                      <p style={{ fontSize: '9px', fontWeight: 700, color: '#0B1E3F', margin: 0 }}>{r.v}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Emisor / Cliente */}
              <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
                <div style={{ flex: 1, background: '#F8FAFC', borderRadius: '6px', padding: '9px 11px', border: '1px solid #F1F5F9' }}>
                  <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 4px' }}>Emitida por</p>
                  <p style={{ fontSize: '10px', fontWeight: 700, color: '#0B1E3F', margin: '0 0 3px' }}>{company?.name || '—'}</p>
                  <InfoRow label="NIT" value={company?.tax_id} />
                  <InfoRow label="Ciudad" value={company?.city} />
                </div>
                <div style={{ flex: 1, background: '#F8FAFC', borderRadius: '6px', padding: '9px 11px', border: '1px solid #F1F5F9' }}>
                  <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 4px' }}>Cliente</p>
                  <p style={{ fontSize: '10px', fontWeight: 700, color: '#0B1E3F', margin: '0 0 3px' }}>{client?.name || '—'}</p>
                  <InfoRow label="NIT/CC" value={client?.tax_id} />
                  <InfoRow label="Email" value={client?.email} />
                </div>
              </div>

              {/* Items */}
              <div style={{ borderRadius: '5px', overflow: 'hidden', marginBottom: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '3fr 0.8fr 1.5fr 0.7fr 1.5fr', background: '#0B1E3F', padding: '5px 9px' }}>
                  {['Descripción', 'Cant.', 'Precio', 'IVA', 'Total'].map((h, i) => (
                    <p key={i} style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', color: '#FFFFFF', margin: 0, textAlign: i > 0 ? 'right' : 'left' }}>{h}</p>
                  ))}
                </div>
                {items.map((item, i) => {
                  const c = calcItem(item)
                  return (
                    <div key={i} style={{ display: 'grid', gridTemplateColumns: '3fr 0.8fr 1.5fr 0.7fr 1.5fr', padding: '5px 9px', background: i % 2 === 0 ? '#FFFFFF' : '#FAFAFA', borderBottom: '1px solid #F8FAFC' }}>
                      <div>
                        <p style={{ fontSize: '8.5px', fontWeight: 600, color: '#0B1E3F', margin: 0 }}>{item.name || '—'}</p>
                        {item.note && <p style={{ fontSize: '7px', color: '#94A3B8', margin: 0 }}>{item.note}</p>}
                      </div>
                      <p style={{ fontSize: '8.5px', color: '#64748B', margin: 0, textAlign: 'right' }}>{item.quantity}</p>
                      <p style={{ fontSize: '8.5px', color: '#64748B', margin: 0, textAlign: 'right' }}>{formatCOP(item.price)}</p>
                      <p style={{ fontSize: '8.5px', color: '#64748B', margin: 0, textAlign: 'right' }}>{item.tax_rate}%</p>
                      <p style={{ fontSize: '8.5px', fontWeight: 700, color: '#0B1E3F', margin: 0, textAlign: 'right' }}>{formatCOP(c.total)}</p>
                    </div>
                  )
                })}
              </div>

              {/* Totales + Info */}
              <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ background: '#F8FAFC', borderRadius: '6px', padding: '9px 11px', border: '1px solid #F1F5F9', marginBottom: '7px' }}>
                    <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 2px' }}>Concepto</p>
                    <p style={{ fontSize: '9px', fontWeight: 700, color: '#0B1E3F', margin: 0 }}>{conceptLabel.slice(0, 45)}{conceptLabel.length > 45 ? '...' : ''}</p>
                  </div>
                  <div style={{ background: '#F8FAFC', borderRadius: '6px', padding: '9px 11px', border: '1px solid #F1F5F9' }}>
                    <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 2px' }}>Medio de pago</p>
                    <p style={{ fontSize: '10px', fontWeight: 700, color: '#0B1E3F', margin: 0 }}>{paymentLabel}</p>
                  </div>
                  {form.observation && (
                    <div style={{ background: '#F8FAFC', borderRadius: '6px', padding: '9px 11px', border: '1px solid #F1F5F9', marginTop: '7px' }}>
                      <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 2px' }}>Observación</p>
                      <p style={{ fontSize: '8.5px', color: '#64748B', margin: 0 }}>{form.observation}</p>
                    </div>
                  )}
                </div>
                <div style={{ width: '160px' }}>
                  <div style={{ background: '#F8FAFC', borderRadius: '6px', padding: '10px 12px', border: '1px solid #F1F5F9' }}>
                    {[{ l: 'Subtotal', v: totals.subtotal }, { l: 'IVA', v: totals.tax }].map((r, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{ fontSize: '9px', color: '#64748B' }}>{r.l}</span>
                        <span style={{ fontSize: '9px', color: '#0B1E3F' }}>{formatCOP(r.v)}</span>
                      </div>
                    ))}
                    <div style={{ height: '1px', background: '#E2E8F0', margin: '7px 0' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#0B1E3F' }}>Total NA</span>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#0B1E3F' }}>{formatCOP(totals.total)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* CUFE */}
              <div style={{ background: '#F8FAFC', border: '1px solid #F1F5F9', borderRadius: '6px', padding: '7px 11px', marginBottom: '10px' }}>
                <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 2px' }}>CUFE</p>
                <p style={{ fontSize: '8px', color: '#CBD5E1', margin: 0 }}>Se generará al emitir la nota de ajuste...</p>
              </div>

              {/* Footer */}
              <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontSize: '7.5px', color: '#94A3B8', margin: '0 0 1px' }}>Nota de ajuste electrónica · Rango: {selectedRange?.prefix || '—'}</p>
                  <p style={{ fontSize: '7.5px', color: '#94A3B8', margin: 0 }}>
                    {new Date().toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' })}
                  </p>
                </div>
                <p style={{ fontSize: '10px', fontWeight: 900, color: '#0B1E3F', margin: 0 }}>
                  Nubi<span style={{ color: '#00D4FF' }}>fact</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}