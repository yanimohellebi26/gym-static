# Déployer SÉRIE sur Vercel avec Supabase

## Projet Supabase partagé avec MovieCard (14 décembre 2026)

L'offre gratuite de Supabase n'autorise que deux projets actifs par personne. Depuis le 14 décembre 2026, SÉRIE n'a donc plus de projet à elle : elle utilise celui de MovieCard (`ruwbakfbqsixeklqprrb`). L'ancien projet `serie` (`obpmyeuvjxujhtfjjixj`) est en pause. Il reste restaurable depuis le tableau de bord, mais ne sert plus.

- La table `workout_notebooks` et ses règles d'accès sont les mêmes que dans `supabase/schema.sql`. Les carnets existants ont été recopiés.
- Les comptes sont communs aux deux applications : un compte créé sur SÉRIE existe aussi sur MovieCard, et inversement.
- Sur Vercel, `SUPABASE_URL` et `SUPABASE_PUBLISHABLE_KEY` pointent sur le projet MovieCard.
- MovieCard appelle le projet deux fois par jour (Vercel Cron, `/api/keepalive`), pour qu'il ne soit plus mis en pause faute d'activité.

**État au 22 décembre 2026**, relevé avec `npm run check:auth` sur le projet utilisé en production :

| Réglage | État |
| --- | --- |
| Connexion par email, inscriptions, confirmation obligatoire | actives |
| Liens de confirmation et de récupération | renvoient vers `http://localhost:3000/` : à corriger (point 1) |
| Connexion Google | désactivée (point 2) |
| Envoi des emails | non vérifiable de l'extérieur (point 3) |

**Inscriptions fermées dans l'application.** Tant que ces points ne sont pas réglés, l'écran de connexion ne propose ni inscription, ni mot de passe oublié, ni Google. Les comptes existants se connectent toujours. Pour rouvrir, corriger les points ci-dessous, puis ajouter dans Vercel `SIGNUP_ENABLED=true` (inscription, confirmation et mot de passe oublié) et `GOOGLE_SIGNIN_ENABLED=true` (bouton Google), et redéployer : ces variables sont lues au build. Cette fermeture est faite dans l'interface ; l'API de Supabase accepte encore les inscriptions. Le réglage « Allow new users to sign up » les refuse aussi côté serveur, mais il s'appliquerait à MovieCard, qui partage le projet.

Réglages faits sur l'ancien projet et à refaire sur le projet MovieCard, dans le tableau de bord :

1. Authentication → URL Configuration → Redirect URLs : ajouter `https://gym-static-kohl.vercel.app/**` et `com.serie.carnet://auth/callback**`. Garder la Site URL de MovieCard ; SÉRIE envoie toujours sa propre adresse de retour.
2. Authentication → Providers → Google : activer, avec le même client OAuth. Dans Google Cloud, ajouter `https://ruwbakfbqsixeklqprrb.supabase.co/auth/v1/callback` aux URI de redirection de ce client.
3. Authentication → SMTP : reprendre les paramètres Resend de l'ancien projet. Sans SMTP personnalisé, Supabase n'envoie les e-mails de confirmation qu'aux membres de l'équipe.

**Les contrôles et validations datés du 5 novembre 2026 dans la suite de ce document portent sur l'ancien projet.** Ils ne prouvent rien sur le projet actuel. La marche à suivre reste valable en remplaçant la référence de l'ancien projet par celle du nouveau.

## Suppression des données d'un compte

« Supprimer mon carnet en ligne », dans les réglages, efface la ligne de `workout_notebooks` du compte connecté (politique « Delete own notebook ») et la copie de l'appareil. L'utilisateur est ensuite déconnecté.

Le compte (`auth.users`) reste, car il est commun à MovieCard. Sur demande, le supprimer dans Authentication → Users ; `workout_notebooks` suit en cascade. Vérifier d'abord ce que deviennent les données MovieCard de la même personne.

Pour que l'application supprime elle-même le compte, il faudrait créer la fonction suivante dans le SQL Editor, puis l'appeler avec `client.rpc('delete_own_account')`. Elle n'est ni créée ni testée. Elle toucherait aussi MovieCard : la décision revient au propriétaire des deux applications.

```sql
create function public.delete_own_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
```

## Authentification — diagnostic du 5 novembre 2026 (ancien projet)

