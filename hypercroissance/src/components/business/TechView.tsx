import { FEATURES, INFRA_LEVELS } from '../../data/catalog'
import { devCapacity, downgradeInfra, hasFeature, marketSize, startFeature, upgradeInfra } from '../../game/tech'
import { useGame } from '../../game/store'
import type { Business } from '../../game/types'
import { money, num, pct } from '../../ui/format'
import { Btn, Card, Kpi, Meter, MoneyInput, Row, Slider, Toggle } from '../ui'
import { useBizRun } from './BusinessScreen'

export function TechView({ b }: { b: Business }) {
  const g = useGame()
  const t = b.tech!
  const act = useBizRun(b.id)
  const infra = INFRA_LEVELS[t.infraLevel - 1]
  const next = INFRA_LEVELS[t.infraLevel]
  const users = t.freeUsers + t.paidUsers
  const load = users / infra.capacity
  const mrr = t.paidUsers * t.price + t.enterpriseClients * t.enterprisePrice
  const cap = devCapacity(g, b)
  const project = t.devProject ? FEATURES.find((f) => f.id === t.devProject!.featureId) : null
  return (
    <>
      <div className="kpi-row">
        <Kpi label="Abonnés payants" value={num(t.paidUsers)} sub={`${num(t.freeUsers)} gratuits`} />
        <Kpi label="MRR" value={money(mrr)} sub={`ARR ${money(mrr * 12)}`} help="Revenu mensuel récurrent (abonnements)." />
        <Kpi label="Churn mensuel" value={pct(t.lastChurn)} tone={t.lastChurn < 0.03 ? 'good' : 'bad'} sub={`${num(t.lastSignups)} inscrits ce mois`} help="Part des abonnés payants qui résilient chaque mois." />
        <Kpi label="Clients Entreprise" value={num(t.enterpriseClients)} sub={hasFeature(b, 'sso') ? `${money(t.enterprisePrice)}/mois` : 'Nécessite « SSO »'} />
      </div>
      <div className="grid-2">
        <Card title="Produit & développement" help="Chaque dev (vous inclus) produit 1 mois-dev par mois, moins la dette technique. Le temps de refactoring réduit la dette.">
          <Row label="Qualité produit">
            <div className="inline">
              <b>{Math.round(t.quality)}/100</b>
              <Meter value={t.quality} max={100} tone={t.quality > 70 ? 'good' : t.quality < 35 ? 'bad' : 'warn'} />
            </div>
          </Row>
          <Row label="Dette technique" help="Ralentit le développement et provoque des pannes.">
            <div className="inline">
              <b>{Math.round(t.techDebt)}/100</b>
              <Meter value={t.techDebt} max={100} tone={t.techDebt > 60 ? 'bad' : t.techDebt > 35 ? 'warn' : 'good'} />
            </div>
          </Row>
          <Row label="Capacité de dev">{cap.toFixed(1)} mois-dev / mois</Row>
          <Row label="Temps consacré au refactoring">
            <Slider value={t.refactorShare} min={0} max={0.5} step={0.05} onChange={(v) => act((_, x) => void (x.tech!.refactorShare = v))} format={(v) => pct(v, 0)} />
          </Row>
          <Row label="En cours">
            {project ? (
              <div className="grow">
                <b>{project.name}</b>
                <Meter value={t.devProject!.progress} max={project.cost} />
                <span className="muted small">
                  {t.devProject!.progress.toFixed(1)} / {project.cost} mois-dev · fin estimée dans {Math.ceil((project.cost - t.devProject!.progress) / Math.max(0.1, cap * (1 - t.refactorShare)))} mois
                </span>
              </div>
            ) : (
              <span className="muted">Aucun projet — choisissez une feature ci-dessous.</span>
            )}
          </Row>
        </Card>
        <Card title="Offre & acquisition">
          <Row label="Freemium" help="Plan gratuit : beaucoup d'inscrits, dont une petite partie passe payante chaque mois. Sans freemium : essai puis conversion directe.">
            <Toggle checked={t.freemium} onChange={(v) => act((_, x) => void (x.tech!.freemium = v))} label={t.freemium ? 'Plan gratuit actif' : 'Pas de plan gratuit'} />
          </Row>
          <Row label="Prix plan Pro">
            <Slider value={t.price} min={5} max={149} step={1} onChange={(v) => act((_, x) => void (x.tech!.price = v))} format={(v) => `${v} €/mois`} />
          </Row>
          <Row label="Prix plan Entreprise">
            <Slider value={t.enterprisePrice} min={300} max={6000} step={100} onChange={(v) => act((_, x) => void (x.tech!.enterprisePrice = v))} format={(v) => `${num(v)} €/mois`} />
          </Row>
          <Row label="Budget acquisition / mois" help="Publicité, SEO, salons… Le coût d'acquisition augmente quand le marché sature.">
            <MoneyInput value={t.marketing} onChange={(v) => act((_, x) => void (x.tech!.marketing = Math.max(0, v)))} />
          </Row>
          <Row label="Part de marché">
            <div className="inline">
              <span>{pct(users / marketSize(g, b))}</span>
              <Meter value={users / marketSize(g, b)} />
            </div>
          </Row>
          <Row label="Infrastructure" help="Si la charge dépasse 100 %, les pannes explosent.">
            <div className="grow">
              <div className="inline">
                <b>{infra.name}</b>
                <span className="muted small">{money(infra.cost)}/mois</span>
              </div>
              <Meter value={load} max={1} tone={load > 1 ? 'bad' : load > 0.8 ? 'warn' : 'good'} />
              <span className="muted small">
                Charge {pct(load, 0)} ({num(users)} / {num(infra.capacity)} utilisateurs){t.outage ? ' · ⚠️ panne ce mois' : ''}
              </span>
              <div className="inline">
                {next && (
                  <Btn small onClick={() => act((gg, x) => upgradeInfra(gg, x))}>
                    Migrer vers « {next.name} » ({money(next.upgrade)})
                  </Btn>
                )}
                {t.infraLevel > 1 && (
                  <Btn small kind="ghost" onClick={() => act((_, x) => downgradeInfra(x))}>
                    Rétrograder
                  </Btn>
                )}
              </div>
            </div>
          </Row>
        </Card>
      </div>
      <Card title="Feuille de route produit">
        <div className="feature-grid">
          {FEATURES.map((f) => {
            const done = hasFeature(b, f.id)
            const locked = f.requires && !hasFeature(b, f.requires)
            const current = t.devProject?.featureId === f.id
            return (
              <div key={f.id} className={`feature ${done ? 'done' : ''} ${current ? 'current' : ''}`}>
                <div className="feature-head">
                  <b>{f.name}</b>
                  <span className="muted small">{f.cost} mois-dev</span>
                </div>
                <div className="small">{f.desc}</div>
                <div className="muted small">
                  Qualité +{f.quality} · dette {f.debt >= 0 ? '+' : ''}
                  {f.debt}
                </div>
                {done ? (
                  <span className="badge good">Livrée</span>
                ) : current ? (
                  <span className="badge">En cours</span>
                ) : locked ? (
                  <span className="badge">Requiert {FEATURES.find((x) => x.id === f.requires)!.name}</span>
                ) : (
                  <Btn small onClick={() => act((gg, x) => startFeature(gg, x, f.id))}>
                    {t.devProject ? 'Remplacer le projet' : 'Développer'}
                  </Btn>
                )}
              </div>
            )
          })}
        </div>
      </Card>
    </>
  )
}
