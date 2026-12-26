# Comptage des répétitions par pics et creux — mesures du 26 décembre 2026

**La deuxième version remplit les trois conditions fixées avant la mesure. Elle ne sait pourtant pas compter au développé couché.** Sur des vidéos jamais utilisées, le squat est juste à une répétition près dans 92 % des cas, contre 32 % pour l'algorithme de l'application. Au repos, les deux comptent autant de répétitions fantômes (0,11 par extrait de 30 s). Elle est dans l'application depuis le 26 décembre 2026.

La première version avait été refusée : elle ajoutait 0,52 répétition fantôme par extrait de repos, pour un plafond de 0,5. Ses résultats sont gardés plus bas. [Aller à la deuxième version](#deuxième-version--résultats).

## Pourquoi un autre compteur

Le coach actuel (`dist/pose-analysis.js`) compte une répétition quand l'angle franchit deux seuils fixes, par exemple 160° puis 105° au squat, et y reste 160 ms. Ces seuils servent aussi de repères de forme. Un squat un peu moins profond, ou filmé de trois quarts, n'est donc jamais compté.

Le nouveau compteur (`scripts/pose/rep-counter.mjs`) ne regarde que le mouvement :

- un creux, une montée d'au moins la moitié de l'amplitude nominale de l'exercice, puis un retour d'au moins 60 % ; l'amplitude exigée suit ensuite celle de la série ;
- deux répétitions d'amplitude proche ouvrent une série, un geste isolé ne compte pas ;
- les deux côtés du corps sont suivis, et le compte est celui du côté qui en a fait le plus ;
- aucune pompe ni développé couché n'est compté quand la personne est debout ;
- le lissage dépend du temps et non du nombre d'images, et une perte de suivi de moins d'une seconde n'efface rien.

Les repères de forme ne sont pas concernés.

## Première version : résultats sur les vidéos tenues à l'écart

Les deux algorithmes lisent les mêmes repères. Erreur moyenne : écart absolu en répétitions. À ±1 : part des vidéos dont le compte est juste à une répétition près.

### RepCount, partie `test` (YouTube, cadrages très variés)

| Exercice | Vidéos | Erreur moyenne, actuel | Erreur moyenne, nouveau | À ±1, actuel | À ±1, nouveau |
| --- | --- | --- | --- | --- | --- |
| Développé couché | 19 | 10,79 | 7,37 | 21 % | 32 % |
| Élévations frontales | 18 | 7 | 1,83 | 0 % | 61 % |
| Tractions | 19 | 9,95 | 1,63 | 0 % | 68 % |
| Pompes | 16 | 17,25 | 8,13 | 19 % | 44 % |
| Squat | 18 | 7,89 | 1,56 | 28 % | 72 % |
| **Total** | **90** | **10,42** | **4,02** | **13 %** | **56 %** |

Différence d'erreur, intervalle à 95 % : −8,16 à −4,78. Compte exact : 7 % pour l'actuel, 34 % pour le nouveau.

### MM-Fit, huit séances de test (caméra fixe)

| Exercice | Vidéos | Erreur moyenne, actuel | Erreur moyenne, nouveau | À ±1, actuel | À ±1, nouveau |
| --- | --- | --- | --- | --- | --- |
| Squat | 24 | 7,79 | 0,21 | 13 % | 96 % |
| Pompes | 24 | 9,75 | 1,29 | 0 % | 83 % |
| Développé épaules | 21 | 5,14 | 0,43 | 43 % | 95 % |
| Fentes alternées | 24 | 3,13 | 0,63 | 50 % | 88 % |
| Rowing haltères | 24 | 10 | 0,38 | 0 % | 88 % |
| Triceps au-dessus de la tête | 24 | 7,04 | 0,96 | 25 % | 75 % |
| Curls alternés | 22 | 2,34 | 0,02 | 55 % | 100 % |
| Élévations latérales | 21 | 9,52 | 0,14 | 5 % | 100 % |
| **Total** | **184** | **6,87** | **0,52** | **23 %** | **90 %** |

Différence d'erreur, intervalle à 95 % : −7,42 à −5,28. Compte exact : 17 % pour l'actuel, 68 % pour le nouveau.

### Répétitions fantômes au repos, mêmes séances

| Exercice | Extraits de 30 s | Fantômes, actuel | Fantômes, nouveau |
| --- | --- | --- | --- |
| Squat | 14 | 0 | 4 |
| Pompes | 9 | 1 | 2 |
| Développé épaules | 13 | 0 | 4 |
| Fentes alternées | 13 | 0 | 3 |
| Rowing haltères | 17 | 1 | 20 |
| Triceps au-dessus de la tête | 12 | 0 | 12 |
| Élévations latérales | 13 | 0 | 5 |
| Curls alternés | 9 | 0 | 2 |

Au total : 0,02 par extrait pour l'actuel, 0,52 pour le nouveau. L'extrait est analysé avec l'exercice de la série suivante.

### Quand l'algorithme actuel accepte le cadrage

L'application demande une vue de profil pour la plupart des exercices, et l'algorithme actuel refuse de mesurer les autres vues. Or MM-Fit est filmé de face. Ce calcul, ajouté après la mesure et sans effet sur la décision, ne garde que les vidéos dont il accepte le cadrage sur au moins 80 % des images.

| Jeu | Vidéos | Erreur moyenne, actuel | Erreur moyenne, nouveau | À ±1, actuel | À ±1, nouveau |
| --- | --- | --- | --- | --- | --- |
| RepCount | 38 | 11,32 | 2,37 | 18 % | 71 % |
| MM-Fit | 117 | 5,57 | 0,32 | 35 % | 95 % |

### Décision

| Critère fixé avant la mesure | RepCount | MM-Fit |
| --- | --- | --- |
| Différence d'erreur entièrement sous zéro | oui | oui |
| Part à ±1 qui ne recule pour aucun exercice | oui | oui |
| Au plus 0,5 répétition fantôme par 30 s de repos | non mesurable | **non (0,52)** |

## Échecs du nouveau compteur

- **RepCount : 40 vidéos sur 90 à plus d'une répétition d'écart**, dont 29 sous-comptées. Les dix pires ont été regardées sur six images chacune : gros plans et corps coupés (`stu9_52`, 8 comptées sur 57), personnes autour du banc (`stu3_5`, 8 sur 33), montages à plusieurs angles (`stu5_47`, 19 sur 30), scène qui n'est pas un exercice de salle (`stu4_5`, 0 sur 51). `stu7_13` est annotée « développé couché » mais montre un squat ; elle est gardée dans la mesure.
- **Des échecs que le cadrage n'explique pas** : pompes de profil (`stu4_46`, 7 comptées sur 45), tractions de face (`stu9_45`, 26 pour 12).
- **MM-Fit : 18 séries sur 184**, dont 8 sous-comptées. Trois séries de pompes de la séance `w00` tombent à 2, 2 et 5 sur 10 ou 11. Au triceps, les répétitions en trop sont hors de la série : 242 comptées pendant les séries pour 242 attendues, et 23 dans les 5 s d'avant et d'après, quand la personne prend ou repose l'haltère.
- **Au repos**, 32 des 52 fantômes viennent du rowing et du triceps. Sur les neuf extraits les plus touchés, on voit des gestes ordinaires : parler avec les mains, déplacer une chaise, se toucher le visage.
- **Une répétition unique n'est jamais comptée**, et les deux premières s'affichent ensemble.

La liste complète est dans [rep-counting-evaluation.json](rep-counting-evaluation.json).

## Six clips d'origine rejoués

Mêmes repères MediaPipe que la validation du 6 novembre ([POSE-VIDEO-VALIDATION.md](POSE-VIDEO-VALIDATION.md)), relevés dans l'application. Seuls les trois premiers ont un compte total vérifiable, et l'algorithme a été écrit en connaissant leurs défauts : c'est un contrôle, pas une mesure.

| Clip | Compte visuel | Actuel | Nouveau |
| --- | --- | --- | --- |
| Squat au poids du corps | 2 | 0 | 2 |
| Squat barre, de trois quarts arrière | 2 | 0 | 2 |
| Pompes, de trois quarts face | 3 | 0 | 3 |
| Développé couché | au moins 1 (bords du clip non notés) | 1 | **0** |
| Développé épaules | au moins 1 (bords du clip non notés) | 0 | 0 |
| Curls alternés | non noté | 0 | 5 |

Au développé couché, le nouveau compteur fait moins bien : la répétition complète est isolée, donc écartée. La compter tout de suite dès qu'elle atteint l'amplitude nominale a été essayé sur la partie de réglage : les répétitions fantômes passaient de 0,39 à 0,97 par extrait de repos.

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

Le protocole est dans le commit `b2a15f8`, le compteur figé dans `82f7b98`, la mesure sur les parties `test` après. Le réglage a porté sur 469 vidéos RepCount et 310 séries MM-Fit (erreur moyenne 3,52 et 0,62 ; 0,39 répétition fantôme). La partie `valid` de RepCount (80 vidéos) a servi une fois de contrôle avant de figer.

## Deuxième version : protocole, fixé le 26 décembre 2026 avant toute mesure sur des données neuves

La partie `test` ci-dessus a servi à décider de la première version. Elle ne peut plus trancher pour la suivante.

**Ce qui change dans le compteur**, réglé sur les parties `train` seulement :

- la posture est vérifiée à chaque répétition : buste penché au rowing haltère ou barre, coude au-dessus de l'épaule au triceps, poignet au-dessus de l'épaule au développé, poignet qui part du bas au curl ;
- pompes, squats, fentes, tractions, développé couché et élévations frontales sont suivis par l'angle et par la hauteur du corps ou des mains dans l'image ; le compte retenu est la médiane de ces signaux ;
- un grand déplacement avant la série, comme se mettre au sol, ne bloque plus le compte.

**Choix du modèle.** `pose_landmarker_lite` (5,8 Mo, celui de l'application) et `pose_landmarker_full` (9,4 Mo) sont comparés sur `train`. Le compteur et le modèle sont figés dans un commit avant la mesure.

Résultat sur `train` : `full` n'apporte pas de gain net. Sur 469 vidéos RepCount, l'erreur moyenne est de 3,07 contre 2,87 pour `lite` ; sur 183 séries MM-Fit, 0,16 contre 0,18 ; au repos, 0,17 fantôme par extrait contre 0,10. **`lite` est gardé**, et le compteur reste celui du commit `929092a`.

**Données jamais utilisées :**

- **UCFRep**, développé couché et squat au poids du corps (vidéos UCF101, bornes de répétitions annotées par les auteurs d'UCFRep). Aucune licence claire : mesure locale, rien n'est redistribué. Le compte attendu est le nombre de bornes moins une. Le tirage du bootstrap se fait par groupe UCF101, car un groupe montre la même scène ;
- **de nouveaux extraits de repos** de 30 s, pris dans les huit séances MM-Fit de test, hors des extraits déjà mesurés.

**L'application peut changer de compteur** si les trois conditions sont remplies :

1. sur UCFRep, l'intervalle à 95 % de la différence d'erreur avec l'algorithme actuel est entièrement sous zéro ;
2. sur UCFRep, la part à ±1 ne recule pour aucun des deux exercices ;
3. sur les nouveaux repos, au plus 0,5 répétition fantôme par extrait de 30 s.

Les parties `test` et `valid` sont remesurées et publiées comme contrôle, sans compter dans la décision. Limite connue d'avance : UCFRep ne contient ni pompes, ni tractions, ni rowing. Pour ces exercices, aucune série neuve ne confirme le réglage.

## Deuxième version : résultats

### Données jamais utilisées

| UCFRep | Vidéos | Erreur moyenne, actuel | Erreur moyenne, nouveau | À ±1, actuel | À ±1, nouveau |
| --- | --- | --- | --- | --- | --- |
| Squat | 25 | 2,12 | 0,40 | 32 % | 92 % |
| Développé couché | 25 | 2,84 | 2,68 | 0 % | 8 % |
| **Total** | **50** | **2,48** | **1,54** | **16 %** | **50 %** |

Différence d'erreur, intervalle à 95 % : −1,32 à −0,60. Sur 84 nouveaux extraits de repos, les deux algorithmes comptent 9 répétitions fantômes, soit 0,11 par extrait. Pour le nouveau : 5 au squat, 2 au rowing, 2 aux élévations latérales.

| Condition fixée avant la mesure | Résultat |
| --- | --- |
| Différence d'erreur entièrement sous zéro | oui |
| Part à ±1 qui ne recule pour aucun exercice | oui |
| Au plus 0,5 répétition fantôme par 30 s de repos | oui (0,11) |

**Développé couché : 23 vidéos sur 25 à zéro.** Le compteur n'y est pour rien. Le modèle de pose ne trouve personne sur près de la moitié des images, et il prend souvent quelqu'un debout à côté du banc. Les conditions sont remplies parce que l'algorithme actuel ne compte rien non plus. Sur cet exercice, l'application doit demander de compter soi-même.

Les vidéos UCFRep sont courtes (2 à 5 répétitions, image de 320 × 240). Les bornes ont été regardées sur quatre d'entre elles ; dans `BodyWeightSquats_g13`, l'une tombe au bas du squat et le compte attendu est sans doute trop grand de un. La vidéo est gardée.

### Contrôle sur les parties déjà utilisées

Ces chiffres ne décident de rien : les parties `test` et `valid` avaient déjà servi.

| Jeu | Séries | Erreur moyenne, 1re version | Erreur moyenne, 2e version | À ±1, 1re version | À ±1, 2e version |
| --- | --- | --- | --- | --- | --- |
| RepCount `test` | 90 | 4,02 | 2,92 | 56 % | 61 % |
| MM-Fit `test` | 184 | 0,52 | 0,25 | 90 % | 98 % |

Répétitions fantômes sur les 100 extraits de repos de MM-Fit `test` : 0,05 contre 0,52. Sur RepCount `valid`, 63 % des 80 vidéos sont justes à ±1. Dans RepCount `test`, les pompes restent à 50 % et le développé couché à 26 %.

Les détails sont dans [rep-counting-evaluation-2.json](rep-counting-evaluation-2.json) et [rep-counting-evaluation-control-2.json](rep-counting-evaluation-control-2.json).

## Refaire la mesure

L'extraction a tourné sur un serveur, sur processeur seulement. Les vidéos restent hors du dépôt.

```sh
python extract_landmarks.py repcount LLSP pose_landmarker_lite.task artifacts/lm_repcount 24
python extract_landmarks.py mmfit mm-fit videos pose_landmarker_lite.task artifacts/lm_mmfit 12
python extract_landmarks_2.py ucf 4            # et mmfit 1 <i> <i+1> par séance ; dossier ~/serie-pose, modèles lite et full
node scripts/pose/evaluate-reps.mjs reglage artifacts/lm_repcount artifacts/lm_mmfit
node scripts/pose/evaluate-reps.mjs test artifacts/lm_repcount artifacts/lm_mmfit
node scripts/pose/evaluate-reps.mjs neuf artifacts/v2_lite
```

## Limites

- Repères extraits avec MediaPipe 0.10.15 en Python, et non 0.10.14 dans le navigateur. Sur trois clips, l'angle diffère de 0,5 à 2,7° en médiane, et le nouveau compteur donne les mêmes comptes ; l'actuel compte une répétition de plus au squat.
- Analyse à 10 images par seconde. Sur la partie de réglage, l'erreur du nouveau compteur reste proche à 5 images par seconde (3,60 et 0,55), mais les répétitions fantômes montent à 0,58.
- Aucun essai sur un vrai téléphone, ni dans une salle. Les vidéos ne suivent pas les consignes de cadrage de l'application, ce qui pénalise l'algorithme actuel (tableau ci-dessus).
- Sur les huit séances MM-Fit de test, cinq montrent des personnes absentes du réglage et trois des personnes déjà vues, selon la répartition des auteurs.
- Le lissage retarde le contrôle de posture d'environ deux images. Sur les vidéos mesurées, cela ne coûte rien de visible ; un mouvement très brusque pourrait être refusé.
- Deuxième version, sur la partie de réglage et hors développé couché : le compte reste stable de 10 à 3 images par seconde (RepCount 67 % puis 66 % à ±1, MM-Fit 98 % puis 97 %). Il se dégrade à 2 images par seconde et ne vaut plus rien en dessous.
- Trois clips réels rejoués dans l'application avec le vrai modèle donnent le compte visuel : 2 et 2 au squat, 3 aux pompes. Au développé épaules, une répétition isolée n'est toujours pas comptée. Aucun essai sur Safari ni sur un vrai téléphone.
- Onze exercices sont mesurés. Les autres mouvements suivis par le coach ne le sont pas.
