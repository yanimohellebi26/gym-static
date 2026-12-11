# SÉRIE. — Ton carnet de salle

[![CI](https://github.com/yanimohellebi26/gym-static/actions/workflows/ci.yml/badge.svg)](https://github.com/yanimohellebi26/gym-static/actions/workflows/ci.yml)

Application en français avec 646 exercices, dont 30 essentiels illustrés localement, suivi des séries, répétitions, charges, repos, historique et progression.

L’écran Entraînement donne accès à la séance libre et aux routines. L’interface claire utilise des listes d’exercices, un tableau de séries et une navigation basse sur mobile. L’activité de la semaine est dans Historique ; les records et graphiques sont dans Progression. Voir [les choix UX et les références](docs/UX.md).

## Comptes et hébergement

Cette version utilise Supabase Auth (email et mot de passe), PostgreSQL avec politiques RLS par utilisateur, et un build statique pour Vercel.

Consulter **[DEPLOYMENT.md](DEPLOYMENT.md)** pour créer la base, configurer les emails et déployer. Le schéma SQL est dans `supabase/schema.sql`.

## Développement

Installer les dépendances avec `npm install`, copier `.env.example` vers `.env.local`, puis renseigner l’URL Supabase et la clé publique. Lancer `npm run dev`. `npm run build` produit `build/` pour Vercel.

Les tests d’authentification et des politiques RLS sur la vraie base doivent être exécutés sur le projet Supabase configuré, selon la liste du guide de déploiement.

## Tests

```sh
npm ci
npm test              # 59 tests unitaires (node:test) : carnet, séances, auth Google, hors ligne, coach mouvement
npm run check         # syntaxe JS, catalogue de 646 exercices, médias, manifeste PWA, empreinte du modèle de pose
npm run build         # build statique dans build/ (exige SUPABASE_URL et SUPABASE_PUBLISHABLE_KEY)
npx playwright install --with-deps chromium webkit
npm run test:mobile   # 57 parcours navigateur × 5 configurations (Chrome 320/360/390/430 px, WebKit 390 px)
```

Pour une seule configuration : `npx playwright test --project=chrome-390`. Les tests navigateur n’utilisent ni compte ni réseau de production : `tests/browser/server.mjs` remplace le module de compte par un carnet fictif en mémoire, et les échanges Supabase des tests d’authentification sont interceptés.

## Données

Le carnet est sauvegardé dans le compte connecté. Les anciennes sauvegardes JSON sont importables après confirmation. Les écritures concurrentes sont détectées via une révision. En cas d’erreur de synchronisation, exporter les changements avant de recharger ou de quitter.

Les charges des haltères sont saisies par haltère ; 0 kg représente le poids du corps pour les exercices concernés. Les statistiques utilisent uniquement les séries cochées.

Images et licences : `dist/assets/media-credits.txt`. Les vidéos externes nécessitent Internet.

Le **Coach mouvement** analyse la caméra ou une vidéo localement : repères de cadrage, angles visibles et comptage pour les mouvements pris en charge. Les autres exercices disposent de leur guide visuel. Voir [le fonctionnement, la couverture et les limites](docs/POSE-COACH.md).

## Tests de l’interface mobile

Le rapport HTML Playwright et les captures sont produits dans `artifacts/mobile/` (non versionné). Voir [la méthode de vérification mobile](docs/MOBILE-QA.md) pour les dimensions, les scénarios et les limites de l’émulation.
