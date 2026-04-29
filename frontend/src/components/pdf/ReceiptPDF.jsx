import { formatCOP, formatDate } from '../../utils/formatters'
import { Document, Page, Text, View, StyleSheet, PDFDownloadLink, Svg, Path, Image } from '@react-pdf/renderer'
import { Download } from 'lucide-react'
import { useState } from 'react'
import api from '../../services/api'
import useCompany from '../../hooks/useCompany'

const RECEIPT_PAYMENT_METHODS = {
  cash: 'Efectivo',
  transfer: 'Transferencia bancaria',
  check: 'Cheque',
  credit_card: 'Tarjeta crédito',
  debit_card: 'Tarjeta débito',
  wompi: 'Wompi',
}


const formatDateTime = (dateStr) =>
  new Date(dateStr).toLocaleString('es-CO', {
    day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })

const styles = StyleSheet.create({
  page: { fontFamily: 'Helvetica', backgroundColor: '#FFFFFF', padding: 0 },

  // Header limpio sin fondo azul
  header: {
    paddingHorizontal: 40, paddingTop: 28, paddingBottom: 18,
    borderBottomWidth: 2, borderBottomColor: '#0B1E3F',
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
  },
  headerLeft: { flex: 1, paddingRight: 20 },
  headerRight: { alignItems: 'flex-end' },

  logoImg: { width: 90, height: 32, objectFit: 'contain', marginBottom: 5 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  brandName: { fontSize: 18, fontFamily: 'Helvetica-Bold', color: '#0B1E3F' },
  brandAccent: { color: '#00D4FF' },
  brandSub: { fontSize: 7, color: '#94A3B8', letterSpacing: 1.2, textTransform: 'uppercase' },

  docLabel: { fontSize: 7, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 3 },
  receiptNumber: { fontSize: 16, fontFamily: 'Helvetica-Bold', color: '#0B1E3F', marginBottom: 2 },
  receiptDate: { fontSize: 7.5, color: '#64748B', marginBottom: 6 },
  badgeReceipt: {
    backgroundColor: '#F0FDF4', borderRadius: 4,
    paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-end',
    borderWidth: 1, borderColor: '#86EFAC'
  },
  badgeReceiptText: { fontSize: 7, fontFamily: 'Helvetica-Bold', color: '#15803D' },

  // Body
  body: { paddingHorizontal: 40, paddingTop: 20, paddingBottom: 20 },
  sectionLabel: {
    fontSize: 6.5, fontFamily: 'Helvetica-Bold', color: '#94A3B8',
    textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6
  },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 14 },

  // Empresa y cliente
  infoGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  infoBox: { flex: 1 },
  infoBoxRight: { flex: 1, alignItems: 'flex-end' },
  companyName: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: '#0B1E3F', marginBottom: 4 },
  clientName: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: '#0B1E3F', marginBottom: 4 },
  infoRow: { flexDirection: 'row', marginBottom: 2 },
  infoLabel: { fontSize: 7, fontFamily: 'Helvetica-Bold', color: '#94A3B8', marginRight: 4 },
  infoValue: { fontSize: 7, color: '#64748B' },
  infoValueRight: { fontSize: 7, color: '#64748B', textAlign: 'right', marginBottom: 2 },

  // Concepto
  conceptBox: {
    backgroundColor: '#F8FAFC', borderRadius: 6,
    padding: '12 14', marginBottom: 14,
    borderWidth: 1, borderColor: '#F1F5F9'
  },
  conceptRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  conceptLabel: { fontSize: 7.5, color: '#64748B' },
  conceptValue: { fontSize: 7.5, fontFamily: 'Helvetica-Bold', color: '#0B1E3F' },

  // Monto principal — conserva el azul como acento solo en este bloque
  amountBox: {
    backgroundColor: '#0B1E3F', borderRadius: 8,
    padding: '16 20', marginBottom: 14, alignItems: 'center'
  },
  amountLabel: { fontSize: 8, color: '#4A5568', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.8 },
  amountValue: { fontSize: 26, fontFamily: 'Helvetica-Bold', color: '#00D4FF' },
  amountSub: { fontSize: 7.5, color: '#4A5568', marginTop: 4 },

  // Detalle
  detailBox: { borderRadius: 6, padding: '12 14', marginBottom: 14, borderWidth: 1, borderColor: '#F1F5F9' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  detailLabel: { fontSize: 7.5, color: '#94A3B8' },
  detailValue: { fontSize: 7.5, fontFamily: 'Helvetica-Bold', color: '#0B1E3F' },
  detailValueGreen: { fontSize: 7.5, fontFamily: 'Helvetica-Bold', color: '#15803D' },
  detailValuePurple: { fontSize: 7.5, fontFamily: 'Helvetica-Bold', color: '#7C3AED' },

  // Notas
  notesBox: { backgroundColor: '#F8FAFC', borderRadius: 6, padding: '9 12', marginBottom: 14, borderWidth: 1, borderColor: '#F1F5F9' },
  notesText: { fontSize: 7.5, color: '#64748B' },

  // Sello
  stampBox: { borderWidth: 2, borderColor: '#15803D', borderRadius: 5, padding: '5 12', alignSelf: 'flex-end', marginBottom: 14 },
  stampText: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#15803D', textAlign: 'center' },
  stampSub: { fontSize: 6.5, color: '#15803D', textAlign: 'center' },

  // Footer limpio sin fondo
  footer: { borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 10, marginTop: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerLeft: { flex: 1 },
  footerText: { fontSize: 6.5, color: '#94A3B8', marginBottom: 2 },
  footerBrand: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#0B1E3F' },
  footerBrandAccent: { color: '#00D4FF' },
})

