import { useEffect } from 'react'
import { Dashboard } from './components/Dashboard'
import { BusinessScreen } from './components/business/BusinessScreen'
import { FinanceScreen } from './components/FinanceScreen'
import { GreyScreen } from './components/GreyScreen'
import { HelpScreen } from './components/HelpScreen'
import { JournalScreen } from './components/JournalScreen'
import { MarketScreen } from './components/MarketScreen'
import { ConfirmModal, DilemmaModal, GameOverModal, ReportModal } from './components/Modals'
import { NewBusinessScreen } from './components/NewBusinessScreen'
import { NewGame } from './components/NewGame'
import { PersonalScreen } from './components/PersonalScreen'
import { SettingsScreen } from './components/SettingsScreen'
import { Sidebar } from './components/Sidebar'
import { TeamScreen } from './components/TeamScreen'
import { TopBar } from './components/TopBar'
import { useStore } from './game/store'

export default function App() {
  const game = useStore((s) => s.game)
  const view = useStore((s) => s.view)
  const toasts = useStore((s) => s.toasts)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA') return
      if ((e.key === 'Enter' && (e.metaKey || e.ctrlKey)) || e.key === 'n') useStore.getState().nextMonth()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      {!game ? (
        <NewGame />
      ) : (
        <div className="layout">
          <Sidebar />
          <div className="main">
            <TopBar />
            <main className="content">
              {view.id === 'dashboard' && <Dashboard />}
              {view.id === 'business' && <BusinessScreen bizId={view.bizId} />}
              {view.id === 'new-business' && <NewBusinessScreen />}
              {view.id === 'finance' && <FinanceScreen />}
              {view.id === 'market' && <MarketScreen />}
              {view.id === 'team' && <TeamScreen />}
              {view.id === 'personal' && <PersonalScreen />}
              {view.id === 'grey' && <GreyScreen />}
              {view.id === 'journal' && <JournalScreen />}
              {view.id === 'help' && <HelpScreen />}
              {view.id === 'settings' && <SettingsScreen />}
            </main>
          </div>
          <ReportModal />
          <DilemmaModal />
          <GameOverModal />
          <ConfirmModal />
        </div>
      )}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.text}
          </div>
        ))}
      </div>
    </>
  )
}
