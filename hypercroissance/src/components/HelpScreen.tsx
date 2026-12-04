import { Card } from './ui'

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: '🎯 But du jeu',
    body: [
      'Atteindre la plus grande valeur nette possible à la fin de la durée choisie (3 à 20 ans, un tour = un mois).',
      'Valeur nette = fortune personnelle (compte + placements) + votre part du groupe (trésorerie + valorisation des activités + placements − dettes, ou capitalisation boursière si coté).',
      'Le score = valeur nette × multiplicateur de difficulté (Facile ×0,7, Normal ×1, Difficile ×1,5). Les parties où la triche a servi sont signalées dans le classement.',
      'Défaites : faillite (3 mois de trésorerie négative), prison (zone grise), éviction par le conseil (moins de 34 % du capital et pertes prolongées).',
    ],
  },
  {
    title: '🕹️ Déroulement d’un tour',
    body: [
      'Prenez vos décisions dans les différents écrans, puis cliquez sur « Mois suivant » (ou touche N).',
      'Le mois est simulé : ventes, salaires, loyers, emprunts, impôt sur les sociétés (25 % des bénéfices), événements. Un bilan s’affiche ensuite.',
      'Des décisions (dilemmes) peuvent apparaître : il faut y répondre avant de continuer.',
    ],
  },
  {
    title: '🍔 Restauration & commerce',
    body: [
      'Choisissez un concept, ouvrez des établissements dans des emplacements plus ou moins fréquentés (et chers).',
      'Réglez prix, qualité et marketing. La réputation (★) monte avec la qualité, des équipes au complet et des managers ; elle baisse si les prix sont trop élevés pour la qualité.',
      'Dès 3 établissements et 3,5 ★, activez la franchise : droits d’entrée + 6 % de redevances, sans investir.',
    ],
  },
  {
    title: '💻 Tech / SaaS',
    body: [
      'Le produit commence en prototype : développez la « Version 1.0 » en priorité. Vous comptez comme un développeur.',
      'Chaque feature augmente la qualité (conversion, rétention, viralité) mais crée de la dette technique, qui ralentit l’équipe et provoque des pannes. Réservez du temps au refactoring.',
      'Acquisition : budget marketing (coût d’acquisition croissant avec la saturation du marché) + bouche-à-oreille. Freemium ou non, prix Pro et Entreprise (après la feature SSO).',
      'Montez en gamme d’infrastructure avant d’être saturé, sinon les pannes feront fuir vos clients.',
      'La tech se valorise sur un multiple de l’ARR qui dépend de la croissance : idéal pour lever des fonds.',
    ],
  },
  {
    title: '🏭 Industrie',
    body: [
      'Construisez un atelier (1 ligne), une usine (4 lignes) ou une méga-usine (10 lignes, débloquée à 10 M€).',
      'Chaque ligne fabrique un produit à partir d’intrants : matières premières (achetées automatiquement au cours du marché) ou produits intermédiaires que vous fabriquez vous-même (intégration verticale = plus de marge).',
      'Canaux de vente : clients locaux, grande distribution (référencement 40 k€ par produit, prix −7 %), export (licence 150 k€). Ajustez le prix : la demande baisse quand il monte.',
      'Automatisez les lignes (capacité ×1,6 puis ×2,4, moins d’ouvriers). Surveillez l’usure : maintenance préventive et ingénieurs réduisent les pannes.',
    ],
  },
  {
    title: '🏢 Immobilier & finance',
    body: [
      'Achetez des biens sur le marché (frais de notaire 7,5 %), louez-les, rénovez les biens « à rénover » pour créer de la valeur, revendez quand le marché est haut.',
      'Promotion : achetez un terrain, attendez le permis, construisez, puis vendez les logements neufs. Très rentable dans les grandes villes mais gourmand en cash.',
      'Fonds d’investissement (groupe ≥ 3 M€) : gérez l’argent de clients contre 2 % de frais + 20 % des gains.',
      'Banque (groupe ≥ 20 M€) : collectez des dépôts, prêtez avec une marge. Gardez un ratio de solvabilité ≥ 8 %.',
      'Bourse : placez la trésorerie du groupe ou votre fortune perso en actions, obligations ou crypto.',
    ],
  },
  {
    title: '💶 Financement',
    body: [
      'Prêts bancaires : taux selon le taux directeur, votre endettement et votre profil. Plafond selon la valeur de vos activités et votre CA.',
      'Famille : jusqu’à 3 dons, espacés d’un an, sans contrepartie.',
      'Levées de fonds (business angels → Série C) : du cash sans remboursement contre une part du capital. Votre score est dilué d’autant, mais la croissance peut le compenser largement.',
      'Introduction en bourse : groupe ≥ 50 M€ et 6 mois de bénéfices. Vous pourrez ensuite vendre des actions pour remplir votre fortune perso.',
      'Aides publiques : déposez des dossiers (prêt d’honneur, French Tech, CIR, aide à l’embauche, réindustrialisation…).',
      'Salaire et dividendes : transfèrent l’argent du groupe vers votre poche (fiscalisé).',
    ],
  },
  {
    title: '👔 Personnel & cadres',
    body: [
      'Chaque activité affiche ses besoins en personnel par poste. En sous-effectif, la production et la qualité chutent.',
      'Les cadres dirigeants (DAF, CTO, DRH…) donnent des bonus à tout le groupe. Attention aux débauchages.',
      'La politique salariale du groupe joue sur l’efficacité et le risque de grève.',
    ],
  },
  {
    title: '🕶️ Zone grise',
    body: [
      'Fraude fiscale, travail au noir, pots-de-vin, abus de biens sociaux : gains rapides, mais les soupçons grimpent. Un directeur juridique limite les risques.',
    ],
  },
  {
    title: '⚙️ Mode triche',
    body: [
      'Dans « Options & triche », activez le mode triche pour ajouter de l’argent ou tout débloquer. La partie sera marquée « triche » dans le classement. (L’aide de la famille, elle, est parfaitement légale.)',
    ],
  },
]

export function HelpScreen() {
  return (
    <div className="page">
      <h1>Aide</h1>
      <div className="help-grid">
        {SECTIONS.map((s) => (
          <Card key={s.title} title={s.title}>
            <ul className="plain">
              {s.body.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  )
}
