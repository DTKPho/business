import { MONTHS } from '../data/catalog'
import type { Game, LogEntry } from './types'

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
export const rand = (min: number, max: number) => min + Math.random() * (max - min)
export const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1))
export const chance = (p: number) => Math.random() < p
export const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]

export function gauss(): number {
  let u = 0
  let v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

export function poisson(lambda: number): number {
  if (lambda <= 0) return 0
  if (lambda > 30) return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * gauss()))
  const L = Math.exp(-lambda)
  let k = 0
  let p = 1
  do {
    k++
    p *= Math.random()
  } while (p > L)
  return k - 1
}

export function nextId(g: Game, prefix: string): string {
  g.idSeq += 1
  return `${prefix}${g.idSeq}`
}

export function log(g: Game, kind: LogEntry['kind'], text: string) {
  g.log.unshift({ turn: g.turn, kind, text })
  if (g.log.length > 400) g.log.length = 400
}

export function dateLabel(startYear: number, turn: number): string {
  const m = ((turn % 12) + 12) % 12
  const y = startYear + Math.floor(turn / 12)
  return `${MONTHS[m]} ${y}`
}

export const totalTurns = (g: Game) => g.durationYears * 12
