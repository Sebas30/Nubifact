import { formatCOP, formatDate } from '../../utils/formatters'
import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Download, ExternalLink, ArrowLeft, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import api from '../../services/api'
import { toast } from '../../components/Toast'
import StatusBadge from '../../components/StatusBadge'
import CloudLogo from '../../components/CloudLogo'


function InvoiceDocument({ invoice }) {
  return (
    <div style={{ background: '#FFFFFF', width: '680px', fontFamily: 'sans-serif' }}>

      {/* Header */}
      <div style={{ background: '#0B1E3F', padding: '28px 32px', borderRadius: '12px 12px 0 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div>
              <p style={{ fontWeight: 900, fontSize: '22px', color: '#F4F1EC', margin: 0 }}>
                Nubi<span style={{ color: '#00D4FF' }}>fact</span>
              </p>
              <p style={{ fontSize: '11px', color: '#4A5568', margin: '2px 0 0' }}>
                Factura electrónica de venta
              </p>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: '10px', color: '#4A5568', margin: '0 0 4px' }}>Número de factura</p>
            <p style={{ fontWeight: 700, fontSize: '16px', color: '#00D4FF', margin: 0 }}>
              {invoice.factus_number || invoice.reference_code}
            </p>
            <p style={{ fontSize: '11px', color: '#8899AA', margin: '4px 0 0' }}>
              {formatDate(invoice.created_at)}
            </p>
            <div style={{ marginTop: '8px' }}>
              <span style={{
                display: 'inline-block', padding: '2px 10px', borderRadius: '6px',
                fontSize: '11px', fontWeight: 600,
                background: invoice.status === 'validated' ? '#F0FDF4' : '#F8FAFC',
                color: invoice.status === 'validated' ? '#15803D' : '#64748B',
                border: `1px solid ${invoice.status === 'validated' ? '#86EFAC' : '#CBD5E1'}`
              }}>
                {invoice.status === 'validated' ? 'Validada' : 'Borrador'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Cuerpo */}
      <div style={{ border: '1px solid #E2E8F0', borderTop: 'none', borderRadius: '0 0 12px 12px', padding: '28px 32px' }}>

        {/* Cliente y resumen */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
          <div>
            <p style={{ fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94A3B8', marginBottom: '8px' }}>
              Facturado a
            </p>
            <p style={{ fontSize: '14px', fontWeight: 600, color: '#0B1E3F', margin: '0 0 4px' }}>
              {invoice.client?.name || '—'}
            </p>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0' }}>{invoice.client?.tax_id || '—'}</p>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0' }}>{invoice.client?.email || '—'}</p>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0' }}>{invoice.client?.phone || '—'}</p>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0' }}>{invoice.client?.city || '—'}</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94A3B8', marginBottom: '8px' }}>
              Referencia
            </p>
            <p style={{ fontSize: '13px', color: '#64748B', margin: '0 0 4px' }}>{invoice.reference_code}</p>
          </div>
        </div>

        <div style={{ height: '1px', background: '#F1F5F9', margin: '0 0 20px' }} />

        {/* Totales */}
        <div style={{ background: '#F8FAFC', borderRadius: '10px', padding: '20px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '13px', color: '#64748B' }}>Subtotal</span>
            <span style={{ fontSize: '13px', color: '#0B1E3F' }}>{formatCOP(invoice.subtotal)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '13px', color: '#64748B' }}>IVA</span>
            <span style={{ fontSize: '13px', color: '#0B1E3F' }}>{formatCOP(invoice.tax_amount)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '13px', color: '#64748B' }}>Descuentos</span>
            <span style={{ fontSize: '13px', color: '#0B1E3F' }}>{formatCOP(invoice.discount_amount || 0)}</span>
          </div>
          <div style={{ height: '1px', background: '#E2E8F0', margin: '12px 0' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '16px', fontWeight: 700, color: '#0B1E3F' }}>Total</span>
            <span style={{ fontSize: '16px', fontWeight: 700, color: '#0B1E3F' }}>{formatCOP(invoice.total)}</span>
          </div>
        </div>

        {/* CUFE */}
        {invoice.cufe && (
          <div style={{ background: '#F8FAFC', border: '1px solid #F1F5F9', borderRadius: '10px', padding: '14px 16px', marginBottom: '20px' }}>
            <p style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94A3B8', marginBottom: '6px' }}>
              CUFE
            </p>
            <p style={{ fontSize: '10px', color: '#64748B', wordBreak: 'break-all', fontFamily: 'monospace', margin: 0 }}>
              {invoice.cufe}
            </p>
          </div>
        )}

        {/* QR */}
        {invoice.qr_link && (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
              <QRCodeSVG
                value={invoice.qr_link}
                size={90}
                bgColor="#FFFFFF"
                fgColor="#0B1E3F"
                level="M"
              />
              <p style={{ fontSize: '10px', color: '#94A3B8', textAlign: 'center', maxWidth: '90px', margin: 0 }}>
                Escanea para verificar en la DIAN
              </p>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94A3B8', marginBottom: '6px' }}>
                Verificación DIAN
              </p>
              <p style={{ fontSize: '10px', color: '#00D4FF', wordBreak: 'break-all', margin: 0 }}>
                {invoice.qr_link}
              </p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={{ height: '1px', background: '#F1F5F9', margin: '24px 0 16px' }} />
        <p style={{ fontSize: '11px', color: '#94A3B8', textAlign: 'center', margin: 0 }}>
          Documento generado por Nubifact · Sistema de facturación electrónica DIAN
        </p>
      </div>
    </div>
  )
}

export default function InvoiceDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const pdfRef = useRef()
  const [invoice, setInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    api.get(`/api/invoices/${id}`)
      .then(res => setInvoice(res.data))
      .catch(() => toast.error('Error', 'No se pudo cargar la factura'))
      .finally(() => setLoading(false))
  }, [id])

  const handleDownload = async () => {
    setDownloading(true)
    try {
      const element = pdfRef.current
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#FFFFFF',
        logging: false
      })
      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width / 2, canvas.height / 2] })
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 2, canvas.height / 2)
      pdf.save(`Factura-${invoice.factus_number || invoice.reference_code}.pdf`)
      toast.success('Descarga exitosa', 'El PDF fue generado correctamente')
    } catch {
      toast.error('Error', 'No se pudo generar el PDF')
    } finally {
      setDownloading(false)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen" style={{ background: '#FFFFFF' }}>
      <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando factura...</p>
    </div>
  )

  if (!invoice) return (
    <div className="flex items-center justify-center min-h-screen" style={{ background: '#FFFFFF' }}>
      <p className="text-sm" style={{ color: '#94A3B8' }}>Factura no encontrada</p>
    </div>
  )

  return (
    <div className="p-8 min-h-screen" style={{ background: '#FFFFFF' }}>

      {/* Acciones */}
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={() => navigate('/dashboard/invoices')}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all"
          style={{ background: 'transparent', border: '1px solid #E2E8F0', color: '#64748B', cursor: 'pointer' }}
          onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          <ArrowLeft size={14} />
          Volver
        </button>
        <div className="flex items-center gap-2">
          {invoice.qr_link && (
            <a
              href={invoice.qr_link}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all"
              style={{ background: 'transparent', border: '1px solid #E2E8F0', color: '#64748B', textDecoration: 'none' }}
              onMouseEnter={e => {
                e.currentTarget.style.background = '#EFF6FF'
                e.currentTarget.style.borderColor = '#00D4FF'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'transparent'
                e.currentTarget.style.borderColor = '#E2E8F0'
              }}
            >
              <ExternalLink size={14} />
              Ver en DIAN
            </a>
          )}
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
            style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: 'pointer' }}
            onMouseEnter={e => e.currentTarget.style.background = '#13315C'}
            onMouseLeave={e => e.currentTarget.style.background = '#0B1E3F'}
          >
            <Download size={14} />
            Ver y descargar PDF
          </button>
        </div>
      </div>

      {/* Vista previa en pantalla */}
      <div style={{ maxWidth: '720px', margin: '0 auto' }}>
        <InvoiceDocument invoice={invoice} />
      </div>

      {/* Modal PDF */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ background: 'rgba(11,30,63,0.5)' }}
          onClick={e => { if (e.target === e.currentTarget) setShowModal(false) }}
        >
          <div className="rounded-2xl overflow-hidden" style={{ background: '#FFFFFF', maxWidth: '760px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>

            {/* Header modal */}
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid #F1F5F9' }}>
              <div>
                <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Vista previa del PDF</p>
                <p className="text-xs" style={{ color: '#94A3B8' }}>{invoice.factus_number || invoice.reference_code}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownload}
                  disabled={downloading}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
                  style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: downloading ? 'not-allowed' : 'pointer' }}
                  onMouseEnter={e => { if (!downloading) e.currentTarget.style.background = '#13315C' }}
                  onMouseLeave={e => { if (!downloading) e.currentTarget.style.background = '#0B1E3F' }}
                >
                  <Download size={14} />
                  {downloading ? 'Generando...' : 'Descargar PDF'}
                </button>
                <button
                  onClick={() => setShowModal(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                  style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Contenido PDF */}
            <div className="p-6" style={{ background: '#F8FAFC' }}>
              <div ref={pdfRef}>
                <InvoiceDocument invoice={invoice} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}