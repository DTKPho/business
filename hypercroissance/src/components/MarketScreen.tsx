import { useState } from 'react'
import { portfolioValue, stockHint, trade } from '../game/market'
import { profile } from '../game/modifiers'
import { useGame, useStore } from '../game/store'
import type { Owner } from '../game/types'
import { money, num, pct } from '../ui/format'
import { LineChart, Sparkline } from './charts'
import { Btn, Card, Kpi, Tabs } from './ui'

const SECTOR_NAMES: Record<string, string> = { tech: 'Tech', retail: 'Conso', industry: 'Industrie', realestate: 'Immobilier', finance: 'Finance', crypto: 'Crypto', bond: 'Obligation', index: 'Indice' }

export function MarketScreen() {
  const g = useGame()
  const run = useStore((s) => s.run)
  const [owner, setOwner] = useState<Owner>('perso')
  const [selected, setSelected] = useState(g.stocks[0].symbol)
  const [qty, setQty] = useState<Record<string, number>>({})
  const insight = profile(g).bonuses.financeInsight
  const holdings = g.holdings[owner]
  const cash = owner === 'perso' ? g.personal.cash : g.group.cash
  const sel = g.stocks.find((s) => s.symbol === selected)!
  return (
    <div className="page">
      <h1>Bourse</h1>
      <Tabs
        value={owner}
        onChange={setOwner}
        tabs={[
          { id: 'perso', label: 'Compte-titres personnel' },
          { id: 'group', label: 'Trésorerie du groupe' },
        ]}
      />
      <div className="kpi-row">
        <Kpi label="Liquidités" value={money(cash)} />
        <Kpi label="Portefeuille" value={money(portfolioValue(g, owner))} />
        <Kpi label="Plus-values latentes" value={money(holdings.reduce((s, h) => s + h.qty * (g.stocks.find((x) => x.symbol === h.symbol)!.price - h.avgCost), 0))} />
        <Kpi label="Fiscalité" value={owner === 'perso' ? 'Flat tax 30 %' : 'Dans le résultat'} sub="Frais de courtage 0,2 %" />
      </div>
      <div className="grid-2">
        <Card title="Cotations">
          <table className="table">
            <thead>
              <tr>
                <th>Titre</th>
                <th>Secteur</th>
                <th className="r">Cours</th>
                <th className="r">1 mois</th>
                <th>24 mois</th>
                {insight && <th>Flair</th>}
                <th>Ordre</th>
              </tr>
            </thead>
            <tbody>
              {g.stocks.map((s) => {
                const prev = s.history[s.history.length - 2] ?? s.price
                const ch = s.price / prev - 1
                const hint = stockHint(g, s)
                return (
                  <tr key={s.symbol} className={`clickable ${selected === s.symbol ? 'selected-row' : ''}`} onClick={() => setSelected(s.symbol)}>
                    <td>
                      <b>{s.symbol}</b> <span className="muted small">{s.name}</span>
                    </td>
                    <td>{SECTOR_NAMES[s.sector]}</td>
                    <td className="r">{money(s.price, { precise: true })}</td>
                    <td className={`r ${ch >= 0 ? 'pos' : 'neg'}`}>{pct(ch)}</td>
                    <td>
                      <Sparkline values={s.history.slice(-24)} />
                    </td>
                    {insight && <td className={hint > 0.004 ? 'pos' : hint < -0.004 ? 'neg' : 'muted'}>{hint > 0.004 ? '↗ haussier' : hint < -0.004 ? '↘ baissier' : '→ neutre'}</td>}
                    <td className="nowrap" onClick={(e) => e.stopPropagation()}>
                      <input className="qty" type="number" min={0} placeholder="qté" value={qty[s.symbol] ?? ''} onChange={(e) => setQty({ ...qty, [s.symbol]: Number(e.target.value) })} />
                      <Btn small onClick={() => run((x) => trade(x, owner, s.symbol, qty[s.symbol] ?? 0))}>
                        Acheter
                      </Btn>{' '}
                      <Btn small kind="ghost" onClick={() => run((x) => trade(x, owner, s.symbol, -(qty[s.symbol] ?? 0)))}>
                        Vendre
                      </Btn>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
        <div className="stack">
          <Card title={`${sel.name} (${sel.symbol})`}>
            <LineChart
              labels={sel.history.map((_, i) => `M${i - sel.history.length + 1}`)}
              format={(v) => money(v, { precise: v < 1e4 })}
              series={[{ name: sel.symbol, color: 'var(--s1)', values: sel.history }]}
              zeroLine={false}
              height={180}
            />
            <div className="muted small">
              Rendement du dividende : {pct(sel.dividendYield)} / an · Max achetable : {num(Math.floor(cash / sel.price / 1.002))} titres
            </div>
          </Card>
          <Card title="Positions">
            <table className="table">
              <thead>
                <tr>
                  <th>Titre</th>
                  <th className="r">Quantité</th>
                  <th className="r">PRU</th>
                  <th className="r">Valeur</th>
                  <th className="r">+/−</th>
                </tr>
              </thead>
              <tbody>
                {holdings.map((h) => {
                  const s = g.stocks.find((x) => x.symbol === h.symbol)!
                  const pl = h.qty * (s.price - h.avgCost)
                  return (
                    <tr key={h.symbol}>
                      <td>{h.symbol}</td>
                      <td className="r">{num(h.qty, 2)}</td>
                      <td className="r">{money(h.avgCost, { precise: true })}</td>
                      <td className="r">{money(h.qty * s.price)}</td>
                      <td className={`r ${pl >= 0 ? 'pos' : 'neg'}`}>{money(pl, { sign: true })}</td>
                    </tr>
                  )
                })}
                {holdings.length === 0 && (
                  <tr>
                    <td colSpan={5} className="muted">
                      Aucune position.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>
        </div>
      </div>
    </div>
  )
}
