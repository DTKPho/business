import type { DifficultyId, ProfileId } from '../game/types'

export interface ProfileBonuses {
  subsidyChance: number // +x (0.25 = +25 points)
  loanRateDelta: number // points de %
  creditMult: number
  execCostMult: number
  techDev: number
  industryEff: number
  retailQuality: number // bonus de réputation cible
  financeInsight: boolean
  financeReturn: number // points de % / an
}

export interface ProfileDef {
  id: ProfileId
  name: string
  emoji: string
  desc: string
  personalCash: number
  familyBase: number
  perks: string[]
  bonuses: ProfileBonuses
}

const none: ProfileBonuses = {
  subsidyChance: 0,
  loanRateDelta: 0,
  creditMult: 1,
  execCostMult: 1,
  techDev: 0,
  industryEff: 0,
  retailQuality: 0,
  financeInsight: false,
  financeReturn: 0,
}

export const PROFILES: ProfileDef[] = [
  {
    id: 'heir',
    name: 'Enfant de bonne famille',
    emoji: '🎩',
    desc: 'Un nom, un carnet d’adresses et une famille qui peut signer de gros chèques.',
    personalCash: 400_000,
    familyBase: 600_000,
    perks: ['400 k€ de départ', 'Famille très généreuse', 'Taux bancaires −0,5 pt'],
    bonuses: { ...none, loanRateDelta: -0.5, creditMult: 1.3 },
  },
  {
    id: 'student',
    name: 'Étudiant·e fauché·e',
    emoji: '🎒',
    desc: 'Pas un rond, mais une énergie folle et les aides publiques vous adorent.',
    personalCash: 4_000,
    familyBase: 8_000,
    perks: ['4 k€ de départ', 'Aides publiques +30 %', 'Prêt d’honneur garanti'],
    bonuses: { ...none, subsidyChance: 0.3 },
  },
  {
    id: 'exec',
    name: 'Ex-cadre supérieur·e',
    emoji: '💼',
    desc: 'Vingt ans en grand groupe : les banques et les chasseurs de têtes vous connaissent.',
    personalCash: 150_000,
    familyBase: 40_000,
    perks: ['150 k€ de départ', 'Taux bancaires −1 pt', 'Crédit ×1,6', 'Cadres −15 % de salaire'],
    bonuses: { ...none, loanRateDelta: -1, creditMult: 1.6, execCostMult: 0.85 },
  },
  {
    id: 'engineer',
    name: 'Ingénieur·e',
    emoji: '🛠️',
    desc: 'Vous savez construire des produits et faire tourner des machines.',
    personalCash: 50_000,
    familyBase: 20_000,
    perks: ['50 k€ de départ', 'Développement tech +25 %', 'Productivité industrielle +15 %'],
    bonuses: { ...none, techDev: 0.25, industryEff: 0.15 },
  },
  {
    id: 'chef',
    name: 'Chef·fe cuisinier·e',
    emoji: '👨‍🍳',
    desc: 'Votre talent fait la réputation de vos établissements.',
    personalCash: 35_000,
    familyBase: 15_000,
    perks: ['35 k€ de départ', 'Réputation restauration/commerce +0,6 ★'],
    bonuses: { ...none, retailQuality: 0.6 },
  },
  {
    id: 'trader',
    name: 'Ancien·ne trader',
    emoji: '📈',
    desc: 'Vous lisez les marchés mieux que personne.',
    personalCash: 90_000,
    familyBase: 25_000,
    perks: ['90 k€ de départ', 'Voit les tendances boursières', 'Banque/fonds +1,5 pt de rendement'],
    bonuses: { ...none, financeInsight: true, financeReturn: 1.5 },
  },
]

export const profileById = (id: ProfileId) => PROFILES.find((p) => p.id === id)!

export interface DifficultyDef {
  id: DifficultyId
  name: string
  desc: string
  cashMult: number
  demandMult: number
  rateDelta: number
  badEventMult: number
  auditMult: number
  scoreMult: number
}

export const DIFFICULTIES: DifficultyDef[] = [
  {
    id: 'easy',
    name: 'Facile',
    desc: 'Clients nombreux, banques conciliantes, peu de pépins. Score ×0,7.',
    cashMult: 1.5,
    demandMult: 1.15,
    rateDelta: -1,
    badEventMult: 0.6,
    auditMult: 0.7,
    scoreMult: 0.7,
  },
  {
    id: 'normal',
    name: 'Normal',
    desc: 'L’équilibre voulu. Score ×1.',
    cashMult: 1,
    demandMult: 1,
    rateDelta: 0,
    badEventMult: 1,
    auditMult: 1,
    scoreMult: 1,
  },
  {
    id: 'hard',
    name: 'Difficile',
    desc: 'Marché dur, crédit cher, fisc vigilant. Score ×1,5.',
    cashMult: 0.7,
    demandMult: 0.88,
    rateDelta: 1.5,
    badEventMult: 1.5,
    auditMult: 1.4,
    scoreMult: 1.5,
  },
]

export const difficultyById = (id: DifficultyId) => DIFFICULTIES.find((d) => d.id === id)!
