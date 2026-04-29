export default function StatusBadge({ status }) {
  const config = {
    validated: { label: 'Validada', bg: '#F0FDF4', color: '#15803D', border: '#86EFAC' },
    draft: { label: 'Borrador', bg: '#F8FAFC', color: '#64748B', border: '#CBD5E1' },
    error: { label: 'Error', bg: '#FEF2F2', color: '#DC2626', border: '#FCA5A5' },
  }

  const c = config[status] || config.draft

  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      <span
        style={{
          fontSize: '10px',
          fontWeight: 600,
          padding: '2px 7px',
          borderRadius: '5px',
          background: c.bg,
          color: c.color,
          border: `1px solid ${c.border}`,
          whiteSpace: 'nowrap',
          lineHeight: '1.4'
        }}
      >
        {c.label}
      </span>
    </div>
  )
}