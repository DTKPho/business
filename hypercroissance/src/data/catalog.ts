import type { BusinessKind, ExecPosition, SectorId } from '../game/types'

export const SECTORS: { id: SectorId; name: string; emoji: string; desc: string }[] = [
  { id: 'retail', name: 'Restauration & commerce', emoji: '🍔', desc: 'Cafés, restaurants, boutiques : emplacements, carte, réputation, franchise.' },
  { id: 'tech', name: 'Tech / SaaS', emoji: '💻', desc: 'Logiciel par abonnement : features, acquisition, freemium, infra.' },
  { id: 'industry', name: 'Industrie', emoji: '🏭', desc: 'Usines, matières premières, chaînes de production, distribution & export.' },
  { id: 'realestate', name: 'Immobilier & finance', emoji: '🏢', desc: 'Achat, location, promotion ; puis banque et fonds d’investissement.' },
]

export const KIND_INFO: Record<BusinessKind, { name: string; emoji: string; sector: SectorId }> = {
  retail: { name: 'Restauration & commerce', emoji: '🍔', sector: 'retail' },
  tech: { name: 'Éditeur SaaS', emoji: '💻', sector: 'tech' },
  industry: { name: 'Industrie', emoji: '🏭', sector: 'industry' },
  realestate: { name: 'Foncière immobilière', emoji: '🏢', sector: 'realestate' },
  bank: { name: 'Banque', emoji: '🏦', sector: 'finance' },
  fund: { name: 'Fonds d’investissement', emoji: '💰', sector: 'finance' },
}

export const TREND_NAMES: Record<SectorId, string> = {
  retail: 'Consommation',
  tech: 'Tech & IA',
  industry: 'Industrie',
  realestate: 'Immobilier',
  finance: 'Marchés financiers',
}

// Coût de création d'une nouvelle activité (frais juridiques, etc.)
export const CREATION_COST: Record<BusinessKind, number> = {
  retail: 3_000,
  tech: 2_000,
  industry: 10_000,
  realestate: 3_000,
  bank: 0,
  fund: 0,
}

// ---------- Rôles du personnel ----------
export interface RoleDef {
  id: string
  name: string
  salary: number // coût employeur mensuel
  help: string
}

export const ROLES: Record<string, RoleDef> = {
  crew: { id: 'crew', name: 'Équipiers (salle, cuisine, vente)', salary: 2_300, help: 'Nécessaires au fonctionnement de chaque établissement.' },
  managers: { id: 'managers', name: 'Managers de site', salary: 3_800, help: '1 pour 3 établissements recommandé : +réputation.' },
  devs: { id: 'devs', name: 'Développeurs', salary: 5_200, help: 'Construisent les features (vous comptez pour 1 dev).' },
  sales: { id: 'sales', name: 'Commerciaux & marketing', salary: 4_300, help: 'Augmentent la conversion et signent des clients Entreprise.' },
  support: { id: 'support', name: 'Support client', salary: 2_900, help: '1 pour 1 500 abonnés payants : réduit le churn.' },
  workers: { id: 'workers', name: 'Ouvriers', salary: 2_700, help: 'Font tourner les lignes de production.' },
  engineers: { id: 'engineers', name: 'Ingénieurs méthodes', salary: 4_800, help: '1 pour 4 lignes : −usure, +productivité.' },
  agents: { id: 'agents', name: 'Gestionnaires immobiliers', salary: 3_400, help: '1 pour 15 biens : meilleur taux d’occupation.' },
  bankers: { id: 'bankers', name: 'Banquiers', salary: 4_800, help: '1 pour 3 M€ de crédits accordés.' },
  analysts: { id: 'analysts', name: 'Analystes financiers', salary: 7_000, help: '1 pour 40 M€ gérés : +performance.' },
}

export const KIND_ROLES: Record<BusinessKind, string[]> = {
  retail: ['crew', 'managers'],
  tech: ['devs', 'sales', 'support'],
  industry: ['workers', 'engineers'],
  realestate: ['agents'],
  bank: ['bankers'],
  fund: ['analysts'],
}

// ---------- Restauration & commerce ----------
export interface ConceptDef {
  id: string
  name: string
  ticket: number
  costRatio: number
  crewPerSite: number
  openCost: number
  capacity: number // clients max / mois / site
  fixedRent?: number
  desc: string
}

