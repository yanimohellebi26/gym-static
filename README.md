# SÉRIE. — Ton carnet de salle

[![CI](https://github.com/yanimohellebi26/gym-static/actions/workflows/ci.yml/badge.svg)](https://github.com/yanimohellebi26/gym-static/actions/workflows/ci.yml)

> **In English.** A workout log for the phone, with 646 illustrated exercises, routines, personal records and progress charts. Notebooks are synced through Supabase behind row-level security, with a revision number so that two devices never overwrite each other. A photo of a gym machine is recognised by Gemini: right 91% of the time on 106 public photos (95% interval 83 to 95), with all 20 unrelated photos refused. The movement coach, which counts repetitions from the camera, is not reliable yet: on six real videos the count was mostly wrong or refused. [Start without an account](https://gym-static-kohl.vercel.app/?try), or [open an example notebook](https://gym-static-kohl.vercel.app/?visiteur). The interface is in English and French.

Carnet de musculation pour le téléphone, la tablette et l'ordinateur : préparer ses routines, noter chaque série pendant la séance, suivre ses charges dans le temps. Application web installable (PWA) et applications Android / iOS via Capacitor, catalogue de 646 exercices, interface en français et en anglais. Le carnet s'utilise sans compte.

**Démo : [gym-static-kohl.vercel.app](https://gym-static-kohl.vercel.app)** — [commencer sans compte](https://gym-static-kohl.vercel.app/?try) (le carnet reste sur l'appareil) ou [voir un carnet d'exemple](https://gym-static-kohl.vercel.app/?visiteur) de trois semaines, dont les séances sont inventées. Les inscriptions sont fermées ; les comptes existants fonctionnent, voir [Résultats et limites](#résultats-et-limites). La démo suit la branche `main`.

![Séance en cours sur ordinateur : la série à faire en très grand, les disques à monter, la progression de l’exercice et la semaine](docs/images/serie-ordinateur.png)

![Écrans Entraînement, Séance en cours, Progression et Coach mouvement sur téléphone](docs/images/serie-ecrans.png)

*La première image vient du carnet d'exemple (1440 px). Les écrans de téléphone sont pris par les tests Playwright (Chrome, 390 px) sur un carnet fictif ; composition : `scripts/readme-images.py`. Sur le dernier, le coach détecte la personne d'une photo du catalogue (test du modèle réel) : ce n'est pas une mesure de fiabilité du comptage.*

## Fonctionnalités

- **Plaque de séance** : la série à faire en chiffres lisibles de loin, avec de gros boutons pour la charge, les répétitions et la validation, puis le décompte du repos. Pour un exercice à la barre, l'application dessine les disques à monter de chaque côté (barre de 20 kg, disques de 25 à 1,25 kg) ; pour les autres, une règle graduée situe la charge par rapport au record.
- **Séance** : séries kg × répétitions avec rappel de la séance précédente, validation série par série, minuteur de repos par exercice (notification native sur Android / iOS), sommaire de la séance, bilan et records à la fin.
- **Catalogue de 646 exercices** : recherche, exercices récents, exercices personnalisés. Les 30 exercices essentiels (5 par groupe musculaire) ont deux photos locales. Chaque fiche a un lien vers une recherche YouTube.
- **Programmes** : cinq programmes intégrés (Push / Pull / Legs, Full Body, Upper / Lower, Split 4 jours, Focus fessiers et bas du corps), programmes personnels, partage par code (`SERIE-P-…` pour un programme, `SERIE-S-…` pour une séance). Cinq profils de salle (On Air Fitness, Fitness Park, Basic-Fit, maison avec haltères et banc, maison sans matériel) adaptent les machines proposées.
- **Historique et progression** : séances groupées par mois, record, dernière performance et courbe par exercice, calculés uniquement sur les séries cochées.
- **Scanner de machine (IA)** : la photo d'une machine est réduite dans le navigateur, puis envoyée à une fonction serverless qui interroge Gemini (`gemini-3.5-flash`) avec une sortie JSON contrainte par un schéma ; les exercices proposés sont ensuite rapprochés du catalogue dans le navigateur. Le nombre de scans est limité par adresse et par jour. Six photos d'exemple rejouent des réponses réelles enregistrées. Variables, limites et coût : [SCANNER.md](docs/SCANNER.md).
- **Coach mouvement (vision sur l'appareil)** : MediaPipe Pose Landmarker Lite tourne dans le navigateur (WASM, GPU puis repli CPU) sur la caméra ou une vidéo importée ; aucune image ne quitte l'appareil. Il vérifie le cadrage, mesure des angles et tente de compter les répétitions pour 26 des 30 exercices essentiels. Fonction expérimentale : voir [Résultats et limites](#résultats-et-limites).
- **Sans compte** : le carnet est gardé dans le navigateur et retrouvé à la visite suivante ; un bouton efface tout. La page [Tes données](https://gym-static-kohl.vercel.app/privacy.html) dit ce qui part et où.
- **Avec un compte** : un bouton des réglages supprime le carnet en ligne et sa copie locale. Le compte lui-même, partagé avec MovieCard, se supprime sur demande.
- **Hors ligne et synchronisation** : service worker, cache local par compte, écriture distante protégée par un numéro de révision (pas d'écrasement silencieux entre deux appareils), import / export JSON.

## Architecture

```mermaid
flowchart LR
  subgraph Phone["Téléphone — PWA ou app Capacitor"]
    UI["app.js<br/>interface et état du carnet"]
    Domain["domain.js<br/>règles, programmes, profils de salle"]
    Pose["pose-coach.js + pose-analysis.js<br/>MediaPipe WASM, analyse locale"]
    Local[("stockage du navigateur<br/>carnet sans compte, cache des comptes")]
    SW["sw.js<br/>cache hors ligne"]
  end
  subgraph Vercel["Vercel"]
    Static["site statique build/"]
    Scan["api/recognize-machine.js"]
  end
  DB[("Supabase<br/>Auth + PostgreSQL, RLS")]
  Gemini["Gemini sur Vertex AI"]
  Static --> UI
  UI --> Domain
  UI --> Pose
  UI <--> Local
  UI -- "carnet JSON + révision" --> DB
  UI -- "photo" --> Scan --> Gemini
```

- **Front-end sans framework** : modules ES natifs, regroupés par esbuild au build. `dist/` contient les **sources** de l'application ; `npm run build` les copie dans `build/`, le dossier publié.
- **Données** : une ligne `jsonb` par compte (`supabase/schema.sql`), protégée par quatre politiques RLS ; l'accès anonyme est révoqué. Le navigateur ne reçoit que l'URL et la clé publique `sb_publishable_…`.
- **Secrets côté serveur** : clé Vertex AI dans les variables Vercel (on peut aussi saisir sa propre clé Gemini dans les réglages ; elle reste sur l'appareil), SMTP et OAuth Google dans Supabase. Rien de secret dans le dépôt ni dans le bundle.

| Dossier | Contenu |
| --- | --- |
| `dist/` | sources de l'application : HTML, CSS, modules JS, catalogue `data/exercises.json`, images, polices |
| `api/` | fonction serverless Vercel du scanner |
| `supabase/` | schéma SQL et politiques RLS |
| `scripts/` | build esbuild, contrôles, serveur local, téléchargement du modèle de pose, évaluation du scanner et du comptage |
| `tests/` | tests unitaires (`node:test`) et parcours navigateur (`tests/browser/`, Playwright) |
| `android/`, `ios/` | projets Capacitor |
| `docs/` | choix UX, méthode de QA mobile, coach mouvement et sa validation, scanner et son évaluation |

**Technologies :** JavaScript (ES modules), esbuild, Supabase (Auth, PostgreSQL, RLS), Capacitor 8, MediaPipe Tasks Vision 0.10.14, Gemini (Vertex AI), Vercel (statique + serverless), Playwright, axe-core, GitHub Actions.

## Installation

Prérequis : Node.js 22 (vérifié avec 22.19) et un projet Supabase ; [DEPLOYMENT.md](DEPLOYMENT.md) décrit le schéma, l'authentification et les URL de retour.

```sh
npm ci
cp .env.example .env.local   # SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY ; VERTEX_API_KEY facultative (scanner)
npm run dev                  # build puis serveur local sur http://localhost:4173
```

Le modèle MediaPipe (5,8 Mo, Apache 2.0) n'est pas versionné : `npm run models` le télécharge depuis Google et vérifie son empreinte SHA-256. `npm run build`, `npm run check` et le serveur de test le font automatiquement.

Applications natives : `npm run cap:sync`, puis `npm run cap:android` ou `npm run cap:ios` pour ouvrir Android Studio ou Xcode.

## Utilisation

1. Appuyer sur **Commencer sans compte**. Choisir sa salle, si on veut : les routines et les machines s'adaptent.
2. **Séance** → démarrer la routine proposée ou une séance libre ; ajouter des exercices depuis le catalogue ou le scanner.
3. Saisir charge et répétitions, cocher la série : le minuteur de repos démarre. **Terminer** affiche le bilan et les nouveaux records.
4. **Historique** et **Progrès** relisent les séances passées ; **Plans** gère et partage les programmes.
5. Depuis la fiche d'un exercice, **Coach mouvement** ouvre la caméra ou importe une vidéo.

### Données

Sans compte, le carnet n'existe que dans ce navigateur : l'exporter de temps en temps. Avec un compte, il est aussi sauvegardé en ligne. Les anciennes sauvegardes JSON sont importables après confirmation. Les écritures concurrentes sont détectées via une révision. En cas d'erreur de synchronisation, exporter les changements avant de recharger ou de quitter.

Les charges des haltères sont saisies par haltère ; 0 kg représente le poids du corps pour les exercices concernés. Les statistiques utilisent uniquement les séries cochées. Les photos hors des 30 exercices essentiels et le scanner nécessitent Internet.

## Tests

```sh
npm ci
npm test              # 103 tests unitaires (node:test) : carnet, séances, calcul des disques, langues, auth Google, hors ligne, carnet sans compte, scanner, coach mouvement, comptage
npm run check         # syntaxe JS, catalogue de 646 exercices, médias, manifeste PWA, empreinte du modèle de pose
npm run build         # build statique dans build/ (exige SUPABASE_URL et SUPABASE_PUBLISHABLE_KEY)
npx playwright install --with-deps chromium webkit
npm run test:mobile   # 75 parcours navigateur × 5 configurations (Chrome 320/360/390/430 px, WebKit 390 px)
```

Pour une seule configuration : `npx playwright test --project=chrome-390`. Chaque configuration a son port et son dossier de résultats : plusieurs peuvent tourner en même temps. Les tests navigateur n'utilisent ni compte ni réseau de production : `tests/browser/server.mjs` remplace le module de compte par un carnet fictif en mémoire, et les échanges Supabase des tests d'authentification sont interceptés. Le rapport HTML et les captures sont produits dans `artifacts/mobile/` (non versionné) ; voir [la méthode de vérification mobile](docs/MOBILE-QA.md).

Le workflow [GitHub Actions](.github/workflows/ci.yml) lance les tests unitaires, `npm run check` et le build (avec des valeurs Supabase factices), puis les parcours Playwright en Chrome 390 px. Les deux parcours qui font tourner le vrai modèle MediaPipe y sont ignorés : sans GPU, la machine de GitHub analyse environ une image par seconde, au-delà des 600 ms entre deux images que le coach accepte avant de reprendre son calibrage. Ils se lancent en local.

Les tests d'authentification et des politiques RLS sur la vraie base se font sur le projet Supabase configuré, selon la liste du guide de déploiement.

## Résultats et limites

- **Tests automatisés** : 103 tests unitaires et 78 parcours navigateur réussis en Chrome 390 px, dont les deux qui font tourner le vrai modèle de pose (exécution locale du 26 décembre 2026). Les autres largeurs et WebKit n'ont pas été relancés sur cette version ; `npm run check` valide les 646 exercices, dont 30 essentiels avec 60 photos locales.
- **Scanner de machine** : sur 106 photos publiques, la machine est bien nommée dans 91 % des cas (intervalle à 95 % : 83 – 95) et les 20 photos hors sujet sont toutes refusées. Donner le catalogue complet au modèle ne change pas ce taux, mais l'exercice montré est alors proposé dans 91 % des cas, contre 45 % sans catalogue (44 photos). Mesuré avec `gemini-3.5-flash`, le modèle par défaut du site, et en français ; les réponses en anglais n'ont pas été évaluées ; 82 étiquettes sur 126 ont été posées par une IA, sans relecture humaine. Méthode, erreurs et limites : [SCANNER-EVALUATION.md](docs/SCANNER-EVALUATION.md).
- **Comptes — inscriptions fermées.** L'application a changé de projet Supabase le 14 décembre 2026. Au 22 décembre, la connexion par email est active, mais les liens de confirmation renvoient vers une adresse locale et la connexion Google est désactivée : une nouvelle inscription ne peut donc pas aboutir. L'application n'en propose plus, ni la connexion Google ni le mot de passe oublié, tant que `SIGNUP_ENABLED` et `GOOGLE_SIGNIN_ENABLED` ne valent pas `true` au build. Les douze contrôles réussis en novembre (inscription, confirmation, connexion, récupération, déconnexion) portaient sur l'ancien projet. Réglages restants : [DEPLOYMENT.md](DEPLOYMENT.md). Le carnet sans compte n'est pas concerné.
- **Coach mouvement — non fiable à ce stade.** Sur six vraies vidéos d'exercice, MediaPipe détecte bien la personne, mais le comptage est le plus souvent faux ou refusé : 0 répétition sur un squat au poids du corps (deux cycles complets) et sur un développé épaules (un cycle), mesure refusée ou instable sur trois clips au cadrage jugé insuffisant (pompes, curls alternés, squat barre) ; seul le cycle complet d'un développé couché a été compté. Les 26 profils sont des heuristiques configurées, pas des classifieurs validés, et l'outil ne certifie ni la technique ni la sécurité d'une charge. Sans GPU matériel (WebGL émulé, constaté sur les machines de GitHub Actions), l'analyse tombe à environ une image par seconde et le coach reste bloqué sur « Cadrage trouvé ». Méthode et résultats : [POSE-VIDEO-VALIDATION.md](docs/POSE-VIDEO-VALIDATION.md), fonctionnement : [POSE-COACH.md](docs/POSE-COACH.md). Un compteur par pics et creux a été mesuré sur 90 vidéos de RepCount et 184 séries de MM-Fit tenues à l'écart : compte juste à une répétition près dans 56 % et 90 % des cas, contre 13 % et 23 % pour l'algorithme en place. Il n'est pas en production, car il compte trop de gestes au repos : [REP-COUNTING.md](docs/REP-COUNTING.md).
- **Temps d'affichage** : environ 3 s avant un écran utilisable au premier chargement, sur un téléphone d'entrée de gamme simulé dans Chrome (processeur ralenti six fois, réseau à 1,6 Mbit/s ; médiane de trois passages sur le site en ligne, 25 décembre 2026). Aucun vrai téléphone n'a été mesuré. L'accueil charge moins de 100 Ko d'images sur téléphone, limite vérifiée par un test. Pour refaire la mesure : `node scripts/measure-load.mjs <adresse>`.
- **Interface** : choix UX et références dans [docs/UX.md](docs/UX.md) ; les parcours Playwright incluent des audits axe-core (WCAG 2.1 A et AA) qui exigent zéro violation sur les écrans testés.

## Déploiement

Vercel construit le site avec `npm run build` (`vercel.json`) à partir de `main`. Configuration de Supabase, de la connexion Google, des emails (Resend) et liste des vérifications : [DEPLOYMENT.md](DEPLOYMENT.md).

## Licence et crédits

Code sous licence [MIT](LICENSE). Les contenus tiers gardent leur licence :

- images et données d'exercices : [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (The Unlicense), détail dans `dist/assets/media-credits.txt` ;
- police Archivo : SIL Open Font License (`dist/assets/fonts/`) ;
- runtime et modèle MediaPipe : Apache 2.0 (`dist/models/`).
