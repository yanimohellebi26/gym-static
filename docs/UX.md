# SÉRIE — refonte de l’expérience d’entraînement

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