export const CONCEPTS: ConceptDef[] = [
  { id: 'foodtruck', name: 'Food truck', ticket: 12, costRatio: 0.32, crewPerSite: 2, openCost: 28_000, capacity: 2_600, fixedRent: 700, desc: 'Le moins cher pour démarrer. Emplacement sans loyer.' },
  { id: 'cafe', name: 'Coffee shop', ticket: 7, costRatio: 0.26, crewPerSite: 4, openCost: 70_000, capacity: 9_500, desc: 'Gros volume, petit ticket, très bonnes marges.' },
  { id: 'burger', name: 'Fast-food burger', ticket: 13, costRatio: 0.31, crewPerSite: 8, openCost: 160_000, capacity: 14_000, desc: 'Machine à cash si l’emplacement est bon.' },
  { id: 'bistro', name: 'Bistrot / brasserie', ticket: 29, costRatio: 0.32, crewPerSite: 10, openCost: 230_000, capacity: 4_400, desc: 'Ticket moyen élevé, très sensible à la réputation.' },
  { id: 'gastro', name: 'Restaurant gastronomique', ticket: 110, costRatio: 0.36, crewPerSite: 15, openCost: 550_000, capacity: 1_500, desc: 'Prestige et ticket énorme. Exige qualité 4+.' },
  { id: 'boutique', name: 'Boutique de mode', ticket: 58, costRatio: 0.46, crewPerSite: 4, openCost: 130_000, capacity: 3_000, desc: 'Commerce de détail : marges plus faibles, panier élevé.' },
  { id: 'epicerie', name: 'Épicerie fine', ticket: 26, costRatio: 0.52, crewPerSite: 3, openCost: 85_000, capacity: 5_200, desc: 'Clientèle fidèle, investissement modéré.' },
]

export interface LocationDef {
  id: string
  name: string
  traffic: number
  rent: number
  openMult: number
  ticketMult: number
}

export const LOCATIONS: LocationDef[] = [
  { id: 'residentiel', name: 'Quartier résidentiel', traffic: 0.68, rent: 2_600, openMult: 0.85, ticketMult: 0.95 },
  { id: 'commercial', name: 'Zone commerciale', traffic: 0.95, rent: 5_000, openMult: 1, ticketMult: 1 },
  { id: 'centre', name: 'Centre-ville', traffic: 1.15, rent: 7_500, openMult: 1.15, ticketMult: 1.05 },
  { id: 'affaires', name: 'Quartier d’affaires', traffic: 1.1, rent: 9_500, openMult: 1.2, ticketMult: 1.12 },
  { id: 'touristique', name: 'Zone touristique', traffic: 1.35, rent: 12_500, openMult: 1.25, ticketMult: 1.2 },
  { id: 'gare', name: 'Gare / aéroport', traffic: 1.6, rent: 17_000, openMult: 1.35, ticketMult: 1.15 },
]

export const QUALITY_COST = [0, 0.75, 0.88, 1, 1.16, 1.36]
export const QUALITY_NAMES = ['', 'Discount', 'Basique', 'Standard', 'Premium', 'Excellence']

// ---------- Tech ----------
export interface FeatureDef {
  id: string
  name: string
  cost: number // mois-développeur
  quality: number
  debt: number
  desc: string
  requires?: string
}

export const FEATURES: FeatureDef[] = [
  { id: 'mvp', name: 'Version 1.0', cost: 5, quality: 22, debt: 8, desc: 'Le produit sort du prototype. Indispensable.' },
  { id: 'onboarding', name: 'Onboarding guidé', cost: 6, quality: 7, debt: 3, desc: '+conversion des nouveaux inscrits.', requires: 'mvp' },
  { id: 'mobile', name: 'Applications mobiles', cost: 12, quality: 9, debt: 7, desc: '+viralité.', requires: 'mvp' },
  { id: 'collab', name: 'Collaboration temps réel', cost: 14, quality: 10, debt: 8, desc: '+viralité, −churn.', requires: 'mvp' },
  { id: 'integrations', name: 'Intégrations (Slack, Zapier…)', cost: 9, quality: 7, debt: 5, desc: '−churn.', requires: 'mvp' },
  { id: 'analytics', name: 'Tableaux de bord analytiques', cost: 11, quality: 8, debt: 5, desc: 'Les clients paient plus volontiers.', requires: 'mvp' },
  { id: 'api', name: 'API publique', cost: 10, quality: 6, debt: 6, desc: '+clients Entreprise.', requires: 'mvp' },
  { id: 'sso', name: 'SSO & sécurité avancée', cost: 13, quality: 5, debt: 4, desc: 'Débloque le plan Entreprise.', requires: 'mvp' },
  { id: 'ai', name: 'Assistant IA intégré', cost: 20, quality: 12, debt: 9, desc: 'Profite à fond de la tendance Tech & IA. Prix toléré +25 %.', requires: 'mvp' },
  { id: 'i18n', name: 'Internationalisation', cost: 16, quality: 5, debt: 6, desc: 'Marché adressable ×3.', requires: 'mvp' },
  { id: 'compliance', name: 'Conformité RGPD / SOC 2', cost: 12, quality: 4, debt: 2, desc: 'Clients Entreprise ×1,5.', requires: 'sso' },
  { id: 'perf', name: 'Refonte des performances', cost: 18, quality: 6, debt: -30, desc: '−30 dette technique, −pannes.', requires: 'mvp' },
  { id: 'marketplace', name: 'Marketplace d’extensions', cost: 28, quality: 10, debt: 10, desc: '+viralité, +8 % de revenus.', requires: 'api' },
]

