# SÉRIE. — Ton carnet de salle

Site statique en français pour enregistrer les séances de musculation sur un appareil. Interface sombre adaptée au téléphone, 30 exercices illustrés, séries et répétitions, poids, minuteur de repos, historique et progression.

## Démarrer

Node.js 22 suffit, sans dépendance à installer.

```sh
npm run dev
```

Ouvrir http://localhost:4173. Les fichiers publiables se trouvent dans `dist/` ; ils peuvent être servis par tout hébergement statique. Le site utilise des modules JavaScript et doit être servi en HTTP(S), plutôt qu’ouvert en `file://`.

## Utilisation et données

- Commencer une séance, sélectionner les exercices, puis saisir la charge et les répétitions. Cocher une série l’ajoute aux résultats ; le repos démarre automatiquement si activé.
- Les haltères sont notés en kg **par haltère**. Pour le poids du corps, noter 0 kg, ou la charge supplémentaire. Les virgules décimales sont acceptées.
- Les séances terminées peuvent être consultées, modifiées et dupliquées. Une copie conserve les valeurs mais aucune série n’est cochée.
- La progression utilise les séries réalisées, avec la charge maximale de chaque séance et ses répétitions. À charge égale, la série avec le plus de répétitions est retenue. Pour un exercice sans charge ajoutée, le graphique affiche les répétitions.
- Les données sont conservées sous `serie.workouts.v1` dans le stockage local du navigateur. Elles sont propres à l’origine du site : la prévisualisation et le site publié ont des carnets séparés.
- Dans « Sauvegardes & réglages », exporter régulièrement un JSON. L’import vérifie le format, montre un aperçu et demande confirmation avant de remplacer le carnet. Un stockage corrompu n’est jamais écrasé automatiquement.
- Les vidéos sont des liens externes, ouverts à la demande. Les images et les polices sont locales. Le site n’inclut aucun service de synchronisation ni suivi analytique.

## Vérifier

```sh
npm test
npm run check
```

Tests : calculs de progression, séries réalisées, duplication, minuteur après arrière-plan, sauvegardes et imports invalides. Le contrôle statique vérifie les 30 fiches, leurs 60 JPEG, les liens, les références locales et le manifeste Sites.

Pour revérifier les sources et reconstruire le catalogue (connexion requise) :

```sh
node scripts/prepare-catalog.mjs
```

Sources et licences dans `dist/assets/media-credits.txt`, licences des polices dans `dist/assets/fonts/`. Les 60 images ont été inspectées visuellement ; les 30 guides ont été vérifiés par statut HTTP, titre et présence d’un lecteur vidéo.

## Publication

Le manifeste `.openai/hosting.json` identifie le Site et le dossier `dist/`. La publication utilise le workflow Sites : source exacte commitée et poussée, archive statique, version sauvegardée puis déployée. Les sauvegardes personnelles et l’historique restent dans les navigateurs et ne sont pas publiés avec les fichiers.
