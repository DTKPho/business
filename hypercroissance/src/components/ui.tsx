import { useState, type ReactNode } from 'react'

export function Card({ title, children, actions, className = '', help }: { title?: ReactNode; children: ReactNode; actions?: ReactNode; className?: string; help?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="card-head">
          <h3>
            {title}
            {help && <Info text={help} />}
          </h3>
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

export function Kpi({ label, value, sub, tone, help }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'good' | 'bad' | 'neutral'; help?: string }) {
  return (
    <div className="kpi">
      <div className="kpi-label">
        {label}
        {help && <Info text={help} />}
      </div>
      <div className="kpi-value">{value}</div>
      {sub !== undefined && <div className={`kpi-sub ${tone ?? ''}`}>{sub}</div>}
    </div>
  )
}

export function Info({ text }: { text: string }) {
  return (
    <span className="info" tabIndex={0} aria-label={text}>
      ?<span className="info-bubble">{text}</span>
    </span>
  )
}

export function Btn({ children, onClick, kind = 'default', disabled, title, small }: { children: ReactNode; onClick?: () => void; kind?: 'default' | 'primary' | 'danger' | 'ghost'; disabled?: boolean; title?: string; small?: boolean }) {
  return (
    <button className={`btn btn-${kind} ${small ? 'btn-sm' : ''}`} onClick={onClick} disabled={disabled} title={title}>
      {children}
    </button>
  )
}

export function Stepper({ value, onChange, min = 0, max = 100_000, step = 1, need }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; need?: number }) {
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    if (draft !== null) {
      const v = Number(draft.replace(/\s/g, '').replace(',', '.'))
      if (!Number.isNaN(v)) onChange(Math.max(min, Math.min(max, v)))
      setDraft(null)
    }
  }
  return (
    <div className="stepper">
      <button onClick={() => onChange(Math.max(min, value - step))} aria-label="moins">−</button>
      <input
        value={draft ?? String(value)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
      />
      <button onClick={() => onChange(Math.min(max, value + step))} aria-label="plus">+</button>
      {need !== undefined && need !== value && (
        <button className="stepper-need" onClick={() => onChange(need)} title="Ajuster au besoin">
          → {need}
        </button>
      )}
    </div>
  )
}

export function MoneyInput({ value, onChange, placeholder }: { value: number; onChange: (v: number) => void; placeholder?: string }) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <input
      className="money-input"
      placeholder={placeholder}
      value={draft ?? (value ? value.toLocaleString('fr-FR') : '')}
      onChange={(e) => {
        setDraft(e.target.value)
        const v = Number(e.target.value.replace(/[\s  ]/g, '').replace(',', '.'))
        if (!Number.isNaN(v)) onChange(v)
      }}
      onBlur={() => setDraft(null)}
    />
  )
}

export function Slider({ value, onChange, min, max, step, format }: { value: number; onChange: (v: number) => void; min: number; max: number; step: number; format: (v: number) => string }) {
  return (
    <div className="slider">
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <span className="slider-value">{format(value)}</span>
    </div>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-track" />
      <span>{label}</span>
    </label>
  )
}

export function Meter({ value, max = 1, tone = 'accent', label }: { value: number; max?: number; tone?: 'accent' | 'good' | 'warn' | 'bad'; label?: string }) {
  const p = Math.max(0, Math.min(1, value / max))
  return (
    <div className="meter" title={label}>
      <div className={`meter-fill tone-${tone}`} style={{ width: `${p * 100}%` }} />
    </div>
  )
}

export function Row({ label, children, help }: { label: ReactNode; children: ReactNode; help?: string }) {
  return (
    <div className="row">
      <div className="row-label">
        {label}
        {help && <Info text={help} />}
      </div>
      <div className="row-value">{children}</div>
    </div>
  )
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={t.id === value} className={t.id === value ? 'active' : ''} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  )
}

export const Delta = ({ v, fmt }: { v: number; fmt: (x: number) => string }) => (
  <span className={v > 0 ? 'pos' : v < 0 ? 'neg' : ''}>
    {v > 0 ? '▲ ' : v < 0 ? '▼ ' : ''}
    {fmt(Math.abs(v))}
  </span>
)
