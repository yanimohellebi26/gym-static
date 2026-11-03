import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState,newSession,newSet,completedSets,validSet,numberValue,lastPerformance,progression,duplicateSession,startTimer,remainingSeconds,pauseTimer,resumeTimer,makeBackup,parseBackup,loadState,validateState,STORAGE_KEY} from '../dist/domain.js';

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
