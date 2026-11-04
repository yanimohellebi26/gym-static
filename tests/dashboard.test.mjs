import test from 'node:test';
import assert from 'node:assert/strict';
import {weekActivity,nextRoutine,sessionCompletion} from '../dist/dashboard.js';

test('la semaine traverse le changement d’année et ne compte pas les séances voisines',()=>{
  const sessions=['2026-12-27','2026-12-28','2027-01-01','2027-01-01','2027-01-04'].map(date=>({date}));
  const week=weekActivity(sessions,'2027-01-01');
  assert.deepEqual(week.map(d=>d.date),['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
  assert.equal(week.reduce((n,d)=>n+d.sessions.length,0),3);
  assert.equal(week.filter(d=>d.today).length,1);
  assert.equal(week[4].sessions.length,2);
});

test('le dimanche appartient à la semaine précédente et une semaine vide reste à zéro',()=>{
  const week=weekActivity([],'2026-11-08');
  assert.equal(week[0].date,'2026-11-02');
  assert.equal(week[6].today,true);
  assert.ok(week.every(d=>d.sessions.length===0));
  assert.equal(weekActivity([],'2024-02-29')[3].date,'2024-02-29');
});

test('la prochaine routine suit la dernière séance du programme et revient au début',()=>{
  const program={routines:[{id:'a',name:'Push'},{id:'b',name:'Pull'},{id:'c',name:'Legs'}]};
  const history=[
    {name:'Libre',date:'2026-11-04',startedAt:'2026-11-04T12:00:00Z'},
    {name:'Push',date:'2026-11-02',startedAt:'2026-11-02T12:00:00Z'},
    {name:'Pull',date:'2026-11-03',startedAt:'2026-11-03T12:00:00Z'}
  ];
  const copy=structuredClone(history);
  assert.equal(nextRoutine(program,history).id,'c');
  assert.deepEqual(history,copy);
  assert.equal(nextRoutine(program,[{name:'Legs',date:'2026-11-05',startedAt:'2026-11-05T12:00:00Z'}]).id,'a');
  assert.equal(nextRoutine(program,[]).id,'a');
  assert.equal(nextRoutine(null,history),null);
  assert.equal(nextRoutine({routines:[]},history),null);
});

test('l’avancement compte uniquement les séries validées, y compris à poids du corps',()=>{
  assert.deepEqual(sessionCompletion({exercises:[]}),{done:0,total:0,percent:0});
  const session={exercises:[{sets:[{weight:0,reps:10,completed:true},{weight:50,reps:5,completed:false}]},{sets:[{weight:null,reps:null,completed:false}]}]};
  assert.deepEqual(sessionCompletion(session),{done:1,total:3,percent:33});
  session.exercises[0].sets[0].completed=false;
  assert.equal(sessionCompletion(session).done,0);
});
