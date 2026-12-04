import { useState } from 'react'
import { KIND_INFO, KIND_ROLES, ROLES } from '../../data/catalog'
import { bankNeeds, fundNeeds } from '../../game/finance'
import { setStaff } from '../../game/group'
import { industryNeeds } from '../../game/industry'
import { salaryMult } from '../../game/modifiers'
import { realEstateNeeds } from '../../game/realestate'
import { retailNeeds } from '../../game/retail'
import { useGame, useStore } from '../../game/store'
import { techNeeds } from '../../game/tech'
import type { Business, Game } from '../../game/types'
import { log } from '../../game/util'
import { growth, recent } from '../../game/valuation'
import { money, pct } from '../../ui/format'
import { LineChart } from '../charts'
import { shortLabel } from '../Dashboard'
import { Btn, Card, Kpi, Stepper } from '../ui'
import { BankView, FundView } from './FinanceViews'
import { IndustryView } from './IndustryView'
import { RealEstateView } from './RealEstateView'
import { RetailView } from './RetailView'
import { TechView } from './TechView'

export function needsFor(b: Business): Record<string, number> {
  switch (b.kind) {
    case 'retail':
      return retailNeeds(b)
    case 'tech':
      return techNeeds(b)
    case 'industry':
      return industryNeeds(b)
    case 'realestate':
      return realEstateNeeds(b)
    case 'bank':
      return bankNeeds(b)
    case 'fund':
      return fundNeeds(b)
  }
}

function StaffCard({ b }: { b: Business }) {
  const g = useGame()
  const run = useStore((s) => s.run)
  const needs = needsFor(b)
  const mult = salaryMult(g)
  const total = Object.entries(b.staff).reduce((s, [r, n]) => s + n * ROLES[r].salary * mult, 0)
  return (
    <Card title="Personnel" help="Recruter coûte un demi-mois de salaire, licencier un mois et demi. Le besoin affiché est l'effectif conseillé pour tourner à plein régime.">
      {KIND_ROLES[b.kind].map((role) => {
        const r = ROLES[role]
        const n = b.staff[role] ?? 0
        const need = needs[role]
        return (
          <div className="staff-row" key={role}>
            <div>
              <div className="staff-name">{r.name}</div>
              <div className="muted small">
                {money(r.salary * mult)}/mois chacun · {r.help}
              </div>
            </div>
            <div className="staff-ctrl">
              {need !== undefined && (
                <span className={`badge ${n >= need ? 'good' : 'warn'}`}>
                  {n}/{need}
                </span>
              )}
              <Stepper value={n} need={need} onChange={(v) => run((x) => setStaff(x, b.id, role, v))} />
            </div>
          </div>
        )
      })}
      <div className="muted small">Masse salariale : {money(total)}/mois</div>
    </Card>
  )
}

function sellBusiness(g: Game, id: string) {
  const b = g.businesses.find((x) => x.id === id)
  if (!b) return
  const price = b.valuation * 0.75
  g.group.cash += price
  g.businesses = g.businesses.filter((x) => x.id !== id)
  log(g, 'info', `${b.name} cédé en urgence pour ${money(price)} (décote de 25 %).`)
}

export function BusinessScreen({ bizId }: { bizId: string }) {
  const g = useGame()
  const run = useStore((s) => s.run)
  const setView = useStore((s) => s.setView)
  const ask = useStore((s) => s.ask)
  const [renaming, setRenaming] = useState<string | null>(null)
  const b = g.businesses.find((x) => x.id === bizId)
  if (!b) return <div className="page muted">Cette activité n&apos;existe plus.</div>
  const r = recent(b, 1)
  const h = b.history.slice(-36)
  const labels = h.map((p) => shortLabel(g, p.turn))

  const saveName = () => {
    const name = renaming?.trim()
    if (name) run((x) => void (x.businesses.find((y) => y.id === b.id)!.name = name))
    setRenaming(null)
  }

  return (
    <div className="page">
      <div className="page-head">
        {renaming !== null ? (
          <div className="inline">
            <input autoFocus value={renaming} onChange={(e) => setRenaming(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveName()} />
            <Btn small kind="primary" onClick={saveName}>
              OK
            </Btn>
          </div>
        ) : (
          <h1>
            {KIND_INFO[b.kind].emoji} {b.name} <span className="muted small">{KIND_INFO[b.kind].name}</span>
          </h1>
        )}
        <div className="head-actions">
          <Btn small kind="ghost" onClick={() => setRenaming(b.name)}>
            Renommer
          </Btn>
          <Btn
            small
            kind="danger"
            onClick={() =>
              ask(`Céder ${b.name} pour ${money(b.valuation * 0.75)} ? (décote de 25 % pour vente rapide)`, () => {
                run((x) => sellBusiness(x, b.id))
                setView({ id: 'dashboard' })
              })
            }
          >
            Céder l&apos;activité
          </Btn>
        </div>
      </div>
      <div className="kpi-row">
        <Kpi label="CA du mois" value={money(r.revenue)} sub={`Croissance trimestrielle ${pct(growth(b), 0)}`} tone={growth(b) >= 0 ? 'good' : 'bad'} />
        <Kpi label="Résultat du mois" value={money(r.profit)} tone={r.profit >= 0 ? 'good' : 'bad'} sub={r.revenue > 0 ? `Marge ${pct(r.profit / r.revenue, 0)}` : '—'} />
        <Kpi label="Valorisation" value={money(b.valuation)} help="Estimation de ce que vaut l'activité (multiples de CA/bénéfice ou valeur des actifs)." />
        <Kpi label="Effectif" value={Object.values(b.staff).reduce((s, n) => s + n, 0)} sub={`Créée en ${shortLabel(g, b.foundedTurn)}`} />
      </div>
      <div className="grid-2">
        <Card title="Historique (36 derniers mois)">
          <LineChart
            labels={labels}
            format={(v) => money(v)}
            series={[
              { name: 'CA', color: 'var(--s1)', values: h.map((p) => p.revenue) },
              { name: 'Résultat', color: 'var(--s3)', values: h.map((p) => p.profit) },
            ]}
          />
        </Card>
        <StaffCard b={b} />
      </div>
      {b.kind === 'retail' && <RetailView b={b} />}
      {b.kind === 'tech' && <TechView b={b} />}
      {b.kind === 'industry' && <IndustryView b={b} />}
      {b.kind === 'realestate' && <RealEstateView b={b} />}
      {b.kind === 'bank' && <BankView b={b} />}
      {b.kind === 'fund' && <FundView b={b} />}
    </div>
  )
}

/** Helper : applique une mutation sur l'activité courante. */
export function useBizRun(bizId: string) {
  const run = useStore((s) => s.run)
  return (fn: (g: Game, b: Business) => string | void) =>
    run((g) => {
      const b = g.businesses.find((x) => x.id === bizId)
      if (!b) return 'Activité introuvable.'
      return fn(g, b)
    })
}
