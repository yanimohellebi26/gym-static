// Exercise-specific, visible-joint measurements. These are movement heuristics,
// not a learned assessment of lifting technique or a medical safety score.
const profile = (label, joint, start, target, view, setup, cue) => ({
  label, joint, start, target, view, setup, cue, supported: true
});
export const POSE_PROFILES = {
  squat: profile('Squat', 'knee', 160, 105, 'side', 'De profil, des épaules aux pieds. Pose le téléphone à hauteur de hanche.', 'Fléchis les genoux puis reviens debout, sans rebond.'),
  lunge: profile('Fente', 'knee', 155, 105, 'side', 'De profil, jambe travaillée côté caméra. Garde les deux pieds dans le cadre.', 'Plie puis tends la jambe suivie. Change de côté entre les séries.'),
  leg_press: profile('Presse à cuisses', 'knee', 155, 95, 'side', 'De profil, hanche, genou et cheville visibles hors de la machine.', 'Reviens en flexion en gardant le bassin contre le dossier.'),
  leg_extension: profile('Extension du genou', 'knee', 100, 155, 'side', 'De profil, cadre la hanche, le genou et la cheville.', 'Déplie la jambe puis reviens lentement à la position assise.'),
  leg_curl: profile('Flexion du genou', 'knee', 155, 85, 'side', 'De profil, cadre la hanche, le genou et la cheville.', 'Plie le genou puis contrôle le retour.'),
  hinge: profile('Charnière de hanche', 'hip', 160, 105, 'side', 'De profil, épaules, bassin et genoux visibles.', 'Recule les hanches puis reviens debout. Le dos n’est pas évalué par cet angle.'),
  hip_thrust: profile('Extension de hanche', 'hip', 115, 160, 'side', 'De profil, cadre les épaules, le bassin et les genoux.', 'Monte le bassin puis redescends avec contrôle.'),
  curl: profile('Flexion du coude', 'elbow', 150, 65, 'side', 'De profil, bras travaillé côté caméra, épaule, coude et poignet visibles.', 'Fléchis le coude puis redescends sans balancer le bras.'),
  triceps: profile('Extension du coude', 'elbow', 90, 155, 'side', 'De profil, épaule, coude et poignet visibles.', 'Tends le coude puis reviens en flexion, bras stable.'),
  overhead_triceps: profile('Triceps au-dessus de la tête', 'elbow', 85, 155, 'side', 'De profil, cadre aussi les mains au-dessus de la tête.', 'Garde les bras orientés vers le haut pendant l’extension.'),
  lying_triceps: profile('Triceps couché', 'elbow', 90, 155, 'side', 'De profil au banc, épaule, coude et poignet visibles.', 'Garde le haut du bras stable et déplie le coude.'),
  row: profile('Tirage horizontal', 'elbow', 150, 75, 'side', 'De profil, bras travaillé visible en entier. Le banc ne doit pas masquer le coude.', 'Tire puis accompagne le retour sans à-coup.'),
  vertical_pull: profile('Tirage vertical', 'elbow', 150, 75, 'side', 'De profil, cadre les mains bras levés et le bassin.', 'Plie les coudes puis contrôle le retour bras allongés.'),
  bench_press: profile('Développé', 'elbow', 155, 85, 'side', 'De profil au banc ou à la machine, bras proche entièrement visible.', 'Fléchis puis tends les coudes avec une charge contrôlée.'),
  pushup: profile('Pompe', 'elbow', 155, 85, 'side', 'De profil, cadre épaules, poignets, bassin et chevilles.', 'Descends puis repousse en gardant épaules, bassin et chevilles alignés.'),
  overhead_press: profile('Développé épaules', 'elbow', 90, 155, 'front', 'De face, les deux bras visibles, mains au-dessus de la tête dans le cadre.', 'Tends les coudes vers le haut puis reviens à hauteur d’épaules.'),
  lateral_raise: profile('Élévation latérale', 'shoulder', 20, 80, 'front', 'De face, cadre le bassin et les deux bras écartés.', 'Monte les bras jusqu’à hauteur d’épaules puis redescends.'),
  front_raise: profile('Élévation frontale', 'shoulder', 20, 80, 'side', 'De profil, bras travaillé côté caméra. Une répétition correspond à ce bras.', 'Lève le bras devant toi jusqu’à hauteur d’épaule puis redescends.'),
  leg_raise: profile('Relevé de jambes', 'hip', 155, 90, 'side', 'De profil au banc, épaules, bassin et genoux visibles.', 'Rapproche les cuisses du buste puis contrôle la descente.')
};

