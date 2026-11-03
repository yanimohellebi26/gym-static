import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// The catalogue is intentionally a curated subset, never a runtime API dependency.
const root = resolve(import.meta.dirname, '..');
const upstream = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main';
const group = ['Pectoraux', 'Dos', 'Jambes', 'Épaules', 'Bras', 'Compléments'];
// Paths verified against the publisher's exercise directory (some omit .html).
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
// Captions describe the actual two photos, including alternating-arm positions.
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
  'leg-curl-couche': ['Jambes allongées', 'Genoux fléchis'],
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

async function get(url, type = 'text') {
  const response = await fetch(url, { headers: { 'User-Agent': 'GymStatic-Catalog/1.0 (media verification)' }, signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return type === 'json' ? response.json() : type === 'buffer' ? Buffer.from(await response.arrayBuffer()) : response.text();
}
async function mapLimit(values, limit, fn) {
  const queue = [...values];
  await Promise.all(Array.from({ length: limit }, async () => {
    while (queue.length) await fn(queue.shift());
  }));
}
const source = await get(`${upstream}/dist/exercises.json`, 'json');
await mkdir(resolve(root, 'dist/assets/exercises'), { recursive: true });
await mkdir(resolve(root, 'dist/data'), { recursive: true });
const catalogue = definitions.map(([id, name, sourceId, groupIndex, equipment, weightMode, videoSlug, muscles, steps, tip]) => {
  const record = source.find((exercise) => exercise.id === sourceId);
  if (!record || record.images.length !== 2) throw new Error(`Missing source images for ${sourceId}`);
  return { id, name, englishName: record.name, group: group[groupIndex], muscles, equipment, weightMode,
    images: [`./assets/exercises/${id}-start.jpg`, `./assets/exercises/${id}-end.jpg`], imageLabels: imageLabels[id], steps, tip,
    videoUrl: `https://www.muscleandstrength.com/exercises/${videoPaths[id] || `${videoSlug}.html`}`,
    sourceUrl: `https://github.com/yuhonas/free-exercise-db/blob/main/exercises/${sourceId}.json`,
    sourceName: 'Free Exercise DB', sourceId, sourceImages: record.images };
});
await mapLimit(catalogue, 5, async (exercise) => {
  for (const [i, path] of exercise.sourceImages.entries()) {
    const existing = await readFile(resolve(root, 'dist', exercise.images[i])).catch(() => null);
    if (existing?.[0] === 0xff && existing?.[1] === 0xd8) continue;
    const bytes = await get(`${upstream}/exercises/${path}`, 'buffer');
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error(`Not a JPEG: ${path}`);
    await writeFile(resolve(root, 'dist', exercise.images[i]), bytes);
  }
});
// Video links are intentionally external; no third-party video is copied or embedded.
const videoChecks = [];
await mapLimit(catalogue, 5, async (exercise) => {
  try {
    const html = await get(exercise.videoUrl);
    const title = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]*>/g, '').trim();
    const hasVideo = /(?:youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/|player\.vimeo\.com|<video\b)/i.test(html);
    videoChecks.push({ id: exercise.id, url: exercise.videoUrl, title, hasVideo, ok: !!title && hasVideo });
  } catch (error) {
    videoChecks.push({ id: exercise.id, url: exercise.videoUrl, ok: false, error: error.message });
  }
});
await writeFile('/tmp/gym-video-checks.json', JSON.stringify(videoChecks, null, 2));
for (const item of videoChecks) console.log(JSON.stringify(item));
const license = await get(`${upstream}/LICENSE.md`);
const credits = `Exercise images and source data\n\nFree Exercise DB by yuhonas (Clint Plummer) and contributors\nhttps://github.com/yuhonas/free-exercise-db\nSource image collection: https://github.com/yuhonas/free-exercise-db/tree/main/exercises\nUpstream dataset by Ollie Jennings: https://github.com/wrkout/exercises.json\nPublished upstream licence: The Unlicense\nhttps://github.com/yuhonas/free-exercise-db/blob/main/LICENSE.md\n\nThe 60 JPEG images are preserved without visual alterations.\nThe French instructions are a concise adaptation for this catalogue.\nIndividual source references are recorded in data/exercises.json.\n\nVideos: the site links to exercise guides published by Muscle & Strength.\nhttps://www.muscleandstrength.com/exercises\nNo video, soundtrack or Muscle & Strength illustration is redistributed.\n\nUPSTREAM LICENCE\n\n${license}`;
await writeFile(resolve(root, 'dist/assets/media-credits.txt'), credits);
await writeFile(resolve(root, 'dist/data/exercises.json'), JSON.stringify(catalogue, null, 2) + '\n');
console.log(`Catalogue written: ${catalogue.length} exercises, ${catalogue.length * 2} images.`);
if (videoChecks.some((item) => !item.ok)) process.exitCode = 2;
