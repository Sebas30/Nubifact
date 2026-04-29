import LogoPreview from '../../components/common/LogoPreview'
import InfoRow from '../../components/common/InfoRow'
import { formatCOP, formatDate, formatDateLong } from '../../utils/formatters'
import { PAYMENT_METHODS, BACKEND } from '../../constants'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Plus, Eye, Edit2, Trash2, RefreshCw,
    FileCode, ChevronLeft, ChevronRight, X,
    FileText, ExternalLink, ReceiptText
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import api from '../../services/api'
import { toast } from '../../components/Toast'
import PageHeader from '../../components/PageHeader'
import useCompany from '../../hooks/useCompany'
import SendEmailButton from '../../components/SendEmailButton'
import { SupportDocumentDownloadButton } from '../../components/pdf/SupportDocumentPDF'

const ITEMS_PER_PAGE = 10
function StatusBadge({ status }) {
    const map = {
        validated: { label: 'Validado', bg: '#EFF6FF', color: '#0B1E3F', border: '#BAE6FD' },
        draft: { label: 'Borrador', bg: '#FEF9EC', color: '#B45309', border: '#FDE68A' },
        error: { label: 'Error', bg: '#FEF2F2', color: '#DC2626', border: '#FCA5A5' },
    }
    const m = map[status] || { label: status, bg: '#F8FAFC', color: '#64748B', border: '#E2E8F0' }
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            padding: '2px 8px', borderRadius: '5px', fontSize: '10px', fontWeight: 700,
            background: m.bg, color: m.color, border: `1px solid ${m.border}`, whiteSpace: 'nowrap'
        }}>
            {m.label}
        </span>
    )
}

