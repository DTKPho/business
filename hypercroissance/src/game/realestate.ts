import { CITIES, CONDITION_MULT, PROPERTY_TYPES } from '../data/catalog'
import { execPower, staffEfficiency } from './modifiers'
import type { Business, Game, Property } from './types'
import { chance, clamp, log, nextId, rand } from './util'

export const reIndex = (g: Game) => (0.55 + 0.45 * g.trends.realestate.value) * Math.pow(1.025, g.turn / 12)
const city = (id: string) => CITIES.find((c) => c.id === id)!
const ptype = (id: string) => PROPERTY_TYPES.find((t) => t.id === id)!

export function propertyValue(g: Game, p: Pick<Property, 'surface' | 'city' | 'type' | 'condition'>) {
  return p.surface * city(p.city).price * ptype(p.type).priceMult * CONDITION_MULT[p.condition] * reIndex(g)
}

export function propertyRent(p: Pick<Property, 'surface' | 'city' | 'type' | 'condition'>) {
  return p.surface * city(p.city).rent * ptype(p.type).rentMult * CONDITION_MULT[p.condition]
}

export function indexedRent(g: Game, p: Pick<Property, 'surface' | 'city' | 'type' | 'condition'>) {
  return propertyRent(p) * Math.pow(1.02, g.turn / 12)
}

export function renovationCost(p: Property) {
  return p.surface * (p.condition === 1 ? 950 : 480)
}

export const buyFees = 0.075
export const sellFees = 0.03

export function realEstateNeeds(b: Business) {
  return { agents: Math.floor(b.realestate!.properties.length / 15) }
}

export function newLotPrice(g: Game, cityId: string) {
  return 65 * city(cityId).price * 1.15 * reIndex(g)
}

export function constructionCostM2(cityId: string) {
  return 1_800 + 0.12 * city(cityId).price
}

export function simulateRealEstate(g: Game, b: Business) {
  const re = b.realestate!
  const needs = realEstateNeeds(b)
  const agentRatio = needs.agents === 0 ? 1 : clamp(((b.staff.agents ?? 0) / needs.agents) * staffEfficiency(g), 0, 1.1)
  let revenue = 0
  let costs = 0
  let rent = 0
  for (const p of re.properties) {
    const value = propertyValue(g, p)
    costs += value * (0.011 + (p.condition === 1 ? 0.004 : 0)) / 12
    if (p.renovatingUntil !== null) {
      if (g.turn >= p.renovatingUntil) {
        p.renovatingUntil = null
        p.condition = 3
        log(g, 'good', `${b.name} : rénovation terminée (${p.address}).`)
      }
      continue
    }
    if (p.rented) {
      if (chance(0.025)) p.rented = false
      else rent += indexedRent(g, p)
    } else if (chance(0.3 + 0.3 * agentRatio)) {
      p.rented = true
    }
  }
  revenue += rent
  re.rentIncome = rent
  costs += rent * 0.05 * (agentRatio < 1 ? 1.6 : 1) // gestion

  // Promotion immobilière
  for (const pr of re.projects) {
    if (pr.phase === 'permit' && g.turn >= pr.permitUntil) {
      pr.phase = 'build'
      log(g, 'info', `${b.name} : permis de construire obtenu à ${pr.city}.`)
    } else if (pr.phase === 'build') {
      costs += pr.monthlyCost
      if (g.turn >= pr.endTurn) {
        pr.phase = 'selling'
        log(g, 'good', `${b.name} : programme de ${pr.lotsTotal} logements livré à ${pr.city}, commercialisation lancée.`)
      }
    } else if (pr.phase === 'selling') {
      const remaining = pr.lotsTotal - pr.lotsSold
      const sold = Math.min(remaining, Math.max(1, Math.round(remaining * rand(0.15, 0.3) * g.trends.realestate.value)))
      pr.lotsSold += sold
      revenue += sold * newLotPrice(g, pr.city)
    }
  }
  const done = re.projects.filter((p) => p.phase === 'selling' && p.lotsSold >= p.lotsTotal)
  for (const d of done) log(g, 'good', `${b.name} : programme de ${d.city} entièrement vendu.`)
  re.projects = re.projects.filter((p) => !(p.phase === 'selling' && p.lotsSold >= p.lotsTotal))
  return { revenue, costs }
}

