import { EXEC_TRAITS, FIRST_NAMES, LAST_NAMES, POSITIONS, ROLES, SUBSIDIES } from '../data/catalog'
import { allLines, lineValue } from './industry'
import { difficulty, execPower, profile, salaryMult } from './modifiers'
import type { Executive, ExecPosition, Game } from './types'
import { equityValue, groupValue, growth, recent, totalDebt } from './valuation'
import { chance, clamp, log, nextId, pick, rand } from './util'

// ---------------- Crédit ----------------

export function annualRevenue(g: Game) {
  return g.businesses.reduce((s, b) => s + recent(b).revenue * 12, 0)
}

export function creditLimit(g: Game) {
  const assets = g.businesses.reduce((s, b) => s + b.valuation, 0)
  const raw = (assets * 0.4 + annualRevenue(g) * 0.3 + Math.max(0, g.group.cash) * 0.2) * profile(g).bonuses.creditMult + 30_000
  return Math.max(0, raw - totalDebt(g))
}

export function loanRate(g: Game, months: number) {
  const value = Math.max(50_000, groupValue(g) + totalDebt(g))
  const leverage = totalDebt(g) / value
  const r =
    g.baseRate +
    1.3 +
    leverage * 3 +
    difficulty(g).rateDelta +
    profile(g).bonuses.loanRateDelta -
    0.25 * execPower(g, 'daf') +
    (months > 60 ? 0.6 : months > 24 ? 0.3 : 0)
  return Math.round(clamp(r, 0.8, 18) * 100) / 100
}

export function annuity(amount: number, ratePct: number, months: number) {
  const r = ratePct / 100 / 12
  if (r === 0) return amount / months
  return (amount * r) / (1 - Math.pow(1 + r, -months))
}

export function takeLoan(g: Game, amount: number, months: number, label = 'Prêt bancaire', rateOverride?: number): string | void {
  if (amount <= 0) return
  if (rateOverride === undefined && amount > creditLimit(g)) return 'La banque refuse : montant au-dessus de votre capacité d’emprunt.'
  const rate = rateOverride ?? loanRate(g, months)
  g.group.loans.push({ id: nextId(g, 'L'), label, remaining: amount, rate, monthsLeft: months, payment: annuity(amount, rate, months) })
  g.group.cash += amount
  log(g, 'info', `${label} de ${fmtK(amount)} obtenu à ${rate.toFixed(2)} % sur ${months} mois.`)
}

export function repayLoan(g: Game, id: string): string | void {
  const loan = g.group.loans.find((l) => l.id === id)
  if (!loan) return
  const cost = loan.remaining * 1.01
  if (g.group.cash < cost) return 'Trésorerie insuffisante.'
  g.group.cash -= cost
  g.group.loans = g.group.loans.filter((l) => l.id !== id)
  log(g, 'info', `${loan.label} remboursé par anticipation.`)
}

/** Échéances du mois. Retourne les intérêts payés. */
export function processLoans(g: Game) {
  let interest = 0
  let principal = 0
  for (const l of g.group.loans) {
    const i = (l.remaining * l.rate) / 100 / 12
    const p = Math.min(l.remaining, l.payment - i)
    l.remaining -= p
    l.monthsLeft -= 1
    interest += i
    principal += p
  }
  g.group.loans = g.group.loans.filter((l) => l.monthsLeft > 0 && l.remaining > 1)
  g.group.cash -= interest + principal
  return { interest, principal }
}

const fmtK = (v: number) => (v >= 1e6 ? `${(v / 1e6).toFixed(2)} M€` : `${Math.round(v / 1000)} k€`)

// ---------------- Levées de fonds ----------------

export interface RoundDef {
  id: string
  name: string
  min: number
  max: number
  minRevenue: number // CA mensuel moyen requis
  desc: string
}

