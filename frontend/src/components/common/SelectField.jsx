/**
 * Reusable select component with consistent styling.
 *
 * @param {string} name       – input name attribute
 * @param {string} value      – current selected value
 * @param {function} onChange  – change handler
 * @param {Array} options      – array of { value, label } objects
 * @param {string} placeholder – optional placeholder text for empty option
 * @param {string} className   – additional CSS classes
 * @param {object} style       – additional inline styles
 */
export default function SelectField({
  name,
  value,
  onChange,
  options = [],
  placeholder,
  className = '',
  style = {},
  ...rest
}) {
  return (
    <select
      name={name}
      value={value}
      onChange={onChange}
      className={`w-full px-3 py-2 rounded-lg text-sm border focus:outline-none transition-all ${className}`}
      style={{ borderColor: '#E2E8F0', color: '#0B1E3F', background: '#FFFFFF', ...style }}
      onFocus={e => e.target.style.borderColor = '#00D4FF'}
      onBlur={e => e.target.style.borderColor = '#E2E8F0'}
      {...rest}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map(opt => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  )
}
