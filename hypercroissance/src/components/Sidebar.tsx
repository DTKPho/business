import { KIND_INFO } from '../data/catalog'
import { useGame, useStore, type View } from '../game/store'
import { money } from '../ui/format'

export function Sidebar() {
  const g = useGame()
  const view = useStore((s) => s.view)
  const setView = useStore((s) => s.setView)
  const item = (v: View, label: string, icon: string, extra?: string) => {
    const active = v.id === view.id && (v.id !== 'business' || (view.id === 'business' && v.bizId === view.bizId))
    return (
      <button key={v.id + ('bizId' in v ? v.bizId : '')} className={`nav-item ${active ? 'active' : ''}`} onClick={() => setView(v)}>
        <span className="nav-icon">{icon}</span>
        <span className="nav-label">{label}</span>
        {extra && <span className="nav-extra">{extra}</span>}
      </button>
    )
  }
  return (
    <nav className="sidebar">
      <div className="brand">
        <span className="logo-mark">▲</span> Hypercroissance
      </div>
      <div className="nav-group">
        {item({ id: 'dashboard' }, 'Tableau de bord', '📊')}
      </div>
      <div className="nav-title">Activités</div>
      <div className="nav-group">
        {g.businesses.map((b) => item({ id: 'business', bizId: b.id }, b.name, KIND_INFO[b.kind].emoji, money(b.valuation)))}
        {item({ id: 'new-business' }, 'Nouvelle activité', '＋')}
      </div>
      <div className="nav-title">Groupe</div>
      <div className="nav-group">
        {item({ id: 'finance' }, 'Finance & capital', '🏦')}
        {item({ id: 'market' }, 'Bourse', '📈')}
        {item({ id: 'team' }, 'Équipe dirigeante', '👔')}
        {item({ id: 'personal' }, 'Fortune personnelle', '💎')}
        {item({ id: 'grey' }, 'Zone grise', '🕶️', g.illegal.suspicion > 40 ? '⚠' : undefined)}
      </div>
      <div className="nav-title">Divers</div>
      <div className="nav-group">
        {item({ id: 'journal' }, 'Journal', '📰')}
        {item({ id: 'help' }, 'Aide', '❓')}
        {item({ id: 'settings' }, 'Options & triche', '⚙️')}
      </div>
      {g.cheatMode && <div className="cheat-flag">Mode triche actif</div>}
    </nav>
  )
}
