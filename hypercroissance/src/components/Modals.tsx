import { resolveDilemma } from '../game/events'
import { useGame, useStore } from '../game/store'
import { dateLabel } from '../game/util'
import { difficulty } from '../game/modifiers'
import { money } from '../ui/format'
import { Btn } from './ui'

export function ReportModal() {
  const g = useGame()
  const show = useStore((s) => s.showReport)
  const dismiss = useStore((s) => s.dismissReport)
  const r = g.lastReport
  if (!show || !r || g.dilemmas.length || g.over) return null
  const news = g.log.filter((l) => l.turn === r.turn)
  return (
    <div className="modal-bg" onClick={dismiss}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Bilan de {dateLabel(g.startYear, r.turn)}</h2>
        <div className="report-kpis">
          <div>
            <span>Chiffre d&apos;affaires</span>
            <b>{money(r.revenue)}</b>
          </div>
          <div>
            <span>Résultat net</span>
            <b className={r.profit >= 0 ? 'pos' : 'neg'}>{money(r.profit, { sign: true })}</b>
          </div>
          <div>
            <span>Valeur nette</span>
            <b className={r.netWorthDelta >= 0 ? 'pos' : 'neg'}>{money(r.netWorthDelta, { sign: true })}</b>
          </div>
        </div>
        <table className="table compact">
          <tbody>
            {r.lines.map((l, i) => (
              <tr key={i}>
                <td>{l.label}</td>
                <td className={`r ${l.value >= 0 ? 'pos' : 'neg'}`}>{money(l.value, { sign: true })}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {news.length > 0 && (
          <ul className="log-list">
            {news.slice(0, 8).map((l, i) => (
              <li key={i} className={`log-${l.kind}`}>
                {l.text}
              </li>
            ))}
          </ul>
        )}
        <div className="modal-actions">
          <Btn kind="primary" onClick={dismiss}>
            Continuer
          </Btn>
        </div>
      </div>
    </div>
  )
}

export function DilemmaModal() {
  const g = useGame()
  const run = useStore((s) => s.run)
  const d = g.dilemmas[0]
  if (!d || g.over) return null
  return (
    <div className="modal-bg">
      <div className="modal dilemma">
        <div className="dilemma-tag">Décision</div>
        <h2>{d.title}</h2>
        <p>{d.text}</p>
        <div className="dilemma-options">
          {d.options.map((o, i) => (
            <button key={i} className="dilemma-option" onClick={() => run((x) => resolveDilemma(x, d.id, i))}>
              <b>{o.label}</b>
              <span>{o.detail}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export function GameOverModal() {
  const g = useGame()
  const exit = useStore((s) => s.exitToMenu)
  const scores = useStore((s) => s.scores)
  if (!g.over) return null
  const o = g.over
  const rank = scores.findIndex((s) => s.score === o.score && s.months === g.turn) + 1
  const titles = { time: '🏁 Fin de partie', bankrupt: '💀 Faillite', prison: '🚔 Prison', evicted: '🚪 Évincé·e', quit: '🏖️ Retraite' }
  const exportSave = () => {
    const blob = new Blob([JSON.stringify(g)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `hypercroissance-fin-${g.group.name}.json`
    a.click()
  }
  return (
    <div className="modal-bg">
      <div className="modal gameover">
        <h2>{titles[o.reason]}</h2>
        <p>{o.text}</p>
        <div className="final">
          <span>Fortune finale</span>
          <b>{money(o.finalNetWorth)}</b>
          <span>
            Score ({difficulty(g).name}, ×{difficulty(g).scoreMult.toLocaleString('fr-FR')})
          </span>
          <b className="score">{o.score.toLocaleString('fr-FR')}</b>
          {g.cheated && <span className="badge bad">Partie marquée « triche »</span>}
          {rank > 0 && <span className="muted">Classement : {rank}ᵉ de vos meilleures parties</span>}
        </div>
        <div className="modal-actions">
          <Btn onClick={exportSave}>Exporter la partie</Btn>
          <Btn kind="primary" onClick={exit}>
            Nouvelle partie
          </Btn>
        </div>
      </div>
    </div>
  )
}

export function ConfirmModal() {
  const c = useStore((s) => s.confirm)
  const close = useStore((s) => s.closeConfirm)
  if (!c) return null
  return (
    <div className="modal-bg" onClick={close}>
      <div className="modal confirm" onClick={(e) => e.stopPropagation()}>
        <p>{c.text}</p>
        <div className="modal-actions">
          <Btn kind="ghost" onClick={close}>
            Annuler
          </Btn>
          <Btn
            kind="primary"
            onClick={() => {
              close()
              c.onYes()
            }}
          >
            Confirmer
          </Btn>
        </div>
      </div>
    </div>
  )
}
