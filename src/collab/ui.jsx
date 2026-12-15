import React from 'react'

// Same 1.45-stroke icon language as the shop and members area
const paths = {
  arrow: 'M3 12h18M14 5l7 7-7 7',
  back: 'M21 12H3M10 5l-7 7 7 7',
  check: 'M3 12l6 6L21 5',
  close: 'M4 4l16 16M4 20 20 4',
  upload: 'M12 16V3M6 9l6-6 6 6M3 16v5h18v-5',
  download: 'M12 2v14M6 10l6 6 6-6M3 16v5h18v-5',
  edit: 'M4 20h4L20 8l-4-4L4 16v4z',
  copy: 'M8 8h13v13H8zM4 16H2V2h14v2',
  share: 'M12 15V2M7 7l5-5 5 5M4 12v9h16v-9',
  key: 'M14 10a4 4 0 1 0-1.2 2.8L21 21M17 17l2-2M15 19l2-2',
  refresh: 'M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5',
  star: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
}

export function Icon({ name, size }) {
  return (
    <svg className={'icon icon-' + name} viewBox="0 0 24 24" aria-hidden="true" width={size} height={size}
      stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={paths[name]} />
    </svg>
  )
}

export function Wordmark() {
  return (
    <a className="wordmark" href="/" aria-label="her.exe home">
      <span className="wm-her">her</span>
      <span className="wm-exe">.exe</span>
      <span className="wm-cursor" />
    </a>
  )
}

/** Fills from the bottom on hover. It never moves or glows. */
export function Btn({ tone = 'hot', icon, leading, loading, children, className = '', ...rest }) {
  return (
    <button className={`btn btn-${tone}${loading ? ' is-loading' : ''} ${className}`} disabled={loading || rest.disabled} {...rest}>
      {leading && <Icon name={leading} />}
      <span className="btn-label">{children}</span>
      {icon && <Icon name={icon} />}
      {loading && (
        <span className="btn-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      )}
    </button>
  )
}

export function PreviewBadge() {
  return (
    <span className="preview-badge" title="Nothing is sent anywhere. RSVPs stay in this browser.">
      Preview mode
    </span>
  )
}

export function Field({ label, hint, error, children, count }) {
  return (
    <label className={'field' + (error ? ' has-error' : '')}>
      <span className="field-label">
        {label}
        {count}
      </span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

export function Counter({ value, max }) {
  const left = max - value.length
  return <span className={'counter' + (left < 15 ? ' low' : '')}>{left}</span>
}

/** Big tappable radio cards. */
export function Choices({ name, options, value, onChange, columns = 2 }) {
  return (
    <div className="choices" role="radiogroup" style={{ '--cols': columns }}>
      {options.map((o) => (
        <label key={o.id} className={'choice' + (value === o.id ? ' on' : '')}>
          <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} />
          <span className="choice-box" aria-hidden="true">
            <Icon name="check" />
          </span>
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  )
}

export function Check({ checked, onChange, children, required }) {
  return (
    <label className={'check' + (checked ? ' on' : '')}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} required={required} />
      <span className="check-box" aria-hidden="true">
        <Icon name="check" />
      </span>
      <span className="check-text">{children}</span>
    </label>
  )
}

/** Yes / No pair for the door check. */
export function YesNo({ name, value, onChange, children }) {
  return (
    <fieldset className="yesno">
      <legend>{children}</legend>
      <div className="yesno-pair">
        {[
          [true, 'Yes'],
          [false, 'No'],
        ].map(([v, label]) => (
          <label key={label} className={'yesno-opt' + (value === v ? ' on' : '')}>
            <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
