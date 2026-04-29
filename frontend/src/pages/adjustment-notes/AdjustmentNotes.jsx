import LogoPreview from '../../components/common/LogoPreview'
import InfoRow from '../../components/common/InfoRow'
import { formatCOP, formatDate } from '../../utils/formatters'
import { PAYMENT_METHODS, BACKEND } from '../../constants'
import { useState, useEffect } from 'react'
import { FileText, Search, ChevronLeft, ChevronRight, ExternalLink, RefreshCw, Eye, X, Download, Edit2, FileCode } from 'lucide-react'
import { PDFDownloadLink } from '@react-pdf/renderer'
import { AdjustmentNoteDownloadButton, AdjustmentNotePDFDocument } from '../../components/pdf/AdjustmentNotePDF'
import { QRCodeSVG } from 'qrcode.react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import { toast } from '../../components/Toast'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import SendEmailButton from '../../components/SendEmailButton'
import useCompany from '../../hooks/useCompany'

const ITEMS_PER_PAGE = 8


const formatDateLong = (dateStr) =>
  new Date(dateStr).toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' })

const CORRECTION_CONCEPTS = {
  1: 'Devolución parcial',
  2: 'Anulación',
  3: 'Rebaja o descuento',
  4: 'Ajuste de precio',
  5: 'Otros',
}

const CORRECTION_CONCEPTS_FULL = {
  1: 'Devolución parcial de bienes y/o no prestación parcial del servicio',
  2: 'Anulación de documento soporte',
  3: 'Rebaja o descuento parcial',
  4: 'Ajuste de precio',
  5: 'Otros',
}

