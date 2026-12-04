import { useRef, useState } from 'react'

export interface Series {
  name: string
  color: string
  values: number[]
}

interface LineChartProps {
  series: Series[]
  labels: string[]
  format: (v: number) => string
  height?: number
  zeroLine?: boolean
}

/** Graphique linéaire SVG avec réticule et info-bulle. Une seule échelle Y. */
export function LineChart({ series, labels, format, height = 220, zeroLine = true }: LineChartProps) {
  const ref = useRef<SVGSVGElement>(null)
  const [hover, setHover] = useState<number | null>(null)
  const W = 640
  const H = height
  const pad = { l: 64, r: 14, t: 12, b: 24 }
  const n = labels.length
  const all = series.flatMap((s) => s.values)
  if (n < 2 || !all.length) return <div className="chart-empty">Les données s&apos;afficheront après quelques mois.</div>
  let min = Math.min(0, ...all)
  let max = Math.max(...all)
  if (max === min) max = min + 1
  const span = max - min
  min -= span * 0.04
  max += span * 0.06
  const x = (i: number) => pad.l + (i / (n - 1)) * (W - pad.l - pad.r)
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b)
  const ticks = 4
  const yTicks = Array.from({ length: ticks + 1 }, (_, i) => min + ((max - min) * i) / ticks)
  const xStep = Math.max(1, Math.ceil(n / 6))

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = ref.current!.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * W
    const i = Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (n - 1))
    setHover(Math.max(0, Math.min(n - 1, i)))
  }

  return (
    <div className="chart">
      {series.length > 1 && (
        <div className="legend">
          {series.map((s) => (
            <span key={s.name}>
              <i style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
      <div className="chart-wrap">
        <svg ref={ref} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img">
          {yTicks.map((t, i) => (
            <g key={i}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="grid" />
              <text x={pad.l - 8} y={y(t) + 4} className="axis" textAnchor="end">
                {format(t)}
              </text>
            </g>
          ))}
          {zeroLine && min < 0 && max > 0 && <line x1={pad.l} x2={W - pad.r} y1={y(0)} y2={y(0)} className="zero" />}
          {labels.map((l, i) =>
            i % xStep === 0 ? (
              <text key={i} x={x(i)} y={H - 6} className="axis" textAnchor="middle">
                {l}
              </text>
            ) : null,
          )}
          {series.map((s) => (
            <path
              key={s.name}
              d={s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} className="crosshair" />
              {series.map((s) => (
                <circle key={s.name} cx={x(hover)} cy={y(s.values[hover])} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
              ))}
            </g>
          )}
        </svg>
        {hover !== null && (
          <div className="tooltip" style={{ left: `${(x(hover) / W) * 100}%` }}>
            <div className="tooltip-title">{labels[hover]}</div>
            {series.map((s) => (
              <div key={s.name} className="tooltip-row">
                <i style={{ background: s.color }} />
                <span>{s.name}</span>
                <b>{format(s.values[hover])}</b>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function Sparkline({ values, width = 90, height = 26 }: { values: number[]; width?: number; height?: number }) {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${((i / (values.length - 1)) * width).toFixed(1)},${(height - 2 - ((v - min) / span) * (height - 4)).toFixed(1)}`).join('')
  const up = values[values.length - 1] >= values[0]
  return (
    <svg width={width} height={height} className="spark" aria-hidden>
      <path d={d} fill="none" stroke={up ? 'var(--good)' : 'var(--bad)'} strokeWidth={1.5} />
    </svg>
  )
}