export const INFRA_LEVELS = [
  { name: 'Serveur mutualisé', capacity: 3_000, cost: 150, upgrade: 0 },
  { name: 'VPS dédié', capacity: 15_000, cost: 600, upgrade: 5_000 },
  { name: 'Cloud basique', capacity: 60_000, cost: 2_500, upgrade: 20_000 },
  { name: 'Cloud multi-zones', capacity: 250_000, cost: 9_000, upgrade: 70_000 },
  { name: 'Kubernetes managé', capacity: 1_000_000, cost: 30_000, upgrade: 250_000 },
  { name: 'Infra mondiale', capacity: 4_000_000, cost: 95_000, upgrade: 800_000 },
  { name: 'Hyperscale', capacity: 20_000_000, cost: 280_000, upgrade: 2_500_000 },
]

// ---------- Industrie ----------
export interface MaterialDef {
  id: string
  name: string
  unit: string
  base: number
  vol: number
}

export const MATERIALS: MaterialDef[] = [
  { id: 'ble', name: 'Blé', unit: 't', base: 230, vol: 0.06 },
  { id: 'cacao', name: 'Cacao', unit: 't', base: 6_500, vol: 0.09 },
  { id: 'bois', name: 'Bois brut', unit: 'm³', base: 170, vol: 0.05 },
  { id: 'acier', name: 'Acier', unit: 't', base: 720, vol: 0.06 },
  { id: 'coton', name: 'Coton', unit: 't', base: 1_750, vol: 0.07 },
  { id: 'plastique', name: 'Granulés plastique', unit: 't', base: 1_250, vol: 0.05 },
  { id: 'silicium', name: 'Silicium', unit: 't', base: 2_600, vol: 0.08 },
  { id: 'lithium', name: 'Lithium', unit: 't', base: 14_000, vol: 0.12 },
]

export interface ProductDef {
  id: string
  name: string
  unit: string
  inputs: Record<string, number>
  price: number
  capacity: number // unités / mois pour une ligne niveau 1
  lineCost: number
  workers: number // ouvriers pour une ligne niveau 1
  demand: { local: number; distribution: number; export: number }
  intermediate?: boolean
  tier: number
}

