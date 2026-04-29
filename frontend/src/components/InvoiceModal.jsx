import { formatCOP, formatDate } from '../utils/formatters'
import { PAYMENT_METHODS, BACKEND } from '../constants'
import { useEffect, useState } from 'react'
import { X, ExternalLink } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { InvoiceDownloadButton } from './pdf/InvoicePDF'
import SendEmailButton from './SendEmailButton'
import useCompany from '../hooks/useCompany'
import api from '../services/api'


import InfoRow from './common/InfoRow'

function InvoiceDocument({ invoice, logoUrl }) {
  const isDraft = invoice.status === 'draft'
  const company = invoice.company || {}
  const client = invoice.client || {}
  const paymentLabel = PAYMENT_METHODS[invoice.payment_method_code] || 'Efectivo'
  const logoSrc = logoUrl ? `${BACKEND}${logoUrl}` : null

  return (
    <div style={{ background: '#FFFFFF', fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif', borderRadius: '10px', overflow: 'hidden', border: '1px solid #E2E8F0', position: 'relative' }}>

      {/* Header */}
      <div style={{ background: '#FFFFFF', borderBottom: '2px solid #0B1E3F', padding: '20px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          {logoSrc ? (
            <img src={logoSrc} alt="Logo" style={{ height: '36px', maxWidth: '140px', objectFit: 'contain', marginBottom: '6px', display: 'block' }} />
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <svg width="26" height="19" viewBox="0 0 36 26" fill="none">
                <path d="M28 22H8C4.13 22 1 18.87 1 15C1 11.8 3.1 9.1 6.02 8.22C6.01 8.15 6 8.07 6 8C6 4.69 8.69 2 12 2C13.5 2 14.87 2.56 15.92 3.47C16.9 2.55 18.22 2 19.7 2C22.84 2 25.4 4.4 25.68 7.46C26.4 7.16 27.18 7 28 7C31.31 7 34 9.69 34 13C34 17.87 31.31 22 28 22Z" fill="#00D4FF" fillOpacity="0.15"/>
                <path d="M28 21H8C4.69 21 2 18.31 2 15C2 12.24 3.88 9.92 6.44 9.22C6.15 8.52 6 7.77 6 7C6 4.24 8.24 2 11 2C12.3 2 13.48 2.5 14.36 3.32C15.28 2.5 16.48 2 17.8 2C20.6 2 22.9 4.1 23.16 6.84C24.02 6.31 25.04 6 26.12 6C29.09 6 31.5 8.41 31.5 11.38C31.5 15.9 29.09 21 28 21Z" stroke="#0B1E3F" strokeWidth="1.5"/>
              </svg>
              <span style={{ fontSize: '17px', fontWeight: 900, color: '#0B1E3F' }}>Nubi<span style={{ color: '#00D4FF' }}>fact</span></span>
            </div>
          )}
          <p style={{ fontSize: '7px', color: '#94A3B8', letterSpacing: '1px', textTransform: 'uppercase', margin: '0 0 8px' }}>
            Factura electrónica de venta
          </p>
          {company.name && (
            <div>
              <p style={{ fontSize: '10px', fontWeight: 700, color: '#0B1E3F', margin: '0 0 1px' }}>{company.name}</p>
              {company.tax_id && <p style={{ fontSize: '8px', color: '#64748B', margin: '0 0 1px' }}>NIT: {company.tax_id}</p>}
              {company.email && <p style={{ fontSize: '8px', color: '#64748B', margin: '0 0 1px' }}>{company.email}</p>}
              {company.phone && <p style={{ fontSize: '8px', color: '#64748B', margin: 0 }}>Tel: {company.phone}</p>}
            </div>
          )}
        </div>
        <div style={{ textAlign: 'right' }}>
          <p style={{ fontSize: '7px', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 3px' }}>Factura electrónica</p>
          <p style={{ fontSize: '17px', fontWeight: 900, color: '#0B1E3F', margin: '0 0 2px' }}>{invoice.factus_number || invoice.reference_code}</p>
          <p style={{ fontSize: '9px', color: '#64748B', margin: '0 0 6px' }}>{formatDate(invoice.created_at)}</p>
          {isDraft ? (
            <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '8px', fontWeight: 700, background: '#FEF9EC', color: '#B45309', border: '1px solid #FDE68A' }}>BORRADOR</span>
          ) : (
            <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '8px', fontWeight: 700, background: '#F0FDF4', color: '#15803D', border: '1px solid #86EFAC' }}>✓ VALIDADA DIAN</span>
          )}
        </div>
      </div>

      {/* Watermark */}
      {isDraft && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', zIndex: 0 }}>
          <p style={{ fontSize: '44px', fontWeight: 900, color: '#EF4444', opacity: 0.04, transform: 'rotate(-35deg)', letterSpacing: '4px', whiteSpace: 'nowrap' }}>
            DOCUMENTO DE PRUEBA
          </p>
        </div>
      )}

      {/* Body */}
      <div style={{ padding: '18px 28px', position: 'relative', zIndex: 1 }}>

        {/* Parties */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
          {[
            { title: 'Facturado por', name: company.name, rows: [{ l: 'NIT', v: company.tax_id }, { l: 'Email', v: company.email }, { l: 'Tel', v: company.phone }, { l: 'Ciudad', v: company.city }] },
            { title: 'Facturado a', name: client.name, rows: [{ l: 'NIT/CC', v: client.tax_id }, { l: 'Email', v: client.email }, { l: 'Tel', v: client.phone }, { l: 'Ciudad', v: client.city }, { l: 'Dir', v: client.address }] },
          ].map((party, i) => (
            <div key={i} style={{ flex: 1, background: '#F8FAFC', borderRadius: '6px', padding: '10px 12px', border: '1px solid #F1F5F9' }}>
              <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 5px' }}>{party.title}</p>
              <p style={{ fontSize: '11px', fontWeight: 700, color: '#0B1E3F', margin: '0 0 4px' }}>{party.name || '—'}</p>
              {party.rows.map((r, j) => <InfoRow key={j} label={r.l} value={r.v} />)}
            </div>
          ))}
        </div>

        {/* Items */}
        <div style={{ borderRadius: '5px', overflow: 'hidden', marginBottom: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '3fr 0.8fr 1.5fr 0.7fr 1.5fr', background: '#0B1E3F', padding: '6px 10px' }}>
            {['Descripción', 'Cant.', 'Precio unit.', 'IVA', 'Total'].map((h, i) => (
              <p key={i} style={{ fontSize: '7.5px', fontWeight: 700, textTransform: 'uppercase', color: '#FFFFFF', margin: 0, textAlign: i > 0 ? 'right' : 'left' }}>{h}</p>
            ))}
          </div>
          {invoice.items && invoice.items.length > 0 ? invoice.items.map((item, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '3fr 0.8fr 1.5fr 0.7fr 1.5fr', padding: '6px 10px', background: i % 2 === 0 ? '#FFFFFF' : '#FAFAFA', borderBottom: '1px solid #F8FAFC' }}>
              <p style={{ fontSize: '9px', fontWeight: 600, color: '#0B1E3F', margin: 0 }}>{item.name || '—'}</p>
              <p style={{ fontSize: '9px', color: '#64748B', margin: 0, textAlign: 'right' }}>{item.quantity}</p>
              <p style={{ fontSize: '9px', color: '#64748B', margin: 0, textAlign: 'right' }}>{formatCOP(item.price)}</p>
              <p style={{ fontSize: '9px', color: '#64748B', margin: 0, textAlign: 'right' }}>{item.tax_rate}%</p>
              <p style={{ fontSize: '9px', fontWeight: 700, color: '#0B1E3F', margin: 0, textAlign: 'right' }}>{formatCOP(item.total)}</p>
            </div>
          )) : (
            <div style={{ padding: '10px', background: '#FAFAFA' }}>
              <p style={{ fontSize: '9px', color: '#94A3B8', margin: 0 }}>Sin productos</p>
            </div>
          )}
        </div>

        {/* Totales + Pago */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
          <div style={{ flex: 1 }}>
            <div style={{ background: '#F8FAFC', borderRadius: '6px', padding: '10px 12px', border: '1px solid #F1F5F9', marginBottom: '8px' }}>
              <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 3px' }}>Medio de pago</p>
              <p style={{ fontSize: '11px', fontWeight: 700, color: '#0B1E3F', margin: 0 }}>{paymentLabel}</p>
            </div>
            {invoice.observation && (
              <div style={{ background: '#F8FAFC', borderRadius: '6px', padding: '10px 12px', border: '1px solid #F1F5F9' }}>
                <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 3px' }}>Observación</p>
                <p style={{ fontSize: '9px', color: '#64748B', margin: 0 }}>{invoice.observation}</p>
              </div>
            )}
          </div>
          <div style={{ width: '180px' }}>
            <div style={{ background: '#F8FAFC', borderRadius: '6px', padding: '12px 14px', border: '1px solid #F1F5F9' }}>
              {[{ l: 'Subtotal', v: invoice.subtotal }, { l: 'IVA', v: invoice.tax_amount }, { l: 'Descuentos', v: invoice.discount_amount || 0 }].map((r, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                  <span style={{ fontSize: '10px', color: '#64748B' }}>{r.l}</span>
                  <span style={{ fontSize: '10px', color: '#0B1E3F' }}>{formatCOP(r.v)}</span>
                </div>
              ))}
              <div style={{ height: '1px', background: '#E2E8F0', margin: '8px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0B1E3F' }}>Total</span>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0B1E3F' }}>{formatCOP(invoice.total)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* QR */}
        {!isDraft && invoice.qr_link && (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '12px', background: '#F8FAFC', borderRadius: '6px', padding: '12px', border: '1px solid #F1F5F9' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
              <QRCodeSVG value={invoice.qr_link} size={70} bgColor="#FFFFFF" fgColor="#0B1E3F" level="M" />
              <p style={{ fontSize: '8px', color: '#94A3B8', textAlign: 'center', maxWidth: '70px', margin: 0 }}>Verificar en DIAN</p>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 4px' }}>Verificación DIAN</p>
              <p style={{ fontSize: '8px', color: '#0B1E3F', wordBreak: 'break-all', margin: 0 }}>{invoice.qr_link}</p>
            </div>
          </div>
        )}

        {/* CUFE */}
        <div style={{ background: '#F8FAFC', border: '1px solid #F1F5F9', borderRadius: '6px', padding: '8px 12px', marginBottom: '12px' }}>
          <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 3px' }}>CUFE</p>
          {isDraft
            ? <p style={{ fontSize: '8px', color: '#CBD5E1', margin: 0 }}>Se generará al emitir la factura...</p>
            : invoice.cufe ? <p style={{ fontSize: '7.5px', color: '#64748B', wordBreak: 'break-all', fontFamily: 'monospace', margin: 0 }}>{invoice.cufe}</p> : null
          }
        </div>

        {/* Footer */}
        <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ fontSize: '8px', color: '#94A3B8', margin: '0 0 1px' }}>Resolución DIAN · Rango ID: {invoice.numbering_range_id || '—'}</p>
            <p style={{ fontSize: '8px', color: '#94A3B8', margin: '0 0 1px' }}>Fecha de expedición: {formatDate(invoice.created_at)}</p>
            {!isDraft && invoice.factus_number && <p style={{ fontSize: '8px', color: '#94A3B8', margin: 0 }}>Número DIAN: {invoice.factus_number}</p>}
          </div>
          <p style={{ fontSize: '10px', fontWeight: 900, color: '#0B1E3F', margin: 0 }}>
            Nubi<span style={{ color: '#00D4FF' }}>fact</span>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function InvoiceModal({ invoice: invoiceProp, onClose }) {
  const [invoice, setInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const { company, logoBase64 } = useCompany()

  useEffect(() => {
    api.get(`/api/invoices/${invoiceProp.id}`)
      .then(res => setInvoice(res.data))
      .catch(() => setInvoice(invoiceProp))
      .finally(() => setLoading(false))
  }, [invoiceProp.id])

  const isValidated = invoice?.status === 'validated'
  const logoUrl = company?.logo_url || null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ background: 'rgba(11,30,63,0.5)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="rounded-2xl overflow-hidden"
        style={{ background: '#FFFFFF', maxWidth: '760px', width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        <div className="flex items-center justify-between px-6 py-4 flex-shrink-0" style={{ borderBottom: '1px solid #F1F5F9' }}>
          <div>
            <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Vista previa de factura</p>
            <p className="text-xs" style={{ color: '#94A3B8' }}>{invoiceProp.factus_number || invoiceProp.reference_code}</p>
          </div>
          <div className="flex items-center gap-2">
            {isValidated && invoice?.qr_link && (
              <a href={invoice.qr_link} target="_blank" rel="noreferrer"
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all"
                style={{ background: 'transparent', border: '1px solid #E2E8F0', color: '#64748B', textDecoration: 'none' }}
                onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#64748B' }}>
                <ExternalLink size={13} />Ver en DIAN
              </a>
            )}
            {isValidated && invoice?.factus_number && (
              <SendEmailButton documentId={invoice.id} documentNumber={invoice.factus_number} endpoint="/api/invoices/send-email" variant="button" />
            )}
            {invoice && <InvoiceDownloadButton invoice={invoice} logoBase64={logoBase64} />}
            <button onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
              style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
              onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <X size={15} />
            </button>
          </div>
        </div>
        <div style={{ overflowY: 'auto', padding: '24px', background: '#F8FAFC' }}>
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando factura...</p>
            </div>
          ) : (
            <InvoiceDocument invoice={invoice} logoUrl={logoUrl} />
          )}
        </div>
      </div>
    </div>
  )
}