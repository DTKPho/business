import { CONDITION_NAMES, PROPERTY_TYPES } from '../../data/catalog'
import { execPower } from '../../game/modifiers'
import { buyFees, buyListing, constructionCostM2, indexedRent, launchProject, newLotPrice, propertyValue, renovate, renovationCost, sellFees, sellProperty } from '../../game/realestate'
import { useGame, useStore } from '../../game/store'
import type { Business } from '../../game/types'
import { money, num, pct } from '../../ui/format'
import { Btn, Card, Kpi, Meter } from '../ui'
import { useBizRun } from './BusinessScreen'

const typeName = (id: string) => PROPERTY_TYPES.find((t) => t.id === id)?.name ?? id

export function RealEstateView({ b }: { b: Business }) {
  const g = useGame()
  const re = b.realestate!
  const act = useBizRun(b.id)
  const ask = useStore((s) => s.ask)
  const totalValue = re.properties.reduce((s, p) => s + propertyValue(g, p), 0)
  const rented = re.properties.filter((p) => p.rented).length
  const discount = 1 - 0.02 * execPower(g, 'cio')
  return (
    <>
      <div className="kpi-row">
        <Kpi label="Patrimoine" value={money(totalValue)} sub={`${re.properties.length} bien(s)`} />
        <Kpi label="Loyers du mois" value={money(re.rentIncome)} sub={totalValue > 0 ? `Rendement brut ${pct((re.rentIncome * 12) / totalValue)}` : '—'} />
        <Kpi label="Taux d'occupation" value={re.properties.length ? pct(rented / re.properties.length, 0) : '—'} />
        <Kpi label="Programmes en cours" value={re.projects.length} />
      </div>

      <Card title="Annonces du marché" help={`Frais de notaire : ${pct(buyFees)}. Les annonces expirent au bout de quelques mois. Un bien « à rénover » acheté pas cher puis rénové prend beaucoup de valeur.`}>
        <table className="table">
          <thead>
            <tr>
              <th>Bien</th>
              <th>État</th>
              <th className="r">Surface</th>
              <th className="r">Prix demandé</th>
              <th className="r">Valeur estimée</th>
              <th className="r">Loyer potentiel</th>
              <th className="r">Rendement</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {g.listings.map((l) => {
              const value = propertyValue(g, l)
              const rent = indexedRent(g, l)
              const price = l.askPrice * discount
              return (
                <tr key={l.id}>
                  <td>
                    {typeName(l.type)} · <span className="muted">{l.address}</span>
                  </td>
                  <td>{CONDITION_NAMES[l.condition]}</td>
                  <td className="r">{num(l.surface)} m²</td>
                  <td className="r">
                    {money(price)} {price < value * 0.95 && <span className="badge good">affaire</span>}
                  </td>
                  <td className="r">{money(value)}</td>
                  <td className="r">{money(rent)}/mois</td>
                  <td className="r">{pct((rent * 12) / price)}</td>
                  <td className="r">
                    <Btn small kind="primary" onClick={() => act((gg, x) => buyListing(gg, x, l.id))}>
                      Acheter ({money(price * (1 + buyFees))})
                    </Btn>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Card>

      <Card title={`Votre patrimoine (${re.properties.length})`}>
        <table className="table">
          <thead>
            <tr>
              <th>Bien</th>
              <th>État</th>
              <th>Statut</th>
              <th className="r">Loyer</th>
              <th className="r">Acheté</th>
              <th className="r">Valeur</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {re.properties.map((p) => {
              const value = propertyValue(g, p)
              return (
                <tr key={p.id}>
                  <td>
                    {typeName(p.type)} {num(p.surface)} m² · <span className="muted">{p.address}</span>
                  </td>
                  <td>{CONDITION_NAMES[p.condition]}</td>
                  <td>{p.renovatingUntil !== null ? <span className="badge warn">Travaux ({p.renovatingUntil - g.turn} mois)</span> : p.rented ? <span className="badge good">Loué</span> : <span className="badge">Vacant</span>}</td>
                  <td className="r">{money(indexedRent(g, p))}</td>
                  <td className="r">{money(p.boughtFor)}</td>
                  <td className={`r ${value >= p.boughtFor ? 'pos' : 'neg'}`}>{money(value)}</td>
                  <td className="r nowrap">
                    {p.condition < 3 && p.renovatingUntil === null && (
                      <Btn small onClick={() => act((gg, x) => renovate(gg, x, p.id))}>
                        Rénover ({money(renovationCost(p))})
                      </Btn>
                    )}{' '}
                    <Btn small kind="ghost" onClick={() => ask(`Vendre ce bien pour environ ${money(value * (1 - sellFees))} ?`, () => act((gg, x) => sellProperty(gg, x, p.id)))}>
                      Vendre
                    </Btn>
                  </td>
                </tr>
              )
            })}
            {re.properties.length === 0 && (
              <tr>
                <td colSpan={7} className="muted">
                  Aucun bien. Achetez sur le marché ci-dessus (un prêt bancaire aide beaucoup).
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      <div className="grid-2">
        <Card title="Promotion : terrains à bâtir" help="Achetez un terrain, obtenez le permis (4 mois, 1 avec du lobbying), construisez puis vendez les logements neufs lot par lot. Très rentable dans les grandes villes, mais gourmand en trésorerie.">
          {g.lands.map((l) => {
            const build = l.surface * constructionCostM2(l.city)
            const sales = Math.round(l.surface / 65) * newLotPrice(g, l.city)
            const total = l.askPrice * (1 + buyFees) + build
            return (
              <div key={l.id} className="bordered">
                <div className="inline spaced">
                  <b>
                    {l.city} — {num(l.surface)} m² constructibles
                  </b>
                  <Btn small kind="primary" onClick={() => act((gg, x) => launchProject(gg, x, l.id))}>
                    Acheter ({money(l.askPrice * (1 + buyFees))})
                  </Btn>
                </div>
                <div className="muted small">
                  Construction ≈ {money(build)} · ventes estimées ≈ {money(sales)} · marge estimée {pct(sales / total - 1, 0)}
                </div>
              </div>
            )
          })}
        </Card>
        <Card title="Programmes en cours">
          {re.projects.length === 0 && <p className="muted">Aucun programme.</p>}
          {re.projects.map((p) => {
            const label = p.phase === 'permit' ? `Permis de construire (${Math.max(0, p.permitUntil - g.turn)} mois)` : p.phase === 'build' ? `Chantier (${Math.max(0, p.endTurn - g.turn)} mois restants, ${money(p.monthlyCost)}/mois)` : `Commercialisation : ${p.lotsSold}/${p.lotsTotal} lots vendus`
            const progress = p.phase === 'permit' ? 0 : p.phase === 'build' ? (g.turn - p.permitUntil) / Math.max(1, p.endTurn - p.permitUntil) : p.lotsSold / p.lotsTotal
            return (
              <div key={p.id} className="bordered">
                <b>
                  {p.city} — {num(p.surface)} m², {p.lotsTotal} logements
                </b>
                <div className="muted small">{label}</div>
                <Meter value={progress} tone={p.phase === 'selling' ? 'good' : 'accent'} />
              </div>
            )
          })}
        </Card>
      </div>
    </>
  )
}
