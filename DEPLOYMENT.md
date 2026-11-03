# Déployer SÉRIE sur Vercel avec Supabase

## 1. Supabase

Créer un projet Supabase, puis exécuter `supabase/schema.sql` dans SQL Editor. Les politiques RLS isolent chaque carnet par l’identifiant du compte connecté. Les mots de passe sont gérés par Supabase Auth, jamais stockés dans notre table.

Dans Authentication, activer Email/password et la confirmation d’email. Configurer un fournisseur SMTP de production pour les confirmations et les réinitialisations (le service email de développement Supabase est limité). Régler la longueur minimale du mot de passe à 8 caractères ou plus.

Dans URL Configuration, définir Site URL sur l’URL finale Vercel et ajouter cette même origine aux Redirect URLs. Ajouter `http://localhost:4173` pour le développement. Éviter les domaines de redirection génériques.

## 2. Vercel

Importer ce dossier comme projet Git. `vercel.json` définit le build et le dossier de sortie. Ajouter les variables :

- `SUPABASE_URL` : URL HTTPS du projet Supabase.
- `SUPABASE_PUBLISHABLE_KEY` : clé publique `sb_publishable_…` du projet. Ne jamais utiliser une clé secrète/service_role.

Déployer. Ces deux valeurs sont publiques et intégrées au navigateur ; la confidentialité des données repose sur l’authentification et les politiques RLS. Ne pas désactiver RLS.

## 3. Développement et vérification

Copier `.env.example` vers `.env.local` et renseigner les deux valeurs, puis `npm install` et `npm run dev`. `npm test` vérifie les règles du carnet. `npm run build` prépare le site.

Avant ouverture aux utilisateurs, vérifier avec deux comptes distincts : inscription, email de confirmation, connexion, mot de passe oublié, changement du mot de passe, déconnexion, persistance après rechargement. Vérifier que le compte B ne peut ni lire ni modifier le carnet du compte A, y compris via l’API Supabase. Vérifier une modification concurrente depuis deux appareils : la seconde écriture doit être refusée, sans écraser la première. Les tests de connexion réels nécessitent un projet Supabase configuré.

## 4. Historique existant

L’ancien site Sites reste disponible. Exporter son carnet depuis « Sauvegardes & réglages », puis se connecter au nouveau site Vercel et restaurer ce JSON. L’import remplace le carnet du compte après confirmation. Le navigateur ne transfère pas automatiquement les données entre les deux domaines.

## Synchronisation

Chaque compte possède une ligne JSON versionnée contenant son carnet. Les écritures sont sérialisées et utilisent une révision pour empêcher l’écrasement silencieux entre appareils. En cas de réseau indisponible ou de conflit, les changements restent en mémoire et un avertissement propose l’export ; recharger récupère la version du serveur. Ne pas quitter une page indiquant « Non synchronisé » sans exporter les modifications.

Cette version vise un petit groupe ; « moins de 100 utilisateurs » est une estimation de capacité, pas un quota d’inscription imposé.
