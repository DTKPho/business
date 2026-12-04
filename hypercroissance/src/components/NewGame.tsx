import { useState } from 'react'
import { CONCEPTS, SECTORS } from '../data/catalog'
import { DIFFICULTIES, PROFILES, profileById, difficultyById } from '../data/profiles'
import { startingCash } from '../game/setup'
import { useStore } from '../game/store'
import type { BusinessKind, DifficultyId, ProfileId, SectorId } from '../game/types'
import { money } from '../ui/format'
import { Btn, Slider } from './ui'

const sectorKind: Record<string, BusinessKind> = { retail: 'retail', tech: 'tech', industry: 'industry', realestate: 'realestate' }

export function NewGame() {
  const start = useStore((s) => s.start)
  const scores = useStore((s) => s.scores)
  const importSave = useStore((s) => s.importSave)
  const toast = useStore((s) => s.toast)
  const [playerName, setPlayerName] = useState('')
  const [groupName, setGroupName] = useState('')
  const [profile, setProfile] = useState<ProfileId>('exec')
  const [difficulty, setDifficulty] = useState<DifficultyId>('normal')
  const [years, setYears] = useState(10)
  const [sector, setSector] = useState<SectorId>('retail')
  const [concept, setConcept] = useState('cafe')
  const [businessName, setBusinessName] = useState('')
  const [capitalShare, setCapitalShare] = useState(0.9)

  const cash = startingCash(profile, difficulty)
  const capital = Math.round(cash * capitalShare)

  const onImport = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json'
    input.onchange = async () => {
      const f = input.files?.[0]
      if (!f) return
      const err = importSave(await f.text())
      if (err) toast(err, 'error')
    }
    input.click()
  }

  return (
    <div className="newgame">
      <header className="ng-hero">
        <div className="logo-big">
          <span className="logo-mark">▲</span> Hypercroissance
        </div>
        <p>Partez de rien, bâtissez un empire, faites exploser votre fortune. Vite.</p>
      </header>

      <div className="ng-grid">
        <section className="card">
          <h2>1. Qui êtes-vous ?</h2>
          <div className="field-row">
            <label>
              Votre nom
              <input value={playerName} onChange={(e) => setPlayerName(e.target.value)} placeholder="Alex Martin" />
            </label>
            <label>
              Nom du groupe
              <input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="Martin Holding" />
            </label>
          </div>
          <div className="choice-grid">
            {PROFILES.map((p) => (
              <button key={p.id} className={`choice ${profile === p.id ? 'selected' : ''}`} onClick={() => setProfile(p.id)}>
                <div className="choice-title">
                  <span className="emoji">{p.emoji}</span> {p.name}
                </div>
                <div className="choice-desc">{p.desc}</div>
                <ul className="perks">
                  {p.perks.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>2. Règles de la partie</h2>
          <div className="choice-row">
            {DIFFICULTIES.map((d) => (
              <button key={d.id} className={`choice small ${difficulty === d.id ? 'selected' : ''}`} onClick={() => setDifficulty(d.id)}>
                <div className="choice-title">{d.name}</div>
                <div className="choice-desc">{d.desc}</div>
              </button>
            ))}
          </div>
          <div className="field">
            <span>Durée de la partie</span>
            <Slider value={years} onChange={setYears} min={3} max={20} step={1} format={(v) => `${v} ans (${v * 12} tours)`} />
          </div>

          <h2>3. Votre première activité</h2>
          <div className="choice-row">
            {SECTORS.map((s) => (
              <button key={s.id} className={`choice small ${sector === s.id ? 'selected' : ''}`} onClick={() => setSector(s.id)}>
                <div className="choice-title">
                  <span className="emoji">{s.emoji}</span> {s.name}
                </div>
                <div className="choice-desc">{s.desc}</div>
              </button>
            ))}
          </div>
          {sector === 'retail' && (
            <div className="field">
              <span>Concept</span>
              <select value={concept} onChange={(e) => setConcept(e.target.value)}>
                {CONCEPTS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — ouverture ≈ {money(c.openCost)} — {c.desc}
                  </option>
                ))}
              </select>
            </div>
          )}
          <label className="field">
            <span>{sector === 'tech' ? 'Nom du produit' : 'Nom de l’activité'}</span>
            <input
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder={sector === 'tech' ? 'Flowly' : sector === 'retail' ? 'Le Comptoir' : sector === 'industry' ? 'Ateliers Martin' : 'Martin Patrimoine'}
            />
          </label>
          <div className="field">
            <span>Capital apporté au groupe (sur {money(cash)} de fortune perso)</span>
            <Slider value={capitalShare} onChange={setCapitalShare} min={0} max={1} step={0.05} format={() => money(capital)} />
          </div>
          <p className="muted small">
            {profileById(profile).emoji} {profileById(profile).name} · {difficultyById(difficulty).name} · Vous gardez {money(cash - capital)} sur votre compte perso.
          </p>
          <Btn
            kind="primary"
            onClick={() =>
              start({
                playerName,
                groupName,
                profile,
                difficulty,
                years,
                kind: sectorKind[sector],
                businessName: businessName || (sector === 'tech' ? 'Flowly' : sector === 'retail' ? 'Le Comptoir' : sector === 'industry' ? 'Ateliers' : 'Patrimoine'),
                concept,
                product: businessName || 'Flowly',
                initialCapital: capital,
              })
            }
          >
            Lancer l&apos;aventure ▶
          </Btn>
          <Btn kind="ghost" onClick={onImport}>
            Importer une sauvegarde…
          </Btn>
        </section>
      </div>

      {scores.length > 0 && (
        <section className="card scores">
          <h2>🏆 Meilleurs scores</h2>
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Joueur</th>
                <th>Profil</th>
                <th>Difficulté</th>
                <th>Durée</th>
                <th className="r">Fortune finale</th>
                <th className="r">Score</th>
                <th>Fin</th>
              </tr>
            </thead>
            <tbody>
              {scores.slice(0, 10).map((s, i) => (
                <tr key={s.date}>
                  <td>{i + 1}</td>
                  <td>
                    {s.player} <span className="muted">({s.group})</span>
                  </td>
                  <td>{profileById(s.profile).name}</td>
                  <td>{difficultyById(s.difficulty).name}</td>
                  <td>
                    {Math.floor(s.months / 12)} / {s.years} ans
                  </td>
                  <td className="r">{money(s.netWorth)}</td>
                  <td className="r">
                    <b>{s.score.toLocaleString('fr-FR')}</b>
                    {s.cheated && <span className="badge bad"> triche</span>}
                  </td>
                  <td>{{ time: 'Terme', bankrupt: 'Faillite', prison: 'Prison', evicted: 'Évincé·e', quit: 'Retraite' }[s.reason] ?? s.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  )
}
