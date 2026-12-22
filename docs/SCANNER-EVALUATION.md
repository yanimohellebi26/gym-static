# Évaluation du scanner de machine — 22 décembre 2026

Le scanner envoie une photo et le catalogue d'exercices à un modèle Gemini. Il reçoit le nom de la machine et des exercices, que l'application rapproche de son catalogue. Cette évaluation mesure trois choses : la machine est-elle bien nommée, les exercices proposés existent-ils dans le catalogue, et les photos hors sujet sont-elles refusées ?

Elle fait suite à un défaut corrigé le même jour : l'index du catalogue était coupé à 35 000 caractères et excluait les haltères. Le modèle ne voyait qu'environ 370 exercices sur 646.

## Résultats

Modèle `gemini-3.5-flash`, température 0,2, 126 photos, un appel par photo et par variante (378 appels). Intervalles de confiance de Wilson à 95 %.

| Mesure | Index complet (actuel) | Ancien index tronqué | Sans catalogue |
| --- | --- | --- | --- |
| Machine correcte (106 photos) | 96 — **91 %** [83 – 95] | 96 — 91 % [83 – 95] | 96 — 91 % [83 – 95] |
| dont étiquettes Free Exercise DB (44) | 42 — 95 % [85 – 99] | 42 — 95 % [85 – 99] | 41 — 93 % [82 – 98] |
| dont Commons et Flickr (62) | 54 — 87 % [77 – 93] | 54 — 87 % [77 – 93] | 55 — 89 % [78 – 94] |
| Photos hors sujet refusées (20) | 20 — **100 %** [84 – 100] | 20 — 100 % [84 – 100] | 20 — 100 % [84 – 100] |
| Identifiants d'exercice réels, réponse brute | 270 / 376 — **72 %** [67 – 76] | 250 / 380 — 66 % [61 – 70] | 40 / 363 — 11 % [8 – 15] |
| Exercices affichés issus du catalogue | 275 / 357 — 77 % [72 – 81] | 278 / 363 — 77 % [72 – 81] | 196 / 358 — 55 % [50 – 60] |
| Exercice de la photo proposé (44) | 40 — **91 %** [79 – 96] | 34 — 77 % [63 – 87] | 20 — 45 % [32 – 60] |
| Jetons par appel, en moyenne | 23 272 | 15 087 | 4 724 |

Ce que l'on peut en dire :

- **Le catalogue n'aide pas à reconnaître la machine.** Le modèle la nomme aussi bien sans lui.
- **Il sert à rattacher la réponse à l'application.** Sans catalogue, l'exercice montré sur la photo n'est retrouvé que dans 45 % des cas, contre 91 % avec l'index complet.
- **Le gain de la correction (77 % → 91 %) va dans le bon sens, mais l'échantillon est petit** : six photos d'écart sur 44, et les intervalles se recouvrent.
- **Environ un exercice affiché sur quatre (23 %) ne vient pas du catalogue.** Ce sont surtout des variantes (unilatéral, prise différente) que le prompt autorise. L'application les propose comme exercices personnalisés, sans photo de démonstration.

## Méthode

- **Photos.** 44 photos de [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (The Unlicense), 62 photos de machines et 20 photos hors sujet venant de Wikimedia Commons, Flickr et WordPress Photos, sous licences libres. Source, auteur et licence de chacune : [`scripts/scanner/dataset.json`](../scripts/scanner/dataset.json). Les photos ne sont pas redistribuées ici.
- **Étiquettes.** Celles de Free Exercise DB viennent de la source. Les 82 autres ont été posées par Claude, à partir du titre et de l'examen de l'image ; **aucun coach ni aucune personne ne les a relues**.
- **Notation.** Automatique, avec des termes acceptés par type de machine, fixés avant les appels et non modifiés ensuite (`NAMES` dans [`evaluate.mjs`](../scripts/scanner/evaluate.mjs)). Seul le nom de la machine est noté, pas la justesse des conseils.
- **Requête.** Le prompt, le schéma et le rapprochement avec le catalogue sont ceux de l'application (`buildGeminiRequest` et `matchRecognizedExercises`).

## Erreurs avec l'index complet

| Photo | Étiquette | Réponse | Commentaire |
| --- | --- | --- | --- |
| p007 | presse à cuisses | Hack Squat Machine | erreur du modèle ; les deux machines se ressemblent |
| p014, p015 | machine à écartés | Bowflex XTL (multifonction) | étiquette tirée du titre ; la réponse est défendable |
| p025, p026 | banc à lombaires | appareil abdominal Balance Power, banc à sissy squat | étiquette incertaine : le même appareil reçoit deux noms |
| p047, p048 | développé assis extérieur | Outdoor Chest and Back Press Machine | réponse juste, refusée par la règle de notation |
| p049 | développé assis | Pec Deck / Butterfly | erreur probable ; cadrage serré |
| p094 | machine à biceps | Pec Deck / Butterfly | erreur du modèle |
| p095 | pupitre à biceps | Bicep Curl Machine | réponse proche, refusée par la règle de notation |

Le score n'a pas été corrigé pour ces cas. Réponses complètes par photo : [`scanner-evaluation.json`](scanner-evaluation.json).

## Limites

- La production utilise `gemini-2.5-flash` par défaut. Ce modèle n'est pas accessible avec la clé utilisée ici : **ses résultats ne sont pas mesurés**.
- Les photos de Free Exercise DB sont publiques et anciennes. Le modèle a pu les voir à l'entraînement, ce qui peut gonfler son score.
- Beaucoup de types de machines n'ont qu'une ou deux photos : aucun taux par machine n'est fiable.
- Les 20 photos hors sujet sont faciles (rues, cuisines, objets). Le refus de cas limites, comme un appareil de rééducation, n'est pas testé.
- Un seul appel par photo : la variabilité du modèle n'est pas mesurée.

## Reproduire

Placer les photos dans `artifacts/scanner-eval/` aux chemins `file` de `dataset.json`, renseigner `VERTEX_API_KEY` dans `.env`, puis :

```sh
node --env-file=.env scripts/scanner/evaluate.mjs complet
node --env-file=.env scripts/scanner/evaluate.mjs tronque
node --env-file=.env scripts/scanner/evaluate.mjs sans-catalogue
node scripts/scanner/evaluate.mjs rapport
```