function AdjustmentNotePreview({ note, company, logoUrl }) {
  const isDraft = note.status !== 'validated'
  const conceptFull = CORRECTION_CONCEPTS_FULL[note.correction_concept_code] || '—'
  const paymentLabel = PAYMENT_METHODS[note.payment_method_code] || 'Efectivo'
  const client = note.client || {}
  const invoice = note.support_document || {}

  return (
    <div style={{ background: '#FFFFFF', fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif', borderRadius: '10px', overflow: 'hidden', border: '1px solid #E2E8F0', position: 'relative' }}>
      <div style={{ background: '#FFFFFF', borderBottom: '2px solid #0B1E3F', padding: '18px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <LogoPreview logoUrl={logoUrl} />
          <p style={{ fontSize: '7px', color: '#94A3B8', letterSpacing: '1px', textTransform: 'uppercase', margin: '0 0 6px' }}>Nota de ajuste electrónica</p>
          {company && (
            <div>
              <p style={{ fontSize: '10px', fontWeight: 700, color: '#0B1E3F', margin: '0 0 1px' }}>{company.name}</p>
              {company.tax_id && <p style={{ fontSize: '8px', color: '#64748B', margin: '0 0 1px' }}>NIT: {company.tax_id}</p>}
              {company.email && <p style={{ fontSize: '8px', color: '#64748B', margin: '0 0 1px' }}>{company.email}</p>}
              {company.phone && <p style={{ fontSize: '8px', color: '#64748B', margin: 0 }}>Tel: {company.phone}</p>}
            </div>
          )}
        </div>
        <div style={{ textAlign: 'right' }}>
          <p style={{ fontSize: '7px', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 3px' }}>Nota de ajuste</p>
          <p style={{ fontSize: '17px', fontWeight: 900, color: '#0B1E3F', margin: '0 0 2px' }}>{note.factus_number || note.reference_code}</p>
          <p style={{ fontSize: '9px', color: '#64748B', margin: '0 0 6px' }}>{formatDateLong(note.created_at)}</p>
          {isDraft
            ? <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '8px', fontWeight: 700, background: '#FEF9EC', color: '#B45309', border: '1px solid #FDE68A' }}>BORRADOR</span>
            : <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '8px', fontWeight: 700, background: '#F0FDF4', color: '#15803D', border: '1px solid #86EFAC' }}>✓ VALIDADA DIAN</span>
          }
        </div>
      </div>

      {isDraft && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', zIndex: 0 }}>
          <p style={{ fontSize: '44px', fontWeight: 900, color: '#EF4444', opacity: 0.04, transform: 'rotate(-35deg)', letterSpacing: '4px', whiteSpace: 'nowrap' }}>DOCUMENTO DE PRUEBA</p>
        </div>
      )}

      <div style={{ padding: '16px 24px', position: 'relative', zIndex: 1 }}>
        <div style={{ background: '#F8FAFC', borderRadius: '7px', padding: '10px 14px', marginBottom: '14px', border: '1px solid #F1F5F9' }}>
          <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 6px' }}>Nota de ajuste a documento soporte</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            {[
              { l: 'Doc. Soporte', v: invoice.reference_code || '—' },
              { l: 'Número DIAN', v: invoice.factus_number || '—' },
              { l: 'Concepto', v: CORRECTION_CONCEPTS[note.correction_concept_code] || '—' },
            ].map((r, i) => (
              <div key={i}>
                <p style={{ fontSize: '7px', color: '#94A3B8', margin: '0 0 1px' }}>{r.l}</p>
                <p style={{ fontSize: '9px', fontWeight: 700, color: '#0B1E3F', margin: 0 }}>{r.v}</p>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
          {[
            { title: 'Emitida por', name: company?.name, rows: [{ l: 'NIT', v: company?.tax_id }, { l: 'Email', v: company?.email }, { l: 'Ciudad', v: company?.city }] },
            { title: 'Cliente', name: client?.name, rows: [{ l: 'NIT/CC', v: client?.tax_id }, { l: 'Email', v: client?.email }, { l: 'Tel', v: client?.phone }, { l: 'Ciudad', v: client?.city }] },
          ].map((party, i) => (
            <div key={i} style={{ flex: 1, background: '#F8FAFC', borderRadius: '7px', padding: '10px 12px', border: '1px solid #F1F5F9' }}>
              <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 5px' }}>{party.title}</p>
              <p style={{ fontSize: '11px', fontWeight: 700, color: '#0B1E3F', margin: '0 0 4px' }}>{party.name || '—'}</p>
              {party.rows.map((r, j) => <InfoRow key={j} label={r.l} value={r.v} />)}
            </div>
          ))}
        </div>

        <div style={{ borderRadius: '5px', overflow: 'hidden', marginBottom: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '3fr 0.8fr 1.5fr 0.7fr 1.5fr', background: '#0B1E3F', padding: '6px 10px' }}>
            {['Descripción', 'Cant.', 'Precio unit.', 'IVA', 'Total'].map((h, i) => (
              <p key={i} style={{ fontSize: '7.5px', fontWeight: 700, textTransform: 'uppercase', color: '#FFFFFF', margin: 0, textAlign: i > 0 ? 'right' : 'left' }}>{h}</p>
            ))}
          </div>
          {note.items && note.items.length > 0 ? note.items.map((item, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '3fr 0.8fr 1.5fr 0.7fr 1.5fr', padding: '6px 10px', background: i % 2 === 0 ? '#FFFFFF' : '#FAFAFA', borderBottom: '1px solid #F8FAFC' }}>
              <div>
                <p style={{ fontSize: '9px', fontWeight: 600, color: '#0B1E3F', margin: 0 }}>{item.name || '—'}</p>
                {item.note && <p style={{ fontSize: '7px', color: '#94A3B8', margin: 0 }}>{item.note}</p>}
              </div>
              <p style={{ fontSize: '9px', color: '#64748B', margin: 0, textAlign: 'right' }}>{item.quantity}</p>
              <p style={{ fontSize: '9px', color: '#64748B', margin: 0, textAlign: 'right' }}>{formatCOP(item.price)}</p>
              <p style={{ fontSize: '9px', color: '#64748B', margin: 0, textAlign: 'right' }}>{item.tax_rate}%</p>
              <p style={{ fontSize: '9px', fontWeight: 700, color: '#0B1E3F', margin: 0, textAlign: 'right' }}>{formatCOP(item.total)}</p>
            </div>
          )) : (
            <div style={{ padding: '10px', background: '#FAFAFA' }}>
              <p style={{ fontSize: '9px', color: '#94A3B8', margin: 0 }}>Sin ítems</p>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
          <div style={{ flex: 1 }}>
            <div style={{ background: '#F8FAFC', borderRadius: '7px', padding: '10px 12px', border: '1px solid #F1F5F9', marginBottom: '8px' }}>
              <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 3px' }}>Concepto de corrección</p>
              <p style={{ fontSize: '9px', fontWeight: 700, color: '#0B1E3F', margin: 0 }}>{conceptFull}</p>
            </div>
            <div style={{ background: '#F8FAFC', borderRadius: '7px', padding: '10px 12px', border: '1px solid #F1F5F9' }}>
              <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 3px' }}>Medio de pago</p>
              <p style={{ fontSize: '11px', fontWeight: 700, color: '#0B1E3F', margin: 0 }}>{paymentLabel}</p>
            </div>
            {note.observation && (
              <div style={{ background: '#F8FAFC', borderRadius: '7px', padding: '10px 12px', border: '1px solid #F1F5F9', marginTop: '8px' }}>
                <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 3px' }}>Observación</p>
                <p style={{ fontSize: '9px', color: '#64748B', margin: 0 }}>{note.observation}</p>
              </div>
            )}
          </div>
          <div style={{ width: '180px' }}>
            <div style={{ background: '#F8FAFC', borderRadius: '7px', padding: '12px 14px', border: '1px solid #F1F5F9' }}>
              {[{ l: 'Subtotal', v: note.subtotal }, { l: 'IVA', v: note.tax_amount }].map((r, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                  <span style={{ fontSize: '10px', color: '#64748B' }}>{r.l}</span>
                  <span style={{ fontSize: '10px', color: '#0B1E3F' }}>{formatCOP(r.v)}</span>
                </div>
              ))}
              <div style={{ height: '1px', background: '#E2E8F0', margin: '8px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0B1E3F' }}>Total NA</span>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0B1E3F' }}>{formatCOP(note.total)}</span>
              </div>
            </div>
          </div>
        </div>

        {!isDraft && note.qr_link && (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '12px', background: '#F8FAFC', borderRadius: '7px', padding: '12px', border: '1px solid #F1F5F9' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
              <QRCodeSVG value={note.qr_link} size={70} bgColor="#FFFFFF" fgColor="#0B1E3F" level="M" />
              <p style={{ fontSize: '8px', color: '#94A3B8', textAlign: 'center', maxWidth: '70px', margin: 0 }}>Verificar en DIAN</p>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 4px' }}>Verificación DIAN</p>
              <p style={{ fontSize: '8px', color: '#0B1E3F', wordBreak: 'break-all', margin: 0 }}>{note.qr_link}</p>
            </div>
          </div>
        )}

        <div style={{ background: '#F8FAFC', border: '1px solid #F1F5F9', borderRadius: '7px', padding: '8px 12px', marginBottom: '12px' }}>
          <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 3px' }}>CUFE</p>
          {note.cufe
            ? <p style={{ fontSize: '7.5px', color: '#64748B', wordBreak: 'break-all', fontFamily: 'monospace', margin: 0 }}>{note.cufe}</p>
            : <p style={{ fontSize: '8px', color: '#CBD5E1', margin: 0 }}>Se generará al emitir la nota de ajuste...</p>
          }
        </div>

        <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ fontSize: '7.5px', color: '#94A3B8', margin: '0 0 1px' }}>Nota de ajuste electrónica · Rango ID: {note.numbering_range_id || '—'}</p>
            <p style={{ fontSize: '7.5px', color: '#94A3B8', margin: '0 0 1px' }}>Fecha de expedición: {formatDateLong(note.created_at)}</p>
            {!isDraft && note.factus_number && <p style={{ fontSize: '7.5px', color: '#94A3B8', margin: 0 }}>Número DIAN: {note.factus_number}</p>}
          </div>
          <p style={{ fontSize: '10px', fontWeight: 900, color: '#0B1E3F', margin: 0 }}>
            Nubi<span style={{ color: '#00D4FF' }}>fact</span>
          </p>
        </div>
      </div>
    </div>
  )
}

