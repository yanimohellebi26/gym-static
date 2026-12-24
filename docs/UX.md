# SÉRIE — refonte de l’expérience d’entraînement

## Le carnet et la fonte (24 décembre 2026)

Cette section remplace les choix d’apparence décrits plus bas (fond blanc, actions bleues, format téléphone uniquement). Les parcours et les règles du carnet n’ont pas changé.

- **Une seule plaque sombre par écran.** Sur l’accueil, elle porte la prochaine séance et ses charges ; pendant la séance, la série à faire. Les chiffres occupent toute la largeur disponible, les boutons − et + font au moins 56 × 72 px et « Série faite » 64 px de haut. Au repos, le décompte prend la place des chiffres sans changer la hauteur de la plaque.
- **La charge est dessinée.** `dist/charge.js` répartit les disques d’un côté d’une barre de 20 kg, aux couleurs des disques de compétition. Une charge impossible à monter affiche son reste au lieu d’être arrondie. Haltères et piles de plaques ont leur propre dessin ; ailleurs, une règle graduée montre la charge et le record, ou les répétitions à poids du corps.
- **La couleur vient de la salle.** Fond lie-de-vin sourd, repris du mur des photos du catalogue ; textes et boutons à la craie ; plaques presque noires. Les couleurs franches (rouge 25, bleu 20, jaune 15, vert 10) sont réservées aux disques, donc aux charges. Un seul accent clair, couleur bois, marque les records et le jour.
- **Les photos servent partout** : vignettes de la prochaine séance, planche de chaque séance du programme, grille du catalogue, grandes photos de la fiche. Au survol, la photo de départ laisse voir la position d’arrivée.
- **Chaque écran a une forme propre.** Programmes : le programme suivi en colonnes, avec les charges ; les autres en barres dont chaque disque est un exercice. Historique : calendrier et lignes de carnet, records signalés. Progression : le record sur sa barre, la courbe, puis tous les exercices. Fin de séance : les disques glissent sur la barre, seule animation un peu longue, coupée par « réduire les animations ».
- **Une police, Archivo**, élargie pour les titres et les chiffres, normale pour le texte.
- **Trois mises en page.** Jusqu’à 699 px : une colonne et la navigation en bas. De 700 à 1023 px : la même, avec la plaque sur deux colonnes. À partir de 1024 px : menu en haut, séance au centre, progression de l’exercice et semaine à droite. À toutes les tailles, la barre de repos est fixée au-dessus du menu et n’apparaît que si la plaque est sortie de l’écran. Sur téléphone, « Série faite » suit directement les chiffres et le dessin passe dessous.

« Lisible à deux mètres » est l’intention qui a fixé la taille des chiffres ; aucune mesure de lisibilité n’a été faite sur un vrai téléphone en salle.

## Références consultées

Recherches sur les pages officielles et fiches publiques, sans reproduction des marques ni des captures dans l’application :