export const ROUNDS: RoundDef[] = [
  { id: 'angels', name: 'Business angels', min: 50_000, max: 600_000, minRevenue: 0, desc: 'Des entrepreneurs aguerris misent sur vous.' },
  { id: 'seed', name: 'Seed', min: 500_000, max: 3_000_000, minRevenue: 15_000, desc: 'Premier tour institutionnel.' },
  { id: 'A', name: 'Série A', min: 3_000_000, max: 15_000_000, minRevenue: 120_000, desc: 'Accélération : un VC prend un siège au conseil.' },
  { id: 'B', name: 'Série B', min: 15_000_000, max: 60_000_000, minRevenue: 700_000, desc: 'Passage à l’échelle nationale.' },
  { id: 'C', name: 'Série C', min: 60_000_000, max: 250_000_000, minRevenue: 2_500_000, desc: 'Expansion massive, avant une introduction en bourse.' },
]

export function groupGrowth(g: Game) {
  const weights = g.businesses.map((b) => recent(b).revenue)
  const total = weights.reduce((s, x) => s + x, 0)
  if (total <= 0) return 0.2
  return g.businesses.reduce((s, b, i) => s + growth(b) * weights[i], 0) / total
}

export function hype(g: Game) {
  const techShare = g.businesses.filter((b) => b.kind === 'tech').length / Math.max(1, g.businesses.length)
  return clamp(1.15 + groupGrowth(g) * 2.2 + techShare * (g.trends.tech.value - 1) * 1.5, 0.7, 4.5)
}

export function preMoney(g: Game) {
  return Math.max(100_000, groupValue(g)) * hype(g) * (1 + 0.04 * execPower(g, 'daf'))
}

export const monthlyRevenue = (g: Game) => g.businesses.reduce((s, b) => s + recent(b).revenue, 0)

export function roundAvailable(g: Game, r: RoundDef): string | null {
  if (g.group.listed) return 'Votre groupe est coté : levez via la bourse.'
  if (g.turn - g.group.lastRoundTurn < 6) return `Prochain tour possible dans ${6 - (g.turn - g.group.lastRoundTurn)} mois.`
  if (!g.cheatMode && monthlyRevenue(g) < r.minRevenue) return `CA mensuel requis : ${fmtK(r.minRevenue)}.`
  return null
}

const INVESTOR_NAMES = ['Partech Lumière', 'Atlas Ventures', 'Kima Capital', 'Elaia Growth', 'Seine Partners', 'Alven Capital', 'Northzone Europe', 'Eurazeo Growth', 'Bpifrance', 'Idinvest', 'Sequoia Europe', 'Index Capital']

export function raiseFunds(g: Game, roundId: string, amount: number): string | void {
  const r = ROUNDS.find((x) => x.id === roundId)!
  const blocked = roundAvailable(g, r)
  if (blocked) return blocked
  if (amount < r.min || amount > r.max) return 'Montant hors fourchette.'
  const pre = preMoney(g)
  if (amount > pre * 1.5) return 'Les investisseurs refusent de mettre plus que 1,5× la valorisation.'
  g.group.lastRoundTurn = g.turn
  const p = clamp(0.72 + 0.05 * execPower(g, 'daf') + (hype(g) - 1.5) * 0.08, 0.25, 0.95)
  if (!chance(p)) {
    log(g, 'bad', `${r.name} : les investisseurs ont décliné. Nouvelle tentative possible dans 6 mois.`)
    return
  }
  const dilution = amount / (pre + amount)
  g.group.playerShare *= 1 - dilution
  for (const inv of g.group.investors) inv.share *= 1 - dilution
  const name = r.id === 'angels' ? 'Business angels' : pick(INVESTOR_NAMES)
  g.group.investors.push({ name, share: dilution, round: r.name, turn: g.turn, amount })
  g.group.cash += amount * 0.97
  log(g, 'good', `${r.name} bouclée : ${fmtK(amount)} levés auprès de ${name}, valorisation pré-money ${fmtK(pre)} (dilution ${(dilution * 100).toFixed(1)} %).`)
}

