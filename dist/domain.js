export const STORAGE_KEY = 'serie.workouts.v1';
export const uid = () => globalThis.crypto.randomUUID();
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
export const emptyState = () => ({version:1,sessions:[],draft:null,settings:{restSeconds:90,autoRest:true},timer:null});
export const newSet = (weightMode = 'total') => ({id:uid(),weight:weightMode === 'bodyweight' ? 0 : null,reps:null,completed:false});
export const newSession = () => ({id:uid(),name:'Ma séance',date:today(),startedAt:new Date().toISOString(),endedAt:null,notes:'',exercises:[]});
export const completedSets = session => session.exercises.flatMap(e=>e.sets.filter(s=>s.completed));
export const numberValue = value => {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const n = Number(typeof value === 'string' ? value.replace(',','.') : value);
  return Number.isFinite(n) ? n : null;
};
export const validSet = s => Number.isInteger(s.reps) && s.reps > 0 && Number.isFinite(s.weight) && s.weight >= 0;
export function lastPerformance(sessions, exerciseId, excludeId) {
  return [...sessions].filter(s=>s.id!==excludeId).sort((a,b)=>b.date.localeCompare(a.date)||b.startedAt.localeCompare(a.startedAt))
    .map(s=>({date:s.date,sets:s.exercises.filter(e=>e.exerciseId===exerciseId).flatMap(e=>e.sets.filter(v=>v.completed))})).find(s=>s.sets.length) || null;
}
export function progression(sessions, exerciseId) {
  return [...sessions].sort((a,b)=>a.date.localeCompare(b.date)||a.startedAt.localeCompare(b.startedAt)).flatMap(session=>{
    const sets=session.exercises.filter(e=>e.exerciseId===exerciseId).flatMap(e=>e.sets.filter(s=>s.completed));
    if (!sets.length) return [];
    const best=[...sets].sort((a,b)=>b.weight-a.weight||b.reps-a.reps)[0];
    return [{sessionId:session.id,date:session.date,weight:best.weight,reps:best.reps,sets:sets.length}];
  });
}
export function duplicateSession(session) {
  return {...newSession(),name:session.name,exercises:session.exercises.map(e=>({...e,id:uid(),sets:e.sets.map(s=>({...s,id:uid(),completed:false}))}))};
}
export function startTimer(seconds, now = Date.now()) {return {running:true,endsAt:now+seconds*1000,remainingMs:seconds*1000,durationMs:seconds*1000};}
export function remainingSeconds(timer, now = Date.now()) {return timer ? Math.max(0,Math.ceil((timer.running ? timer.endsAt-now : timer.remainingMs)/1000)) : 0;}
export function pauseTimer(timer, now = Date.now()) {return {...timer,running:false,remainingMs:remainingSeconds(timer,now)*1000,endsAt:null};}
export function resumeTimer(timer, now = Date.now()) {return {...timer,running:true,endsAt:now+timer.remainingMs};}

export const normalizeText = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

export function buildMachineCatalogIndex(catalog) {
  return catalog
    .filter(ex => ['Machine', 'Poulie', 'Barre', 'Poids du corps'].includes(ex.equipment))
    .map(ex => `${ex.id} | ${ex.name} | ${ex.englishName || ''} | ${ex.group} | ${ex.equipment}`)
    .join('\n');
}

