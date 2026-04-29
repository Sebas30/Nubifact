import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export default function PageHeader({ title, subtitle, action, onAction, actionIcon: Icon, backPath }) {
  const navigate = useNavigate()

  return (
    <div className="flex items-start justify-between mb-8">
      <div className="flex items-start gap-3">
        {backPath && (
          <button
            onClick={() => navigate(backPath)}
            className="mt-1 p-1.5 rounded-lg transition-all"
            style={{ background: 'transparent', border: '1px solid #E2E8F0', cursor: 'pointer', color: '#94A3B8' }}
            onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <ArrowLeft size={15} />
          </button>
        )}
        <div>
          <h1 className="text-2xl font-bold" style={{ color: '#0B1E3F' }}>{title}</h1>
          {subtitle && <p className="text-sm mt-1" style={{ color: '#94A3B8' }}>{subtitle}</p>}
        </div>
      </div>
      {action && (
        <button
          onClick={onAction}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
          style={{ background: '#FFFFFF', color: '#0B1E3F', border: '1px solid #E2E8F0', cursor: 'pointer' }}
          onMouseEnter={e => {
            e.currentTarget.style.background = '#00D4FF'
            e.currentTarget.style.borderColor = '#00D4FF'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = '#FFFFFF'
            e.currentTarget.style.borderColor = '#E2E8F0'
          }}
        >
          {Icon && <Icon size={15} />}
          {action}
        </button>
      )}
    </div>
  )
}