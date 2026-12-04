import { useState } from 'react'
import { CONCEPTS, FUND_STRATEGIES, KIND_INFO } from '../data/catalog'
import { createBusiness, creationCost, kindUnlockError } from '../game/setup'
import { useGame, useStore } from '../game/store'
import type { BusinessKind } from '../game/types'
import { money } from '../ui/format'
import { Btn, Card } from './ui'

const KINDS: { kind: BusinessKind; desc: string }[] = [
  { kind: 'retail', desc: 'Une nouvelle enseigne (concept au choix). Ouvrez des établissements, puis franchisez.' },
  { kind: 'tech', desc: 'Un éditeur de logiciel par abonnement. Long à démarrer, potentiel énorme.' },
  { kind: 'industry', desc: 'Usines et lignes de production. Gros investissements, revenus solides.' },
  { kind: 'realestate', desc: 'Achat, location, rénovation et promotion immobilière.' },
  { kind: 'fund', desc: 'Gérez l’argent de clients contre des frais. Licence 300 k€ + 1 M€ de capital. Groupe ≥ 3 M€.' },
  { kind: 'bank', desc: 'Collectez des dépôts et prêtez. Licence 2 M€ + 8 M€ de fonds propres. Groupe ≥ 20 M€.' },
]

export function NewBusinessScreen() {
  const g = useGame()
  const run = useStore((s) => s.run)
  const setView = useStore((s) => s.setView)
  const [kind, setKind] = useState<BusinessKind>('retail')
  const [name, setName] = useState('')
  const [concept, setConcept] = useState('burger')
  const [strategy, setStrategy] = useState<'prudent' | 'balanced' | 'aggressive'>('balanced')
  const blocked = kindUnlockError(g, kind)

  const create = () => {
    const ok = run((x) => createBusiness(x, kind, name || KIND_INFO[kind].name, { concept, product: name, strategy }))
    if (ok) {
      const g2 = useStore.getState().game!
      setView({ id: 'business', bizId: g2.businesses[g2.businesses.length - 1].id })
    }
  }

  return (
    <div className="page">
      <h1>Créer une nouvelle activité</h1>
      <p className="muted">Diversifiez-vous librement : chaque activité partage la trésorerie du groupe.</p>
      <div className="choice-grid">
        {KINDS.map(({ kind: k, desc }) => (
          <button key={k} className={`choice ${kind === k ? 'selected' : ''}`} onClick={() => setKind(k)}>
            <div className="choice-title">
              <span className="emoji">{KIND_INFO[k].emoji}</span> {KIND_INFO[k].name}
            </div>
            <div className="choice-desc">{desc}</div>
            <div className="small">Coût : {money(creationCost(k))}</div>
            {kindUnlockError(g, k) && <span className="badge">🔒 {kindUnlockError(g, k)}</span>}
          </button>
        ))}
      </div>
      <Card>
        <div className="field-row">
          <label>
            {kind === 'tech' ? 'Nom du produit' : 'Nom'}
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={KIND_INFO[kind].name} />
          </label>
          {kind === 'retail' && (
            <label>
              Concept
              <select value={concept} onChange={(e) => setConcept(e.target.value)}>
                {CONCEPTS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — ouverture ≈ {money(c.openCost)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {kind === 'fund' && (
            <label>
              Stratégie
              <select value={strategy} onChange={(e) => setStrategy(e.target.value as typeof strategy)}>
                {Object.entries(FUND_STRATEGIES).map(([k, s]) => (
                  <option key={k} value={k}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <Btn kind="primary" disabled={!!blocked} onClick={create}>
          Créer ({money(creationCost(kind))})
        </Btn>
      </Card>
    </div>
  )
}
