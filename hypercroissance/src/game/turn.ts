import { ROLES } from '../data/catalog'
import { rollEvents } from './events'
import { simulateBank, simulateFund } from './finance'
import { processLoans, refreshCandidates, resolveSubsidies, updateSentiment } from './group'
import { TAX_FRAUD_LEVELS, processIllegal, publicContracts } from './illegal'
import { simulateIndustry } from './industry'
import { refreshListings, updateRawPrices, updateStocks, updateTrends } from './market'
import { difficulty, execPower, salaryMult } from './modifiers'
import { simulateRealEstate } from './realestate'
import { simulateRetail } from './retail'
import { simulateTech } from './tech'
import type { Business, Game, MonthlyReport } from './types'
import { chance, log, totalTurns } from './util'
import { businessValuation, groupValue, netWorth, personalWealth, score } from './valuation'

function simulateBusiness(g: Game, b: Business, strike: number) {
  switch (b.kind) {
    case 'retail':
      return simulateRetail(g, b, { strike })
    case 'tech':
      return simulateTech(g, b, { strike })
    case 'industry':
      return simulateIndustry(g, b, { strike })
    case 'realestate':
      return simulateRealEstate(g, b)
    case 'bank':
      return simulateBank(g, b)
    case 'fund':
      return simulateFund(g, b)
  }
}

export function staffCost(g: Game, b: Business) {
  return Object.entries(b.staff).reduce((s, [role, n]) => s + n * (ROLES[role]?.salary ?? 0), 0) * salaryMult(g)
}

export function insuranceCost(g: Game) {
  return Math.max(300, g.businesses.reduce((s, b) => s + b.valuation, 0) * 0.0008)
}