- [Hevy](https://www.hevyapp.com/features/track-workouts/) : saisie par série, comparaison avec la dernière séance, repos automatique. La capture publique de la saisie a également été examinée.
- [FitHero](https://fithero.app/) : accès direct au carnet, historique de l’exercice et progression lisible.
- [Technogym](https://invite.technogym.com/) : entraînement guidé et accès aux programmes.
- [Planfit](https://planfit.ai/en/about) : parcours structuré autour d’un programme et démonstrations.
- [Gym WP](https://gymwp.app/) : séparation séance, bibliothèque et progression, actions rapides entre deux séries.
- [Gym : Carnet de Musculation](https://play.google.com/store/apps/details?hl=fr&id=gymworkout.gym.gymlog.gymtrainer) : fiche publique de l’application citée.
- [VGFIT](https://vgfit.com/home) : éditeur de Fitness & Bodybuilding, référence probable pour « Fitness & Musculation ».

## Choix appliqués

La seconde version suit les écrans fonctionnels de Hevy et FitHero : fond blanc, typographie système, actions bleues, séries validées vertes. Les captures publiques des routines, de la séance active et des listes FitHero ont été examinées.

- Entraînement : bouton de séance libre, scanner, routines avec aperçu des exercices, séries et bouton Démarrer. Pas de bannière promotionnelle ni de statistiques sur cet écran.
- Le programme actif fournit les routines. Sans programme actif, le PPL de la bibliothèque est explicitement présenté comme « Routines de départ ». Les programmes personnels restent disponibles en dessous.
- Une fiche de routine permet de consulter tous ses exercices avant de démarrer.
- Bibliothèque : liste de mouvements avec petite illustration, groupe, matériel et bouton d’ajout ; recherche et filtres conservés.
- Séance : bouton Terminer fixe en haut, durée calculée depuis le début de séance, répétitions et séries réalisées ; comparaison précédente / kg / reps et validation en vert. Le DOM des champs est conservé lors de la validation.
- Historique : semaine du lundi au dimanche et séances terminées. Progression : records et courbe par exercice.
- La mention « À suivre » repose sur le nom de la dernière routine réalisée. Une séance renommée n’est pas reconnue par cette heuristique.
- Mobile : navigation basse, fiches en panneaux, zones de sécurité et minuteur au-dessus de la navigation.
- La feuille `dist/styles.css` remplace complètement les anciens styles. L’ancienne couche `experience.css` a été retirée.
- Authentification, stockage du compte, import/export et API conservés. Aucune migration de données.

## Vérification

`npm test` couvre les règles du carnet, les limites de semaine, la sélection de routine, les vues vides et les interactions de validation. Les tests de présentation exécutent les fonctions réelles avec un document minimal et une sauvegarde simulée ; ils ne se connectent pas au compte.

`npm run check` contrôle le JavaScript, le catalogue et les ressources ; `npm run build` produit l’application dans `build/`. Les styles et métadonnées de l’application installée utilisent le thème clair.

Le navigateur d’automatisation était indisponible pendant cette refonte. Restent à vérifier visuellement sur appareil : largeurs 320, 390 et 768 px, clavier numérique ouvert, minuteur avec navigation basse, panneaux longs, puis le parcours connecté jusqu’à la sauvegarde réelle. Ces vérifications ne sont pas couvertes par les tests simulés.

## Cible téléphone uniquement (abandonnée le 24 décembre 2026)

Le téléphone est le seul format produit. Sur un écran plus large, on affiche la même interface dans une surface de 520 px maximum : aucune navigation latérale ni variante de tableau de bord. Navigation basse et minuteur restent accessibles. Les champs utilisent au moins 16 px pour éviter le zoom automatique de saisie sur iOS, et les boutons de séance et filtres ont une hauteur minimale de 44 px. Le viewport demande le redimensionnement du contenu à l’ouverture du clavier sur les navigateurs compatibles. Validation réelle du clavier et des zones de sécurité toujours à effectuer sur iOS et Android.

## Usage pendant une séance

Les exercices ajoutés reprennent les dernières séries réalisées. Le sélecteur permet une sélection multiple ; « Ajouter » valide le lot. Les commandes de suppression de séries sont derrière le menu « … » puis « Modifier les séries », avec une annulation pendant dix secondes pour les séries et exercices retirés. Le clavier masque la navigation et le repos ; la barre de saisie suit la zone visible.

Le carnet est enregistré localement par projet et compte avant synchronisation. Le retour du réseau et une relance périodique reprennent les écritures. Une révision distante différente bloque l'écrasement et conserve la copie locale exportable. La première connexion exige le réseau ; la reprise hors ligne utilise la session et le carnet déjà présents sur cet appareil. Une déconnexion ne supprime pas les brouillons locaux non synchronisés.

Les alertes de repos écran verrouillé utilisent Capacitor Local Notifications, avec autorisation explicite via le bouton d'information du minuteur. Le navigateur ne garantit pas cette alerte. Les autorisations et économies d'énergie du système peuvent retarder les notifications natives.

Validation : tests de code et build exécutés. À vérifier sur appareils iOS/Android : clavier ouvert, bascule en arrière-plan, fin de repos écran verrouillé, fermeture et réouverture en mode avion, puis retour réseau. Aucun test physique ni compilation native signée effectué dans cette session.


## Itération mobile du 4 novembre 2026

Les pages officielles ont été consultées à nouveau, ainsi que les captures publiques de [la séance Hevy](https://www.hevyapp.com/features/track-workouts/) et [la saisie FitHero](https://fithero.app/). Ces références ont été examinées comme documentation et captures ; les applications n’ont pas été installées ni testées. La présentation de [Planfit](https://planfit.ai/en) et la [fiche éditeur Technogym](https://apps.apple.com/us/app/technogym-training-gym-app/id976506047) ont servi à comparer les parcours guidés.

| Observation | Application dans SÉRIE |
| --- | --- |
| Hevy garde les commandes secondaires dans un menu et le repos près du mouvement. | Menu « … » par exercice, actions dans un panneau bas, déplacements Monter/Descendre, repos individuel mémorisé. |
| FitHero rapproche la saisie des performances antérieures. | Historique des cinq dernières séances accessible depuis la fiche, sans changer d’onglet ni perdre la saisie. |
| Les captures privilégient la lecture des nombres. | En-tête réduit, cinq colonnes stables, comparaison précédente sans bordure pointillée, validation séparée de la suppression. |
| Une séance doit rester facile à retrouver. | Barre « Reprendre » dans les autres onglets, durée visible, position de défilement conservée par onglet. Le minuteur apparaît seulement lorsqu’un repos existe. |
| La fin de séance est une étape à part entière. | Choix explicite si des séries restent non réalisées, bilan durée/exercices/séries, records calculés uniquement par rapport aux performances antérieures. |

Les réglages de repos par exercice sont conservés dans le carnet et les exports. Un choix explicite, y compris « Sans repos », prime sur le défaut global. Un repos déjà lancé garde sa durée lors d’un changement de préférence. Le bouton Démarrer du panneau permet un repos manuel.

Les vibrations utilisent désormais le [module Haptics de Capacitor](https://capacitorjs.com/docs/apis/haptics). Le [module App](https://capacitorjs.com/docs/apis/app) traite le bouton Retour Android : clavier, panneau, retour à l’onglet séance, puis réduction de l’application. À la reprise, le minuteur est recalculé. Les invitations d’installation PWA ne s’affichent pas dans l’application native. Le glissement horizontal global entre onglets a été retiré ; la fermeture gestuelle d’un panneau est limitée à son en-tête. Les animations respectent le réglage de réduction des mouvements.

Validation de cette itération : 39 tests réussis, contrôle du catalogue et du JavaScript, build web et synchronisation des trois modules Capacitor vers iOS/Android. Les nouveaux tests couvrent les préférences et leur export, le bilan et les records, les limites de réordonnancement, le retour à la séance, les échecs de sauvegarde, les vibrations et le cycle de vie simulés. Le navigateur de test est indisponible. Aucune validation visuelle sur écran réel, compilation native signée, ni publication réalisée.

Prochaines améliorations proposées :

1. Favoris dans le sélecteur ; les exercices récents sont désormais disponibles.
2. Séries d’échauffement et supersets, avec transitions adaptées entre exercices.
3. Thème sombre automatique, avec vérification des contrastes et des démonstrations.
4. Affichage persistant de la séance sur l’écran verrouillé, au-delà de la notification ponctuelle déjà présente. Cela nécessite une intégration spécifique à chaque plateforme.

## Revue visuelle et tests de navigation mobile

Une nouvelle revue a comparé les captures publiques de [routines Hevy](https://www.hevyapp.com/features/track-workouts/) et de [graphiques FitHero](https://fithero.app/) au rendu local. Les routines affichent maintenant un aperçu compact ; le nom et la date de séance s’éditent dans un panneau. La recherche reste en tête du sélecteur, les filtres se déplient à la demande, et le bouton d’ajout indique la sélection. La barre de saisie ne défile plus horizontalement. Les graphiques sont dimensionnés pour le téléphone et les performances détaillées forment une liste. Les contrastes et les commandes tactiles ont été corrigés après mesure.

Le navigateur intégré reste indisponible, mais une suite locale isolée permet désormais de tester Chrome et WebKit et d’inspecter leurs captures. Le [rapport de méthode et les limites](MOBILE-QA.md) détaillent les configurations, les scénarios et les défauts corrigés. Les contrôles physiques restent distincts de cette validation par émulation.

## Hiérarchie des routines et raccourcis de séance

L’accueil met en avant la prochaine routine du programme actif, puis présente les autres en lignes compactes. Le programme affiche une liste de séances ; toucher une séance ouvre ses exercices. Personnalisation, partage et désactivation restent accessibles dans le menu du programme.

La bibliothèque et le sélecteur proposent les vingt derniers exercices distincts réellement effectués, dans l’ordre de dernière utilisation. Aucune activité n’est inventée pour un carnet vide. Le sélecteur ouvre les récents par défaut si certains ne sont pas encore dans la séance. La recherche parcourt tout le catalogue en conservant les filtres de muscles et de matériel ; l’onglet Tous reflète cette portée. Effacer la recherche retrouve la sélection précédente. Choisir un onglet efface le texte de recherche pour appliquer cet onglet sans ambiguïté. Les exercices choisis restent visibles dans le pied du panneau, avec retrait individuel avant ajout.

Le bouton Séance en cours ouvre un sommaire des exercices avec leurs séries réalisées. Il permet de retrouver un exercice ou la prochaine série, sans modifier de valeur ni ouvrir le clavier. Le compteur principal reste dans les statistiques ; sa répétition dans l’en-tête a été retirée. Le sommaire et les nouveaux parcours font partie de la suite navigateur décrite dans le rapport mobile.

## Surfaces et gestes de l’application

Cartes, boutons, miniatures et panneaux partagent des rayons et des espacements cohérents. Les couleurs de lancement PWA et Capacitor suivent le fond de l’application. L’en-tête de l’accueil réunit le nom du programme et les commandes de routines : le bouton de la prochaine séance reste entièrement visible sur le format 320 × 640 testé.

Chaque exercice forme une carte avec son compteur de séries. Une fois toutes ses séries réalisées, la commande Replier masque le tableau ; Afficher, le sommaire ou Modifier les séries le rouvrent. Ce choix est conservé pendant la navigation entre onglets, sans être enregistré dans le carnet. Un rechargement déplie les exercices. Replier ne modifie ni les charges, ni les validations, ni le repos. Une saisie invalide empêche de masquer le tableau qui contient l’erreur.

La recherche reste en tête des listes pendant le défilement. Changer la recherche ou ses filtres ramène aux premiers résultats, tandis qu’une simple sélection conserve la position. Sur une fenêtre de 540 px de hauteur ou moins, les commandes défilent normalement pour laisser de la place à la liste, notamment en paysage et avec une hauteur réduite par le clavier.

L’historique regroupe les séances par mois. Toute la carte, y compris son titre et sa date, ouvre la même séance ; le parcours ne dépend plus d’une petite flèche. Les données affichées sont toujours issues du carnet, sans activité ajoutée pour remplir un écran.
