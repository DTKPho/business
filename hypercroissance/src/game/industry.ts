import { CHANNEL_INFO, FACTORY_TYPES, LINE_LEVELS, MATERIALS, PRODUCTS, materialById, productById } from '../data/catalog'
import { difficulty, execPower, marketingMult, profile, staffEfficiency, trendMult } from './modifiers'
import type { Business, Game, ProductionLine } from './types'
import { chance, clamp, gauss, log, nextId } from './util'

export const allLines = (b: Business) => b.industry!.factories.flatMap((f) => f.lines)

export function industryNeeds(b: Business) {
  const lines = allLines(b).filter((l) => l.active)
  const workers = lines.reduce((s, l) => s + productById(l.productId)!.workers * LINE_LEVELS[l.level - 1].workerMult, 0)
  return { workers: Math.ceil(workers), engineers: Math.ceil(lines.length / 4) }
}

/** Prix de marché d'un bien (matière première ou produit). */
export function goodPrice(g: Game, id: string): number {
  if (materialById(id)) return g.rawPrices[id]
  const p = productById(id)!
  let base = 0
  let current = 0
  for (const [inp, qty] of Object.entries(p.inputs)) {
    const bp = materialById(inp)?.base ?? productById(inp)!.price
    base += bp * qty
    current += goodPrice(g, inp) * qty
  }
  const idx = base > 0 ? current / base : 1
  return p.price * (0.7 + 0.3 * idx)
}

export function materialCost(g: Game, b: Business, mat: string): number {
  const c = b.industry!.contracts.find((x) => x.material === mat && x.untilTurn > g.turn)
  return c ? c.price : g.rawPrices[mat] * 1.03
}

export function lineValue(l: ProductionLine) {
  const p = productById(l.productId)!
  return p.lineCost * (1 + 0.6 * (l.level - 1))
}

export function stockValue(g: Game, b: Business) {
  return Object.entries(b.industry!.stock).reduce((s, [id, q]) => s + q * goodPrice(g, id), 0)
}

export function channelDemand(g: Game, b: Business, productId: string) {
  const ind = b.industry!
  const p = productById(productId)!
  const pm = ind.priceMult[productId] ?? 1
  const base = trendMult(g, 'industry') * difficulty(g).demandMult * Math.pow(pm, -1.8)
  const mkt = 1 + 0.45 * (1 - Math.exp((-ind.marketing * marketingMult(g)) / 25000))
  return {
    local: p.demand.local * base * mkt,
    distribution: ind.distribution.includes(productId) ? p.demand.distribution * base * mkt : 0,
    export: ind.exportLicense ? p.demand.export * base * mkt : 0,
  }
}

/** Quantités à produire pour couvrir la demande (ventes + consommation interne) moins le stock. */
export function productionTargets(g: Game, b: Business, capFactor: number) {
  const ind = b.industry!
  const lines = allLines(b).filter((l) => l.active)
  const targets: Record<string, number> = {}
  const sorted = [...PRODUCTS].sort((a, z) => z.tier - a.tier)
  const internal: Record<string, number> = {}
  for (const p of sorted) {
    const d = channelDemand(g, b, p.id)
    const sales = ind.sell[p.id] === false ? 0 : (d.local + d.distribution + d.export) * 1.1
    const want = Math.max(0, sales + (internal[p.id] ?? 0) - (ind.stock[p.id] ?? 0))
    const cap = lines.filter((l) => l.productId === p.id).reduce((s, l) => s + p.capacity * LINE_LEVELS[l.level - 1].capMult * capFactor, 0)
    targets[p.id] = Math.ceil(Math.min(want, cap))
    for (const [inp, qty] of Object.entries(p.inputs)) internal[inp] = (internal[inp] ?? 0) + targets[p.id] * qty
  }
  return targets
}

