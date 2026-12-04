import { useGame, useStore } from '../game/store'
import { dateLabel, totalTurns } from '../game/util'
import { netWorth, personalWealth } from '../game/valuation'
import { money, pct } from '../ui/format'

export function TopBar() {
  const g = useGame()
  const nextMonth = useStore((s) => s.nextMonth)
  const left = totalTurns(g) - g.turn
  const nw = netWorth(g)
  const prev = g.netWorthHistory[g.netWorthHistory.length - 2]?.netWorth
  const delta = prev !== undefined ? nw - prev : 0
  return (
    <header className="topbar">
      <div className="tb-date">
        <div className="tb-month">{dateLabel(g.startYear, g.turn)}</div>
        <div className="tb-left">
          {left} mois restants · {g.group.name}
        </div>
      </div>
      <div className="tb-stats">
        <div className={`tb-stat ${g.group.cash < 0 ? 'danger' : ''}`}>
          <span>Trésorerie groupe</span>
          <b>{money(g.group.cash)}</b>
        </div>
        <div className="tb-stat">
          <span>Fortune perso</span>
          <b>{money(personalWealth(g))}</b>
        </div>
        <div className="tb-stat">
          <span>Part détenue</span>
          <b>{pct(g.group.playerShare)}</b>
        </div>
        <div className="tb-stat main">
          <span>Valeur nette</span>
          <b>{money(nw)}</b>
          {delta !== 0 && <em className={delta > 0 ? 'pos' : 'neg'}>{money(delta, { sign: true })}</em>}
        </div>
      </div>
      <button className="btn btn-primary next" onClick={nextMonth} disabled={!!g.over} title="Raccourci : touche N">
        {g.dilemmas.length ? 'Décision en attente…' : 'Mois suivant ▶'}
      </button>
    </header>
  )
}
