// Rendering/interaction regressions without a real account or network writes.
// These checks do not replace visual browser QA.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as domain from '../dist/domain.js';
import * as dashboard from '../dist/dashboard.js';
import * as training from '../dist/training.js';
import * as charge from '../dist/charge.js';
import * as i18n from '../dist/i18n.js';

const source=fs.readFileSync(new URL('../dist/app.js',import.meta.url),'utf8')
  .replace(/^import .*;\n/gm,'').replace(/\ntranslatePage\(\);\ninit\(\);/,'');
const catalog=JSON.parse(fs.readFileSync(new URL('../dist/data/exercises.json',import.meta.url),'utf8'));

function harness(notebook=domain.emptyState(),saveResult=true){
  const nodes=new Map();
  function node(key){
    if(!nodes.has(key))nodes.set(key,{
      innerHTML:'',textContent:'',dataset:{},attributes:{},classes:new Set(),
      classList:{toggle(name,on){const classes=nodes.get(key).classes;on?classes.add(name):classes.delete(name);}},
      setAttribute(name,value){this.attributes[name]=value;},
      querySelector(selector){return node(key+' '+selector);},
      addEventListener(){},close(){},focus(){},showModal(){},scrollIntoView(){}
    });
    return nodes.get(key);
  }
  let saves=0;
  const context=vm.createContext({
    ...domain,...dashboard,...training,...charge,...i18n,console,structuredClone,crypto:globalThis.crypto,
    setTimeout:()=>0,clearTimeout(){},setInterval(){},
    startPoseCoach(){},stopPoseCoach(){},setPoseCoachVoice(){},resetPoseCoachCounter(){},
    isNativeApp:()=>false,mobileHaptic(){},installMobileLifecycle:async()=>{},
    syncRestNotification(){},enableRestNotifications:async()=>'',
    saveAccount:()=>{saves++;return saveResult;},connectAccount:async()=>notebook,accountMode:()=>'account',guestRecovery:()=>null,
    document:{body:node('body'),querySelector:s=>s==='[data-set][aria-invalid="true"]'?null:node(s),querySelectorAll:()=>[],addEventListener(){}},
    window:{addEventListener(){}},location:{hash:'#session'},matchMedia:()=>({matches:false}),
    fixtureState:notebook,fixtureCatalog:catalog
  });
  vm.runInContext(source+`
    state=fixtureState;catalog=fixtureCatalog;baseCatalog=fixtureCatalog;byId=new Map(catalog.map(ex=>[ex.id,ex]));
    globalThis.testUI={render,homePage,programsPage,workoutPage,catalogPage,historyPage,progressPage,toggleSet,startRoutineWorkout,navMarkup,routineDetail,exerciseOptions,exerciseHistory,exerciseRestModal,setExerciseRest,moveExercise,finishSession,saveFinishedSession,handleMobileBack,updateTimer,setView:v=>{view=v;},confirmPending:()=>confirmAction?.()};
  `,context);
  return {ui:context.testUI,node,notebook,get saves(){return saves;}};
}

test('les cinq vues se rendent avec un carnet vide sans inventer d’activité',()=>{
  const {ui}=harness();
  for(const render of [ui.homePage,ui.programsPage,ui.catalogPage,ui.historyPage,ui.progressPage]){
    const html=render();assert.ok(html.includes('page-heading'));assert.ok(!html.includes('NaN'));
  }
  assert.match(ui.homePage(),/Commencer une séance libre/);
  assert.match(ui.historyPage(),/<strong>0<\/strong> séance/);
  assert.equal((ui.programsPage().match(/<details class="program-details"/g)||[]).length,domain.BUILTIN_PROGRAMS.length);
});

test('les détails de routine permettent de consulter chaque exercice et de lancer la bonne séance',()=>{
  const h=harness(),program=domain.BUILTIN_PROGRAMS[0],routine=program.routines[1];
  h.ui.routineDetail(program.id,routine.id);
  const content=h.node('#modal-content').innerHTML;
  assert.ok(content.includes(routine.name.replaceAll('&','&amp;')));
  for(const item of routine.exercises)assert.ok(content.includes(`data-id="${item.exerciseId}"`));
  assert.ok(content.includes(`data-program="${program.id}"`));
  assert.ok(content.includes(`data-routine="${routine.id}"`));
  assert.equal(h.notebook.draft,null,'consulter une routine ne démarre pas de séance');
  assert.equal(h.saves,0);
});

test('le programme actif propose une routine réelle et les noms restent du texte',()=>{
  const state=domain.emptyState();state.activeProgramId=domain.BUILTIN_PROGRAMS[0].id;
  state.sessions=[{...domain.newSession(),name:'<img src=x onerror=alert(1)>',endedAt:new Date().toISOString()}];
  const {ui}=harness(state),html=ui.homePage();
  assert.match(html,/data-action="start-routine"/);
  assert.ok(html.includes(`data-routine="${domain.BUILTIN_PROGRAMS[0].routines[0].id}"`));
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!html.includes('<img src=x'));
  assert.match(ui.programsPage(),/<details class="program-details" open>/);
});

test('lancer une routine ouvre une séance complète et actualise la navigation',()=>{
  const h=harness(),program=domain.BUILTIN_PROGRAMS[0],routine=program.routines[0];
  h.ui.startRoutineWorkout(program.id,routine.id);
  assert.equal(h.notebook.draft.name,routine.name);
  assert.equal(h.notebook.draft.exercises.length,routine.exercises.length);
  assert.match(h.node('#main').innerHTML,/workout-progress-bar/);
  assert.match(h.ui.navMarkup(),/Ma séance/);
  assert.equal(h.saves,1);
});