function AdjustmentNoteModal({ note: noteProp, onClose, onRetry, company, logoBase64 }) {
  const [note, setNote] = useState(null)
  const [loading, setLoading] = useState(true)
  const [retrying, setRetrying] = useState(false)

  useEffect(() => {
    api.get(`/api/adjustment-notes/${noteProp.id}`)
      .then(res => setNote(res.data))
      .catch(() => setNote(noteProp))
      .finally(() => setLoading(false))
  }, [noteProp.id])

  const handleRetry = async () => {
    setRetrying(true)
    try {
      await onRetry(note.id)
      onClose()
    } finally {
      setRetrying(false)
    }
  }

  const isValidated = note?.status === 'validated'
  const logoUrl = company?.logo_url || null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ background: 'rgba(11,30,63,0.5)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="rounded-2xl overflow-hidden"
        style={{ background: '#FFFFFF', maxWidth: '760px', width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>

        <div className="flex items-center justify-between px-6 py-4 flex-shrink-0"
          style={{ borderBottom: '1px solid #F1F5F9' }}>
          <div>
            <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Nota de ajuste</p>
            <p className="text-xs" style={{ color: '#94A3B8' }}>{noteProp.factus_number || noteProp.reference_code}</p>
          </div>
          <div className="flex items-center gap-2">
            {isValidated && note?.qr_link && (
              <a href={note.qr_link} target="_blank" rel="noreferrer"
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all"
                style={{ background: 'transparent', border: '1px solid #E2E8F0', color: '#64748B', textDecoration: 'none' }}
                onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#64748B' }}>
                <ExternalLink size={13} />Ver en DIAN
              </a>
            )}
            {isValidated && note?.factus_number && (
              <SendEmailButton
                documentId={note.id}
                documentNumber={note.factus_number}
                endpoint="/api/adjustment-notes/send-email"
                variant="button"
              />
            )}
            {note?.status === 'error' && (
              <button onClick={handleRetry} disabled={retrying}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all"
                style={{ background: '#FEF9EC', color: '#B45309', border: '1px solid #FDE68A', cursor: retrying ? 'not-allowed' : 'pointer' }}>
                <RefreshCw size={13} className={retrying ? 'animate-spin' : ''} />
                {retrying ? 'Reintentando...' : 'Reintentar'}
              </button>
            )}
            {note && (
              <AdjustmentNoteDownloadButton
                creditNote={note}
                invoice={note.support_document || {}}
                company={company}
                client={note.client || {}}
                items={note.items || []}
                logoBase64={logoBase64}
                label="Descargar PDF"
              />
            )}
            <button onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
              style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
              onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <X size={15} />
            </button>
          </div>
        </div>

        <div style={{ overflowY: 'auto', padding: '24px', background: '#F8FAFC', flex: 1 }}>
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando nota de ajuste...</p>
            </div>
          ) : (
            <AdjustmentNotePreview note={note} company={company} logoUrl={logoUrl} />
          )}
        </div>
      </div>
    </div>
  )
}

