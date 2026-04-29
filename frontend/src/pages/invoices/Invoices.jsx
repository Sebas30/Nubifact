import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FilePlus, Search, FileText, ChevronLeft, ChevronRight, ExternalLink, Eye, RefreshCw, Edit2, FileCode, ReceiptText } from 'lucide-react'
import useInvoices from '../../hooks/useInvoices'
import StatusBadge from '../../components/StatusBadge'
import PageHeader from '../../components/PageHeader'
import InvoiceModal from '../../components/InvoiceModal'
import SendEmailButton from '../../components/SendEmailButton'
import api from '../../services/api'
import { toast } from '../../components/Toast'

const ITEMS_PER_PAGE = 8

export default function Invoices() {
  const navigate = useNavigate()
  const { invoices, loading, refetch } = useInvoices()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selectedInvoice, setSelectedInvoice] = useState(null)
  const [retrying, setRetrying] = useState(null)
  const [retryingAll, setRetryingAll] = useState(false)
  const [downloadingXml, setDownloadingXml] = useState(null)

  const filtered = invoices.filter(inv =>
    inv.reference_code?.toLowerCase().includes(search.toLowerCase()) ||
    inv.factus_number?.toLowerCase().includes(search.toLowerCase()) ||
    inv.status?.toLowerCase().includes(search.toLowerCase())
  )

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)
  const paginated = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)
  const errorInvoices = invoices.filter(inv => inv.status === 'error')

  const formatCurrency = (val) =>
    new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(val)

  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })

  const handleRetry = async (inv) => {
    const confirmed = await toast.confirm('¿Reenviar factura?', `Se intentará validar nuevamente "${inv.reference_code}" en la DIAN`)
    if (!confirmed) return
    setRetrying(inv.id)
    try {
      await api.post(`/api/invoices/${inv.id}/retry`)
      toast.success('Factura reenviada', 'La factura fue validada correctamente')
      refetch()
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo reenviar la factura')
    } finally {
      setRetrying(null)
    }
  }

  const handleRetryAll = async () => {
    const confirmed = await toast.confirm('¿Reenviar todas?', `Se intentarán validar ${errorInvoices.length} factura${errorInvoices.length > 1 ? 's' : ''} en la DIAN`)
    if (!confirmed) return
    setRetryingAll(true)
    let success = 0, failed = 0
    for (const inv of errorInvoices) {
      try { await api.post(`/api/invoices/${inv.id}/retry`); success++ }
      catch { failed++ }
    }
    setRetryingAll(false)
    refetch()
    if (failed === 0) toast.success('Listo', `${success} factura${success > 1 ? 's' : ''} validada${success > 1 ? 's' : ''} correctamente`)
    else toast.error('Parcial', `${success} validada${success > 1 ? 's' : ''}, ${failed} con error`)
  }

  const handleDownloadXml = async (inv) => {
    if (!inv.factus_number) return toast.error('Error', 'Esta factura no tiene número DIAN')
    setDownloadingXml(inv.id)
    try {
      const res = await api.get(`/api/invoices/xml/${inv.id}`)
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

  return (
    <div className="p-8 min-h-screen" style={{ background: '#FFFFFF' }}>
      <PageHeader
        title="Facturas"
        subtitle={`${invoices.length} factura${invoices.length !== 1 ? 's' : ''} registrada${invoices.length !== 1 ? 's' : ''}`}
        action="Nueva factura"
        actionIcon={FilePlus}
        onAction={() => navigate('/dashboard/invoices/new')}
      />

      {errorInvoices.length > 0 && (
        <div className="flex items-center justify-between px-5 py-4 rounded-xl mb-5"
          style={{ background: '#FEF9EC', border: '1px solid #FDE68A' }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: '#FDE68A' }}>
              <RefreshCw size={15} style={{ color: '#B45309' }} />
            </div>
            <div>
              <p className="text-sm font-bold" style={{ color: '#B45309' }}>
                {errorInvoices.length} factura{errorInvoices.length > 1 ? 's' : ''} con error
              </p>
              <p className="text-xs" style={{ color: '#92400E' }}>No fueron validadas en la DIAN. Puedes reintentarlas todas de una vez.</p>
            </div>
          </div>
          <button onClick={handleRetryAll} disabled={retryingAll}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all flex-shrink-0"
            style={{ background: retryingAll ? '#FDE68A' : '#B45309', color: '#FFFFFF', border: 'none', cursor: retryingAll ? 'not-allowed' : 'pointer' }}
            onMouseEnter={e => { if (!retryingAll) e.currentTarget.style.background = '#92400E' }}
            onMouseLeave={e => { if (!retryingAll) e.currentTarget.style.background = '#B45309' }}>
            <RefreshCw size={14} className={retryingAll ? 'animate-spin' : ''} />
            {retryingAll ? 'Reenviando...' : 'Reenviar todas'}
          </button>
        </div>
      )}

      <div className="relative mb-5" style={{ maxWidth: '340px' }}>
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#CBD5E1' }} />
        <input type="text" value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
          placeholder="Buscar por referencia o número..."
          className="w-full pl-10 pr-4 py-2 rounded-lg text-sm border focus:outline-none transition-all"
          style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
          onFocus={e => e.target.style.borderColor = '#00D4FF'}
          onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando facturas...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 rounded-xl" style={{ border: '1px solid #F1F5F9' }}>
          <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ background: '#F8FAFC' }}>
            <FileText size={20} style={{ color: '#CBD5E1' }} />
          </div>
          <p className="text-sm font-medium mb-1" style={{ color: '#0B1E3F' }}>
            {search ? 'Sin resultados' : 'Aún no hay facturas'}
          </p>
          <p className="text-xs" style={{ color: '#94A3B8' }}>
            {search ? 'Intenta con otro término' : 'Crea tu primera factura electrónica'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #F1F5F9' }}>
          <div className="grid px-6 py-3"
            style={{ gridTemplateColumns: '1.5fr 1.5fr 1fr 1fr 1fr 180px', background: '#FAFAFA', borderBottom: '1px solid #F1F5F9' }}>
            {['Referencia', 'Número DIAN', 'Fecha', 'Total', 'Estado', 'Acciones'].map((h, i) => (
              <span key={i} className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#94A3B8' }}>{h}</span>
            ))}
          </div>

          {paginated.map((inv, i) => (
            <div key={inv.id}
              className="grid px-6 py-3.5 items-center transition-all"
              style={{ gridTemplateColumns: '1.5fr 1.5fr 1fr 1fr 1fr 180px', borderBottom: i < paginated.length - 1 ? '1px solid #F8FAFC' : 'none', background: '#FFFFFF' }}
              onMouseEnter={e => e.currentTarget.style.background = '#FAFAFA'}
              onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}>

              <p className="text-sm font-medium" style={{ color: '#0B1E3F' }}>{inv.reference_code}</p>
              <span className="text-sm" style={{ color: '#64748B' }}>{inv.factus_number || '—'}</span>
              <span className="text-sm" style={{ color: '#64748B' }}>{formatDate(inv.created_at)}</span>
              <span className="text-sm font-medium" style={{ color: '#0B1E3F' }}>{formatCurrency(inv.total)}</span>
              <StatusBadge status={inv.status} />

              <div className="flex items-center gap-1.5">
                <button onClick={() => setSelectedInvoice(inv)} title="Ver factura"
                  className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                  style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                  <Eye size={13} />
                </button>

                {inv.status === 'draft' && (
                  <button onClick={() => navigate(`/dashboard/invoices/edit/${inv.id}`)} title="Editar borrador"
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                    style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#FEF9EC'; e.currentTarget.style.borderColor = '#FDE68A'; e.currentTarget.style.color = '#B45309' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                    <Edit2 size={13} />
                  </button>
                )}

                {inv.status === 'validated' && inv.factus_number && (
                  <>
                    {inv.qr_link && (
                      <a href={inv.qr_link} target="_blank" rel="noreferrer" title="Ver en DIAN"
                        className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                        style={{ background: 'transparent', border: '1px solid #E2E8F0', color: '#94A3B8', textDecoration: 'none' }}
                        onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                        <ExternalLink size={13} />
                      </a>
                    )}

                    <button onClick={() => handleDownloadXml(inv)} disabled={downloadingXml === inv.id} title="Descargar XML"
                      className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                      style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: downloadingXml === inv.id ? 'not-allowed' : 'pointer', color: '#94A3B8' }}
                      onMouseEnter={e => { if (downloadingXml !== inv.id) { e.currentTarget.style.background = '#F0FDF4'; e.currentTarget.style.borderColor = '#86EFAC'; e.currentTarget.style.color = '#15803D' } }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                      {downloadingXml === inv.id ? <RefreshCw size={13} className="animate-spin" /> : <FileCode size={13} />}
                    </button>

                    <SendEmailButton
                      documentId={inv.id}
                      documentNumber={inv.factus_number}
                      endpoint="/api/invoices/send-email"
                      variant="icon"
                    />

                    {inv.factus_bill_id && (
                      <button onClick={() => navigate(`/dashboard/credit-notes/new/${inv.id}`)} title="Crear nota crédito"
                        className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                        style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                        onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                        <ReceiptText size={13} />
                      </button>
                    )}
                  </>
                )}

                {inv.status === 'error' && (
                  <button onClick={() => handleRetry(inv)} disabled={retrying === inv.id} title="Reenviar a DIAN"
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                    style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: retrying === inv.id ? 'not-allowed' : 'pointer', color: '#94A3B8' }}
                    onMouseEnter={e => { if (retrying !== inv.id) { e.currentTarget.style.background = '#FEF9EC'; e.currentTarget.style.borderColor = '#FDE68A'; e.currentTarget.style.color = '#B45309' } }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                    <RefreshCw size={13} className={retrying === inv.id ? 'animate-spin' : ''} />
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
            {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min(page * ITEMS_PER_PAGE, filtered.length)} de {filtered.length} facturas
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

      {selectedInvoice && (
        <InvoiceModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
      )}
    </div>
  )
}