import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState,newSession,newSet,completedSets,validSet,numberValue,lastPerformance,progression,duplicateSession,startTimer,remainingSeconds,pauseTimer,resumeTimer,makeBackup,parseBackup,loadState,validateState,matchRecognizedExercises,validateCustomExercise,BUILTIN_PROGRAMS,GYM_PROFILES,getGymProfile,getGymMachineLabel,adaptProgramForGym,encodeShareCode,decodeShareCode,sessionFromRoutine,validateProgram,calculateAngle,classifyExerciseMovement,createPoseTracker,evaluatePoseFrame,STORAGE_KEY} from '../dist/domain.js';

const catalog=['bench','pushup'];
function fixture(){
  const state=emptyState();
  const s={...newSession(),name:'Séance haut du corps',date:'2026-11-02',startedAt:'2026-11-02T10:00:00.000Z',endedAt:'2026-11-02T11:00:00.000Z',notes:'Machine réglée sur 3. Énergie : bonne.',exercises:[{id:'exercise-1',exerciseId:'bench',sets:[{...newSet(),weight:22.5,reps:12,completed:true},{...newSet(),weight:25,reps:8,completed:true},{...newSet(),weight:40,reps:1,completed:false}]}]};
  state.sessions.push(s);return state;
}
test('une charge décimale française et le poids du corps sont acceptés, une série incomplète ne l’est pas',()=>{
  assert.equal(numberValue('22,5'),22.5);assert.equal(numberValue(''),null);assert.equal(numberValue('abc'),null);
  assert.equal(validSet({reps:12,weight:0}),true);
  for(const set of [{reps:0,weight:10},{reps:2.5,weight:10},{reps:10,weight:-1},{reps:10,weight:null}])assert.equal(validSet(set),false);
});
test('la sauvegarde restaure exactement l’historique, le brouillon, les notes et le repos',()=>{
  const state=fixture();state.draft=newSession();state.draft.notes='<script>Cette note reste du texte</script>';state.timer=startTimer(90,10000);
  assert.deepEqual(parseBackup(makeBackup(state),catalog),state);
});
test('une copie de séance conserve les charges mais repart avec zéro série réalisée',()=>{
  const source=fixture().sessions[0],copy=duplicateSession(source);
  assert.equal(completedSets(copy).length,0);assert.notEqual(copy.id,source.id);assert.equal(copy.endedAt,null);assert.equal(copy.exercises[0].sets[1].weight,25);
  assert.notEqual(copy.exercises[0].sets[0].id,source.exercises[0].sets[0].id);
  copy.exercises[0].sets[0].weight=99;assert.equal(source.exercises[0].sets[0].weight,22.5);
});
test('les statistiques ignorent une série non réalisée même si sa charge est plus élevée',()=>{
  const state=fixture(),points=progression(state.sessions,'bench');
  assert.equal(completedSets(state.sessions[0]).length,2);
  assert.deepEqual(points.map(p=>({weight:p.weight,reps:p.reps,sets:p.sets})),[{weight:25,reps:8,sets:2}]);
  assert.equal(lastPerformance(state.sessions,'bench').sets.length,2);
});
test('la progression est datée et départage les charges identiques par les répétitions',()=>{
  const state=fixture(),second=duplicateSession(state.sessions[0]);second.date='2026-11-03';second.endedAt='2026-11-03T11:00:00Z';
  second.exercises[0].sets[0]={...second.exercises[0].sets[0],weight:25,reps:10,completed:true};second.exercises[0].sets[1].completed=true;
  state.sessions.unshift(second);assert.deepEqual(progression(state.sessions,'bench').map(p=>p.reps),[8,10]);
  assert.equal(lastPerformance(state.sessions,'bench').date,'2026-11-03');assert.equal(lastPerformance(state.sessions,'bench',second.id).date,'2026-11-02');
});
test('un minuteur suit le temps réel après mise en arrière-plan et après reprise',()=>{
  const timer=startTimer(90,1000);assert.equal(remainingSeconds(timer,31000),60);assert.equal(remainingSeconds(timer,120000),0);
  const paused=pauseTimer(timer,31000);assert.equal(remainingSeconds(paused,200000),60);
  const resumed=resumeTimer(paused,200000);assert.equal(remainingSeconds(resumed,225000),35);
});
test('un stockage corrompu n’est jamais réécrit silencieusement',()=>{
  let writes=0;const storage={getItem:key=>{assert.equal(key,STORAGE_KEY);return '{corrupted';},setItem:()=>writes++};
  const result=loadState(storage,catalog);assert.ok(result.error);assert.equal(result.raw,'{corrupted');assert.equal(writes,0);
});
test('un stockage interdit produit une erreur récupérable',()=>{
  const result=loadState({getItem(){throw new Error('SecurityError');}},catalog);assert.ok(result.error);assert.deepEqual(result.state,emptyState());
});
test('les sauvegardes invalides sont rejetées avant toute restauration',()=>{
  assert.throws(()=>parseBackup('{invalide',catalog),/JSON/);
  assert.throws(()=>parseBackup(JSON.stringify({app:'other',version:1}),catalog),/SÉRIE/);
  const cases=[
    s=>s.version=2,
    s=>s.sessions[0].exercises[0].exerciseId='unknown',
    s=>s.sessions[0].exercises[0].sets[0].weight=-20,
    s=>s.sessions[0].exercises[0].sets[0].reps=1.5,
    s=>s.sessions[0].exercises[0].sets[0].weight='25',
    s=>s.sessions[0].date='2026-02-30',
    s=>s.sessions[0].exercises[0].sets[1].id=s.sessions[0].exercises[0].sets[0].id,
    s=>s.sessions[0].exercises[0].sets.forEach(v=>v.completed=false),
    s=>s.settings.restSeconds=0
  ];
  for(const change of cases){const s=fixture();change(s);assert.throws(()=>parseBackup(makeBackup(s),catalog));}
});
test('les valeurs saisies restent indépendantes des données du fichier importé',()=>{
  const original=fixture(),parsed=validateState(original,catalog);parsed.sessions[0].notes='modifiée';parsed.sessions[0].exercises[0].sets[0].weight=10;
  assert.equal(original.sessions[0].exercises[0].sets[0].weight,22.5);assert.notEqual(original.sessions[0].notes,parsed.sessions[0].notes);
});
test('la reconnaissance de machine associe les exercices du catalogue et crée un exercice personnalisé si inédit',()=>{
  const sampleCatalog=[
    {id:'presse-cuisses',name:'Presse à cuisses',englishName:'Leg Press',group:'Jambes',muscles:['Quadriceps'],equipment:'Machine',weightMode:'total',essential:true,images:['a.jpg','b.jpg'],imageLabels:['1','2'],steps:['a','b','c'],tip:'Conseil'},
    {id:'calf-press-on-the-leg-press-machine',name:'Mollets à la presse à cuisses',englishName:'Calf Press On The Leg Press Machine',group:'Compléments',muscles:['Mollets'],equipment:'Machine',weightMode:'total',essential:false,images:['c.jpg','d.jpg'],imageLabels:['1','2'],steps:['a','b','c'],tip:'Conseil'}
  ];
  const aiResult={
    isGymEquipment:true,
    machineName:'Presse à cuisses 45°',
    englishMachineName:'Leg Press',
    equipmentCategory:'Machine',
    searchKeywords:['leg press'],
    exercises:[
      {exerciseId:'presse-cuisses',name:'Presse à cuisses',englishName:'Leg Press',group:'Jambes',muscles:['Quadriceps'],equipment:'Machine',weightMode:'total',isPrimary:true,machineHowTo:'Pieds au centre du plateau.',steps:['1','2','3'],tip:'Dos calé'},
      {exerciseId:'calf-press-on-the-leg-press-machine',name:'Mollets à la presse à cuisses',englishName:'Calf Press On The Leg Press Machine',group:'Compléments',muscles:['Mollets'],equipment:'Machine',weightMode:'total',isPrimary:false,machineHowTo:'Pointes des pieds en bas du plateau.',steps:['1','2','3'],tip:'Amplitude complète'},
      {exerciseId:'presse-pieds-hauts-fessiers',name:'Presse pieds hauts (ciblage fessiers)',englishName:'High Foot Placement Leg Press',group:'Jambes',muscles:['Fessiers','Ischio-jambiers'],equipment:'Machine',weightMode:'total',isPrimary:false,machineHowTo:'Place tes pieds en haut du plateau.',steps:['1','2','3'],tip:'Pousse par les talons'}
    ]
  };
  const matched=matchRecognizedExercises(aiResult,sampleCatalog);
  assert.equal(matched[0].id,'presse-cuisses');
  assert.equal(matched[0].isCustom,false);
  assert.equal(matched[1].id,'calf-press-on-the-leg-press-machine');
  assert.equal(matched[2].isCustom,true);
  assert.equal(matched[2].name,'Presse pieds hauts (ciblage fessiers)');

  const state=fixture();
  const custom=validateCustomExercise(matched[2]);
  state.customExercises=[custom];
  state.sessions[0].exercises.push({id:'ex-custom-entry',exerciseId:custom.id,sets:[{...newSet(),weight:80,reps:10,completed:true}]});
  const restored=parseBackup(makeBackup(state),catalog);
  assert.equal(restored.customExercises.length,1);
  assert.equal(restored.customExercises[0].id,custom.id);
});
test('les programmes existants et personnalisés génèrent des séances pré-remplies et sont sauvegardés',()=>{
  assert.ok(BUILTIN_PROGRAMS.length>=5);
  const state=fixture();
  const customProg=validateProgram({
    id:'prog-perso-1',
    name:'Mon Programme Haut/Bas',
    frequency:'4 séances / sem.',
    description:'Objectif force',
    routines:[
      {id:'rt-1',name:'Séance Haut',exercises:[{exerciseId:'bench',setsCount:4},{exerciseId:'pushup',setsCount:3}]}
    ]
  },new Set(catalog));
  state.programs=[customProg];
  state.activeProgramId='prog-perso-1';

  const restored=parseBackup(makeBackup(state),catalog);
  assert.equal(restored.programs.length,1);
  assert.equal(restored.activeProgramId,'prog-perso-1');

  const catalogById=new Map([
    ['bench',{id:'bench',weightMode:'total'}],
    ['pushup',{id:'pushup',weightMode:'bodyweight'}]
  ]);
  const generated=sessionFromRoutine(customProg.routines[0],catalogById,state.sessions);
  assert.equal(generated.name,'Séance Haut');
  assert.equal(generated.exercises.length,2);
  assert.equal(generated.exercises[0].sets.length,4);
  assert.equal(generated.exercises[0].sets[0].weight,22.5);
  assert.equal(generated.exercises[0].sets[1].weight,25);
  assert.equal(generated.exercises[0].sets.every(s=>!s.completed),true);
  assert.equal(generated.exercises[1].sets[0].weight,0);
});
test('le coach posture biomécanique compte les répétitions et génère des flèches vertes ou rouges selon la forme',()=>{
  assert.equal(calculateAngle({x:0,y:0},{x:0,y:1},{x:1,y:1}),90);
  assert.equal(classifyExerciseMovement({id:'squat-barre',name:'Squat barre',group:'Jambes'}),'squat');
  assert.equal(classifyExerciseMovement({id:'curl-barre',name:'Curl barre',group:'Bras'}),'curl');

  const tracker=createPoseTracker({id:'squat-barre',name:'Squat barre',group:'Jambes'});
  const makeLandmarks=(kneeX,hipY,shX)=>{
    const pts=Array.from({length:33},()=>({x:0.5,y:0.5,visibility:0.99}));
    pts[11]={x:shX,y:0.25,visibility:0.99};pts[12]={x:shX,y:0.25,visibility:0.99};
    pts[23]={x:0.5,y:hipY,visibility:0.99};pts[24]={x:0.5,y:hipY,visibility:0.99};
    pts[25]={x:kneeX,y:0.7,visibility:0.99};pts[26]={x:kneeX,y:0.7,visibility:0.99};
    pts[27]={x:0.5,y:0.92,visibility:0.99};pts[28]={x:0.5,y:0.92,visibility:0.99};
    return pts;
  };
  // Position deboutalignée -> flèche verte
  const stand=evaluatePoseFrame(makeLandmarks(0.5,0.48,0.5),tracker);
  assert.equal(stand.status,'good');
  assert.ok(stand.arrows.some(a=>a.color==='green'));

  // Position basse squat propre -> phase bottom
  const bottom=evaluatePoseFrame(makeLandmarks(0.68,0.68,0.52),tracker);
  assert.equal(bottom.phase,'bottom');

  // Remontée complète -> 1 répétition comptée
  const up=evaluatePoseFrame(makeLandmarks(0.5,0.48,0.5),tracker);
  assert.equal(up.reps,1);

  // Squat avec buste trop penché -> flèche rouge d’alerte
  const badLean=evaluatePoseFrame(makeLandmarks(0.65,0.65,0.92),tracker);
  assert.equal(badLean.status,'bad');
  assert.ok(badLean.arrows.some(a=>a.color==='red'));
});
test('les profils de salle (On Air, Fitness Park, Basic-Fit, Maison) adaptent les programmes et les machines',()=>{
  const gymIds=GYM_PROFILES.map(g=>g.id);
  assert.deepEqual(gymIds,['on-air','fitness-park','basic-fit','home-dumbbells','home-bodyweight']);
  assert.equal(getGymProfile('on-air').shortName,'On Air');
  assert.match(getGymMachineLabel('presse-cuisses','fitness-park'),/Technogym/);
  assert.match(getGymMachineLabel('smith-machine-bench-press','basic-fit'),/Smith Machine/);

  const ppl=BUILTIN_PROGRAMS.find(p=>p.id==='prog-ppl');
  const adaptedBasicFit=adaptProgramForGym(ppl,'basic-fit');
  assert.equal(adaptedBasicFit.adaptedForGym,'Basic-Fit');
  assert.equal(adaptedBasicFit.routines[0].exercises[0].exerciseId,'smith-machine-bench-press');

  const adaptedHome=adaptProgramForGym(ppl,'home-dumbbells');
  assert.equal(adaptedHome.routines[0].exercises[0].exerciseId,'developpe-couche-halteres');
  assert.equal(adaptedHome.routines[1].exercises[0].exerciseId,'tractions');

  const state=fixture();
  state.gymProfile='on-air';
  const restored=parseBackup(makeBackup(state),catalog);
  assert.equal(restored.gymProfile,'on-air');
});
test('un programme ou une séance peut être privé ou partagé par code (SERIE-P- / SERIE-S-)',()=>{
  const prog=validateProgram({
    id:'prog-share-1',
    name:'Programme Force Ami',
    frequency:'3 séances / sem.',
    description:'Objectif explosivité',
    visibility:'shared',
    routines:[
      {id:'rt-s1',name:'Séance Haut',exercises:[{exerciseId:'bench',setsCount:4},{exerciseId:'pushup',setsCount:3}]}
    ]
  },new Set(catalog));
  assert.equal(prog.visibility,'shared');

  const pCode=encodeShareCode('program',prog,catalog);
  assert.match(pCode,/^SERIE-P-/);
  const decodedProg=decodeShareCode(`https://gym-static-kohl.vercel.app/?share=${pCode}`,catalog);
  assert.equal(decodedProg.type,'program');
  assert.equal(decodedProg.program.name,'Programme Force Ami');
  assert.equal(decodedProg.program.routines[0].exercises[0].exerciseId,'bench');
  assert.equal(decodedProg.program.routines[0].exercises[0].setsCount,4);

  const state=fixture();
  state.sessions[0].visibility='shared';
  const sCode=encodeShareCode('session',state.sessions[0],catalog);
  assert.match(sCode,/^SERIE-S-/);
  const decodedSess=decodeShareCode(sCode,catalog);
  assert.equal(decodedSess.type,'session');
  assert.equal(decodedSess.session.name,'Séance haut du corps');
  assert.equal(decodedSess.session.exercises[0].exerciseId,'bench');
  assert.equal(decodedSess.session.exercises[0].sets[0].weight,22.5);
  assert.equal(decodedSess.session.exercises[0].sets[0].completed,false);

  state.programs=[prog];
  const restored=parseBackup(makeBackup(state),catalog);
  assert.equal(restored.sessions[0].visibility,'shared');
  assert.equal(restored.programs[0].visibility,'shared');
});