test('valider une série conserve le DOM de saisie et met à jour compteur et repos',()=>{
  const state=domain.emptyState();state.draft=domain.newSession();
  state.draft.exercises=[{id:'entry',exerciseId:catalog[0].id,sets:[{id:'set',weight:20,reps:10,completed:false}]}];
  const h=harness(state);h.ui.render();
  const before=h.node('#main').innerHTML;
  h.ui.toggleSet('entry','set');
  assert.equal(h.node('#main').innerHTML,before,'la page ne doit pas être reconstruite');
  assert.equal(h.node('#workout-progress-bar').value,1);
  assert.equal(h.node('#session-count').textContent,1);
  assert.equal(h.node('[data-set-row="set"] .complete-set').attributes['aria-pressed'],'true');
  assert.equal(state.timer.running,true);
  assert.equal(h.saves,1);
  h.ui.toggleSet('entry','set');
  assert.equal(h.node('#workout-progress-bar').value,0);
  assert.equal(h.node('[data-set-row="set"] .complete-set').attributes['aria-pressed'],'false');
});

test('une série incomplète ne progresse pas et ne déclenche aucune sauvegarde',()=>{
  const state=domain.emptyState();state.draft=domain.newSession();
  state.draft.exercises=[{id:'entry',exerciseId:catalog[0].id,sets:[{id:'set',weight:null,reps:10,completed:false}]}];
  const h=harness(state);h.ui.toggleSet('entry','set');
  assert.equal(state.draft.exercises[0].sets[0].completed,false);
  assert.equal(state.timer,null);assert.equal(h.saves,0);
});


test('les options secondaires sont dans un panneau et l’historique reste accessible sans quitter la séance',()=>{
  const state=domain.emptyState();state.draft=domain.newSession();
  state.draft.exercises=[{id:'entry',exerciseId:catalog[0].id,sets:[{id:'set',weight:20,reps:10,completed:false}]}];
  const h=harness(state),html=h.ui.workoutPage();
  assert.match(html,/data-action="exercise-options"/);assert.match(html,/data-action="exercise-history"/);
  assert.doesNotMatch(html,/data-action="pose-coach"|data-action="remove-exercise"/);
  h.ui.exerciseOptions('entry');assert.match(h.node('#modal-content').innerHTML,/data-action="pose-coach"/);
  h.ui.exerciseHistory('entry');assert.match(h.node('#modal-content').innerHTML,/Pas encore de séance/);assert.equal(h.saves,0);
});

test('le repos personnalisé et sa désactivation sont appliqués à la série suivante',()=>{
  const state=domain.emptyState();state.draft=domain.newSession();
  state.draft.exercises=[{id:'entry',exerciseId:catalog[0].id,sets:[{id:'set',weight:20,reps:10,completed:false}]}];
  const h=harness(state);h.ui.setExerciseRest('entry','180');h.ui.toggleSet('entry','set');
  assert.equal(state.timer.durationMs,180000);
  h.ui.toggleSet('entry','set');h.ui.setExerciseRest('entry','0');h.ui.toggleSet('entry','set');
  assert.equal(state.timer,null);
  h.ui.setExerciseRest('entry','default');assert.equal(state.settings.exerciseRest[catalog[0].id],undefined);
});

test('réordonner les exercices préserve les séries et leurs identifiants',()=>{
  const state=domain.emptyState();state.draft=domain.newSession();
  state.draft.exercises=[0,1].map(i=>({id:'entry'+i,exerciseId:catalog[i].id,sets:[{id:'set'+i,weight:20,reps:10,completed:i===0}]}));
  const h=harness(state),original=state.draft.exercises[0];h.ui.moveExercise('entry0',1);
  assert.equal(state.draft.exercises[1],original);assert.equal(original.sets[0].completed,true);assert.equal(h.saves,1);
  h.ui.moveExercise('entry0',1);assert.equal(h.saves,1,'la limite de liste ne déclenche pas d’écriture');
});

test('la barre de reprise apparaît dans les autres onglets même sans repos',()=>{
  const state=domain.emptyState();state.draft=domain.newSession();state.draft.name='Push <test>';
  const h=harness(state);h.ui.setView('history');h.ui.updateTimer();
  assert.match(h.node('#timer-dock').innerHTML,/Reprendre/);assert.match(h.node('#timer-dock').innerHTML,/Push &lt;test&gt;/);
  h.ui.setView('session');h.ui.updateTimer();assert.equal(h.node('#timer-dock').innerHTML,'');
});

test('terminer avec des séries non validées exige un choix puis affiche un bilan réel',()=>{
  const state=domain.emptyState();state.draft=domain.newSession();
  state.draft.exercises=[{id:'entry',exerciseId:catalog[0].id,sets:[{id:'done',weight:20,reps:10,completed:true},{id:'pending',weight:50,reps:10,completed:false}]}];
  const h=harness(state);h.ui.finishSession();assert.equal(state.sessions.length,0);assert.ok(state.draft);
  assert.match(h.node('#modal-content').innerHTML,/1 série reste non réalisée/);
  h.ui.confirmPending();assert.equal(state.draft,null);assert.equal(state.sessions.length,1);
  assert.match(h.node('#modal-content').innerHTML,/Séance terminée/);assert.doesNotMatch(h.node('#modal-content').innerHTML,/nouveau record/);
});

test('un échec de sauvegarde à la fin conserve la séance ouverte',()=>{
  const state=domain.emptyState();state.draft=domain.newSession();
  state.draft.exercises=[{id:'entry',exerciseId:catalog[0].id,sets:[{id:'set',weight:20,reps:10,completed:true}]}];
  const draft=state.draft,h=harness(state,false);h.ui.finishSession();
  assert.equal(state.draft,draft);assert.equal(state.sessions.length,0);assert.match(h.node('#toast').textContent,/Enregistrement impossible/);
});
