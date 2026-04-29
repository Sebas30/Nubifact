import { formatCOP, formatDate } from '../../utils/formatters'
import { PAYMENT_METHODS } from '../../constants'
import { Document, Page, Text, View, StyleSheet, PDFDownloadLink, Svg, Path, Image } from '@react-pdf/renderer'
import { Download } from 'lucide-react'
import * as QRCode from 'qrcode'
import { useState, useEffect } from 'react'


const styles = StyleSheet.create({
  page: { fontFamily: 'Helvetica', backgroundColor: '#FFFFFF', padding: 0 },

  // ── Header ──────────────────────────────────────────────────────────────
  header: {
    paddingHorizontal: 40, paddingTop: 32, paddingBottom: 20,
    borderBottomWidth: 2, borderBottomColor: '#0B1E3F',
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
  },
  headerLeft: { flex: 1, paddingRight: 20 },
  headerRight: { alignItems: 'flex-end' },

  logoImg: { width: 90, height: 36, objectFit: 'contain', marginBottom: 6 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  brandName: { fontSize: 20, fontFamily: 'Helvetica-Bold', color: '#0B1E3F' },
  brandAccent: { color: '#00D4FF' },
  brandSub: { fontSize: 7, color: '#94A3B8', letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 10 },

  companyName: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: '#0B1E3F', marginBottom: 2 },
  companyDetail: { fontSize: 7.5, color: '#64748B', marginBottom: 1 },

  docLabel: { fontSize: 7, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 3 },
  docNumber: { fontSize: 16, fontFamily: 'Helvetica-Bold', color: '#0B1E3F', marginBottom: 2 },
  docDate: { fontSize: 7.5, color: '#64748B', marginBottom: 6 },

  badgeValidated: { backgroundColor: '#F0FDF4', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-end', borderWidth: 1, borderColor: '#86EFAC' },
  badgeValidatedText: { fontSize: 7, fontFamily: 'Helvetica-Bold', color: '#15803D' },
  badgeDraft: { backgroundColor: '#FEF9EC', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-end', borderWidth: 1, borderColor: '#FDE68A' },
  badgeDraftText: { fontSize: 7, fontFamily: 'Helvetica-Bold', color: '#B45309' },

  // ── Watermark ────────────────────────────────────────────────────────────
  watermarkContainer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', zIndex: 0 },
  watermark: { fontSize: 44, fontFamily: 'Helvetica-Bold', color: '#EF4444', opacity: 0.04, transform: 'rotate(-35deg)', letterSpacing: 4 },

  // ── Body ─────────────────────────────────────────────────────────────────
  body: { paddingHorizontal: 40, paddingTop: 20, paddingBottom: 20 },

  sectionLabel: { fontSize: 6.5, fontFamily: 'Helvetica-Bold', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 5 },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 14 },
  thinDivider: { height: 0.5, backgroundColor: '#F1F5F9', marginVertical: 10 },

  // Parties
  partiesRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  partyBox: { flex: 1, backgroundColor: '#F8FAFC', borderRadius: 5, padding: '10 12', borderWidth: 1, borderColor: '#F1F5F9' },
  partyName: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: '#0B1E3F', marginBottom: 4 },
  partyRow: { flexDirection: 'row', marginBottom: 2 },
  partyKey: { fontSize: 6.5, fontFamily: 'Helvetica-Bold', color: '#94A3B8', marginRight: 4, minWidth: 36 },
  partyVal: { fontSize: 6.5, color: '#64748B', flex: 1 },

  // Items table
  tableHeader: { flexDirection: 'row', backgroundColor: '#0B1E3F', borderRadius: 3, paddingHorizontal: 10, paddingVertical: 5, marginBottom: 0 },
  tableHeaderText: { fontSize: 6.5, fontFamily: 'Helvetica-Bold', color: '#FFFFFF', textTransform: 'uppercase' },
  tableRow: { flexDirection: 'row', paddingHorizontal: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  tableRowAlt: { flexDirection: 'row', paddingHorizontal: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F8FAFC', backgroundColor: '#FAFAFA' },
  tableCell: { fontSize: 7.5, color: '#64748B' },
  tableCellBold: { fontSize: 7.5, color: '#0B1E3F', fontFamily: 'Helvetica-Bold' },

  // Totals
  totalsSection: { flexDirection: 'row', gap: 12, marginTop: 14 },
  totalsLeft: { flex: 1 },
  totalsRight: { width: 180 },

  totalsBox: { backgroundColor: '#F8FAFC', borderRadius: 5, padding: '12 14', borderWidth: 1, borderColor: '#F1F5F9' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  totalLabel: { fontSize: 8, color: '#64748B' },
  totalValue: { fontSize: 8, color: '#0B1E3F' },
  totalDivider: { height: 0.5, backgroundColor: '#E2E8F0', marginVertical: 7 },
  totalMainRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalMainLabel: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: '#0B1E3F' },
  totalMainValue: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: '#0B1E3F' },

  infoBox: { borderRadius: 5, padding: '9 12', borderWidth: 1, borderColor: '#F1F5F9', marginBottom: 8 },
  infoLabel: { fontSize: 6.5, fontFamily: 'Helvetica-Bold', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 3 },
  infoValue: { fontSize: 8.5, fontFamily: 'Helvetica-Bold', color: '#0B1E3F' },

  obsBox: { backgroundColor: '#F8FAFC', borderRadius: 5, padding: '9 12', borderWidth: 1, borderColor: '#F1F5F9', marginBottom: 8 },
  obsText: { fontSize: 7.5, color: '#64748B' },

  cufeBox: { backgroundColor: '#F8FAFC', borderRadius: 5, padding: '8 12', borderWidth: 1, borderColor: '#F1F5F9', marginBottom: 10 },
  cufeText: { fontSize: 6, color: '#64748B' },
  cufeTextDraft: { fontSize: 7, color: '#CBD5E1' },

  // QR
  qrSection: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  qrBox: { alignItems: 'center' },
  qrSub: { fontSize: 6, color: '#94A3B8', textAlign: 'center', marginTop: 4, maxWidth: 72 },
  qrInfoBox: { flex: 1, backgroundColor: '#F8FAFC', borderRadius: 5, padding: '9 12', borderWidth: 1, borderColor: '#F1F5F9' },
  qrLink: { fontSize: 6.5, color: '#0B1E3F' },

  // Footer
  footer: {
    borderTopWidth: 1, borderTopColor: '#E2E8F0',
    paddingHorizontal: 40, paddingVertical: 14,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 8,
  },
  footerLeft: { flex: 1 },
  footerText: { fontSize: 6.5, color: '#94A3B8', marginBottom: 2 },
  footerBrand: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#0B1E3F' },
  footerBrandAccent: { color: '#00D4FF' },
})

function DefaultLogoPDF() {
  return (
    <Svg width="32" height="23" viewBox="0 0 36 26">
      <Path d="M28 22H8C4.13 22 1 18.87 1 15C1 11.8 3.1 9.1 6.02 8.22C6.01 8.15 6 8.07 6 8C6 4.69 8.69 2 12 2C13.5 2 14.87 2.56 15.92 3.47C16.9 2.55 18.22 2 19.7 2C22.84 2 25.4 4.4 25.68 7.46C26.4 7.16 27.18 7 28 7C31.31 7 34 9.69 34 13C34 17.87 31.31 22 28 22Z" fill="#00D4FF" fillOpacity="0.15" />
      <Path d="M28 21H8C4.69 21 2 18.31 2 15C2 12.24 3.88 9.92 6.44 9.22C6.15 8.52 6 7.77 6 7C6 4.24 8.24 2 11 2C12.3 2 13.48 2.5 14.36 3.32C15.28 2.5 16.48 2 17.8 2C20.6 2 22.9 4.1 23.16 6.84C24.02 6.31 25.04 6 26.12 6C29.09 6 31.5 8.41 31.5 11.38C31.5 15.9 29.09 21 28 21Z" stroke="#0B1E3F" strokeWidth="1.5" fill="none" />
    </Svg>
  )
}

function InvoicePDFDocument({ invoice, qrDataUrl, logoBase64 }) {
  const isDraft = invoice.status === 'draft'
  const company = invoice.company || {}
  const client = invoice.client || {}
  const paymentLabel = PAYMENT_METHODS[invoice.payment_method_code] || 'Efectivo'

  return (
    <Document>
      <Page size={[595, 842]} style={styles.page}>

        {/* ── HEADER ─────────────────────────────────────────────────── */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {/* Logo */}
            {logoBase64 ? (
              <Image src={logoBase64} style={styles.logoImg} />
            ) : (
              <View style={styles.brandRow}>
                <DefaultLogoPDF />
                <Text style={styles.brandName}>
                  Nubi<Text style={styles.brandAccent}>fact</Text>
                </Text>
              </View>
            )}
            <Text style={styles.brandSub}>Factura electrónica de venta</Text>

            {company.name && (
              <View>
                <Text style={styles.companyName}>{company.name}</Text>
                {company.tax_id && <Text style={styles.companyDetail}>NIT: {company.tax_id}</Text>}
                {company.email && <Text style={styles.companyDetail}>{company.email}</Text>}
                {company.phone && <Text style={styles.companyDetail}>Tel: {company.phone}</Text>}
                {(company.address || company.city) && (
                  <Text style={styles.companyDetail}>
                    {[company.address, company.city].filter(Boolean).join(', ')}
                  </Text>
                )}
              </View>
            )}
          </View>

          <View style={styles.headerRight}>
            <Text style={styles.docLabel}>Factura electrónica</Text>
            <Text style={styles.docNumber}>{invoice.factus_number || invoice.reference_code}</Text>
            <Text style={styles.docDate}>{formatDate(invoice.created_at)}</Text>
            {isDraft
              ? <View style={styles.badgeDraft}><Text style={styles.badgeDraftText}>BORRADOR</Text></View>
              : <View style={styles.badgeValidated}><Text style={styles.badgeValidatedText}>✓ VALIDADA DIAN</Text></View>
            }
          </View>
        </View>

        {/* Watermark */}
        {isDraft && (
          <View style={styles.watermarkContainer}>
            <Text style={styles.watermark}>DOCUMENTO DE PRUEBA</Text>
          </View>
        )}

        {/* ── BODY ───────────────────────────────────────────────────── */}
        <View style={styles.body}>

          {/* Parties */}
          <View style={styles.partiesRow}>
            <View style={styles.partyBox}>
              <Text style={styles.sectionLabel}>Facturado por</Text>
              <Text style={styles.partyName}>{company.name || 'Empresa emisora'}</Text>
              {company.tax_id && <View style={styles.partyRow}><Text style={styles.partyKey}>NIT:</Text><Text style={styles.partyVal}>{company.tax_id}</Text></View>}
              {company.email && <View style={styles.partyRow}><Text style={styles.partyKey}>Email:</Text><Text style={styles.partyVal}>{company.email}</Text></View>}
              {company.phone && <View style={styles.partyRow}><Text style={styles.partyKey}>Tel:</Text><Text style={styles.partyVal}>{company.phone}</Text></View>}
              {company.city && <View style={styles.partyRow}><Text style={styles.partyKey}>Ciudad:</Text><Text style={styles.partyVal}>{company.city}</Text></View>}
            </View>
            <View style={styles.partyBox}>
              <Text style={styles.sectionLabel}>Facturado a</Text>
              <Text style={styles.partyName}>{client.name || '—'}</Text>
              {client.tax_id && <View style={styles.partyRow}><Text style={styles.partyKey}>NIT/CC:</Text><Text style={styles.partyVal}>{client.tax_id}</Text></View>}
              {client.email && <View style={styles.partyRow}><Text style={styles.partyKey}>Email:</Text><Text style={styles.partyVal}>{client.email}</Text></View>}
              {client.phone && <View style={styles.partyRow}><Text style={styles.partyKey}>Tel:</Text><Text style={styles.partyVal}>{client.phone}</Text></View>}
              {client.city && <View style={styles.partyRow}><Text style={styles.partyKey}>Ciudad:</Text><Text style={styles.partyVal}>{client.city}</Text></View>}
              {client.address && <View style={styles.partyRow}><Text style={styles.partyKey}>Dir:</Text><Text style={styles.partyVal}>{client.address}</Text></View>}
            </View>
          </View>

          {/* Items */}
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, { flex: 3 }]}>Descripción</Text>
            <Text style={[styles.tableHeaderText, { flex: 0.8, textAlign: 'center' }]}>Cant.</Text>
            <Text style={[styles.tableHeaderText, { flex: 1.5, textAlign: 'right' }]}>Precio unit.</Text>
            <Text style={[styles.tableHeaderText, { flex: 0.8, textAlign: 'right' }]}>IVA</Text>
            <Text style={[styles.tableHeaderText, { flex: 1.5, textAlign: 'right' }]}>Total</Text>
          </View>
          {invoice.items && invoice.items.length > 0 ? invoice.items.map((item, i) => (
            <View key={i} style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
              <Text style={[styles.tableCellBold, { flex: 3 }]}>{item.name || '—'}</Text>
              <Text style={[styles.tableCell, { flex: 0.8, textAlign: 'center' }]}>{item.quantity}</Text>
              <Text style={[styles.tableCell, { flex: 1.5, textAlign: 'right' }]}>{formatCOP(item.price)}</Text>
              <Text style={[styles.tableCell, { flex: 0.8, textAlign: 'right' }]}>{item.tax_rate}%</Text>
              <Text style={[styles.tableCellBold, { flex: 1.5, textAlign: 'right' }]}>{formatCOP(item.total)}</Text>
            </View>
          )) : (
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, { flex: 1 }]}>Sin productos</Text>
            </View>
          )}

          {/* Totales + Info */}
          <View style={styles.totalsSection}>
            <View style={styles.totalsLeft}>
              <View style={styles.infoBox}>
                <Text style={styles.infoLabel}>Medio de pago</Text>
                <Text style={styles.infoValue}>{paymentLabel}</Text>
              </View>
              {invoice.observation ? (
                <View style={styles.obsBox}>
                  <Text style={styles.infoLabel}>Observación</Text>
                  <Text style={styles.obsText}>{invoice.observation}</Text>
                </View>
              ) : null}
            </View>
            <View style={styles.totalsRight}>
              <View style={styles.totalsBox}>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Subtotal</Text>
                  <Text style={styles.totalValue}>{formatCOP(invoice.subtotal)}</Text>
                </View>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>IVA</Text>
                  <Text style={styles.totalValue}>{formatCOP(invoice.tax_amount)}</Text>
                </View>
                {invoice.discount_amount > 0 && (
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Descuentos</Text>
                    <Text style={styles.totalValue}>-{formatCOP(invoice.discount_amount)}</Text>
                  </View>
                )}
                <View style={styles.totalDivider} />
                <View style={styles.totalMainRow}>
                  <Text style={styles.totalMainLabel}>Total</Text>
                  <Text style={styles.totalMainValue}>{formatCOP(invoice.total)}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* QR */}
          {!isDraft && invoice.qr_link && qrDataUrl && (
            <>
              <View style={styles.thinDivider} />
              <View style={styles.qrSection}>
                <View style={styles.qrBox}>
                  <Image src={qrDataUrl} style={{ width: 68, height: 68 }} />
                  <Text style={styles.qrSub}>Escanea para verificar en la DIAN</Text>
                </View>
                <View style={styles.qrInfoBox}>
                  <Text style={styles.infoLabel}>Verificación DIAN</Text>
                  <Text style={styles.qrLink}>{invoice.qr_link}</Text>
                </View>
              </View>
            </>
          )}

          {/* CUFE */}
          <View style={styles.cufeBox}>
            <Text style={styles.infoLabel}>CUFE</Text>
            {isDraft
              ? <Text style={styles.cufeTextDraft}>Se generará al emitir la factura...</Text>
              : invoice.cufe ? <Text style={styles.cufeText}>{invoice.cufe}</Text> : null
            }
          </View>
        </View>

        {/* ── FOOTER ─────────────────────────────────────────────────── */}
        <View style={styles.footer}>
          <View style={styles.footerLeft}>
            <Text style={styles.footerText}>
              Resolución DIAN · Rango ID: {invoice.numbering_range_id || '—'}
            </Text>
            <Text style={styles.footerText}>
              Fecha de expedición: {formatDate(invoice.created_at)}
            </Text>
            {!isDraft && invoice.factus_number && (
              <Text style={styles.footerText}>Número DIAN: {invoice.factus_number}</Text>
            )}
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.footerBrand}>
              Nubi<Text style={styles.footerBrandAccent}>fact</Text>
            </Text>
            <Text style={styles.footerText}>Sistema de facturación electrónica DIAN</Text>
          </View>
        </View>

      </Page>
    </Document>
  )
}