function DefaultLogoPDF() {
  return (
    <Svg width="28" height="20" viewBox="0 0 36 26">
      <Path d="M28 22H8C4.13 22 1 18.87 1 15C1 11.8 3.1 9.1 6.02 8.22C6.01 8.15 6 8.07 6 8C6 4.69 8.69 2 12 2C13.5 2 14.87 2.56 15.92 3.47C16.9 2.55 18.22 2 19.7 2C22.84 2 25.4 4.4 25.68 7.46C26.4 7.16 27.18 7 28 7C31.31 7 34 9.69 34 13C34 17.87 31.31 22 28 22Z" fill="#00D4FF" fillOpacity="0.15" />
      <Path d="M28 21H8C4.69 21 2 18.31 2 15C2 12.24 3.88 9.92 6.44 9.22C6.15 8.52 6 7.77 6 7C6 4.24 8.24 2 11 2C12.3 2 13.48 2.5 14.36 3.32C15.28 2.5 16.48 2 17.8 2C20.6 2 22.9 4.1 23.16 6.84C24.02 6.31 25.04 6 26.12 6C29.09 6 31.5 8.41 31.5 11.38C31.5 15.9 29.09 21 28 21Z" stroke="#0B1E3F" strokeWidth="1.5" fill="none" />
    </Svg>
  )
}