export function advanceMonth(g: Game): string | void {
  if (g.over) return 'La partie est terminée.'
  if (g.dilemmas.length) return 'Une décision vous attend avant de passer au mois suivant.'
  const before = netWorth(g)
  const lines: MonthlyReport['lines'] = []

  updateTrends(g)
  updateRawPrices(g)
  updateStocks(g)

  // Grèves spontanées
  const strikeP = 0.015 * (g.group.salaryPolicy === 'low' ? 3 : g.group.salaryPolicy === 'generous' ? 0.3 : 1) * (1 - 0.15 * execPower(g, 'drh')) * difficulty(g).badEventMult

  let revenue = 0
  let costs = 0
  let staffTotal = 0
  for (const b of g.businesses) {
    const headcount = Object.values(b.staff).reduce((s, n) => s + n, 0)
    const strike = headcount >= 15 && chance(strikeP) ? 0.5 : 0
    if (strike) log(g, 'bad', `✊ Grève chez ${b.name} : l’activité tourne à moitié ce mois-ci.`)
    const r = simulateBusiness(g, b, strike)
    const sc = staffCost(g, b)
    staffTotal += sc
    const bCosts = r.costs + sc
    const profit = r.revenue - bCosts
    b.history.push({ turn: g.turn, revenue: r.revenue, costs: bCosts, profit })
    if (b.history.length > 240) b.history.shift()
    revenue += r.revenue
    costs += bCosts
    g.group.cash += profit
    lines.push({ label: b.name, value: profit })
  }

  // Siège : cadres, salaire du PDG, assurance, pots-de-vin
  const execCost = g.execs.reduce((s, e) => s + e.salary, 0)
  const ceoCost = g.group.ceoSalary * 1.45
  const insurance = g.group.insurance ? insuranceCost(g) : 0
  const contracts = publicContracts(g)
  const hq = execCost + ceoCost + insurance + g.illegal.bribes
  g.group.cash += contracts - hq
  revenue += contracts
  costs += hq
  if (execCost) lines.push({ label: 'Cadres dirigeants', value: -execCost })
  if (ceoCost) lines.push({ label: 'Votre salaire (chargé)', value: -ceoCost })
  if (insurance) lines.push({ label: 'Assurance multirisque', value: -insurance })
  if (g.illegal.bribes) lines.push({ label: 'Lobbying « discret »', value: -g.illegal.bribes })
  if (contracts) lines.push({ label: 'Marchés publics obtenus', value: contracts })
  if (g.group.ceoSalary > 0) {
    const net = g.group.ceoSalary * 0.75
    g.personal.cash += net
    g.personal.salaryReceived += net
  }

  const { interest } = processLoans(g)
  if (interest) lines.push({ label: 'Intérêts d’emprunt', value: -interest })

  // Impôt sur les sociétés (arcade : 25 % des bénéfices mensuels)
  const taxable = revenue - costs - interest
  let tax = 0
  let taxSaved = 0
  if (taxable > 0) {
    const fullTax = taxable * 0.25 * (1 - 0.01 * execPower(g, 'daf'))
    const reduction = TAX_FRAUD_LEVELS[g.illegal.taxFraud].reduction
    tax = fullTax * (1 - reduction)
    taxSaved = fullTax - tax
    g.group.cash -= tax
    lines.push({ label: 'Impôt sur les sociétés', value: -tax })
  }
  const blackSaved = g.illegal.blackWork > 0 ? (staffTotal / (1 - g.illegal.blackWork * 0.4)) * g.illegal.blackWork * 0.4 : 0
  processIllegal(g, taxSaved, blackSaved)

  resolveSubsidies(g)
  rollEvents(g)

  for (const b of g.businesses) b.valuation = businessValuation(g, b)
  const gv = groupValue(g)
  if (gv >= 3_000_000 && !g.group.unlocked.includes('fund')) {
    g.group.unlocked.push('fund')
    log(g, 'good', '🔓 Votre groupe vaut 3 M€ : vous pouvez créer un fonds d’investissement.')
  }
  if (gv >= 10_000_000 && !g.group.unlocked.includes('giga')) {
    g.group.unlocked.push('giga')
    log(g, 'good', '🔓 10 M€ : les méga-usines sont débloquées.')
  }
  if (gv >= 20_000_000 && !g.group.unlocked.includes('bank')) {
    g.group.unlocked.push('bank')
    log(g, 'good', '🔓 20 M€ : vous pouvez demander une licence bancaire.')
  }
  updateSentiment(g)
  refreshListings(g)
  if (g.turn % 6 === 5) refreshCandidates(g)

  // Santé financière
  const profit = revenue - costs - interest - tax
  if (g.group.cash < 0) {
    g.group.negativeMonths += 1
    log(g, 'bad', `⚠️ Trésorerie négative (${g.group.negativeMonths}/3 mois). Renflouez le groupe ou c’est la faillite !`)
  } else g.group.negativeMonths = 0
  g.group.lossMonths = profit < 0 ? g.group.lossMonths + 1 : Math.max(0, g.group.lossMonths - 1)

  const nw = netWorth(g)
  g.netWorthHistory.push({ turn: g.turn, netWorth: nw, groupValue: gv, personal: personalWealth(g), revenue, profit })
  g.lastReport = { turn: g.turn, revenue, costs: costs + interest, profit, tax, interest, netWorthDelta: nw - before, lines }

  g.turn += 1

  if (g.over) return finalize(g)
  if (g.group.negativeMonths >= 3) {
    g.over = { reason: 'bankrupt', text: 'Trois mois de trésorerie négative : le tribunal de commerce prononce la liquidation judiciaire de votre groupe. Il ne vous reste que votre fortune personnelle.', finalNetWorth: 0, score: 0 }
    return finalize(g)
  }
  if (g.group.playerShare < 0.34 && g.group.lossMonths >= 8) {
    g.over = { reason: 'evicted', text: 'Les actionnaires majoritaires vous évincent de la présidence après des mois de pertes. Vous gardez vos actions, mais la partie est finie.', finalNetWorth: 0, score: 0 }
    return finalize(g)
  }
  if (g.turn >= totalTurns(g)) {
    g.over = { reason: 'time', text: `Les ${g.durationYears} ans sont écoulés. L’heure du bilan a sonné !`, finalNetWorth: 0, score: 0 }
    return finalize(g)
  }
}

export function finalize(g: Game) {
  if (!g.over) return
  let nw: number
  switch (g.over.reason) {
    case 'bankrupt':
    case 'prison':
      nw = personalWealth(g)
      break
    default:
      nw = netWorth(g)
  }
  g.over.finalNetWorth = nw
  g.over.score = score(g, nw)
}

export function quitGame(g: Game) {
  if (g.over) return
  g.over = { reason: 'quit', text: 'Vous avez décidé de vendre et de partir à la retraite anticipée.', finalNetWorth: 0, score: 0 }
  finalize(g)
}
