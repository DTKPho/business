import { useState } from 'react'
import { SUBSIDIES } from '../data/catalog'
import {
  applySubsidy,
  creditLimit,
  doIPO,
  hype,
  ipoAvailable,
  loanRate,
  payDividend,
  preMoney,
  raiseFunds,
  repayLoan,
  ROUNDS,
  roundAvailable,
  subsidyBlocked,
  subsidyChance,
  takeLoan,
  tradeOwnShares,
  annuity,
} from '../game/group'
import { useGame, useStore } from '../game/store'
import { insuranceCost } from '../game/turn'
import type { SalaryPolicy } from '../game/types'
import { equityValue, groupValue, totalDebt } from '../game/valuation'
import { money, pct } from '../ui/format'
import { Btn, Card, Kpi, MoneyInput, Row, Slider, Tabs, Toggle } from './ui'

type Tab = 'credit' | 'equity' | 'payout' | 'aid' | 'policy'

export function FinanceScreen() {
  const [tab, setTab] = useState<Tab>('credit')
  const g = useGame()
  return (
    <div className="page">
      <h1>Finance & capital</h1>
      <div className="kpi-row">
        <Kpi label="Trésorerie" value={money(g.group.cash)} tone={g.group.cash >= 0 ? 'good' : 'bad'} />
        <Kpi label="Dette totale" value={money(totalDebt(g))} sub={`${g.group.loans.length} emprunt(s)`} />
        <Kpi label="Capacité d'emprunt" value={money(creditLimit(g))} />
        <Kpi label={g.group.listed ? 'Capitalisation' : 'Valorisation'} value={money(equityValue(g))} sub={`Vous détenez ${pct(g.group.playerShare)}`} />
      </div>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'credit', label: 'Emprunts' },
          { id: 'equity', label: 'Levées & bourse' },
          { id: 'payout', label: 'Salaire & dividendes' },
          { id: 'aid', label: 'Aides publiques' },
          { id: 'policy', label: 'Politique du groupe' },
        ]}
      />
      {tab === 'credit' && <Credit />}
      {tab === 'equity' && <Equity />}
      {tab === 'payout' && <Payout />}
      {tab === 'aid' && <Aid />}
      {tab === 'policy' && <Policy />}
    </div>
  )
}

