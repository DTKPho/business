import { useState } from 'react'
import { LOCATIONS, QUALITY_COST, QUALITY_NAMES } from '../../data/catalog'
import { closeSite, conceptOf, franchiseUnlocked, locationOf, openSite, siteOpenCost, siteRent } from '../../game/retail'
import { useStore } from '../../game/store'
import type { Business } from '../../game/types'
import { money, num, stars } from '../../ui/format'
import { Btn, Card, Meter, MoneyInput, Row, Slider, Toggle } from '../ui'
import { useBizRun } from './BusinessScreen'

export function RetailView({ b }: { b: Business }) {
  const r = b.retail!
  const c = conceptOf(b)
  const act = useBizRun(b.id)
  const ask = useStore((s) => s.ask)
  const [loc, setLoc] = useState('centre')
  return (
    <>
      <div className="grid-2">
        <Card title="Stratégie de l'enseigne" help="Prix, qualité et marketing déterminent l'attractivité. La réputation suit lentement la qualité perçue.">
          <Row label="Concept">{c.name}</Row>
          <Row label="Réputation" help="Cible : qualité élevée, prix cohérents, équipes au complet, managers.">
            <div className="inline">
              <b>{stars(r.reputation)}</b>
              <Meter value={r.reputation - 1} max={4} tone={r.reputation >= 3.5 ? 'good' : r.reputation < 2.5 ? 'bad' : 'warn'} />
            </div>
          </Row>
          <Row label="Niveau de prix" help="Multiplicateur du ticket moyen. Plus cher = plus de marge mais moins de clients et réputation en baisse si la qualité ne suit pas.">
            <Slider value={r.priceLevel} min={0.7} max={1.6} step={0.05} onChange={(v) => act((_, x) => void (x.retail!.priceLevel = v))} format={(v) => `×${v.toFixed(2)} (${money(c.ticket * v, { precise: true })})`} />
          </Row>
          <Row label="Qualité des produits">
            <Slider value={r.quality} min={1} max={5} step={1} onChange={(v) => act((_, x) => void (x.retail!.quality = v))} format={(v) => `${QUALITY_NAMES[v]} (coût ×${QUALITY_COST[v]})`} />
          </Row>
          <Row label="Budget marketing / mois">
            <MoneyInput value={r.marketing} onChange={(v) => act((_, x) => void (x.retail!.marketing = Math.max(0, v)))} />
          </Row>
          <Row label="Franchise" help="Disponible dès 3 établissements et 3,5 ★. Les franchisés paient un droit d'entrée et 6 % de redevances. Trop de franchisés font baisser la réputation.">
            {franchiseUnlocked(b) || r.franchiseEnabled ? (
              <Toggle checked={r.franchiseEnabled} onChange={(v) => act((_, x) => void (x.retail!.franchiseEnabled = v))} label={`${r.franchises} franchisé(s)`} />
            ) : (
              <span className="muted">Verrouillé (3 sites et 3,5 ★)</span>
            )}
          </Row>
        </Card>
        <Card title="Ouvrir un établissement">
          {c.fixedRent ? (
            <p className="muted">Un food truck se déplace : pas d&apos;emplacement fixe, {money(c.fixedRent)}/mois de frais.</p>
          ) : (
            <div className="loc-grid">
              {LOCATIONS.map((l) => (
                <button key={l.id} className={`choice small ${loc === l.id ? 'selected' : ''}`} onClick={() => setLoc(l.id)}>
                  <div className="choice-title">{l.name}</div>
                  <div className="choice-desc">
                    Trafic ×{l.traffic} · loyer {money(l.rent)}/mois · panier ×{l.ticketMult}
                  </div>
                </button>
              ))}
            </div>
          )}
          <div className="inline spaced">
            <span>
              Coût d&apos;ouverture : <b>{money(siteOpenCost(b, loc))}</b> · loyer {money(siteRent(b, loc))}/mois · {c.crewPerSite} équipiers
            </span>
            <Btn kind="primary" onClick={() => act((g, x) => openSite(g, x, c.fixedRent ? 'residentiel' : loc))}>
              Ouvrir
            </Btn>
          </div>
        </Card>
      </div>
      <Card title={`Établissements (${r.sites.length})`}>
        <table className="table">
          <thead>
            <tr>
              <th>Emplacement</th>
              <th className="r">Clients / mois</th>
              <th className="r">Capacité</th>
              <th className="r">CA du mois</th>
              <th className="r">Loyer</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {r.sites.map((s) => (
              <tr key={s.id}>
                <td>{c.fixedRent ? 'Food truck' : locationOf(s.location).name}</td>
                <td className="r">{num(s.lastCustomers)}</td>
                <td className="r w-meter">
                  <Meter value={s.lastCustomers} max={c.capacity} />
                </td>
                <td className="r">{money(s.lastRevenue)}</td>
                <td className="r">{money(siteRent(b, s.location))}</td>
                <td className="r">
                  <Btn small kind="ghost" onClick={() => ask('Fermer cet établissement ? Vous récupérez 20 % du coût d’ouverture.', () => act((g, x) => closeSite(g, x, s.id)))}>
                    Fermer
                  </Btn>
                </td>
              </tr>
            ))}
            {r.sites.length === 0 && (
              <tr>
                <td colSpan={6} className="muted">
                  Aucun établissement pour l&apos;instant.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </>
  )
}
