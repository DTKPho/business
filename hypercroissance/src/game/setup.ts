import {
  BANK_LICENSE_COST,
  BANK_MIN_CAPITAL,
  CREATION_COST,
  FUND_LICENSE_COST,
  FUND_MIN_SEED,
  KIND_INFO,
  MATERIALS,
  STOCK_DEFS,
} from '../data/catalog'
import { difficultyById, profileById } from '../data/profiles'
import { refreshCandidates } from './group'
import { refreshListings } from './market'
import type { Business, BusinessKind, DifficultyId, Game, ProfileId, SectorId, Stock } from './types'
import { gauss, log, nextId } from './util'
import { businessValuation, groupValue } from './valuation'

export const SAVE_VERSION = 1

export interface BusinessOptions {
  concept?: string
  product?: string
  strategy?: 'prudent' | 'balanced' | 'aggressive'
}

export interface NewGameOptions extends BusinessOptions {
  playerName: string
  groupName: string
  profile: ProfileId
  difficulty: DifficultyId
  years: number
  kind: BusinessKind
  businessName: string
  initialCapital: number
}

export function startingCash(profile: ProfileId, difficulty: DifficultyId) {
  return Math.round(profileById(profile).personalCash * difficultyById(difficulty).cashMult)
}

export function newGame(o: NewGameOptions): Game {
  const trend = () => ({ value: 1, target: 1, headline: '' })
  const perso = startingCash(o.profile, o.difficulty)
  const capital = Math.min(perso, Math.max(0, o.initialCapital))
  const g: Game = {
    version: SAVE_VERSION,
    turn: 0,
    startYear: 2027,
    durationYears: o.years,
    profile: o.profile,
    difficulty: o.difficulty,
    playerName: o.playerName || 'Vous',
    cheated: false,
    cheatMode: false,
    group: {
      name: o.groupName || 'Mon Groupe',
      cash: capital,
      loans: [],
      playerShare: 1,
      investors: [],
      listed: false,
      sentiment: 1,
      lastRoundTurn: -99,
      ceoSalary: 0,
      salaryPolicy: 'market',
      insurance: false,
      negativeMonths: 0,
      lossMonths: 0,
      subsidiesReceived: [],
      applications: [],
      unlocked: [],
    },
    personal: { cash: perso - capital, familyRequests: 0, lastFamilyTurn: -99, salaryReceived: 0, dividendsReceived: 0 },
    businesses: [],
    execs: [],
    candidates: [],
    holdings: { perso: [], group: [] },
    stocks: STOCK_DEFS.map((s) => {
      const history: number[] = []
      let p: number = s.price
      for (let i = 0; i < 24; i++) {
        history.unshift(p)
        p = Math.max(0.5, p / (1 + s.drift + gauss() * s.vol))
      }
      return { ...s, price: s.price as number, history } as Stock
    }),
    rawPrices: Object.fromEntries(MATERIALS.map((m) => [m.id, m.base])),
    trends: { retail: trend(), tech: trend(), industry: trend(), realestate: trend(), finance: trend() } as Record<SectorId, ReturnType<typeof trend>>,
    baseRate: 2.5,
    listings: [],
    lands: [],
    illegal: { taxFraud: 0, blackWork: 0, bribes: 0, suspicion: 0, gainsSinceAudit: 0, audits: 0 },
    dilemmas: [],
    log: [],
    netWorthHistory: [],
    lastReport: null,
    over: null,
    idSeq: 0,
  }
  refreshCandidates(g)
  refreshListings(g, true)
  const err = createBusiness(g, o.kind, o.businessName, o, true)
  if (err) log(g, 'bad', err)
  log(g, 'info', `Bienvenue, ${g.playerName}. ${g.group.name} est immatriculé. Objectif : faire exploser votre fortune en ${o.years} ans.`)
  g.netWorthHistory.push({ turn: -1, netWorth: perso, groupValue: groupValue(g), personal: g.personal.cash, revenue: 0, profit: 0 })
  return g
}

export function kindUnlockError(g: Game, kind: BusinessKind): string | null {
  if (g.cheatMode) return null
  const v = groupValue(g)
  if (kind === 'fund' && v < 3_000_000 && !g.group.unlocked.includes('fund')) return 'Débloqué quand le groupe vaut 3 M€.'
  if (kind === 'bank' && v < 20_000_000 && !g.group.unlocked.includes('bank')) return 'Débloqué quand le groupe vaut 20 M€.'
  return null
}

export function creationCost(kind: BusinessKind) {
  if (kind === 'bank') return BANK_LICENSE_COST + BANK_MIN_CAPITAL
  if (kind === 'fund') return FUND_LICENSE_COST + FUND_MIN_SEED
  return CREATION_COST[kind]
}

export function createBusiness(g: Game, kind: BusinessKind, name: string, o: BusinessOptions, free = false): string | void {
  const blocked = kindUnlockError(g, kind)
  if (blocked) return blocked
  const cost = free ? 0 : creationCost(kind)
  if (g.group.cash < cost) return `Il faut ${Math.round(cost / 1000).toLocaleString('fr-FR')} k€ de trésorerie.`
  g.group.cash -= cost
  const b: Business = {
    id: nextId(g, 'b'),
    name: name.trim() || KIND_INFO[kind].name,
    kind,
    foundedTurn: g.turn,
    staff: {},
    history: [],
    valuation: 0,
  }
  switch (kind) {
    case 'retail':
      b.retail = { concept: o.concept ?? 'cafe', priceLevel: 1, quality: 3, marketing: 0, reputation: 3, sites: [], franchiseEnabled: false, franchises: 0 }
      break
    case 'tech':
      b.tech = {
        product: o.product?.trim() || b.name,
        quality: 8,
        features: [],
        devProject: { featureId: 'mvp', progress: 0 },
        techDebt: 5,
        refactorShare: 0,
        infraLevel: 1,
        freeUsers: 0,
        paidUsers: 0,
        enterpriseClients: 0,
        price: 29,
        enterprisePrice: 1_500,
        freemium: true,
        marketing: 0,
        outage: false,
        lastSignups: 0,
        lastChurn: 0,
      }
      break
    case 'industry':
      b.industry = {
        factories: [],
        stock: {},
        autoBuy: true,
        produceToDemand: true,
        priceMult: {},
        sell: {},
        distribution: [],
        exportLicense: false,
        marketing: 0,
        preventiveMaintenance: false,
        contracts: [],
        lastSales: {},
        lastProduction: {},
      }
      break
    case 'realestate':
      b.realestate = { properties: [], projects: [], rentIncome: 0 }
      break
    case 'bank':
      b.bank = { capital: BANK_MIN_CAPITAL, deposits: 0, loans: 0, depositRate: Math.max(0.5, g.baseRate - 0.5), lendingRate: g.baseRate + 3, lastDefaults: 0 }
      b.staff.bankers = 5
      break
    case 'fund':
      b.fund = { strategy: o.strategy ?? 'balanced', seed: FUND_MIN_SEED, external: 0, perf12: [], lastReturn: 0 }
      b.staff.analysts = 1
      break
  }
  g.businesses.push(b)
  b.valuation = businessValuation(g, b)
  if (!free) log(g, 'good', `Nouvelle activité créée : ${b.name} (${KIND_INFO[kind].name}).`)
}
