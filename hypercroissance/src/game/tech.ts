import { FEATURES, INFRA_LEVELS } from '../data/catalog'
import { difficulty, execPower, marketingMult, profile, staffEfficiency, trendMult } from './modifiers'
import type { Business, Game } from './types'
import { chance, clamp, gauss, log } from './util'

export const hasFeature = (b: Business, id: string) => b.tech!.features.includes(id)

export function techNeeds(b: Business) {
  return { support: Math.ceil(b.tech!.paidUsers / 1500 + b.tech!.enterpriseClients / 40) }
}

export function devCapacity(g: Game, b: Business): number {
  const t = b.tech!
  const devs = (b.staff.devs ?? 0) + 1
  return (
    devs *
    staffEfficiency(g) *
    (1 + profile(g).bonuses.techDev) *
    (1 + 0.08 * execPower(g, 'cto')) *
    (1 - 0.5 * (t.techDebt / 100))
  )
}

export function marketSize(g: Game, b: Business) {
  return 450_000 * (hasFeature(b, 'i18n') ? 4 : 1) * (0.6 + 0.4 * trendMult(g, 'tech'))
}

export function simulateTech(g: Game, b: Business, mods: { strike: number }) {
  const t = b.tech!
  const trend = trendMult(g, 'tech')
  const diff = difficulty(g).demandMult

  // --- Développement
  const capacity = devCapacity(g, b) * (1 - mods.strike)
  const refactor = capacity * t.refactorShare
  const build = capacity - refactor
  t.techDebt = clamp(t.techDebt - refactor * 3, 0, 100)
  if (t.devProject) {
    const f = FEATURES.find((x) => x.id === t.devProject!.featureId)!
    t.devProject.progress += build
    t.techDebt = clamp(t.techDebt + (build / f.cost) * Math.max(0, f.debt) * 0.6, 0, 100)
    if (t.devProject.progress >= f.cost) {
      t.features.push(f.id)
      t.quality = clamp(t.quality + f.quality, 0, 100)
      if (f.debt < 0) t.techDebt = clamp(t.techDebt + f.debt, 0, 100)
      t.devProject = null
      log(g, 'good', `${t.product} : la feature « ${f.name} » est livrée (+${f.quality} qualité).`)
    }
  }
  // Le marché avance : la qualité relative s'érode doucement
  t.quality = clamp(t.quality - 0.35, 0, 100)

  // --- Acquisition
  const users = t.freeUsers + t.paidUsers
  const size = marketSize(g, b)
  const saturation = clamp(users / size, 0, 1)
  const q = t.quality / 100
  const priceTolerance = hasFeature(b, 'ai') ? 1.25 * Math.max(1, trend) : 1
  const priceFactor = Math.pow((29 * priceTolerance) / Math.max(1, t.price), 0.85)
  const cac = (60 * (1 + 8 * saturation * saturation)) / (0.35 + q) / Math.max(0.4, trend)
  // rendements décroissants du budget marketing
  const mkt = t.marketing * marketingMult(g)
  const paidSignups = (mkt / cac) * (1 - saturation) * Math.pow(1 + mkt / 200_000, -0.25)
  let virality = 0.004 + q * 0.016
  if (hasFeature(b, 'mobile')) virality += 0.004
  if (hasFeature(b, 'collab')) virality += 0.005
  if (hasFeature(b, 'marketplace')) virality += 0.004
  const organic = (users * virality + 40 * q) * (1 - saturation) * trend
  let signups = Math.max(0, (paidSignups + organic) * diff * (1 + gauss() * 0.08))
  if (!hasFeature(b, 'mvp')) signups *= 0.25
  t.lastSignups = Math.round(signups)

  const sales = b.staff.sales ?? 0
  const salesBoost = 1 + Math.min(0.6, sales * 0.04)
  const onboarding = hasFeature(b, 'onboarding') ? 1.3 : 1
  let newPaid: number
  if (t.freemium) {
    t.freeUsers += signups
    const conv = 0.022 * (q / 0.6) * priceFactor * salesBoost * onboarding
    newPaid = t.freeUsers * clamp(conv, 0, 0.08)
    t.freeUsers -= newPaid
  } else {
    newPaid = signups * clamp(0.22 * (q / 0.6) * priceFactor * salesBoost * onboarding, 0, 0.6)
  }

  // --- Infra & pannes
  const infra = INFRA_LEVELS[t.infraLevel - 1]
  const load = (t.freeUsers + t.paidUsers) / infra.capacity
  const overload = Math.max(0, load - 1)
  const outageP = clamp((0.015 + (t.techDebt / 100) * 0.12 + overload * 0.6) * (1 - 0.12 * execPower(g, 'cto')), 0, 0.95)
  t.outage = chance(outageP)
  if (t.outage) log(g, 'bad', `${t.product} : panne majeure ce mois-ci, les clients râlent.`)

  // --- Churn
  const support = b.staff.support ?? 0
  const needSupport = techNeeds(b).support
  const supportGap = needSupport > 0 ? clamp(1 - support / needSupport, 0, 1) : 0
  let churn = 0.055 - q * 0.035 + supportGap * 0.04 + (t.outage ? 0.05 : 0) + Math.max(0, t.price / (29 * priceTolerance) - 1) * 0.02
  if (hasFeature(b, 'integrations')) churn -= 0.006
  if (hasFeature(b, 'collab')) churn -= 0.005
  churn = clamp(churn, 0.008, 0.4)
  const lostPaid = t.paidUsers * churn
  t.lastChurn = churn
  t.paidUsers = Math.max(0, t.paidUsers + newPaid - lostPaid)
  t.freeUsers = Math.max(0, t.freeUsers * (1 - 0.06 - (t.outage ? 0.04 : 0)))

  // --- Entreprise
  if (hasFeature(b, 'sso')) {
    const entMarket = 2_500 * (hasFeature(b, 'i18n') ? 4 : 1)
    let entNew = sales * 0.12 * q * trend * diff * Math.max(0, 1 - t.enterpriseClients / entMarket) * (hasFeature(b, 'api') ? 1.3 : 1) * (hasFeature(b, 'compliance') ? 1.5 : 1)
    entNew *= Math.pow(1500 / Math.max(100, t.enterprisePrice), 0.9)
    t.enterpriseClients = Math.max(0, t.enterpriseClients * (1 - 0.018 - (t.outage ? 0.02 : 0)) + entNew)
  }

  let revenue = t.paidUsers * t.price + t.enterpriseClients * t.enterprisePrice
  if (hasFeature(b, 'analytics')) revenue *= 1.04
  if (hasFeature(b, 'marketplace')) revenue *= 1.08
  const infraCost = infra.cost + t.freeUsers * 0.12 + t.paidUsers * 0.7 + t.enterpriseClients * 25
  const costs = t.marketing + infraCost + revenue * 0.03 // frais de paiement
  return { revenue, costs }
}

export function startFeature(g: Game, b: Business, featureId: string): string | void {
  const t = b.tech!
  const f = FEATURES.find((x) => x.id === featureId)
  if (!f) return
  if (f.requires && !hasFeature(b, f.requires)) return 'Prérequis manquant.'
  if (hasFeature(b, f.id)) return 'Déjà développée.'
  t.devProject = { featureId, progress: 0 }
  log(g, 'info', `${t.product} : l’équipe attaque « ${f.name} ».`)
}

export function upgradeInfra(g: Game, b: Business): string | void {
  const t = b.tech!
  if (t.infraLevel >= INFRA_LEVELS.length) return 'Infra déjà au maximum.'
  const next = INFRA_LEVELS[t.infraLevel]
  if (g.group.cash < next.upgrade) return 'Trésorerie insuffisante.'
  g.group.cash -= next.upgrade
  t.infraLevel += 1
  log(g, 'info', `${t.product} : migration vers « ${next.name} ».`)
}

export function downgradeInfra(b: Business) {
  const t = b.tech!
  if (t.infraLevel > 1) t.infraLevel -= 1
}
