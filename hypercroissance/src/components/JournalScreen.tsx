import { useState } from 'react'
import { useGame } from '../game/store'
import type { LogEntry } from '../game/types'
import { shortLabel } from './Dashboard'
import { Card, Tabs } from './ui'

type Filter = 'all' | LogEntry['kind']

export function JournalScreen() {
  const g = useGame()
  const [filter, setFilter] = useState<Filter>('all')
  const entries = g.log.filter((l) => filter === 'all' || l.kind === filter)
  return (
    <div className="page">
      <h1>Journal</h1>
      <Tabs
        value={filter}
        onChange={setFilter}
        tabs={[
          { id: 'all', label: 'Tout' },
          { id: 'good', label: 'Bonnes nouvelles' },
          { id: 'bad', label: 'Problèmes' },
          { id: 'news', label: 'Actualité' },
          { id: 'legal', label: 'Juridique' },
          { id: 'info', label: 'Opérations' },
        ]}
      />
      <Card>
        <ul className="log-list">
          {entries.map((l, i) => (
            <li key={i} className={`log-${l.kind}`}>
              <span className="log-date">{shortLabel(g, l.turn)}</span> {l.text}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