- Les journaux Auth montraient des erreurs `email_not_confirmed`, `over_email_send_rate_limit` et `invalid_credentials`. L’ancienne interface masquait ces causes derrière un message d’identifiants incorrects et tentait de connecter immédiatement les nouveaux comptes non confirmés.
- L’URL de retour était encore `http://localhost:3000`. L’utilisateur a corrigé Site URL et Redirect URLs vers `https://gym-static-kohl.vercel.app/`. Les réponses HTTP de Supabase confirment maintenant cette destination, avec et sans `redirect_to`.
- Le nouveau parcours sépare connexion, inscription, confirmation, renvoi du lien et récupération. La récupération survit à un rechargement ; une lecture du carnet qui échoue propose de réessayer. Les mots de passe existants de moins de huit caractères restent utilisables à la connexion ; la création et le changement demandent au moins huit caractères.
- Les tests navigateur d’authentification utilisent le vrai module et le SDK Supabase avec des réponses HTTP isolées. Ils ne prouvent pas la réception réelle d’un email. Les autres tests d’interface conservent leur carnet de test local.
- Validation de cette correction : 80 scénarios Auth réussis sur cinq formats Chrome/WebKit, 115 scénarios d’interface existants réussis, 41 tests métier réussis, contrôle du catalogue, build et synchronisation Capacitor réussis.
- **SMTP de production activé le 5 novembre 2026 sur l’ancien projet : Resend remplace le service d’envoi par défaut.** L’inscription, la confirmation, la connexion et la récupération ont été testées sur le site publié avec un compte temporaire. Les deux emails ont le statut `delivered` dans Resend. Voir les paramètres et les limites ci-dessous.

La commande `npm run check:auth` contrôle les paramètres publics et les redirections de confirmation/récupération sans créer de compte ni envoyer d’email. On peut passer une autre destination : `npm run check:auth -- https://exemple.fr/`.

## Connexion et création de compte avec Google

Masqué par défaut (`GOOGLE_SIGNIN_ENABLED`). Une fois activé, le bouton « Continuer avec Google » est présent sur les deux écrans. Supabase crée le compte au premier passage et retrouve son identifiant aux passages suivants. Les rapprochements d’identités avec la même adresse vérifiée restent gérés par Supabase, jamais par une recherche d’email côté navigateur. Aucune portée Gmail n’est demandée.

Le fournisseur Google était activé sur l’ancien projet ; il est désactivé sur le projet actuel. Le bouton vérifie le paramétrage avant de quitter l’application ; il affiche une indisponibilité explicite si le fournisseur est désactivé. L’activation serveur prend effet à la tentative suivante, sans reconstruire le site.

