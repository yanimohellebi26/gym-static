import test from 'node:test';
import assert from 'node:assert/strict';
import {exerciseRestSeconds,workoutRecap} from '../dist/training.js';
import {emptyState,newSession,newSet,validateState,makeBackup,parseBackup} from '../dist/domain.js';

const session=(day,weight=20,reps=10)=>({id:day,startedAt:`2026-11-${day}T10:00:00Z`,endedAt:`2026-11-${day}T10:35:00Z`,exercises:[{exerciseId:'squat',sets:[{weight,reps,completed:true}]}]});
test('les repos explicites prennent le dessus sur le défaut, y compris zéro',()=>{
  const settings={restSeconds:90,autoRest:true,exerciseRest:{squat:180,pompes:0}};
  assert.equal(exerciseRestSeconds('squat',settings),180);assert.equal(exerciseRestSeconds('pompes',settings),0);assert.equal(exerciseRestSeconds('row',settings),90);
  settings.autoRest=false;assert.equal(exerciseRestSeconds('row',settings),0);assert.equal(exerciseRestSeconds('squat',settings),180);
});
test('les préférences de repos survivent à la sauvegarde sans casser les anciens carnets',()=>{
  const state=emptyState();assert.deepEqual(validateState(state,['squat']),state);
  state.settings.exerciseRest={squat:180,pompes:0};state.draft=newSession();state.draft.exercises=[{id:'entry',exerciseId:'squat',sets:[newSet()]}];
  assert.deepEqual(parseBackup(makeBackup(state),['squat','pompes']),state);
  state.settings.exerciseRest.squat=-1;assert.throws(()=>validateState(state,['squat','pompes']),/repos/);
  state.settings.exerciseRest.squat=601;assert.throws(()=>validateState(state,['squat','pompes']),/repos/);
});
test('le bilan ignore les séries non réalisées et les séances futures',()=>{
  const current=session('04',30);current.exercises[0].sets.push({weight:100,reps:20,completed:false});
  const recap=workoutRecap(current,[session('03',20),session('05',50),current]);
  assert.equal(recap.sets,1);assert.equal(recap.exercises,1);assert.equal(recap.reps,10);assert.equal(recap.seconds,2100);
  assert.deepEqual(recap.records,[{exerciseId:'squat',kind:'weight',value:30,previous:20}]);
  assert.equal(workoutRecap(current,[]).records.length,0);
  assert.equal(workoutRecap(current,[session('03',30)]).records.length,0);
});
test('à poids du corps le record porte sur les répétitions',()=>{
  assert.deepEqual(workoutRecap(session('04',0,15),[session('03',0,12)]).records,[{exerciseId:'squat',kind:'reps',value:15,previous:12}]);
  assert.equal(workoutRecap(session('04',0,15),[session('03',10,12)]).records.length,0);
});