export function InvoiceDownloadButton({ invoice, logoBase64 }) {
  const [qrDataUrl, setQrDataUrl] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (invoice.qr_link && invoice.status !== 'draft') {
      QRCode.toDataURL(invoice.qr_link, {
        width: 140, margin: 1,
        color: { dark: '#0B1E3F', light: '#FFFFFF' }
      }).then(url => { setQrDataUrl(url); setReady(true) })
        .catch(() => setReady(true))
    } else {
      setReady(true)
    }
  }, [invoice.qr_link, invoice.status])

  if (!ready) return (
    <button disabled className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold"
      style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: 'not-allowed' }}>
      <Download size={13} />Preparando...
    </button>
  )

  const isDraft = invoice.status === 'draft'
  const fileName = isDraft
    ? `Borrador-${invoice.reference_code}.pdf`
    : `Factura-${invoice.factus_number || invoice.reference_code}.pdf`

  return (
    <PDFDownloadLink
      document={<InvoicePDFDocument invoice={invoice} qrDataUrl={qrDataUrl} logoBase64={logoBase64} />}
      fileName={fileName}
      style={{ textDecoration: 'none' }}
    >
      {({ loading }) => (
        <button
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all"
          style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: loading ? 'not-allowed' : 'pointer' }}
          onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#13315C' }}
          onMouseLeave={e => { if (!loading) e.currentTarget.style.background = '#0B1E3F' }}
        >
          <Download size={13} />
          {loading ? 'Generando PDF...' : isDraft ? 'Descargar borrador' : 'Descargar PDF'}
        </button>
      )}
    </PDFDownloadLink>
  )
}