export const PRODUCTS: ProductDef[] = [
  { id: 'farine', name: 'Farine', unit: 't', inputs: { ble: 1.3 }, price: 380, capacity: 400, lineCost: 90_000, workers: 4, demand: { local: 260, distribution: 240, export: 360 }, intermediate: true, tier: 1 },
  { id: 'biscuits', name: 'Biscuits', unit: 't', inputs: { farine: 0.6, cacao: 0.08 }, price: 2450, capacity: 30, lineCost: 260_000, workers: 8, demand: { local: 20, distribution: 18, export: 27 }, tier: 2 },
  { id: 'chocolat', name: 'Tablettes de chocolat', unit: 't', inputs: { cacao: 0.55, farine: 0.05 }, price: 5600, capacity: 35, lineCost: 380_000, workers: 8, demand: { local: 23, distribution: 21, export: 32 }, tier: 2 },
  { id: 'planches', name: 'Bois transformé', unit: 'm³', inputs: { bois: 1.4 }, price: 305, capacity: 600, lineCost: 110_000, workers: 5, demand: { local: 390, distribution: 360, export: 540 }, intermediate: true, tier: 1 },
  { id: 'meubles', name: 'Meubles', unit: 'lot de 10', inputs: { planches: 1.5, acier: 0.05 }, price: 1150, capacity: 90, lineCost: 300_000, workers: 10, demand: { local: 58, distribution: 54, export: 81 }, tier: 2 },
  { id: 'pieces', name: 'Pièces mécaniques', unit: 't', inputs: { acier: 1.1 }, price: 1050, capacity: 200, lineCost: 240_000, workers: 7, demand: { local: 130, distribution: 120, export: 180 }, intermediate: true, tier: 1 },
  { id: 'tissu', name: 'Tissu', unit: 't', inputs: { coton: 1.15 }, price: 2700, capacity: 70, lineCost: 160_000, workers: 6, demand: { local: 46, distribution: 42, export: 63 }, intermediate: true, tier: 1 },
  { id: 'vetements', name: 'Vêtements', unit: 'lot de 100', inputs: { tissu: 0.035 }, price: 1250, capacity: 60, lineCost: 280_000, workers: 14, demand: { local: 39, distribution: 36, export: 54 }, tier: 2 },
  { id: 'puces', name: 'Puces électroniques', unit: 'lot de 1 000', inputs: { silicium: 0.06 }, price: 2050, capacity: 70, lineCost: 1_400_000, workers: 6, demand: { local: 46, distribution: 42, export: 63 }, intermediate: true, tier: 3 },
  { id: 'velos', name: 'Vélos électriques', unit: 'lot de 10', inputs: { pieces: 0.18, lithium: 0.005, plastique: 0.06 }, price: 12450, capacity: 8, lineCost: 700_000, workers: 12, demand: { local: 5, distribution: 5, export: 7 }, tier: 3 },
  { id: 'smartphones', name: 'Smartphones', unit: 'lot de 100', inputs: { puces: 0.1, lithium: 0.002, plastique: 0.02 }, price: 31750, capacity: 8, lineCost: 2_600_000, workers: 14, demand: { local: 5, distribution: 5, export: 7 }, tier: 3 },
]

export const productById = (id: string) => PRODUCTS.find((p) => p.id === id)
export const materialById = (id: string) => MATERIALS.find((m) => m.id === id)
export const goodName = (id: string) => productById(id)?.name ?? materialById(id)?.name ?? id
export const goodUnit = (id: string) => productById(id)?.unit ?? materialById(id)?.unit ?? ''

export const FACTORY_TYPES = [
  { id: 'atelier', name: 'Atelier', slots: 1, cost: 45_000, upkeep: 1_500, unlock: 0 },
  { id: 'usine', name: 'Usine', slots: 4, cost: 320_000, upkeep: 6_500, unlock: 0 },
  { id: 'giga', name: 'Méga-usine', slots: 10, cost: 1_600_000, upkeep: 19_000, unlock: 10_000_000 },
]

export const LINE_LEVELS = [
  { level: 1, name: 'Manuelle', capMult: 1, workerMult: 1 },
  { level: 2, name: 'Semi-automatisée', capMult: 1.6, workerMult: 0.75 },
  { level: 3, name: 'Robotisée', capMult: 2.4, workerMult: 0.45 },
]

export const CHANNEL_INFO = {
  local: { name: 'Clients B2B locaux', priceMult: 1 },
  distribution: { name: 'Grande distribution', priceMult: 0.93 },
  export: { name: 'Export', priceMult: 1.06 },
}

// ---------- Immobilier ----------
export const CITIES = [
  { id: 'Paris', price: 10_200, rent: 39 },
  { id: 'Lyon', price: 5_100, rent: 20 },
  { id: 'Bordeaux', price: 4_600, rent: 18 },
  { id: 'Nice', price: 5_300, rent: 21 },
  { id: 'Nantes', price: 3_900, rent: 17 },
  { id: 'Toulouse', price: 3_800, rent: 17 },
  { id: 'Lille', price: 3_500, rent: 17 },
  { id: 'Marseille', price: 3_700, rent: 17.5 },
  { id: 'Rennes', price: 3_900, rent: 16 },
  { id: 'Saint-Étienne', price: 1_500, rent: 11 },
]

