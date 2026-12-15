# Coach mouvement

**État après essai sur six vraies vidéos : comptage et corrections encore insuffisamment fiables.** Voir [les résultats détaillés](POSE-VIDEO-VALIDATION.md). Les tests de chargement/interface ci-dessous ne constituent pas une validation de précision sur des personnes en mouvement.

Depuis la fiche d’un exercice, ouvrir **Coach mouvement**. Depuis une séance, ouvrir le menu de l’exercice puis **Coach avec caméra** pour pouvoir reporter les répétitions dans la prochaine série non cochée.

Choisir **Activer la caméra** ou **Importer une vidéo**. Le cadrage demandé dépend du mouvement : profil pour un squat ou un curl, face pour un développé épaules ou une élévation latérale. Les articulations nécessaires doivent être visibles et suffisamment proches. Sur un exercice alterné, le compteur suit le même côté pendant le cycle.

Le modèle MediaPipe et son moteur sont livrés avec le build. Le premier chargement demande une connexion ; le service worker les conserve ensuite. Les images de la caméra et les vidéos importées sont traitées sur l’appareil et ne sont pas envoyées à un serveur. Un appareil sans GPU compatible utilise le repli CPU. Les mesures sont limitées à environ 12 images par seconde.

## Ce qui est mesuré

Les angles utilisent les proportions réelles de la vidéo et un filtrage temporel. Le comptage nécessite un cadrage stable, une position initiale, une excursion jusqu’au repère du mouvement et un retour. Une articulation masquée, un changement de côté ou une coupure de suivi annule le cycle en cours. Le total déjà détecté reste conservé. Le haut du bras des curls/extensions, l’alignement global des pompes et la symétrie des mouvements de face ont des repères spécifiques, avec un délai avant d’afficher une correction.

Il n’y a plus de pourcentage de « qualité posture ». Une caméra seule ne certifie ni la technique, ni la position de la colonne, ni la sécurité d’une charge. Les seuils d’angle sont des repères généraux non validés pour chaque morphologie.

Le profil automatique est défini explicitement dans `dist/pose-analysis.js` pour 26 des 30 exercices essentiels, ainsi que des variantes nommées. **Crunch, mollets debout, écarté haltères et oiseau** restent en guide visuel. Les autres mouvements sans profil explicite, y compris les exercices personnalisés, montrent leur propre guide sans comptage ou correction inventés. Aucun profil n’est déduit du seul groupe musculaire.

Ces profils sont configurés, mais leur précision n’est pas validée. L’essai réel a montré des répétitions manquées même lorsque les articulations étaient détectées.

## Cycle de vie

- Arrêter, fermer, changer de caméra ou quitter la page libère les pistes vidéo, le modèle et l’URL temporaire. Passer l’application en arrière-plan arrête la caméra.
- Les imports se lisent une fois. Déplacer la tête de lecture remet le compteur à zéro ; une boucle vidéo ne peut pas multiplier les répétitions.
- Le modèle est préparé sur une première image en pause avant la lecture, afin de ne pas perdre les premières secondes pendant son initialisation.
- Les refus d’autorisation, fichiers illisibles et échecs du modèle affichent une erreur avec un bouton de reprise.
- Reporter un résultat exige au moins une répétition détectée et une série non terminée. Le report conserve la charge et les autres séries ; l’utilisateur coche ensuite sa série lui-même.

## Vérification

`npm test` vérifie notamment les cycles complets/incomplets, le bruit, les angles portrait/paysage, les inversions flexion/extension, les coupures et les mouvements non pris en charge.

`npx playwright test tests/browser/pose-coach.spec.mjs` teste l’interface, les permissions, le repli GPU → CPU, le miroir, le report dans une série, l’arrêt des pistes, les imports et les erreurs dans Chrome et WebKit. Les scénarios déterministes utilisent un faux flux caméra et des points de pose contrôlés. Le scénario « real bundled model » charge réellement le moteur JS, son WASM et le modèle local, puis détecte la personne d’une photo du catalogue envoyée dans un flux de test. Cette vérification ne remplace pas un essai physique sur plusieurs téléphones et personnes en mouvement.

`tests/browser/fixtures/pose-clip.webm` est un clip muet de huit secondes généré à partir de `dist/assets/exercises/curl-barre-start.jpg` pour vérifier la lecture et le déplacement dans une vidéo. La source Free Exercise DB et sa licence sont dans `dist/assets/media-credits.txt`.

### Validation du 6 novembre 2026

- 58 tests unitaires réussis ; JavaScript, catalogue et empreinte du modèle contrôlés.
- 78 scénarios navigateur réussis : coach, séance et catalogue sur Chrome 320/390 px et WebKit 390 px. Captures de l’interface et du véritable squelette détecté examinées.
- Deux vérifications supplémentaires réussies : chargement du véritable modèle après rechargement hors ligne, sur Chrome et WebKit.
- Build web et synchronisation des assets Capacitor Android/iOS réussis. Les projets natifs n’ont pas été compilés ni essayés sur un téléphone physique dans cette vérification.
- Modifications locales, sans publication en production.