export function matchRecognizedExercises(aiResult, catalog) {
  if (!aiResult || typeof aiResult !== 'object') return [];
  const byId = new Map(catalog.map(ex => [ex.id, ex]));
  const byNormName = new Map();
  for (const ex of catalog) {
    byNormName.set(normalizeText(ex.name), ex);
    if (ex.englishName) byNormName.set(normalizeText(ex.englishName), ex);
  }

  const results = [];
  const seenIds = new Set();

  const rawExercises = Array.isArray(aiResult.exercises) ? aiResult.exercises : [];
  for (const item of rawExercises) {
    if (!item || typeof item !== 'object') continue;
    let matched = byId.get(item.exerciseId)
      || byNormName.get(normalizeText(item.name))
      || byNormName.get(normalizeText(item.englishName));

    if (!matched) {
      const targetTokens = normalizeText(`${item.englishName || ''} ${item.name || ''}`)
        .split(/[^a-z0-9]+/)
        .filter(t => t.length > 2);
      if (targetTokens.length) {
        let bestScore = 0;
        for (const cand of catalog) {
          const hay = normalizeText(`${cand.name} ${cand.englishName || ''}`);
          let matchedTokens = 0;
          for (const tok of targetTokens) {
            if (hay.includes(tok)) matchedTokens++;
          }
          const ratio = matchedTokens / targetTokens.length;
          if (ratio >= 0.7 && matchedTokens > bestScore) {
            bestScore = matchedTokens;
            matched = cand;
          }
        }
      }
    }

    if (matched) {
      if (seenIds.has(matched.id)) continue;
      seenIds.add(matched.id);
      results.push({
        ...matched,
        machineHowTo: item.machineHowTo || matched.tip,
        isPrimary: !!item.isPrimary,
        isCustom: false
      });
    } else if (item.name) {
      const slug = 'custom-' + normalizeText(item.exerciseId || item.name).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
      if (seenIds.has(slug)) continue;
      seenIds.add(slug);
      const validGroups = ['Pectoraux', 'Dos', 'Jambes', 'Épaules', 'Bras', 'Compléments'];
      const validEquip = ['Barre', 'Haltères', 'Machine', 'Poulie', 'Poids du corps'];
      const validWeight = ['total', 'per-dumbbell', 'bodyweight'];
      results.push({
        id: slug,
        name: String(item.name).slice(0, 120),
        englishName: String(item.englishName || item.name).slice(0, 120),
        group: validGroups.includes(item.group) ? item.group : 'Compléments',
        muscles: Array.isArray(item.muscles) && item.muscles.length ? item.muscles.map(m => String(m).slice(0, 60)).slice(0, 4) : ['Compléments'],
        equipment: validEquip.includes(item.equipment) ? item.equipment : 'Machine',
        weightMode: validWeight.includes(item.weightMode) ? item.weightMode : 'total',
        essential: false,
        isCustom: true,
        isPrimary: !!item.isPrimary,
        machineHowTo: String(item.machineHowTo || item.tip || 'Règle la machine à ta morphologie avant de commencer.').slice(0, 300),
        images: ['./assets/favicon.svg', './assets/favicon.svg'],
        imageLabels: ['Position de départ', 'Mouvement'],
        steps: Array.isArray(item.steps) && item.steps.length >= 3
          ? item.steps.slice(0, 4).map(s => String(s).slice(0, 300))
          : [
              'Règle le siège et les appuis de la machine selon ta morphologie.',
              'Exécute le mouvement avec contrôle sur toute l’amplitude.',
              'Reviens lentement à la position initiale sans reposer brusquement la charge.'
            ],
        tip: String(item.tip || 'Conserve un mouvement fluide et note le réglage de la machine dans ta séance.').slice(0, 300),
        videoUrl: 'https://www.muscleandstrength.com/exercises',
        sourceUrl: 'https://github.com/yuhonas/free-exercise-db',
        sourceName: 'Exercice personnalisé (IA)'
      });
    }
  }

  // Enrich with keyword matches from the 600+ catalog only if Gemini returned fewer than 2 exercises
  const keywords = [
    ...(Array.isArray(aiResult.searchKeywords) ? aiResult.searchKeywords : []),
    aiResult.englishMachineName || '',
    aiResult.machineName || ''
  ]
    .map(normalizeText)
    .filter(k => k.length >= 3);

  if (keywords.length && results.length < 2) {
    const scored = [];
    for (const ex of catalog) {
      if (seenIds.has(ex.id)) continue;
      const hay = normalizeText(`${ex.name} ${ex.englishName || ''} ${ex.equipment}`);
      let score = 0;
      for (const kw of keywords) {
        if (hay.includes(kw)) score += 3;
      }
      if (aiResult.equipmentCategory && ex.equipment === aiResult.equipmentCategory) score += 1;
      if (ex.essential) score += 1;
      if (score >= 3) scored.push({ ex, score });
    }
    scored.sort((a, b) => b.score - a.score);
    for (const { ex } of scored.slice(0, 6 - results.length)) {
      seenIds.add(ex.id);
      results.push({
        ...ex,
        machineHowTo: ex.tip,
        isPrimary: false,
        isCustom: false
      });
    }
  }

  return results;
}

