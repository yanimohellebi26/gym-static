import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const upstream = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main';
const group = ['Pectoraux', 'Dos', 'Jambes', 'Épaules', 'Bras', 'Compléments'];

const videoPaths = {
  tractions: 'pull-up',
  'elevations-frontales': 'alternate-standing-dumbbell-front-raise.html',
  'oiseau-halteres': 'dumbbell-reverse-fly.html',
  'curl-alterne': 'twisting-standing-dumbbell-curl.html',
  'curl-marteau': 'standing-hammer-curl.html',
  'souleve-terre-roumain': 'romanian-deadlift',
  'hip-thrust': 'barbell-hip-thrust',
  'mollets-debout': 'standing-machine-calf-raise',
  crunch: 'ab-crunch',
  'releve-jambes': 'lying-bench-leg-raise.html',
};

const youtubeIds = {
  'developpe-couche-barre': 'ukDEXCXJxdM',
  'developpe-couche-halteres': '1V3vpcaxRYQ',
  'developpe-incline-halteres': '8fXfwG4ftaQ',
  'ecarte-halteres': 'rk8YayRoTRQ',
  pompes: 'I9fsqKE5XHo',
  'tirage-vertical': 'bNmvKpJSWKM',
  'tirage-horizontal': 'qD1WZ5pSuvk',
  'rowing-barre': 'qXrTDQG1oUQ',
  'rowing-haltere': 'dFzUjzfih7k',
  tractions: 'p40iUjf02j0',
  'squat-barre': 'dW3zj79xfrc',
  'presse-cuisses': 'nDh_BlnLCGc',
  'fentes-halteres': 'mJilHWIBWO8',
  'leg-extension': 'uM86QE59Tgc',
  'leg-curl-couche': 'yjWAuFOjhuY',
  'developpe-epaules-halteres': 'k6tzKisR3NY',
  'developpe-militaire': 'KP1sYz2VICk',
  'elevations-laterales': 'Kl3LEzQ5Zqs',
  'elevations-frontales': 'h9xfpTrAvkE',
  'oiseau-halteres': 'KoRDmXocJII',
  'curl-barre': '54x2WF1_Suc',
  'curl-alterne': 'MKWBV29S6c0',
  'curl-marteau': 'BRVDS6HVR9Q',
  'triceps-corde': 'NvZKjiZ8NYc',
  'triceps-couche': 'K3mFeNz4e3w',
  'souleve-terre-roumain': '5zmlnbWb-g4',
  'hip-thrust': 'KFnKL7qSzVs',
  'mollets-debout': 'fZYTVO9-Ggk',
  crunch: 'eeJ_CYqSoT4',
  'releve-jambes': 'F_LzTqKaClI',
};

const imageLabels = {
  'developpe-couche-barre': ['Bras tendus', 'Barre vers la poitrine'],
  'developpe-couche-halteres': ['Position basse', 'Bras tendus'],
  'developpe-incline-halteres': ['Position basse', 'Bras tendus'],
  'ecarte-halteres': ['Bras réunis', 'Bras écartés'],
  pompes: ['Bras tendus', 'Poitrine près du sol'],
  'tirage-vertical': ['Bras allongés', 'Barre devant la poitrine'],
  'tirage-horizontal': ['Bras allongés', 'Poignée vers le ventre'],
  'rowing-barre': ['Bras allongés', 'Barre vers le buste'],
  'rowing-haltere': ['Bras allongé', 'Coude vers l’arrière'],
  tractions: ['Position suspendue', 'Position haute'],
  'squat-barre': ['Position debout', 'Position basse'],
  'presse-cuisses': ['Jambes allongées', 'Jambes fléchies'],
  'fentes-halteres': ['Pas vers l’avant', 'Jambes fléchies'],
  'leg-extension': ['Genoux fléchis', 'Jambes allongées'],
  'leg-curl-couche': ['Jambes allongées', 'Genoux fléchies'],
  'developpe-epaules-halteres': ['Haltères aux épaules', 'Bras tendus'],
  'developpe-militaire': ['Barre aux épaules', 'Barre au-dessus de la tête'],
  'elevations-laterales': ['Bras près du corps', 'Bras levés sur les côtés'],
  'elevations-frontales': ['Bras près des cuisses', 'Un bras levé devant soi'],
  'oiseau-halteres': ['Bras sous le buste', 'Bras ouverts sur les côtés'],
  'curl-barre': ['Bras allongés', 'Coudes fléchis'],
  'curl-alterne': ['Bras droit fléchi', 'Bras gauche fléchi'],
  'curl-marteau': ['Bras allongés', 'Coudes fléchis'],
  'triceps-corde': ['Coudes fléchis', 'Bras tendus'],
  'triceps-couche': ['Bras tendus', 'Coudes fléchis'],
  'souleve-terre-roumain': ['Hanches en arrière', 'Position debout'],
  'hip-thrust': ['Bassin abaissé', 'Bassin relevé'],
  'mollets-debout': ['Talons abaissés', 'Talons relevés'],
  crunch: ['Dos en appui', 'Épaules décollées'],
  'releve-jambes': ['Jambes abaissées', 'Jambes relevées'],
};

