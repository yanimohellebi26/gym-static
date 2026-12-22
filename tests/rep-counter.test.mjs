import test from 'node:test';
import assert from 'node:assert/strict';
import {POSE_PROFILES} from '../dist/pose-analysis.js';
import {createRepCounter} from '../scripts/pose/rep-counter.mjs';
import {score,pairedInterval} from '../scripts/pose/evaluate-reps.mjs';

// Série sinusoïdale entre deux angles, échantillonnée toutes les stepMs.
function play(profile,{from,to,reps,periodMs=2500,stepMs=100,noise=()=>0}){
  const counter=createRepCounter(profile);
  for(let t=0;t<=reps*periodMs+300;t+=stepMs){
    const progress=t>reps*periodMs?0:(1-Math.cos(2*Math.PI*t/periodMs))/2;
    counter.push(from+(to-from)*progress+noise(t),t);
  }
  return counter.reps;
}

test('compte un squat dont l’angle projeté n’atteint jamais 105°',()=>{
  assert.equal(play(POSE_PROFILES.squat,{from:172,to:120,reps:5}),5);
});
test('compte les mouvements dont l’angle augmente vers la cible',()=>{
  assert.equal(play(POSE_PROFILES.overhead_press,{from:80,to:150,reps:4}),4);
});
test('ignore les petites oscillations debout',()=>{
  assert.equal(play(POSE_PROFILES.squat,{from:172,to:152,reps:6}),0);
});
test('résiste au bruit de mesure et à une analyse lente',()=>{
  assert.equal(play(POSE_PROFILES.squat,{from:170,to:95,reps:5,noise:t=>6*Math.sin(t*1.7)}),5);
  assert.equal(play(POSE_PROFILES.squat,{from:170,to:95,reps:5,stepMs:350}),5);
});
test('un mouvement coupé avant le retour ne compte pas',()=>{
  const counter=createRepCounter(POSE_PROFILES.squat);
  for(let t=0;t<=1200;t+=100)counter.push(170-70*t/1200,t);
  assert.equal(counter.reps,0);
});
test('scores : erreur moyenne, part à ±1 et intervalle apparié',()=>{
  const rows=[{count:5,current:0,peaks:5},{count:8,current:2,peaks:7},{count:3,current:0,peaks:3}];
  assert.deepEqual(score(rows,'peaks'),{n:3,mae:.33,withinOne:100,exact:67});
  assert.ok(pairedInterval(rows)[1]<0);
});
