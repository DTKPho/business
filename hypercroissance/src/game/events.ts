import { LOCATIONS, POSITIONS, ROLES } from '../data/catalog'
import { preMoney } from './group'
import { allLines } from './industry'
import { difficulty, execPower } from './modifiers'
import { propertyValue } from './realestate'
import { conceptOf } from './retail'
import type { Business, Game, PendingDilemma } from './types'
import { groupValue, growth } from './valuation'
import { chance, clamp, log, nextId, pick, rand, randInt } from './util'

const k = (v: number) => (Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(2)} M€` : `${Math.round(v / 1000)} k€`)
const byKind = (g: Game, kind: Business['kind']) => g.businesses.filter((b) => b.kind === kind)
const lastRevenue = (b: Business) => b.history[b.history.length - 1]?.revenue ?? 0

interface InstantEvent {
  id: string
  bad: boolean
  weight: number
  when: (g: Game) => boolean
  run: (g: Game) => void
}

const EVENTS: InstantEvent[] = [
  {
    id: 'viral', bad: false, weight: 3,
    when: (g) => byKind(g, 'retail').some((b) => b.retail!.sites.length > 0),
    run: (g) => {
      const b = pick(byKind(g, 'retail').filter((x) => x.retail!.sites.length > 0))
      b.retail!.reputation = clamp(b.retail!.reputation + 0.5, 1, 5)
      log(g, 'good', `✨ ${b.name} devient viral sur TikTok : la réputation s’envole.`)
    },
  },
  {
    id: 'badbuzz', bad: true, weight: 3,
    when: (g) => byKind(g, 'retail').some((b) => b.retail!.sites.length > 0),
    run: (g) => {
      const b = pick(byKind(g, 'retail').filter((x) => x.retail!.sites.length > 0))
      b.retail!.reputation = clamp(b.retail!.reputation - 0.7, 1, 5)
      log(g, 'bad', `💥 Bad buzz : un avis client incendiaire sur ${b.name} fait le tour des réseaux.`)
    },
  },
  {
    id: 'hygiene', bad: true, weight: 2,
    when: (g) => byKind(g, 'retail').some((b) => b.retail!.quality <= 2 && b.retail!.sites.length > 0),
    run: (g) => {
      const b = pick(byKind(g, 'retail').filter((x) => x.retail!.quality <= 2 && x.retail!.sites.length > 0))
      const fine = 8_000 * b.retail!.sites.length
      g.group.cash -= fine
      b.retail!.reputation = clamp(b.retail!.reputation - 0.4, 1, 5)
      log(g, 'bad', `Contrôle sanitaire défavorable chez ${b.name} : ${k(fine)} d’amende.`)
    },
  },
  {
    id: 'techviral', bad: false, weight: 3,
    when: (g) => byKind(g, 'tech').some((b) => b.tech!.features.includes('mvp')),
    run: (g) => {
      const b = pick(byKind(g, 'tech').filter((x) => x.tech!.features.includes('mvp')))
      const t = b.tech!
      const add = Math.round(t.freeUsers * 0.25 + 3_000)
      if (t.freemium) t.freeUsers += add
      else t.paidUsers += add * 0.1
      log(g, 'good', `🚀 ${t.product} est n°1 sur Product Hunt : +${add.toLocaleString('fr-FR')} inscrits.`)
    },
  },
  {
    id: 'leak', bad: true, weight: 2,
    when: (g) => byKind(g, 'tech').some((b) => b.tech!.paidUsers > 500 && !b.tech!.features.includes('compliance')),
    run: (g) => {
      const b = pick(byKind(g, 'tech').filter((x) => x.tech!.paidUsers > 500 && !x.tech!.features.includes('compliance')))
      b.tech!.paidUsers *= 0.9
      const fine = 40_000 + b.tech!.paidUsers * 3
      g.group.cash -= fine
      log(g, 'bad', `🔓 Fuite de données chez ${b.tech!.product} : la CNIL inflige ${k(fine)}, 10 % des abonnés partent.`)
    },
  },
  {
    id: 'bigorder', bad: false, weight: 3,
    when: (g) => byKind(g, 'industry').some((b) => allLines(b).length > 0),
    run: (g) => {
      const b = pick(byKind(g, 'industry').filter((x) => allLines(x).length > 0))
      const gain = Math.max(30_000, lastRevenue(b) * rand(0.3, 0.8))
      g.group.cash += gain
      const last = b.history[b.history.length - 1]
      if (last) {
        last.revenue += gain
        last.profit += gain
      }
      log(g, 'good', `📦 ${b.name} décroche une commande exceptionnelle : +${k(gain)}.`)
    },
  },
  {
    id: 'fire', bad: true, weight: 1,
    when: (g) => byKind(g, 'industry').some((b) => allLines(b).length > 0),
    run: (g) => {
      const b = pick(byKind(g, 'industry').filter((x) => allLines(x).length > 0))
      const f = pick(b.industry!.factories.filter((x) => x.lines.length > 0))
      const line = pick(f.lines)
      if (g.group.insurance) {
        line.wear = 60
        log(g, 'bad', `🔥 Incendie dans une usine de ${b.name}. Heureusement, l’assurance couvre les dégâts.`)
      } else {
        f.lines = f.lines.filter((l) => l.id !== line.id)
        log(g, 'bad', `🔥 Incendie chez ${b.name} : une ligne de production est détruite. Sans assurance, perte sèche.`)
      }
    },
  },
  {
    id: 'water', bad: true, weight: 2,
    when: (g) => byKind(g, 'realestate').some((b) => b.realestate!.properties.length > 0),
    run: (g) => {
      const b = pick(byKind(g, 'realestate').filter((x) => x.realestate!.properties.length > 0))
      const p = pick(b.realestate!.properties)
      const cost = Math.round(rand(5_000, 15_000) + p.surface * 40)
      if (g.group.insurance) log(g, 'info', `Dégât des eaux au ${p.address} : pris en charge par l’assurance.`)
      else {
        g.group.cash -= cost
        log(g, 'bad', `💧 Dégât des eaux au ${p.address} : ${k(cost)} de réparations.`)
      }
    },
  },
  {
    id: 'unpaid', bad: true, weight: 2,
    when: (g) => byKind(g, 'realestate').some((b) => b.realestate!.properties.some((p) => p.rented)),
    run: (g) => {
      const b = pick(byKind(g, 'realestate').filter((x) => x.realestate!.properties.some((p) => p.rented)))
      const p = pick(b.realestate!.properties.filter((x) => x.rented))
      p.rented = false
      log(g, 'bad', `Locataire défaillant au ${p.address} : impayés et procédure d’expulsion.`)
    },
  },
  {
    id: 'lawsuit', bad: true, weight: 2,
    when: (g) => g.businesses.some((b) => Object.values(b.staff).reduce((s, x) => s + x, 0) >= 10),
    run: (g) => {
      const cost = rand(20_000, 140_000) * (1 - 0.1 * execPower(g, 'legal'))
      g.group.cash -= cost
      log(g, 'bad', `⚖️ Procès aux prud’hommes perdu : ${k(cost)} d’indemnités.`)
    },
  },
  {
    id: 'award', bad: false, weight: 1,
    when: (g) => g.turn > 12 && groupValue(g) > 1_000_000,
    run: (g) => {
      g.group.cash += 10_000
      for (const b of byKind(g, 'retail')) b.retail!.reputation = clamp(b.retail!.reputation + 0.2, 1, 5)
      if (g.group.listed) g.group.sentiment *= 1.05
      log(g, 'good', '🏆 Vous êtes élu·e « Entrepreneur·e de l’année » : +10 k€ de prix et un joli coup de projecteur.')
    },
  },
  {
    id: 'taxrefund', bad: false, weight: 1,
    when: (g) => g.businesses.some((b) => lastRevenue(b) > 20_000),
    run: (g) => {
      const v = Math.max(2_000, g.businesses.reduce((s, b) => s + lastRevenue(b), 0) * rand(0.03, 0.1))
      g.group.cash += v
      log(g, 'good', `Remboursement de crédit de TVA inattendu : +${k(v)}.`)
    },
  },
]

// ---------------- Dilemmes ----------------

interface DilemmaDef {
  id: string
  weight: number
  make: (g: Game) => PendingDilemma | null
  resolve: (g: Game, d: PendingDilemma, choice: number) => void
}

const D = (g: Game, defId: string, title: string, text: string, options: [string, string][], data: PendingDilemma['data'] = {}): PendingDilemma => ({
  id: nextId(g, 'd'),
  defId,
  title,
  text,
  options: options.map(([label, detail]) => ({ label, detail })),
  data,
})

const DILEMMAS: DilemmaDef[] = [
  {
    id: 'influencer', weight: 3,
    make: (g) => {
      const b = g.businesses.find((x) => (x.kind === 'retail' && x.retail!.sites.length > 0) || (x.kind === 'tech' && x.tech!.features.includes('mvp')))
      if (!b) return null
      const fee = Math.round(Math.max(20_000, lastRevenue(b) * 0.15) / 1000) * 1000
      return D(g, 'influencer', 'Partenariat influenceur', `Une star d’Instagram (3,2 M d’abonnés) propose de promouvoir ${b.name} pour ${k(fee)}. Son public est volatil et elle a déjà eu des polémiques…`, [
        ['Signer le contrat', `−${k(fee)}. 65 % : énorme coup de boost. 35 % : polémique.`],
        ['Décliner poliment', 'Rien ne se passe.'],
      ], { biz: b.id, fee })
    },
    resolve: (g, d, c) => {
      if (c !== 0) return
      const b = g.businesses.find((x) => x.id === d.data.biz)
      if (!b) return
      g.group.cash -= Number(d.data.fee)
      const ok = chance(0.65)
      if (b.retail) b.retail.reputation = clamp(b.retail.reputation + (ok ? 0.7 : -0.6), 1, 5)
      if (b.tech) {
        if (ok) b.tech.freeUsers += b.tech.freeUsers * 0.3 + 5_000
        else b.tech.paidUsers *= 0.95
      }
      log(g, ok ? 'good' : 'bad', ok ? `Le partenariat est un carton pour ${b.name} !` : `Polémique : l’influenceuse est « cancel », ${b.name} est éclaboussé.`)
    },
  },
  {
    id: 'buyout', weight: 2,
    make: (g) => {
      const candidates = g.businesses.filter((b) => b.valuation > 300_000 && g.turn - b.foundedTurn > 12)
      if (!candidates.length) return null
      const b = pick(candidates)
      const offer = Math.round(b.valuation * rand(1.1, 1.75))
      return D(g, 'buyout', 'Offre de rachat', `Un grand groupe veut racheter ${b.name} pour ${k(offer)} cash (valorisation actuelle estimée : ${k(b.valuation)}).`, [
        ['Vendre', `+${k(offer)} de trésorerie, l’activité quitte le groupe.`],
        ['Refuser', 'Vous gardez votre pépite.'],
      ], { biz: b.id, offer })
    },
    resolve: (g, d, c) => {
      if (c !== 0) return
      const b = g.businesses.find((x) => x.id === d.data.biz)
      if (!b) return
      g.group.cash += Number(d.data.offer)
      g.businesses = g.businesses.filter((x) => x.id !== b.id)
      log(g, 'good', `💰 ${b.name} est vendu pour ${k(Number(d.data.offer))}.`)
    },
  },
  {
    id: 'competitor', weight: 2,
    make: (g) => {
      const b = g.businesses.find((x) => x.kind === 'retail' && x.retail!.sites.length > 0)
      if (!b) return null
      const c = conceptOf(b)
      const n = randInt(2, 4)
      const price = Math.round(n * c.openCost * rand(0.5, 0.75))
      return D(g, 'competitor', 'Un concurrent en faillite', `Un réseau concurrent de ${c.name.toLowerCase()} est en redressement judiciaire. Le mandataire vous propose ses ${n} établissements pour ${k(price)}.`, [
        ['Racheter', `−${k(price)}, +${n} établissements pour ${b.name}.`],
        ['Laisser filer', 'Rien ne change.'],
      ], { biz: b.id, n, price })
    },
    resolve: (g, d, c) => {
      if (c !== 0) return
      const b = g.businesses.find((x) => x.id === d.data.biz)
      if (!b) return
      const price = Number(d.data.price)
      if (g.group.cash < price) return log(g, 'bad', 'Trésorerie insuffisante : le rachat échoue.')
      g.group.cash -= price
      for (let i = 0; i < Number(d.data.n); i++) {
        b.retail!.sites.push({ id: nextId(g, 's'), location: pick(LOCATIONS).id, openedTurn: g.turn, lastRevenue: 0, lastCustomers: 0 })
      }
      log(g, 'good', `${b.name} absorbe ${d.data.n} établissements concurrents. N’oubliez pas de recruter !`)
    },
  },
  {
    id: 'journalist', weight: 3,
    make: (g) => {
      if (g.illegal.suspicion < 35) return null
      return D(g, 'journalist', 'Un journaliste fouine', 'Un journaliste d’investigation pose des questions gênantes sur vos montages financiers et vos sous-traitants.', [
        ['Acheter son silence (60 k€)', '−60 k€. Soupçons −15, mais 25 % de risque que ça se retourne contre vous.'],
        ['Ignorer', '50 % : article à charge (soupçons +20, réputation en baisse).'],
      ])
    },
    resolve: (g, _d, c) => {
      const il = g.illegal
      if (c === 0) {
        g.group.cash -= 60_000
        if (chance(0.25)) {
          il.suspicion = clamp(il.suspicion + 25, 0, 100)
          log(g, 'legal', 'Le journaliste a enregistré la conversation… Les soupçons explosent.')
        } else {
          il.suspicion = clamp(il.suspicion - 15, 0, 100)
          log(g, 'legal', 'L’article ne paraîtra jamais.')
        }
      } else if (chance(0.5)) {
        il.suspicion = clamp(il.suspicion + 20, 0, 100)
        for (const b of byKind(g, 'retail')) b.retail!.reputation = clamp(b.retail!.reputation - 0.4, 1, 5)
        if (g.group.listed) g.group.sentiment *= 0.9
        log(g, 'legal', '📰 Article à charge publié : « Les zones d’ombre d’un empire ».')
      } else log(g, 'info', 'Le journaliste n’a rien trouvé de publiable.')
    },
  },
  {
    id: 'strike', weight: 2,
    make: (g) => {
      const b = g.businesses.filter((x) => Object.values(x.staff).reduce((s, n) => s + n, 0) >= 20).sort((a, z) => lastRevenue(z) - lastRevenue(a))[0]
      if (!b) return null
      const bonus = Math.round(Object.entries(b.staff).reduce((s, [r, n]) => s + n * ROLES[r].salary * 0.5, 0))
      return D(g, 'strike', 'Menace de grève', `Les syndicats de ${b.name} réclament une prime exceptionnelle et menacent de bloquer l’activité.`, [
        ['Verser la prime', `−${k(bonus)}. Paix sociale assurée.`],
        ['Refuser', '60 % : grève, perte d’environ 40 % du CA du mois.'],
      ], { biz: b.id, bonus })
    },
    resolve: (g, d, c) => {
      const b = g.businesses.find((x) => x.id === d.data.biz)
      if (!b) return
      if (c === 0) {
        g.group.cash -= Number(d.data.bonus)
        log(g, 'info', `Prime versée chez ${b.name}, les équipes sont motivées.`)
      } else if (chance(0.6 * (1 - 0.15 * execPower(g, 'drh')))) {
        const loss = lastRevenue(b) * 0.4
        g.group.cash -= loss
        log(g, 'bad', `✊ Grève chez ${b.name} : ${k(loss)} de chiffre d’affaires perdu.`)
      } else log(g, 'info', `Les syndicats de ${b.name} ont renoncé à la grève.`)
    },
  },
  {
    id: 'rewrite', weight: 2,
    make: (g) => {
      const b = byKind(g, 'tech').find((x) => x.tech!.techDebt >= 45)
      if (!b) return null
      return D(g, 'rewrite', 'Tout réécrire ?', `L’équipe tech de ${b.tech!.product} veut tout réécrire de zéro : « le code est devenu ingérable ».`, [
        ['Accepter la réécriture', 'Dette technique → 5, mais le projet en cours repart de zéro et qualité −6.'],
        ['Refuser', 'Les devs sont frustrés : 30 % de chance que le CTO démissionne.'],
      ], { biz: b.id })
    },
    resolve: (g, d, c) => {
      const b = g.businesses.find((x) => x.id === d.data.biz)
      if (!b?.tech) return
      if (c === 0) {
        b.tech.techDebt = 5
        b.tech.quality = clamp(b.tech.quality - 6, 0, 100)
        if (b.tech.devProject) b.tech.devProject.progress = 0
        log(g, 'info', `${b.tech.product} : grande réécriture lancée.`)
      } else {
        const cto = g.execs.find((e) => e.position === 'cto')
        if (cto && cto.trait !== 'loyal' && chance(0.3)) {
          g.execs = g.execs.filter((e) => e.id !== cto.id)
          log(g, 'bad', `${cto.name} (CTO) claque la porte.`)
        }
      }
    },
  },
  {
    id: 'poach', weight: 2,
    make: (g) => {
      const list = g.execs.filter((e) => e.trait !== 'loyal')
      if (!list.length) return null
      const e = list.find((x) => x.trait === 'mercenaire') ?? pick(list)
      const raise = Math.round(e.salary * 0.35)
      return D(g, 'poach', 'Tentative de débauchage', `Un concurrent propose un pont d’or à ${e.name} (${POSITIONS[e.position].name}).`, [
        ['Contre-offre', `Salaire +${k(raise)}/mois. Il/elle reste.`],
        ['Laisser partir', 'Le poste devient vacant.'],
      ], { exec: e.id, raise })
    },
    resolve: (g, d, c) => {
      const e = g.execs.find((x) => x.id === d.data.exec)
      if (!e) return
      if (c === 0) e.salary += Number(d.data.raise)
      else {
        g.execs = g.execs.filter((x) => x.id !== e.id)
        log(g, 'bad', `${e.name} quitte le groupe pour la concurrence.`)
      }
    },
  },
  {
    id: 'offmarket', weight: 2,
    make: (g) => {
      const b = byKind(g, 'realestate')[0]
      if (!b) return null
      const base = { type: pick(['appartement', 'immeuble', 'bureaux', 'local']), city: pick(['Paris', 'Lyon', 'Bordeaux', 'Nantes', 'Lille']), condition: 2, surface: randInt(60, 900) }
      const value = propertyValue(g, base)
      const price = Math.round(value * 0.72)
      return D(g, 'offmarket', 'Affaire off-market', `Une succession pressée vend un bien de ${base.surface} m² à ${base.city} pour ${k(price)} (valeur estimée ${k(value)}), frais inclus.`, [
        ['Acheter', `−${k(price)}, le bien rejoint ${b.name}.`],
        ['Passer', 'Rien ne change.'],
      ], { biz: b.id, price, ...base })
    },
    resolve: (g, d, c) => {
      if (c !== 0) return
      const b = g.businesses.find((x) => x.id === d.data.biz)
      if (!b?.realestate) return
      const price = Number(d.data.price)
      if (g.group.cash < price) return log(g, 'bad', 'Trésorerie insuffisante : l’affaire vous passe sous le nez.')
      g.group.cash -= price
      b.realestate.properties.push({
        id: nextId(g, 'p'), type: String(d.data.type), city: String(d.data.city), surface: Number(d.data.surface), condition: 2,
        address: `${randInt(1, 90)} rue des Notaires, ${d.data.city}`, rented: false, renovatingUntil: null, boughtFor: price,
      })
      log(g, 'good', `${b.name} réalise une belle affaire off-market.`)
    },
  },
  {
    id: 'vc', weight: 2,
    make: (g) => {
      if (g.group.listed || g.turn - g.group.lastRoundTurn < 6 || groupValue(g) < 500_000) return null
      const avgGrowth = g.businesses.reduce((s, b) => s + growth(b), 0) / Math.max(1, g.businesses.length)
      if (avgGrowth < 0.1) return null
      const pre = preMoney(g) * 1.3
      const amount = Math.round((pre * rand(0.1, 0.25)) / 10_000) * 10_000
      const dil = amount / (pre + amount)
      return D(g, 'vc', 'Un fonds frappe à la porte', `Impressionné par votre croissance, un fonds propose ${k(amount)} pour ${(dil * 100).toFixed(1)} % du groupe (valorisation pré-money ${k(pre)}).`, [
        ['Accepter', `+${k(amount)}, dilution de ${(dil * 100).toFixed(1)} %.`],
        ['Refuser', 'Vous gardez le contrôle.'],
      ], { amount, dil })
    },
    resolve: (g, d, c) => {
      if (c !== 0) return
      const dil = Number(d.data.dil)
      g.group.playerShare *= 1 - dil
      for (const inv of g.group.investors) inv.share *= 1 - dil
      g.group.investors.push({ name: pick(['Kima Capital', 'Atlas Ventures', 'Seine Partners']), share: dil, round: 'Tour opportuniste', turn: g.turn, amount: Number(d.data.amount) })
      g.group.cash += Number(d.data.amount)
      g.group.lastRoundTurn = g.turn
      log(g, 'good', `Levée opportuniste : +${k(Number(d.data.amount))}.`)
    },
  },
  {
    id: 'tender', weight: 2,
    make: (g) => {
      const eligible = g.businesses.filter((b) => b.kind === 'industry' || b.kind === 'tech')
      if (!eligible.length) return null
      const b = pick(eligible)
      const profit = Math.round(Math.max(80_000, lastRevenue(b) * rand(0.5, 1.5)) / 1000) * 1000
      return D(g, 'tender', 'Appel d’offres public', `Une métropole lance un marché public pour lequel ${b.name} est qualifié. Marge attendue : ${k(profit)}.`, [
        ['Répondre honnêtement', '35 % de chances de l’emporter.'],
        ['« Aider » l’élu (50 k€ en liquide)', '85 % de chances de gagner. Soupçons +15.'],
        ['Ne pas répondre', 'Rien.'],
      ], { biz: b.id, profit })
    },
    resolve: (g, d, c) => {
      if (c === 2) return
      const profit = Number(d.data.profit)
      if (c === 1) {
        g.group.cash -= 50_000
        g.illegal.suspicion = clamp(g.illegal.suspicion + 15, 0, 100)
        g.illegal.gainsSinceAudit += profit * 0.5
      }
      if (chance(c === 1 ? 0.85 : 0.35)) {
        g.group.cash += profit
        log(g, 'good', `Marché public remporté : +${k(profit)}.`)
      } else log(g, 'info', 'Le marché public vous échappe.')
    },
  },
  {
    id: 'shortage', weight: 2,
    make: (g) => {
      const b = byKind(g, 'industry').find((x) => allLines(x).length > 0)
      if (!b) return null
      const premium = Math.round(Math.max(15_000, lastRevenue(b) * 0.08))
      return D(g, 'shortage', 'Pénurie chez un fournisseur', `Un fournisseur clé de ${b.name} est en rupture. Un courtier propose de livrer en urgence, au prix fort.`, [
        ['Payer le prix fort', `−${k(premium)}.`],
        ['Attendre', 'Perte d’environ 30 % du CA du mois.'],
      ], { biz: b.id, premium })
    },
    resolve: (g, d, c) => {
      const b = g.businesses.find((x) => x.id === d.data.biz)
      if (!b) return
      if (c === 0) g.group.cash -= Number(d.data.premium)
      else {
        const loss = lastRevenue(b) * 0.3
        g.group.cash -= loss
        log(g, 'bad', `Production ralentie chez ${b.name} : ${k(loss)} de manque à gagner.`)
      }
    },
  },
  {
    id: 'board', weight: 3,
    make: (g) => {
      if (g.group.playerShare > 0.5 || g.group.lossMonths < 4) return null
      return D(g, 'board', 'Conseil d’administration houleux', 'Les investisseurs majoritaires s’impatientent face aux pertes répétées. Ils exigent un plan d’économies.', [
        ['Couper le marketing de moitié', 'Les budgets marketing de toutes les activités sont divisés par 2.'],
        ['Tenir tête', `Risque d’éviction si les pertes continuent (vous détenez ${(g.group.playerShare * 100).toFixed(1)} %).`],
      ])
    },
    resolve: (g, _d, c) => {
      if (c === 0) {
        for (const b of g.businesses) {
          if (b.retail) b.retail.marketing /= 2
          if (b.tech) b.tech.marketing /= 2
          if (b.industry) b.industry.marketing /= 2
        }
        g.group.lossMonths = 0
        log(g, 'info', 'Plan d’économies adopté, le conseil se calme.')
      } else {
        g.group.lossMonths += 2
        log(g, 'bad', 'Le conseil d’administration vous a à l’œil.')
      }
    },
  },
]

export function rollEvents(g: Game) {
  const diff = difficulty(g)
  if (chance(0.3)) {
    const pool = EVENTS.filter((e) => e.when(g))
    const weights = pool.map((e) => e.weight * (e.bad ? diff.badEventMult : 1))
    const total = weights.reduce((s, w) => s + w, 0)
    if (total > 0) {
      let r = Math.random() * total
      for (let i = 0; i < pool.length; i++) {
        r -= weights[i]
        if (r <= 0) {
          pool[i].run(g)
          break
        }
      }
    }
  }
  if (g.dilemmas.length === 0 && chance(0.22)) {
    const shuffled = [...DILEMMAS].sort(() => Math.random() - 0.5)
    for (const def of shuffled) {
      if (!chance(def.weight / 3)) continue
      const d = def.make(g)
      if (d) {
        g.dilemmas.push(d)
        break
      }
    }
  }
}

export function resolveDilemma(g: Game, id: string, choice: number) {
  const d = g.dilemmas.find((x) => x.id === id)
  if (!d) return
  g.dilemmas = g.dilemmas.filter((x) => x.id !== id)
  DILEMMAS.find((x) => x.id === d.defId)?.resolve(g, d, choice)
}
