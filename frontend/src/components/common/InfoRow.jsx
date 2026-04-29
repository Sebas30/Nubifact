/**
 * Reusable info row for document previews (label: value pairs)
 */
export default function InfoRow({ label, value }) {
  if (!value) return null
  return (
    <div style={{ display: 'flex', gap: '6px', marginBottom: '2px' }}>
      <span style={{ fontSize: '9px', fontWeight: 600, color: '#94A3B8', minWidth: '44px' }}>{label}:</span>
      <span style={{ fontSize: '9px', color: '#64748B' }}>{value}</span>
    </div>
  )
}
