export function money(v: number, opts: { sign?: boolean; precise?: boolean } = {}): string {
  const sign = opts.sign && v > 0 ? '+' : ''
  const a = Math.abs(v)
  const neg = v < 0 ? '−' : ''
  let s: string
  if (a >= 1e9) s = `${(a / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} Md€`
  else if (a >= 1e6) s = `${(a / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} M€`
  else if (a >= 1e4 && !opts.precise) s = `${(a / 1e3).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} k€`
  else s = `${Math.round(a).toLocaleString('fr-FR')} €`
  return `${sign}${neg}${s}`
}

export const num = (v: number, digits = 0) => v.toLocaleString('fr-FR', { maximumFractionDigits: digits })
export const pct = (v: number, digits = 1) => `${(v * 100).toLocaleString('fr-FR', { maximumFractionDigits: digits })} %`
export const stars = (v: number) => `${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} ★`