1. Dans [Google Auth Platform](https://console.cloud.google.com/auth/overview), créer ou sélectionner le projet de l’application. Configurer le nom `SÉRIE.`, l’adresse d’assistance et l’audience externe. En mode de test, ajouter les comptes de test ; ouvrir l’audience avant de proposer la connexion à tous.
2. Dans **Clients**, créer un client OAuth de type **Application Web** avec les valeurs suivantes :

| Champ Google | Valeur |
| --- | --- |
| Origines JavaScript autorisées | `https://gym-static-kohl.vercel.app` |
| URI de redirection autorisées | `https://ruwbakfbqsixeklqprrb.supabase.co/auth/v1/callback` |

3. Les seules portées nécessaires sont `openid`, `userinfo.email` et `userinfo.profile`. Le carnet n’utilise pas l’API Gmail, et ne demande aucun accès à la boîte mail.
4. Dans [Supabase → Google](https://supabase.com/dashboard/project/ruwbakfbqsixeklqprrb/auth/providers?provider=Google), activer Google et renseigner le Client ID et le Client Secret issus de ce client Web. Saisir le secret directement dans Supabase ; aucun secret Google ne doit être ajouté au dépôt ou au bundle.
5. Conserver l’URL du site déjà corrigée. Le retour web `https://gym-static-kohl.vercel.app/?auth=google` a été vérifié avec la configuration de l’ancien projet.
6. Pour les versions Capacitor, ajouter `com.serie.carnet://auth/callback**` aux Redirect URLs Supabase. Le suffixe autorise les paramètres de retour ; l’application vérifie strictement le schéma, l’hôte, le chemin, un identifiant de tentative aléatoire et son délai de dix minutes. Les schémas sont déclarés dans les projets Android/iOS. Google s’ouvre via le plugin Browser (Safari/Chrome Custom Tabs), puis la session est validée par Supabase. Les liens d’email restent dirigés vers la version web.
7. Vérifier `npm run check:auth -- --require-google`, puis effectuer un vrai parcours Google avec un compte contrôlé sur le site. Tester aussi l’annulation, la reprise et le retour sur les versions installées avant leur distribution.

Validation du 5 novembre 2026, sur l’ancien projet : `npm run check:auth -- --require-google` réussit. Les quatre parcours connexion/inscription sur Chrome et WebKit, au format mobile 390 × 844, affichent le véritable écran de connexion Google. Supabase répond HTTP 302 avec le bon callback et le bon retour vers l’application ; aucune erreur JavaScript de l’application ni aucun débordement horizontal n’est observé. Rapport local ignoré par Git : `artifacts/mobile/production/google-auth-live.json`.

Les essais automatiques s’arrêtent à l’écran d’identification Google ; ils n’ont pas saisi les identifiants Google ni validé le choix du compte. L’état de publication de l’audience Google Cloud et les retours sur les applications Android/iOS installées restent à vérifier. Les tests HTTP isolés et les tests des événements natifs ne remplacent pas ces essais.

Validation de l’ajout Google : 115 scénarios d’authentification réussis sur cinq formats Chrome/WebKit (dont 35 Google), 115 autres scénarios d’interface réussis, 50 tests unitaires réussis (dont neuf pour Google et les retours natifs). Les déclarations de liens Android/iOS, le build et la synchronisation Capacitor sont également contrôlés.

Références : [Supabase Google](https://supabase.com/docs/guides/auth/social-sign-in/auth-google), [association des identités](https://supabase.com/docs/guides/auth/auth-identity-linking), [retour mobile](https://supabase.com/docs/guides/auth/native-mobile-deep-linking).

## Infrastructure

- Dépôt public : https://github.com/yanimohellebi26/gym-static (branche `main`).
- Projet Vercel : `gym-static` (`prj_KgMMJ1j2XC6HRylpy751KfHsbARV`).
- Production : https://gym-static-kohl.vercel.app — branche `main`, déploiement Vercel par Git.
- Supabase : projet partagé avec MovieCard, référence `ruwbakfbqsixeklqprrb`, offre gratuite. L’ancien projet `serie` (`obpmyeuvjxujhtfjjixj`) est en pause.
- Migration `create_workout_notebooks` appliquée ; RLS activée, quatre politiques, accès anonyme révoqué.
- Variables publiques Supabase renseignées dans Vercel pour Production et Development. Preview n'est pas configuré.
- Isolation de deux utilisateurs et refus des révisions périmées vérifiés en transaction SQL annulée lors de la mise en place.
- Email/password et confirmation d’email activés, inscriptions autorisées.

### Emails d’authentification — Resend (configuré sur l’ancien projet, à reporter)

Brevo avait un expéditeur validé mais son relais transactionnel était désactivé. L’utilisateur a autorisé son remplacement et accepté l’installation Resend dans Vercel. Le service **`serie-auth`** est maintenant provisionné sur l’offre **Free**, en région **Irlande (`eu-west-1`)** : 3 000 emails par mois, 100 par jour, sans moyen de paiement requis au moment de l’installation. Aucune offre payante ni option de dépassement n’a été activée.

- Installation Vercel : `icfg_bCInAoFD52wgSVoh0U59s93c` ; ressource : `ir_UNKhbmzwtvVoFjGU`.
- Domaine d’envoi : `serie.yanimohellebi.tech`, domaine Resend `60c4daf2-8424-43f4-b3c9-6989301d0322`.
- Les enregistrements DNS générés par l’intégration sont vérifiés dans Resend et résolus publiquement. Les autres enregistrements du domaine sont conservés.
- Le suivi des ouvertures et des clics est désactivé pour ces emails d’authentification.
- Clé dédiée **`SERIE Supabase Auth SMTP`**, limitée à `sending_access` sur ce domaine. Sa valeur est enregistrée dans Supabase, jamais dans le dépôt ou le navigateur.
- L’intégration est reliée uniquement à l’environnement Development du projet Vercel pour sa gestion. Supabase envoie lui-même les emails Auth ; aucun secret Resend n’est ajouté au bundle du site.

Configuration appliquée à l’ancien projet le 5 novembre, à reporter dans [Supabase → SMTP](https://supabase.com/dashboard/project/ruwbakfbqsixeklqprrb/auth/smtp) du projet actuel :

| Champ Supabase SMTP | Valeur |
| --- | --- |
| Enable custom SMTP | Activé |
| Sender name | `SÉRIE.` |
| Sender email address | `connexion@serie.yanimohellebi.tech` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | Clé Resend dédiée, valeur confidentielle stockée dans Supabase |
| Minimum interval per user | `60` secondes |

Application avec Supabase CLI `3.0.0`, sur le projet explicitement ciblé `obpmyeuvjxujhtfjjixj`. La prévisualisation et la relecture confirment que seuls les sept paramètres SMTP ont changé. La confirmation d’email reste obligatoire et les URL de retour sont conservées. Les autres réglages Auth, base et stockage sont identiques à leur état précédent.

Validation réelle autorisée par l’utilisateur : douze contrôles réussis, dont inscription sans session prématurée, lien de confirmation jusqu’au carnet, connexion/rechargement sur Chrome et WebKit mobiles, récupération depuis une session vierge, rechargement du formulaire, nouveau mot de passe accepté, ancien refusé, déconnexion et révocation des sessions. Deux emails seulement ont été envoyés ; Resend confirme `delivered` pour chacun. Ce statut confirme l’acceptation par le serveur destinataire, pas le placement dans la boîte principale plutôt que les indésirables. Le compte temporaire et ses sessions ont été nettoyés après les essais.

La première exécution de l’automate a nécessité une reprise après un délai de navigation ; les vérifications restantes ont été réalisées avec le même compte, sans nouvel email. Rapport local ignoré par Git : `artifacts/mobile/production/resend-auth-e2e.json`.

Pour une future modification SMTP, utiliser une configuration CLI minimale et vérifier `supabase config diff` avant `config push --remote=ruwbakfbqsixeklqprrb`. Les secrets restent dans l’environnement du processus ou les réglages du fournisseur. Pour tester localement les emails, autoriser explicitement `http://localhost:4173/` dans les URL de retour Supabase.

Références : [Resend avec Supabase SMTP](https://resend.com/docs/send-with-supabase-smtp), [offres Resend](https://resend.com/pricing), [installation Vercel](https://resend.com/docs/guides/vercel-marketplace-integration).

## 1. Supabase

Créer un projet Supabase, puis exécuter `supabase/schema.sql` dans SQL Editor. Les politiques RLS isolent chaque carnet par l’identifiant du compte connecté. Les mots de passe sont gérés par Supabase Auth, jamais stockés dans notre table.

Dans Authentication, activer Email/password et la confirmation d’email. Configurer un fournisseur SMTP de production pour les confirmations et les réinitialisations (le service email de développement Supabase est limité). Régler la longueur minimale du mot de passe à 8 caractères ou plus.

Dans URL Configuration, définir Site URL sur l’URL finale Vercel et ajouter cette même origine aux Redirect URLs. Ajouter `http://localhost:4173` pour le développement. Éviter les domaines de redirection génériques.

## 2. Vercel

Importer ce dossier comme projet Git. `vercel.json` définit le build et le dossier de sortie. Ajouter les variables :

- `SUPABASE_URL` : URL HTTPS du projet Supabase.
- `SUPABASE_PUBLISHABLE_KEY` : clé publique `sb_publishable_…` du projet. Ne jamais utiliser une clé secrète/service_role.

Pour le scanner, ajouter `VERTEX_API_KEY` et, si besoin, les réglages décrits dans [docs/SCANNER.md](docs/SCANNER.md). Cette clé est secrète et reste côté serveur.

Déployer. Les deux valeurs Supabase sont publiques et intégrées au navigateur ; la confidentialité des données repose sur l’authentification et les politiques RLS. Ne pas désactiver RLS.

## 3. Développement et vérification

Copier `.env.example` vers `.env.local` et renseigner les deux valeurs, puis `npm install` et `npm run dev`. `npm test` vérifie les règles du carnet. `npm run build` prépare le site.

Avant ouverture aux utilisateurs, vérifier avec deux comptes distincts : inscription, email de confirmation, connexion, mot de passe oublié, changement du mot de passe, déconnexion, persistance après rechargement. Vérifier que le compte B ne peut ni lire ni modifier le carnet du compte A, y compris via l’API Supabase. Vérifier une modification concurrente depuis deux appareils : la seconde écriture doit être refusée, sans écraser la première. Les tests de connexion réels nécessitent un projet Supabase configuré.

## 4. Historique existant

L’ancien site Sites reste disponible. Exporter son carnet depuis « Sauvegardes & réglages », puis se connecter au nouveau site Vercel et restaurer ce JSON. L’import remplace le carnet du compte après confirmation. Le navigateur ne transfère pas automatiquement les données entre les deux domaines.

## Synchronisation

Chaque compte possède une ligne JSON versionnée contenant son carnet. Les écritures sont sérialisées et utilisent une révision pour empêcher l’écrasement silencieux entre appareils. Chaque modification est d’abord enregistrée sur ce téléphone, dans un cache propre au compte. Hors ligne, ce cache permet de reprendre une séance ; la synchronisation reprend au retour du réseau. En cas de conflit, aucune donnée distante n’est écrasée et un avertissement propose d’exporter la copie locale.

Cette version vise un petit groupe ; « moins de 100 utilisateurs » est une estimation de capacité, pas un quota d’inscription imposé.