export const PROPERTY_TYPES = [
  { id: 'studio', name: 'Studio', min: 18, max: 30, priceMult: 1.15, rentMult: 1.3 },
  { id: 'appartement', name: 'Appartement', min: 45, max: 110, priceMult: 1, rentMult: 1 },
  { id: 'maison', name: 'Maison', min: 90, max: 180, priceMult: 0.9, rentMult: 0.85 },
  { id: 'local', name: 'Local commercial', min: 60, max: 250, priceMult: 0.75, rentMult: 1.15 },
  { id: 'bureaux', name: 'Plateau de bureaux', min: 250, max: 1_200, priceMult: 0.85, rentMult: 1.05 },
  { id: 'immeuble', name: 'Immeuble de rapport', min: 400, max: 2_000, priceMult: 0.78, rentMult: 0.95 },
  { id: 'entrepot', name: 'Entrepôt logistique', min: 1_500, max: 8_000, priceMult: 0.18, rentMult: 0.28 },
]

export const CONDITION_NAMES = ['', 'À rénover', 'Correct', 'Neuf / rénové']
export const CONDITION_MULT = [0, 0.75, 1, 1.18]
export const STREETS = ['rue Victor-Hugo', 'avenue de la République', 'rue Pasteur', 'boulevard Gambetta', 'rue de la Paix', 'rue Nationale', 'quai des Arts', 'rue Jean-Jaurès', 'place du Marché', 'rue des Lilas', 'avenue Foch', 'rue du Moulin', 'cours Lafayette', 'impasse des Tilleuls']

// ---------- Finance ----------
export const FUND_STRATEGIES = {
  prudent: { name: 'Prudente', mu: 0.05, sigma: 0.06 },
  balanced: { name: 'Équilibrée', mu: 0.085, sigma: 0.13 },
  aggressive: { name: 'Agressive', mu: 0.14, sigma: 0.27 },
}

export const BANK_LICENSE_COST = 2_000_000
export const BANK_MIN_CAPITAL = 8_000_000
export const FUND_LICENSE_COST = 300_000
export const FUND_MIN_SEED = 1_000_000

// ---------- Cadres dirigeants ----------
export const POSITIONS: Record<ExecPosition, { name: string; effect: string }> = {
  daf: { name: 'Directeur·rice administratif·ve & financier·ère', effect: 'Taux bancaires −0,25 pt/★, valorisation des levées +4 %/★, impôt −1 %/★' },
  cco: { name: 'Directeur·rice commercial·e & marketing', effect: 'Efficacité marketing +7 %/★ dans tous les secteurs' },
  cto: { name: 'Directeur·rice technique (CTO)', effect: 'Vitesse de dev +8 %/★, pannes −12 %/★' },
  drh: { name: 'Directeur·rice des ressources humaines', effect: 'Masse salariale −2 %/★, efficacité des équipes +3 %/★, grèves −15 %/★' },
  coo: { name: 'Directeur·rice des opérations', effect: 'Capacité industrielle +5 %/★, réputation des sites +0,08/★, usure −10 %/★' },
  legal: { name: 'Directeur·rice juridique & fiscal', effect: 'Risque de contrôle −12 %/★, amendes −10 %/★, risque pénal réduit' },
  cio: { name: 'Directeur·rice des investissements', effect: 'Achats immobiliers −2 %/★, rendement banque/fonds +0,5 pt/★' },
}

export const EXEC_TRAITS = [
  { id: 'visionnaire', name: 'Visionnaire', desc: 'Effet +20 %' },
  { id: 'econome', name: 'Économe', desc: 'Salaire −15 %' },
  { id: 'mercenaire', name: 'Mercenaire', desc: 'Peut être débauché·e plus facilement' },
  { id: 'loyal', name: 'Loyal·e', desc: 'Ne part jamais' },
  { id: 'reseau', name: 'Grand réseau', desc: '+5 % de chance d’obtenir les aides' },
]

export const FIRST_NAMES = ['Camille', 'Léa', 'Hugo', 'Inès', 'Lucas', 'Chloé', 'Nathan', 'Sarah', 'Yanis', 'Manon', 'Karim', 'Julie', 'Thomas', 'Amina', 'Antoine', 'Clara', 'Mehdi', 'Pauline', 'Romain', 'Élodie', 'Bastien', 'Fatou', 'Vincent', 'Sofia', 'Maxime', 'Lina', 'Olivier', 'Nora']
export const LAST_NAMES = ['Martin', 'Bernard', 'Dubois', 'Laurent', 'Moreau', 'Lefèvre', 'Garnier', 'Rousseau', 'Benali', 'Nguyen', 'Fontaine', 'Chevalier', 'Mercier', 'Diallo', 'Lambert', 'Bonnet', 'Girard', 'Haddad', 'Faure', 'Roux', 'Perrin', 'Morel', 'Leroy', 'Da Silva']