export function simulateIndustry(g: Game, b: Business, mods: { strike: number }) {
  const ind = b.industry!
  const needs = industryNeeds(b)
  const workerRatio = needs.workers === 0 ? 1 : clamp((b.staff.workers ?? 0) / needs.workers, 0, 1)
  const engRatio = needs.engineers === 0 ? 1 : clamp((b.staff.engineers ?? 0) / needs.engineers, 0, 1)
  const eff = staffEfficiency(g) * (1 + profile(g).bonuses.industryEff) * (1 + 0.05 * execPower(g, 'coo')) * (1 + 0.08 * engRatio)
  let costs = ind.marketing
  let revenue = 0
  const produced: Record<string, number> = {}

  const lines = allLines(b).sort((a, z) => productById(a.productId)!.tier - productById(z.productId)!.tier)
  const remaining = ind.produceToDemand ? productionTargets(g, b, workerRatio * eff * (1 - mods.strike)) : null
  for (const line of lines) {
    line.lastOutput = 0
    line.broken = false
    if (!line.active) continue
    // Usure et pannes
    const wearRate = 3 * (ind.preventiveMaintenance ? 0.35 : 1) * (1 - 0.1 * execPower(g, 'coo')) * (1 - 0.25 * engRatio)
    line.wear = clamp(line.wear + wearRate, 0, 100)
    if (ind.preventiveMaintenance) costs += lineValue(line) * 0.008
    if (chance(Math.pow(line.wear / 100, 2) * 0.45)) {
      line.broken = true
      const repair = lineValue(line) * 0.06
      costs += repair
      line.wear = 30
      log(g, 'bad', `${b.name} : panne sur la ligne ${productById(line.productId)!.name} (réparation ${Math.round(repair / 1000)} k€).`)
      continue
    }
    const p = productById(line.productId)!
    const cap = p.capacity * LINE_LEVELS[line.level - 1].capMult * workerRatio * eff * (1 - mods.strike)
    // Limite par les intrants
    let possible = remaining ? Math.min(cap, remaining[p.id] ?? 0) : cap
    for (const [inp, qty] of Object.entries(p.inputs)) {
      const have = ind.stock[inp] ?? 0
      if (materialById(inp) && ind.autoBuy) continue
      possible = Math.min(possible, have / qty)
    }
    possible = Math.max(0, Math.floor(possible))
    for (const [inp, qty] of Object.entries(p.inputs)) {
      const need = possible * qty
      const have = ind.stock[inp] ?? 0
      if (have >= need) ind.stock[inp] = have - need
      else {
        const missing = need - have
        ind.stock[inp] = 0
        costs += missing * materialCost(g, b, inp)
      }
    }
    ind.stock[p.id] = (ind.stock[p.id] ?? 0) + possible
    if (remaining) remaining[p.id] = Math.max(0, (remaining[p.id] ?? 0) - possible)
    line.lastOutput = possible
    produced[p.id] = (produced[p.id] ?? 0) + possible
  }
  ind.lastProduction = produced

  // Ventes
  const sales: Record<string, number> = {}
  for (const p of PRODUCTS) {
    const stock = ind.stock[p.id] ?? 0
    if (stock <= 0 || ind.sell[p.id] === false) continue
    const raw = channelDemand(g, b, p.id)
    const noise = Math.max(0.3, 1 + gauss() * 0.1)
    const d = { local: raw.local * noise, distribution: raw.distribution * noise, export: raw.export * noise }
    const total = d.local + d.distribution + d.export
    if (total <= 0) continue
    const sold = Math.min(stock, total)
    const ratio = sold / total
    const price = goodPrice(g, p.id) * (ind.priceMult[p.id] ?? 1)
    const chRevenue =
      d.local * ratio * price * CHANNEL_INFO.local.priceMult +
      d.distribution * ratio * price * CHANNEL_INFO.distribution.priceMult +
      d.export * ratio * price * CHANNEL_INFO.export.priceMult
    costs += d.export * ratio * price * 0.08 // transport export
    revenue += chRevenue
    ind.stock[p.id] = stock - sold
    sales[p.id] = sold
  }
  ind.lastSales = sales

  // Frais fixes
  for (const f of ind.factories) costs += FACTORY_TYPES.find((t) => t.id === f.type)!.upkeep
  costs += stockValue(g, b) * 0.003 // stockage
  ind.contracts = ind.contracts.filter((c) => c.untilTurn > g.turn)
  return { revenue, costs }
}

