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
  const validated = {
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
  if (prog.visibility === 'shared' || prog.visibility === 'private') {
    validated.visibility = prog.visibility;
  }
  return validated;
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
    if(s.visibility==='shared'||s.visibility==='private') session.visibility=s.visibility;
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
  if (input.settings.exerciseRest !== undefined) {
    const preferences = input.settings.exerciseRest;
    if (!object(preferences) || Object.keys(preferences).length > 2000) fail('Les repos par exercice sont invalides.');
    const entries = Object.entries(preferences);
    if (entries.some(([exerciseId, seconds]) => !ids.has(exerciseId) || !Number.isInteger(seconds) || seconds < 0 || seconds > 600)) fail('Un repos par exercice est invalide.');
    result.settings.exerciseRest = Object.fromEntries(entries);
  }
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
  if (input.gymProfile !== undefined && input.gymProfile !== null) {
    if (!string(input.gymProfile, 60) || !GYM_PROFILES.some(g => g.id === input.gymProfile)) fail('Le profil de salle est invalide.');
    result.gymProfile = input.gymProfile;
  }
  return result;
}

// --- GYM CHAIN & HOME EQUIPMENT PROFILES (ON AIR, FITNESS PARK, BASIC-FIT, MAISON) ---
export const GYM_PROFILES = [
  {
    id: 'on-air',
    name: 'On Air Fitness',
    shortName: 'On Air',
    badge: 'Hammer Strength · Gym80 · Life Fitness',
    description: 'Machines convergentes à disques Hammer Strength, postes guidés Gym80 / Life Fitness, poulies vis-à-vis et zone poids libres complète.',
    isHome: false,
    allowedEquipment: ['Machine', 'Poulie', 'Barre', 'Haltères', 'Poids du corps'],
    featuredExerciseIds: [
      'leverage-chest-press',
      'leverage-incline-chest-press',
      'leverage-iso-row',
      'leverage-high-row',
      'leverage-shoulder-press',
      'hack-squat',
      'presse-cuisses',
      'leg-extension',
      'seated-leg-curl',
      'leg-curl-couche',
      'butterfly',
      'reverse-machine-flyes',
      'tirage-vertical',
      'tirage-horizontal',
      'cable-crossover',
      'triceps-corde',
      'machine-preacher-curls',
      'dip-machine',
      'thigh-abductor',
      'mollets-debout'
    ],
    machineLabels: {
      'leverage-chest-press': 'Hammer Strength Iso-Lateral Chest Press',
      'leverage-incline-chest-press': 'Hammer Strength Iso-Lateral Incline Press',
      'leverage-iso-row': 'Hammer Strength Iso-Lateral Row',
      'leverage-high-row': 'Hammer Strength High Row',
      'leverage-shoulder-press': 'Hammer Strength Iso-Lateral Shoulder Press',
      'hack-squat': 'Hack Squat / Pendulum Gym80',
      'presse-cuisses': 'Presse à cuisses 45° Hammer Strength',
      'leg-extension': 'Leg Extension Life Fitness / Gym80',
      'seated-leg-curl': 'Leg Curl assis Life Fitness',
      'leg-curl-couche': 'Leg Curl couché Hammer Strength',
      'butterfly': 'Pec Deck / Butterfly Life Fitness',
      'reverse-machine-flyes': 'Rear Delt / Oiseau machine Life Fitness',
      'tirage-vertical': 'Tirage vertical poulie Life Fitness',
      'tirage-horizontal': 'Rowing poulie basse Life Fitness',
      'cable-crossover': 'Poulie vis-à-vis Life Fitness',
      'triceps-corde': 'Extension triceps poulie haute',
      'machine-preacher-curls': 'Pupitre à biceps Hammer Strength',
      'dip-machine': 'Machine Dips convergente Hammer Strength',
      'thigh-abductor': 'Machine Abducteurs fessiers Gym80',
      'mollets-debout': 'Machine Mollets debout Gym80'
    },
    programSwaps: {
      'ecarte-halteres': 'butterfly',
      'oiseau-halteres': 'reverse-machine-flyes',
      'triceps-couche': 'dip-machine'
    }
  },
  {
    id: 'fitness-park',
    name: 'Fitness Park',
    shortName: 'Fitness Park',
    badge: 'Technogym Pure Strength & Selection',
    description: 'Parc complet Technogym Pure Strength (à disques) et Selection Pro (guidé), stations poulies Technogym et racks olympiques.',
    isHome: false,
    allowedEquipment: ['Machine', 'Poulie', 'Barre', 'Haltères', 'Poids du corps'],
    featuredExerciseIds: [
      'leverage-chest-press',
      'leverage-incline-chest-press',
      'leverage-iso-row',
      'leverage-high-row',
      'leverage-shoulder-press',
      'presse-cuisses',
      'hack-squat',
      'leg-extension',
      'seated-leg-curl',
      'leg-curl-couche',
      'butterfly',
      'reverse-machine-flyes',
      'tirage-vertical',
      'tirage-horizontal',
      'cable-crossover',
      'cable-rope-rear-delt-rows',
      'triceps-corde',
      'machine-preacher-curls',
      'thigh-abductor',
      'thigh-adductor',
      'seated-calf-raise'
    ],
    machineLabels: {
      'leverage-chest-press': 'Technogym Pure Strength Chest Press',
      'leverage-incline-chest-press': 'Technogym Pure Strength Incline Press',
      'leverage-iso-row': 'Technogym Pure Strength Low Row',
      'leverage-high-row': 'Technogym Pure Strength Pulldown',
      'leverage-shoulder-press': 'Technogym Pure Strength Shoulder Press',
      'presse-cuisses': 'Presse à cuisses Technogym Pure Strength',
      'hack-squat': 'Hack Squat Technogym Pure Strength',
      'leg-extension': 'Technogym Selection Leg Extension',
      'seated-leg-curl': 'Technogym Selection Seated Leg Curl',
      'leg-curl-couche': 'Technogym Selection Lying Leg Curl',
      'butterfly': 'Technogym Pectoral Machine',
      'reverse-machine-flyes': 'Technogym Rear Delt Machine',
      'tirage-vertical': 'Technogym Selection Lat Machine',
      'tirage-horizontal': 'Technogym Selection Low Row',
      'cable-crossover': 'Double Poulie Technogym Cable Station',
      'cable-rope-rear-delt-rows': 'Face Pull poulie Technogym',
      'triceps-corde': 'Poulie haute Technogym — Triceps corde',
      'machine-preacher-curls': 'Technogym Selection Arm Curl',
      'thigh-abductor': 'Technogym Selection Abductor',
      'thigh-adductor': 'Technogym Selection Adductor',
      'seated-calf-raise': 'Technogym Rotary Calf'
    },
    programSwaps: {
      'leg-curl-couche': 'seated-leg-curl',
      'ecarte-halteres': 'cable-crossover',
      'oiseau-halteres': 'cable-rope-rear-delt-rows'
    }
  },
  {
    id: 'basic-fit',
    name: 'Basic-Fit',
    shortName: 'Basic-Fit',
    badge: 'Parc Matrix · Smith Machine · Poulies',
    description: 'Machines guidées Matrix (gammes Ultra & Versa), tours multipoulies Matrix, barres guidées Smith Machine et zone haltères.',
    isHome: false,
    allowedEquipment: ['Machine', 'Poulie', 'Barre', 'Haltères', 'Poids du corps'],
    featuredExerciseIds: [
      'machine-bench-press',
      'machine-shoulder-military-press',
      'tirage-vertical',
      'tirage-horizontal',
      'presse-cuisses',
      'leg-extension',
      'seated-leg-curl',
      'butterfly',
      'reverse-machine-flyes',
      'smith-machine-squat',
      'smith-machine-bench-press',
      'smith-machine-hip-raise',
      'cable-crossover',
      'triceps-corde',
      'machine-bicep-curl',
      'machine-triceps-extension',
      'thigh-abductor',
      'thigh-adductor',
      'calf-press-on-the-leg-press-machine'
    ],
    machineLabels: {
      'machine-bench-press': 'Matrix Ultra Chest Press',
      'machine-shoulder-military-press': 'Matrix Ultra Shoulder Press',
      'tirage-vertical': 'Matrix Lat Pulldown',
      'tirage-horizontal': 'Matrix Seated Row poulie',
      'presse-cuisses': 'Matrix Leg Press',
      'leg-extension': 'Matrix Ultra Leg Extension',
      'seated-leg-curl': 'Matrix Ultra Seated Leg Curl',
      'leg-curl-couche': 'Matrix Leg Curl',
      'butterfly': 'Matrix Pec Fly / Rear Delt',
      'reverse-machine-flyes': 'Matrix Rear Delt inversé',
      'smith-machine-squat': 'Smith Machine Matrix — Squat guidé',
      'smith-machine-bench-press': 'Smith Machine Matrix — Développé guidé',
      'smith-machine-hip-raise': 'Smith Machine Matrix — Hip Thrust',
      'cable-crossover': 'Tour multipoulies Matrix Cable Crossover',
      'triceps-corde': 'Poulie Matrix — Extension triceps corde',
      'machine-bicep-curl': 'Matrix Arm Curl',
      'machine-triceps-extension': 'Matrix Triceps Press',
      'thigh-abductor': 'Matrix Hip Abductor',
      'thigh-adductor': 'Matrix Hip Adductor',
      'calf-press-on-the-leg-press-machine': 'Mollets sur Matrix Leg Press',
      'mollets-debout': 'Mollets sur Matrix Leg Press'
    },
    programSwaps: {
      'developpe-couche-barre': 'smith-machine-bench-press',
      'squat-barre': 'smith-machine-squat',
      'hip-thrust': 'smith-machine-hip-raise',
      'leg-curl-couche': 'seated-leg-curl',
      'mollets-debout': 'calf-press-on-the-leg-press-machine',
      'ecarte-halteres': 'butterfly'
    }
  },
  {
    id: 'home-dumbbells',
    name: 'À la maison (Haltères & Banc)',
    shortName: 'Maison · Haltères',
    badge: 'Haltères & Poids du corps · Sans machine',
    description: 'Entraînement à domicile avec haltères et poids du corps : toutes les machines et poulies des programmes sont remplacées par leurs équivalents libres.',
    isHome: true,
    allowedEquipment: ['Haltères', 'Poids du corps'],
    featuredExerciseIds: [
      'developpe-couche-halteres',
      'developpe-incline-halteres',
      'ecarte-halteres',
      'pompes',
      'rowing-haltere',
      'tractions',
      'goblet-squat',
      'dumbbell-squat',
      'fentes-halteres',
      'split-squat-with-dumbbells',
      'stiff-legged-dumbbell-deadlift',
      'developpe-epaules-halteres',
      'elevations-laterales',
      'oiseau-halteres',
      'curl-alterne',
      'curl-marteau',
      'standing-dumbbell-triceps-extension',
      'bench-dips',
      'standing-dumbbell-calf-raise',
      'crunch',
      'releve-jambes'
    ],
    machineLabels: {},
    programSwaps: {
      'developpe-couche-barre': 'developpe-couche-halteres',
      'tirage-vertical': 'tractions',
      'rowing-barre': 'rowing-haltere',
      'tirage-horizontal': 'rowing-haltere',
      'curl-barre': 'curl-alterne',
      'triceps-corde': 'standing-dumbbell-triceps-extension',
      'triceps-couche': 'bench-dips',
      'squat-barre': 'goblet-squat',
      'presse-cuisses': 'dumbbell-squat',
      'souleve-terre-roumain': 'stiff-legged-dumbbell-deadlift',
      'hip-thrust': 'split-squat-with-dumbbells',
      'leg-extension': 'fentes-halteres',
      'leg-curl-couche': 'stiff-legged-dumbbell-deadlift',
      'mollets-debout': 'standing-dumbbell-calf-raise',
      'developpe-militaire': 'developpe-epaules-halteres'
    }
  },
  {
    id: 'home-bodyweight',
    name: 'À la maison (Sans matériel)',
    shortName: 'Maison · Poids du corps',
    badge: '100 % Poids du corps',
    description: 'Séances à la maison sans machines ni haltères : exercices adaptés uniquement au poids du corps.',
    isHome: true,
    allowedEquipment: ['Poids du corps'],
    featuredExerciseIds: [
      'pompes',
      'incline-push-up',
      'tractions',
      'chin-up',
      'bodyweight-squat',
      'freehand-jump-squat',
      'bench-dips',
      'crunch',
      'releve-jambes'
    ],
    machineLabels: {},
    programSwaps: {
      'developpe-couche-barre': 'pompes',
      'developpe-couche-halteres': 'pompes',
      'developpe-incline-halteres': 'incline-push-up',
      'ecarte-halteres': 'incline-push-up',
      'tirage-vertical': 'tractions',
      'rowing-barre': 'chin-up',
      'tirage-horizontal': 'tractions',
      'rowing-haltere': 'chin-up',
      'curl-barre': 'chin-up',
      'curl-alterne': 'chin-up',
      'curl-marteau': 'chin-up',
      'triceps-corde': 'bench-dips',
      'triceps-couche': 'bench-dips',
      'squat-barre': 'bodyweight-squat',
      'presse-cuisses': 'freehand-jump-squat',
      'fentes-halteres': 'bodyweight-squat',
      'souleve-terre-roumain': 'bodyweight-squat',
      'hip-thrust': 'freehand-jump-squat',
      'leg-extension': 'bodyweight-squat',
      'leg-curl-couche': 'freehand-jump-squat',
      'mollets-debout': 'freehand-jump-squat',
      'developpe-militaire': 'pompes',
      'developpe-epaules-halteres': 'incline-push-up',
      'elevations-laterales': 'pompes',
      'oiseau-halteres': 'tractions'
    }
  }
];

