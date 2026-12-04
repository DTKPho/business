// Types centraux du jeu Hypercroissance.

export type SectorId = 'retail' | 'tech' | 'industry' | 'realestate' | 'finance'
export type BusinessKind = 'retail' | 'tech' | 'industry' | 'realestate' | 'bank' | 'fund'
export type ProfileId = 'heir' | 'student' | 'exec' | 'engineer' | 'chef' | 'trader'
export type DifficultyId = 'easy' | 'normal' | 'hard'
export type ExecPosition = 'daf' | 'cco' | 'cto' | 'drh' | 'coo' | 'legal' | 'cio'
export type SalaryPolicy = 'low' | 'market' | 'generous'
export type Owner = 'perso' | 'group'

export interface MonthStat {
  turn: number
  revenue: number
  costs: number
  profit: number
}

// ---------- Restauration & commerce ----------
export interface RetailSite {
  id: string
  location: string
  openedTurn: number
  lastRevenue: number
  lastCustomers: number
}

export interface RetailData {
  concept: string
  priceLevel: number // multiplicateur du ticket moyen (0.7 – 1.6)
  quality: number // 1 – 5
  marketing: number // € / mois
  reputation: number // 1 – 5
  sites: RetailSite[]
  franchiseEnabled: boolean
  franchises: number
}

// ---------- Tech / SaaS ----------
export interface TechData {
  product: string
  quality: number // 0 – 100
  features: string[]
  devProject: { featureId: string; progress: number } | null
  techDebt: number // 0 – 100
  refactorShare: number // 0 – 0.5
  infraLevel: number // 1 – 7
  freeUsers: number
  paidUsers: number
  enterpriseClients: number
  price: number // € / mois plan Pro
  enterprisePrice: number
  freemium: boolean
  marketing: number
  outage: boolean
  lastSignups: number
  lastChurn: number
}

// ---------- Industrie ----------
export interface ProductionLine {
  id: string
  productId: string
  level: number // 1 – 3
  wear: number // 0 – 100
  active: boolean
  lastOutput: number
  broken: boolean
}

export interface Factory {
  id: string
  type: string
  lines: ProductionLine[]
}

export interface SupplyContract {
  material: string
  price: number
  untilTurn: number
}

export interface IndustryData {
  factories: Factory[]
  stock: Record<string, number>
  autoBuy: boolean
  produceToDemand: boolean
  priceMult: Record<string, number>
  sell: Record<string, boolean>
  distribution: string[] // produits référencés en grande distribution
  exportLicense: boolean
  marketing: number
  preventiveMaintenance: boolean
  contracts: SupplyContract[]
  lastSales: Record<string, number>
  lastProduction: Record<string, number>
}

// ---------- Immobilier ----------
export interface Property {
  id: string
  type: string
  city: string
  address: string
  surface: number
  condition: number // 1 à rénover, 2 correct, 3 neuf
  rented: boolean
  renovatingUntil: number | null
  boughtFor: number
}

export interface Listing extends Property {
  askPrice: number
  expiresTurn: number
}

export interface LandListing {
  id: string
  city: string
  surface: number // m² constructibles
  askPrice: number
  expiresTurn: number
}

export interface DevProject {
  id: string
  city: string
  surface: number
  startTurn: number
  endTurn: number
  monthlyCost: number
  lotsTotal: number
  lotsSold: number
  phase: 'permit' | 'build' | 'selling'
  permitUntil: number
}

export interface RealEstateData {
  properties: Property[]
  projects: DevProject[]
  rentIncome: number
}

// ---------- Banque ----------
export interface BankData {
  capital: number
  deposits: number
  loans: number
  depositRate: number
  lendingRate: number
  lastDefaults: number
}

// ---------- Fonds ----------
export interface FundData {
  strategy: 'prudent' | 'balanced' | 'aggressive'
  seed: number // capital propre du groupe
  external: number // argent des clients
  perf12: number[] // rendements mensuels
  lastReturn: number
}

export interface Business {
  id: string
  name: string
  kind: BusinessKind
  foundedTurn: number
  staff: Record<string, number>
  history: MonthStat[]
  valuation: number
  retail?: RetailData
  tech?: TechData
  industry?: IndustryData
  realestate?: RealEstateData
  bank?: BankData
  fund?: FundData
}

export interface Loan {
  id: string
  label: string
  remaining: number
  rate: number // annuel, en %
  monthsLeft: number
  payment: number
}

export interface Investor {
  name: string
  share: number
  round: string
  turn: number
  amount: number
}

export interface Executive {
  id: string
  name: string
  position: ExecPosition
  skill: number // 1 – 5
  salary: number
  trait: string
}

export interface Holding {
  symbol: string
  qty: number
  avgCost: number
}

export interface Stock {
  symbol: string
  name: string
  sector: SectorId | 'crypto' | 'bond' | 'index'
  price: number
  history: number[]
  vol: number
  drift: number
  dividendYield: number
}

export interface SubsidyApplication {
  id: string
  subsidyId: string
  resolveTurn: number
}

export interface DilemmaOption {
  label: string
  detail: string
}

export interface PendingDilemma {
  id: string
  defId: string
  title: string
  text: string
  options: DilemmaOption[]
  data: Record<string, string | number>
}

export interface LogEntry {
  turn: number
  kind: 'info' | 'good' | 'bad' | 'news' | 'legal'
  text: string
}

export interface IllegalState {
  taxFraud: number // 0 – 3
  blackWork: number // 0 – 0.5
  bribes: number // € / mois
  suspicion: number // 0 – 100
  gainsSinceAudit: number
  audits: number
}

export interface Trend {
  value: number
  target: number
  headline: string
}

export interface Group {
  name: string
  cash: number
  loans: Loan[]
  playerShare: number
  investors: Investor[]
  listed: boolean
  sentiment: number
  lastRoundTurn: number
  ceoSalary: number
  salaryPolicy: SalaryPolicy
  insurance: boolean
  negativeMonths: number
  lossMonths: number
  subsidiesReceived: string[]
  applications: SubsidyApplication[]
  unlocked: string[]
}

export interface Personal {
  cash: number
  familyRequests: number
  lastFamilyTurn: number
  salaryReceived: number
  dividendsReceived: number
}

export interface NetWorthPoint {
  turn: number
  netWorth: number
  groupValue: number
  personal: number
  revenue: number
  profit: number
}

export interface GameOver {
  reason: 'time' | 'bankrupt' | 'prison' | 'evicted' | 'quit'
  text: string
  finalNetWorth: number
  score: number
}

export interface Game {
  version: number
  turn: number // 0 = janvier de l'année de départ
  startYear: number
  durationYears: number
  profile: ProfileId
  difficulty: DifficultyId
  playerName: string
  cheated: boolean
  cheatMode: boolean
  group: Group
  personal: Personal
  businesses: Business[]
  execs: Executive[]
  candidates: Executive[]
  holdings: Record<Owner, Holding[]>
  stocks: Stock[]
  rawPrices: Record<string, number>
  trends: Record<SectorId, Trend>
  baseRate: number
  listings: Listing[]
  lands: LandListing[]
  illegal: IllegalState
  dilemmas: PendingDilemma[]
  log: LogEntry[]
  netWorthHistory: NetWorthPoint[]
  lastReport: MonthlyReport | null
  over: GameOver | null
  idSeq: number
}

export interface MonthlyReport {
  turn: number
  revenue: number
  costs: number
  profit: number
  tax: number
  interest: number
  netWorthDelta: number
  lines: { label: string; value: number }[]
}
