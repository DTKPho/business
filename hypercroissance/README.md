# Hypercroissance

Jeu de gestion d'entreprise solo, au tour par tour (1 tour = 1 mois), dans la
France des années 2020. Partez de rien, bâtissez un empire multi-secteurs et
faites exploser votre fortune avant la fin du temps imparti (3 à 20 ans).

## Contenu

- **6 profils de départ** (enfant de bonne famille, étudiant·e fauché·e,
  ex-cadre, ingénieur·e, chef·fe, trader) et **3 difficultés** (multiplicateur
  de score).
- **4 secteurs, diversification libre** :
  - *Restauration & commerce* : 7 concepts, 6 emplacements, prix, qualité,
    marketing, réputation, managers, franchise.
  - *Tech / SaaS* : feuille de route de 13 features, dette technique,
    refactoring, freemium, prix Pro/Entreprise, coût d'acquisition et
    saturation du marché, infrastructure et pannes.
  - *Industrie* : ateliers, usines, méga-usines ; 11 produits en chaînes de
    production (blé → farine → biscuits, silicium → puces → smartphones…),
    8 matières premières à cours fluctuants, contrats fournisseurs, grande
    distribution, export, automatisation, usure et maintenance.
  - *Immobilier & finance* : marché de biens à acheter, louer, rénover,
    revendre ; promotion immobilière (terrain → permis → chantier → ventes) ;
    fonds d'investissement ; banque (dépôts, crédits, solvabilité).
- **Bourse** : 11 titres (actions, indice, obligations, crypto), pour la
  trésorerie du groupe ou la fortune perso.
- **Financement** : prêts bancaires, famille, business angels → Série C
  (dilution), introduction en bourse puis vente d'actions, aides publiques
  (prêt d'honneur, French Tech, CIR, embauche, réindustrialisation…).
- **Deux caisses** : trésorerie du groupe et fortune personnelle (salaire,
  dividendes, apports en compte courant).
- **Personnel mixte** : effectifs par poste dans chaque activité + 7 cadres
  dirigeants individuels (DAF, CTO, DRH…) avec compétences et traits.
- **Événements, dilemmes et tendances** : bad buzz, viralité, incendies,
  procès, grèves, offres de rachat, journalistes, appels d'offres… et des
  tendances sectorielles qui font bouger demande et valorisations.
- **Zone grise** : fraude fiscale, travail au noir, pots-de-vin, abus de
  biens sociaux — avec soupçons, contrôles, amendes et prison.
- **Mode triche** : ajouter de l'argent, tout débloquer (partie marquée
  « triche » au classement).
- **Fin de partie** : à l'échéance, ou faillite / prison / éviction par le
  conseil. Score = valeur nette × difficulté, classement local.
- Sauvegarde automatique (localStorage), export/import JSON.

## Jouer dans le navigateur

```bash
cd hypercroissance
npm install
npm run dev
```

## Application macOS

### Le plus simple : la version construite par GitHub Actions

Le workflow `.github/workflows/hypercroissance-mac.yml` construit, sur un
Mac de GitHub, une application **universelle** (Apple Silicon + Intel),
signée ad hoc, en `.dmg`. Ouvrez l'onglet *Actions* du dépôt, choisissez la
dernière exécution « Hypercroissance — application macOS » et téléchargez
l'artefact `Hypercroissance-macOS`.

### Construire soi-même sur un Mac

```bash
cd hypercroissance
npm install
npm run mac
```

Le `.dmg` et le `.zip` sont créés dans `release/`.

### Premier lancement

L'application n'est pas notarisée par Apple (pas de compte développeur) :
au premier lancement, faites **clic droit → Ouvrir**, ou allez dans
*Réglages Système → Confidentialité et sécurité → Ouvrir quand même*.

Si vous utilisez un `.zip` construit sous Linux (non signé) et que macOS
indique que l'app est « endommagée », lancez une fois dans le Terminal :

```bash
xattr -cr /Applications/Hypercroissance.app
```

```bash
codesign --force --deep --sign - /Applications/Hypercroissance.app
```

## Structure

- `src/data/` — catalogues : profils, difficultés, concepts, features,
  produits, matières, villes, aides, bourse, cadres.
- `src/game/` — moteur : un module par secteur (`retail`, `tech`,
  `industry`, `realestate`, `finance`), marché (`market`), groupe et
  financement (`group`), zone grise (`illegal`), événements (`events`),
  valorisation (`valuation`), tour mensuel (`turn`), store Zustand.
- `src/components/` — interface tableau de bord (React).
- `electron/main.cjs` — fenêtre native ; `scripts/package-mac.mjs` —
  empaquetage macOS.
