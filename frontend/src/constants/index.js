/**
 * Backend base URL — single source of truth
 */
export const BACKEND = 'http://localhost:8000'

/**
 * Payment method codes used across invoices, credit notes, and support documents (DIAN)
 */
export const PAYMENT_METHODS = {
  '10': 'Efectivo',
  '42': 'Transferencia bancaria',
  '20': 'Cheque',
  '48': 'Tarjeta crédito',
  '49': 'Tarjeta débito',
}

/**
 * Payment methods as an array for <select> rendering
 */
export const PAYMENT_METHOD_OPTIONS = Object.entries(PAYMENT_METHODS).map(
  ([code, label]) => ({ code, label })
)

/**
 * Internal payment method options (used in Payments module)
 */
export const INTERNAL_PAYMENT_METHODS = [
  { value: 'cash', label: 'Efectivo' },
  { value: 'transfer', label: 'Transferencia bancaria' },
  { value: 'check', label: 'Cheque' },
  { value: 'credit_card', label: 'Tarjeta crédito' },
  { value: 'debit_card', label: 'Tarjeta débito' },
  { value: 'wompi', label: 'Wompi' },
]

/**
 * Tax rates available in Colombia (DIAN)
 */
export const TAX_RATES = [
  { value: '0.00', label: '0%' },
  { value: '5.00', label: '5%' },
  { value: '19.00', label: '19%' },
]

/**
 * Tax rates for inventory (numeric values)
 */
export const TAX_RATES_NUMERIC = [
  { value: 0, label: '0%' },
  { value: 5, label: '5%' },
  { value: 19, label: '19%' },
]

/**
 * Legal organization types (DIAN)
 */
export const LEGAL_ORGANIZATIONS = [
  { value: '1', label: 'Persona jurídica 2' },
  { value: '2', label: 'Persona natural' },
]

/**
 * Document types for DIAN numbering ranges
 */
export const DIAN_DOCUMENT_TYPES = [
  { value: '01', label: '01 — Factura de venta' },
  { value: '02', label: '02 — Factura de exportación' },
  { value: '03', label: '03 — Factura por contingencia' },
  { value: '91', label: '91 — Nota crédito' },
  { value: '92', label: '92 — Nota débito' },
]

/**
 * Units of measure for inventory
 */
export const UNITS_OF_MEASURE = [
  'Unidad', 'Caja', 'Kg', 'Litro', 'Metro', 'Par', 'Paquete', 'Hora',
]

/**
 * Correction concepts for credit notes (DIAN)
 */
export const CORRECTION_CONCEPTS = [
  { code: 1, label: 'Devolución parcial de bienes y/o no prestación parcial del servicio' },
  { code: 2, label: 'Anulación de factura electrónica' },
  { code: 3, label: 'Rebaja o descuento parcial' },
  { code: 4, label: 'Ajuste de precio' },
  { code: 5, label: 'Otros' },
]

/**
 * User roles and their configuration
 */
export const ROLES = [
  { value: 'admin', label: 'Administrador' },
  { value: 'contador', label: 'Contador' },
  { value: 'vendedor', label: 'Vendedor' },
]

/**
 * Empty item template for invoices
 */
export const EMPTY_ITEM = {
  code_reference: '', name: '', quantity: 1, price: 0,
  discount: 0, discount_rate: 0, tax_rate: '19.00',
  unit_measure_id: 70, standard_code_id: 1, is_excluded: 0,
  tribute_id: 1, withholding_taxes: []
}

/**
 * Empty item template for support documents (default excluded, 0% tax)
 */
export const EMPTY_SUPPORT_DOC_ITEM = {
  code_reference: '', name: '', quantity: 1, price: 0,
  discount: 0, discount_rate: 0, tax_rate: '0.00',
  unit_measure_id: 70, standard_code_id: 1, is_excluded: 1,
  tribute_id: 1, withholding_taxes: []
}

/**
 * Calculate subtotal, tax, and total for a single item
 */
export const calcItem = (item) => {
  const subtotal = (parseFloat(item.price) || 0) * (parseFloat(item.quantity) || 1) * (1 - (parseFloat(item.discount_rate) || 0) / 100)
  const tax = subtotal * ((parseFloat(item.tax_rate) || 0) / 100)
  return { subtotal, tax, total: subtotal + tax }
}

/**
 * Calculate totals for a list of items
 */
export const calcTotals = (items) =>
  items.reduce((acc, item) => {
    const c = calcItem(item)
    return { subtotal: acc.subtotal + c.subtotal, tax: acc.tax + c.tax, total: acc.total + c.total }
  }, { subtotal: 0, tax: 0, total: 0 })