// ---------- Aides publiques ----------
export interface SubsidyDef {
  id: string
  name: string
  desc: string
  amount: string
  kinds?: BusinessKind[]
  chance: number
  delay: number
  once: boolean
}

export const SUBSIDIES: SubsidyDef[] = [
  { id: 'honneur', name: 'Prêt d’honneur', desc: 'Prêt à 0 % sur 5 ans, réservé aux groupes de moins de 2 ans.', amount: '40 000 € (prêt 0 %)', chance: 0.65, delay: 1, once: true },
  { id: 'creation', name: 'Aide à la création d’entreprise', desc: 'Subvention régionale pour les jeunes entreprises (moins de 3 ans).', amount: '15 000 €', chance: 0.6, delay: 2, once: true },
  { id: 'innovation', name: 'Bourse French Tech', desc: 'Subvention pour les éditeurs de logiciels innovants.', amount: '30 % de la masse salariale tech, max 150 000 €', kinds: ['tech'], chance: 0.45, delay: 3, once: true },
  { id: 'cir', name: 'Crédit d’impôt recherche', desc: 'Remboursement annuel de 30 % des salaires des développeurs.', amount: '30 % des salaires devs sur 12 mois', kinds: ['tech'], chance: 0.8, delay: 3, once: false },
  { id: 'embauche', name: 'Aide à l’embauche', desc: 'Prime par salarié pour les PME qui recrutent.', amount: '2 000 € par salarié (max 200)', chance: 0.7, delay: 2, once: true },
  { id: 'reindus', name: 'Plan de réindustrialisation', desc: 'Subvention pour les investissements industriels.', amount: '20 % de la valeur des lignes, max 2 M€', kinds: ['industry'], chance: 0.4, delay: 4, once: true },
  { id: 'export', name: 'Assurance prospection export', desc: 'Avance remboursable pour se développer à l’international.', amount: '150 000 €', kinds: ['industry', 'tech'], chance: 0.55, delay: 2, once: true },
  { id: 'renov', name: 'Prime rénovation énergétique', desc: 'Aide sur les travaux de rénovation de biens immobiliers.', amount: '25 000 € par bien à rénover (max 10)', kinds: ['realestate'], chance: 0.6, delay: 2, once: false },
]

// ---------- Bourse ----------
export const STOCK_DEFS = [
  { symbol: 'NOVA', name: 'NovaSoft', sector: 'tech', price: 84, vol: 0.11, drift: 0.012, dividendYield: 0 },
  { symbol: 'QBIT', name: 'Qubit Dynamics', sector: 'tech', price: 22, vol: 0.2, drift: 0.018, dividendYield: 0 },
  { symbol: 'LUMI', name: 'Maison Lumière (luxe)', sector: 'retail', price: 610, vol: 0.07, drift: 0.008, dividendYield: 0.018 },
  { symbol: 'GOUR', name: 'Gourmet Group', sector: 'retail', price: 38, vol: 0.08, drift: 0.005, dividendYield: 0.03 },
  { symbol: 'ACIE', name: 'Aciéries du Nord', sector: 'industry', price: 47, vol: 0.09, drift: 0.004, dividendYield: 0.04 },
  { symbol: 'VOLT', name: 'Volta Mobilité', sector: 'industry', price: 63, vol: 0.13, drift: 0.01, dividendYield: 0 },
  { symbol: 'ATLS', name: 'Foncière Atlas', sector: 'realestate', price: 102, vol: 0.05, drift: 0.004, dividendYield: 0.05 },
  { symbol: 'RHON', name: 'Banque du Rhône', sector: 'finance', price: 55, vol: 0.07, drift: 0.005, dividendYield: 0.055 },
  { symbol: 'IDX40', name: 'Tracker Indice 40', sector: 'index', price: 100, vol: 0.045, drift: 0.006, dividendYield: 0.02 },
  { symbol: 'OAT', name: 'Obligations d’État', sector: 'bond', price: 100, vol: 0.008, drift: 0, dividendYield: 0.032 },
  { symbol: 'BTC', name: 'Crypto « Bitcoin »', sector: 'crypto', price: 60_000, vol: 0.22, drift: 0.02, dividendYield: 0 },
] as const

export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
