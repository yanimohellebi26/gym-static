# SÉRIE. — Ton carnet de salle

[![CI](https://github.com/yanimohellebi26/gym-static/actions/workflows/ci.yml/badge.svg)](https://github.com/yanimohellebi26/gym-static/actions/workflows/ci.yml)

> **In English.** A workout log for the phone, with 646 illustrated exercises, routines, personal records and progress charts. Notebooks are synced through Supabase behind row-level security, with a revision number so that two devices never overwrite each other. A photo of a gym machine is recognised by Gemini: right 91% of the time on 106 public photos (95% interval 83 to 95), with all 20 unrelated photos refused. The movement coach, which counts repetitions from the camera, is not reliable yet: on six real videos the count was mostly wrong or refused. [Try it as a visitor](https://gym-static-kohl.vercel.app/?visiteur), no account needed.

Carnet de musculation pour le téléphone, la tablette et l'ordinateur : préparer ses routines, noter chaque série pendant la séance, suivre ses charges dans le temps. Application web installable (PWA) et applications Android / iOS via Capacitor, comptes Supabase, catalogue de 646 exercices en français.

**Démo : [gym-static-kohl.vercel.app](https://gym-static-kohl.vercel.app)** — sans compte, [ouvrir en visiteur](https://gym-static-kohl.vercel.app/?visiteur) (ou bouton « Explorer en visiteur » sur l'écran de connexion) : un carnet de démonstration de trois semaines, rien n'est envoyé au serveur. Avec un compte, chaque carnet est privé ; l'ouverture de compte est à reconfigurer, voir [Résultats et limites](#résultats-et-limites). La démo suit la branche `main`.

![Séance en cours sur ordinateur : la série à faire en très grand, les disques à monter, la progression de l’exercice et la semaine](docs/images/serie-ordinateur.png)

![Écrans Entraînement, Séance en cours, Progression et Coach mouvement sur téléphone](docs/images/serie-ecrans.png)

*La première image vient du mode visiteur (1440 px). Les écrans de téléphone sont pris par les tests Playwright (Chrome, 390 px) sur un carnet fictif ; composition : `scripts/readme-images.py`. Sur le dernier, le coach détecte la personne d'une photo du catalogue (test du modèle réel) : ce n'est pas une mesure de fiabilité du comptage.*

## Fonctionnalités

- **Plaque de séance** : la série à faire en chiffres lisibles de loin, avec de gros boutons pour la charge, les répétitions et la validation, puis le décompte du repos. Pour un exercice à la barre, l'application dessine les disques à monter de chaque côté (barre de 20 kg, disques de 25 à 1,25 kg) ; pour les autres, une règle graduée situe la charge par rapport au record.
- **Séance** : séries kg × répétitions avec rappel de la séance précédente, validation série par série, minuteur de repos par exercice (notification native sur Android / iOS), sommaire de la séance, bilan et records à la fin.
- **Catalogue de 646 exercices** : recherche, exercices récents, exercices personnalisés. Les 30 exercices essentiels (5 par groupe musculaire) ont deux photos locales ; une vidéo de démonstration peut être chargée à la demande.
- **Programmes** : cinq programmes intégrés (Push / Pull / Legs, Full Body, Upper / Lower, Split 4 jours, Focus fessiers et bas du corps), programmes personnels, partage par code (`SERIE-P-…` pour un programme, `SERIE-S-…` pour une séance). Cinq profils de salle (On Air Fitness, Fitness Park, Basic-Fit, maison avec haltères et banc, maison sans matériel) adaptent les machines proposées.
- **Historique et progression** : séances groupées par mois, record, dernière performance et courbe par exercice, calculés uniquement sur les séries cochées.
- **Scanner de machine (IA)** : la photo d'une machine est envoyée à une fonction serverless qui interroge Gemini (`gemini-2.5-flash` par défaut) avec une sortie JSON contrainte par un schéma ; les exercices proposés sont ensuite rapprochés du catalogue dans le navigateur. Le site public n'a pas de clé serveur : le mode visiteur rejoue des réponses réelles enregistrées sur six photos d'exemple, et un compte peut utiliser sa propre clé Gemini.
- **Coach mouvement (vision sur l'appareil)** : MediaPipe Pose Landmarker Lite tourne dans le navigateur (WASM, GPU puis repli CPU) sur la caméra ou une vidéo importée ; aucune image ne quitte l'appareil. Il vérifie le cadrage, mesure des angles et tente de compter les répétitions pour 26 des 30 exercices essentiels. Fonction expérimentale : voir [Résultats et limites](#résultats-et-limites).
- **Hors ligne et synchronisation** : service worker, cache local par compte, écriture distante protégée par un numéro de révision (pas d'écrasement silencieux entre deux appareils), import / export JSON.

## Architecture

```mermaid
flowchart LR
  subgraph Phone["Téléphone — PWA ou app Capacitor"]
    UI["app.js<br/>interface et état du carnet"]
    Domain["domain.js<br/>règles, programmes, profils de salle"]
    Pose["pose-coach.js + pose-analysis.js<br/>MediaPipe WASM, analyse locale"]
    Local[("cache local<br/>par compte")]
    SW["sw.js<br/>cache hors ligne"]
  end
  subgraph Vercel["Vercel"]
    Static["site statique build/"]
    Scan["api/recognize-machine.js"]
    Video["api/exercise-video.js"]
  end
  DB[("Supabase<br/>Auth + PostgreSQL, RLS")]
  Gemini["API Gemini"]
  YT["YouTube"]
  Static --> UI
  UI --> Domain
  UI --> Pose
  UI <--> Local
  UI -- "carnet JSON + révision" --> DB
  UI -- "photo" --> Scan --> Gemini
  UI -- "nom de l'exercice" --> Video --> YT
```

- **Front-end sans framework** : modules ES natifs, regroupés par esbuild au build. `dist/` contient les **sources** de l'application ; `npm run build` les copie dans `build/`, le dossier publié.
- **Données** : une ligne `jsonb` par compte (`supabase/schema.sql`), protégée par quatre politiques RLS ; l'accès anonyme est révoqué. Le navigateur ne reçoit que l'URL et la clé publique `sb_publishable_…`.
- **Secrets côté serveur** : clé Gemini dans les variables Vercel (ou saisie par l'utilisateur dans le scanner et conservée sur son appareil), SMTP et OAuth Google dans Supabase. Rien de secret dans le dépôt ni dans le bundle.

| Dossier | Contenu |
| --- | --- |
| `dist/` | sources de l'application : HTML, CSS, modules JS, catalogue `data/exercises.json`, images, polices |
| `api/` | fonctions serverless Vercel (scanner Gemini, recherche de vidéo) |
| `supabase/` | schéma SQL et politiques RLS |
| `scripts/` | build esbuild, contrôles, serveur local, téléchargement du modèle de pose, évaluation du scanner et du comptage |
| `tests/` | tests unitaires (`node:test`) et parcours navigateur (`tests/browser/`, Playwright) |
| `android/`, `ios/` | projets Capacitor |
| `docs/` | choix UX, méthode de QA mobile, coach mouvement et sa validation, évaluation du scanner |

**Technologies :** JavaScript (ES modules), esbuild, Supabase (Auth, PostgreSQL, RLS), Capacitor 8, MediaPipe Tasks Vision 0.10.14, API Gemini, Vercel (statique + serverless), Playwright, axe-core, GitHub Actions.

## Installation

Prérequis : Node.js 22 (vérifié avec 22.19) et un projet Supabase ; [DEPLOYMENT.md](DEPLOYMENT.md) décrit le schéma, l'authentification et les URL de retour.

```sh
npm ci
cp .env.example .env.local   # SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY ; GEMINI_API_KEY facultative (scanner)
npm run dev                  # build puis serveur local sur http://localhost:4173
```

Le modèle MediaPipe (5,8 Mo, Apache 2.0) n'est pas versionné : `npm run models` le télécharge depuis Google et vérifie son empreinte SHA-256. `npm run build`, `npm run check` et le serveur de test le font automatiquement.

Applications natives : `npm run cap:sync`, puis `npm run cap:android` ou `npm run cap:ios` pour ouvrir Android Studio ou Xcode.

## Utilisation

1. Créer un compte (ou ouvrir le mode visiteur), puis choisir sa salle : les routines et les machines s'adaptent.
2. **Séance** → démarrer la routine proposée ou une séance libre ; ajouter des exercices depuis le catalogue ou le scanner.
3. Saisir charge et répétitions, cocher la série : le minuteur de repos démarre. **Terminer** affiche le bilan et les nouveaux records.
4. **Historique** et **Progrès** relisent les séances passées ; **Plans** gère et partage les programmes.
5. Depuis la fiche d'un exercice, **Coach mouvement** ouvre la caméra ou importe une vidéo.

### Données

Le carnet est sauvegardé dans le compte connecté. Les anciennes sauvegardes JSON sont importables après confirmation. Les écritures concurrentes sont détectées via une révision. En cas d'erreur de synchronisation, exporter les changements avant de recharger ou de quitter.

Les charges des haltères sont saisies par haltère ; 0 kg représente le poids du corps pour les exercices concernés. Les statistiques utilisent uniquement les séries cochées. Les vidéos externes nécessitent Internet.

## Tests

```sh
npm ci
npm test              # 77 tests unitaires (node:test) : carnet, séances, calcul des disques, auth Google, hors ligne, mode visiteur, scanner, coach mouvement, comptage
npm run check         # syntaxe JS, catalogue de 646 exercices, médias, manifeste PWA, empreinte du modèle de pose
npm run build         # build statique dans build/ (exige SUPABASE_URL et SUPABASE_PUBLISHABLE_KEY)
npx playwright install --with-deps chromium webkit
npm run test:mobile   # 63 parcours navigateur × 5 configurations (Chrome 320/360/390/430 px, WebKit 390 px)
```

Pour une seule configuration : `npx playwright test --project=chrome-390`. Chaque configuration a son port et son dossier de résultats : plusieurs peuvent tourner en même temps. Les tests navigateur n'utilisent ni compte ni réseau de production : `tests/browser/server.mjs` remplace le module de compte par un carnet fictif en mémoire, et les échanges Supabase des tests d'authentification sont interceptés. Le rapport HTML et les captures sont produits dans `artifacts/mobile/` (non versionné) ; voir [la méthode de vérification mobile](docs/MOBILE-QA.md).

Le workflow [GitHub Actions](.github/workflows/ci.yml) lance les tests unitaires, `npm run check` et le build (avec des valeurs Supabase factices), puis les parcours Playwright en Chrome 390 px. Les deux parcours qui font tourner le vrai modèle MediaPipe y sont ignorés : sans GPU, la machine de GitHub analyse environ une image par seconde, au-delà des 600 ms entre deux images que le coach accepte avant de reprendre son calibrage. Ils se lancent en local.

Les tests d'authentification et des politiques RLS sur la vraie base se font sur le projet Supabase configuré, selon la liste du guide de déploiement.

## Résultats et limites

- **Tests automatisés** : 77 tests unitaires et 63 parcours navigateur réussis en Chrome 320, 360, 390 et 430 px (exécution locale du 24 décembre 2026 ; WebKit non relancé ce jour-là, une bibliothèque système manquait) ; `npm run check` valide les 646 exercices, dont 30 essentiels avec 60 photos locales.
- **Scanner de machine** : sur 106 photos publiques, la machine est bien nommée dans 91 % des cas (intervalle à 95 % : 83 – 95) et les 20 photos hors sujet sont toutes refusées. Donner le catalogue complet au modèle ne change pas ce taux, mais l'exercice montré est alors proposé dans 91 % des cas, contre 45 % sans catalogue (44 photos). Mesuré avec `gemini-3.5-flash`, et non avec le modèle par défaut de la production ; 82 étiquettes sur 126 ont été posées par une IA, sans relecture humaine. Méthode, erreurs et limites : [SCANNER-EVALUATION.md](docs/SCANNER-EVALUATION.md).
- **Comptes — à reconfigurer.** L'application a changé de projet Supabase le 14 décembre 2026. Au 22 décembre, la connexion par email est active, mais les liens de confirmation renvoient vers une adresse locale et la connexion Google est désactivée : une nouvelle inscription ne peut donc pas aboutir normalement. Les douze contrôles réussis en novembre (inscription, confirmation, connexion, récupération, déconnexion) portaient sur l'ancien projet. Réglages restants : [DEPLOYMENT.md](DEPLOYMENT.md). Le mode visiteur n'est pas concerné.
- **Coach mouvement — non fiable à ce stade.** Sur six vraies vidéos d'exercice, MediaPipe détecte bien la personne, mais le comptage est le plus souvent faux ou refusé : 0 répétition sur un squat au poids du corps (deux cycles complets) et sur un développé épaules (un cycle), mesure refusée ou instable sur trois clips au cadrage jugé insuffisant (pompes, curls alternés, squat barre) ; seul le cycle complet d'un développé couché a été compté. Les 26 profils sont des heuristiques configurées, pas des classifieurs validés, et l'outil ne certifie ni la technique ni la sécurité d'une charge. Sans GPU matériel (WebGL émulé, constaté sur les machines de GitHub Actions), l'analyse tombe à environ une image par seconde et le coach reste bloqué sur « Cadrage trouvé ». Méthode et résultats : [POSE-VIDEO-VALIDATION.md](docs/POSE-VIDEO-VALIDATION.md), fonctionnement : [POSE-COACH.md](docs/POSE-COACH.md). Un compteur par pics et creux est à l'essai hors production ; il n'est pas encore évalué : [REP-COUNTING.md](docs/REP-COUNTING.md).
- **Interface** : choix UX et références dans [docs/UX.md](docs/UX.md) ; les parcours Playwright incluent des audits axe-core (WCAG 2.1 A et AA) qui exigent zéro violation sur les écrans testés.

## Déploiement

Vercel construit le site avec `npm run build` (`vercel.json`) à partir de `main`. Configuration de Supabase, de la connexion Google, des emails (Resend) et liste des vérifications : [DEPLOYMENT.md](DEPLOYMENT.md).

## Licence et crédits

Code sous licence [MIT](LICENSE). Les contenus tiers gardent leur licence :

- images et données d'exercices : [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (The Unlicense), détail dans `dist/assets/media-credits.txt` ;
- police Archivo : SIL Open Font License (`dist/assets/fonts/`) ;
- runtime et modèle MediaPipe : Apache 2.0 (`dist/models/`).
