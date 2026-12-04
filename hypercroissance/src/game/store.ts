import { create } from 'zustand'
import { newGame, SAVE_VERSION, type NewGameOptions } from './setup'
import { advanceMonth } from './turn'
import type { DifficultyId, Game, ProfileId } from './types'

const SAVE_KEY = 'hypercroissance.save'
const SCORES_KEY = 'hypercroissance.scores'

export interface ScoreEntry {
  date: string
  player: string
  group: string
  profile: ProfileId
  difficulty: DifficultyId
  years: number
  months: number
  netWorth: number
  score: number
  cheated: boolean
  reason: string
}

export type View =
  | { id: 'dashboard' }
  | { id: 'business'; bizId: string }
  | { id: 'new-business' }
  | { id: 'finance' }
  | { id: 'market' }
  | { id: 'team' }
  | { id: 'personal' }
  | { id: 'grey' }
  | { id: 'journal' }
  | { id: 'help' }
  | { id: 'settings' }

interface Toast {
  id: number
  text: string
  kind: 'error' | 'info'
}

interface Store {
  game: Game | null
  view: View
  toasts: Toast[]
  scores: ScoreEntry[]
  showReport: boolean
  confirm: { text: string; onYes: () => void } | null
  ask: (text: string, onYes: () => void) => void
  closeConfirm: () => void
  start: (o: NewGameOptions) => void
  run: (fn: (g: Game) => string | void, success?: string) => boolean
  nextMonth: () => void
  setView: (v: View) => void
  toast: (text: string, kind?: Toast['kind']) => void
  dismissReport: () => void
  exitToMenu: () => void
  importSave: (json: string) => string | void
}

function loadGame(): Game | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    const g = JSON.parse(raw) as Game
    return g.version === SAVE_VERSION ? g : null
  } catch {
    return null
  }
}

function loadScores(): ScoreEntry[] {
  try {
    return JSON.parse(localStorage.getItem(SCORES_KEY) ?? '[]') as ScoreEntry[]
  } catch {
    return []
  }
}

function persist(g: Game | null) {
  try {
    if (g) localStorage.setItem(SAVE_KEY, JSON.stringify(g))
    else localStorage.removeItem(SAVE_KEY)
  } catch {
    /* stockage plein ou indisponible */
  }
}

let toastSeq = 0

export const useStore = create<Store>((set, get) => ({
  game: loadGame(),
  view: { id: 'dashboard' },
  toasts: [],
  scores: loadScores(),
  showReport: false,
  confirm: null,

  ask: (text, onYes) => set({ confirm: { text, onYes } }),
  closeConfirm: () => set({ confirm: null }),

  start: (o) => {
    const g = newGame(o)
    persist(g)
    set({ game: g, view: { id: 'dashboard' }, showReport: false })
  },

  run: (fn, success) => {
    const cur = get().game
    if (!cur) return false
    const g = structuredClone(cur)
    const err = fn(g)
    if (err) {
      get().toast(err, 'error')
      return false
    }
    persist(g)
    set({ game: g })
    if (success) get().toast(success)
    return true
  },

  nextMonth: () => {
    const cur = get().game
    if (!cur) return
    const g = structuredClone(cur)
    const err = advanceMonth(g)
    if (err) {
      get().toast(err, 'error')
      return
    }
    persist(g)
    set({ game: g, showReport: true })
    if (g.over) {
      const entry: ScoreEntry = {
        date: new Date().toISOString(),
        player: g.playerName,
        group: g.group.name,
        profile: g.profile,
        difficulty: g.difficulty,
        years: g.durationYears,
        months: g.turn,
        netWorth: g.over.finalNetWorth,
        score: g.over.score,
        cheated: g.cheated,
        reason: g.over.reason,
      }
      const scores = [...get().scores, entry].sort((a, b) => b.score - a.score).slice(0, 30)
      try {
        localStorage.setItem(SCORES_KEY, JSON.stringify(scores))
      } catch {
        /* stockage indisponible */
      }
      set({ scores })
    }
  },

  setView: (view) => set({ view }),

  toast: (text, kind = 'info') => {
    const id = ++toastSeq
    set({ toasts: [...get().toasts, { id, text, kind }] })
    setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 3800)
  },

  dismissReport: () => set({ showReport: false }),

  exitToMenu: () => {
    persist(null)
    set({ game: null, view: { id: 'dashboard' } })
  },

  importSave: (json) => {
    try {
      const g = JSON.parse(json) as Game
      if (g.version !== SAVE_VERSION || !g.group) return 'Fichier de sauvegarde invalide.'
      persist(g)
      set({ game: g, view: { id: 'dashboard' } })
    } catch {
      return 'Fichier illisible.'
    }
  },
}))

export const useGame = () => useStore((s) => s.game!)
