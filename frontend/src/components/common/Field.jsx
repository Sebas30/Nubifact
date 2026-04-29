import React from 'react'

const Field = ({ 
  label, 
  name, 
  type = 'text', 
  placeholder, 
  value, 
  onChange, 
  required, 
  disabled, 
  icon: Icon,
  children 
}) => {
  return (
    <div>
      {label && (
        <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: '#64748B' }}>
          {label}{required && <span style={{ color: '#EF4444' }}> *</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#94A3B8' }}>
            <Icon size={16} />
          </div>
        )}
        {children ? (
          children
        ) : (
          <input
            type={type}
            name={name}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            disabled={disabled}
            className={`w-full py-2 rounded-lg text-sm border focus:outline-none transition-all ${Icon ? 'pl-9 pr-3' : 'px-3'}`}
            style={{
              borderColor: '#E2E8F0', 
              color: disabled ? '#94A3B8' : '#0B1E3F',
              background: disabled ? '#F8FAFC' : '#FFFFFF',
              cursor: disabled ? 'not-allowed' : 'text'
            }}
            onFocus={e => { if (!disabled) e.target.style.borderColor = '#00D4FF' }}
            onBlur={e => e.target.style.borderColor = '#E2E8F0'}
          />
        )}
      </div>
    </div>
  )
}

export default Field