export function getGymProfile(gymId) {
  if (!gymId) return null;
  return GYM_PROFILES.find(g => g.id === gymId) || null;
}

export function getGymMachineLabel(exerciseId, gymId) {
  const profile = getGymProfile(gymId);
  if (!profile) return '';
  return profile.machineLabels?.[exerciseId] || '';
}

export function adaptProgramForGym(program, gymId, validExerciseIds = null) {
  const profile = getGymProfile(gymId);
  if (!profile || !program || !program.builtin) return program;
  const swaps = profile.programSwaps || {};
  return {
    ...program,
    adaptedForGym: profile.name,
    routines: (program.routines || []).map(routine => {
      const seen = new Set();
      const adaptedExercises = [];
      for (const item of routine.exercises || []) {
        let targetId = swaps[item.exerciseId] || item.exerciseId;
        if (validExerciseIds && !validExerciseIds.has(targetId)) {
          targetId = item.exerciseId;
        }
        if (seen.has(targetId)) {
          // Avoid duplicate exercise in the same routine after swap
          const fallbacks = profile.featuredExerciseIds || [];
          const alt = fallbacks.find(fid => !seen.has(fid) && (!validExerciseIds || validExerciseIds.has(fid)));
          if (alt) targetId = alt;
        }
        seen.add(targetId);
        adaptedExercises.push({
          ...item,
          exerciseId: targetId,
          originalExerciseId: targetId !== item.exerciseId ? item.exerciseId : undefined
        });
      }
      return {
        ...routine,
        exercises: adaptedExercises
      };
    })
  };
}