function Credit() {
  const g = useGame()
  const run = useStore((s) => s.run)
  const [amount, setAmount] = useState(50_000)
  const [months, setMonths] = useState(60)
  const rate = loanRate(g, months)
  return (
    <div className="grid-2">
      <Card title="Demander un prêt" help="Le taux dépend du taux directeur, de votre endettement et de votre profil. La capacité d'emprunt dépend de la valeur de vos activités et de votre CA.">
        <Row label="Montant">
          <MoneyInput value={amount} onChange={setAmount} />
        </Row>
        <Row label="Durée">
          <Slider value={months} min={12} max={300} step={12} onChange={setMonths} format={(v) => `${v / 12} an(s)`} />
        </Row>
        <Row label="Taux proposé">{rate.toFixed(2)} %</Row>
        <Row label="Mensualité">{money(annuity(amount, rate, months))}</Row>
        <Row label="Plafond disponible">{money(creditLimit(g))}</Row>
        <Btn kind="primary" onClick={() => run((x) => takeLoan(x, amount, months))}>
          Emprunter
        </Btn>
      </Card>
      <Card title="Emprunts en cours">
        <table className="table">
          <thead>
            <tr>
              <th>Prêt</th>
              <th className="r">Restant dû</th>
              <th className="r">Taux</th>
              <th className="r">Mensualité</th>
              <th className="r">Durée</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {g.group.loans.map((l) => (
              <tr key={l.id}>
                <td>{l.label}</td>
                <td className="r">{money(l.remaining)}</td>
                <td className="r">{l.rate.toFixed(2)} %</td>
                <td className="r">{money(l.payment)}</td>
                <td className="r">{l.monthsLeft} mois</td>
                <td className="r">
                  <Btn small kind="ghost" onClick={() => run((x) => repayLoan(x, l.id))}>
                    Rembourser
                  </Btn>
                </td>
              </tr>
            ))}
            {g.group.loans.length === 0 && (
              <tr>
                <td colSpan={6} className="muted">
                  Aucun emprunt.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

function Equity() {
  const g = useGame()
  const run = useStore((s) => s.run)
  const [amounts, setAmounts] = useState<Record<string, number>>({})
  const [shareTrade, setShareTrade] = useState(0.01)
  const pre = preMoney(g)
  const ipoBlock = ipoAvailable(g)
  return (
    <>
      <div className="grid-2">
        <Card title="Table de capitalisation">
          <table className="table">
            <thead>
              <tr>
                <th>Actionnaire</th>
                <th>Tour</th>
                <th className="r">Part</th>
                <th className="r">Valeur</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <b>Vous</b>
                </td>
                <td>Fondateur·rice</td>
                <td className="r">{pct(g.group.playerShare)}</td>
                <td className="r">{money(g.group.playerShare * equityValue(g))}</td>
              </tr>
              {g.group.investors.map((i, k) => (
                <tr key={k}>
                  <td>{i.name}</td>
                  <td>{i.round}</td>
                  <td className="r">{pct(i.share)}</td>
                  <td className="r">{money(i.share * equityValue(g))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted small">Attention : sous 34 % du capital, des pertes prolongées peuvent mener à votre éviction par le conseil.</p>
        </Card>
        <Card title="Introduction en bourse" help="Conditions : groupe valorisé 50 M€ et 6 mois de bénéfices consécutifs. Vous cédez ~20 % de nouvelles actions au public. Ensuite, le cours dépend de la croissance et du moral des marchés.">
          {g.group.listed ? (
            <>
              <Row label="Capitalisation">{money(equityValue(g))}</Row>
              <Row label="Sentiment du marché">×{g.group.sentiment.toFixed(2)}</Row>
              <Row label="Part à échanger">
                <Slider value={shareTrade} min={0.005} max={0.2} step={0.005} onChange={setShareTrade} format={(v) => `${pct(v)} ≈ ${money(v * equityValue(g))}`} />
              </Row>
              <div className="inline">
                <Btn onClick={() => run((x) => tradeOwnShares(x, shareTrade))}>Vendre mes actions</Btn>
                <Btn kind="ghost" onClick={() => run((x) => tradeOwnShares(x, -shareTrade))}>
                  Racheter des actions
                </Btn>
              </div>
              <p className="muted small">La vente d&apos;actions alimente votre fortune perso (flat tax 30 %, décote 3 %).</p>
            </>
          ) : (
            <>
              <Row label="Valeur du groupe">{money(groupValue(g))} / 50 M€</Row>
              <Btn kind="primary" disabled={!!ipoBlock} onClick={() => run((x) => doIPO(x))}>
                🔔 Entrer en bourse
              </Btn>
              {ipoBlock && <p className="muted small">{ipoBlock}</p>}
            </>
          )}
        </Card>
      </div>
      <Card title="Lever des fonds" help="Les investisseurs entrent au capital : vous recevez du cash sans le rembourser, mais votre part (donc votre score) est diluée. La valorisation proposée dépend de votre croissance et de l'engouement pour la tech.">
        <p>
          Valorisation pré-money proposée : <b>{money(pre)}</b> (engouement ×{hype(g).toFixed(2)})
        </p>
        <div className="rounds">
          {ROUNDS.map((r) => {
            const blocked = roundAvailable(g, r)
            const amount = amounts[r.id] ?? Math.max(r.min, Math.min(r.max, Math.round(pre * 0.2 / 10_000) * 10_000))
            const dil = amount / (pre + amount)
            return (
              <div key={r.id} className={`round ${blocked ? 'locked' : ''}`}>
                <b>{r.name}</b>
                <span className="muted small">{r.desc}</span>
                <span className="small">
                  {money(r.min)} – {money(r.max)}
                </span>
                <MoneyInput value={amount} onChange={(v) => setAmounts({ ...amounts, [r.id]: v })} />
                <span className="small">Dilution : {pct(dil)}</span>
                <Btn small kind="primary" disabled={!!blocked} onClick={() => run((x) => raiseFunds(x, r.id, amount))}>
                  Lancer le tour
                </Btn>
                {blocked && <span className="muted small">{blocked}</span>}
              </div>
            )
          })}
        </div>
      </Card>
    </>
  )
}

function Payout() {
  const g = useGame()
  const run = useStore((s) => s.run)
  const [div, setDiv] = useState(10_000)
  return (
    <div className="grid-2">
      <Card title="Votre salaire de dirigeant·e" help="Coûte 145 % au groupe (charges). Vous touchez 75 % en net sur votre compte perso.">
        <Row label="Salaire brut mensuel">
          <MoneyInput value={g.group.ceoSalary} onChange={(v) => run((x) => void (x.group.ceoSalary = Math.max(0, v)))} />
        </Row>
        <Row label="Coût pour le groupe">{money(g.group.ceoSalary * 1.45)}/mois</Row>
        <Row label="Net perçu">{money(g.group.ceoSalary * 0.75)}/mois</Row>
        <Row label="Total perçu depuis le début">{money(g.personal.salaryReceived)}</Row>
      </Card>
      <Card title="Verser un dividende" help="Tous les actionnaires sont servis au prorata. Vous recevez votre part moins 30 % de flat tax.">
        <Row label="Montant total">
          <MoneyInput value={div} onChange={setDiv} />
        </Row>
        <Row label="Vous recevrez (net)">{money(div * g.group.playerShare * 0.7)}</Row>
        <Btn kind="primary" onClick={() => run((x) => payDividend(x, div))}>
          Distribuer
        </Btn>
        <Row label="Dividendes perçus au total">{money(g.personal.dividendsReceived)}</Row>
      </Card>
    </div>
  )
}

function Aid() {
  const g = useGame()
  const run = useStore((s) => s.run)
  return (
    <Card title="Aides & subventions publiques">
      <table className="table">
        <thead>
          <tr>
            <th>Dispositif</th>
            <th>Montant</th>
            <th className="r">Chances</th>
            <th className="r">Délai</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {SUBSIDIES.map((s) => {
            const blocked = subsidyBlocked(g, s.id)
            return (
              <tr key={s.id}>
                <td>
                  <b>{s.name}</b>
                  <div className="muted small">{s.desc}</div>
                </td>
                <td>{s.amount}</td>
                <td className="r">{pct(subsidyChance(g, s.id), 0)}</td>
                <td className="r">{s.delay} mois</td>
                <td className="r">
                  {blocked ? (
                    <span className="muted small">{blocked}</span>
                  ) : (
                    <Btn small kind="primary" onClick={() => run((x) => applySubsidy(x, s.id))}>
                      Déposer un dossier
                    </Btn>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </Card>
  )
}

function Policy() {
  const g = useGame()
  const run = useStore((s) => s.run)
  const policies: { id: SalaryPolicy; name: string; desc: string }[] = [
    { id: 'low', name: 'Salaires bas', desc: '−10 % de masse salariale, −8 % d’efficacité, grèves ×3.' },
    { id: 'market', name: 'Prix du marché', desc: 'Équilibré.' },
    { id: 'generous', name: 'Généreuse', desc: '+15 % de masse salariale, +8 % d’efficacité, grèves rares.' },
  ]
  return (
    <div className="grid-2">
      <Card title="Politique salariale">
        {policies.map((p) => (
          <button key={p.id} className={`choice small ${g.group.salaryPolicy === p.id ? 'selected' : ''}`} onClick={() => run((x) => void (x.group.salaryPolicy = p.id))}>
            <div className="choice-title">{p.name}</div>
            <div className="choice-desc">{p.desc}</div>
          </button>
        ))}
      </Card>
      <Card title="Assurance multirisque" help="Couvre incendies et dégâts des eaux. Coût : 0,08 % de la valeur des activités par mois.">
        <Toggle checked={g.group.insurance} onChange={(v) => run((x) => void (x.group.insurance = v))} label={`Assuré·e (${money(insuranceCost(g))}/mois)`} />
      </Card>
    </div>
  )
}