function ReceiptDocument({ data, logoBase64 }) {
  const { payment, invoice, company, client } = data
  const methodLabel = RECEIPT_PAYMENT_METHODS[payment.payment_method] || payment.payment_method
  const isWompi = payment.source === 'wompi'

  return (
    <Document>
      <Page size={[595, 842]} style={styles.page}>

        {/* ── HEADER ─────────────────────────────────────────────────── */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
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
            <Text style={styles.brandSub}>Recibo de caja</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.docLabel}>Número de recibo</Text>
            <Text style={styles.receiptNumber}>RC-{String(payment.id).padStart(6, '0')}</Text>
            <Text style={styles.receiptDate}>{formatDateTime(payment.created_at)}</Text>
            <View style={styles.badgeReceipt}>
              <Text style={styles.badgeReceiptText}>✓ Pago recibido</Text>
            </View>
          </View>
        </View>

        {/* ── BODY ───────────────────────────────────────────────────── */}
        <View style={styles.body}>

          {/* Empresa y cliente */}
          <View style={styles.infoGrid}>
            <View style={styles.infoBox}>
              <Text style={styles.sectionLabel}>Recibido por</Text>
              <Text style={styles.companyName}>{company.name}</Text>
              {company.tax_id && <View style={styles.infoRow}><Text style={styles.infoLabel}>NIT:</Text><Text style={styles.infoValue}>{company.tax_id}</Text></View>}
              {company.email && <View style={styles.infoRow}><Text style={styles.infoLabel}>Email:</Text><Text style={styles.infoValue}>{company.email}</Text></View>}
              {company.phone && <View style={styles.infoRow}><Text style={styles.infoLabel}>Tel:</Text><Text style={styles.infoValue}>{company.phone}</Text></View>}
              {company.city && <View style={styles.infoRow}><Text style={styles.infoLabel}>Ciudad:</Text><Text style={styles.infoValue}>{company.city}</Text></View>}
            </View>
            <View style={styles.infoBoxRight}>
              <Text style={styles.sectionLabel}>Recibido de</Text>
              <Text style={styles.clientName}>{client.name || '—'}</Text>
              {client.tax_id && <Text style={styles.infoValueRight}>NIT/CC: {client.tax_id}</Text>}
              {client.email && <Text style={styles.infoValueRight}>{client.email}</Text>}
              {client.phone && <Text style={styles.infoValueRight}>{client.phone}</Text>}
              {client.city && <Text style={styles.infoValueRight}>{client.city}</Text>}
            </View>
          </View>

          <View style={styles.divider} />

          {/* Concepto */}
          <Text style={styles.sectionLabel}>Concepto del pago</Text>
          <View style={styles.conceptBox}>
            <View style={styles.conceptRow}>
              <Text style={styles.conceptLabel}>Factura de venta</Text>
              <Text style={styles.conceptValue}>{invoice.reference_code}</Text>
            </View>
            <View style={[styles.conceptRow, { marginTop: 6 }]}>
              <Text style={styles.conceptLabel}>Número DIAN</Text>
              <Text style={styles.conceptValue}>{invoice.factus_number || '—'}</Text>
            </View>
            <View style={[styles.conceptRow, { marginTop: 6 }]}>
              <Text style={styles.conceptLabel}>Fecha de factura</Text>
              <Text style={styles.conceptValue}>{formatDate(invoice.created_at)}</Text>
            </View>
            <View style={[styles.conceptRow, { marginTop: 6 }]}>
              <Text style={styles.conceptLabel}>Valor total factura</Text>
              <Text style={styles.conceptValue}>{formatCOP(invoice.total)}</Text>
            </View>
          </View>

          {/* Monto destacado */}
          <View style={styles.amountBox}>
            <Text style={styles.amountLabel}>Valor recibido</Text>
            <Text style={styles.amountValue}>{formatCOP(payment.amount)}</Text>
            <Text style={styles.amountSub}>{formatDateTime(payment.created_at)}</Text>
          </View>

          {/* Detalle */}
          <Text style={styles.sectionLabel}>Detalle del pago</Text>
          <View style={styles.detailBox}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Método de pago</Text>
              <Text style={isWompi ? styles.detailValuePurple : styles.detailValue}>
                {methodLabel}{isWompi ? ' (en línea)' : ''}
              </Text>
            </View>
            {payment.reference && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Referencia / Comprobante</Text>
                <Text style={styles.detailValue}>{payment.reference}</Text>
              </View>
            )}
            {payment.gateway_ref && payment.gateway_ref !== payment.reference && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>ID transacción</Text>
                <Text style={styles.detailValue}>{payment.gateway_ref}</Text>
              </View>
            )}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Fuente</Text>
              <Text style={styles.detailValue}>
                {payment.source === 'wompi' ? 'Pago en línea Wompi' : 'Registro manual'}
              </Text>
            </View>
            <View style={[styles.detailRow, { marginBottom: 0 }]}>
              <Text style={styles.detailLabel}>Estado</Text>
              <Text style={styles.detailValueGreen}>✓ Pagado</Text>
            </View>
          </View>

          {/* Notas */}
          {payment.notes && (
            <>
              <Text style={styles.sectionLabel}>Observaciones</Text>
              <View style={styles.notesBox}>
                <Text style={styles.notesText}>{payment.notes}</Text>
              </View>
            </>
          )}

          {/* Sello */}
          <View style={styles.stampBox}>
            <Text style={styles.stampText}>RECIBIDO A SATISFACCIÓN</Text>
            <Text style={styles.stampSub}>{formatDate(payment.created_at)}</Text>
          </View>

          {/* Footer limpio */}
          <View style={styles.footer}>
            <View style={styles.footerLeft}>
              <Text style={styles.footerText}>Este documento es un comprobante de pago generado electrónicamente.</Text>
              <Text style={styles.footerText}>No requiere firma ni sello físico para su validez.</Text>
              <Text style={styles.footerText}>RC-{String(payment.id).padStart(6, '0')} · {formatDate(payment.created_at)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.footerBrand}>
                Nubi<Text style={styles.footerBrandAccent}>fact</Text>
              </Text>
              <Text style={styles.footerText}>Sistema de facturación electrónica DIAN</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  )
}

export function ReceiptDownloadButton({ paymentId }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [ready, setReady] = useState(false)
  const { logoBase64 } = useCompany()

  const handleLoad = async () => {
    if (data) return
    setLoading(true)
    try {
      const res = await api.get(`/api/payments/receipt/${paymentId}`)
      setData(res.data)
      setReady(true)
    } catch {
      setLoading(false)
    }
  }

  if (!ready || !data) {
    return (
      <button
        onClick={handleLoad}
        disabled={loading}
        title="Descargar recibo de caja"
        className="w-6 h-6 rounded-lg flex items-center justify-center transition-all"
        style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: loading ? 'not-allowed' : 'pointer', color: '#94A3B8' }}
        onMouseEnter={e => { if (!loading) { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' } }}
        onMouseLeave={e => { if (!loading) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' } }}
      >
        {loading ? <span style={{ fontSize: '8px' }}>...</span> : <Download size={11} />}
      </button>
    )
  }

  return (
    <PDFDownloadLink
      document={<ReceiptDocument data={data} logoBase64={logoBase64} />}
      fileName={`Recibo-RC-${String(paymentId).padStart(6, '0')}.pdf`}
      style={{ textDecoration: 'none' }}
    >
      {({ loading: pdfLoading }) => (
        <button
          title="Descargar recibo de caja"
          className="w-6 h-6 rounded-lg flex items-center justify-center transition-all"
          style={{ background: pdfLoading ? '#F8FAFC' : '#EFF6FF', border: '1px solid #00D4FF', cursor: pdfLoading ? 'not-allowed' : 'pointer', color: '#0B1E3F' }}
        >
          {pdfLoading ? <span style={{ fontSize: '8px' }}>...</span> : <Download size={11} />}
        </button>
      )}
    </PDFDownloadLink>
  )
}