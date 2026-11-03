# SÉRIE. — Ton carnet de salle

Application en français avec 30 exercices illustrés, suivi des séries, répétitions, charges, repos, historique et progression.

## Comptes et hébergement

Cette version utilise Supabase Auth (email et mot de passe), PostgreSQL avec politiques RLS par utilisateur, et un build statique pour Vercel.

Consulter **[DEPLOYMENT.md](DEPLOYMENT.md)** pour créer la base, configurer les emails et déployer. Le schéma SQL est dans `supabase/schema.sql`.

## Développement

Installer les dépendances avec `npm install`, copier `.env.example` vers `.env.local`, puis renseigner l’URL Supabase et la clé publique. Lancer `npm run dev`. `npm run build` produit `build/` pour Vercel.

`npm test` vérifie les règles du carnet ; `npm run check` vérifie le catalogue et les médias. Les tests d’authentification et des politiques RLS doivent être exécutés sur le projet Supabase configuré, selon la liste du guide de déploiement.

## Données

Le carnet est sauvegardé dans le compte connecté. Les anciennes sauvegardes JSON sont importables après confirmation. Les écritures concurrentes sont détectées via une révision. En cas d’erreur de synchronisation, exporter les changements avant de recharger ou de quitter.

Les charges des haltères sont saisies par haltère ; 0 kg représente le poids du corps pour les exercices concernés. Les statistiques utilisent uniquement les séries cochées.

Images et licences : `dist/assets/media-credits.txt`. Les vidéos externes nécessitent Internet.