export const BUILTIN_PROGRAMS = [
  {
    id: 'prog-ppl',
    name: 'Push / Pull / Legs (PPL)',
    frequency: '3 à 6 séances / sem.',
    level: 'Tous niveaux',
    description: 'Le grand classique : une séance poussée (Pectoraux, Épaules, Triceps), une séance tirage (Dos, Biceps) et une séance Bas du corps.',
    builtin: true,
    routines: [
      {
        id: 'ppl-push',
        name: 'Push — Pectoraux, Épaules & Triceps',
        exercises: [
          { exerciseId: 'developpe-couche-barre', setsCount: 4 },
          { exerciseId: 'developpe-incline-halteres', setsCount: 3 },
          { exerciseId: 'developpe-epaules-halteres', setsCount: 3 },
          { exerciseId: 'elevations-laterales', setsCount: 3 },
          { exerciseId: 'triceps-corde', setsCount: 3 }
        ]
      },
      {
        id: 'ppl-pull',
        name: 'Pull — Dos & Biceps',
        exercises: [
          { exerciseId: 'tirage-vertical', setsCount: 4 },
          { exerciseId: 'rowing-barre', setsCount: 4 },
          { exerciseId: 'tirage-horizontal', setsCount: 3 },
          { exerciseId: 'oiseau-halteres', setsCount: 3 },
          { exerciseId: 'curl-barre', setsCount: 3 },
          { exerciseId: 'curl-marteau', setsCount: 3 }
        ]
      },
      {
        id: 'ppl-legs',
        name: 'Legs — Jambes, Fessiers & Mollets',
        exercises: [
          { exerciseId: 'squat-barre', setsCount: 4 },
          { exerciseId: 'presse-cuisses', setsCount: 4 },
          { exerciseId: 'souleve-terre-roumain', setsCount: 3 },
          { exerciseId: 'leg-extension', setsCount: 3 },
          { exerciseId: 'leg-curl-couche', setsCount: 3 },
          { exerciseId: 'mollets-debout', setsCount: 4 }
        ]
      }
    ]
  },
  {
    id: 'prog-fullbody',
    name: 'Full Body — Corps Complet',
    frequency: '3 séances / sem.',
    level: 'Débutant & Intermédiaire',
    description: 'Travaille l’ensemble du corps à chaque séance avec les mouvements polyarticulaires fondamentaux. Idéal sur 3 jours (ex: Lundi, Mercredi, Vendredi).',
    builtin: true,
    routines: [
      {
        id: 'fb-a',
        name: 'Full Body — Séance A',
        exercises: [
          { exerciseId: 'squat-barre', setsCount: 4 },
          { exerciseId: 'developpe-couche-barre', setsCount: 4 },
          { exerciseId: 'tirage-vertical', setsCount: 4 },
          { exerciseId: 'developpe-epaules-halteres', setsCount: 3 },
          { exerciseId: 'crunch', setsCount: 3 }
        ]
      },
      {
        id: 'fb-b',
        name: 'Full Body — Séance B',
        exercises: [
          { exerciseId: 'presse-cuisses', setsCount: 4 },
          { exerciseId: 'developpe-incline-halteres', setsCount: 4 },
          { exerciseId: 'rowing-barre', setsCount: 4 },
          { exerciseId: 'elevations-laterales', setsCount: 3 },
          { exerciseId: 'curl-alterne', setsCount: 3 },
          { exerciseId: 'triceps-corde', setsCount: 3 }
        ]
      },
      {
        id: 'fb-c',
        name: 'Full Body — Séance C',
        exercises: [
          { exerciseId: 'souleve-terre-roumain', setsCount: 4 },
          { exerciseId: 'hip-thrust', setsCount: 4 },
          { exerciseId: 'developpe-couche-halteres', setsCount: 4 },
          { exerciseId: 'tractions', setsCount: 4 },
          { exerciseId: 'releve-jambes', setsCount: 3 }
        ]
      }
    ]
  },
  {
    id: 'prog-upper-lower',
    name: 'Upper / Lower — Haut & Bas du corps',
    frequency: '4 séances / sem.',
    level: 'Intermédiaire',
    description: 'Deux séances Haut du corps et deux séances Bas du corps par semaine pour un équilibre optimal entre fréquence et récupération.',
    builtin: true,
    routines: [
      {
        id: 'ul-upper-a',
        name: 'Haut du corps A (Force & Base)',
        exercises: [
          { exerciseId: 'developpe-couche-barre', setsCount: 4 },
          { exerciseId: 'rowing-barre', setsCount: 4 },
          { exerciseId: 'developpe-militaire', setsCount: 3 },
          { exerciseId: 'tirage-vertical', setsCount: 3 },
          { exerciseId: 'curl-barre', setsCount: 3 },
          { exerciseId: 'triceps-couche', setsCount: 3 }
        ]
      },
      {
        id: 'ul-lower-a',
        name: 'Bas du corps A (Dominante Quadriceps)',
        exercises: [
          { exerciseId: 'squat-barre', setsCount: 4 },
          { exerciseId: 'presse-cuisses', setsCount: 4 },
          { exerciseId: 'leg-extension', setsCount: 3 },
          { exerciseId: 'leg-curl-couche', setsCount: 3 },
          { exerciseId: 'mollets-debout', setsCount: 4 },
          { exerciseId: 'crunch', setsCount: 3 }
        ]
      },
      {
        id: 'ul-upper-b',
        name: 'Haut du corps B (Volume & Hypertrophie)',
        exercises: [
          { exerciseId: 'developpe-incline-halteres', setsCount: 4 },
          { exerciseId: 'tirage-horizontal', setsCount: 4 },
          { exerciseId: 'ecarte-halteres', setsCount: 3 },
          { exerciseId: 'rowing-haltere', setsCount: 3 },
          { exerciseId: 'elevations-laterales', setsCount: 4 },
          { exerciseId: 'curl-marteau', setsCount: 3 },
          { exerciseId: 'triceps-corde', setsCount: 3 }
        ]
      },
      {
        id: 'ul-lower-b',
        name: 'Bas du corps B (Ischios & Fessiers)',
        exercises: [
          { exerciseId: 'souleve-terre-roumain', setsCount: 4 },
          { exerciseId: 'hip-thrust', setsCount: 4 },
          { exerciseId: 'fentes-halteres', setsCount: 3 },
          { exerciseId: 'leg-curl-couche', setsCount: 3 },
          { exerciseId: 'mollets-debout', setsCount: 4 },
          { exerciseId: 'releve-jambes', setsCount: 3 }
        ]
      }
    ]
  },
  {
    id: 'prog-split-4',
    name: 'Split 4 Jours — Musculation Classique',
    frequency: '4 séances / sem.',
    level: 'Intermédiaire & Avancé',
    description: 'Chaque séance cible un groupe musculaire précis avec un volume dédié pour travailler chaque muscle sous tous les angles.',
    builtin: true,
    routines: [
      {
        id: 'sp-pec-tri',
        name: 'Jour 1 — Pectoraux & Triceps',
        exercises: [
          { exerciseId: 'developpe-couche-barre', setsCount: 4 },
          { exerciseId: 'developpe-incline-halteres', setsCount: 4 },
          { exerciseId: 'ecarte-halteres', setsCount: 3 },
          { exerciseId: 'pompes', setsCount: 3 },
          { exerciseId: 'triceps-couche', setsCount: 3 },
          { exerciseId: 'triceps-corde', setsCount: 3 }
        ]
      },
      {
        id: 'sp-dos-bi',
        name: 'Jour 2 — Dos & Biceps',
        exercises: [
          { exerciseId: 'tractions', setsCount: 4 },
          { exerciseId: 'rowing-barre', setsCount: 4 },
          { exerciseId: 'tirage-horizontal', setsCount: 3 },
          { exerciseId: 'rowing-haltere', setsCount: 3 },
          { exerciseId: 'curl-barre', setsCount: 3 },
          { exerciseId: 'curl-alterne', setsCount: 3 }
        ]
      },
      {
        id: 'sp-jambes',
        name: 'Jour 3 — Jambes & Mollets',
        exercises: [
          { exerciseId: 'squat-barre', setsCount: 4 },
          { exerciseId: 'presse-cuisses', setsCount: 4 },
          { exerciseId: 'fentes-halteres', setsCount: 3 },
          { exerciseId: 'leg-extension', setsCount: 3 },
          { exerciseId: 'leg-curl-couche', setsCount: 3 },
          { exerciseId: 'mollets-debout', setsCount: 4 }
        ]
      },
      {
        id: 'sp-epaules-abdos',
        name: 'Jour 4 — Épaules & Abdominaux',
        exercises: [
          { exerciseId: 'developpe-militaire', setsCount: 4 },
          { exerciseId: 'developpe-epaules-halteres', setsCount: 3 },
          { exerciseId: 'elevations-laterales', setsCount: 4 },
          { exerciseId: 'oiseau-halteres', setsCount: 3 },
          { exerciseId: 'crunch', setsCount: 3 },
          { exerciseId: 'releve-jambes', setsCount: 3 }
        ]
      }
    ]
  },
  {
    id: 'prog-glutes-lower',
    name: 'Focus Fessiers & Bas du Corps',
    frequency: '3 séances / sem.',
    level: 'Tous niveaux',
    description: 'Programme orienté galbe du bas du corps (Fessiers, Ischio-jambiers, Quadriceps) avec une séance dédiée à la tonicité du haut du corps.',
    builtin: true,
    routines: [
      {
        id: 'gl-1',
        name: 'Séance 1 — Fessiers & Ischio-jambiers',
        exercises: [
          { exerciseId: 'hip-thrust', setsCount: 4 },
          { exerciseId: 'souleve-terre-roumain', setsCount: 4 },
          { exerciseId: 'fentes-halteres', setsCount: 3 },
          { exerciseId: 'leg-curl-couche', setsCount: 3 },
          { exerciseId: 'crunch', setsCount: 3 }
        ]
      },
      {
        id: 'gl-2',
        name: 'Séance 2 — Haut du corps & Posture',
        exercises: [
          { exerciseId: 'tirage-vertical', setsCount: 4 },
          { exerciseId: 'developpe-couche-halteres', setsCount: 3 },
          { exerciseId: 'tirage-horizontal', setsCount: 3 },
          { exerciseId: 'developpe-epaules-halteres', setsCount: 3 },
          { exerciseId: 'elevations-laterales', setsCount: 3 },
          { exerciseId: 'triceps-corde', setsCount: 3 }
        ]
      },
      {
        id: 'gl-3',
        name: 'Séance 3 — Quadriceps & Fessiers',
        exercises: [
          { exerciseId: 'squat-barre', setsCount: 4 },
          { exerciseId: 'presse-cuisses', setsCount: 4 },
          { exerciseId: 'hip-thrust', setsCount: 3 },
          { exerciseId: 'leg-extension', setsCount: 3 },
          { exerciseId: 'mollets-debout', setsCount: 4 },
          { exerciseId: 'releve-jambes', setsCount: 3 }
        ]
      }
    ]
  }
];

