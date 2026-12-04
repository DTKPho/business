import { useState } from 'react'
import { execPower } from '../game/modifiers'
import { TAX_FRAUD_LEVELS, siphon } from '../game/illegal'
import { useGame, useStore } from '../game/store'
import { money, pct } from '../ui/format'
import { Btn, Card, Kpi, Meter, MoneyInput, Row, Slider } from './ui'

export function GreyScreen() {
  const g = useGame()
  const run = useStore((s) => s.run)
  const ask = useStore((s) => s.ask)
  const [amount, setAmount] = useState(50_000)
  const il = g.illegal
  const legal = execPower(g, 'legal')
  const auditP = (0.008 + Math.pow(il.suspicion / 100, 1.6) * 0.3) * (1 - 0.12 * legal)
  return (
    <div className="page">
      <h1>🕶️ Zone grise</h1>
      <p className="warning-box">
        Ces leviers rapportent gros… jusqu&apos;au contrôle. Chaque pratique fait monter les soupçons des autorités. Un contrôle entraîne un redressement (1,8× les gains illégaux) et, si les soupçons sont élevés, la prison : fin de partie et moitié de votre fortune saisie.
      </p>
      <div className="kpi-row">
        <Kpi label="Soupçons" value={`${Math.round(il.suspicion)}/100`} tone={il.suspicion > 50 ? 'bad' : 'neutral'} sub={<Meter value={il.suspicion} max={100} tone={il.suspicion > 60 ? 'bad' : il.suspicion > 30 ? 'warn' : 'good'} />} />
        <Kpi label="Risque de contrôle / mois" value={pct(auditP)} />
        <Kpi label="Gains exposés" value={money(il.gainsSinceAudit)} help="Montant que le fisc vous réclamera (×1,8) en cas de contrôle." />
        <Kpi label="Contrôles subis" value={il.audits} sub={legal ? `Juriste : risque −${Math.round(12 * legal)} %` : 'Aucun juriste'} />
      </div>
      <div className="grid-2">
        <Card title="Fraude fiscale">
          {TAX_FRAUD_LEVELS.map((l, i) => (
            <button key={i} className={`choice small ${il.taxFraud === i ? 'selected' : ''}`} onClick={() => run((x) => void (x.illegal.taxFraud = i))}>
              <div className="choice-title">{l.name}</div>
              <div className="choice-desc">{l.desc}</div>
            </button>
          ))}
        </Card>
        <div className="stack">
          <Card title="Travail au noir" help="Part de vos salariés non déclarés : économise 40 % de leur coût.">
            <Row label="Salariés non déclarés">
              <Slider value={il.blackWork} min={0} max={0.5} step={0.05} onChange={(v) => run((x) => void (x.illegal.blackWork = v))} format={(v) => pct(v, 0)} />
            </Row>
          </Card>
          <Card title="Lobbying « discret »" help="Pots-de-vin mensuels : marchés publics (si vous avez une activité industrielle, tech ou immobilière), aides plus faciles (+20 % dès 5 k€), permis de construire express (dès 10 k€).">
            <Row label="Enveloppe mensuelle">
              <MoneyInput value={il.bribes} onChange={(v) => run((x) => void (x.illegal.bribes = Math.max(0, v)))} />
            </Row>
          </Card>
          <Card title="Abus de biens sociaux" help="Transférez de la trésorerie du groupe vers votre poche, sans impôt. Vos co-actionnaires sont lésés… et les soupçons grimpent fort.">
            <Row label="Montant">
              <MoneyInput value={amount} onChange={setAmount} />
            </Row>
            <Btn kind="danger" onClick={() => ask('Vraiment ?', () => run((x) => siphon(x, amount)))}>
              Virer sur un compte offshore
            </Btn>
          </Card>
        </div>
      </div>
    </div>
  )
}