// Only recognized movements get an automatic counter. Muscle group alone
// cannot determine mechanics (a calf raise, crunch and squat are different).
const EXERCISE_PROFILES = {
  'squat-barre':'squat', 'bodyweight-squat':'squat', 'goblet-squat':'squat', 'dumbbell-squat':'squat', 'smith-machine-squat':'squat',
  'fentes-halteres':'lunge', 'presse-cuisses':'leg_press', 'leg-extension':'leg_extension', 'leg-curl-couche':'leg_curl', 'seated-leg-curl':'leg_curl',
  'souleve-terre-roumain':'hinge', 'stiff-legged-dumbbell-deadlift':'hinge', 'hip-thrust':'hip_thrust', 'smith-machine-hip-raise':'hip_thrust',
  'curl-barre':'curl', 'curl-alterne':'curl', 'curl-marteau':'curl', 'machine-bicep-curl':'curl', 'machine-preacher-curls':'curl',
  'triceps-corde':'triceps', 'triceps-couche':'lying_triceps', 'standing-dumbbell-triceps-extension':'overhead_triceps', 'machine-triceps-extension':'triceps',
  'rowing-barre':'row', 'rowing-haltere':'row', 'tirage-horizontal':'row', 'tirage-vertical':'vertical_pull', 'tractions':'vertical_pull', 'chin-up':'vertical_pull',
  'developpe-couche-barre':'bench_press', 'developpe-couche-halteres':'bench_press', 'developpe-incline-halteres':'bench_press', 'machine-bench-press':'bench_press', 'smith-machine-bench-press':'bench_press',
  'pompes':'pushup', 'incline-push-up':'pushup', 'developpe-militaire':'overhead_press', 'developpe-epaules-halteres':'overhead_press', 'machine-shoulder-military-press':'overhead_press',
  'elevations-laterales':'lateral_raise', 'elevations-frontales':'front_raise', 'releve-jambes':'leg_raise'
};

export function classifyExerciseMovement(ex) {
  return EXERCISE_PROFILES[ex?.id] || 'unsupported';
}

export function getPoseProfile(ex) {
  const pattern = classifyExerciseMovement(ex);
  const value = POSE_PROFILES[pattern];
  return value ? {...value, pattern} : {
    pattern, supported:false, label:'Guide visuel',
    setup:'Compare ton mouvement aux positions et aux repères de cet exercice.',
    cue:'Le comptage et les corrections automatiques ne sont pas disponibles pour ce mouvement.'
  };
}

export function calculateAngle(a, b, c) {
  if (![a,b,c].every(p => p && Number.isFinite(p.x) && Number.isFinite(p.y))) return null;
  const u = [a.x-b.x, a.y-b.y, (a.z ?? 0)-(b.z ?? 0)];
  const v = [c.x-b.x, c.y-b.y, (c.z ?? 0)-(b.z ?? 0)];
  const lengths = Math.hypot(...u)*Math.hypot(...v);
  if (lengths < 1e-8) return null;
  return Math.acos(Math.max(-1,Math.min(1,u.reduce((s,n,i)=>s+n*v[i],0)/lengths)))*180/Math.PI;
}

export function createPoseTracker(ex) {
  return {profile:getPoseProfile(ex), pattern:classifyExerciseMovement(ex), reps:0,
    phase:'waiting', side:null, smoothedAngle:null, lastTimestamp:null,
    stableSince:null, candidate:null, candidateSince:0, cycleStarted:0,
    baseline:null, fault:null, faultSince:0, lastVoiceMessage:'', lastVoiceTimestamp:0};
}

export function resetPoseTracking(tracker, resetCount = false) {
  Object.assign(tracker,{phase:'waiting',side:null,smoothedAngle:null,lastTimestamp:null,
    stableSince:null,candidate:null,candidateSince:0,cycleStarted:0,baseline:null,fault:null,faultSince:0});
  if (resetCount) Object.assign(tracker,{reps:0,lastVoiceMessage:'',lastVoiceTimestamp:0});
}