export function sessionFromRoutine(routine, catalogById, pastSessions = []) {
  const s = newSession();
  s.name = routine.name || 'Ma séance';
  s.exercises = (routine.exercises || []).map(item => {
    const ex = catalogById.get(item.exerciseId);
    const weightMode = ex?.weightMode || 'total';
    const count = Math.max(1, Math.min(20, Number(item.setsCount) || 3));
    const prev = lastPerformance(pastSessions, item.exerciseId);
    return {
      id: uid(),
      exerciseId: item.exerciseId,
      sets: Array.from({ length: count }, (_, idx) => {
        const base = newSet(weightMode);
        const prevSet = prev?.sets?.[idx] || prev?.sets?.at(-1);
        if (prevSet) {
          base.weight = prevSet.weight;
          base.reps = prevSet.reps;
        }
        return base;
      })
    };
  });
  return s;
}

const fail = message => {throw new Error(message);};
const object = v => !!v && typeof v === 'object' && !Array.isArray(v);
const string = (v,max=200) => typeof v==='string' && v.length<=max;
const dateValid = s => typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
const isoValid = s => typeof s==='string' && s.length<=40 && Number.isFinite(Date.parse(s));

export function validateProgram(prog, validExerciseIds) {
  if (!object(prog) || !string(prog.id, 100) || !prog.id || !string(prog.name, 200) || !prog.name.trim()) {
    fail('Un programme personnalisé est invalide.');
  }
  if (!Array.isArray(prog.routines) || prog.routines.length < 1 || prog.routines.length > 20) {
    fail('Un programme doit contenir au moins une séance type.');
  }
  return {
    id: prog.id,
    name: prog.name.trim(),
    frequency: string(prog.frequency, 100) ? prog.frequency : `${prog.routines.length} séance${prog.routines.length > 1 ? 's' : ''} / sem.`,
    level: string(prog.level, 100) ? prog.level : 'Personnalisé',
    description: string(prog.description, 600) ? prog.description : '',
    builtin: false,
    routines: prog.routines.map(r => {
      if (!object(r) || !string(r.id, 100) || !r.id || !string(r.name, 200) || !r.name.trim() || !Array.isArray(r.exercises) || r.exercises.length < 1 || r.exercises.length > 40) {
        fail('Une séance du programme est invalide.');
      }
      return {
        id: r.id,
        name: r.name.trim(),
        exercises: r.exercises.map(item => {
          if (!object(item) || !validExerciseIds.has(item.exerciseId)) {
            fail('Un programme contient un exercice inconnu.');
          }
          const setsCount = Number.isInteger(item.setsCount) && item.setsCount >= 1 && item.setsCount <= 20 ? item.setsCount : 3;
          return { exerciseId: item.exerciseId, setsCount };
        })
      };
    })
  };
}

