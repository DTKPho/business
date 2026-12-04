import { CONCEPTS, LOCATIONS, QUALITY_COST } from '../data/catalog'
import { difficulty, execPower, marketingMult, profile, staffEfficiency, trendMult } from './modifiers'
import type { Business, Game } from './types'
import { clamp, gauss, log, nextId, poisson } from './util'

export const conceptOf = (b: Business) => CONCEPTS.find((c) => c.id === b.retail!.concept)!
export const locationOf = (id: string) => LOCATIONS.find((l) => l.id === id)!

export function retailNeeds(b: Business) {
  const r = b.retail!
  const c = conceptOf(b)
  return {
    crew: r.sites.length * c.crewPerSite,
    managers: r.sites.length >= 2 ? Math.ceil(r.sites.length / 3) : 0,
  }
}

export function siteOpenCost(b: Business, locationId: string) {
  const c = conceptOf(b)
  const loc = locationOf(locationId)
  return Math.round(c.openCost * (c.fixedRent ? 1 : loc.openMult))
}

export function siteRent(b: Business, locationId: string) {
  const c = conceptOf(b)
  return c.fixedRent ?? locationOf(locationId).rent
}

export const franchiseUnlocked = (b: Business) => b.retail!.sites.length >= 3 && b.retail!.reputation >= 3.5

/** Simule un mois pour une enseigne. Retourne revenus et coûts hors personnel. */
export function simulateRetail(g: Game, b: Business, mods: { strike: number }) {
  const r = b.retail!
  const c = conceptOf(b)
  const needs = retailNeeds(b)
  const crew = b.staff.crew ?? 0
  const staffRatio = needs.crew === 0 ? 1 : clamp((crew / needs.crew) * staffEfficiency(g), 0, 1.15)
  const managerRatio = needs.managers === 0 ? 1 : clamp((b.staff.managers ?? 0) / needs.managers, 0, 1)
  const season = 1 + 0.08 * Math.sin(((g.turn % 12) - 3) / 12 * Math.PI * 2)
  const trend = trendMult(g, 'retail')
  const diff = difficulty(g).demandMult
  const sites = r.sites.length
  const chainBonus = 1 + Math.min(0.35, sites * 0.025) + Math.min(0.2, r.franchises * 0.004)
  const mktPerSite = sites > 0 ? r.marketing / sites : 0
  const mkt = 1 + 0.35 * (1 - Math.exp((-mktPerSite * marketingMult(g)) / 4000))
  const appeal =
    (0.32 + 0.17 * r.reputation) *
    Math.pow(r.priceLevel, -1.35) *
    (0.82 + 0.06 * r.quality) *
    mkt *
    chainBonus

  let revenue = 0
  let costs = r.marketing
  for (const site of r.sites) {
    const loc = locationOf(site.location)
    const traffic = c.fixedRent ? 1 : loc.traffic
    const demand = c.capacity * 0.55 * traffic * appeal * trend * season * diff * (1 + gauss() * 0.05)
    const capacity = c.capacity * Math.min(1, staffRatio) * (1 - mods.strike)
    const customers = Math.max(0, Math.round(Math.min(demand, capacity)))
    const ticket = c.ticket * r.priceLevel * (c.fixedRent ? 1 : loc.ticketMult)
    const siteRevenue = customers * ticket
    site.lastCustomers = customers
    site.lastRevenue = siteRevenue
    revenue += siteRevenue
    costs += siteRevenue * c.costRatio * QUALITY_COST[r.quality]
    costs += siteRevenue * 0.08 // énergie, assurances, frais bancaires
    costs += siteRent(b, site.location)
  }

  // Franchise
  if (r.franchiseEnabled && franchiseUnlocked(b)) {
    const lambda = Math.max(0, (r.reputation - 3.2) * 0.9) * trend * Math.min(2, 0.5 + mktPerSite / 6000 + sites * 0.05)
    const added = poisson(lambda)
    if (added > 0) {
      r.franchises += added
      const fee = c.openCost * 0.2 * added
      revenue += fee
      log(g, 'good', `${b.name} : ${added} nouvelle(s) franchise(s) signée(s) (+${Math.round(fee / 1000)} k€ de droits d’entrée).`)
    }
  }
  if (r.franchises > 0) {
    const avgSite = sites > 0 ? revenue / Math.max(1, sites) : c.capacity * 0.5 * c.ticket
    const royalties = r.franchises * avgSite * 0.85 * 0.06
    revenue += royalties
    costs += r.franchises * 150 // animation du réseau
    if (r.reputation < 2.6 && Math.random() < 0.3) {
      const lost = Math.max(1, Math.round(r.franchises * 0.08))
      r.franchises -= lost
      log(g, 'bad', `${b.name} : ${lost} franchisé(s) quittent le réseau (réputation trop basse).`)
    }
  }

  // Réputation
  const priceStretch = Math.max(0, r.priceLevel - (0.85 + r.quality * 0.1))
  const franchiseDrag = Math.max(0, r.franchises - 15) * 0.01 * (1 - 0.15 * execPower(g, 'coo'))
  let target =
    0.9 +
    r.quality * 0.72 +
    profile(g).bonuses.retailQuality +
    0.08 * execPower(g, 'coo') +
    (managerRatio - 0.5) * 0.5 -
    (staffRatio < 1 ? (1 - staffRatio) * 3 : 0) -
    priceStretch * 2.2 -
    Math.min(1, franchiseDrag)
  if (c.id === 'gastro' && r.quality < 4) target -= 1
  target = clamp(target, 1, 5)
  r.reputation = clamp(r.reputation + (target - r.reputation) * 0.15, 1, 5)
  return { revenue, costs }
}

export function openSite(g: Game, b: Business, locationId: string): string | void {
  const cost = siteOpenCost(b, locationId)
  if (g.group.cash < cost) return 'Trésorerie insuffisante.'
  g.group.cash -= cost
  b.retail!.sites.push({ id: nextId(g, 's'), location: locationId, openedTurn: g.turn, lastRevenue: 0, lastCustomers: 0 })
  log(g, 'info', `${b.name} : nouvel établissement ouvert (${locationOf(locationId).name}).`)
}

export function closeSite(g: Game, b: Business, siteId: string) {
  const r = b.retail!
  const site = r.sites.find((s) => s.id === siteId)
  if (!site) return
  const refund = siteOpenCost(b, site.location) * 0.2
  g.group.cash += refund
  r.sites = r.sites.filter((s) => s.id !== siteId)
  log(g, 'info', `${b.name} : établissement fermé, fonds de commerce revendu ${Math.round(refund / 1000)} k€.`)
}
