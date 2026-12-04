import { useState } from 'react'
import { BANK_MIN_CAPITAL, FUND_STRATEGIES } from '../../data/catalog'
import { fundAnnualPerf, moveBankCapital, moveFundSeed } from '../../game/finance'
import { useGame } from '../../game/store'
import type { Business } from '../../game/types'
import { money, pct } from '../../ui/format'
import { Btn, Card, Kpi, Meter, MoneyInput, Row, Slider } from '../ui'
import { useBizRun } from './BusinessScreen'

export function BankView({ b }: { b: Business }) {
  const g = useGame()
  const bk = b.bank!
  const act = useBizRun(b.id)
  const [amount, setAmount] = useState(1_000_000)
  const ratio = bk.loans > 0 ? bk.capital / bk.loans : 1
  return (
    <>
      <div className="kpi-row">
        <Kpi label="Fonds propres" value={money(bk.capital)} />
        <Kpi label="Dépôts collectés" value={money(bk.deposits)} />
        <Kpi label="Encours de crédits" value={money(bk.loans)} />
        <Kpi label="Ratio de solvabilité" value={pct(ratio)} tone={ratio >= 0.08 ? 'good' : 'bad'} sub="Minimum réglementaire : 8 %" />
      </div>
      <div className="grid-2">
        <Card title="Politique de taux" help="Rémunérer l'épargne attire des dépôts ; prêter cher rapporte plus par crédit mais attire moins d'emprunteurs et plus de défauts.">
          <Row label="Taux directeur">{g.baseRate.toFixed(2)} %</Row>
          <Row label="Taux servi sur les dépôts">
            <Slider value={bk.depositRate} min={0} max={8} step={0.1} onChange={(v) => act((_, x) => void (x.bank!.depositRate = v))} format={(v) => `${v.toFixed(1)} %`} />
          </Row>
          <Row label="Taux des crédits">
            <Slider value={bk.lendingRate} min={1} max={15} step={0.1} onChange={(v) => act((_, x) => void (x.bank!.lendingRate = v))} format={(v) => `${v.toFixed(1)} %`} />
          </Row>
          <Row label="Défauts du mois">{money(bk.lastDefaults)}</Row>
        </Card>
        <Card title="Capital">
          <p className="muted small">Plus de capital = plus de crédits possibles (×12,5). Minimum : {money(BANK_MIN_CAPITAL)}.</p>
          <MoneyInput value={amount} onChange={setAmount} />
          <div className="inline">
            <Btn onClick={() => act((gg, x) => moveBankCapital(gg, x, amount, BANK_MIN_CAPITAL))}>Augmenter le capital</Btn>
            <Btn kind="ghost" onClick={() => act((gg, x) => moveBankCapital(gg, x, -amount, BANK_MIN_CAPITAL))}>
              Rapatrier au groupe
            </Btn>
          </div>
        </Card>
      </div>
    </>
  )
}

export function FundView({ b }: { b: Business }) {
  const f = b.fund!
  const act = useBizRun(b.id)
  const [amount, setAmount] = useState(500_000)
  const perf = fundAnnualPerf(b)
  return (
    <>
      <div className="kpi-row">
        <Kpi label="Encours total" value={money(f.seed + f.external)} />
        <Kpi label="Capital du groupe" value={money(f.seed)} help="Votre argent investi dans le fonds : il fructifie avec la performance." />
        <Kpi label="Argent des clients" value={money(f.external)} help="Rapporte 2 %/an de frais de gestion + 20 % des gains." />
        <Kpi label="Performance 12 mois" value={pct(perf)} tone={perf >= 0 ? 'good' : 'bad'} sub={`Ce mois : ${pct(f.lastReturn)}`} />
      </div>
      <div className="grid-2">
        <Card title="Stratégie d'investissement" help="Une bonne performance attire de nouveaux clients ; une mauvaise les fait fuir.">
          {(Object.keys(FUND_STRATEGIES) as (keyof typeof FUND_STRATEGIES)[]).map((k) => (
            <button key={k} className={`choice small ${f.strategy === k ? 'selected' : ''}`} onClick={() => act((_, x) => void (x.fund!.strategy = k))}>
              <div className="choice-title">{FUND_STRATEGIES[k].name}</div>
              <div className="choice-desc">
                Rendement espéré {pct(FUND_STRATEGIES[k].mu, 0)}/an · volatilité {pct(FUND_STRATEGIES[k].sigma, 0)}
              </div>
            </button>
          ))}
        </Card>
        <Card title="Capital propre">
          <MoneyInput value={amount} onChange={setAmount} />
          <div className="inline">
            <Btn onClick={() => act((gg, x) => moveFundSeed(gg, x, amount))}>Investir dans le fonds</Btn>
            <Btn kind="ghost" onClick={() => act((gg, x) => moveFundSeed(gg, x, -amount))}>
              Retirer vers le groupe
            </Btn>
          </div>
          <Meter value={f.external} max={f.seed + f.external || 1} />
          <span className="muted small">Part des clients externes dans l&apos;encours</span>
        </Card>
      </div>
    </>
  )
}