export function validateCustomExercise(ex) {
  if (!object(ex) || !string(ex.id, 100) || !ex.id || !string(ex.name, 200) || !ex.name) {
    fail('Un exercice personnalisé est invalide.');
  }
  const validGroups = ['Pectoraux', 'Dos', 'Jambes', 'Épaules', 'Bras', 'Compléments'];
  const validEquip = ['Barre', 'Haltères', 'Machine', 'Poulie', 'Poids du corps'];
  const validWeight = ['total', 'per-dumbbell', 'bodyweight'];
  if (!validGroups.includes(ex.group) || !validEquip.includes(ex.equipment) || !validWeight.includes(ex.weightMode)) {
    fail('Les catégories d’un exercice personnalisé sont invalides.');
  }
  return {
    id: ex.id,
    name: ex.name,
    englishName: string(ex.englishName, 200) ? ex.englishName : ex.name,
    group: ex.group,
    muscles: Array.isArray(ex.muscles) && ex.muscles.length ? ex.muscles.filter(m => string(m, 80)).slice(0, 5) : [ex.group],
    equipment: ex.equipment,
    weightMode: ex.weightMode,
    essential: false,
    isCustom: true,
    images: Array.isArray(ex.images) && ex.images.length >= 2 && ex.images.every(u => string(u, 500))
      ? ex.images.slice(0, 2)
      : ['./assets/favicon.svg', './assets/favicon.svg'],
    imageLabels: Array.isArray(ex.imageLabels) && ex.imageLabels.length >= 2 && ex.imageLabels.every(u => string(u, 100))
      ? ex.imageLabels.slice(0, 2)
      : ['Position de départ', 'Mouvement'],
    steps: Array.isArray(ex.steps) && ex.steps.length >= 3 && ex.steps.every(s => string(s, 400))
      ? ex.steps.slice(0, 5)
      : [
          'Installe-toi de façon stable sur la machine.',
          'Réalise le mouvement avec contrôle.',
          'Reviens lentement à la position de départ.'
        ],
    tip: string(ex.tip, 400) ? ex.tip : 'Garde le contrôle de la charge sur toute l’amplitude.',
    videoUrl: string(ex.videoUrl, 500) ? ex.videoUrl : 'https://www.muscleandstrength.com/exercises',
    sourceUrl: string(ex.sourceUrl, 500) ? ex.sourceUrl : 'https://github.com/yuhonas/free-exercise-db',
    sourceName: string(ex.sourceName, 100) ? ex.sourceName : 'Exercice personnalisé'
  };
}

