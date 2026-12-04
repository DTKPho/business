import { difficultyById, profileById } from '../data/profiles'
import type { ExecPosition, Game } from './types'

/** Puissance effective d'un cadre (0 si poste vacant). */
export function execPower(g: Game, position: ExecPosition): number {
  const e = g.execs.find((x) => x.position === position)
  if (!e) return 0
  return e.skill * (e.trait === 'visionnaire' ? 1.2 : 1)
}

export const profile = (g: Game) => profileById(g.profile)
export const difficulty = (g: Game) => difficultyById(g.difficulty)

/** Multiplicateur de coût salarial selon politique, DRH et travail au noir. */
export function salaryMult(g: Game): number {
  const policy = g.group.salaryPolicy === 'low' ? 0.9 : g.group.salaryPolicy === 'generous' ? 1.15 : 1
  const drh = 1 - 0.02 * execPower(g, 'drh')
  const black = 1 - g.illegal.blackWork * 0.4
  return policy * drh * black
}

/** Efficacité des équipes (multiplicateur de productivité). */
export function staffEfficiency(g: Game): number {
  const policy = g.group.salaryPolicy === 'low' ? 0.92 : g.group.salaryPolicy === 'generous' ? 1.08 : 1
  return policy * (1 + 0.03 * execPower(g, 'drh'))
}

export const marketingMult = (g: Game) => 1 + 0.07 * execPower(g, 'cco')

export function trendMult(g: Game, sector: keyof Game['trends']): number {
  return g.trends[sector].value
}
