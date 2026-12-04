import { EXEC_TRAITS, POSITIONS } from '../data/catalog'
import { fireExec, headhunt, hireExec } from '../game/group'
import { useGame, useStore } from '../game/store'
import type { Executive, ExecPosition } from '../game/types'
import { money } from '../ui/format'
import { Btn, Card } from './ui'

const traitName = (id: string) => EXEC_TRAITS.find((t) => t.id === id)
const starsOf = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)

function ExecCard({ e, action }: { e: Executive; action: React.ReactNode }) {
  const t = traitName(e.trait)
  return (
    <div className="exec">
      <div className="exec-head">
        <b>{e.name}</b>
        <span className="stars">{starsOf(e.skill)}</span>
      </div>
      <div className="small">{POSITIONS[e.position].name}</div>
      <div className="muted small">
        {money(e.salary)}/mois · <span title={t?.desc}>{t?.name}</span> ({t?.desc})
      </div>
      {action}
    </div>
  )
}

export function TeamScreen() {
  const g = useGame()
  const run = useStore((s) => s.run)
  const ask = useStore((s) => s.ask)
  const positions = Object.keys(POSITIONS) as ExecPosition[]
  return (
    <div className="page">
      <h1>Équipe dirigeante</h1>
      <p className="muted">Les cadres donnent des bonus à tout le groupe. Un seul par poste. Recrutement : 2 mois de salaire ; départ : 3 mois d&apos;indemnités.</p>
      <Card title="Comité de direction">
        <div className="exec-grid">
          {positions.map((p) => {
            const e = g.execs.find((x) => x.position === p)
            return e ? (
              <ExecCard
                key={p}
                e={e}
                action={
                  <Btn small kind="ghost" onClick={() => ask(`Licencier ${e.name} ?`, () => run((x) => fireExec(x, e.id)))}>
                    Se séparer
                  </Btn>
                }
              />
            ) : (
              <div key={p} className="exec vacant">
                <b>Poste vacant</b>
                <div className="small">{POSITIONS[p].name}</div>
                <div className="muted small">{POSITIONS[p].effect}</div>
              </div>
            )
          })}
        </div>
      </Card>
      <Card title="Candidats disponibles" actions={<Btn small onClick={() => run((x) => headhunt(x))}>Chasseur de têtes (20 k€)</Btn>} help="La liste se renouvelle tous les 6 mois.">
        <div className="exec-grid">
          {g.candidates.map((c) => (
            <ExecCard
              key={c.id}
              e={c}
              action={
                <Btn small kind="primary" onClick={() => run((x) => hireExec(x, c.id))}>
                  Recruter ({money(c.salary * 2)})
                </Btn>
              }
            />
          ))}
        </div>
      </Card>
      <Card title="Effets des postes">
        <ul className="plain">
          {positions.map((p) => (
            <li key={p}>
              <b>{POSITIONS[p].name}</b> — {POSITIONS[p].effect}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