export function validateState(input, catalogIds) {
  if(!object(input)||input.version!==1) fail('Ce format de sauvegarde n’est pas compatible.');
  const ids = new Set(catalogIds);
  let customExercises = undefined;
  if (input.customExercises !== undefined) {
    if (!Array.isArray(input.customExercises) || input.customExercises.length > 500) {
      fail('La liste des exercices personnalisés est invalide.');
    }
    customExercises = input.customExercises.map(ex => {
      const valid = validateCustomExercise(ex);
      ids.add(valid.id);
      return valid;
    });
  }
  const recordIds = new Set();
  function id(value) {
    if(!string(value,100)||!value||recordIds.has(value)) fail('La sauvegarde contient un identifiant invalide ou répété.');
    recordIds.add(value); return value;
  }
  function readSession(s,draft) {
    if(!object(s)||!string(s.name)||!dateValid(s.date)||!isoValid(s.startedAt)||!(s.endedAt===null||isoValid(s.endedAt))||!string(s.notes,5000)||!Array.isArray(s.exercises)||s.exercises.length>80) fail('Une séance de la sauvegarde est invalide.');
    if(!draft && s.endedAt===null) fail('Une séance terminée n’a pas de date de fin.');
    if(draft && s.endedAt!==null) fail('La séance en cours est invalide.');
    const session={id:id(s.id),name:s.name,date:s.date,startedAt:s.startedAt,endedAt:s.endedAt,notes:s.notes,exercises:s.exercises.map(e=>{
      if(!object(e)||!ids.has(e.exerciseId)||!Array.isArray(e.sets)||e.sets.length>100||e.sets.length<1) fail('La sauvegarde contient un exercice inconnu ou invalide.');
      return {id:id(e.id),exerciseId:e.exerciseId,sets:e.sets.map(set=>{
        if(!object(set)||typeof set.completed!=='boolean'||!(set.weight===null||Number.isFinite(set.weight)&&set.weight>=0)||!(set.reps===null||Number.isInteger(set.reps)&&set.reps>=0)||set.completed&&!validSet(set)) fail('Une série contient des répétitions ou une charge invalides.');
        return {id:id(set.id),weight:set.weight,reps:set.reps,completed:set.completed};
      })};
    })};
    if(!draft && !completedSets(session).length) fail('Une séance terminée ne contient aucune série réalisée.');
    return session;
  }
  if(!Array.isArray(input.sessions)||input.sessions.length>10000) fail('La liste des séances est invalide.');
  if(!object(input.settings)||!Number.isInteger(input.settings.restSeconds)||input.settings.restSeconds<15||input.settings.restSeconds>600||typeof input.settings.autoRest!=='boolean') fail('Les réglages de repos sont invalides.');
  let timer=null;
  if(input.timer!==null) {
    const t=input.timer;
    if(!object(t)||typeof t.running!=='boolean'||!Number.isFinite(t.remainingMs)||t.remainingMs<0||!Number.isFinite(t.durationMs)||t.durationMs<=0||t.running&&!Number.isFinite(t.endsAt)||!t.running&&t.endsAt!==null) fail('Le minuteur sauvegardé est invalide.');
    timer={running:t.running,endsAt:t.endsAt,remainingMs:t.remainingMs,durationMs:t.durationMs};
  }
  const result = {version:1,sessions:input.sessions.map(s=>readSession(s,false)),draft:input.draft===null?null:readSession(input.draft,true),settings:{restSeconds:input.settings.restSeconds,autoRest:input.settings.autoRest},timer};
  if (customExercises && customExercises.length) result.customExercises = customExercises;
  if (input.programs !== undefined) {
    if (!Array.isArray(input.programs) || input.programs.length > 100) fail('La liste des programmes est invalide.');
    const progs = input.programs.map(p => validateProgram(p, ids));
    if (progs.length) result.programs = progs;
  }
  if (input.activeProgramId !== undefined && input.activeProgramId !== null) {
    if (!string(input.activeProgramId, 100)) fail('Le programme actif est invalide.');
    result.activeProgramId = input.activeProgramId;
  }
  return result;
}
export function parseBackup(text, catalogIds) {
  let file;
  try {file=JSON.parse(text);} catch {fail('Ce fichier n’est pas un JSON valide.');}
  if(!object(file)||file.app!=='serie'||file.version!==1) fail('Choisis une sauvegarde JSON exportée depuis SÉRIE.');
  return validateState(file.data,catalogIds);
}
export function makeBackup(state) {return JSON.stringify({app:'serie',version:1,exportedAt:new Date().toISOString(),data:state},null,2);}
export function loadState(storage, catalogIds) {
  let raw=null;
  try {
    raw=storage.getItem(STORAGE_KEY);
    return {state:raw ? validateState(JSON.parse(raw),catalogIds) : emptyState(),error:null,raw};
  } catch(error) {return {state:emptyState(),error,raw};}
}