export function buyListing(g: Game, b: Business, listingId: string): string | void {
  const l = g.listings.find((x) => x.id === listingId)
  if (!l) return 'Annonce expirée.'
  const price = l.askPrice * (1 - 0.02 * execPower(g, 'cio')) * (1 + buyFees)
  if (g.group.cash < price) return 'Trésorerie insuffisante (frais de notaire inclus).'
  g.group.cash -= price
  const { askPrice: _a, expiresTurn: _e, ...prop } = l
  b.realestate!.properties.push({ ...prop, boughtFor: price, rented: false, renovatingUntil: null })
  g.listings = g.listings.filter((x) => x.id !== listingId)
  log(g, 'info', `${b.name} : achat ${prop.address} pour ${Math.round(price / 1000)} k€.`)
}

export function sellProperty(g: Game, b: Business, propId: string) {
  const re = b.realestate!
  const p = re.properties.find((x) => x.id === propId)
  if (!p) return
  const price = propertyValue(g, p) * rand(0.96, 1.04) * (1 - sellFees)
  g.group.cash += price
  re.properties = re.properties.filter((x) => x.id !== propId)
  const gain = price - p.boughtFor
  log(g, gain >= 0 ? 'good' : 'bad', `${b.name} : ${p.address} vendu ${Math.round(price / 1000)} k€ (${gain >= 0 ? '+' : ''}${Math.round(gain / 1000)} k€).`)
}

export function renovate(g: Game, b: Business, propId: string): string | void {
  const p = b.realestate!.properties.find((x) => x.id === propId)
  if (!p || p.condition >= 3 || p.renovatingUntil !== null) return
  const cost = renovationCost(p)
  if (g.group.cash < cost) return 'Trésorerie insuffisante.'
  g.group.cash -= cost
  p.rented = false
  p.renovatingUntil = g.turn + (p.condition === 1 ? 3 : 2)
  log(g, 'info', `${b.name} : travaux lancés (${p.address}).`)
}

export function launchProject(g: Game, b: Business, landId: string): string | void {
  const land = g.lands.find((l) => l.id === landId)
  if (!land) return 'Terrain plus disponible.'
  const price = land.askPrice * (1 + buyFees)
  if (g.group.cash < price) return 'Trésorerie insuffisante.'
  g.group.cash -= price
  const buildMonths = Math.round(clamp(10 + land.surface / 1500, 10, 24))
  const permitMonths = g.illegal.bribes >= 10_000 ? 1 : 4
  const total = land.surface * constructionCostM2(land.city)
  b.realestate!.projects.push({
    id: nextId(g, 'pr'),
    city: land.city,
    surface: land.surface,
    startTurn: g.turn,
    permitUntil: g.turn + permitMonths,
    endTurn: g.turn + permitMonths + buildMonths,
    monthlyCost: total / buildMonths,
    lotsTotal: Math.max(2, Math.round(land.surface / 65)),
    lotsSold: 0,
    phase: 'permit',
  })
  g.lands = g.lands.filter((l) => l.id !== landId)
  log(g, 'info', `${b.name} : terrain acheté à ${land.city}, programme de ${Math.round(land.surface)} m² lancé.`)
}

export function realEstateAssets(g: Game, b: Business) {
  const re = b.realestate!
  const props = re.properties.reduce((s, p) => s + propertyValue(g, p), 0)
  const projects = re.projects.reduce((s, p) => {
    const lotsLeft = p.lotsTotal - p.lotsSold
    if (p.phase === 'selling') return s + lotsLeft * newLotPrice(g, p.city) * 0.85
    const progress = p.phase === 'permit' ? 0 : (g.turn - p.permitUntil) / Math.max(1, p.endTurn - p.permitUntil)
    return s + p.surface * 400 + p.monthlyCost * (p.endTurn - p.permitUntil) * clamp(progress, 0, 1)
  }, 0)
  return props + projects
}
