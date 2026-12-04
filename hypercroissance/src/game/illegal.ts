import { difficulty, execPower } from './modifiers'
import type { Game } from './types'
import { chance, clamp, log, rand } from './util'

export const TAX_FRAUD_LEVELS = [
  { name: 'Aucune', reduction: 0, desc: 'Vous payez tout. Bravo.' },
  { name: 'Optimisation agressive', reduction: 0.3, desc: 'Notes de frais créatives, charges gonflées. −30 % d’impôt.' },
  { name: 'Fausses factures', reduction: 0.6, desc: 'Sociétés écrans et facturation fictive. −60 % d’impôt.' },
  { name: 'Fraude massive', reduction: 0.9, desc: 'Comptabilité parallèle et paradis fiscal. −90 % d’impôt.' },
]

/** Bénéfices tirés des marchés publics obtenus via pots-de-vin. */
export function publicContracts(g: Game) {
  if (g.illegal.bribes <= 0) return 0
  const eligible = g.businesses.some((b) => b.kind === 'industry' || b.kind === 'tech' || b.kind === 'realestate')
  if (!eligible) return 0
  return g.illegal.bribes * rand(1.6, 3.4)
}

export function processIllegal(g: Game, taxSaved: number, blackSaved: number) {
  const il = g.illegal
  const legal = execPower(g, 'legal')
  il.gainsSinceAudit += taxSaved + blackSaved
  il.suspicion += il.taxFraud * 2.5 + il.blackWork * 14 + Math.min(12, il.bribes / 8_000)
  il.suspicion -= 2 + legal * 0.5
  il.suspicion = clamp(il.suspicion, 0, 100)

  const p = (0.008 + Math.pow(il.suspicion / 100, 1.6) * 0.3) * difficulty(g).auditMult * (1 - 0.12 * legal)
  if (!chance(p)) return
  il.audits += 1
  if (il.gainsSinceAudit < 1_000 && il.taxFraud === 0 && il.blackWork === 0 && il.bribes === 0) {
    log(g, 'legal', '🔍 Contrôle fiscal de routine : rien à signaler, vos comptes sont propres.')
    il.suspicion = Math.max(0, il.suspicion - 10)
    return
  }
  const fine = Math.max(20_000, il.gainsSinceAudit * 1.8) * (1 - 0.1 * legal)
  g.group.cash -= fine
  for (const b of g.businesses) if (b.retail) b.retail.reputation = clamp(b.retail.reputation - 0.5, 1, 5)
  log(g, 'legal', `🚨 Contrôle ! Le fisc et l’URSSAF découvrent vos pratiques : amende et redressement de ${Math.round(fine / 1000)} k€.`)
  const prisonP = clamp(((il.suspicion - 50) / 100) * 1.3, 0, 0.65) * (1 - 0.12 * legal)
  if (chance(prisonP)) {
    g.personal.cash *= 0.5
    g.over = {
      reason: 'prison',
      text: 'Mis·e en examen pour fraude fiscale aggravée et abus de biens sociaux, vous êtes condamné·e à de la prison ferme. Votre fortune personnelle est saisie de moitié et vous perdez le contrôle de vos sociétés.',
      finalNetWorth: 0,
      score: 0,
    }
    return
  }
  il.gainsSinceAudit = 0
  il.suspicion = 30
}

export function siphon(g: Game, amount: number): string | void {
  if (amount <= 0) return
  if (g.group.cash < amount) return 'Trésorerie insuffisante.'
  g.group.cash -= amount
  g.personal.cash += amount
  g.illegal.gainsSinceAudit += amount
  g.illegal.suspicion = clamp(g.illegal.suspicion + Math.min(40, amount / 25_000), 0, 100)
  log(g, 'legal', `Vous détournez discrètement ${Math.round(amount / 1000)} k€ du groupe vers un compte offshore.`)
}