function toBase64UrlUtf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64UrlUtf8(b64url) {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeShareCode(type, item, catalogIds = []) {
  if (!item || typeof item !== 'object') fail('Élément à partager invalide.');
  const idToIdx = new Map(catalogIds.map((id, idx) => [id, idx]));
  const encodeExId = exId => (idToIdx.has(exId) ? idToIdx.get(exId) : String(exId));

  if (type === 'program') {
    const payload = {
      t: 'p',
      n: String(item.name || 'Programme partagé').slice(0, 120),
      f: String(item.frequency || '').slice(0, 60),
      d: String(item.description || '').slice(0, 300),
      r: (item.routines || []).slice(0, 20).map(r => [
        String(r.name || 'Séance').slice(0, 100),
        (r.exercises || []).slice(0, 30).map(e => [encodeExId(e.exerciseId), Math.max(1, Math.min(20, Number(e.setsCount) || 3))])
      ])
    };
    return 'SERIE-P-' + toBase64UrlUtf8(JSON.stringify(payload));
  }

  if (type === 'session') {
    const payload = {
      t: 's',
      n: String(item.name || 'Séance partagée').slice(0, 120),
      no: String(item.notes || '').slice(0, 300),
      e: (item.exercises || []).slice(0, 35).map(entry => [
        encodeExId(entry.exerciseId),
        (entry.sets || []).slice(0, 20).map(s => [
          Number.isFinite(s.weight) && s.weight >= 0 ? s.weight : null,
          Number.isInteger(s.reps) && s.reps > 0 ? s.reps : null
        ])
      ])
    };
    return 'SERIE-S-' + toBase64UrlUtf8(JSON.stringify(payload));
  }

  fail('Type de partage non supporté.');
}

export function decodeShareCode(rawInput, catalogIds = []) {
  if (typeof rawInput !== 'string' || !rawInput.trim()) {
    fail('Entre un code de partage valide.');
  }
  let token = rawInput.trim();
  const match = token.match(/SERIE-[PS]-[A-Za-z0-9_-]+/);
  if (match) {
    token = match[0];
  } else {
    try {
      const url = new URL(token);
      const param = url.searchParams.get('share');
      if (param) token = param.trim();
    } catch {}
  }

  const prefixMatch = token.match(/^SERIE-([PS])-([A-Za-z0-9_-]+)$/);
  if (!prefixMatch) {
    fail('Ce code de partage est invalide. Il doit commencer par SERIE-P- ou SERIE-S-.');
  }

  let data;
  try {
    data = JSON.parse(fromBase64UrlUtf8(prefixMatch[2]));
  } catch {
    fail('Impossible de lire ce code de partage. Vérifie qu’il est complet.');
  }

  if (!object(data)) fail('Données de partage invalides.');
  const validSetIds = catalogIds.length ? new Set(catalogIds) : null;
  const resolveExId = ref => {
    if (Number.isInteger(ref) && ref >= 0 && ref < catalogIds.length) return catalogIds[ref];
    if (typeof ref === 'string' && ref && (!validSetIds || validSetIds.has(ref))) return ref;
    return null;
  };

  if (data.t === 'p' && Array.isArray(data.r)) {
    const routines = data.r.map((r, idx) => {
      if (!Array.isArray(r)) return null;
      const rName = String(r[0] || `Séance ${idx + 1}`).trim().slice(0, 120) || `Séance ${idx + 1}`;
      const exList = (Array.isArray(r[1]) ? r[1] : []).map(pair => {
        if (!Array.isArray(pair)) return null;
        const exId = resolveExId(pair[0]);
        if (!exId) return null;
        const setsCount = Math.max(1, Math.min(20, Number(pair[1]) || 3));
        return { exerciseId: exId, setsCount };
      }).filter(Boolean);
      if (!exList.length) return null;
      return { id: 'rt-' + uid(), name: rName, exercises: exList };
    }).filter(Boolean);

    if (!routines.length) fail('Ce programme partagé ne contient aucun exercice reconnu.');
    return {
      type: 'program',
      program: {
        id: 'prog-' + uid(),
        name: String(data.n || 'Programme partagé').trim().slice(0, 120) || 'Programme partagé',
        frequency: String(data.f || `${routines.length} séance${routines.length > 1 ? 's' : ''} / sem.`).slice(0, 60),
        level: 'Partagé',
        description: String(data.d || '').slice(0, 300),
        builtin: false,
        visibility: 'shared',
        routines
      }
    };
  }

  if (data.t === 's' && Array.isArray(data.e)) {
    const exercises = data.e.map(entry => {
      if (!Array.isArray(entry)) return null;
      const exId = resolveExId(entry[0]);
      if (!exId) return null;
      const rawSets = Array.isArray(entry[1]) && entry[1].length ? entry[1] : [[null, null], [null, null], [null, null]];
      const sets = rawSets.slice(0, 20).map(pair => {
        const w = Array.isArray(pair) && Number.isFinite(pair[0]) && pair[0] >= 0 ? pair[0] : null;
        const r = Array.isArray(pair) && Number.isInteger(pair[1]) && pair[1] > 0 ? pair[1] : null;
        return { id: uid(), weight: w, reps: r, completed: false };
      });
      return { id: uid(), exerciseId: exId, sets };
    }).filter(Boolean);

    if (!exercises.length) fail('Cette séance partagée ne contient aucun exercice reconnu.');
    const session = {
      ...newSession(),
      name: String(data.n || 'Séance partagée').trim().slice(0, 120) || 'Séance partagée',
      notes: String(data.no || '').slice(0, 5000),
      visibility: 'shared',
      exercises
    };
    return { type: 'session', session };
  }

  fail('Format de code partagé non reconnu.');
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

// --- BIOMECHANICAL POSE COACH ENGINE ---
export function calculateAngle(a, b, c) {
  if (!a || !b || !c) return 0;
  const rad = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let deg = Math.abs((rad * 180) / Math.PI);
  if (deg > 180) deg = 360 - deg;
  return Math.round(deg);
}

export function classifyExerciseMovement(ex) {
  const text = normalizeText(`${ex?.id || ''} ${ex?.name || ''} ${ex?.englishName || ''} ${ex?.group || ''}`);
  if (/curl.*leg|leg.*curl|ischio/.test(text)) return 'leg_curl';
  if (/leg.*extension/.test(text)) return 'leg_extension';
  if (/squat|presse|lunge|fente|step.*up/.test(text)) return 'squat';
  if (/deadlift|souleve|hip.*thrust|glute.*bridge|good.*morning|hyperextension|lombaire/.test(text)) return 'hinge';
  if (/lateral.*raise|elevation.*laterale|elevation.*frontale|front.*raise|oiseau|rear.*delt|reverse.*fly/.test(text)) return 'lateral_raise';
  if (/military|shoulder.*press|developpe.*epaule|developpe.*militaire|arnold|overhead.*press/.test(text)) return 'overhead_press';
  if (/tricep|pushdown|skullcrusher|barre.*au.*front|kickback/.test(text)) return 'triceps';
  if (/curl|bicep/.test(text)) return 'curl';
  if (/pull|traction|tirage|row|chin.*up/.test(text)) return 'pull';
  if (/bench|developpe.*couche|developpe.*incline|developpe.*decline|push.*up|pompe|dip|chest.*press|fly|ecarte|butterfly|pec/.test(text)) return 'push_horizontal';
  if (ex?.group === 'Jambes') return 'squat';
  if (ex?.group === 'Dos') return 'pull';
  if (ex?.group === 'Épaules') return 'overhead_press';
  if (ex?.group === 'Bras') return 'curl';
  if (ex?.group === 'Pectoraux') return 'push_horizontal';
  return 'squat';
}

export function createPoseTracker(ex) {
  return {
    pattern: classifyExerciseMovement(ex),
    reps: 0,
    phase: 'ready', // 'ready' | 'eccentric' | 'bottom' | 'concentric'
    peakAngle: null,
    formScoreSum: 0,
    formSamples: 0,
    lastRepTimestamp: 0,
    lastVoiceMessage: '',
    lastVoiceTimestamp: 0
  };
}

function pickBestSide(landmarks, leftIndices, rightIndices) {
  const leftVis = leftIndices.reduce((acc, idx) => acc + (landmarks[idx]?.visibility ?? 0.5), 0);
  const rightVis = rightIndices.reduce((acc, idx) => acc + (landmarks[idx]?.visibility ?? 0.5), 0);
  return leftVis >= rightVis
    ? { side: 'left', indices: leftIndices }
    : { side: 'right', indices: rightIndices };
}

export function evaluatePoseFrame(landmarks, tracker) {
  if (!Array.isArray(landmarks) || landmarks.length < 29 || !tracker) {
    return {
      detected: false,
      reps: tracker?.reps || 0,
      phase: 'waiting',
      angle: 0,
      romPercent: 0,
      formScore: 100,
      status: 'warn',
      feedback: 'Place-toi face ou de profil à la caméra pour que ton corps soit visible.',
      voiceAlert: null,
      arrows: [],
      segments: [],
      angleBadge: null
    };
  }

  const pattern = tracker.pattern;
  const arrows = [];
  const segments = [];
  let primaryAngle = 0;
  let romPercent = 0;
  let frameScore = 100;
  let status = 'good';
  let feedback = 'Mouvement propre, continue à ce rythme.';
  let voiceAlert = null;
  let angleBadge = null;

  const lShoulder = landmarks[11], rShoulder = landmarks[12];
  const lElbow = landmarks[13], rElbow = landmarks[14];
  const lWrist = landmarks[15], rWrist = landmarks[16];
  const lHip = landmarks[23], rHip = landmarks[24];
  const lKnee = landmarks[25], rKnee = landmarks[26];
  const lAnkle = landmarks[27], rAnkle = landmarks[28];

  const shoulderDiffY = Math.abs((lShoulder?.y || 0) - (rShoulder?.y || 0));

  if (pattern === 'squat' || pattern === 'leg_extension' || pattern === 'leg_curl') {
    const { indices } = pickBestSide(landmarks, [11, 23, 25, 27], [12, 24, 26, 28]);
    const [shIdx, hipIdx, kneeIdx, ankleIdx] = indices;
    const sh = landmarks[shIdx], hip = landmarks[hipIdx], knee = landmarks[kneeIdx], ankle = landmarks[ankleIdx];
    primaryAngle = calculateAngle(hip, knee, ankle);
    angleBadge = { x: knee.x, y: knee.y, angle: primaryAngle, label: 'Genou' };

    // ROM between 165° (standing) and 90° (deep squat)
    romPercent = Math.max(0, Math.min(100, Math.round(((165 - primaryAngle) / 75) * 100)));

    // Check torso lean
    const trunkDx = Math.abs(sh.x - hip.x);
    const trunkDy = Math.max(0.01, Math.abs(hip.y - sh.y));
    const leanRatio = trunkDx / trunkDy;
    const torsoOk = leanRatio < 0.85;

    // Check knee valgus in frontal view
    const hipWidth = Math.abs(lHip.x - rHip.x);
    const kneeWidth = Math.abs(lKnee.x - rKnee.x);
    const valgus = hipWidth > 0.12 && primaryAngle < 140 && kneeWidth < hipWidth * 0.78;

    segments.push(
      { a: shIdx, b: hipIdx, ok: torsoOk },
      { a: hipIdx, b: kneeIdx, ok: !valgus },
      { a: kneeIdx, b: ankleIdx, ok: !valgus }
    );

    if (!torsoOk && primaryAngle < 145) {
      status = 'bad';
      frameScore -= 30;
      feedback = 'Buste trop penché en avant : redresse la poitrine !';
      voiceAlert = 'Redresse la poitrine';
      arrows.push({
        from: { x: sh.x, y: sh.y },
        to: { x: sh.x, y: Math.max(0.08, sh.y - 0.14) },
        color: 'red',
        label: 'REDRESSE LE BUSTE'
      });
    } else if (valgus) {
      status = 'bad';
      frameScore -= 30;
      feedback = 'Attention aux genoux qui rentrent : pousse les genoux vers l’extérieur !';
      voiceAlert = 'Écarte les genoux';
      arrows.push(
        {
          from: { x: lKnee.x, y: lKnee.y },
          to: { x: Math.min(0.92, lKnee.x + 0.1), y: lKnee.y },
          color: 'red',
          label: 'ÉCARTE'
        },
        {
          from: { x: rKnee.x, y: rKnee.y },
          to: { x: Math.max(0.08, rKnee.x - 0.1), y: rKnee.y },
          color: 'red',
          label: 'ÉCARTE'
        }
      );
    } else {
      // Green guidance arrow showing ideal trajectory
      const goingDown = tracker.phase !== 'bottom';
      arrows.push({
        from: { x: hip.x, y: hip.y },
        to: { x: hip.x, y: goingDown ? Math.min(0.9, hip.y + 0.11) : Math.max(0.1, hip.y - 0.11) },
        color: 'green',
        label: primaryAngle < 105 ? 'BONNE AMPLITUDE · POUSSE !' : 'CONTRÔLE LA DESCENTE'
      });
      if (primaryAngle < 105) {
        feedback = 'Amplitude validée ! Pousse fort dans les talons.';
      }
    }

    // Rep counting state machine
    if (primaryAngle < 112) {
      tracker.phase = 'bottom';
      tracker.peakAngle = Math.min(tracker.peakAngle ?? 180, primaryAngle);
    } else if (primaryAngle < 145 && tracker.phase === 'ready') {
      tracker.phase = 'eccentric';
      tracker.peakAngle = primaryAngle;
    } else if (primaryAngle > 156) {
      if (tracker.phase === 'bottom') {
        tracker.reps += 1;
        tracker.phase = 'ready';
        tracker.peakAngle = null;
        voiceAlert = `${tracker.reps}`;
        feedback = `Répétition ${tracker.reps} validée ! Belle exécution.`;
      } else if (tracker.phase === 'eccentric' && (tracker.peakAngle ?? 180) > 118) {
        status = 'warn';
        frameScore -= 15;
        feedback = 'Amplitude incomplète : descends un peu plus bas à la prochaine répétition.';
        voiceAlert = 'Descends plus bas';
        arrows.push({
          from: { x: hip.x, y: hip.y },
          to: { x: hip.x, y: Math.min(0.9, hip.y + 0.13) },
          color: 'red',
          label: 'DESCENDS PLUS BAS'
        });
        tracker.phase = 'ready';
        tracker.peakAngle = null;
      }
    }
  } else if (pattern === 'curl' || pattern === 'triceps') {
    const { indices } = pickBestSide(landmarks, [11, 13, 15, 23], [12, 14, 16, 24]);
    const [shIdx, elbIdx, wrIdx, hipIdx] = indices;
    const sh = landmarks[shIdx], elb = landmarks[elbIdx], wr = landmarks[wrIdx], hip = landmarks[hipIdx];
    primaryAngle = calculateAngle(sh, elb, wr);
    angleBadge = { x: elb.x, y: elb.y, angle: primaryAngle, label: 'Coude' };

    const isCurl = pattern === 'curl';
    romPercent = isCurl
      ? Math.max(0, Math.min(100, Math.round(((160 - primaryAngle) / 100) * 100)))
      : Math.max(0, Math.min(100, Math.round(((primaryAngle - 70) / 90) * 100)));

    // Check elbow drift from torso line
    const elbowDrift = Math.abs(elb.x - sh.x);
    const elbowStable = elbowDrift < 0.14;
    const trunkStable = Math.abs(sh.x - hip.x) < 0.14;

    segments.push(
      { a: shIdx, b: elbIdx, ok: elbowStable },
      { a: elbIdx, b: wrIdx, ok: true },
      { a: shIdx, b: hipIdx, ok: trunkStable }
    );

    if (!elbowStable) {
      status = 'bad';
      frameScore -= 30;
      feedback = 'Garde le coude fixe contre le buste sans l’avancer !';
      voiceAlert = 'Garde les coudes fixes';
      arrows.push({
        from: { x: elb.x, y: elb.y },
        to: { x: sh.x, y: elb.y },
        color: 'red',
        label: 'GARDE LE COUDE FIXE'
      });
    } else if (!trunkStable) {
      status = 'bad';
      frameScore -= 25;
      feedback = 'Évite de balancer le buste : gaine les abdos !';
      voiceAlert = 'Ne balance pas le buste';
      arrows.push({
        from: { x: sh.x, y: sh.y },
        to: { x: hip.x, y: sh.y },
        color: 'red',
        label: 'STABILISE LE BUSTE'
      });
    } else {
      arrows.push({
        from: { x: wr.x, y: wr.y },
        to: {
          x: wr.x,
          y: isCurl
            ? (tracker.phase === 'bottom' ? Math.min(0.9, wr.y + 0.11) : Math.max(0.1, wr.y - 0.11))
            : (tracker.phase === 'bottom' ? Math.max(0.1, wr.y - 0.11) : Math.min(0.9, wr.y + 0.11))
        },
        color: 'green',
        label: 'TRAJECTOIRE PROPRE'
      });
    }

    if (isCurl) {
      if (primaryAngle < 68) {
        tracker.phase = 'bottom';
      } else if (primaryAngle > 142 && tracker.phase === 'bottom') {
        tracker.reps += 1;
        tracker.phase = 'ready';
        voiceAlert = `${tracker.reps}`;
        feedback = `Répétition ${tracker.reps} validée ! Contraction complète.`;
      }
    } else {
      if (primaryAngle > 150) {
        tracker.phase = 'bottom';
      } else if (primaryAngle < 95 && tracker.phase === 'bottom') {
        tracker.reps += 1;
        tracker.phase = 'ready';
        voiceAlert = `${tracker.reps}`;
        feedback = `Répétition ${tracker.reps} validée ! Belle extension triceps.`;
      }
    }
  } else if (pattern === 'overhead_press' || pattern === 'lateral_raise') {
    const lAng = calculateAngle(lHip, lShoulder, lElbow);
    const rAng = calculateAngle(rHip, rShoulder, rElbow);
    primaryAngle = Math.round((lAng + rAng) / 2);
    angleBadge = { x: lShoulder.x, y: lShoulder.y, angle: primaryAngle, label: 'Épaules' };

    const targetTop = pattern === 'overhead_press' ? 145 : 80;
    romPercent = Math.max(0, Math.min(100, Math.round(((primaryAngle - 25) / (targetTop - 25)) * 100)));

    const symmetric = Math.abs(lAng - rAng) < 25 && shoulderDiffY < 0.08;
    const overShrug = pattern === 'lateral_raise' && primaryAngle > 110;

    segments.push(
      { a: 11, b: 13, ok: symmetric && !overShrug },
      { a: 13, b: 15, ok: symmetric },
      { a: 12, b: 14, ok: symmetric && !overShrug },
      { a: 14, b: 16, ok: symmetric },
      { a: 11, b: 23, ok: true },
      { a: 12, b: 24, ok: true }
    );

    if (!symmetric) {
      status = 'bad';
      frameScore -= 25;
      feedback = 'Asymétrie détectée : monte les deux bras à la même hauteur !';
      voiceAlert = 'Équilibre les deux bras';
      const lowWrist = (lWrist.y > rWrist.y) ? lWrist : rWrist;
      arrows.push({
        from: { x: lowWrist.x, y: lowWrist.y },
        to: { x: lowWrist.x, y: Math.max(0.08, lowWrist.y - 0.12) },
        color: 'red',
        label: 'ALIGNE LES DEUX BRAS'
      });
    } else if (overShrug) {
      status = 'warn';
      frameScore -= 20;
      feedback = 'Ne monte pas trop haut au-dessus des épaules pour isoler le deltoïde !';
      voiceAlert = 'Arrête à hauteur d’épaules';
      arrows.push({
        from: { x: lElbow.x, y: lElbow.y },
        to: { x: lElbow.x, y: Math.min(0.9, lElbow.y + 0.1) },
        color: 'red',
        label: 'HAUTEUR D’ÉPAULES MAX'
      });
    } else {
      arrows.push(
        {
          from: { x: lElbow.x, y: lElbow.y },
          to: { x: lElbow.x, y: Math.max(0.08, lElbow.y - 0.1) },
          color: 'green',
          label: 'SYMÉTRIE OK'
        },
        {
          from: { x: rElbow.x, y: rElbow.y },
          to: { x: rElbow.x, y: Math.max(0.08, rElbow.y - 0.1) },
          color: 'green',
          label: ''
        }
      );
    }

    if (primaryAngle >= targetTop) {
      tracker.phase = 'bottom';
    } else if (primaryAngle < 50 && tracker.phase === 'bottom') {
      tracker.reps += 1;
      tracker.phase = 'ready';
      voiceAlert = `${tracker.reps}`;
      feedback = `Répétition ${tracker.reps} validée !`;
    }
  } else {
    // hinge, pull, push_horizontal
    const { indices } = pickBestSide(landmarks, [11, 13, 15, 23, 25], [12, 14, 16, 24, 26]);
    const [shIdx, elbIdx, wrIdx, hipIdx, kneeIdx] = indices;
    const sh = landmarks[shIdx], elb = landmarks[elbIdx], wr = landmarks[wrIdx], hip = landmarks[hipIdx], knee = landmarks[kneeIdx];

    if (pattern === 'hinge') {
      primaryAngle = calculateAngle(sh, hip, knee);
      angleBadge = { x: hip.x, y: hip.y, angle: primaryAngle, label: 'Hanches' };
      romPercent = Math.max(0, Math.min(100, Math.round(((170 - primaryAngle) / 70) * 100)));
      const aligned = shoulderDiffY < 0.08;
      segments.push(
        { a: shIdx, b: hipIdx, ok: aligned },
        { a: hipIdx, b: kneeIdx, ok: aligned }
      );
      if (!aligned) {
        status = 'bad';
        frameScore -= 25;
        feedback = 'Garde les épaules et le dos bien alignés !';
        arrows.push({
          from: { x: sh.x, y: sh.y },
          to: { x: sh.x, y: Math.max(0.1, sh.y - 0.1) },
          color: 'red',
          label: 'GARDE LE DOS GAINÉ'
        });
      } else {
        arrows.push({
          from: { x: hip.x, y: hip.y },
          to: { x: hip.x, y: primaryAngle < 120 ? Math.max(0.1, hip.y - 0.1) : Math.min(0.9, hip.y + 0.1) },
          color: 'green',
          label: 'CHARNIÈRE HANCHES OK'
        });
      }
      if (primaryAngle < 118) tracker.phase = 'bottom';
      else if (primaryAngle > 158 && tracker.phase === 'bottom') {
        tracker.reps += 1;
        tracker.phase = 'ready';
        voiceAlert = `${tracker.reps}`;
        feedback = `Répétition ${tracker.reps} validée !`;
      }
    } else {
      // push_horizontal or pull
      primaryAngle = calculateAngle(sh, elb, wr);
      angleBadge = { x: elb.x, y: elb.y, angle: primaryAngle, label: 'Coude' };
      romPercent = Math.max(0, Math.min(100, Math.round(((160 - primaryAngle) / 75) * 100)));
      const bodyLineAngle = calculateAngle(sh, hip, knee);
      const bodyAligned = bodyLineAngle > 145 || pattern === 'pull';

      segments.push(
        { a: shIdx, b: elbIdx, ok: true },
        { a: elbIdx, b: wrIdx, ok: true },
        { a: shIdx, b: hipIdx, ok: bodyAligned }
      );

      if (!bodyAligned) {
        status = 'bad';
        frameScore -= 30;
        feedback = 'Gaine la sangle abdominale : aligne le bassin avec le buste !';
        voiceAlert = 'Gaine le bassin';
        arrows.push({
          from: { x: hip.x, y: hip.y },
          to: { x: hip.x, y: Math.max(0.1, hip.y - 0.11) },
          color: 'red',
          label: 'GAINE LE BASSIN'
        });
      } else {
        arrows.push({
          from: { x: elb.x, y: elb.y },
          to: { x: elb.x, y: primaryAngle < 95 ? Math.max(0.1, elb.y - 0.1) : Math.min(0.9, elb.y + 0.1) },
          color: 'green',
          label: 'TRAJECTOIRE OK'
        });
      }

      if (primaryAngle < 95) tracker.phase = 'bottom';
      else if (primaryAngle > 148 && tracker.phase === 'bottom') {
        tracker.reps += 1;
        tracker.phase = 'ready';
        voiceAlert = `${tracker.reps}`;
        feedback = `Répétition ${tracker.reps} validée !`;
      }
    }
  }

  tracker.formScoreSum += Math.max(0, frameScore);
  tracker.formSamples += 1;
  const avgScore = Math.round(tracker.formScoreSum / tracker.formSamples);

  return {
    detected: true,
    reps: tracker.reps,
    phase: tracker.phase,
    angle: primaryAngle,
    romPercent,
    formScore: avgScore,
    status,
    feedback,
    voiceAlert,
    arrows,
    segments,
    angleBadge
  };
}

