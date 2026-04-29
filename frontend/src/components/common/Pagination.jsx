import { ChevronLeft, ChevronRight } from 'lucide-react'

/**
 * Reusable pagination component.
 *
 * @param {number} page        – current page (1-indexed)
 * @param {number} totalPages  – total number of pages
 * @param {number} totalItems  – total number of filtered items
 * @param {number} pageSize    – items per page
 * @param {function} onPageChange – callback to change page
 * @param {string} itemLabel   – label for items (e.g. "clientes", "productos")
 */
export default function Pagination({ page, totalPages, totalItems, pageSize, onPageChange, itemLabel = 'registros' }) {
  if (totalPages <= 1) return null

  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, totalItems)

  return (
    <div className="flex items-center justify-between mt-5">
      <p className="text-xs" style={{ color: '#94A3B8' }}>
        {from}–{to} de {totalItems} {itemLabel}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            color: page === 1 ? '#CBD5E1' : '#0B1E3F',
            cursor: page === 1 ? 'not-allowed' : 'pointer'
          }}
        >
          <ChevronLeft size={14} />
        </button>

        {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
          <button
            key={n}
            onClick={() => onPageChange(n)}
            className="w-7 h-7 rounded-lg text-xs font-semibold transition-all"
            style={{
              background: page === n ? '#0B1E3F' : '#FFFFFF',
              color: page === n ? '#00D4FF' : '#64748B',
              border: '1px solid #E2E8F0',
              cursor: 'pointer'
            }}
          >
            {n}
          </button>
        ))}

        <button
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            color: page === totalPages ? '#CBD5E1' : '#0B1E3F',
            cursor: page === totalPages ? 'not-allowed' : 'pointer'
          }}
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  )
}
