import { useState } from 'react'
import { CHANNEL_INFO, FACTORY_TYPES, LINE_LEVELS, MATERIALS, PRODUCTS, goodName, goodUnit, productById } from '../../data/catalog'
import {
  buildFactory,
  buyExportLicense,
  buyLine,
  buyMaterial,
  channelDemand,
  goodPrice,
  lineValue,
  listInDistribution,
  materialCost,
  sellLine,
  signContract,
  stockValue,
  upgradeLine,
} from '../../game/industry'
import { useGame, useStore } from '../../game/store'
import type { Business } from '../../game/types'
import { money, num } from '../../ui/format'
import { Btn, Card, Meter, MoneyInput, Row, Slider, Toggle } from '../ui'
import { useBizRun } from './BusinessScreen'

export function IndustryView({ b }: { b: Business }) {
  const g = useGame()
  const ind = b.industry!
  const act = useBizRun(b.id)
  const ask = useStore((s) => s.ask)
  const [newLine, setNewLine] = useState<Record<string, string>>({})
  const [buyQty, setBuyQty] = useState<Record<string, number>>({})
  const products = PRODUCTS.filter((p) => ind.factories.some((f) => f.lines.some((l) => l.productId === p.id)) || (ind.stock[p.id] ?? 0) > 0)

  return (
    <>
      <div className="grid-2">
        <Card title="Pilotage" help="Production à la demande : les lignes ne produisent que ce qui peut être vendu ou consommé en interne.">
          <Row label="Achat auto des matières">
            <Toggle checked={ind.autoBuy} onChange={(v) => act((_, x) => void (x.industry!.autoBuy = v))} label="Au prix du marché +3 %" />
          </Row>
          <Row label="Production à la demande">
            <Toggle checked={ind.produceToDemand} onChange={(v) => act((_, x) => void (x.industry!.produceToDemand = v))} label={ind.produceToDemand ? 'Oui (pas de surstock)' : 'Non (plein régime)'} />
          </Row>
          <Row label="Maintenance préventive" help="Coûte 0,8 %/mois de la valeur des lignes mais divise l'usure par 3 (moins de pannes).">
            <Toggle checked={ind.preventiveMaintenance} onChange={(v) => act((_, x) => void (x.industry!.preventiveMaintenance = v))} label="Activée" />
          </Row>
          <Row label="Budget marketing B2B / mois">
            <MoneyInput value={ind.marketing} onChange={(v) => act((_, x) => void (x.industry!.marketing = Math.max(0, v)))} />
          </Row>
          <Row label="Export" help="Licence & logistique export : 150 k€. Ouvre un gros canal de vente (+6 % de prix, 8 % de frais de transport).">
            {ind.exportLicense ? (
              <span className="badge good">Ouvert</span>
            ) : (
              <Btn small onClick={() => act((gg, x) => buyExportLicense(gg, x))}>
                Ouvrir l&apos;export (150 k€)
              </Btn>
            )}
          </Row>
          <Row label="Valeur des stocks">{money(stockValue(g, b))}</Row>
        </Card>
        <Card title="Construire">
          {FACTORY_TYPES.map((t) => (
            <div key={t.id} className="inline spaced bordered">
              <div>
                <b>{t.name}</b>
                <div className="muted small">
                  {t.slots} ligne(s) · entretien {money(t.upkeep)}/mois{t.unlock ? ' · débloqué à 10 M€ de valeur' : ''}
                </div>
              </div>
              <Btn small onClick={() => act((gg, x) => buildFactory(gg, x, t.id))}>
                {money(t.cost)}
              </Btn>
            </div>
          ))}
        </Card>
      </div>

      {ind.factories.map((f, fi) => {
        const t = FACTORY_TYPES.find((x) => x.id === f.type)!
        const choice = newLine[f.id] ?? 'farine'
        return (
          <Card key={f.id} title={`${t.name} n°${fi + 1} — ${f.lines.length}/${t.slots} lignes`}>
            <table className="table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Niveau</th>
                  <th className="r">Production</th>
                  <th>Usure</th>
                  <th>Active</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {f.lines.map((l) => {
                  const p = productById(l.productId)!
                  const lvl = LINE_LEVELS[l.level - 1]
                  return (
                    <tr key={l.id}>
                      <td>
                        {p.name} {l.broken && <span className="badge bad">en panne</span>}
                      </td>
                      <td>{lvl.name}</td>
                      <td className="r">
                        {num(l.lastOutput)} / {num(p.capacity * lvl.capMult)} {p.unit}
                      </td>
                      <td className="w-meter">
                        <Meter value={l.wear} max={100} tone={l.wear > 70 ? 'bad' : l.wear > 40 ? 'warn' : 'good'} />
                      </td>
                      <td>
                        <Toggle checked={l.active} onChange={(v) => act((_, x) => void (x.industry!.factories.flatMap((ff) => ff.lines).find((ll) => ll.id === l.id)!.active = v))} label="" />
                      </td>
                      <td className="r nowrap">
                        {l.level < 3 && (
                          <Btn small onClick={() => act((gg, x) => upgradeLine(gg, x, l.id))}>
                            Automatiser ({money(p.lineCost * 0.6 * l.level)})
                          </Btn>
                        )}{' '}
                        <Btn small kind="ghost" onClick={() => ask(`Revendre cette ligne pour ${money(lineValue(l) * 0.3)} ?`, () => act((gg, x) => sellLine(gg, x, l.id)))}>
                          Vendre
                        </Btn>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {f.lines.length < t.slots && (
              <div className="inline spaced">
                <select value={choice} onChange={(e) => setNewLine({ ...newLine, [f.id]: e.target.value })}>
                  {PRODUCTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {money(p.lineCost)} — {p.capacity} {p.unit}/mois — intrants : {Object.entries(p.inputs).map(([k, q]) => `${q} ${goodName(k)}`).join(', ')}
                    </option>
                  ))}
                </select>
                <Btn kind="primary" small onClick={() => act((gg, x) => buyLine(gg, x, f.id, choice))}>
                  Installer la ligne
                </Btn>
              </div>
            )}
          </Card>
        )
      })}

      {products.length > 0 && (
        <Card title="Produits & ventes" help="La demande baisse quand vous montez le prix. Référencez vos produits en grande distribution (40 k€) pour un deuxième canal.">
          <table className="table">
            <thead>
              <tr>
                <th>Produit</th>
                <th className="r">Prix marché</th>
                <th>Votre prix</th>
                <th className="r">Demande / mois</th>
                <th className="r">Produit</th>
                <th className="r">Vendu</th>
                <th className="r">Stock</th>
                <th>Canaux</th>
                <th>Vendre</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const d = channelDemand(g, b, p.id)
                const pm = ind.priceMult[p.id] ?? 1
                return (
                  <tr key={p.id}>
                    <td>
                      {p.name} <span className="muted small">({p.unit})</span>
                    </td>
                    <td className="r">{money(goodPrice(g, p.id), { precise: true })}</td>
                    <td className="w-slider">
                      <Slider value={pm} min={0.7} max={1.5} step={0.05} onChange={(v) => act((_, x) => void (x.industry!.priceMult[p.id] = v))} format={(v) => `×${v.toFixed(2)}`} />
                    </td>
                    <td className="r">{num(d.local + d.distribution + d.export)}</td>
                    <td className="r">{num(ind.lastProduction[p.id] ?? 0)}</td>
                    <td className="r">{num(ind.lastSales[p.id] ?? 0)}</td>
                    <td className="r">{num(ind.stock[p.id] ?? 0)}</td>
                    <td className="nowrap">
                      <span className="badge good">{CHANNEL_INFO.local.name}</span>{' '}
                      {ind.distribution.includes(p.id) ? (
                        <span className="badge good">GMS</span>
                      ) : (
                        <Btn small kind="ghost" onClick={() => act((gg, x) => listInDistribution(gg, x, p.id))}>
                          + GMS (40 k€)
                        </Btn>
                      )}{' '}
                      {ind.exportLicense && <span className="badge good">Export</span>}
                    </td>
                    <td>
                      <Toggle checked={ind.sell[p.id] !== false} onChange={(v) => act((_, x) => void (x.industry!.sell[p.id] = v))} label="" />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      )}

      <Card title="Matières premières" help="Les cours fluctuent. Un contrat fournisseur (15 k€) bloque le prix pendant 12 mois.">
        <table className="table">
          <thead>
            <tr>
              <th>Matière</th>
              <th className="r">Cours</th>
              <th className="r">Votre coût</th>
              <th className="r">Stock</th>
              <th>Acheter</th>
              <th>Contrat</th>
            </tr>
          </thead>
          <tbody>
            {MATERIALS.map((m) => {
              const contract = ind.contracts.find((c) => c.material === m.id && c.untilTurn > g.turn)
              const delta = g.rawPrices[m.id] / m.base - 1
              return (
                <tr key={m.id}>
                  <td>{m.name}</td>
                  <td className="r">
                    {money(g.rawPrices[m.id], { precise: true })}/{m.unit} <span className={delta >= 0 ? 'neg' : 'pos'}>{delta >= 0 ? '▲' : '▼'}{Math.abs(Math.round(delta * 100))} %</span>
                  </td>
                  <td className="r">{money(materialCost(g, b, m.id), { precise: true })}</td>
                  <td className="r">
                    {num(ind.stock[m.id] ?? 0, 1)} {goodUnit(m.id)}
                  </td>
                  <td className="nowrap">
                    <input className="qty" type="number" min={0} value={buyQty[m.id] ?? ''} placeholder="qté" onChange={(e) => setBuyQty({ ...buyQty, [m.id]: Number(e.target.value) })} />
                    <Btn small onClick={() => act((gg, x) => buyMaterial(gg, x, m.id, buyQty[m.id] ?? 0))}>
                      Acheter
                    </Btn>
                  </td>
                  <td>
                    {contract ? (
                      <span className="badge good">
                        {money(contract.price, { precise: true })} jusqu&apos;à {contract.untilTurn - g.turn} mois
                      </span>
                    ) : (
                      <Btn small kind="ghost" onClick={() => act((gg, x) => signContract(gg, x, m.id))}>
                        Signer (15 k€)
                      </Btn>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Card>
    </>
  )
}