const definitions = [
  ['developpe-couche-barre', 'Développé couché barre', 'Barbell_Bench_Press_-_Medium_Grip', 0, 'Barre', 'total', 'barbell-bench-press',
    ['Pectoraux', 'Triceps', 'Épaules'],
    ['Allonge-toi sur le banc, pieds au sol, et tiens la barre au-dessus de la poitrine.', 'Descends la barre progressivement vers le milieu de la poitrine, en gardant les avant-bras sous la barre.', 'Repousse la barre pour revenir bras tendus, puis recommence avec contrôle.'],
    'Garde les épaules en appui sur le banc et les poignets dans le prolongement des avant-bras.'],
  ['developpe-couche-halteres', 'Développé couché haltères', 'Dumbbell_Bench_Press', 0, 'Haltères', 'per-dumbbell', 'dumbbell-bench-press',
    ['Pectoraux', 'Triceps', 'Épaules'],
    ['Allonge-toi sur le banc avec un haltère de chaque côté de la poitrine, pieds au sol.', 'Pousse les deux haltères vers le haut, en gardant les poignets au-dessus des coudes.', 'Redescends lentement jusqu’à retrouver une amplitude confortable au niveau de la poitrine.'],
    'Saisis la charge d’un seul haltère ; conserve la même convention à chaque séance.'],
  ['developpe-incline-halteres', 'Développé incliné haltères', 'Incline_Dumbbell_Press', 0, 'Haltères', 'per-dumbbell', 'incline-dumbbell-bench-press',
    ['Pectoraux', 'Épaules', 'Triceps'],
    ['Installe-toi contre le dossier incliné, un haltère près de chaque épaule et les pieds au sol.', 'Pousse les haltères au-dessus du haut de la poitrine en gardant le dos en appui.', 'Reviens lentement à la position de départ, sans laisser tomber les coudes.'],
    'Garde l’inclinaison du banc identique pour comparer tes séances.'],
  ['ecarte-halteres', 'Écarté haltères', 'Dumbbell_Flyes', 0, 'Haltères', 'per-dumbbell', 'dumbbell-flys',
    ['Pectoraux'],
    ['Allonge-toi sur un banc plat, haltères au-dessus de la poitrine, paumes face à face.', 'Ouvre les bras sur les côtés en conservant une légère flexion des coudes.', 'Ramène les haltères au-dessus de toi en suivant le même arc de cercle.'],
    'Garde l’angle des coudes presque constant et arrête la descente dans une amplitude confortable.'],
  ['pompes', 'Pompes', 'Pushups', 0, 'Poids du corps', 'bodyweight', 'push-up',
    ['Pectoraux', 'Triceps', 'Épaules'],
    ['Prends appui sur les mains et les pointes de pieds, avec le corps aligné.', 'Fléchis les coudes pour approcher la poitrine du sol sans laisser le bassin s’affaisser.', 'Repousse le sol pour revenir à la position haute en gardant le corps gainé.'],
    'Fais monter et descendre le buste et le bassin ensemble.'],
  ['tirage-vertical', 'Tirage vertical', 'Wide-Grip_Lat_Pulldown', 1, 'Poulie', 'total', 'lat-pull-down',
    ['Grand dorsal', 'Biceps', 'Haut du dos'],
    ['Assieds-toi, cuisses maintenues sous les coussins, et prends la barre plus large que les épaules.', 'Tire la barre devant toi vers le haut de la poitrine en guidant les coudes vers le bas.', 'Laisse la barre remonter progressivement en gardant le buste stable.'],
    'La barre passe devant le visage ; évite de transformer le mouvement en balancement du buste.'],
  ['tirage-horizontal', 'Tirage horizontal', 'Seated_Cable_Rows', 1, 'Poulie', 'total', 'seated-row',
    ['Haut du dos', 'Grand dorsal', 'Biceps'],
    ['Assieds-toi face à la poulie basse, pieds en appui et genoux légèrement fléchis.', 'Tire la poignée vers le ventre en ramenant les coudes près du corps.', 'Tends de nouveau les bras lentement tout en gardant le buste droit.'],
    'Garde les épaules loin des oreilles et limite les allers-retours du torse.'],
  ['rowing-barre', 'Rowing barre', 'Bent_Over_Barbell_Row', 1, 'Barre', 'total', 'bent-over-barbell-row',
    ['Haut du dos', 'Grand dorsal', 'Biceps'],
    ['Tiens la barre paumes vers toi, fléchis légèrement les genoux et incline le buste depuis les hanches.', 'Garde le dos stable et tire la barre vers le bas du buste.', 'Redescends la barre sous contrôle jusqu’à tendre les bras.'],
    'Conserve la même inclinaison du buste pendant toute la série.'],
  ['rowing-haltere', 'Rowing haltère à un bras', 'One-Arm_Dumbbell_Row', 1, 'Haltères', 'per-dumbbell', 'one-arm-dumbbell-row',
    ['Haut du dos', 'Grand dorsal', 'Biceps'],
    ['Pose une main et le genou du même côté sur le banc ; l’autre main tient l’haltère.', 'Ramène l’haltère près de la hanche en faisant passer le coude le long du buste.', 'Redescends le bras avec contrôle, puis réalise le même mouvement de l’autre côté.'],
    'Note les répétitions par côté et garde le bassin face au sol.'],
  ['tractions', 'Tractions en pronation', 'Pullups', 1, 'Poids du corps', 'bodyweight', 'pull-up',
    ['Grand dorsal', 'Biceps', 'Haut du dos'],
    ['Suspends-toi à la barre, paumes dirigées vers l’avant et prise un peu plus large que les épaules.', 'Tire les coudes vers le bas pour faire monter le buste vers la barre.', 'Redescends lentement jusqu’à retrouver les bras allongés.'],
    'Évite de prendre de l’élan avec les jambes ; conserve une descente maîtrisée.'],
  ['squat-barre', 'Squat barre', 'Barbell_Squat', 2, 'Barre', 'total', 'squat',
    ['Quadriceps', 'Fessiers', 'Ischio-jambiers'],
    ['Place la barre sur le haut du dos, puis prends une position stable, pieds environ à largeur d’épaules.', 'Fléchis les hanches et les genoux en gardant les pieds en appui et le buste solide.', 'Pousse dans le sol pour te relever et retrouver la position debout.'],
    'Les genoux suivent la direction des pieds ; choisis une profondeur que tu contrôles.'],
  ['presse-cuisses', 'Presse à cuisses', 'Leg_Press', 2, 'Machine', 'total', '45-degree-leg-press',
    ['Quadriceps', 'Fessiers', 'Ischio-jambiers'],
    ['Installe-toi dos et bassin en appui, pieds sur le plateau à largeur d’épaules.', 'Déverrouille la machine et fléchis les jambes en gardant le bassin contre le dossier.', 'Repousse le plateau sans claquer les genoux, puis replace les sécurités en fin de série.'],
    'Conserve toute la plante des pieds sur le plateau.'],
  ['fentes-halteres', 'Fentes haltères', 'Dumbbell_Lunges', 2, 'Haltères', 'per-dumbbell', 'dumbbell-lunge',
    ['Quadriceps', 'Fessiers', 'Ischio-jambiers'],
    ['Tiens un haltère dans chaque main, bras le long du corps, et fais un pas vers l’avant.', 'Fléchis les deux jambes en descendant le genou arrière vers le sol.', 'Pousse dans le pied avant pour revenir debout, puis effectue l’autre côté.'],
    'Compte les répétitions par jambe et garde un écart latéral suffisant pour l’équilibre.'],
  ['leg-extension', 'Leg extension', 'Leg_Extensions', 2, 'Machine', 'total', 'leg-extension',
    ['Quadriceps'],
    ['Assieds-toi contre le dossier, genoux au niveau de l’axe de la machine et rouleau au-dessus des chevilles.', 'Tends progressivement les jambes en gardant les cuisses et le bassin sur le siège.', 'Redescends la charge lentement jusqu’à la position de départ.'],
    'Utilise les poignées pour stabiliser le buste, sans soulever les hanches.'],
  ['leg-curl-couche', 'Leg curl couché', 'Lying_Leg_Curls', 2, 'Machine', 'total', 'leg-curl',
    ['Ischio-jambiers'],
    ['Allonge-toi sur la machine, ventre contre le banc et rouleau au-dessus de l’arrière des chevilles.', 'Ramène les talons vers les fessiers en fléchissant les genoux.', 'Redescends lentement les pieds tout en gardant les hanches en appui.'],
    'Garde le bassin sur le coussin pendant toute la répétition.'],
  ['developpe-epaules-halteres', 'Développé épaules haltères', 'Dumbbell_Shoulder_Press', 3, 'Haltères', 'per-dumbbell', 'seated-dumbbell-press',
    ['Épaules', 'Triceps'],
    ['Assieds-toi contre un dossier, pieds au sol, avec les haltères au niveau des épaules.', 'Pousse les haltères au-dessus de la tête en gardant les poignets au-dessus des coudes.', 'Redescends de façon régulière jusqu’à la position initiale.'],
    'Garde le dos en appui et évite d’accentuer la cambrure pour finir la répétition.'],
  ['developpe-militaire', 'Développé militaire', 'Standing_Military_Press', 3, 'Barre', 'total', 'military-press',
    ['Épaules', 'Triceps'],
    ['Debout, tiens la barre devant le haut de la poitrine, mains légèrement plus larges que les épaules.', 'Pousse la barre au-dessus de la tête en gardant le tronc stable.', 'Ramène lentement la barre devant les épaules pour recommencer.'],
    'Garde les jambes stables et ne donne pas d’impulsion avec les genoux.'],
  ['elevations-laterales', 'Élévations latérales', 'Side_Lateral_Raise', 3, 'Haltères', 'per-dumbbell', 'dumbbell-lateral-raise',
    ['Épaules'],
    ['Debout, tiens les haltères de chaque côté du corps, coudes légèrement fléchis.', 'Lève les bras sur les côtés jusqu’à environ la hauteur des épaules.', 'Redescends doucement les haltères près des cuisses.'],
    'Garde le buste immobile et évite de hausser les épaules.'],
  ['elevations-frontales', 'Élévations frontales alternées', 'Front_Dumbbell_Raise', 3, 'Haltères', 'per-dumbbell', 'alternating-dumbbell-front-raise',
    ['Épaules'],
    ['Tiens les haltères devant les cuisses, paumes vers le corps et coudes légèrement fléchis.', 'Lève un bras devant toi jusqu’à environ la hauteur de l’épaule.', 'Redescends lentement, puis répète le mouvement avec l’autre bras.'],
    'Note les répétitions par bras et garde le bassin immobile.'],
  ['oiseau-halteres', 'Oiseau assis', 'Seated_Bent-Over_Rear_Delt_Raise', 3, 'Haltères', 'per-dumbbell', 'seated-bent-over-dumbbell-reverse-fly',
    ['Arrière des épaules', 'Haut du dos'],
    ['Assieds-toi au bord d’un banc et incline le buste vers l’avant, haltères sous les jambes.', 'Écarte les bras sur les côtés en conservant une légère flexion des coudes.', 'Ramène lentement les haltères sous le buste sans te redresser.'],
    'Garde le cou dans le prolongement du dos et évite de balancer le torse.'],
  ['curl-barre', 'Curl barre', 'Barbell_Curl', 4, 'Barre', 'total', 'standing-barbell-curl',
    ['Biceps', 'Avant-bras'],
    ['Debout, tiens la barre paumes vers l’avant, bras près du corps.', 'Fléchis les coudes pour amener la barre vers les épaules.', 'Redescends lentement jusqu’à retrouver les bras allongés.'],
    'Garde les coudes près du buste sans donner d’élan avec le dos.'],
  ['curl-alterne', 'Curl alterné haltères', 'Dumbbell_Alternate_Bicep_Curl', 4, 'Haltères', 'per-dumbbell', 'standing-alternate-dumbbell-curl',
    ['Biceps', 'Avant-bras'],
    ['Debout, tiens les haltères près des cuisses, paumes face au corps.', 'Monte un haltère en tournant progressivement la paume vers le haut.', 'Redescends sous contrôle, puis recommence avec l’autre bras.'],
    'Compte les répétitions par bras et conserve les coudes près du buste.'],
  ['curl-marteau', 'Curl marteau', 'Hammer_Curls', 4, 'Haltères', 'per-dumbbell', 'hammer-curl',
    ['Biceps', 'Avant-bras'],
    ['Tiens les haltères le long du corps, paumes face à face.', 'Fléchis les coudes pour monter les haltères en conservant cette prise neutre.', 'Redescends les haltères lentement près des cuisses.'],
    'Les pouces restent dirigés vers le haut ; garde les poignets droits.'],
  ['triceps-corde', 'Extension triceps corde', 'Triceps_Pushdown_-_Rope_Attachment', 4, 'Poulie', 'total', 'rope-tricep-extension',
    ['Triceps'],
    ['Face à la poulie haute, saisis la corde et place les coudes près du buste.', 'Tends les avant-bras vers le bas en amenant les extrémités de la corde près des cuisses.', 'Laisse remonter la corde lentement sans déplacer les coudes.'],
    'Garde les épaules stables et évite de pousser avec tout le poids du corps.'],
  ['triceps-couche', 'Extension triceps couché', 'Lying_Triceps_Press', 4, 'Barre', 'total', 'lying-tricep-extension',
    ['Triceps'],
    ['Allonge-toi sur un banc plat et tiens une barre EZ au-dessus de la poitrine.', 'Fléchis les coudes pour rapprocher doucement la barre du front, sans le toucher.', 'Tends les avant-bras pour remonter la barre à la position initiale.'],
    'Garde le haut des bras stable et choisis une charge que tu maîtrises à la descente.'],
  ['souleve-terre-roumain', 'Soulevé de terre roumain', 'Romanian_Deadlift', 5, 'Barre', 'total', 'romanian-deadlift',
    ['Ischio-jambiers', 'Fessiers', 'Bas du dos'],
    ['Debout, tiens la barre près des cuisses avec les genoux légèrement fléchis.', 'Recule les hanches pour descendre la barre près des jambes tout en gardant le dos stable.', 'Ramène les hanches vers l’avant pour retrouver la position debout.'],
    'Descends seulement tant que tu gardes le contrôle du dos ; le mouvement vient des hanches.'],
  ['hip-thrust', 'Hip thrust barre', 'Barbell_Hip_Thrust', 5, 'Barre', 'total', 'barbell-hip-thrust',
    ['Fessiers', 'Ischio-jambiers'],
    ['Place le haut du dos contre un banc stable, pieds au sol, avec une barre protégée au pli des hanches.', 'Pousse dans les pieds pour monter le bassin jusqu’à aligner le buste et les cuisses.', 'Redescends le bassin sous contrôle en gardant le haut du dos en appui.'],
    'Termine en contractant les fessiers, sans chercher à cambrer davantage.'],
  ['mollets-debout', 'Mollets debout à la machine', 'Standing_Calf_Raises', 5, 'Machine', 'total', 'standing-machine-calf-raise',
    ['Mollets'],
    ['Place les épaules sous les coussins et l’avant des pieds sur la plateforme, talons libres.', 'Monte les talons en poussant sur l’avant des pieds, jambes stables.', 'Redescends les talons lentement dans une amplitude confortable.'],
    'Marque le haut du mouvement et évite de rebondir en bas.'],
  ['crunch', 'Crunch', 'Crunches', 5, 'Poids du corps', 'bodyweight', 'crunch',
    ['Abdominaux'],
    ['Allonge-toi sur le dos, genoux fléchis et pieds au sol, mains légères près des tempes.', 'Enroule le haut du buste pour décoller les épaules en contractant les abdominaux.', 'Repose progressivement le haut du dos sans prendre d’élan.'],
    'Le mouvement reste court : les mains accompagnent la tête sans tirer sur la nuque.'],
  ['releve-jambes', 'Relevé de jambes sur banc', 'Flat_Bench_Lying_Leg_Raise', 5, 'Poids du corps', 'bodyweight', 'lying-leg-raise',
    ['Abdominaux', 'Fléchisseurs de hanche'],
    ['Allonge-toi sur un banc, mains en appui sur les côtés et jambes dans son prolongement.', 'Monte les jambes vers la verticale en gardant une légère flexion des genoux.', 'Redescends lentement aussi loin que tu peux en gardant le bas du dos stable.'],
    'Évite de lancer les jambes et limite la descente si le dos se creuse.'],
];

