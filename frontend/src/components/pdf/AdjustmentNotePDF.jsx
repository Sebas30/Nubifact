import { formatCOP, formatDate } from '../../utils/formatters'
import { PAYMENT_METHODS } from '../../constants'
import { Document, Page, Text, View, StyleSheet, PDFDownloadLink, Svg, Path, Image } from '@react-pdf/renderer'
import { Download } from 'lucide-react'
import { useState, useEffect } from 'react'
import * as QRCode from 'qrcode'

const CORRECTION_CONCEPTS = {
  1: 'Devolución parcial de bienes',
  2: 'Anulación de documento soporte',
  3: 'Rebaja o descuento parcial',
  4: 'Ajuste de precio',
  5: 'Otros',
}


const styles = StyleSheet.create({
  page: { fontFamily: 'Helvetica', backgroundColor: '#FFFFFF', padding: 0 },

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

  watermarkContainer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', zIndex: 0 },
  watermark: { fontSize: 44, fontFamily: 'Helvetica-Bold', color: '#EF4444', opacity: 0.04, transform: 'rotate(-35deg)', letterSpacing: 4 },

  body: { paddingHorizontal: 40, paddingTop: 20, paddingBottom: 20 },

  sectionLabel: { fontSize: 6.5, fontFamily: 'Helvetica-Bold', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 5 },
  thinDivider: { height: 0.5, backgroundColor: '#F1F5F9', marginVertical: 10 },

  refBox: { backgroundColor: '#F8FAFC', borderRadius: 6, padding: '10 14', marginBottom: 14, borderWidth: 1, borderColor: '#F1F5F9' },
  refRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  refLabel: { fontSize: 7.5, color: '#64748B' },
  refValue: { fontSize: 7.5, fontFamily: 'Helvetica-Bold', color: '#0B1E3F' },

  partiesRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  partyBox: { flex: 1, backgroundColor: '#F8FAFC', borderRadius: 5, padding: '10 12', borderWidth: 1, borderColor: '#F1F5F9' },
  partyName: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: '#0B1E3F', marginBottom: 4 },
  partyRow: { flexDirection: 'row', marginBottom: 2 },
  partyKey: { fontSize: 6.5, fontFamily: 'Helvetica-Bold', color: '#94A3B8', marginRight: 4, minWidth: 36 },
  partyVal: { fontSize: 6.5, color: '#64748B', flex: 1 },

  tableHeader: { flexDirection: 'row', backgroundColor: '#0B1E3F', borderRadius: 3, paddingHorizontal: 10, paddingVertical: 5 },
  tableHeaderText: { fontSize: 6.5, fontFamily: 'Helvetica-Bold', color: '#FFFFFF', textTransform: 'uppercase' },
  tableRow: { flexDirection: 'row', paddingHorizontal: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  tableRowAlt: { flexDirection: 'row', paddingHorizontal: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F8FAFC', backgroundColor: '#FAFAFA' },
  tableCell: { fontSize: 7.5, color: '#64748B' },
  tableCellBold: { fontSize: 7.5, color: '#0B1E3F', fontFamily: 'Helvetica-Bold' },
  tableCellNote: { fontSize: 6.5, color: '#94A3B8' },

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

  qrSection: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  qrBox: { alignItems: 'center' },
  qrSub: { fontSize: 6, color: '#94A3B8', textAlign: 'center', marginTop: 4, maxWidth: 72 },
  qrInfoBox: { flex: 1, backgroundColor: '#F8FAFC', borderRadius: 5, padding: '9 12', borderWidth: 1, borderColor: '#F1F5F9' },
  qrLink: { fontSize: 6.5, color: '#0B1E3F' },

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

export function AdjustmentNotePDFDocument({ creditNote, invoice, company, client, items, qrDataUrl, logoBase64 }) {
  const isDraft = !creditNote.factus_number || creditNote.status === 'draft'
  const paymentLabel = PAYMENT_METHODS[creditNote.payment_method_code] || 'Efectivo'
  const conceptLabel = CORRECTION_CONCEPTS[creditNote.correction_concept_code] || '—'

  const calcItem = (item) => {
    const subtotal = (item.price || 0) * (item.quantity || 1) * (1 - (item.discount_rate || 0) / 100)
    const tax = subtotal * ((parseFloat(item.tax_rate) || 0) / 100)
    return { subtotal, tax, total: subtotal + tax }
  }

  const totals = items.reduce((acc, item) => {
    const c = calcItem(item)
    return { subtotal: acc.subtotal + c.subtotal, tax: acc.tax + c.tax, total: acc.total + c.total }
  }, { subtotal: 0, tax: 0, total: 0 })

  return (
    <Document>
      <Page size={[595, 842]} style={styles.page}>

        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {logoBase64 ? (
              <Image src={logoBase64} style={styles.logoImg} />
            ) : (
              <View style={styles.brandRow}>
                <DefaultLogoPDF />
                <Text style={styles.brandName}>Nubi<Text style={styles.brandAccent}>fact</Text></Text>
              </View>
            )}
            <Text style={styles.brandSub}>Nota de ajuste electrónica</Text>
            {company?.name && (
              <View>
                <Text style={styles.companyName}>{company.name}</Text>
                {company.tax_id && <Text style={styles.companyDetail}>NIT: {company.tax_id}</Text>}
                {company.email && <Text style={styles.companyDetail}>{company.email}</Text>}
                {company.phone && <Text style={styles.companyDetail}>Tel: {company.phone}</Text>}
                {(company.address || company.city) && (
                  <Text style={styles.companyDetail}>{[company.address, company.city].filter(Boolean).join(', ')}</Text>
                )}
              </View>
            )}
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.docLabel}>Nota de ajuste electrónica</Text>
            <Text style={styles.docNumber}>{creditNote.factus_number || creditNote.reference_code || 'BORRADOR'}</Text>
            <Text style={styles.docDate}>{formatDate(creditNote.created_at || new Date().toISOString())}</Text>
            {isDraft
              ? <View style={styles.badgeDraft}><Text style={styles.badgeDraftText}>BORRADOR</Text></View>
              : <View style={styles.badgeValidated}><Text style={styles.badgeValidatedText}>✓ VALIDADA DIAN</Text></View>
            }
          </View>
        </View>

        {isDraft && (
          <View style={styles.watermarkContainer}>
            <Text style={styles.watermark}>DOCUMENTO DE PRUEBA</Text>
          </View>
        )}

        {/* BODY */}
        <View style={styles.body}>

          {/* Ref documento soporte */}
          <View style={styles.refBox}>
            <Text style={[styles.sectionLabel, { marginBottom: 6 }]}>Nota de ajuste a documento soporte</Text>
            <View style={styles.refRow}>
              <Text style={styles.refLabel}>Doc. soporte original</Text>
              <Text style={styles.refValue}>{invoice?.reference_code || '—'}</Text>
            </View>
            <View style={styles.refRow}>
              <Text style={styles.refLabel}>Número DIAN</Text>
              <Text style={styles.refValue}>{invoice?.factus_number || '—'}</Text>
            </View>
            <View style={styles.refRow}>
              <Text style={styles.refLabel}>Concepto de corrección</Text>
              <Text style={styles.refValue}>{conceptLabel}</Text>
            </View>
          </View>

          {/* Parties */}
          <View style={styles.partiesRow}>
            <View style={styles.partyBox}>
              <Text style={styles.sectionLabel}>Emitida por</Text>
              <Text style={styles.partyName}>{company?.name || '—'}</Text>
              {company?.tax_id && <View style={styles.partyRow}><Text style={styles.partyKey}>NIT:</Text><Text style={styles.partyVal}>{company.tax_id}</Text></View>}
              {company?.email && <View style={styles.partyRow}><Text style={styles.partyKey}>Email:</Text><Text style={styles.partyVal}>{company.email}</Text></View>}
              {company?.city && <View style={styles.partyRow}><Text style={styles.partyKey}>Ciudad:</Text><Text style={styles.partyVal}>{company.city}</Text></View>}
            </View>
            <View style={styles.partyBox}>
              <Text style={styles.sectionLabel}>Cliente</Text>
              <Text style={styles.partyName}>{client?.name || '—'}</Text>
              {client?.tax_id && <View style={styles.partyRow}><Text style={styles.partyKey}>NIT/CC:</Text><Text style={styles.partyVal}>{client.tax_id}</Text></View>}
              {client?.email && <View style={styles.partyRow}><Text style={styles.partyKey}>Email:</Text><Text style={styles.partyVal}>{client.email}</Text></View>}
              {client?.phone && <View style={styles.partyRow}><Text style={styles.partyKey}>Tel:</Text><Text style={styles.partyVal}>{client.phone}</Text></View>}
              {client?.city && <View style={styles.partyRow}><Text style={styles.partyKey}>Ciudad:</Text><Text style={styles.partyVal}>{client.city}</Text></View>}
            </View>
          </View>

          {/* Items */}
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, { flex: 2.5 }]}>Descripción</Text>
            <Text style={[styles.tableHeaderText, { flex: 0.8, textAlign: 'center' }]}>Cant.</Text>
            <Text style={[styles.tableHeaderText, { flex: 1.5, textAlign: 'right' }]}>Precio unit.</Text>
            <Text style={[styles.tableHeaderText, { flex: 0.8, textAlign: 'right' }]}>IVA</Text>
            <Text style={[styles.tableHeaderText, { flex: 1.5, textAlign: 'right' }]}>Total</Text>
          </View>
          {items.length > 0 ? items.map((item, i) => {
            const c = calcItem(item)
            return (
              <View key={i} style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                <View style={{ flex: 2.5 }}>
                  <Text style={styles.tableCellBold}>{item.name || '—'}</Text>
                  {item.note ? <Text style={styles.tableCellNote}>{item.note}</Text> : null}
                </View>
                <Text style={[styles.tableCell, { flex: 0.8, textAlign: 'center' }]}>{item.quantity}</Text>
                <Text style={[styles.tableCell, { flex: 1.5, textAlign: 'right' }]}>{formatCOP(item.price)}</Text>
                <Text style={[styles.tableCell, { flex: 0.8, textAlign: 'right' }]}>{item.tax_rate}%</Text>
                <Text style={[styles.tableCellBold, { flex: 1.5, textAlign: 'right' }]}>{formatCOP(c.total)}</Text>
              </View>
            )
          }) : (
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, { flex: 1 }]}>Sin ítems</Text>
            </View>
          )}

          {/* Totales + Info */}
          <View style={styles.totalsSection}>
            <View style={styles.totalsLeft}>
              <View style={styles.infoBox}>
                <Text style={styles.infoLabel}>Concepto de corrección</Text>
                <Text style={styles.infoValue}>{conceptLabel}</Text>
              </View>
              <View style={styles.infoBox}>
                <Text style={styles.infoLabel}>Medio de pago</Text>
                <Text style={styles.infoValue}>{paymentLabel}</Text>
              </View>
              {creditNote.observation ? (
                <View style={styles.obsBox}>
                  <Text style={styles.infoLabel}>Observación</Text>
                  <Text style={styles.obsText}>{creditNote.observation}</Text>
                </View>
              ) : null}
            </View>
            <View style={styles.totalsRight}>
              <View style={styles.totalsBox}>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Subtotal</Text>
                  <Text style={styles.totalValue}>{formatCOP(creditNote.subtotal ?? totals.subtotal)}</Text>
                </View>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>IVA</Text>
                  <Text style={styles.totalValue}>{formatCOP(creditNote.tax_amount ?? totals.tax)}</Text>
                </View>
                <View style={styles.totalDivider} />
                <View style={styles.totalMainRow}>
                  <Text style={styles.totalMainLabel}>Total NA</Text>
                  <Text style={styles.totalMainValue}>{formatCOP(creditNote.total ?? totals.total)}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* QR — igual que InvoicePDF */}
          {!isDraft && creditNote.qr_link && qrDataUrl && (
            <>
              <View style={styles.thinDivider} />
              <View style={styles.qrSection}>
                <View style={styles.qrBox}>
                  <Image src={qrDataUrl} style={{ width: 68, height: 68 }} />
                  <Text style={styles.qrSub}>Escanea para verificar en la DIAN</Text>
                </View>
                <View style={styles.qrInfoBox}>
                  <Text style={styles.infoLabel}>Verificación DIAN</Text>
                  <Text style={styles.qrLink}>{creditNote.qr_link}</Text>
                </View>
              </View>
            </>
          )}

          {/* CUFE */}
          <View style={styles.cufeBox}>
            <Text style={styles.infoLabel}>CUFE</Text>
            {isDraft
              ? <Text style={styles.cufeTextDraft}>Se generará al emitir la nota de ajuste...</Text>
              : creditNote.cufe ? <Text style={styles.cufeText}>{creditNote.cufe}</Text> : null
            }
          </View>
        </View>

        {/* FOOTER */}
        <View style={styles.footer}>
          <View style={styles.footerLeft}>
            <Text style={styles.footerText}>Nota de ajuste electrónica · Rango ID: {creditNote.numbering_range_id || '—'}</Text>
            <Text style={styles.footerText}>Fecha: {formatDate(creditNote.created_at || new Date().toISOString())}</Text>
            {!isDraft && creditNote.factus_number && (
              <Text style={styles.footerText}>Número DIAN: {creditNote.factus_number}</Text>
            )}
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.footerBrand}>Nubi<Text style={styles.footerBrandAccent}>fact</Text></Text>
            <Text style={styles.footerText}>Sistema de facturación electrónica DIAN</Text>
          </View>
        </View>

      </Page>
    </Document>
  )
}

