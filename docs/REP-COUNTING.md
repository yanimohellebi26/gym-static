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

## Évaluation à lancer sur RepCount

- **Données.** Partie A de [RepCount](https://svip-lab.github.io/dataset/RepCount_dataset.html), vidéos YouTube avec le début et la fin de chaque cycle. Exercices communs avec l'application : squat, pompes, tractions, développé couché, élévations frontales. Les vidéos ne sont ni versionnées ni redistribuées.
- **Réglage** sur la partie `train` seulement : 216 combinaisons, un seul jeu de paramètres pour tous les exercices.
- **Mesure** sur la partie `test` : erreur absolue moyenne et part de comptes à ±1, au total et par exercice, pour les deux algorithmes sur les mêmes repères.
- **Règle de décision, fixée avant le calcul.** Le gain est net si l'intervalle à 95 % de la différence d'erreur (bootstrap apparié) est entièrement sous zéro et si la part à ±1 ne recule pour aucun exercice. Sinon, l'application garde son algorithme et les chiffres sont publiés quand même.

```sh
npm ci && npm run models
node scripts/pose/extract-landmarks.mjs --annotations RepCount/annotation --videos RepCount/video --out artifacts/repcount --workers 8
node scripts/pose/evaluate-reps.mjs repcount artifacts/repcount
```

Google Chrome est nécessaire pour lire le H.264. La chaîne a été essayée de bout en bout sur trois des clips ci-dessus : 315 images en 58 secondes avec deux processus, sans GPU. L'extraction saute les vidéos déjà traitées. Le rapport est écrit dans `docs/rep-counting-evaluation.json`.

Limite connue : l'extraction échantillonne à 10 images par seconde régulières. Un téléphone lent en analyse moins, ce qui pénaliserait les deux algorithmes.