const exactNames = {
  'Ab Crunch Machine': 'Crunch à la machine',
  'Ab Roller': 'Roue abdominale (Ab Roller)',
  'Arnold Dumbbell Press': 'Développé Arnold haltères',
  'Assisted Dip': 'Dips assistés à la machine',
  'Assisted Parallel Close-Grip Pull-Up': 'Tractions prise serrée assistées à la machine',
  'Assisted Pull-Up': 'Tractions assistées à la machine',
  'Barbell Deadlift': 'Soulevé de terre barre',
  'Barbell Full Squat': 'Squat complet barre',
  'Barbell Glute Bridge': 'Pont fessier barre (Glute Bridge)',
  'Barbell Hack Squat': 'Hack Squat barre',
  'Barbell Incline Bench Press - Medium Grip': 'Développé incliné barre',
  'Barbell Lunge': 'Fentes avant barre',
  'Barbell Shrug': 'Shrug barre (Haussement d’épaules)',
  'Bent Over Two-Dumbbell Row': 'Rowing deux haltères buste penché',
  'Bicycling, Stationary': 'Vélo stationnaire',
  'Butterfly': 'Butterfly / Pec Deck (Écarté machine)',
  'Cable Chest Press': 'Développé pectoraux à la poulie',
  'Cable Crossover': 'Écarté poulie vis-à-vis (Cable Crossover)',
  'Cable Crunch': 'Crunch à la poulie haute',
  'Cable Hammer Curls - Rope Attachment': 'Curl marteau à la poulie (corde)',
  'Cable Internal Rotation': 'Rotation interne épaule à la poulie',
  'Cable Iron Cross': 'Croix de fer aux poulies',
  'Cable Judo Flip': 'Rotation abdos poulie (Judo Flip)',
  'Cable Lying Triceps Extension': 'Extension triceps couché à la poulie',
  'Cable One Arm Tricep Extension': 'Extension triceps unilatérale à la poulie',
  'Cable Preacher Curl': 'Curl pupitre à la poulie',
  'Cable Rear Delt Fly': 'Oiseau à la poulie (Arrière d’épaule)',
  'Cable Rope Overhead Triceps Extension': 'Extension triceps corde au-dessus de la tête',
  'Cable Rope Rear-Delt Rows': 'Tirage corde arrière d’épaules (Face Pull)',
  'Cable Russian Twists': 'Russian Twist à la poulie',
  'Cable Seated Crunch': 'Crunch assis à la poulie',
  'Cable Seated Lateral Raise': 'Élévations latérales assis à la poulie',
  'Cable Shrugs': 'Shrug à la poulie basse',
  'Cable Wrist Curl': 'Flexion des poignets à la poulie',
  'Calf-Machine Shoulder Shrug': 'Shrug épaules à la machine à mollets',
  'Calf Press': 'Extension mollets à la presse',
  'Calf Press On The Leg Press Machine': 'Mollets à la presse à cuisses',
  'Chin-Up': 'Tractions en supination (Chin-Up)',
  'Clean and Jerk': 'Épaulé-jeté (Clean & Jerk)',
  'Close-Grip Barbell Bench Press': 'Développé couché prise serrée',
  'Close-Grip EZ Bar Curl': 'Curl barre EZ prise serrée',
  'Close-Grip Front Lat Pulldown': 'Tirage vertical prise serrée',
  'Concentration Curls': 'Curl concentré haltère',
  'Cross Body Hammer Curl': 'Curl marteau croisé haltères',
  'Decline Barbell Bench Press': 'Développé décliné barre',
  'Decline Crunch': 'Crunch sur banc décliné',
  'Decline Dumbbell Bench Press': 'Développé décliné haltères',
  'Decline Dumbbell Flyes': 'Écarté décliné haltères',
  'Decline EZ Bar Triceps Extension': 'Extension triceps barre EZ sur banc décliné',
  'Decline Push-Up': 'Pompes déclinées (pieds surélevés)',
  'Decline Smith Press': 'Développé décliné à la Smith Machine',
  'Dip Machine': 'Dips assis à la machine',
  'Dips - Chest Version': 'Dips (ciblage pectoraux)',
  'Dips - Triceps Version': 'Dips (ciblage triceps)',
  'Donkey Calf Raises': 'Mollets Donkey (Donkey Calf Raise)',
  'Dumbbell Bicep Curl': 'Curl biceps haltères',
  'Dumbbell Incline Row': 'Rowing haltères sur banc incliné',
  'Dumbbell One-Arm Shoulder Press': 'Développé épaules haltère à un bras',
  'DumbbellOne-Arm Triceps Extension': 'Extension triceps haltère à un bras',
  'Dumbbell Rear Lunge': 'Fentes arrière haltères',
  'Dumbbell Shrug': 'Shrug haltères (Trapèzes)',
  'Dumbbell Squat': 'Squat avec haltères',
  'Dumbbell Step Ups': 'Montées sur banc avec haltères (Step-ups)',
  'Dumbbell Tricep Extension -Pronated Grip': 'Extension triceps haltères',
  'Elevated Back Lunge': 'Fentes arrière pied avant surélevé',
  'Elliptical Trainer': 'Vélo elliptique',
  'EZ-Bar Curl': 'Curl barre EZ',
  'EZ-Bar Skullcrusher': 'Barre au front (Skullcrusher barre EZ)',
  'Face Pull': 'Face Pull à la poulie haute',
  'Flat Bench Cable Flyes': 'Écarté couché à la poulie basse',
  'Flat Bench Leg Pull-In': 'Ramener de genoux sur banc',
  'Front Barbell Squat': 'Front Squat (Squat barre devant)',
  'Front Cable Raise': 'Élévations frontales à la poulie',
  'Front Incline Dumbbell Raise': 'Élévations frontales haltères sur banc incliné',
  'Front Leg Raises': 'Relevé de jambe tendue debout',
  'Front Plate Raise': 'Élévation frontale avec disque',
  'Glute Ham Raise': 'Glute Ham Raise (Banc ischios-fessiers)',
  'Glute Kickback': 'Kickback fessiers',
  'Goblet Squat': 'Goblet Squat (Squat haltère/kettlebell)',
  'Good Morning': 'Good Morning barre',
  'Hack Squat': 'Hack Squat à la machine',
  'Hammer Grip Incline DB Bench Press': 'Développé incliné haltères prise neutre',
  'Hanging Leg Raise': 'Relevé de jambes suspendu à la barre',
  'Hanging Pike': 'Toes-to-bar / Relevé de jambes complet suspendu',
  'High Cable Curls': 'Curl biceps double poulie haute',
  'Hyperextensions (Back Extensions)': 'Extension lombaire au banc (Hyperextension)',
  'Incline Barbell Triceps Extension': 'Extension triceps barre sur banc incliné',
  'Incline Cable Chest Press': 'Développé incliné à la poulie',
  'Incline Cable Flye': 'Écarté incliné à la poulie',
  'Incline Dumbbell Bench With Palms Facing In': 'Développé incliné haltères prise neutre',
  'Incline Dumbbell Curl': 'Curl incliné haltères',
  'Incline Dumbbell Flyes': 'Écarté incliné haltères',
  'Incline Hammer Curls': 'Curl marteau sur banc incliné',
  'Incline Push-Up': 'Pompes inclinées (mains surélevées)',
  'Inverted Row': 'Rowing inversé au poids du corps',
  'Jogging, Treadmill': 'Course sur tapis de course',
  'Kneeling Cable Crunch With Alternating Oblique Twists': 'Crunch poulie haute avec rotation obliques',
  'Kneeling Cable Triceps Extension': 'Extension triceps à genoux à la poulie',
  'Knee/Hip Raise On Parallel Bars': 'Relevé de genoux/jambes à la chaise romaine',
  'Lat Pulldown': 'Tirage vertical poitrine',
  'Leverage Chest Press': 'Développé assis à la machine convergente (Chest Press)',
  'Leverage Deadlift': 'Soulevé de terre à la machine à levier',
  'Leverage Decline Chest Press': 'Développé décliné à la machine convergente',
  'Leverage High Row': 'Tirage haut à la machine convergente (High Row)',
  'Leverage Incline Chest Press': 'Développé incliné à la machine convergente',
  'Leverage Iso Row': 'Rowing assis à la machine convergente (Iso Row)',
  'Leverage Shoulder Press': 'Développé épaules à la machine convergente',
  'Leverage Shrug': 'Shrug trapèzes à la machine à levier',
  'Low Cable Crossover': 'Écarté poulie vis-à-vis basse',
  'Low Cable Triceps Extension': 'Extension triceps à la poulie basse',
  'Low Pulley Row To Neck': 'Tirage poulie basse vers le cou',
  'Lying Cable Curl': 'Curl allongé à la poulie',
  'Lying Cambered Barbell Row': 'Rowing allongé sur banc (Seal Row)',
  'Lying Close-Grip Barbell Triceps Extension Behind The Head': 'Extension triceps couché derrière la tête',
  'Lying Machine Squat': 'Squat allongé à la machine',
  'Lying Rear Delt Raise': 'Oiseau allongé sur banc avec haltères',
  'Lying T-Bar Row': 'Rowing T-Bar avec appui poitrine',
  'Machine Bench Press': 'Développé pectoraux assis à la machine',
  'Machine Bicep Curl': 'Curl biceps à la machine',
  'Machine Preacher Curls': 'Curl pupitre à la machine (Preacher Curl)',
  'Machine Shoulder (Military) Press': 'Développé épaules assis à la machine',
  'Machine Triceps Extension': 'Extension triceps assis à la machine',
  'Narrow Stance Hack Squats': 'Hack Squat pieds serrés à la machine',
  'Narrow Stance Leg Press': 'Presse à cuisses pieds serrés',
  'Narrow Stance Squats': 'Squat pieds serrés',
  'One Arm Lat Pulldown': 'Tirage vertical unilatéral à la poulie',
  'One-Legged Cable Kickback': 'Kickback fessiers à la poulie basse',
  'Overhead Cable Curl': 'Curl biceps poulie haute',
  'Parallel Bar Dip': 'Dips aux barres parallèles',
  'Pendlay Rown': 'Rowing Pendlay barre',
  'Plank': 'Planche (Gainage abdominal)',
  'Preacher Curl': 'Curl au pupitre Larry Scott (Barre)',
  'Preacher Hammer Dumbbell Curl': 'Curl marteau haltère au pupitre',
  'Push-Up Wide': 'Pompes prise large',
  'Rack Pulls': 'Rack Pull (Soulevé de terre partiel)',
  'Recumbent Bike': 'Vélo semi-allongé',
  'Reverse Barbell Curl': 'Curl barre prise inversée (pronation)',
  'Reverse Barbell Preacher Curls': 'Curl pupitre prise inversée',
  'Reverse Cable Curl': 'Curl poulie prise inversée',
  'Reverse Flyes': 'Oiseau haltères (Arrière d’épaules)',
  'Reverse Grip Bent-Over Rows': 'Rowing barre en supination',
  'Reverse Grip Triceps Pushdown': 'Extension triceps poulie en supination',
  'Reverse Hyperextension': 'Reverse Hyperextension (Lombaires & Fessiers)',
  'Reverse Machine Flyes': 'Pec Deck inversé / Oiseau à la machine',
  'Rowing, Stationary': 'Rameur (Ergomètre)',
  'Running, Treadmill': 'Course sur tapis',
  'Russian Twist': 'Russian Twist (Obliques)',
  'Seated Barbell Military Press': 'Développé militaire assis barre',
  'Seated Cable Shoulder Press': 'Développé épaules assis à la poulie',
  'Seated Calf Raise': 'Mollets assis à la machine',
  'Seated Close-Grip Concentration Barbell Curl': 'Curl concentré assis à la barre',
  'Seated Dumbbell Curl': 'Curl haltères assis',
  'Seated Dumbbell Inner Biceps Curl': 'Curl haltères assis (rotation externe)',
  'Seated Dumbbell Palms-Down Wrist Curl': 'Extension des poignets assis haltères',
  'Seated Dumbbell Palms-Up Wrist Curl': 'Flexion des poignets assis haltères',
  'Seated Dumbbell Press': 'Développé épaules haltères assis',
  'Seated Flat Bench Leg Pull-In': 'Crunch jambes groupées sur banc',
  'Seated Leg Curl': 'Leg curl assis à la machine (Ischios)',
  'Seated One-arm Cable Pulley Rows': 'Tirage horizontal unilatéral à la poulie',
  'Seated Palm-Up Barbell Wrist Curl': 'Flexion des poignets à la barre',
  'Seated Side Lateral Raise': 'Élévations latérales assis haltères',
  'Seated Triceps Press': 'Extension triceps assis à deux mains (haltère)',
  'Side Bridge': 'Gainage latéral (Planche sur le côté)',
  'Single-Arm Cable Crossover': 'Écarté unilatéral à la poulie',
  'Single-Leg Leg Extension': 'Leg extension unilatéral (une jambe)',
  'Single-Leg Press': 'Presse à cuisses unilatérale (une jambe)',
  'Sit-Up': 'Sit-up (Relevé de buste)',
  'Smith Machine Behind the Back Shrug': 'Shrug derrière le dos à la Smith Machine',
  'Smith Machine Bench Press': 'Développé couché à la Smith Machine',
  'Smith Machine Bent Over Row': 'Rowing buste penché à la Smith Machine',
  'Smith Machine Calf Raise': 'Mollets debout à la Smith Machine',
  'Smith Machine Close-Grip Bench Press': 'Développé couché prise serrée à la Smith Machine',
  'Smith Machine Decline Press': 'Développé décliné à la Smith Machine',
  'Smith Machine Hang Power Clean': 'Épaulé suspendu à la Smith Machine',
  'Smith Machine Hip Raise': 'Relevé de bassin à la Smith Machine',
  'Smith Machine Incline Bench Press': 'Développé incliné à la Smith Machine',
  'Smith Machine Leg Press': 'Presse verticale à la Smith Machine',
  'Smith Machine One-Arm Upright Row': 'Tirage menton unilatéral à la Smith Machine',
  'Smith Machine Overhead Shoulder Press': 'Développé épaules à la Smith Machine',
  'Smith Machine Pistol Squat': 'Squat unilatéral (Pistol) à la Smith Machine',
  'Smith Machine Reverse Calf Raises': 'Relevé de pointes de pieds (tibial) à la Smith Machine',
  'Smith Machine Squat': 'Squat à la Smith Machine (Barre guidée)',
  'Smith Machine Stiff-Legged Deadlift': 'Soulevé de terre jambes tendues à la Smith Machine',
  'Smith Machine Upright Row': 'Tirage menton à la Smith Machine',
  'Smith Single-Leg Split Squat': 'Fente bulgare / Split Squat à la Smith Machine',
  'Spider Curl': 'Spider Curl sur banc incliné',
  'Stairmaster': 'Escalier mécanique (Stairmaster)',
  'Standing Alternating Dumbbell Press': 'Développé épaules haltères alterné debout',
  'Standing Barbell Calf Raise': 'Mollets debout à la barre',
  'Standing Barbell Press Behind Neck': 'Développé nuque debout à la barre',
  'Standing Biceps Cable Curl': 'Curl biceps debout à la poulie basse',
  'Standing Cable Chest Press': 'Développé pectoraux debout à la poulie',
  'Standing Cable Wood Chop': 'Woodchopper à la poulie (Obliques)',
  'Standing Concentration Curl': 'Curl concentré debout',
  'Standing Dumbbell Calf Raise': 'Mollets debout avec haltères',
  'Standing Dumbbell Press': 'Développé épaules haltères debout',
  'Standing Dumbbell Reverse Curl': 'Curl haltères prise pronation',
  'Standing Dumbbell Straight-Arm Front Delt Raise Above Head': 'Élévation frontale complète avec haltères',
  'Standing Dumbbell Triceps Extension': 'Extension triceps debout avec haltère',
  'Standing Dumbbell Upright Row': 'Tirage menton avec haltères',
  'Standing Leg Curl': 'Leg curl debout à la machine (une jambe)',
  'Standing Low-Pulley Deltoid Raise': 'Élévation latérale à la poulie basse',
  'Standing Low-Pulley One-Arm Triceps Extension': 'Extension triceps unilatérale poulie basse',
  'Standing One-Arm Cable Curl': 'Curl biceps unilatéral à la poulie',
  'Standing One-Arm Dumbbell Curl Over Incline Bench': 'Curl haltère unilatéral au pupitre incliné',
  'Standing One-Arm Dumbbell Triceps Extension': 'Extension triceps haltère à un bras debout',
  'Standing Overhead Barbell Triceps Extension': 'Extension triceps debout à la barre',
  'Step Mill': 'Escalier rotatif (Step Mill)',
  'Stiff-Legged Barbell Deadlift': 'Soulevé de terre jambes tendues barre',
  'Stiff-Legged Dumbbell Deadlift': 'Soulevé de terre jambes tendues haltères',
  'Straight-Arm Dumbbell Pullover': 'Pull-over haltère bras tendus',
  'Straight-Arm Pulldown': 'Pull-over debout à la poulie haute (Bras tendus)',
  'Sumo Deadlift': 'Soulevé de terre Sumo',
  'T-Bar Row with Handle': 'Rowing T-Bar avec poignée',
  'Thigh Abductor': 'Abducteurs assis à la machine (Thigh Abductor)',
  'Thigh Adductor': 'Adducteurs assis à la machine (Thigh Adductor)',
  'Tricep Dumbbell Kickback': 'Kickback triceps avec haltère',
  'Triceps Overhead Extension with Rope': 'Extension triceps corde au-dessus de la tête',
  'Triceps Pushdown': 'Extension triceps à la poulie haute (Barre droite)',
  'Triceps Pushdown - V-Bar Attachment': 'Extension triceps à la poulie haute (Barre V)',
  'Underhand Cable Pulldowns': 'Tirage vertical en supination',
  'Upright Barbell Row': 'Tirage menton à la barre',
  'Upright Cable Row': 'Tirage menton à la poulie basse',
  'V-Bar Pulldown': 'Tirage vertical prise neutre (Triangle / V-Bar)',
  'V-Bar Pullup': 'Tractions prise neutre',
  'Walking, Treadmill': 'Marche sur tapis de course',
  'Weighted Bench Dip': 'Dips entre deux bancs lestés',
  'Weighted Crunches': 'Crunch lesté',
  'Weighted Pull Ups': 'Tractions lestées',
  'Weighted Squat': 'Squat lesté',
  'Wide-Grip Barbell Bench Press': 'Développé couché barre prise large',
  'Wide-Grip Decline Barbell Bench Press': 'Développé décliné barre prise large',
  'Wide-Grip Pulldown Behind The Neck': 'Tirage vertical nuque prise large',
  'Wide-Grip Rear Pull-Up': 'Tractions nuque prise large',
  'Wide-Grip Standing Barbell Curl': 'Curl barre debout prise large',
  'Zottman Curl': 'Curl Zottman haltères'
};