export function buildFactory(g: Game, b: Business, typeId: string): string | void {
  const t = FACTORY_TYPES.find((x) => x.id === typeId)!
  if (t.unlock > 0 && !g.cheatMode && !g.group.unlocked.includes('giga')) return 'Débloqué quand le groupe vaut 10 M€.'
  if (g.group.cash < t.cost) return 'Trésorerie insuffisante.'
  g.group.cash -= t.cost
  b.industry!.factories.push({ id: nextId(g, 'f'), type: typeId, lines: [] })
  log(g, 'info', `${b.name} : nouvel(le) ${t.name.toLowerCase()} construit(e).`)
}

export function buyLine(g: Game, b: Business, factoryId: string, productId: string): string | void {
  const f = b.industry!.factories.find((x) => x.id === factoryId)
  if (!f) return
  const t = FACTORY_TYPES.find((x) => x.id === f.type)!
  if (f.lines.length >= t.slots) return 'Plus de place dans ce bâtiment.'
  const p = productById(productId)!
  if (g.group.cash < p.lineCost) return 'Trésorerie insuffisante.'
  g.group.cash -= p.lineCost
  f.lines.push({ id: nextId(g, 'l'), productId, level: 1, wear: 0, active: true, lastOutput: 0, broken: false })
  if (b.industry!.priceMult[productId] === undefined) b.industry!.priceMult[productId] = 1
  log(g, 'info', `${b.name} : ligne « ${p.name} » installée.`)
}

export function upgradeLine(g: Game, b: Business, lineId: string): string | void {
  const line = allLines(b).find((l) => l.id === lineId)
  if (!line || line.level >= 3) return
  const cost = productById(line.productId)!.lineCost * 0.6 * line.level
  if (g.group.cash < cost) return 'Trésorerie insuffisante.'
  g.group.cash -= cost
  line.level += 1
  line.wear = 0
}

export function sellLine(g: Game, b: Business, lineId: string) {
  for (const f of b.industry!.factories) {
    const line = f.lines.find((l) => l.id === lineId)
    if (line) {
      g.group.cash += lineValue(line) * 0.3
      f.lines = f.lines.filter((l) => l.id !== lineId)
    }
  }
}

export function buyMaterial(g: Game, b: Business, mat: string, qty: number): string | void {
  const cost = qty * materialCost(g, b, mat)
  if (g.group.cash < cost) return 'Trésorerie insuffisante.'
  g.group.cash -= cost
  b.industry!.stock[mat] = (b.industry!.stock[mat] ?? 0) + qty
}

export function signContract(g: Game, b: Business, mat: string): string | void {
  const ind = b.industry!
  if (ind.contracts.some((c) => c.material === mat && c.untilTurn > g.turn)) return 'Contrat déjà en cours.'
  const fee = 15_000
  if (g.group.cash < fee) return 'Trésorerie insuffisante.'
  g.group.cash -= fee
  ind.contracts.push({ material: mat, price: g.rawPrices[mat] * 1.02, untilTurn: g.turn + 12 })
  log(g, 'info', `${b.name} : contrat fournisseur ${materialById(mat)!.name} signé pour 12 mois.`)
}

export function listInDistribution(g: Game, b: Business, productId: string): string | void {
  const fee = 40_000
  if (g.group.cash < fee) return 'Trésorerie insuffisante.'
  g.group.cash -= fee
  b.industry!.distribution.push(productId)
  log(g, 'info', `${b.name} : ${productById(productId)!.name} référencé(e) en grande distribution.`)
}

export function buyExportLicense(g: Game, b: Business): string | void {
  const fee = 150_000
  if (g.group.cash < fee) return 'Trésorerie insuffisante.'
  g.group.cash -= fee
  b.industry!.exportLicense = true
  log(g, 'good', `${b.name} : ouverture à l’export !`)
}

export const MATERIAL_IDS = MATERIALS.map((m) => m.id)
