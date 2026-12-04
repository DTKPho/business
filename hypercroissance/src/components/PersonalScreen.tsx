import { useState } from 'react'
import { askFamily, familyAvailable, injectPersonal } from '../game/group'
import { portfolioValue } from '../game/market'
import { profile } from '../game/modifiers'
import { useGame, useStore } from '../game/store'
import { equityValue, netWorth } from '../game/valuation'
import { money, pct } from '../ui/format'
import { Btn, Card, Kpi, MoneyInput, Row } from './ui'

export function PersonalScreen() {
  const g = useGame()
  const run = useStore((s) => s.run)
  const setView = useStore((s) => s.setView)
  const [amount, setAmount] = useState(10_000)
  const fam = familyAvailable(g)
  const p = profile(g)
  return (
    <div className="page">
      <h1>
        {p.emoji} Fortune personnelle de {g.playerName}
      </h1>
      <div className="kpi-row">
        <Kpi label="Compte courant" value={money(g.personal.cash)} />
        <Kpi label="Placements perso" value={money(portfolioValue(g, 'perso'))} />
        <Kpi label="Vos parts du groupe" value={money(g.group.playerShare * equityValue(g))} sub={pct(g.group.playerShare)} />
        <Kpi label="Valeur nette totale" value={money(netWorth(g))} help="C'est votre score final." />
      </div>
      <div className="grid-2">
        <Card title="Renflouer le groupe" help="Apport en compte courant : l'argent passe de votre poche à la trésorerie du groupe, sans changer votre part.">
          <Row label="Montant">
            <MoneyInput value={amount} onChange={setAmount} />
          </Row>
          <Btn kind="primary" onClick={() => run((x) => injectPersonal(x, amount))}>
            Injecter dans le groupe
          </Btn>
        </Card>
        <Card title="👪 Demander de l'aide à la famille" help="Argent légal, sans dilution ni intérêts. 3 demandes maximum, espacées d'un an, de moins en moins généreuses.">
          <Row label="Profil">{p.name}</Row>
          <Row label="Demandes déjà faites">{g.personal.familyRequests} / 3</Row>
          <Btn kind="primary" disabled={!!fam} onClick={() => run((x) => askFamily(x))}>
            Appeler la famille
          </Btn>
          {fam && <p className="muted small">{fam}</p>}
        </Card>
      </div>
      <div className="grid-2">
        <Card title="Revenus perçus">
          <Row label="Salaires nets cumulés">{money(g.personal.salaryReceived)}</Row>
          <Row label="Dividendes nets cumulés">{money(g.personal.dividendsReceived)}</Row>
          <Btn small kind="ghost" onClick={() => setView({ id: 'finance' })}>
            Régler salaire et dividendes →
          </Btn>
        </Card>
        <Card title="Placer votre argent">
          <p className="muted">Investissez votre fortune perso en bourse (actions, obligations, crypto) depuis l&apos;onglet Bourse, compte personnel.</p>
          <Btn small onClick={() => setView({ id: 'market' })}>
            Aller à la bourse →
          </Btn>
        </Card>
      </div>
    </div>
  )
}
