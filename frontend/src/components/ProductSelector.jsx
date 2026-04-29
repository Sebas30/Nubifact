import { formatCOP } from '../utils/formatters'
import { useState, useEffect, useRef } from 'react'
import { Search, Package, Wrench, X } from 'lucide-react'
import api from '../services/api'

export default function ProductSelector({ onSelect, onClose }) {
    const [search, setSearch] = useState('')
    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(false)
    const inputRef = useRef(null)

    useEffect(() => {
        inputRef.current?.focus()
        fetchProducts('')
    }, [])

    useEffect(() => {
        const timer = setTimeout(() => fetchProducts(search), 250)
        return () => clearTimeout(timer)
    }, [search])

    const fetchProducts = async (q) => {
        setLoading(true)
        try {
            const res = await api.get(`/api/products/?search=${q}`)
            setProducts(res.data)
        } catch {
            setProducts([])
        } finally {
            setLoading(false)
        }
    }

    const handleSelect = (product) => {
        onSelect({
            code_reference: product.code || `PROD-${product.id}`,
            name: product.name,
            quantity: 1,
            price: product.price,
            discount: 0,
            discount_rate: 0,
            tax_rate: String(product.tax_rate.toFixed(2)),
            unit_measure_id: 70,
            standard_code_id: 1,
            is_excluded: 0,
            tribute_id: 1,
            withholding_taxes: [],
            product_id: product.id,
            available_stock: product.is_service ? null : product.stock
        })
        onClose()
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-6"
            style={{ background: 'rgba(11,30,63,0.5)' }}
            onClick={e => { if (e.target === e.currentTarget) onClose() }}
        >
            <div
                className="rounded-2xl overflow-hidden"
                style={{ background: '#FFFFFF', maxWidth: '520px', width: '100%', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 flex-shrink-0"
                    style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <div>
                        <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>Seleccionar producto</p>
                        <p className="text-xs" style={{ color: '#94A3B8' }}>Elige un producto del inventario</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                        style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                        <X size={15} />
                    </button>
                </div>

                {/* Buscador */}
                <div className="px-5 py-3 flex-shrink-0" style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <div className="relative">
                        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#CBD5E1' }} />
                        <input
                            ref={inputRef}
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Buscar por nombre o código..."
                            className="w-full pl-10 pr-4 py-2 rounded-lg text-sm border focus:outline-none transition-all"
                            style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF' }}
                            onFocus={e => e.target.style.borderColor = '#00D4FF'}
                            onBlur={e => e.target.style.borderColor = '#E2E8F0'}
                        />
                    </div>
                </div>

                {/* Lista */}
                <div style={{ overflowY: 'auto', flex: 1 }}>
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <p className="text-sm" style={{ color: '#94A3B8' }}>Buscando...</p>
                        </div>
                    ) : products.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12">
                            <Package size={24} style={{ color: '#CBD5E1', marginBottom: '8px' }} />
                            <p className="text-sm" style={{ color: '#94A3B8' }}>
                                {search ? 'Sin resultados' : 'No hay productos en el inventario'}
                            </p>
                        </div>
                    ) : (
                        products.map((product, i) => {
                            const isOutOfStock = !product.is_service && product.stock <= 0
                            return (
                            <button
                                key={product.id}
                                onClick={() => !isOutOfStock && handleSelect(product)}
                                className="w-full flex items-center gap-4 px-5 py-3.5 text-left transition-all"
                                style={{
                                    background: '#FFFFFF',
                                    border: 'none',
                                    borderBottom: i < products.length - 1 ? '1px solid #F8FAFC' : 'none',
                                    cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                                    opacity: isOutOfStock ? 0.5 : 1
                                }}
                                onMouseEnter={e => { if (!isOutOfStock) e.currentTarget.style.background = '#F8FAFC' }}
                                onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}
                                disabled={isOutOfStock}
                            >
                                <div
                                    className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                                    style={{ background: product.is_service ? '#F0F9FF' : '#F0FDF4' }}
                                >
                                    {product.is_service
                                        ? <Wrench size={15} style={{ color: '#0284C7' }} />
                                        : <Package size={15} style={{ color: isOutOfStock ? '#EF4444' : '#16A34A' }} />
                                    }
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate" style={{ color: '#0B1E3F' }}>{product.name}</p>
                                    <div className="flex items-center gap-2 mt-0.5">
                                        {product.code && (
                                            <span className="text-xs" style={{ color: '#94A3B8' }}>{product.code}</span>
                                        )}
                                        {product.category && (
                                            <span className="text-xs px-1.5 py-0.5 rounded"
                                                style={{ background: '#F1F5F9', color: '#64748B' }}>
                                                {product.category}
                                            </span>
                                        )}
                                        {isOutOfStock && (
                                            <span className="text-xs px-1.5 py-0.5 rounded font-semibold"
                                                style={{ background: '#FEF2F2', color: '#EF4444' }}>
                                                Sin stock
                                            </span>
                                        )}
                                        {!product.is_service && !isOutOfStock && product.stock_min > 0 && product.stock <= product.stock_min && (
                                            <span className="text-xs px-1.5 py-0.5 rounded"
                                                style={{ background: '#FEF9EC', color: '#B45309' }}>
                                                Stock bajo
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div className="text-right flex-shrink-0">
                                    <p className="text-sm font-bold" style={{ color: '#0B1E3F' }}>{formatCOP(product.price)}</p>
                                    <p className="text-xs" style={{ color: '#94A3B8' }}>
                                        {product.is_service ? `IVA ${product.tax_rate}%` : `Stock: ${product.stock} · IVA ${product.tax_rate}%`}
                                    </p>
                                </div>
                            </button>
                            )
                        })
                    )}
                </div>
            </div>
        </div>
    )
}