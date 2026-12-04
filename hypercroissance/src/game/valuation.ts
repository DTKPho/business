import { FACTORY_TYPES, FEATURES } from '../data/catalog'
import { allLines, lineValue, stockValue } from './industry'
import { portfolioValue } from './market'
import { difficulty } from './modifiers'
import { realEstateAssets } from './realestate'
import { conceptOf } from './retail'
import type { Business, Game } from './types'
import { clamp } from './util'

export function recent(b: Business, months = 3) {
  const h = b.history.slice(-months)
  if (!h.length) return { revenue: 0, profit: 0, costs: 0 }
  const n = h.length
  return {
    revenue: h.reduce((s, x) => s + x.revenue, 0) / n,
    costs: h.reduce((s, x) => s + x.costs, 0) / n,
    profit: h.reduce((s, x) => s + x.profit, 0) / n,
  }
}

export function growth(b: Business) {
  const h = b.history
  if (h.length < 6) return h.length >= 2 && h[0].revenue > 0 ? (h[h.length - 1].revenue / h[0].revenue - 1) / 2 : 0.1
  const now = h.slice(-3).reduce((s, x) => s + x.revenue, 0)
  const before = h.slice(-6, -3).reduce((s, x) => s + x.revenue, 0)
  if (before <= 0) return now > 0 ? 0.5 : 0
  return clamp(now / before - 1, -0.5, 1.5)
}

export function businessValuation(g: Game, b: Business): number {
  const r = recent(b)
  const annualRev = r.revenue * 12
  const annualProfit = r.profit * 12
  switch (b.kind) {
    case 'retail': {
      const c = conceptOf(b)
      const assets = b.retail!.sites.length * c.openCost * 0.45
      const trend = 0.7 + 0.3 * g.trends.retail.value
      return Math.max(assets, (annualRev * 0.45 + Math.max(0, annualProfit) * 4) * trend)
    }
    case 'tech': {
      const t = b.tech!
      const featuresValue = t.features.reduce((s, id) => s + (FEATURES.find((f) => f.id === id)?.cost ?? 0) * 5_200 * 0.6, 0)
      const mult = clamp(4 + growth(b) * 12, 2, 14) * (0.6 + 0.4 * g.trends.tech.value)
      const userValue = (t.freeUsers * 1 + t.paidUsers * 12) * (0.6 + 0.4 * g.trends.tech.value)
      return Math.max(featuresValue, annualRev * mult + userValue * 0.3, userValue)
    }
    case 'industry': {
      const assets =
        allLines(b).reduce((s, l) => s + lineValue(l) * 0.6, 0) +
        b.industry!.factories.reduce((s, f) => s + FACTORY_TYPES.find((t) => t.id === f.type)!.cost * 0.7, 0)
      const ebitda = Math.max(0, annualProfit) * 7 * (0.7 + 0.3 * g.trends.industry.value)
      return Math.max(assets, ebitda + assets * 0.3) + stockValue(g, b)
    }
    case 'realestate':
      return realEstateAssets(g, b) + Math.max(0, annualProfit) * 1.5
    case 'bank':
      return Math.max(b.bank!.capital * 0.8, b.bank!.capital + Math.max(0, annualProfit) * 9 * g.trends.finance.value)
    case 'fund':
      return b.fund!.seed + Math.max(0, annualRev - 180_000) * 6 * g.trends.finance.value
  }
}

export const totalDebt = (g: Game) => g.group.loans.reduce((s, l) => s + l.remaining, 0)

/** Valeur des capitaux propres du groupe (avant prise en compte de la part du joueur). */
export function groupValue(g: Game): number {
  return g.group.cash + g.businesses.reduce((s, b) => s + b.valuation, 0) + portfolioValue(g, 'group') - totalDebt(g)
}

/** Capitalisation (valeur de marché) si cotée. */
export function equityValue(g: Game): number {
  const v = groupValue(g)
  return g.group.listed ? v * g.group.sentiment : v
}

export function personalWealth(g: Game) {
  return g.personal.cash + portfolioValue(g, 'perso')
}

export function netWorth(g: Game): number {
  return personalWealth(g) + g.group.playerShare * Math.max(0, equityValue(g))
}

export function score(g: Game, nw = netWorth(g)) {
  return Math.round(nw * difficulty(g).scoreMult)
}

export function groupMonthly(g: Game) {
  let revenue = 0
  let profit = 0
  for (const b of g.businesses) {
    const last = b.history[b.history.length - 1]
    if (last) {
      revenue += last.revenue
      profit += last.profit
    }
  }
  return { revenue, profit }
}