export default function AdjustmentNotes() {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selectedNote, setSelectedNote] = useState(null)
  const [retrying, setRetrying] = useState(null)
  const { company, logoBase64 } = useCompany()
  const navigate = useNavigate()
  const [downloadingXml, setDownloadingXml] = useState(null)


  useEffect(() => { fetchNotes() }, [])

  const handleDownloadXml = async (note) => {
    if (!note.factus_number) return toast.error('Error', 'Esta nota de ajuste no tiene número DIAN')
    setDownloadingXml(note.id)
    try {
      const res = await api.get(`/api/adjustment-notes/xml/${note.id}`)
      const { file_name, xml_base_64_encoded } = res.data
      const byteCharacters = atob(xml_base_64_encoded)
      const byteNumbers = Array.from(byteCharacters, c => c.charCodeAt(0))
      const byteArray = new Uint8Array(byteNumbers)
      const blob = new Blob([byteArray], { type: 'application/xml' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${file_name}.xml`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      toast.success('XML descargado', `Archivo ${file_name}.xml descargado correctamente`)
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo descargar el XML')
    } finally {
      setDownloadingXml(null)
    }
  }

  const fetchNotes = async () => {
    setLoading(true)
    try {
      const res = await api.get('/api/adjustment-notes/')
      setNotes(res.data)
    } catch {
      toast.error('Error', 'No se pudieron cargar las notas de ajuste')
    } finally {
      setLoading(false)
    }
  }

  const handleRetry = async (id) => {
    setRetrying(id)
    try {
      await api.post(`/api/adjustment-notes/${id}/retry`)
      toast.success('Listo', 'Nota de ajuste validada correctamente')
      fetchNotes()
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo reintentar')
    } finally {
      setRetrying(null)
    }
  }

  const filtered = notes.filter(n =>
    n.reference_code?.toLowerCase().includes(search.toLowerCase()) ||
    n.factus_number?.toLowerCase().includes(search.toLowerCase()) ||
    n.client?.name?.toLowerCase().includes(search.toLowerCase())
  )

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)
  const paginated = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  return (
    <div className="p-8 min-h-screen" style={{ background: '#FFFFFF' }}>
      <PageHeader
        title="Notas de ajuste"
        subtitle={`${notes.length} nota${notes.length !== 1 ? 's' : ''} registrada${notes.length !== 1 ? 's' : ''}`}
      />

      <div className="flex items-start gap-3 p-4 rounded-xl mb-5"
        style={{ background: '#EFF6FF', border: '1px solid #BAE6FD' }}>
        <FileText size={15} style={{ color: '#0284C7', flexShrink: 0, marginTop: '1px' }} />
        <div>
          <p className="text-xs font-semibold" style={{ color: '#0284C7' }}>¿Cómo crear una nota de ajuste?</p>
          <p className="text-xs" style={{ color: '#0369A1' }}>
            Ve a <strong>Documentos Soporte</strong>, busca el documento soporte validado y haz clic en el botón de nota de ajuste. Solo disponible para facturas emitidas después de la última actualización.
          </p>
        </div>
      </div>

      <div className="relative mb-5" style={{ maxWidth: '340px' }}>
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#CBD5E1' }} />
        <input type="text" value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
          placeholder="Buscar por referencia o cliente..."
          className="w-full pl-10 pr-4 py-2 rounded-lg text-sm border focus:outline-none transition-all"
          style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
          onFocus={e => e.target.style.borderColor = '#00D4FF'}
          onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando notas de ajuste...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 rounded-xl" style={{ border: '1px solid #F1F5F9' }}>
          <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ background: '#F8FAFC' }}>
            <FileText size={20} style={{ color: '#CBD5E1' }} />
          </div>
          <p className="text-sm font-medium mb-1" style={{ color: '#0B1E3F' }}>
            {search ? 'Sin resultados' : 'No hay notas de ajuste'}
          </p>
          <p className="text-xs" style={{ color: '#94A3B8' }}>
            {search ? 'Intenta con otro término' : 'Las notas de ajuste se crean desde el módulo de Documentos Soporte'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #F1F5F9' }}>
          <div className="grid px-6 py-3"
            style={{ gridTemplateColumns: '1.5fr 1.5fr 1.5fr 1fr 1fr 1fr 1fr 150px', background: '#FAFAFA', borderBottom: '1px solid #F1F5F9' }}>
            {['Referencia', 'Número DIAN', 'Cliente', 'Concepto', 'Fecha', 'Total', 'Estado', 'Acciones'].map((h, i) => (
              <span key={i} className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#94A3B8' }}>{h}</span>
            ))}
          </div>

          {paginated.map((note, i) => (
            <div key={note.id}
              className="grid px-6 py-3.5 items-center transition-all"
              style={{ gridTemplateColumns: '1.5fr 1.5fr 1.5fr 1fr 1fr 1fr 1fr 150px', borderBottom: i < paginated.length - 1 ? '1px solid #F8FAFC' : 'none', background: '#FFFFFF' }}
              onMouseEnter={e => e.currentTarget.style.background = '#FAFAFA'}
              onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}>

              <p className="text-sm font-medium" style={{ color: '#0B1E3F' }}>{note.reference_code}</p>
              <p className="text-sm" style={{ color: '#64748B' }}>{note.factus_number || '—'}</p>
              <div>
                <p className="text-sm" style={{ color: '#0B1E3F' }}>{note.client?.name || '—'}</p>
                {note.client?.tax_id && <p className="text-xs" style={{ color: '#94A3B8' }}>{note.client.tax_id}</p>}
              </div>
              <p className="text-xs" style={{ color: '#64748B' }}>{CORRECTION_CONCEPTS[note.correction_concept_code] || '—'}</p>
              <p className="text-sm" style={{ color: '#64748B' }}>{formatDate(note.created_at)}</p>
              <p className="text-sm font-medium" style={{ color: '#0B1E3F' }}>{formatCOP(note.total)}</p>
              <StatusBadge status={note.status} />

              <div className="flex items-center gap-1.5">
                <button onClick={() => setSelectedNote(note)} title="Ver nota de ajuste"
                  className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                  style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                  <Eye size={13} />
                </button>

                {(note.status === 'draft' || note.status === 'error') && (
                  <button onClick={() => navigate(`/dashboard/adjustment-notes/edit/${note.id}`)}
                    title="Editar borrador"
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                    style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#FEF9EC'; e.currentTarget.style.borderColor = '#FDE68A'; e.currentTarget.style.color = '#B45309' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                    <Edit2 size={13} />
                  </button>
                )}

                {note.status === 'validated' && note.qr_link && (
                  <a href={note.qr_link} target="_blank" rel="noreferrer" title="Ver en DIAN"
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                    style={{ background: 'transparent', border: '1px solid #E2E8F0', color: '#94A3B8', textDecoration: 'none' }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                    <ExternalLink size={13} />
                  </a>
                )}

                {/* Descargar XML */}
                {note.status === 'validated' && note.factus_number && (
                  <button
                    onClick={() => handleDownloadXml(note)}
                    disabled={downloadingXml === note.id}
                    title="Descargar XML"
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                    style={{
                      background: 'transparent',
                      border: '1px solid #E2E8F0',
                      cursor: downloadingXml === note.id ? 'not-allowed' : 'pointer',
                      color: '#94A3B8'
                    }}
                    onMouseEnter={e => {
                      if (downloadingXml !== note.id) {
                        e.currentTarget.style.background = '#F0FDF4'
                        e.currentTarget.style.borderColor = '#86EFAC'
                        e.currentTarget.style.color = '#15803D'
                      }
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = 'transparent'
                      e.currentTarget.style.borderColor = '#E2E8F0'
                      e.currentTarget.style.color = '#94A3B8'
                    }}
                  >
                    {downloadingXml === note.id
                      ? <RefreshCw size={13} className="animate-spin" />
                      : <FileCode size={13} />
                    }
                  </button>
                )}

                {note.status === 'validated' && note.factus_number && (
                  <SendEmailButton
                    documentId={note.id}
                    documentNumber={note.factus_number}
                    endpoint="/api/adjustment-notes/send-email"
                    variant="icon"
                  />
                )}

                {note.status === 'error' && (
                  <button onClick={() => handleRetry(note.id)} disabled={retrying === note.id} title="Reintentar"
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                    style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: retrying === note.id ? 'not-allowed' : 'pointer', color: '#94A3B8' }}
                    onMouseEnter={e => { if (retrying !== note.id) { e.currentTarget.style.background = '#FEF9EC'; e.currentTarget.style.borderColor = '#FDE68A'; e.currentTarget.style.color = '#B45309' } }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                    <RefreshCw size={13} className={retrying === note.id ? 'animate-spin' : ''} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-5">
          <p className="text-xs" style={{ color: '#94A3B8' }}>
            {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min(page * ITEMS_PER_PAGE, filtered.length)} de {filtered.length} notas
          </p>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
              style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', color: page === 1 ? '#CBD5E1' : '#0B1E3F', cursor: page === 1 ? 'not-allowed' : 'pointer' }}>
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
              <button key={n} onClick={() => setPage(n)}
                className="w-7 h-7 rounded-lg text-xs font-semibold transition-all"
                style={{ background: page === n ? '#0B1E3F' : '#FFFFFF', color: page === n ? '#00D4FF' : '#64748B', border: '1px solid #E2E8F0', cursor: 'pointer' }}>
                {n}
              </button>
            ))}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
              style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', color: page === totalPages ? '#CBD5E1' : '#0B1E3F', cursor: page === totalPages ? 'not-allowed' : 'pointer' }}>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {selectedNote && (
        <AdjustmentNoteModal
          note={selectedNote}
          onClose={() => setSelectedNote(null)}
          onRetry={handleRetry}
          company={company}
          logoBase64={logoBase64}
        />
      )}
    </div>
  )
}