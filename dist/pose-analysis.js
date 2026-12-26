import {L} from './i18n.js';
import {createRepCounter} from './rep-counter.js';
// Exercise-specific, visible-joint measurements. These are movement heuristics,
// not a learned assessment of lifting technique or a medical safety score.
const profile = (label, joint, start, target, view, setup, cue) => ({
  label, joint, start, target, view, setup, cue, supported: true
});
export const POSE_PROFILES = {
  squat: profile('Squat', 'knee', 160, 105, 'side', L('De profil, des épaules aux pieds. Pose le téléphone à hauteur de hanche.','Side-on, from shoulders to feet. Put your phone at hip height.'), L('Fléchis les genoux puis reviens debout, sans rebond.','Bend your knees, then stand back up without bouncing.')),
  lunge: profile(L('Fente','Lunge'), 'knee', 155, 105, 'side', L('De profil, jambe travaillée côté caméra. Garde les deux pieds dans le cadre.','Side-on, working leg towards the camera. Keep both feet in the frame.'), L('Plie puis tends la jambe suivie. Change de côté entre les séries.','Bend and straighten the tracked leg. Switch sides between sets.')),
  leg_press: profile(L('Presse à cuisses','Leg press'), 'knee', 155, 95, 'side', L('De profil, hanche, genou et cheville visibles hors de la machine.','Side-on, with hip, knee and ankle clear of the machine.'), L('Reviens en flexion en gardant le bassin contre le dossier.','Bend back in, keeping your hips against the backrest.')),
  leg_extension: profile(L('Extension du genou','Knee extension'), 'knee', 100, 155, 'side', L('De profil, cadre la hanche, le genou et la cheville.','Side-on, with hip, knee and ankle in the frame.'), L('Déplie la jambe puis reviens lentement à la position assise.','Straighten your leg, then lower it slowly.')),
  leg_curl: profile(L('Flexion du genou','Knee curl'), 'knee', 155, 85, 'side', L('De profil, cadre la hanche, le genou et la cheville.','Side-on, with hip, knee and ankle in the frame.'), L('Plie le genou puis contrôle le retour.','Bend your knee, then control the way back.')),
  hinge: profile(L('Charnière de hanche','Hip hinge'), 'hip', 160, 105, 'side', L('De profil, épaules, bassin et genoux visibles.','Side-on, with shoulders, hips and knees in view.'), L('Recule les hanches puis reviens debout. Le dos n’est pas évalué par cet angle.','Push your hips back, then stand up. This angle doesn’t check your back.')),
  hip_thrust: profile(L('Extension de hanche','Hip extension'), 'hip', 115, 160, 'side', L('De profil, cadre les épaules, le bassin et les genoux.','Side-on, with shoulders, hips and knees in the frame.'), L('Monte le bassin puis redescends avec contrôle.','Lift your hips, then lower them under control.')),
  curl: profile(L('Flexion du coude','Elbow curl'), 'elbow', 150, 65, 'side', L('De profil, bras travaillé côté caméra, épaule, coude et poignet visibles.','Side-on, working arm towards the camera, with shoulder, elbow and wrist in view.'), L('Fléchis le coude puis redescends sans balancer le bras.','Bend your elbow, then lower without swinging your arm.')),
  triceps: profile(L('Extension du coude','Elbow extension'), 'elbow', 90, 155, 'side', L('De profil, épaule, coude et poignet visibles.','Side-on, with shoulder, elbow and wrist in view.'), L('Tends le coude puis reviens en flexion, bras stable.','Straighten your elbow, then bend it again with your upper arm still.')),
  overhead_triceps: profile(L('Triceps au-dessus de la tête','Overhead triceps'), 'elbow', 85, 155, 'side', L('De profil, cadre aussi les mains au-dessus de la tête.','Side-on, with your hands above your head still in the frame.'), L('Garde les bras orientés vers le haut pendant l’extension.','Keep your upper arms pointing up as you extend.')),
  lying_triceps: profile(L('Triceps couché','Lying triceps'), 'elbow', 90, 155, 'side', L('De profil au banc, épaule, coude et poignet visibles.','Side-on to the bench, with shoulder, elbow and wrist in view.'), L('Garde le haut du bras stable et déplie le coude.','Keep your upper arm still and straighten your elbow.')),
  row: profile(L('Tirage horizontal','Row'), 'elbow', 150, 75, 'side', L('De profil, bras travaillé visible en entier. Le banc ne doit pas masquer le coude.','Side-on, with the whole working arm in view. The bench shouldn’t hide your elbow.'), L('Tire puis accompagne le retour sans à-coup.','Pull, then let it back smoothly.')),
  vertical_pull: profile(L('Tirage vertical','Pulldown'), 'elbow', 150, 75, 'side', L('De profil, cadre les mains bras levés et le bassin.','Side-on, with raised hands and hips in the frame.'), L('Plie les coudes puis contrôle le retour bras allongés.','Bend your elbows, then control the way back to straight arms.')),
  bench_press: profile(L('Développé','Press'), 'elbow', 155, 85, 'side', L('De profil au banc ou à la machine, bras proche entièrement visible.','Side-on to the bench or machine, with the near arm fully in view.'), L('Fléchis puis tends les coudes avec une charge contrôlée.','Bend and straighten your elbows with a weight you control.')),
  pushup: profile(L('Pompe','Push-up'), 'elbow', 155, 85, 'side', L('De profil, cadre épaules, poignets, bassin et chevilles.','Side-on, with shoulders, wrists, hips and ankles in the frame.'), L('Descends puis repousse en gardant épaules, bassin et chevilles alignés.','Lower and push up, keeping shoulders, hips and ankles in line.')),
  overhead_press: profile(L('Développé épaules','Shoulder press'), 'elbow', 90, 155, 'front', L('De face, les deux bras visibles, mains au-dessus de la tête dans le cadre.','Facing the camera, both arms in view, hands above your head in the frame.'), L('Tends les coudes vers le haut puis reviens à hauteur d’épaules.','Press up, then come back to shoulder height.')),
  lateral_raise: profile(L('Élévation latérale','Lateral raise'), 'shoulder', 20, 80, 'front', L('De face, cadre le bassin et les deux bras écartés.','Facing the camera, with your hips and both arms out in the frame.'), L('Monte les bras jusqu’à hauteur d’épaules puis redescends.','Raise your arms to shoulder height, then lower them.')),
  front_raise: profile(L('Élévation frontale','Front raise'), 'shoulder', 20, 80, 'side', L('De profil, bras travaillé côté caméra. Une répétition correspond à ce bras.','Side-on, working arm towards the camera. One rep counts for that arm.'), L('Lève le bras devant toi jusqu’à hauteur d’épaule puis redescends.','Raise your arm in front to shoulder height, then lower it.')),
  leg_raise: profile(L('Relevé de jambes','Leg raise'), 'hip', 155, 90, 'side', L('De profil au banc, épaules, bassin et genoux visibles.','Side-on to the bench, with shoulders, hips and knees in view.'), L('Rapproche les cuisses du buste puis contrôle la descente.','Bring your thighs towards your torso, then lower under control.'))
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
    pattern, supported:false, label:L('Guide visuel','Visual guide'),
    setup:L('Compare ton mouvement aux positions et aux repères de cet exercice.','Compare your movement with this exercise’s positions and tips.'),
    cue:L('Le comptage et les corrections automatiques ne sont pas disponibles pour ce mouvement.','Automatic counting isn’t available for this movement.')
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

// Au banc, le modèle perd la personne allongée ou suit quelqu'un debout à côté : aucun compte fiable (docs/REP-COUNTING.md).
const NO_COUNT = new Set(['bench_press','lying_triceps']);
export const canCountReps = ex => { const p=getPoseProfile(ex); return p.supported && !NO_COUNT.has(p.pattern); };

export function createPoseTracker(ex) {
  const profile=getPoseProfile(ex);
  const newCounter=()=>canCountReps(ex) ? createRepCounter(profile,{exerciseId:ex.id}) : null;
  return {profile, pattern:profile.pattern, reps:0, newCounter, counter:newCounter(),
    phase:'waiting', side:null, smoothedAngle:null, lastTimestamp:null,
    stableSince:null, candidate:null, candidateSince:0, cycleStarted:0,
    baseline:null, fault:null, faultSince:0, lastVoiceMessage:'', lastVoiceTimestamp:0};
}

export function resetPoseTracking(tracker, resetCount = false) {
  Object.assign(tracker,{phase:'waiting',side:null,smoothedAngle:null,lastTimestamp:null,
    stableSince:null,candidate:null,candidateSince:0,cycleStarted:0,baseline:null,fault:null,faultSince:0});
  if (resetCount) Object.assign(tracker,{reps:0,counter:tracker.newCounter(),lastVoiceMessage:'',lastVoiceTimestamp:0});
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

// Le compteur lit chaque image, même quand le cadrage ne permet pas de mesurer l'angle ni de juger la forme.
export function evaluatePoseFrame(landmarks, tracker, options = {}) {
  const before=tracker?.reps || 0, now=options.timestamp;
  if (tracker?.counter && Number.isFinite(now)) tracker.reps=tracker.counter.push(landmarks,now,(options.width||1)/(options.height||1));
  const evaluation=evaluateForm(landmarks,tracker,options);
  if (tracker?.reps>before && !evaluation.voiceAlert) {
    evaluation.voiceAlert=String(tracker.reps);
    if (evaluation.detected) evaluation.feedback=L(`Répétition ${tracker.reps} détectée.`,`Rep ${tracker.reps} counted.`);
  }
  return evaluation;
}

function evaluateForm(landmarks, tracker, options) {
  const p = tracker?.profile;
  if (!p?.supported) return neutral(tracker,L('Guide visuel uniquement pour cet exercice.','Visual guide only for this exercise.'),'unsupported');
  const now = options.timestamp ?? (tracker.lastTimestamp === null ? 0 : tracker.lastTimestamp+100);
  const width = options.width || 1, height = options.height || 1;
  if (tracker.lastTimestamp !== null && (now <= tracker.lastTimestamp || now-tracker.lastTimestamp > 600)) resetPoseTracking(tracker);
  tracker.lastTimestamp = now;
  const missing = message => { resetPoseTracking(tracker); return neutral(tracker,message); };
  if (!Array.isArray(landmarks) || landmarks.length < 29) return missing(L('Aucune personne détectée. Entre dans le cadre et éclaire la pièce.','Nobody in view. Step into the frame and turn on a light.'));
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
  if (tracker.side && !quality(tracker.side)) return missing(L('Articulations masquées. Replace le côté suivi dans le cadre.','Joints hidden. Bring the tracked side back into the frame.'));
  if (!tracker.side) {
    const left=quality('left'),right=quality('right');
    if (!left && !right) return missing(L('Recule pour rendre les articulations visibles, sans obstacle devant toi.','Step back so your joints are visible, with nothing in front of you.'));
    tracker.side=left>=right?'left':'right';
  }
  const offset=tracker.side==='right'?1:0;
  const coords=landmarks.map(pt=>pt && metricPoint(pt,width,height));
  const torso=Math.hypot(coords[11+offset].x-coords[23+offset].x,coords[11+offset].y-coords[23+offset].y);
  if (torso < 0.10) return missing(L('Rapproche un peu la caméra : le corps est trop petit dans l’image.','Move the camera a bit closer. You’re too small in the picture.'));
  // Projection measurements require the requested view; do not diagnose a
  // knee/elbow from a foreshortened frontal/side-on projection.
  if (visible(landmarks[11]) && visible(landmarks[12])) {
    const shoulderSpan=Math.abs(coords[11].x-coords[12].x)/torso;
    if (p.view==='side' && shoulderSpan>0.65) return missing(L('Tourne-toi de profil pour mesurer ce mouvement.','Turn side-on to measure this movement.'));
    if (p.view==='front' && shoulderSpan<0.38) return missing(L('Place-toi de face, avec les deux bras visibles.','Face the camera, with both arms in view.'));
  }
  if (p.view==='front' && (!quality('left') || !quality('right'))) return missing(L('Garde les deux bras et le bassin entièrement dans le cadre.','Keep both arms and your hips fully in the frame.'));
  const ids=sideIndices(p.joint,tracker.side);
  const rawAngle=calculateAngle(...ids.map(i=>coords[i]));
  if (rawAngle === null) return missing(L('Mesure illisible. Ajuste le cadrage.','Can’t measure this. Adjust the framing.'));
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
    tracker.phase='ready';
  }
  if (tracker.cycleStarted && now-tracker.cycleStarted>30000) {tracker.phase='waiting';tracker.cycleStarted=0;}

  // Collect start-position evidence while the framing settles. Otherwise an
  // uploaded clip that begins moving immediately loses its first full cycle.
  if (now-tracker.stableSince<500) return neutral(tracker,L('Cadrage trouvé. Reste en position un instant.','You’re in frame. Hold still for a moment.'),'calibrating');

  const checks=[{label:p.joint==='knee'?L('Genou visible','Knee in view'):p.joint==='hip'?L('Hanche visible','Hip in view'):p.joint==='elbow'?L('Coude visible','Elbow in view'):L('Épaule visible','Shoulder in view'),ok:true}];
  const segments=[{a:ids[0],b:ids[1],ok:true},{a:ids[1],b:ids[2],ok:true}];
  let fault=null;
  if (p.pattern==='pushup') {
    const bodyAngle=calculateAngle(coords[11+offset],coords[23+offset],coords[27+offset]);
    if (bodyAngle!==null) {
      const ok=bodyAngle>=155;
      checks.push({label:L('Épaules, bassin et chevilles alignés','Shoulders, hips and ankles in line'),ok});
      if (!ok) fault={key:'body',text:L('Bassin décalé : rapproche-le de la ligne épaules–chevilles.','Hips out of line. Bring them back between shoulders and ankles.'),a:11+offset,b:23+offset};
    }
  }
  if (['curl','triceps','lying_triceps','overhead_triceps'].includes(p.pattern)) {
    const upper=calculateAngle(coords[23+offset],coords[11+offset],coords[13+offset]);
    if (tracker.phase==='ready' && upper!==null) tracker.baseline=upper;
    if (tracker.baseline!==null && upper!==null) {
      const ok=Math.abs(upper-tracker.baseline)<25;
      checks.push({label:L('Haut du bras stable','Upper arm steady'),ok});
      if (!ok) fault={key:'arm',text:L('Le haut du bras bouge : stabilise-le pendant la répétition.','Your upper arm is moving. Keep it still during the rep.'),a:11+offset,b:13+offset};
    }
  }
  if (p.view==='front') {
    const other=calculateAngle(...sideIndices(p.joint,tracker.side==='left'?'right':'left').map(i=>coords[i]));
    const ok=other!==null && Math.abs(rawAngle-other)<25;
    checks.push({label:L('Mouvement symétrique','Both sides even'),ok});
    if (!ok) fault={key:'symmetry',text:L('Les deux bras ne suivent pas la même amplitude. Vérifie leur hauteur.','Your arms aren’t moving evenly. Check their height.'),a:11,b:13};
  }
  if (p.pattern==='lateral_raise' && angle>110) fault={key:'raise',text:L('Les bras dépassent nettement la hauteur des épaules. Contrôle l’amplitude.','Your arms are well above shoulder height. Stop lower.'),a:11+offset,b:13+offset};
  if (tracker.fault!==fault?.key) {tracker.fault=fault?.key || null;tracker.faultSince=now;}
  const sustained=fault && now-tracker.faultSince>=450;
  if (sustained) {segments.push({a:fault.a,b:fault.b,ok:false});voiceAlert=fault.text;}
  const feedback=sustained ? fault.text :
    tracker.phase==='waiting' ? L(`Prends la position de départ (${p.start}° environ).`,`Get into the start position (about ${p.start}°).`) :
    tracker.phase==='target' ? L('Amplitude repérée. Reviens à la position de départ.','Far enough. Go back to the start position.') : p.cue;
  return {detected:true,reps:tracker.reps,phase:tracker.phase,angle:Math.round(angle),
    romPercent:Math.round(Math.max(0,Math.min(1,(angle-p.start)/(p.target-p.start)))*100),
    formScore:null,status:sustained?'warn':'tracking',feedback,voiceAlert,segments,arrows:[],checks,
    confidence:Math.round(quality(tracker.side)*100),side:tracker.side,
    angleBadge:{x:landmarks[ids[1]].x,y:landmarks[ids[1]].y,angle:Math.round(angle),label:'Angle'}};
}
