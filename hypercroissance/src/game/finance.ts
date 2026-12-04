import { FUND_STRATEGIES } from '../data/catalog'
import { execPower, profile, staffEfficiency } from './modifiers'
import type { Business, Game } from './types'
import { clamp, gauss, log, rand } from './util'

export function bankNeeds(b: Business) {
  return { bankers: Math.ceil(b.bank!.loans / 3_000_000) }
}

export function fundNeeds(b: Business) {
  const f = b.fund!
  return { analysts: Math.max(1, Math.ceil((f.seed + f.external) / 40_000_000)) }
}

export function simulateBank(g: Game, b: Business) {
  const bk = b.bank!
  const base = g.baseRate
  const trend = g.trends.finance.value
  const needs = bankNeeds(b)
  const staffRatio = needs.bankers === 0 ? 1 : clamp(((b.staff.bankers ?? 0) / needs.bankers) * staffEfficiency(g), 0.2, 1)

  const depositTarget = bk.capital * 7 * Math.exp((bk.depositRate - base + 0.5) * 0.55) * trend
  bk.deposits = Math.max(0, bk.deposits + (depositTarget - bk.deposits) * 0.08)
  const loanTarget = bk.capital * 14 * Math.exp(-(bk.lendingRate - base - 2.5) * 0.45) * trend * staffRatio
  const loanCap = Math.min(bk.capital * 12.5, bk.deposits * 0.95 + bk.capital)
  bk.loans = Math.max(0, bk.loans + (Math.min(loanTarget, loanCap) - bk.loans) * 0.1)

  const bonus = profile(g).bonuses.financeReturn + 0.5 * execPower(g, 'cio')
  const income = (bk.loans * (bk.lendingRate + bonus * 0.3)) / 100 / 12
  const expense = (bk.deposits * bk.depositRate) / 100 / 12
  const defaultRate = (0.8 + Math.max(0, bk.lendingRate - base - 3) * 0.7) / 100
  const defaults = ((bk.loans * defaultRate) / 12) * Math.max(0, 1 + gauss() * 0.6) * (2 - trend)
  bk.lastDefaults = defaults
  const revenue = income
  const costs = expense + defaults + 25_000 + bk.deposits * 0.0004
  if (bk.loans > 0 && bk.capital / bk.loans < 0.08) {
    const fine = bk.capital * 0.01
    log(g, 'legal', `${b.name} : ratio de solvabilité sous 8 %, le régulateur inflige ${Math.round(fine / 1000)} k€ d’amende.`)
    return { revenue, costs: costs + fine }
  }
  return { revenue, costs }
}

export function simulateFund(g: Game, b: Business) {
  const f = b.fund!
  const s = FUND_STRATEGIES[f.strategy]
  const needs = fundNeeds(b)
  const staffRatio = clamp((b.staff.analysts ?? 0) / needs.analysts, 0, 1)
  const bonus = (profile(g).bonuses.financeReturn + 0.5 * execPower(g, 'cio')) / 100
  const r =
    (s.mu + bonus) / 12 -
    (1 - staffRatio) * 0.006 +
    (s.sigma / Math.sqrt(12)) * gauss() +
    (g.trends.finance.value - 1) * 0.02
  f.lastReturn = r
  f.perf12.push(r)
  if (f.perf12.length > 12) f.perf12.shift()
  f.seed *= 1 + r
  f.external *= 1 + r
  const perfAnn = f.perf12.reduce((a, x) => a + x, 0) * (12 / f.perf12.length)
  const reputation = clamp(0.4 + perfAnn * 4, -0.6, 2)
  const flow = (f.seed + f.external) * (0.004 + 0.012 * reputation) * g.trends.finance.value * rand(0.6, 1.4)
  f.external = Math.max(0, f.external + flow)
  const mgmt = (f.external * 0.02) / 12
  const perf = Math.max(0, r) * f.external * 0.2
  return { revenue: mgmt + perf, costs: 15_000 }
}

export function fundAnnualPerf(b: Business) {
  const f = b.fund!
  if (!f.perf12.length) return 0
  return f.perf12.reduce((a, x) => a + x, 0) * (12 / f.perf12.length)
}

export function moveBankCapital(g: Game, b: Business, amount: number, min: number): string | void {
  const bk = b.bank!
  if (amount > 0 && g.group.cash < amount) return 'Trésorerie insuffisante.'
  if (amount < 0 && bk.capital + amount < min) return `Le capital ne peut pas descendre sous ${Math.round(min / 1e6)} M€.`
  g.group.cash -= amount
  bk.capital += amount
}

export function moveFundSeed(g: Game, b: Business, amount: number): string | void {
  const f = b.fund!
  if (amount > 0 && g.group.cash < amount) return 'Trésorerie insuffisante.'
  if (amount < 0 && f.seed + amount < 0) return 'Pas assez de capital propre dans le fonds.'
  g.group.cash -= amount
  f.seed += amount
}
