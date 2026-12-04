import { CITIES, MATERIALS, PROPERTY_TYPES, STREETS, TREND_NAMES } from '../data/catalog'
import { propertyValue } from './realestate'
import type { Game, Owner, SectorId, Stock } from './types'
import { chance, clamp, gauss, log, nextId, pick, rand, randInt } from './util'

const HEADLINES: Record<SectorId, { up: string[]; down: string[] }> = {
  retail: {
    up: ['Pouvoir d’achat en hausse : les Français ressortent au restaurant.', 'Le « healthy food » et le made in France font un carton.', 'Records de fréquentation touristique cet été.'],
    down: ['Inflation alimentaire : les ménages se serrent la ceinture.', 'Les livraisons à domicile cannibalisent les restaurants.', 'Le moral des ménages au plus bas.'],
  },
  tech: {
    up: ['Ruée vers l’IA : les valorisations SaaS s’envolent.', 'Les entreprises accélèrent leur transformation numérique.', 'Les VC n’ont jamais eu autant de cash à investir.'],
    down: ['Bulle tech : les investisseurs coupent les budgets.', 'Les DSI gèlent leurs achats de logiciels.', 'Vague de licenciements dans la tech.'],
  },
  industry: {
    up: ['Plan de relance : l’industrie française repart.', 'Relocalisations : les commandes affluent.', 'L’export européen bat des records.'],
    down: ['Coup de frein sur les commandes industrielles.', 'Tensions commerciales : droits de douane en hausse.', 'La demande mondiale ralentit.'],
  },
  realestate: {
    up: ['Les taux baissent, l’immobilier s’emballe.', 'Pénurie de logements : les prix grimpent.', 'Les investisseurs se ruent sur la pierre.'],
    down: ['Crédit immobilier plus cher : le marché se grippe.', 'Les prix de l’immobilier reculent.', 'Les transactions immobilières s’effondrent.'],
  },
  finance: {
    up: ['Les marchés financiers touchent des sommets.', 'Euphorie boursière : l’épargne afflue.', 'Les banques affichent des profits records.'],
    down: ['Krach éclair sur les marchés.', 'Défiance envers les banques : les épargnants retirent leurs fonds.', 'Volatilité extrême sur les marchés.'],
  },
}

export function updateTrends(g: Game) {
  for (const key of Object.keys(g.trends) as SectorId[]) {
    const t = g.trends[key]
    if (chance(0.06)) {
      const up = chance(0.5)
      t.target = clamp(up ? rand(1.15, 1.55) : rand(0.6, 0.88), 0.55, 1.6)
      t.headline = pick(HEADLINES[key][up ? 'up' : 'down'])
      log(g, 'news', `📰 ${TREND_NAMES[key]} — ${t.headline}`)
    } else if (chance(0.04)) {
      t.target = rand(0.92, 1.08)
    }
    t.value = clamp(t.value + (t.target - t.value) * 0.12 + gauss() * 0.015, 0.5, 1.7)
    // Retour progressif à la normale
    t.target += (1 - t.target) * 0.02
  }
  g.baseRate = clamp(g.baseRate + gauss() * 0.08 + (2.5 - g.baseRate) * 0.01, 0.5, 6)
}

export function updateRawPrices(g: Game) {
  for (const m of MATERIALS) {
    const cur = g.rawPrices[m.id]
    const meanRev = (m.base * (0.85 + 0.15 * g.trends.industry.value) - cur) / m.base * 0.08
    const shock = chance(0.03) ? rand(-0.25, 0.35) : 0
    g.rawPrices[m.id] = Math.max(m.base * 0.3, cur * (1 + meanRev + gauss() * m.vol + shock))
  }
}

function stockTrend(g: Game, s: Stock): number {
  if (s.sector === 'crypto') return (g.trends.tech.value - 1) * 0.08 + (g.trends.finance.value - 1) * 0.06
  if (s.sector === 'bond') return -(g.baseRate - 2.5) * 0.002
  if (s.sector === 'index') return (g.trends.finance.value - 1) * 0.03
  return (g.trends[s.sector].value - 1) * 0.03 + (g.trends.finance.value - 1) * 0.02
}

