# Comptage des répétitions par pics et creux — état au 22 décembre 2026

**L'application n'utilise pas ce compteur.** Il remplacera l'actuel seulement si l'évaluation sur RepCount, qui reste à lancer, montre un gain net. D'ici là, le comptage du coach reste « non fiable ».

## Pourquoi

Le coach actuel (`dist/pose-analysis.js`) compte une répétition quand l'angle franchit deux seuils fixes, par exemple 160° puis 105° au squat, et y reste 160 ms. Ces seuils servent aussi de repères de forme. Un squat un peu moins profond, ou filmé de trois quarts, n'est donc jamais compté.

Le nouveau compteur (`scripts/pose/rep-counter.mjs`) ne regarde que le mouvement : un creux, une montée d'au moins 35°, puis un retour d'au moins 60 % de l'amplitude. L'amplitude exigée s'adapte à celle des répétitions précédentes. Le lissage dépend du temps et non du nombre d'images, et une perte de suivi de moins d'une seconde ne remet pas la série à zéro. Les repères de forme ne sont pas concernés.

## Six clips d'origine rejoués

Mêmes repères MediaPipe que la validation du 6 novembre ([POSE-VIDEO-VALIDATION.md](POSE-VIDEO-VALIDATION.md)), réglages par défaut, sans ajustement sur ces clips.

| Clip | Compte visuel | Actuel | Pics et creux |
| --- | --- | --- | --- |
| Squat au poids du corps | 2 | 0 | 2 |
| Squat barre, de trois quarts arrière | 2 | 0 | 2 |
| Pompes, de trois quarts face | 3 | 0 | 3 |
| Développé couché | au moins 1 (bords du clip non notés) | 1 | 3 |
| Développé épaules | au moins 1 (bords du clip non notés) | 0 | 2 |
| Curls alternés | non noté | 0 | 7 |

Seuls les trois premiers clips ont un compte total vérifiable, et l'algorithme a été écrit en connaissant leurs défauts. **Ce tableau est un essai, pas une mesure de fiabilité.** Au développé couché, les 3 répétitions comptées incluent peut-être des mouvements coupés au bord du clip.

## Protocole, fixé le 26 décembre 2026 avant toute mesure sur les parties de test

- **RepCount, partie A** ([page officielle](https://svip-lab.github.io/dataset/RepCount_dataset.html), code d'accès publié par les auteurs). Vidéos YouTube, cadrages très variés. Aucune licence n'est indiquée sur la page : usage local pour la mesure, rien n'est redistribué ni versionné. Exercices communs : squat, pompes, tractions, développé couché, élévations frontales. Répartition des auteurs.
- **MM-Fit** ([vidéos sur Zenodo](https://zenodo.org/records/7672767), CC BY 4.0). Séances filmées par une caméra fixe, comme avec un téléphone posé. Huit exercices communs. Chaque série est rejouée avec jusqu'à 5 s avant et après, et 30 s sont prises au milieu de chaque long repos pour compter les répétitions fantômes. Répartition par séance des auteurs ; leurs séances de validation rejoignent le réglage. MM-Fit compte les curls alternés des deux bras ensemble, l'application ceux d'un bras : le compte attendu est divisé par deux (convention fixée sur la partie de réglage).
- **Réglage** sur les parties `train` seulement, avec un seul jeu de paramètres pour tous les exercices.
- **Mesure** une fois les paramètres figés, sur les parties `test` : erreur absolue moyenne et part de comptes à ±1, au total et par exercice, pour les deux algorithmes sur les mêmes repères.
- **Le gain est net** si, sur chacun des deux jeux :
  1. l'intervalle à 95 % de la différence d'erreur (bootstrap apparié, par séance pour MM-Fit) est entièrement sous zéro ;
  2. la part à ±1 ne recule pour aucun exercice ;
  3. le nouveau compteur ajoute au plus 0,5 répétition fantôme par extrait de 30 s de repos.

  Sinon, l'application garde son algorithme et les chiffres sont publiés quand même.