export function ipoAvailable(g: Game): string | null {
  if (g.group.listed) return 'Déjà coté.'
  if (g.cheatMode) return null
  if (groupValue(g) < 50_000_000) return 'Valeur du groupe requise : 50 M€.'
  const last6 = g.netWorthHistory.slice(-6)
  if (last6.length < 6 || last6.some((p) => p.profit <= 0)) return 'Il faut 6 mois consécutifs de bénéfices.'
  return null
}

export function doIPO(g: Game): string | void {
  const blocked = ipoAvailable(g)
  if (blocked) return blocked
  const pre = preMoney(g)
  const amount = pre * 0.25
  const dilution = amount / (pre + amount)
  g.group.playerShare *= 1 - dilution
  for (const inv of g.group.investors) inv.share *= 1 - dilution
  g.group.investors.push({ name: 'Flottant (bourse)', share: dilution, round: 'Introduction en bourse', turn: g.turn, amount })
  g.group.cash += amount * 0.95
  g.group.listed = true
  g.group.sentiment = clamp(hype(g) * 0.8, 1, 2.5)
  log(g, 'good', `🔔 Introduction en bourse réussie ! ${fmtK(amount)} levés.`)
}

export function updateSentiment(g: Game) {
  if (!g.group.listed) return
  const target = clamp(1 + groupGrowth(g) * 1.6 + (g.trends.finance.value - 1) * 0.8, 0.5, 3)
  g.group.sentiment = clamp(g.group.sentiment + (target - g.group.sentiment) * 0.15 + (Math.random() - 0.5) * 0.08, 0.4, 3.5)
}

/** Vente (fraction > 0) ou rachat (fraction < 0) de parts du groupe coté par le joueur. */
export function tradeOwnShares(g: Game, fraction: number): string | void {
  if (!g.group.listed) return 'Le groupe n’est pas coté.'
  const cap = equityValue(g)
  if (fraction > 0) {
    if (fraction > g.group.playerShare) return 'Vous ne détenez pas autant de parts.'
    const proceeds = fraction * cap * 0.97 * 0.7 // décote de bloc + flat tax
    g.group.playerShare -= fraction
    const float = g.group.investors.find((i) => i.round === 'Introduction en bourse')
    if (float) float.share += fraction
    g.personal.cash += proceeds
    g.group.sentiment *= 1 - fraction * 0.5
    log(g, 'info', `Vous cédez ${(fraction * 100).toFixed(1)} % du groupe en bourse (+${fmtK(proceeds)} nets).`)
  } else {
    const f = -fraction
    const float = g.group.investors.find((i) => i.round === 'Introduction en bourse')
    if (!float || float.share < f) return 'Pas assez de titres sur le marché.'
    const cost = f * cap * 1.02
    if (g.personal.cash < cost) return 'Fortune personnelle insuffisante.'
    g.personal.cash -= cost
    float.share -= f
    g.group.playerShare += f
    log(g, 'info', `Vous rachetez ${(f * 100).toFixed(1)} % du groupe pour ${fmtK(cost)}.`)
  }
}

// ---------------- Argent personnel ----------------

export function payDividend(g: Game, amount: number): string | void {
  if (amount <= 0) return
  if (g.group.cash < amount) return 'Trésorerie insuffisante.'
  g.group.cash -= amount
  const mine = amount * g.group.playerShare * 0.7
  g.personal.cash += mine
  g.personal.dividendsReceived += mine
  log(g, 'info', `Dividende de ${fmtK(amount)} versé, dont ${fmtK(mine)} nets pour vous (flat tax 30 %).`)
}

export function injectPersonal(g: Game, amount: number): string | void {
  if (amount <= 0) return
  if (g.personal.cash < amount) return 'Fortune personnelle insuffisante.'
  g.personal.cash -= amount
  g.group.cash += amount
  log(g, 'info', `Vous injectez ${fmtK(amount)} de votre poche dans le groupe.`)
}