const muscleFr = {
  chest: 'Pectoraux',
  lats: 'Grand dorsal',
  'middle back': 'Haut du dos',
  'lower back': 'Bas du dos',
  traps: 'Trapèzes',
  quadriceps: 'Quadriceps',
  hamstrings: 'Ischio-jambiers',
  glutes: 'Fessiers',
  calves: 'Mollets',
  adductors: 'Adducteurs',
  abductors: 'Abducteurs',
  shoulders: 'Épaules',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Avant-bras',
  abdominals: 'Abdominaux',
  neck: 'Cou'
};

function mapGroup(primary) {
  const m = primary?.[0] || 'abdominals';
  if (m === 'chest') return 'Pectoraux';
  if (['lats', 'middle back', 'traps'].includes(m)) return 'Dos';
  if (['quadriceps', 'hamstrings', 'glutes', 'adductors', 'abductors'].includes(m)) return 'Jambes';
  if (m === 'shoulders') return 'Épaules';
  if (['biceps', 'triceps', 'forearms'].includes(m)) return 'Bras';
  return 'Compléments';
}

function mapEquipmentAndWeight(record) {
  const eq = record.equipment || '';
  const name = record.name || '';
  if (eq === 'machine' || /smith machine|machine|leverage|pec deck|butterfly|leg press|hack squat|treadmill|elliptical|stairmaster|step mill|recumbent bike|stationary|thigh abductor|thigh adductor|glute ham/i.test(name)) {
    return { equipment: 'Machine', weightMode: 'total' };
  }
  if (eq === 'cable' || /cable|pulldown|pushdown|pulley/i.test(name)) {
    return { equipment: 'Poulie', weightMode: 'total' };
  }
  if (eq === 'dumbbell' || eq === 'kettlebells' || /dumbbell|kettlebell/i.test(name)) {
    return { equipment: 'Haltères', weightMode: 'per-dumbbell' };
  }
  if (eq === 'barbell' || eq === 'e-z curl bar' || /barbell|ez-bar|e-z|t-bar/i.test(name)) {
    return { equipment: 'Barre', weightMode: 'total' };
  }
  if (eq === 'body only' || /pull-up|chin-up|dip|push-up|pushup|muscle up|crunch|sit-up|plank|leg raise|knee\/hip raise|hyperextension/i.test(name)) {
    return { equipment: 'Poids du corps', weightMode: 'bodyweight' };
  }
  return { equipment: 'Machine', weightMode: 'total' };
}

