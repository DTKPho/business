import { INFRA_LEVELS, KIND_INFO, TREND_NAMES } from '../data/catalog'
import { industryNeeds } from '../game/industry'
import { retailNeeds } from '../game/retail'
import { useGame, useStore } from '../game/store'
import { techNeeds } from '../game/tech'
import type { Business, Game, SectorId } from '../game/types'
import { MONTHS } from '../data/catalog'
import { equityValue, groupMonthly, groupValue, netWorth, recent, totalDebt } from '../game/valuation'
import { money, pct } from '../ui/format'
import { LineChart } from './charts'
import { Card, Kpi, Meter } from './ui'

export const shortLabel = (g: Game, turn: number) => {
  if (turn < 0) return 'Départ'
  const m = turn % 12
  return `${MONTHS[m].slice(0, 3)}. ${String(g.startYear + Math.floor(turn / 12)).slice(2)}`
}

function alerts(g: Game): { tone: 'bad' | 'warn'; text: string; biz?: string }[] {
  const out: { tone: 'bad' | 'warn'; text: string; biz?: string }[] = []
  if (g.group.cash < 0) out.push({ tone: 'bad', text: `Trésorerie négative depuis ${g.group.negativeMonths} mois : faillite au 3ᵉ mois !` })
  else if (g.lastReport && g.lastReport.profit < 0 && g.group.cash < -g.lastReport.profit * 3) out.push({ tone: 'warn', text: 'Moins de 3 mois de trésorerie au rythme actuel des pertes.' })
  for (const b of g.businesses) {
    const staff = (role: string) => b.staff[role] ?? 0
    if (b.retail) {
      const n = retailNeeds(b)
      if (b.retail.sites.length === 0) out.push({ tone: 'warn', text: `${b.name} n'a aucun établissement : ouvrez-en un.`, biz: b.id })
      if (staff('crew') < n.crew) out.push({ tone: 'warn', text: `${b.name} manque d'équipiers (${staff('crew')}/${n.crew}).`, biz: b.id })
    }
    if (b.tech) {
      const t = b.tech
      if (!t.devProject && t.features.length < 13) out.push({ tone: 'warn', text: `${t.product} : aucun développement en cours.`, biz: b.id })
      const load = (t.freeUsers + t.paidUsers) / INFRA_LEVELS[t.infraLevel - 1].capacity
      if (load > 0.85) out.push({ tone: load > 1 ? 'bad' : 'warn', text: `${t.product} : infrastructure chargée à ${Math.round(load * 100)} %.`, biz: b.id })
      if (staff('support') < techNeeds(b).support) out.push({ tone: 'warn', text: `${t.product} : support sous-dimensionné.`, biz: b.id })
    }
    if (b.industry) {
      const n = industryNeeds(b)
      if (b.industry.factories.length === 0) out.push({ tone: 'warn', text: `${b.name} : construisez un atelier ou une usine.`, biz: b.id })
      if (staff('workers') < n.workers) out.push({ tone: 'warn', text: `${b.name} manque d'ouvriers (${staff('workers')}/${n.workers}).`, biz: b.id })
    }
    if (b.realestate && b.realestate.properties.length === 0 && b.realestate.projects.length === 0) out.push({ tone: 'warn', text: `${b.name} ne possède encore aucun bien.`, biz: b.id })
  }
  if (g.illegal.suspicion > 60) out.push({ tone: 'bad', text: `Soupçons des autorités très élevés (${Math.round(g.illegal.suspicion)}/100).` })
  return out
}

