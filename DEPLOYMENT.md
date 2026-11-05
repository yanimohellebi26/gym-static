# Déployer SÉRIE sur Vercel avec Supabase

## Authentification — diagnostic du 5 novembre 2026

- Les journaux Auth montraient des erreurs `email_not_confirmed`, `over_email_send_rate_limit` et `invalid_credentials`. L’ancienne interface masquait ces causes derrière un message d’identifiants incorrects et tentait de connecter immédiatement les nouveaux comptes non confirmés.
- L’URL de retour était encore `http://localhost:3000`. L’utilisateur a corrigé Site URL et Redirect URLs vers `https://gym-static-kohl.vercel.app/`. Les réponses HTTP de Supabase confirment maintenant cette destination, avec et sans `redirect_to`.
- Le nouveau parcours sépare connexion, inscription, confirmation, renvoi du lien et récupération. La récupération survit à un rechargement ; une lecture du carnet qui échoue propose de réessayer. Les mots de passe existants de moins de huit caractères restent utilisables à la connexion ; la création et le changement demandent au moins huit caractères.
- Les tests navigateur d’authentification utilisent le vrai module et le SDK Supabase avec des réponses HTTP isolées. Ils ne prouvent pas la réception réelle d’un email. Les autres tests d’interface conservent leur carnet de test local.
- Validation de cette correction : 80 scénarios Auth réussis sur cinq formats Chrome/WebKit, 115 scénarios d’interface existants réussis, 41 tests métier réussis, contrôle du catalogue, build et synchronisation Capacitor réussis.
- **Point externe restant : vérifier/configurer un SMTP de production, puis tester inscription → email reçu → confirmation → carnet, et récupération → email reçu → nouveau mot de passe avec une boîte contrôlée.** Aucun SMTP ni secret de fournisseur n’est configuré dans ce dépôt. Le connecteur Supabase disponible ne donne pas accès aux réglages Auth/SMTP, et le navigateur distant est indisponible.

La commande `npm run check:auth` contrôle les paramètres publics et les redirections de confirmation/récupération sans créer de compte ni envoyer d’email. On peut passer une autre destination : `npm run check:auth -- https://exemple.fr/`.

## Infrastructure

- Dépôt privé : https://github.com/yanimohellebi26/gym-static (branche `main`).
- Projet Vercel : `gym-static` (`prj_KgMMJ1j2XC6HRylpy751KfHsbARV`).
- Production : https://gym-static-kohl.vercel.app — branche `main`, déploiement Vercel par Git.
- Supabase : `serie`, référence `obpmyeuvjxujhtfjjixj`, organisation `yanimohellebi26's Org`, région Paris (`eu-west-3`), offre gratuite.
- Migration `create_workout_notebooks` appliquée ; RLS activée, quatre politiques, accès anonyme révoqué.
- Variables publiques Supabase renseignées dans Vercel pour Production et Development. Preview n'est pas configuré.
- Isolation de deux utilisateurs et refus des révisions périmées vérifiés en transaction SQL annulée lors de la mise en place.
- Email/password et confirmation d’email activés, inscriptions autorisées.

### Reste à terminer avant ouverture des inscriptions

La redirection de production est corrigée. Pour tester localement les emails, ajouter explicitement `http://localhost:4173/` dans https://supabase.com/dashboard/project/obpmyeuvjxujhtfjjixj/auth/url-configuration.

Configurer le SMTP de production dans https://supabase.com/dashboard/project/obpmyeuvjxujhtfjjixj/auth/smtp : expéditeur validé par le fournisseur, hôte, port, utilisateur et mot de passe SMTP. Saisir les secrets directement dans Supabase, jamais dans le code client ou Git. Le service par défaut est limité aux membres de l’organisation et à un très petit nombre d’emails : https://supabase.com/docs/guides/auth/auth-smtp.

Régler également le minimum serveur à huit caractères dans Authentication. Ne pas désactiver la confirmation d’email pour contourner une panne d’envoi.

Les parcours réels de confirmation et de récupération restent à tester après ces réglages. Les tests SQL et les réponses HTTP simulées ne remplacent pas ces essais de bout en bout.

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

Chaque compte possède une ligne JSON versionnée contenant son carnet. Les écritures sont sérialisées et utilisent une révision pour empêcher l’écrasement silencieux entre appareils. Chaque modification est d’abord enregistrée sur ce téléphone, dans un cache propre au compte. Hors ligne, ce cache permet de reprendre une séance ; la synchronisation reprend au retour du réseau. En cas de conflit, aucune donnée distante n’est écrasée et un avertissement propose d’exporter la copie locale.

Cette version vise un petit groupe ; « moins de 100 utilisateurs » est une estimation de capacité, pas un quota d’inscription imposé.