function translateName(en) {
  if (exactNames[en]) return exactNames[en];
  let s = en;
  const replacements = [
    [/\bSmith Machine\b/gi, 'Smith Machine'],
    [/\bBench Press\b/gi, 'Développé couché'],
    [/\bShoulder Press\b/gi, 'Développé épaules'],
    [/\bMilitary Press\b/gi, 'Développé militaire'],
    [/\bChest Press\b/gi, 'Développé pectoraux'],
    [/\bLeg Press\b/gi, 'Presse à cuisses'],
    [/\bLeg Extension(s)?\b/gi, 'Leg extension'],
    [/\bLeg Curl(s)?\b/gi, 'Leg curl'],
    [/\bLat Pulldown(s)?\b/gi, 'Tirage vertical'],
    [/\bPulldown(s)?\b/gi, 'Tirage vertical'],
    [/\bPushdown(s)?\b/gi, 'Extension poulie haute'],
    [/\bPreacher Curl(s)?\b/gi, 'Curl pupitre'],
    [/\bHammer Curl(s)?\b/gi, 'Curl marteau'],
    [/\bBicep(s)? Curl(s)?\b/gi, 'Curl biceps'],
    [/\bWrist Curl(s)?\b/gi, 'Flexion des poignets'],
    [/\bTricep(s)? Extension(s)?\b/gi, 'Extension triceps'],
    [/\bLateral Raise(s)?\b/gi, 'Élévations latérales'],
    [/\bFront Raise(s)?\b/gi, 'Élévations frontales'],
    [/\bRear Delt Raise(s)?\b/gi, 'Oiseau (Arrière d’épaules)'],
    [/\bCalf Raise(s)?\b/gi, 'Extension mollets'],
    [/\bUpright Row(s)?\b/gi, 'Tirage menton'],
    [/\bBent Over Row(s)?\b/gi, 'Rowing buste penché'],
    [/\bSeated Row(s)?\b/gi, 'Tirage horizontal assis'],
    [/\bRow(s)?\b/gi, 'Rowing / Tirage'],
    [/\bFlye(s)?\b/gi, 'Écarté'],
    [/\bFly(s)?\b/gi, 'Écarté'],
    [/\bDeadlift(s)?\b/gi, 'Soulevé de terre'],
    [/\bLunge(s)?\b/gi, 'Fentes'],
    [/\bShrug(s)?\b/gi, 'Shrug (Trapèzes)'],
    [/\bPush-Up(s)?\b/gi, 'Pompes'],
    [/\bPull-Up(s)?\b/gi, 'Tractions'],
    [/\bChin-Up(s)?\b/gi, 'Tractions supination'],
    [/\bSit-Up(s)?\b/gi, 'Relevé de buste'],
    [/\bLeg Raise(s)?\b/gi, 'Relevé de jambes'],
    [/\bIncline\b/gi, 'incliné'],
    [/\bDecline\b/gi, 'décliné'],
    [/\bSeated\b/gi, 'assis'],
    [/\bStanding\b/gi, 'debout'],
    [/\bLying\b/gi, 'allongé'],
    [/\bKneeling\b/gi, 'à genoux'],
    [/\bOne-Arm\b/gi, 'unilatéral'],
    [/\bSingle-Arm\b/gi, 'unilatéral'],
    [/\bSingle-Leg\b/gi, 'unilatéral'],
    [/\bOne-Legged\b/gi, 'unilatéral'],
    [/\bAlternating\b/gi, 'alterné'],
    [/\bAlternate\b/gi, 'alterné'],
    [/\bWide-Grip\b/gi, 'prise large'],
    [/\bClose-Grip\b/gi, 'prise serrée'],
    [/\bReverse-Grip\b/gi, 'prise inversée'],
    [/\bReverse\b/gi, 'inversé'],
    [/\bDumbbell(s)?\b/gi, 'haltères'],
    [/\bBarbell\b/gi, 'barre'],
    [/\bCable\b/gi, 'poulie'],
    [/\bKettlebell(s)?\b/gi, 'kettlebell'],
    [/\bEZ-Bar\b/gi, 'barre EZ'],
    [/\bBand(s)?\b/gi, 'élastique'],
    [/\bWeighted\b/gi, 'lesté']
  ];
  for (const [regex, rep] of replacements) {
    s = s.replace(regex, rep);
  }
  s = s.replace(/\s+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function buildStepsAndTip(frName, groupName, equipment, muscles) {
  const muscleList = muscles.slice(0, 2).join(' et ').toLowerCase();
  if (equipment === 'Machine') {
    return {
      steps: [
        `Règle la hauteur du siège et les appuis de la machine pour aligner tes articulations avec l’axe de rotation.`,
        `Engage le mouvement de « ${frName} » de façon fluide et contrôlée en ciblant tes ${muscleList}.`,
        `Reviens lentement à la position initiale sans laisser les poids claquer en fin de course.`
      ],
      tip: `Garde le dos ou le buste bien calé contre le support de la machine et note le numéro de réglage du siège dans tes notes de séance.`
    };
  }
  if (equipment === 'Poulie') {
    return {
      steps: [
        `Fixe l’accessoire adapté sur la poulie, sélectionne ta charge et recule d’un pas pour mettre le câble sous tension.`,
        `Réalise le mouvement en gardant le tronc gainé et en concentrant l’effort sur tes ${muscleList}.`,
        `Accompagne le retour de la poulie sous contrôle complet jusqu’à l’étirement confortable.`
      ],
      tip: `Conserve une tension continue dans le câble tout au long de la série sans donner d’à-coups avec le buste.`
    };
  }
  if (equipment === 'Haltères') {
    return {
      steps: [
        `Saisis les haltères avec une prise ferme et installe-toi dans une posture stable (pieds bien ancrés ou dos en appui).`,
        `Exécute le mouvement avec une trajectoire symétrique en contractant tes ${muscleList}.`,
        `Redescends les haltères avec contrôle avant d’enchaîner la répétition suivante.`
      ],
      tip: `Indique la charge d’un seul haltère dans ton carnet et privilégie l’amplitude complète plutôt qu’une charge excessive.`
    };
  }
  if (equipment === 'Poids du corps') {
    return {
      steps: [
        `Prends ta position de départ en gainant la sangle abdominale et en stabilisant tes appuis.`,
        `Réalise le mouvement complet en contrôlant la vitesse d’exécution pour solliciter tes ${muscleList}.`,
        `Reviens en position initiale avec maîtrise sans relâcher la tension musculaire.`
      ],
      tip: `Inscris 0 kg pour un exercice au poids du corps, ou indique uniquement le lest ajouté si tu utilises une ceinture ou un gilet.`
    };
  }
  return {
    steps: [
      `Prends une prise symétrique sur la barre et place tes pieds de manière stable avant de commencer.`,
      `Réalise la phase concentrique avec détermination en sollicitant principalement tes ${muscleList}.`,
      `Contrôle la descente de la barre sur toute l’amplitude tout en maintenant le gainage du tronc.`
    ],
    tip: `Vérifie l’équilibre de la barre et garde tes poignets et ton dos solidement gainés sur chaque répétition.`
  };
}

function toSlug(sourceId) {
  return sourceId
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const cachePath = '/home/yani/.gemini/antigravity-cli/brain/4b705dcc-0e22-44fd-98aa-669482166339/scratch/free-exercise-db.json';
let source;
try {
  source = JSON.parse(await readFile(cachePath, 'utf8'));
} catch {
  const response = await fetch(`${upstream}/dist/exercises.json`, {
    headers: { 'User-Agent': 'GymStatic-Catalog/1.0' },
    signal: AbortSignal.timeout(45000)
  });
  if (!response.ok) throw new Error(`${response.status}`);
  source = await response.json();
}

await mkdir(resolve(root, 'dist/assets/exercises'), { recursive: true });
await mkdir(resolve(root, 'dist/data'), { recursive: true });

const usedSourceIds = new Set();
const usedIds = new Set();

const essentialCatalogue = definitions.map(([id, name, sourceId, groupIndex, equipment, weightMode, videoSlug, muscles, steps, tip]) => {
  const record = source.find((exercise) => exercise.id === sourceId);
  if (!record || record.images.length !== 2) throw new Error(`Missing source images for ${sourceId}`);
  usedSourceIds.add(sourceId);
  usedIds.add(id);
  return {
    id,
    name,
    englishName: record.name,
    group: group[groupIndex],
    muscles,
    equipment,
    weightMode,
    essential: true,
    images: [`./assets/exercises/${id}-start.jpg`, `./assets/exercises/${id}-end.jpg`],
    imageLabels: imageLabels[id],
    steps,
    tip,
    youtubeId: youtubeIds[id] || null,
    videoUrl: `https://www.muscleandstrength.com/exercises/${videoPaths[id] || `${videoSlug}.html`}`,
    sourceUrl: `https://github.com/yuhonas/free-exercise-db/blob/main/exercises/${sourceId}.json`,
    sourceName: 'Free Exercise DB',
    sourceId,
    sourceImages: record.images
  };
});

const extraRecords = source.filter((record) =>
  !usedSourceIds.has(record.id) &&
  ['strength', 'powerlifting', 'cardio', 'olympic weightlifting'].includes(record.category) &&
  ['barbell', 'dumbbell', 'machine', 'cable', 'body only', 'e-z curl bar', 'kettlebells', 'bands', 'other'].includes(record.equipment) &&
  Array.isArray(record.images) &&
  record.images.length >= 2 &&
  !/skating|bicycling$|rope climb|balance board|london bridges/i.test(record.name)
);

const extendedCatalogue = extraRecords.map((record) => {
  let id = toSlug(record.id);
  if (usedIds.has(id)) id = `${id}-2`;
  usedIds.add(id);

  const grp = mapGroup(record.primaryMuscles);
  const { equipment, weightMode } = mapEquipmentAndWeight(record);
  const rawMuscles = [...(record.primaryMuscles || []), ...(record.secondaryMuscles || [])];
  const muscles = [...new Set(rawMuscles.map((m) => muscleFr[m] || 'Compléments'))].slice(0, 4);
  if (!muscles.length) muscles.push(grp);

  const name = translateName(record.name);
  const { steps, tip } = buildStepsAndTip(name, grp, equipment, muscles);

  return {
    id,
    name,
    englishName: record.name,
    group: grp,
    muscles,
    equipment,
    weightMode,
    essential: false,
    images: record.images.slice(0, 2).map((img) => `${upstream}/exercises/${img}`),
    imageLabels: ['Position de départ', 'Mouvement'],
    steps,
    tip,
    videoUrl: `https://www.muscleandstrength.com/exercises`,
    sourceUrl: `https://github.com/yuhonas/free-exercise-db/blob/main/exercises/${record.id}.json`,
    sourceName: 'Free Exercise DB',
    sourceId: record.id,
    sourceImages: record.images.slice(0, 2)
  };
});

const catalogue = [...essentialCatalogue, ...extendedCatalogue];
await writeFile(resolve(root, 'dist/data/exercises.json'), JSON.stringify(catalogue, null, 2) + '\n');
console.log(`Catalogue written: ${catalogue.length} total exercises (${essentialCatalogue.length} essentials + ${extendedCatalogue.length} extended).`);