export function Dashboard() {
  const g = useGame()
  const setView = useStore((s) => s.setView)
  const h = g.netWorthHistory
  const labels = h.map((p) => shortLabel(g, p.turn))
  const m = groupMonthly(g)
  const list = alerts(g)
  const prevYear = h.length > 12 ? h[h.length - 13].netWorth : h[0]?.netWorth
  const yoy = prevYear ? netWorth(g) / prevYear - 1 : 0

  return (
    <div className="page">
      <div className="kpi-row">
        <Kpi label="Valeur nette" value={money(netWorth(g))} sub={h.length > 1 ? `${yoy >= 0 ? '+' : ''}${pct(yoy, 0)} sur 12 mois` : 'Votre score'} tone={yoy >= 0 ? 'good' : 'bad'} help="Fortune perso + votre part du groupe. C'est votre score." />
        <Kpi label={g.group.listed ? 'Capitalisation' : 'Valeur du groupe'} value={money(equityValue(g))} sub={`Dette : ${money(totalDebt(g))}`} help="Trésorerie + valorisation des activités + placements − dettes." />
        <Kpi label="CA du mois" value={money(m.revenue)} sub={`${g.businesses.length} activité(s)`} />
        <Kpi label="Résultat du mois" value={money(m.profit)} tone={m.profit >= 0 ? 'good' : 'bad'} sub={g.lastReport ? `Net après impôts : ${money(g.lastReport.profit)}` : '—'} />
      </div>

      <div className="grid-2">
        <Card title="Évolution de votre fortune">
          <LineChart
            labels={labels}
            format={(v) => money(v)}
            series={[
              { name: 'Valeur nette', color: 'var(--s1)', values: h.map((p) => p.netWorth) },
              { name: 'Fortune perso', color: 'var(--s2)', values: h.map((p) => p.personal) },
            ]}
          />
        </Card>
        <Card title="Chiffre d'affaires et résultat du groupe">
          <LineChart
            labels={labels}
            format={(v) => money(v)}
            series={[
              { name: 'CA', color: 'var(--s1)', values: h.map((p) => p.revenue) },
              { name: 'Résultat net', color: 'var(--s3)', values: h.map((p) => p.profit) },
            ]}
          />
        </Card>
      </div>

      <div className="grid-3">
        <Card title="Vos activités" className="span-2">
          <table className="table">
            <thead>
              <tr>
                <th>Activité</th>
                <th className="r">CA mensuel</th>
                <th className="r">Résultat</th>
                <th className="r">Valorisation</th>
                <th className="r">Poids</th>
              </tr>
            </thead>
            <tbody>
              {g.businesses.map((b: Business) => {
                const r = recent(b, 1)
                const share = b.valuation / Math.max(1, g.businesses.reduce((s, x) => s + x.valuation, 0))
                return (
                  <tr key={b.id} className="clickable" onClick={() => setView({ id: 'business', bizId: b.id })}>
                    <td>
                      {KIND_INFO[b.kind].emoji} {b.name}
                    </td>
                    <td className="r">{money(r.revenue)}</td>
                    <td className={`r ${r.profit >= 0 ? 'pos' : 'neg'}`}>{money(r.profit)}</td>
                    <td className="r">{money(b.valuation)}</td>
                    <td className="r w-meter">
                      <Meter value={share} />
                    </td>
                  </tr>
                )
              })}
              {g.businesses.length === 0 && (
                <tr>
                  <td colSpan={5} className="muted">
                    Aucune activité. Créez-en une !
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <div className="muted small">
            Trésorerie {money(g.group.cash)} · Valeur totale du groupe {money(groupValue(g))}
          </div>
        </Card>
        <Card title="Tendances du marché" help="Les tendances multiplient la demande et les valorisations de chaque secteur. Elles bougent au gré de l'actualité.">
          <div className="trends">
            {(Object.keys(g.trends) as SectorId[]).map((k) => {
              const t = g.trends[k]
              const tone = t.value > 1.08 ? 'good' : t.value < 0.92 ? 'bad' : 'accent'
              return (
                <div key={k} className="trend">
                  <div className="trend-head">
                    <span>{TREND_NAMES[k]}</span>
                    <b className={t.value >= 1 ? 'pos' : 'neg'}>×{t.value.toFixed(2)}</b>
                  </div>
                  <Meter value={t.value - 0.5} max={1.2} tone={tone} />
                </div>
              )
            })}
            <div className="muted small">Taux directeur : {g.baseRate.toFixed(2)} %</div>
          </div>
        </Card>
      </div>

      <div className="grid-2">
        <Card title="Points d'attention">
          {list.length === 0 ? (
            <p className="muted">Tout roule. Accélérez !</p>
          ) : (
            <ul className="alerts">
              {list.map((a, i) => (
                <li key={i} className={`alert ${a.tone} ${a.biz ? 'clickable' : ''}`} onClick={() => a.biz && setView({ id: 'business', bizId: a.biz })}>
                  {a.tone === 'bad' ? '⛔' : '⚠️'} {a.text}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Dernières nouvelles" actions={<button className="link" onClick={() => setView({ id: 'journal' })}>Tout voir</button>}>
          <ul className="log-list">
            {g.log.slice(0, 7).map((l, i) => (
              <li key={i} className={`log-${l.kind}`}>
                <span className="log-date">{shortLabel(g, l.turn)}</span> {l.text}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
