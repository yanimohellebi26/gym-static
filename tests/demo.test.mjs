import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {demoState} from '../dist/demo.js';
import {progression,adaptProgramForGym,BUILTIN_PROGRAMS} from '../dist/domain.js';
import {nextRoutine} from '../dist/dashboard.js';

const catalogIds=JSON.parse(fs.readFileSync(new URL('../dist/data/exercises.json',import.meta.url),'utf8')).map(e=>e.id);

test('le carnet de démonstration passe la validation et couvre trois semaines de PPL',()=>{
  const now=new Date('2026-12-14T12:00:00');
  const state=demoState(catalogIds,now);
  assert.equal(state.sessions.length,9);
  assert.equal(state.draft,null);
  assert.equal(state.gymProfile,'on-air');
  assert.equal(state.activeProgramId,'prog-ppl');
  const dates=state.sessions.map(s=>s.date).sort();
  assert.equal(dates[0],'2026-11-24');
  assert.equal(dates.at(-1),'2026-12-12');
});

test('la démonstration montre une progression des charges',()=>{
  const points=progression(demoState(catalogIds).sessions,'developpe-couche-barre');
  assert.deepEqual(points.map(p=>p.weight),[60,62.5,65]);
});

test('chaque exercice de la prochaine séance a déjà une charge dans l’historique',()=>{
  const state=demoState(catalogIds),program=adaptProgramForGym(BUILTIN_PROGRAMS.find(p=>p.id===state.activeProgramId),state.gymProfile,new Set(catalogIds));
  for(const {exerciseId} of nextRoutine(program,state.sessions).exercises)assert.ok(progression(state.sessions,exerciseId).length,exerciseId);
});

test('ni le carnet d’exemple ni le carnet sans compte ne créent de client Supabase',()=>{
  const source=fs.readFileSync(new URL('../dist/account.js',import.meta.url),'utf8');
  const start=source.indexOf('export async function connectAccount'),client=source.indexOf('createClient(',start);
  assert.ok(source.indexOf("if(mode==='example')return openExample(ids);",start)<client);
  assert.ok(source.indexOf("if(mode==='guest')return openWithoutAccount(ids);",start)<client);
  assert.match(source,/export function saveAccount\(data\)\{\n  if\(mode==='example'\)return true;\n  if\(mode==='guest'\)\{/);
});