export function DraftPDFDocument({ form, totals, selectedRange, company, logoBase64 }) {
  const calcItem = (item) => {
    const subtotal = item.price * item.quantity * (1 - item.discount_rate / 100)
    const tax = subtotal * (parseFloat(item.tax_rate) / 100)
    return { subtotal, tax, total: subtotal + tax }
  }

  const fakeInvoice = {
    status: 'draft',
    factus_number: null,
    reference_code: selectedRange ? `${selectedRange.prefix}XXXXXXXXX` : 'BORRADOR',
    numbering_range_id: form.numbering_range_id || '—',
    created_at: new Date().toISOString(),
    observation: form.observation,
    payment_method_code: form.payment_method_code,
    subtotal: totals.subtotal,
    tax_amount: totals.tax,
    discount_amount: 0,
    total: totals.total,
    cufe: null,
    qr_link: null,
    company: company || {},
    client: {
      name: form.customer.names,
      tax_id: form.customer.identification,
      email: form.customer.email,
      phone: form.customer.phone,
      address: form.customer.address,
      city: '',
    },
    items: form.items.map((item) => {
      const c = calcItem(item)
      return {
        name: item.name || '—',
        quantity: item.quantity,
        price: item.price,
        tax_rate: parseFloat(item.tax_rate) || 0,
        total: c.total,
      }
    })
  }

  return <InvoicePDFDocument invoice={fakeInvoice} qrDataUrl={null} logoBase64={logoBase64} />
}