const JOINTS = {elbow:[11,13,15],knee:[23,25,27],hip:[11,23,25],shoulder:[23,11,13]};
const visible = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) &&
  p.x >= 0.015 && p.x <= 0.985 && p.y >= 0.015 && p.y <= 0.985 &&
  (p.visibility ?? 0) >= 0.65 && (p.presence ?? 1) >= 0.65;
const sideIndices = (joint, side) => JOINTS[joint].map(i=>i+(side==='right'?1:0));
const metricPoint = (p,width,height) => ({x:p.x*width/height,y:p.y});

function neutral(tracker, feedback, phase='waiting') {
  return {detected:false,reps:tracker?.reps || 0,phase,angle:null,romPercent:null,
    formScore:null,status:'neutral',feedback,voiceAlert:null,segments:[],arrows:[],angleBadge:null,checks:[],confidence:null};
}

export function evaluatePoseFrame(landmarks, tracker, options = {}) {
  const p = tracker?.profile;
  if (!p?.supported) return neutral(tracker,'Guide visuel uniquement pour cet exercice.','unsupported');
  const now = options.timestamp ?? (tracker.lastTimestamp === null ? 0 : tracker.lastTimestamp+100);
  const width = options.width || 1, height = options.height || 1;
  if (tracker.lastTimestamp !== null && (now <= tracker.lastTimestamp || now-tracker.lastTimestamp > 600)) resetPoseTracking(tracker);
  tracker.lastTimestamp = now;
  const missing = message => { resetPoseTracking(tracker); return neutral(tracker,message); };
  if (!Array.isArray(landmarks) || landmarks.length < 29) return missing('Aucune personne détectée. Entre dans le cadre et éclaire la pièce.');
  const required = side => {
    const ids = new Set(sideIndices(p.joint,side));
    const offset = side==='right'?1:0;
    [11,23].forEach(i=>ids.add(i+offset));
    if (p.pattern==='pushup') ids.add(27+offset);
    return [...ids];
  };
  const quality = side => {
    const ids=required(side);
    return ids.every(i=>visible(landmarks[i])) ? Math.min(...ids.map(i=>landmarks[i].visibility)) : 0;
  };
  if (tracker.side && !quality(tracker.side)) return missing('Articulations masquées. Replace le côté suivi dans le cadre.');
  if (!tracker.side) {
    const left=quality('left'),right=quality('right');
    if (!left && !right) return missing('Recule pour rendre les articulations visibles, sans obstacle devant toi.');
    tracker.side=left>=right?'left':'right';
  }
  const offset=tracker.side==='right'?1:0;
  const coords=landmarks.map(pt=>pt && metricPoint(pt,width,height));
  const torso=Math.hypot(coords[11+offset].x-coords[23+offset].x,coords[11+offset].y-coords[23+offset].y);
  if (torso < 0.10) return missing('Rapproche un peu la caméra : le corps est trop petit dans l’image.');
  // Projection measurements require the requested view; do not diagnose a
  // knee/elbow from a foreshortened frontal/side-on projection.
  if (visible(landmarks[11]) && visible(landmarks[12])) {
    const shoulderSpan=Math.abs(coords[11].x-coords[12].x)/torso;
    if (p.view==='side' && shoulderSpan>0.65) return missing('Tourne-toi de profil pour mesurer ce mouvement.');
    if (p.view==='front' && shoulderSpan<0.38) return missing('Place-toi de face, avec les deux bras visibles.');
  }
  if (p.view==='front' && (!quality('left') || !quality('right'))) return missing('Garde les deux bras et le bassin entièrement dans le cadre.');
  const ids=sideIndices(p.joint,tracker.side);
  const rawAngle=calculateAngle(...ids.map(i=>coords[i]));
  if (rawAngle === null) return missing('Mesure illisible. Ajuste le cadrage.');
  tracker.smoothedAngle=tracker.smoothedAngle===null ? rawAngle : tracker.smoothedAngle+0.4*(rawAngle-tracker.smoothedAngle);
  const angle=tracker.smoothedAngle;
  if (tracker.stableSince===null) tracker.stableSince=now;

  const increasing=p.target>p.start;
  const atStart=increasing ? angle<=p.start : angle>=p.start;
  const atTarget=increasing ? angle>=p.target : angle<=p.target;
  const zone=atStart?'start':atTarget?'target':'middle';
  if (zone!==tracker.candidate) {tracker.candidate=zone;tracker.candidateSince=now;}
  const held=now-tracker.candidateSince>=160;
  let voiceAlert=null;
  if (tracker.phase==='waiting' && zone==='start' && held) {
    tracker.phase='ready';
  } else if (tracker.phase==='ready' && zone!=='start') {
    tracker.phase='moving';tracker.cycleStarted=now;
  } else if (tracker.phase==='moving' && zone==='target' && held) {
    tracker.phase='target';
  } else if (tracker.phase==='moving' && zone==='start' && held) {
    tracker.phase='ready';
  } else if (tracker.phase==='target' && zone==='start' && held) {
    if (now-tracker.cycleStarted>=800 && now-tracker.cycleStarted<=30000) {
      tracker.reps++;voiceAlert=String(tracker.reps);
    }
    tracker.phase='ready';
  }
  if (tracker.cycleStarted && now-tracker.cycleStarted>30000) {tracker.phase='waiting';tracker.cycleStarted=0;}

  // Collect start-position evidence while the framing settles. Otherwise an
  // uploaded clip that begins moving immediately loses its first full cycle.
  if (now-tracker.stableSince<500) return neutral(tracker,'Cadrage trouvé. Reste en position un instant.','calibrating');

  const checks=[{label:`${p.joint==='knee'?'Genou':p.joint==='hip'?'Hanche':p.joint==='elbow'?'Coude':'Épaule'} visible`,ok:true}];
  const segments=[{a:ids[0],b:ids[1],ok:true},{a:ids[1],b:ids[2],ok:true}];
  let fault=null;
  if (p.pattern==='pushup') {
    const bodyAngle=calculateAngle(coords[11+offset],coords[23+offset],coords[27+offset]);
    if (bodyAngle!==null) {
      const ok=bodyAngle>=155;
      checks.push({label:'Épaules, bassin et chevilles alignés',ok});
      if (!ok) fault={key:'body',text:'Bassin décalé : rapproche-le de la ligne épaules–chevilles.',a:11+offset,b:23+offset};
    }
  }
  if (['curl','triceps','lying_triceps','overhead_triceps'].includes(p.pattern)) {
    const upper=calculateAngle(coords[23+offset],coords[11+offset],coords[13+offset]);
    if (tracker.phase==='ready' && upper!==null) tracker.baseline=upper;
    if (tracker.baseline!==null && upper!==null) {
      const ok=Math.abs(upper-tracker.baseline)<25;
      checks.push({label:'Haut du bras stable',ok});
      if (!ok) fault={key:'arm',text:'Le haut du bras bouge : stabilise-le pendant la répétition.',a:11+offset,b:13+offset};
    }
  }
  if (p.view==='front') {
    const other=calculateAngle(...sideIndices(p.joint,tracker.side==='left'?'right':'left').map(i=>coords[i]));
    const ok=other!==null && Math.abs(rawAngle-other)<25;
    checks.push({label:'Mouvement symétrique',ok});
    if (!ok) fault={key:'symmetry',text:'Les deux bras ne suivent pas la même amplitude. Vérifie leur hauteur.',a:11,b:13};
  }
  if (p.pattern==='lateral_raise' && angle>110) fault={key:'raise',text:'Les bras dépassent nettement la hauteur des épaules. Contrôle l’amplitude.',a:11+offset,b:13+offset};
  if (tracker.fault!==fault?.key) {tracker.fault=fault?.key || null;tracker.faultSince=now;}
  const sustained=fault && now-tracker.faultSince>=450;
  if (sustained) {segments.push({a:fault.a,b:fault.b,ok:false});voiceAlert=fault.text;}
  const feedback=sustained ? fault.text : voiceAlert ? `Répétition ${tracker.reps} détectée.` :
    tracker.phase==='waiting' ? `Prends la position de départ (${p.start}° environ) pour lancer le comptage.` :
    tracker.phase==='target' ? 'Amplitude repérée. Reviens à la position de départ.' : p.cue;
  return {detected:true,reps:tracker.reps,phase:tracker.phase,angle:Math.round(angle),
    romPercent:Math.round(Math.max(0,Math.min(1,(angle-p.start)/(p.target-p.start)))*100),
    formScore:null,status:sustained?'warn':'tracking',feedback,voiceAlert,segments,arrows:[],checks,
    confidence:Math.round(quality(tracker.side)*100),side:tracker.side,
    angleBadge:{x:landmarks[ids[1]].x,y:landmarks[ids[1]].y,angle:Math.round(angle),label:'Angle'}};
}