function SDPreview({ doc, company, logoUrl }) {
    const isDraft = doc.status !== 'validated'
    const paymentLabel = PAYMENT_METHODS[doc.payment_method_code] || 'Efectivo'
    const client = doc.client || {}

    return (
        <div style={{ background: '#FFFFFF', fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif', borderRadius: '10px', overflow: 'hidden', border: '1px solid #E2E8F0', position: 'relative' }}>
            <div style={{ background: '#FFFFFF', borderBottom: '2px solid #0B1E3F', padding: '18px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <LogoPreview logoUrl={logoUrl} />
                    <p style={{ fontSize: '7px', color: '#94A3B8', letterSpacing: '1px', textTransform: 'uppercase', margin: '0 0 6px' }}>Documento soporte electrónico</p>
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
                    <p style={{ fontSize: '7px', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 3px' }}>Doc. soporte</p>
                    <p style={{ fontSize: '17px', fontWeight: 900, color: '#0B1E3F', margin: '0 0 2px' }}>{doc.factus_number || doc.reference_code}</p>
                    <p style={{ fontSize: '9px', color: '#64748B', margin: '0 0 6px' }}>{formatDateLong(doc.created_at)}</p>
                    {isDraft
                        ? <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '8px', fontWeight: 700, background: '#FEF9EC', color: '#B45309', border: '1px solid #FDE68A' }}>BORRADOR</span>
                        : <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '8px', fontWeight: 700, background: '#F0FDF4', color: '#15803D', border: '1px solid #86EFAC' }}>✓ VALIDADO DIAN</span>
                    }
                </div>
            </div>

            {isDraft && (
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', zIndex: 0 }}>
                    <p style={{ fontSize: '44px', fontWeight: 900, color: '#EF4444', opacity: 0.04, transform: 'rotate(-35deg)', letterSpacing: '4px', whiteSpace: 'nowrap' }}>DOCUMENTO DE PRUEBA</p>
                </div>
            )}

            <div style={{ padding: '16px 24px', position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
                    {[
                        { title: 'Empresa', name: company?.name, rows: [{ l: 'NIT', v: company?.tax_id }, { l: 'Email', v: company?.email }, { l: 'Ciudad', v: company?.city }] },
                        { title: 'Proveedor', name: client?.name, rows: [{ l: 'NIT/CC', v: client?.tax_id }, { l: 'Email', v: client?.email }, { l: 'Tel', v: client?.phone }, { l: 'Ciudad', v: client?.city }] },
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
                    {doc.items && doc.items.length > 0 ? doc.items.map((item, i) => (
                        <div key={i} style={{ display: 'grid', gridTemplateColumns: '3fr 0.8fr 1.5fr 0.7fr 1.5fr', padding: '6px 10px', background: i % 2 === 0 ? '#FFFFFF' : '#FAFAFA', borderBottom: '1px solid #F8FAFC' }}>
                            <p style={{ fontSize: '9px', fontWeight: 600, color: '#0B1E3F', margin: 0 }}>{item.name || '—'}</p>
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
                            <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 3px' }}>Medio de pago</p>
                            <p style={{ fontSize: '11px', fontWeight: 700, color: '#0B1E3F', margin: 0 }}>{paymentLabel}</p>
                        </div>
                        {doc.observation && (
                            <div style={{ background: '#F8FAFC', borderRadius: '7px', padding: '10px 12px', border: '1px solid #F1F5F9' }}>
                                <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 3px' }}>Observación</p>
                                <p style={{ fontSize: '9px', color: '#64748B', margin: 0 }}>{doc.observation}</p>
                            </div>
                        )}
                    </div>
                    <div style={{ width: '180px' }}>
                        <div style={{ background: '#F8FAFC', borderRadius: '7px', padding: '12px 14px', border: '1px solid #F1F5F9' }}>
                            {[{ l: 'Subtotal', v: doc.subtotal }, { l: 'IVA', v: doc.tax_amount }].map((r, i) => (
                                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                                    <span style={{ fontSize: '10px', color: '#64748B' }}>{r.l}</span>
                                    <span style={{ fontSize: '10px', color: '#0B1E3F' }}>{formatCOP(r.v)}</span>
                                </div>
                            ))}
                            <div style={{ height: '1px', background: '#E2E8F0', margin: '8px 0' }} />
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0B1E3F' }}>Total</span>
                                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0B1E3F' }}>{formatCOP(doc.total)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {!isDraft && doc.qr_link && (
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '12px', background: '#F8FAFC', borderRadius: '7px', padding: '12px', border: '1px solid #F1F5F9' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                            <QRCodeSVG value={doc.qr_link} size={70} bgColor="#FFFFFF" fgColor="#0B1E3F" level="M" />
                            <p style={{ fontSize: '8px', color: '#94A3B8', textAlign: 'center', maxWidth: '70px', margin: 0 }}>Verificar en DIAN</p>
                        </div>
                        <div style={{ flex: 1 }}>
                            <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 4px' }}>Verificación DIAN</p>
                            <p style={{ fontSize: '8px', color: '#0B1E3F', wordBreak: 'break-all', margin: 0 }}>{doc.qr_link}</p>
                        </div>
                    </div>
                )}

                <div style={{ background: '#F8FAFC', border: '1px solid #F1F5F9', borderRadius: '7px', padding: '8px 12px', marginBottom: '12px' }}>
                    <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 3px' }}>CUDS</p>
                    {doc.cuds
                        ? <p style={{ fontSize: '7.5px', color: '#64748B', wordBreak: 'break-all', fontFamily: 'monospace', margin: 0 }}>{doc.cuds}</p>
                        : <p style={{ fontSize: '8px', color: '#CBD5E1', margin: 0 }}>Se generará al emitir el documento soporte...</p>
                    }
                </div>

                <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <p style={{ fontSize: '7.5px', color: '#94A3B8', margin: '0 0 1px' }}>Documento soporte electrónico · Rango ID: {doc.numbering_range_id || '—'}</p>
                        <p style={{ fontSize: '7.5px', color: '#94A3B8', margin: '0 0 1px' }}>Fecha: {formatDateLong(doc.created_at)}</p>
                        {!isDraft && doc.factus_number && <p style={{ fontSize: '7.5px', color: '#94A3B8', margin: 0 }}>Número DIAN: {doc.factus_number}</p>}
                    </div>
                    <p style={{ fontSize: '10px', fontWeight: 900, color: '#0B1E3F', margin: 0 }}>
                        Nubi<span style={{ color: '#00D4FF' }}>fact</span>
                    </p>
                </div>
            </div>
        </div>
    )
}

function SDModal({ doc: docProp, onClose, onRetry, company, logoBase64 }) {
    const [doc, setDoc] = useState(null)
    const [loading, setLoading] = useState(true)
    const [retrying, setRetrying] = useState(false)

    useEffect(() => {
        api.get(`/api/support-documents/${docProp.id}`)
            .then(res => setDoc(res.data))
            .catch(() => setDoc(docProp))
            .finally(() => setLoading(false))
    }, [docProp.id])

    const handleRetry = async () => {
        setRetrying(true)
        try {
            await onRetry(doc)
            onClose()
        } finally {
            setRetrying(false)
        }
    }

    const isValidated = doc?.status === 'validated'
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
                        <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Documento soporte</p>
                        <p className="text-xs" style={{ color: '#94A3B8' }}>{docProp.factus_number || docProp.reference_code}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        {isValidated && doc?.qr_link && (
                            <a href={doc.qr_link} target="_blank" rel="noreferrer"
                                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all"
                                style={{ background: 'transparent', border: '1px solid #E2E8F0', color: '#64748B', textDecoration: 'none' }}
                                onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#64748B' }}>
                                <ExternalLink size={13} />Ver en DIAN
                            </a>
                        )}
                        {isValidated && doc?.factus_number && (
                            <SendEmailButton
                                documentId={doc.id}
                                documentNumber={doc.factus_number}
                                endpoint="/api/support-documents/send-email"
                                variant="button"
                            />
                        )}
                        {doc?.status === 'error' && (
                            <button onClick={handleRetry} disabled={retrying}
                                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all"
                                style={{ background: '#FEF9EC', color: '#B45309', border: '1px solid #FDE68A', cursor: retrying ? 'not-allowed' : 'pointer' }}>
                                <RefreshCw size={13} className={retrying ? 'animate-spin' : ''} />
                                {retrying ? 'Reintentando...' : 'Reintentar'}
                            </button>
                        )}
                        {doc && (
                            <SupportDocumentDownloadButton
                                doc={doc}
                                company={company}
                                client={doc.client || {}}
                                items={doc.items || []}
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
                            <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando documento soporte...</p>
                        </div>
                    ) : (
                        <SDPreview doc={doc} company={company} logoUrl={logoUrl} />
                    )}
                </div>
            </div>
        </div >
    )
}

export default function SupportDocuments() {
    const navigate = useNavigate()
    const { company, logoBase64 } = useCompany()
    const [docs, setDocs] = useState([])
    const [loading, setLoading] = useState(true)
    const [page, setPage] = useState(1)
    const [viewSD, setViewSD] = useState(null)
    const [deleting, setDeleting] = useState(null)
    const [downloadingXml, setDownloadingXml] = useState(null)
    const [retrying, setRetrying] = useState(null)

    useEffect(() => { fetchDocs() }, [])

    const fetchDocs = async () => {
        setLoading(true)
        try {
            const res = await api.get('/api/support-documents/')
            setDocs(res.data)
        } catch {
            toast.error('Error', 'No se pudieron cargar los documentos soporte')
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async (doc) => {
        const confirmed = await toast.confirm(
            '¿Eliminar documento soporte?',
            `Se eliminará permanentemente "${doc.reference_code}"`,
            { confirmLabel: 'Eliminar', confirmColor: '#EF4444', confirmColorHover: '#DC2626' }
        )
        if (!confirmed) return
        setDeleting(doc.id)
        try {
            await api.delete(`/api/support-documents/${doc.id}`)
            toast.success('Listo', 'Documento soporte eliminado')
            fetchDocs()
        } catch (err) {
            toast.error('Error', err.response?.data?.detail || 'No se pudo eliminar')
        } finally {
            setDeleting(null)
        }
    }

    const handleDownloadXml = async (doc) => {
        if (!doc.factus_number) return toast.error('Error', 'El documento no tiene número DIAN')
        setDownloadingXml(doc.id)
        try {
            const res = await api.get(`/api/support-documents/xml/${doc.id}`)
            const { file_name, xml_base_64_encoded } = res.data
            const byteCharacters = atob(xml_base_64_encoded)
            const byteArray = new Uint8Array(Array.from(byteCharacters, c => c.charCodeAt(0)))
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

    const handleRetry = async (doc) => {
        setRetrying(doc.id)
        try {
            await api.post(`/api/support-documents/${doc.id}/retry`)
            toast.success('Listo', 'Documento soporte emitido correctamente')
            fetchDocs()
        } catch (err) {
            toast.error('Error', err.response?.data?.detail || 'No se pudo reintentar')
        } finally {
            setRetrying(null)
        }
    }

    const totalPages = Math.ceil(docs.length / ITEMS_PER_PAGE)
    const paginated = docs.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

    if (loading) return (
        <div className="flex items-center justify-center min-h-screen" style={{ background: '#FFFFFF' }}>
            <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando documentos soporte...</p>
        </div>
    )

    return (
        <div className="p-8 min-h-screen" style={{ background: '#FFFFFF' }}>
            <PageHeader
                title="Documentos soporte"
                subtitle={`${docs.length} documento${docs.length !== 1 ? 's' : ''} registrado${docs.length !== 1 ? 's' : ''}`}
                action="Nuevo documento soporte"
                actionIcon={Plus}
                onAction={() => navigate('/dashboard/support-documents/new')}
            />

            {docs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 rounded-xl" style={{ border: '1px solid #F1F5F9' }}>
                    <FileText size={28} style={{ color: '#CBD5E1', marginBottom: '8px' }} />
                    <p className="text-sm" style={{ color: '#94A3B8' }}>No hay documentos soporte registrados</p>
                    <button onClick={() => navigate('/dashboard/support-documents/new')}
                        className="mt-4 px-5 py-2 rounded-xl text-sm font-bold transition-all"
                        style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: 'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#13315C'}
                        onMouseLeave={e => e.currentTarget.style.background = '#0B1E3F'}>
                        Crear primero
                    </button>
                </div>
            ) : (
                <>
                    <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #F1F5F9' }}>
                        <div className="grid px-6 py-3"
                            style={{ gridTemplateColumns: '1.5fr 1.5fr 1.5fr 0.8fr 1fr 0.8fr 160px', background: '#FAFAFA', borderBottom: '1px solid #F1F5F9' }}>
                            {['Referencia', 'Número DIAN', 'Proveedor', 'Estado', 'Total', 'Fecha', 'Acciones'].map((h, i) => (
                                <span key={i} className="text-xs font-semibold uppercase tracking-wide"
                                    style={{ color: '#94A3B8', textAlign: i === 3 ? 'center' : 'left' }}>{h}</span>
                            ))}
                        </div>

                        {paginated.map((doc, i) => (
                            <div key={doc.id}
                                className="grid px-6 py-3.5 items-center transition-all"
                                style={{ gridTemplateColumns: '1.5fr 1.5fr 1.5fr 0.8fr 1fr 0.8fr 160px', borderBottom: i < paginated.length - 1 ? '1px solid #F8FAFC' : 'none', background: '#FFFFFF' }}
                                onMouseEnter={e => e.currentTarget.style.background = '#FAFAFA'}
                                onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}>

                                <p className="text-sm font-semibold truncate" style={{ color: '#0B1E3F' }}>{doc.reference_code}</p>
                                <p className="text-sm" style={{ color: '#64748B' }}>{doc.factus_number || '—'}</p>
                                <div>
                                    <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{doc.client?.name || '—'}</p>
                                    <p className="text-xs" style={{ color: '#94A3B8' }}>{doc.client?.tax_id || ''}</p>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'center' }}>
                                    <StatusBadge status={doc.status} />
                                </div>
                                <p className="text-sm font-semibold" style={{ color: '#0B1E3F' }}>{formatCOP(doc.total)}</p>
                                <p className="text-sm" style={{ color: '#64748B' }}>{formatDate(doc.created_at)}</p>

                                <div className="flex items-center gap-1.5 justify-end">
                                    <button onClick={() => setViewSD(doc)} title="Ver documento"
                                        className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                                        style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                                        onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                                        <Eye size={13} />
                                    </button>

                                    {doc.status === 'draft' && (
                                        <button onClick={() => navigate(`/dashboard/support-documents/edit/${doc.id}`)} title="Editar borrador"
                                            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                                            style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                                            onMouseEnter={e => { e.currentTarget.style.background = '#FEF9EC'; e.currentTarget.style.borderColor = '#FDE68A'; e.currentTarget.style.color = '#B45309' }}
                                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                                            <Edit2 size={13} />
                                        </button>
                                    )}

                                    {doc.status === 'validated' && doc.qr_link && (
                                        <a href={doc.qr_link} target="_blank" rel="noreferrer" title="Ver en DIAN"
                                            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                                            style={{ background: 'transparent', border: '1px solid #E2E8F0', color: '#94A3B8', textDecoration: 'none' }}
                                            onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                                            <ExternalLink size={13} />
                                        </a>
                                    )}

                                    {doc.status === 'validated' && doc.factus_number && (
                                        <button onClick={() => handleDownloadXml(doc)} disabled={downloadingXml === doc.id} title="Descargar XML"
                                            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                                            style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: downloadingXml === doc.id ? 'not-allowed' : 'pointer', color: '#94A3B8' }}
                                            onMouseEnter={e => { if (downloadingXml !== doc.id) { e.currentTarget.style.background = '#F0FDF4'; e.currentTarget.style.borderColor = '#86EFAC'; e.currentTarget.style.color = '#15803D' } }}
                                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                                            {downloadingXml === doc.id ? <RefreshCw size={13} className="animate-spin" /> : <FileCode size={13} />}
                                        </button>
                                    )}

                                    {doc.status === 'validated' && doc.factus_number && (
                                        <SendEmailButton
                                            documentId={doc.id}
                                            documentNumber={doc.factus_number}
                                            endpoint="/api/support-documents/send-email"
                                            variant="icon"
                                        />
                                    )}

                                    {doc.status === 'error' && (
                                        <button onClick={() => handleRetry(doc)} disabled={retrying === doc.id} title="Reintentar"
                                            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                                            style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: retrying === doc.id ? 'not-allowed' : 'pointer', color: '#94A3B8' }}
                                            onMouseEnter={e => { if (retrying !== doc.id) { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' } }}
                                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                                            <RefreshCw size={13} className={retrying === doc.id ? 'animate-spin' : ''} />
                                        </button>
                                    )}

                                    {doc.status !== 'validated' && (
                                        <button onClick={() => handleDelete(doc)} disabled={deleting === doc.id} title="Eliminar"
                                            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                                            style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: deleting === doc.id ? 'not-allowed' : 'pointer', color: '#94A3B8' }}
                                            onMouseEnter={e => { if (deleting !== doc.id) { e.currentTarget.style.background = '#FEF2F2'; e.currentTarget.style.borderColor = '#FCA5A5'; e.currentTarget.style.color = '#EF4444' } }}
                                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                                            {deleting === doc.id ? <RefreshCw size={13} className="animate-spin" /> : <Trash2 size={13} />}
                                        </button>
                                    )}

                                    {doc.status === 'validated' && (
                                        <button onClick={() => navigate(`/dashboard/adjustment-notes/new/${doc.id}`)} title="Crear nota de ajuste"
                                            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                                            style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                                            onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                                            <ReceiptText size={13} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center justify-between mt-5">
                            <p className="text-xs" style={{ color: '#94A3B8' }}>
                                {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min(page * ITEMS_PER_PAGE, docs.length)} de {docs.length} documentos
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
                </>
            )}

            {viewSD && (
                <SDModal
                    doc={viewSD}
                    onClose={() => setViewSD(null)}
                    onRetry={handleRetry}
                    company={company}
                    logoBase64={logoBase64}
                />
            )}
        </div>
    )
}