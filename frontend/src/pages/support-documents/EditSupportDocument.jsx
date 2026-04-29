import Field from '../../components/common/Field'
import LogoPreview from '../../components/common/LogoPreview'
import InfoRow from '../../components/common/InfoRow'
import { formatCOP, parseApiError } from '../../utils/formatters'
import { PAYMENT_METHODS, BACKEND, EMPTY_ITEM } from '../../constants'
import { useCatalogs } from '../../context/CatalogsContext'
import SelectField from '../../components/common/SelectField'
import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Plus, Trash2, Send, Download, Package, Save } from 'lucide-react'
import { PDFDownloadLink } from '@react-pdf/renderer'
import api from '../../services/api'
import { toast } from '../../components/Toast'
import useClients from '../../hooks/useClients'
import useCompany from '../../hooks/useCompany'
import PageHeader from '../../components/PageHeader'
import ProductSelector from '../../components/ProductSelector'
import { SupportDocumentPDFDocument } from '../../components/pdf/SupportDocumentPDF'

export default function EditSupportDocument() {
    const navigate = useNavigate()
    const { id } = useParams()
    const { clients } = useClients()
    const { company, logoBase64 } = useCompany()
    const [loading, setLoading] = useState(false)
    const [savingDraft, setSavingDraft] = useState(false)
    const [loadingData, setLoadingData] = useState(true)
    const [ranges, setRanges] = useState([])
    const [selectedClient, setSelectedClient] = useState(null)
    const [showProductSelector, setShowProductSelector] = useState(false)
    const [selectorIndex, setSelectorIndex] = useState(null)
    const [originalDoc, setOriginalDoc] = useState(null)
    const { catalogs: { paymentMethods, taxRates, legalOrganizations }, paymentMethodsMap } = useCatalogs()

    const [form, setForm] = useState({
        client_id: '',
        numbering_range_id: '',
        payment_method_code: '10',
        observation: '',
        supplier: {
            identification: '', dv: '', company: '', trade_name: '',
            names: '', address: '', email: '', phone: '',
            legal_organization_id: '2', tribute_id: '21',
            identification_document_id: '3', municipality_id: '980'
        },
        items: [{ ...EMPTY_ITEM }]
    })

    useEffect(() => {
        api.get('/api/invoices/numbering-ranges')
            .then(res => {
                const all = res.data?.data?.data || []
                const sdRanges = all.filter(r =>
                    r.document?.includes('Soporte') || r.document?.includes('soporte') ||
                    r.prefix?.startsWith('SD') || r.prefix?.startsWith('SEDS')
                )
                setRanges(sdRanges.length > 0 ? sdRanges : all)
            })
            .catch(() => toast.error('Error', 'No se pudieron cargar los rangos de numeración'))
    }, [])

    useEffect(() => {
        if (!id) return
        api.get(`/api/support-documents/${id}`)
            .then(async (res) => {
                const doc = res.data
                setOriginalDoc(doc)
                const client = doc.client || null
                setSelectedClient(client)

                const mappedItems = (doc.items || []).map(item => ({
                    code_reference: item.code_reference || '',
                    name: item.name,
                    quantity: item.quantity,
                    price: item.price,
                    discount: item.discount || 0,
                    discount_rate: item.discount_rate || 0,
                    tax_rate: String(item.tax_rate?.toFixed ? item.tax_rate.toFixed(2) : '0.00'),
                    unit_measure_id: item.unit_measure_id || 70,
                    standard_code_id: item.standard_code_id || 1,
                    is_excluded: item.is_excluded ?? 1,
                    tribute_id: item.tribute_id || 1,
                    withholding_taxes: [],
                    product_id: item.product_id || null,
                    available_stock: item.available_stock ?? null,
                }))

                // Fetch fresh stock for items linked to inventory products
                const productIds = mappedItems.filter(i => i.product_id).map(i => i.product_id)
                if (productIds.length > 0) {
                    try {
                        const prodRes = await api.get('/api/products/')
                        const allProducts = prodRes.data || []
                        mappedItems.forEach(item => {
                            if (item.product_id) {
                                const prod = allProducts.find(p => p.id === item.product_id)
                                if (prod) {
                                    item.available_stock = prod.is_service ? null : prod.stock
                                }
                            }
                        })
                    } catch { /* use whatever available_stock came from the draft */ }
                }

                setForm({
                    client_id: String(doc.client_id),
                    numbering_range_id: String(doc.numbering_range_id || ''),
                    payment_method_code: doc.payment_method_code || '10',
                    observation: doc.observation || '',
                    supplier: {
                        identification: client?.tax_id || '',
                        dv: '',
                        company: client?.name || '',
                        trade_name: client?.name || '',
                        names: client?.name || '',
                        address: client?.address || '',
                        email: client?.email || '',
                        phone: client?.phone || '',
                        legal_organization_id: doc.supplier?.legal_organization_id || '2',
                        tribute_id: doc.supplier?.tribute_id || '21',
                        identification_document_id: doc.supplier?.identification_document_id || '3',
                        municipality_id: doc.supplier?.municipality_id || '980',
                    },
                    items: mappedItems
                })
            })
            .catch(() => {
                toast.error('Error', 'No se pudo cargar el documento soporte')
                navigate('/dashboard/support-documents')
            })
            .finally(() => setLoadingData(false))
    }, [id])

    const handleClientChange = (clientId) => {
        const client = clients.find(c => c.id === parseInt(clientId))
        setSelectedClient(client || null)
        setForm(prev => ({
            ...prev,
            client_id: clientId,
            supplier: {
                ...prev.supplier,
                identification: client?.tax_id || '',
                names: client?.name || '',
                company: client?.name || '',
                trade_name: client?.name || '',
                address: client?.address || '',
                email: client?.email || '',
                phone: client?.phone || '',
            }
        }))
    }

    const handleSupplierChange = (e) => setForm(prev => ({ ...prev, supplier: { ...prev.supplier, [e.target.name]: e.target.value } }))
    const handleFormChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))

    const handleItemChange = (index, field, value) => {
        setForm(prev => {
            const items = [...prev.items]
            const item = items[index]
            if (field === 'quantity' && item.product_id && item.available_stock !== null && item.available_stock !== undefined) {
                if (parseFloat(value) > item.available_stock) {
                    toast.error('Stock insuficiente', `Solo hay ${item.available_stock} unidades disponibles`)
                    return prev
                }
            }
            items[index] = { ...item, [field]: value }
            return { ...prev, items }
        })
    }

    const addItem = () => setForm(prev => ({ ...prev, items: [...prev.items, { ...EMPTY_ITEM }] }))

    const removeItem = (index) => {
        if (form.items.length === 1) return
        setForm(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }))
    }

    const handleProductSelect = (product) => {
        if (selectorIndex !== null) {
            setForm(prev => {
                const items = [...prev.items]
                items[selectorIndex] = { ...items[selectorIndex], ...product, tax_rate: '0.00', is_excluded: 1 }
                return { ...prev, items }
            })
        } else {
            setForm(prev => ({ ...prev, items: [...prev.items, { ...EMPTY_ITEM, ...product, tax_rate: '0.00', is_excluded: 1 }] }))
        }
        setShowProductSelector(false)
        setSelectorIndex(null)
    }

    const calcItem = (item) => {
        const subtotal = (parseFloat(item.price) || 0) * (parseFloat(item.quantity) || 1) * (1 - (parseFloat(item.discount_rate) || 0) / 100)
        const tax = subtotal * ((parseFloat(item.tax_rate) || 0) / 100)
        return { subtotal, tax, total: subtotal + tax }
    }

    const totals = form.items.reduce((acc, item) => {
        const c = calcItem(item)
        return { subtotal: acc.subtotal + c.subtotal, tax: acc.tax + c.tax, total: acc.total + c.total }
    }, { subtotal: 0, tax: 0, total: 0 })

    const buildPayload = () => ({
        client_id: parseInt(form.client_id),
        numbering_range_id: form.numbering_range_id ? parseInt(form.numbering_range_id) : null,
        payment_method_code: form.payment_method_code,
        observation: form.observation || '',
        supplier: form.supplier,
        items: form.items.map((item, index) => ({
            code_reference: item.code_reference || `ITEM-${String(index + 1).padStart(3, '0')}`,
            name: item.name,
            quantity: parseFloat(item.quantity) || 1,
            price: parseFloat(item.price) || 0,
            discount: parseFloat(item.discount) || 0,
            discount_rate: parseFloat(item.discount_rate) || 0,
            tax_rate: String(item.tax_rate),
            unit_measure_id: parseInt(item.unit_measure_id) || 70,
            standard_code_id: parseInt(item.standard_code_id) || 1,
            is_excluded: parseInt(item.is_excluded) ?? 1,
            tribute_id: parseInt(item.tribute_id) || 1,
            withholding_taxes: []
        }))
    })

    const handleSaveDraft = async () => {
        if (!form.client_id) return toast.error('Error', 'Selecciona un proveedor')
        if (form.items.some(i => !i.name)) return toast.error('Error', 'Completa el nombre de todos los ítems')
        for (const item of form.items) {
            if (item.product_id && item.available_stock !== null && item.available_stock !== undefined) {
                if (parseFloat(item.quantity) > item.available_stock)
                    return toast.error('Stock insuficiente', `"${item.name}" solo tiene ${item.available_stock} unidades disponibles`)
            }
        }
        setSavingDraft(true)
        try {
            await api.put(`/api/support-documents/draft/${id}`, buildPayload())
            toast.success('Borrador guardado', 'Los cambios fueron guardados correctamente')
            navigate('/dashboard/support-documents')
        } catch (err) {
            toast.error('Error', parseApiError(err))
        } finally {
            setSavingDraft(false)
        }
    }

    const handleSubmit = async () => {
        if (!form.client_id) return toast.error('Error', 'Selecciona un proveedor')
        if (!form.numbering_range_id) return toast.error('Error', 'Selecciona un rango de numeración')
        if (form.items.some(i => !i.name || !i.price)) return toast.error('Error', 'Completa todos los ítems')
        for (const item of form.items) {
            if (item.product_id && item.available_stock !== null && item.available_stock !== undefined) {
                if (parseFloat(item.quantity) > item.available_stock)
                    return toast.error('Stock insuficiente', `"${item.name}" solo tiene ${item.available_stock} unidades disponibles`)
            }
        }
        setLoading(true)
        try {
            await api.put(`/api/support-documents/draft/${id}`, buildPayload())
            await api.post(`/api/support-documents/${id}/retry`)
            toast.success('Documento soporte emitido', 'Validado correctamente en la DIAN')
            navigate('/dashboard/support-documents')
        } catch (err) {
            toast.error('Error', parseApiError(err))
        } finally {
            setLoading(false)
        }
    }

    const selectedRange = ranges.find(r => r.id === parseInt(form.numbering_range_id))
    const paymentLabel = PAYMENT_METHODS[form.payment_method_code] || 'Efectivo'

    const draftDoc = {
        reference_code: originalDoc?.reference_code || 'BORRADOR',
        factus_number: null, status: 'draft',
        numbering_range_id: form.numbering_range_id || '—',
        payment_method_code: form.payment_method_code,
        observation: form.observation,
        subtotal: totals.subtotal, tax_amount: totals.tax, total: totals.total,
        cuds: null, qr_link: null,
        created_at: originalDoc?.created_at || new Date().toISOString(),
    }

    if (loadingData) return (
        <div className="flex items-center justify-center min-h-screen" style={{ background: '#FFFFFF' }}>
            <p className="text-sm" style={{ color: '#94A3B8' }}>Cargando documento soporte...</p>
        </div>
    )

    return (
        <div className="p-8 min-h-screen" style={{ background: '#FFFFFF' }}>
            <PageHeader
                title="Editar documento soporte"
                subtitle={`Borrador: ${originalDoc?.reference_code || ''}`}
                backPath="/dashboard/support-documents"
            />

            <div className="grid gap-6" style={{ gridTemplateColumns: '1fr 1fr' }}>

                {/* ── FORMULARIO ─────────────────────────────────────────────── */}
                <div className="space-y-5">

                    {/* Datos generales */}
                    <div className="rounded-xl p-5" style={{ border: '1px solid #F1F5F9' }}>
                        <p className="text-xs font-black uppercase tracking-widest mb-4" style={{ color: '#00D4FF' }}>Datos generales</p>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Proveedor" required>
                                <select name="client_id" value={form.client_id} onChange={e => handleClientChange(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg text-sm border focus:outline-none transition-all"
                                    style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                                    onFocus={e => e.target.style.borderColor = '#00D4FF'}
                                    onBlur={e => e.target.style.borderColor = '#E2E8F0'}>
                                    <option value="">Seleccionar proveedor...</option>
                                    {clients.map(c => <option key={c.id} value={c.id}>{c.name} — {c.tax_id}</option>)}
                                </select>
                            </Field>
                            <Field label="Rango de numeración" required>
                                <select name="numbering_range_id" value={form.numbering_range_id} onChange={handleFormChange}
                                    className="w-full px-3 py-2 rounded-lg text-sm border focus:outline-none transition-all"
                                    style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                                    onFocus={e => e.target.style.borderColor = '#00D4FF'}
                                    onBlur={e => e.target.style.borderColor = '#E2E8F0'}>
                                    <option value="">Seleccionar rango...</option>
                                    {ranges.map(r => <option key={r.id} value={r.id}>{r.prefix} — {r.document}</option>)}
                                </select>
                            </Field>
                            <Field label="Método de pago">
                                <SelectField name="payment_method_code" value={form.payment_method_code} onChange={handleFormChange}
                                    options={paymentMethods} />
                            </Field>
                            <Field label="Observación" name="observation" value={form.observation} onChange={handleFormChange} placeholder="Opcional..." />
                        </div>
                    </div>

                    {/* Datos del proveedor (DIAN) */}
                    <div className="rounded-xl p-5" style={{ border: '1px solid #F1F5F9' }}>
                        <p className="text-xs font-black uppercase tracking-widest mb-4" style={{ color: '#00D4FF' }}>Datos del proveedor (DIAN)</p>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Identificación" name="identification" value={form.supplier.identification} onChange={handleSupplierChange} placeholder="123456789" required />
                            <Field label="Tipo organización">
                                <SelectField name="legal_organization_id" value={form.supplier.legal_organization_id} onChange={handleSupplierChange}
                                    options={legalOrganizations} />
                            </Field>
                            <Field label="Nombre / razón social" name="names" value={form.supplier.names} onChange={handleSupplierChange} placeholder="Nombre del proveedor" required />
                            <Field label="Correo" name="email" type="email" value={form.supplier.email} onChange={handleSupplierChange} placeholder="correo@proveedor.com" />
                            <Field label="Teléfono" name="phone" value={form.supplier.phone} onChange={handleSupplierChange} placeholder="3001234567" />
                            <Field label="Dirección" name="address" value={form.supplier.address} onChange={handleSupplierChange} placeholder="Calle 10 # 20-30" />
                        </div>
                    </div>

                    {/* Productos / servicios */}
                    <div className="rounded-xl p-5" style={{ border: '1px solid #F1F5F9' }}>
                        <p className="text-xs font-black uppercase tracking-widest mb-4" style={{ color: '#00D4FF' }}>Productos / servicios</p>
                        <div className="grid gap-1 mb-2" style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 32px' }}>
                            {['Descripción', 'Cant.', 'Precio', 'IVA %', ''].map((h, i) => (
                                <span key={i} className="text-xs font-semibold uppercase" style={{ color: '#94A3B8' }}>{h}</span>
                            ))}
                        </div>
                        {form.items.map((item, index) => (
                            <div key={index} className="mb-2">
                                <div className="grid gap-1.5" style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 32px', alignItems: 'center' }}>
                                    <div className="flex gap-1">
                                        <button onClick={() => { setSelectorIndex(index); setShowProductSelector(true) }}
                                            className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-all"
                                            style={{ background: '#F0F9FF', border: '1px solid #BAE6FD', cursor: 'pointer', color: '#0284C7' }}
                                            onMouseEnter={e => e.currentTarget.style.background = '#E0F2FE'}
                                            onMouseLeave={e => e.currentTarget.style.background = '#F0F9FF'}
                                            title="Buscar en inventario">
                                            <Package size={11} />
                                        </button>
                                        <input value={item.name} onChange={e => handleItemChange(index, 'name', e.target.value)}
                                            placeholder="Nombre del producto/servicio"
                                            className="px-2.5 py-1.5 rounded-lg text-xs border focus:outline-none transition-all flex-1"
                                            style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                                            onFocus={e => e.target.style.borderColor = '#00D4FF'}
                                            onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
                                    </div>
                                    <div>
                                        <input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', e.target.value)} min="1"
                                            className="px-2.5 py-1.5 rounded-lg text-xs border focus:outline-none transition-all w-full"
                                            style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                                            onFocus={e => e.target.style.borderColor = '#00D4FF'}
                                            onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
                                        {item.product_id && item.available_stock !== null && item.available_stock !== undefined && (
                                            <p style={{ fontSize: '9px', color: '#94A3B8', marginTop: '2px', textAlign: 'center' }}>Disp: {item.available_stock}</p>
                                        )}
                                    </div>
                                    <input type="number" value={item.price} onChange={e => handleItemChange(index, 'price', e.target.value)} min="0" placeholder="0"
                                        className="px-2.5 py-1.5 rounded-lg text-xs border focus:outline-none transition-all"
                                        style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                                        onFocus={e => e.target.style.borderColor = '#00D4FF'}
                                        onBlur={e => e.target.style.borderColor = '#E2E8F0'} />
                                    <SelectField value={item.tax_rate} onChange={e => handleItemChange(index, 'tax_rate', e.target.value)}
                                        options={taxRates}
                                        className="px-2 py-1.5 rounded-lg text-xs" />
                                    <button onClick={() => removeItem(index)} disabled={form.items.length === 1}
                                        className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                                        style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: form.items.length === 1 ? 'not-allowed' : 'pointer', color: '#CBD5E1' }}
                                        onMouseEnter={e => { if (form.items.length > 1) { e.currentTarget.style.background = '#FEF2F2'; e.currentTarget.style.borderColor = '#FCA5A5'; e.currentTarget.style.color = '#EF4444' } }}
                                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#CBD5E1' }}>
                                        <Trash2 size={12} />
                                    </button>
                                </div>
                            </div>
                        ))}

                        <div className="flex gap-2 mt-2">
                            <button onClick={() => { setSelectorIndex(null); setShowProductSelector(true) }}
                                className="flex items-center gap-2 flex-1 py-2 rounded-lg text-xs transition-all justify-center"
                                style={{ background: 'transparent', border: '1px dashed #00D4FF', color: '#00D4FF', cursor: 'pointer' }}
                                onMouseEnter={e => e.currentTarget.style.background = '#F0FEFF'}
                                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                <Package size={13} />Seleccionar del inventario
                            </button>
                            <button onClick={addItem}
                                className="flex items-center gap-2 flex-1 py-2 rounded-lg text-xs transition-all justify-center"
                                style={{ background: 'transparent', border: '1px dashed #E2E8F0', color: '#94A3B8', cursor: 'pointer' }}
                                onMouseEnter={e => { e.currentTarget.style.borderColor = '#00D4FF'; e.currentTarget.style.color = '#0B1E3F' }}
                                onMouseLeave={e => { e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.color = '#94A3B8' }}>
                                <Plus size={13} />Agregar manualmente
                            </button>
                        </div>
                    </div>

                    {/* Botones */}
                    <div className="flex gap-3">
                        <PDFDownloadLink
                            document={
                                <SupportDocumentPDFDocument
                                    doc={draftDoc}
                                    company={company}
                                    client={selectedClient || {}}
                                    items={form.items}
                                    qrDataUrl={null}
                                    logoBase64={logoBase64}
                                />
                            }
                            fileName={`DS-Borrador-${originalDoc?.reference_code || 'editar'}.pdf`}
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
                            style={{ background: '#F8FAFC', color: '#0B1E3F', border: '1px solid #E2E8F0', cursor: savingDraft ? 'not-allowed' : 'pointer', flex: 1 }}
                            onMouseEnter={e => { if (!savingDraft) { e.currentTarget.style.background = '#F1F5F9'; e.currentTarget.style.borderColor = '#00D4FF' } }}
                            onMouseLeave={e => { e.currentTarget.style.background = '#F8FAFC'; e.currentTarget.style.borderColor = '#E2E8F0' }}>
                            <Save size={15} />{savingDraft ? 'Guardando...' : 'Guardar borrador'}
                        </button>
                        <button onClick={handleSubmit} disabled={loading}
                            className="py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all"
                            style={{ background: '#0B1E3F', color: '#00D4FF', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', flex: 1 }}
                            onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#13315C' }}
                            onMouseLeave={e => { if (!loading) e.currentTarget.style.background = '#0B1E3F' }}>
                            <Send size={15} />{loading ? 'Emitiendo...' : 'Emitir documento soporte'}
                        </button>
                    </div>
                </div>

                {/* ── PREVIEW ────────────────────────────────────────────────── */}
                <div className="sticky top-8" style={{ alignSelf: 'start' }}>
                    <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #E2E8F0' }}>

                        {/* Header */}
                        <div style={{ background: '#FFFFFF', borderBottom: '2px solid #0B1E3F', padding: '18px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <LogoPreview logoUrl={company?.logo_url} />
                                <p style={{ fontSize: '7px', color: '#94A3B8', letterSpacing: '1px', textTransform: 'uppercase', margin: '0 0 6px' }}>Documento soporte electrónico</p>
                                {company && (
                                    <div>
                                        <p style={{ fontSize: '10px', fontWeight: 700, color: '#0B1E3F', margin: '0 0 1px' }}>{company.name}</p>
                                        {company.tax_id && <p style={{ fontSize: '8px', color: '#64748B', margin: '0 0 1px' }}>NIT: {company.tax_id}</p>}
                                        {company.city && <p style={{ fontSize: '8px', color: '#64748B', margin: 0 }}>{company.city}</p>}
                                    </div>
                                )}
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <p style={{ fontSize: '7px', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 2px' }}>Doc. soporte</p>
                                <p style={{ fontSize: '14px', fontWeight: 900, color: '#0B1E3F', margin: '0 0 2px' }}>
                                    {selectedRange ? `${selectedRange.prefix}XXXXXXXXX` : originalDoc?.reference_code || 'Borrador'}
                                </p>
                                <p style={{ fontSize: '8px', color: '#64748B', margin: '0 0 5px' }}>
                                    {new Date().toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' })}
                                </p>
                                <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '7px', fontWeight: 700, background: '#FEF9EC', color: '#B45309', border: '1px solid #FDE68A' }}>BORRADOR</span>
                            </div>
                        </div>

                        <div style={{ padding: '14px 24px' }}>
                            {/* Parties */}
                            <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
                                <div style={{ flex: 1, background: '#F8FAFC', borderRadius: '6px', padding: '9px 11px', border: '1px solid #F1F5F9' }}>
                                    <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 4px' }}>Empresa</p>
                                    <p style={{ fontSize: '10px', fontWeight: 700, color: '#0B1E3F', margin: '0 0 3px' }}>{company?.name || '—'}</p>
                                    <InfoRow label="NIT" value={company?.tax_id} />
                                    <InfoRow label="Ciudad" value={company?.city} />
                                </div>
                                <div style={{ flex: 1, background: '#F8FAFC', borderRadius: '6px', padding: '9px 11px', border: '1px solid #F1F5F9' }}>
                                    <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 4px' }}>Proveedor</p>
                                    <p style={{ fontSize: '10px', fontWeight: 700, color: '#0B1E3F', margin: '0 0 3px' }}>
                                        {form.supplier.names || selectedClient?.name || 'Sin seleccionar'}
                                    </p>
                                    <InfoRow label="NIT/CC" value={form.supplier.identification} />
                                    <InfoRow label="Email" value={form.supplier.email} />
                                </div>
                            </div>

                            {/* Items */}
                            <div style={{ borderRadius: '5px', overflow: 'hidden', marginBottom: '12px' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '3fr 0.8fr 1.5fr 0.7fr 1.5fr', background: '#0B1E3F', padding: '5px 9px' }}>
                                    {['Descripción', 'Cant.', 'Precio', 'IVA', 'Total'].map((h, i) => (
                                        <p key={i} style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', color: '#FFFFFF', margin: 0, textAlign: i > 0 ? 'right' : 'left' }}>{h}</p>
                                    ))}
                                </div>
                                {form.items.map((item, i) => {
                                    const c = calcItem(item)
                                    return (
                                        <div key={i} style={{ display: 'grid', gridTemplateColumns: '3fr 0.8fr 1.5fr 0.7fr 1.5fr', padding: '5px 9px', background: i % 2 === 0 ? '#FFFFFF' : '#FAFAFA', borderBottom: '1px solid #F8FAFC' }}>
                                            <p style={{ fontSize: '8.5px', fontWeight: 600, color: '#0B1E3F', margin: 0 }}>{item.name || '—'}</p>
                                            <p style={{ fontSize: '8.5px', color: '#64748B', margin: 0, textAlign: 'right' }}>{item.quantity}</p>
                                            <p style={{ fontSize: '8.5px', color: '#64748B', margin: 0, textAlign: 'right' }}>{formatCOP(item.price)}</p>
                                            <p style={{ fontSize: '8.5px', color: '#64748B', margin: 0, textAlign: 'right' }}>{item.tax_rate}%</p>
                                            <p style={{ fontSize: '8.5px', fontWeight: 700, color: '#0B1E3F', margin: 0, textAlign: 'right' }}>{formatCOP(c.total)}</p>
                                        </div>
                                    )
                                })}
                            </div>

                            {/* Totales + Pago */}
                            <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
                                <div style={{ flex: 1 }}>
                                    <div style={{ background: '#F8FAFC', borderRadius: '6px', padding: '9px 11px', border: '1px solid #F1F5F9', marginBottom: '7px' }}>
                                        <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 2px' }}>Medio de pago</p>
                                        <p style={{ fontSize: '10px', fontWeight: 700, color: '#0B1E3F', margin: 0 }}>{paymentLabel}</p>
                                    </div>
                                    {form.observation && (
                                        <div style={{ background: '#F8FAFC', borderRadius: '6px', padding: '9px 11px', border: '1px solid #F1F5F9' }}>
                                            <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 2px' }}>Observación</p>
                                            <p style={{ fontSize: '8.5px', color: '#64748B', margin: 0 }}>{form.observation}</p>
                                        </div>
                                    )}
                                </div>
                                <div style={{ width: '160px' }}>
                                    <div style={{ background: '#F8FAFC', borderRadius: '6px', padding: '10px 12px', border: '1px solid #F1F5F9' }}>
                                        {[{ l: 'Subtotal', v: totals.subtotal }, { l: 'IVA', v: totals.tax }, { l: 'Descuentos', v: 0 }].map((r, i) => (
                                            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                                <span style={{ fontSize: '9px', color: '#64748B' }}>{r.l}</span>
                                                <span style={{ fontSize: '9px', color: '#0B1E3F' }}>{formatCOP(r.v)}</span>
                                            </div>
                                        ))}
                                        <div style={{ height: '1px', background: '#E2E8F0', margin: '7px 0' }} />
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <span style={{ fontSize: '12px', fontWeight: 700, color: '#0B1E3F' }}>Total</span>
                                            <span style={{ fontSize: '12px', fontWeight: 700, color: '#0B1E3F' }}>{formatCOP(totals.total)}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* CUDS */}
                            <div style={{ background: '#F8FAFC', border: '1px solid #F1F5F9', borderRadius: '6px', padding: '7px 11px', marginBottom: '10px' }}>
                                <p style={{ fontSize: '7px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94A3B8', margin: '0 0 2px' }}>CUDS</p>
                                <p style={{ fontSize: '8px', color: '#CBD5E1', margin: 0 }}>Se generará al emitir el documento soporte...</p>
                            </div>

                            {/* Footer */}
                            <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <p style={{ fontSize: '7.5px', color: '#94A3B8', margin: '0 0 1px' }}>Resolución DIAN · Rango: {selectedRange?.prefix || '—'}</p>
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

            {showProductSelector && (
                <ProductSelector onSelect={handleProductSelect} onClose={() => { setShowProductSelector(false); setSelectorIndex(null) }} />
            )}
        </div>
    )
}