export function updateStocks(g: Game) {
  for (const s of g.stocks) {
    const jump = chance(0.02) ? rand(-0.3, 0.3) : 0
    const r = s.drift + stockTrend(g, s) + gauss() * s.vol + jump
    s.price = Math.max(0.5, s.price * (1 + r))
    s.history.push(s.price)
    if (s.history.length > 60) s.history.shift()
  }
  // Dividendes / coupons
  for (const owner of ['perso', 'group'] as Owner[]) {
    let total = 0
    for (const h of g.holdings[owner]) {
      const s = g.stocks.find((x) => x.symbol === h.symbol)
      if (s && s.dividendYield > 0) total += (h.qty * s.price * s.dividendYield) / 12
    }
    if (total > 0) {
      if (owner === 'perso') g.personal.cash += total * 0.7
      else g.group.cash += total
    }
  }
}

/** Indique au profil trader la direction probable du mois suivant. */
export function stockHint(g: Game, s: Stock): number {
  return s.drift + stockTrend(g, s)
}

export function trade(g: Game, owner: Owner, symbol: string, qty: number): string | void {
  const s = g.stocks.find((x) => x.symbol === symbol)
  if (!s || qty === 0) return
  const fee = Math.abs(qty) * s.price * 0.002
  const list = g.holdings[owner]
  let h = list.find((x) => x.symbol === symbol)
  const cashObj = owner === 'perso' ? g.personal : g.group
  if (qty > 0) {
    const cost = qty * s.price + fee
    if (cashObj.cash < cost) return 'Liquidités insuffisantes.'
    cashObj.cash -= cost
    if (!h) {
      h = { symbol, qty: 0, avgCost: 0 }
      list.push(h)
    }
    h.avgCost = (h.avgCost * h.qty + qty * s.price) / (h.qty + qty)
    h.qty += qty
  } else {
    if (!h || h.qty < -qty - 1e-9) return 'Pas assez de titres.'
    const proceeds = -qty * s.price - fee
    const gain = -qty * (s.price - h.avgCost)
    const tax = owner === 'perso' && gain > 0 ? gain * 0.3 : 0
    cashObj.cash += proceeds - tax
    h.qty += qty
    if (h.qty <= 1e-9) g.holdings[owner] = list.filter((x) => x.symbol !== symbol)
  }
}

export function portfolioValue(g: Game, owner: Owner) {
  return g.holdings[owner].reduce((sum, h) => {
    const s = g.stocks.find((x) => x.symbol === h.symbol)
    return sum + (s ? h.qty * s.price : 0)
  }, 0)
}

export function refreshListings(g: Game, force = false) {
  g.listings = g.listings.filter((l) => l.expiresTurn > g.turn)
  g.lands = g.lands.filter((l) => l.expiresTurn > g.turn)
  const wanted = force ? 8 : 6
  while (g.listings.length < wanted) {
    const type = pick(PROPERTY_TYPES)
    const c = pick(CITIES)
    const surface = Math.round(rand(type.min, type.max))
    const condition = pick([1, 1, 2, 2, 2, 3])
    const base = { type: type.id, city: c.id, surface, condition }
    const value = propertyValue(g, base)
    g.listings.push({
      id: nextId(g, 'p'),
      ...base,
      address: `${randInt(1, 140)} ${pick(STREETS)}, ${c.id}`,
      askPrice: Math.round(value * rand(0.82, 1.12)),
      expiresTurn: g.turn + randInt(2, 4),
      rented: false,
      renovatingUntil: null,
      boughtFor: 0,
    })
  }
  while (g.lands.length < 3) {
    const c = pick(CITIES)
    const surface = Math.round(rand(600, 9000) / 50) * 50
    g.lands.push({
      id: nextId(g, 't'),
      city: c.id,
      surface,
      askPrice: Math.round(surface * c.price * rand(0.38, 0.58) * (0.55 + 0.45 * g.trends.realestate.value)),
      expiresTurn: g.turn + randInt(3, 6),
    })
  }
}