export function familyAvailable(g: Game): string | null {
  if (g.personal.familyRequests >= 3) return 'Votre famille ne peut plus rien pour vous.'
  if (g.personal.familyRequests > 0 && g.turn - g.personal.lastFamilyTurn < 12) return `Revenez dans ${12 - (g.turn - g.personal.lastFamilyTurn)} mois.`
  return null
}

export function askFamily(g: Game): string | void {
  const blocked = familyAvailable(g)
  if (blocked) return blocked
  const amount = Math.round((profile(g).familyBase * difficulty(g).cashMult * rand(0.6, 1)) / Math.pow(2, g.personal.familyRequests) / 100) * 100
  g.personal.familyRequests += 1
  g.personal.lastFamilyTurn = g.turn
  g.personal.cash += amount
  log(g, 'good', `👪 Votre famille vous donne ${fmtK(amount)}. « Ne nous déçois pas. »`)
}

// ---------------- Aides publiques ----------------

function lastSubsidyTurn(g: Game, id: string) {
  const turns = g.group.subsidiesReceived.filter((s) => s.startsWith(id + ':')).map((s) => Number(s.split(':')[1]))
  return turns.length ? Math.max(...turns) : null
}

export function subsidyBlocked(g: Game, id: string): string | null {
  const def = SUBSIDIES.find((s) => s.id === id)!
  if (g.group.applications.some((a) => a.subsidyId === id)) return 'Dossier en cours d’instruction.'
  const last = lastSubsidyTurn(g, id)
  if (def.once && last !== null) return 'Déjà obtenue.'
  if (!def.once && last !== null && g.turn - last < 12) return `Renouvelable dans ${12 - (g.turn - last)} mois.`
  if (def.kinds && !g.businesses.some((b) => def.kinds!.includes(b.kind))) return 'Aucune activité éligible.'
  if (id === 'honneur' && g.turn >= 24) return 'Réservé aux groupes de moins de 2 ans.'
  if (id === 'creation' && g.turn >= 36) return 'Réservé aux entreprises de moins de 3 ans.'
  if (id === 'embauche' && staffCount(g) === 0) return 'Aucun salarié.'
  return null
}

export function subsidyChance(g: Game, id: string) {
  const def = SUBSIDIES.find((s) => s.id === id)!
  if (id === 'honneur' && g.profile === 'student') return 1
  const reseau = g.execs.some((e) => e.trait === 'reseau') ? 0.05 : 0
  const lobby = g.illegal.bribes >= 5_000 ? 0.2 : 0
  return clamp(def.chance + profile(g).bonuses.subsidyChance + reseau + lobby, 0, 0.98)
}

export function applySubsidy(g: Game, id: string): string | void {
  const blocked = subsidyBlocked(g, id)
  if (blocked) return blocked
  const def = SUBSIDIES.find((s) => s.id === id)!
  g.group.applications.push({ id: nextId(g, 'a'), subsidyId: id, resolveTurn: g.turn + def.delay })
  log(g, 'info', `Dossier « ${def.name} » déposé. Réponse dans ${def.delay} mois.`)
}

export const staffCount = (g: Game) => g.businesses.reduce((s, b) => s + Object.values(b.staff).reduce((a, x) => a + x, 0), 0)

