# Vérification mobile — 4 novembre 2026

## Résultat de cette exécution

115 tests navigateur réussis sur les cinq configurations ci-dessous, ainsi que 41 tests unitaires. Les cinq onglets passent les contrôles automatisés de débordement, de cibles tactiles visibles de 44 px minimum et d’accessibilité axe. Les captures produites ont été examinées. Le contrôle JavaScript/catalogue, le build web et la synchronisation Capacitor vers les projets iOS et Android réussissent également ; cette synchronisation n’est pas une compilation native.

## Ce qui est testé

La suite `npm run test:mobile` lance l’application dans de vrais moteurs de navigateur, avec une fenêtre et des interactions tactiles émulées. Elle sert le code courant de `dist/` depuis `127.0.0.1:4187` ; seul le module de compte est remplacé dans un bundle en mémoire par un carnet fictif local. Aucune clé, session ou donnée de production n’est utilisée. Cette substitution est dans `tests/browser/server.mjs`, jamais dans le build de l’application.

| Configuration | Dimensions | Usage |
| --- | --- | --- |
| Chrome / Chromium | 320 × 640 | Petit téléphone |
| Chrome / Chromium | 360 × 780 | Android compact |
| Chrome / Chromium | 390 × 844 | Téléphone courant |
| Chrome / Chromium | 430 × 932 | Grand téléphone |
| WebKit | 390 × 844 | Différences du moteur utilisé par Safari |

Les scénarios réduisent aussi la hauteur à 430 px, passent en paysage 844 × 390, simulent des marges de sécurité de 47/34 px et agrandissent le texte à 150 %. Cela ne simule pas un véritable clavier iOS/Android, ses suggestions ou sa barre d’accessoires système.

Vingt-trois scénarios par configuration, soit 115 tests :

- Les cinq onglets : débordement horizontal, dimensions des commandes visibles et audit axe des règles WCAG 2 A/AA et 2.1 AA automatisables.
- Accueil, routines et textes longs.
- Sélection multiple, recherche, filtres, actions fixes et défilement du panneau.
- Saisie décimale française, commandes +/−, passage charge → répétitions → série suivante dans une fenêtre réduite.
- Suppression et annulation avec conservation des identifiants.
- Repos individuel, ajustement, rechargement, barre de reprise et arrêt.
- Fin de séance incomplète, confirmation, bilan et record calculé.
- Édition du titre, marges de sécurité et navigation.
- Panneau en paysage.
- Valeur invalide, validation bloquée et correction par copie précédente.
- Position de défilement retrouvée après changement d’onglet.
- Texte agrandi à 150 %, sans débordement global.
- Exercices récents dédupliqués, tri par dernière utilisation, recherche et état réel des filtres.
- Catalogue récent vide avec accès à la bibliothèque.
- Sélection visible entre deux recherches, retrait d’un choix et ajout du lot restant.
- Sommaire de séance, progression par exercice et accès à la prochaine série sans modification des données.
- Détails des routines, menu des programmes, désactivation puis réactivation.
- Mise en avant et lancement de la routine suivant la dernière séance effectuée.
- Exercice terminé replié, navigation entre onglets puis réouverture depuis le sommaire, sans altération des séries ni du repos.
- Saisie invalide empêchant le repli, accès à la gestion des séries et ajout d’une nouvelle série.
- Historique sur deux mois, ouverture depuis le titre ou la date de la carte.
- Recherche visible après défilement et retour au premier résultat dans la bibliothèque et le sélecteur.
- Bouton Démarrer de la routine recommandée visible au-dessus de la navigation dès l’arrivée sur le petit écran.

Les captures d’écran sont inspectées visuellement ; elles ne servent pas de références figées de comparaison pixel par pixel. Le rapport Playwright, les traces d’échec et les captures sont dans `artifacts/mobile/` (non versionné). Les tests unitaires restent indépendants.

## Corrections trouvées pendant les essais

- Contraste insuffisant des onglets et des textes secondaires sur fond gris.
- Boutons et champs de moins de 44 px de haut.
- Filtres prenant trop de place avant la liste d’exercices.
- Graphique réduit depuis une largeur de bureau, rendant les graduations illisibles.
- Commande Valider cachée à droite dans une barre défilante.
- Coche de série et bouton de copie considérés comme des champs, faisant apparaître ou persister la barre de saisie au-dessus du repos.
- Événement tactile empêchant le passage aux répétitions dans WebKit.
- Message de validité du navigateur conservé après correction d’une valeur par copie de la série précédente.

## Relancer

```sh
npm install
npx playwright install --with-deps chromium webkit
npm test
npm run test:mobile
npm run check
npm run cap:sync
```

La configuration utilise Chrome s’il est installé sous `/usr/bin/google-chrome`, sinon Chromium fourni par Playwright. `PLAYWRIGHT_CHROMIUM_CHANNEL` permet un choix explicite. Sur cet environnement Ubuntu, trois bibliothèques WebKit manquantes ont été extraites dans le dossier ignoré `artifacts/mobile/webkit-libs/` et copiées dans le cache du navigateur téléchargé, sans installation système. Sur une installation standard, la commande `install --with-deps` prépare les dépendances.

## Limites

Le test des comptes, de la synchronisation réelle et des notifications système ne fait pas partie de cette suite d’interface. WebKit sur Linux n’est pas Safari sur iPhone. Il reste à vérifier sur appareils physiques : clavier réel, VoiceOver/TalkBack, notifications écran verrouillé, retour d’arrière-plan et comportement de la coque Capacitor. Le succès des audits automatiques ne constitue pas une certification d’accessibilité.