// ── Botón de descarga que genera QR igual que InvoiceDownloadButton ────────
export function AdjustmentNoteDownloadButton({ creditNote, invoice, company, client, items, logoBase64, label = 'Descargar PDF' }) {
  const [qrDataUrl, setQrDataUrl] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (creditNote.qr_link && creditNote.status === 'validated') {
      QRCode.toDataURL(creditNote.qr_link, {
        width: 140, margin: 1,
        color: { dark: '#0B1E3F', light: '#FFFFFF' }
      }).then(url => { setQrDataUrl(url); setReady(true) })
        .catch(() => setReady(true))
    } else {
      setReady(true)
    }
  }, [creditNote.qr_link, creditNote.status])

  if (!ready) return (
    <button disabled className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold"
      style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: 'not-allowed' }}>
      <Download size={13} />Preparando...
    </button>
  )

  const isDraft = creditNote.status === 'draft' || !creditNote.factus_number
  const fileName = isDraft
    ? `NA-Borrador-${creditNote.reference_code || 'nuevo'}.pdf`
    : `NA-${creditNote.factus_number}.pdf`

  return (
    <PDFDownloadLink
      document={
        <AdjustmentNotePDFDocument
          creditNote={creditNote}
          invoice={invoice || {}}
          company={company}
          client={client || {}}
          items={items || []}
          qrDataUrl={qrDataUrl}
          logoBase64={logoBase64}
        />
      }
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
          {loading ? 'Generando...' : label}
        </button>
      )}
    </PDFDownloadLink>
  )
}