export function resolveSubsidies(g: Game) {
  const due = g.group.applications.filter((a) => a.resolveTurn <= g.turn)
  g.group.applications = g.group.applications.filter((a) => a.resolveTurn > g.turn)
  for (const a of due) {
    const def = SUBSIDIES.find((s) => s.id === a.subsidyId)!
    if (!chance(subsidyChance(g, def.id))) {
      log(g, 'bad', `Aide « ${def.name} » refusée.`)
      continue
    }
    g.group.subsidiesReceived.push(`${def.id}:${g.turn}`)
    const devs = g.businesses.filter((b) => b.kind === 'tech').reduce((s, b) => s + (b.staff.devs ?? 0), 0)
    let cash = 0
    switch (def.id) {
      case 'honneur':
        takeLoan(g, 40_000, 60, 'Prêt d’honneur', 0)
        break
      case 'export':
        takeLoan(g, 150_000, 60, 'Avance export', 0)
        break
      case 'creation':
        cash = 15_000
        break
      case 'innovation':
        cash = Math.min(150_000, 0.3 * 12 * devs * ROLES.devs.salary)
        break
      case 'cir':
        cash = 0.3 * 12 * devs * ROLES.devs.salary
        break
      case 'embauche':
        cash = 2_000 * Math.min(200, staffCount(g))
        break
      case 'reindus':
        cash = Math.min(2_000_000, 0.2 * g.businesses.filter((b) => b.kind === 'industry').reduce((s, b) => s + allLines(b).reduce((x, l) => x + lineValue(l), 0), 0))
        break
      case 'renov':
        cash = 25_000 * Math.min(10, g.businesses.filter((b) => b.kind === 'realestate').reduce((s, b) => s + b.realestate!.properties.filter((p) => p.condition === 1).length, 0))
        break
    }
    g.group.cash += cash
    log(g, 'good', `Aide « ${def.name} » accordée${cash ? ` : +${fmtK(cash)}` : ''} !`)
  }
}

// ---------------- Personnel & cadres ----------------

export function setStaff(g: Game, bizId: string, role: string, count: number): string | void {
  const b = g.businesses.find((x) => x.id === bizId)
  if (!b) return
  const n = Math.max(0, Math.round(count))
  const cur = b.staff[role] ?? 0
  const salary = ROLES[role].salary * salaryMult(g)
  if (n > cur) {
    const fee = (n - cur) * salary * 0.5
    if (g.group.cash < fee) return 'Trésorerie insuffisante pour les frais de recrutement.'
    g.group.cash -= fee
  } else if (n < cur) {
    g.group.cash -= (cur - n) * salary * 1.5
  }
  b.staff[role] = n
}

export function makeCandidate(g: Game, position?: ExecPosition): Executive {
  const positions = Object.keys(POSITIONS) as ExecPosition[]
  const pos = position ?? pick(positions)
  const skill = clamp(Math.round(rand(1, 5.4) - (Math.random() < 0.5 ? 1 : 0)), 1, 5)
  const trait = pick(EXEC_TRAITS).id
  let salary = (5_500 + skill * skill * 1_300) * profile(g).bonuses.execCostMult
  if (trait === 'econome') salary *= 0.85
  return {
    id: nextId(g, 'x'),
    name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
    position: pos,
    skill,
    salary: Math.round(salary / 100) * 100,
    trait,
  }
}

export function refreshCandidates(g: Game) {
  const positions = Object.keys(POSITIONS) as ExecPosition[]
  g.candidates = positions.map((p) => makeCandidate(g, p))
  for (let i = 0; i < 3; i++) g.candidates.push(makeCandidate(g))
}

export function headhunt(g: Game): string | void {
  if (g.group.cash < 20_000) return 'Trésorerie insuffisante.'
  g.group.cash -= 20_000
  refreshCandidates(g)
  log(g, 'info', 'Un cabinet de chasse de têtes vous présente de nouveaux profils.')
}

export function hireExec(g: Game, candidateId: string): string | void {
  const c = g.candidates.find((x) => x.id === candidateId)
  if (!c) return
  const fee = c.salary * 2
  if (g.group.cash < fee) return 'Trésorerie insuffisante (frais de recrutement : 2 mois de salaire).'
  g.group.cash -= fee
  const prev = g.execs.find((e) => e.position === c.position)
  if (prev) fireExec(g, prev.id)
  g.execs.push(c)
  g.candidates = g.candidates.filter((x) => x.id !== candidateId)
  log(g, 'good', `${c.name} rejoint le groupe : ${POSITIONS[c.position].name}.`)
}

export function fireExec(g: Game, id: string) {
  const e = g.execs.find((x) => x.id === id)
  if (!e) return
  g.group.cash -= e.salary * 3
  g.execs = g.execs.filter((x) => x.id !== id)
  log(g, 'info', `${e.name} quitte le groupe (indemnités : 3 mois de salaire).`)
}
