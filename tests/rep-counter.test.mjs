import test from 'node:test';
import assert from 'node:assert/strict';
import {POSE_PROFILES} from '../dist/pose-analysis.js';
import {createRepCounter} from '../scripts/pose/rep-counter.mjs';
import {score,pairedInterval,summarize} from '../scripts/pose/evaluate-reps.mjs';

// Bras ou jambe dessinés à partir de l'angle voulu à l'articulation ; l'autre côté est masqué.
const JOINTS={elbow:[11,13,15],knee:[23,25,27]};
function pose(profile,angle,{other=null,standing=false}={}){
  const lm=Array.from({length:33},()=>({x:.5,y:.5,visibility:0}));
  const draw=(offset,value)=>{
    const [a,b,c]=JOINTS[profile.joint],r=value*Math.PI/180;
    lm[a+offset]={x:.5,y:.3,visibility:.9};lm[b+offset]={x:.5,y:.5,visibility:.9};lm[c+offset]={x:.5+.2*Math.sin(r),y:.5-.2*Math.cos(r),visibility:.9};
  };
  if(standing)for(const [i,y] of [[23,.5],[25,.7],[27,.9]])lm[i]=lm[i+1]={x:.5,y,visibility:.9};
  draw(0,angle);if(other!==null)draw(1,other);
  if(standing)lm[12]={...lm[11],visibility:0};
  return lm;
}
// Série sinusoïdale entre deux angles, analysée toutes les stepMs.
function series({from,to,reps,periodMs=2500,stepMs=100,noise=()=>0,start=0}){
  const frames=[];
  for(let t=0;t<=reps*periodMs+300;t+=stepMs){
    const progress=t>reps*periodMs?0:(1-Math.cos(2*Math.PI*t/periodMs))/2;
    frames.push([start+t,from+(to-from)*progress+noise(t)]);
  }
  return frames;
}
function play(name,...parts){
  const profile={...POSE_PROFILES[name],pattern:name},counter=createRepCounter(profile);
  for(const part of parts)for(const [t,angle] of series(part))counter.push(pose(profile,angle,part),t);
  return counter.reps;
}

test('compte un squat dont l’angle projeté n’atteint jamais 105°',()=>{
  assert.equal(play('squat',{from:172,to:120,reps:5}),5);
});
test('compte les mouvements dont l’angle augmente vers la cible',()=>{
  assert.equal(play('overhead_press',{from:80,to:150,reps:4}),4);
});
test('ignore les petites oscillations debout',()=>{
  assert.equal(play('squat',{from:172,to:152,reps:6}),0);
});
test('résiste au bruit de mesure, à un saut de repère et à une analyse lente ou rapide',()=>{
  const squat={from:170,to:95,reps:5};
  assert.equal(play('squat',{...squat,noise:t=>6*Math.sin(t*1.7)}),5);
  assert.equal(play('squat',{...squat,noise:t=>t===2500||t===6100?-90:0}),5);
  assert.equal(play('squat',{...squat,stepMs:300}),5);
  assert.equal(play('squat',{...squat,stepMs:33}),5);
});
test('un geste isolé ne compte pas ; deux répétitions proches comptent ensemble',()=>{
  assert.equal(play('curl',{from:160,to:50,reps:1}),0);
  assert.equal(play('curl',{from:160,to:50,reps:2}),2);
});
test('un mouvement coupé avant le retour ne compte pas',()=>{
  const profile={...POSE_PROFILES.squat,pattern:'squat'},counter=createRepCounter(profile);
  for(const [t,angle] of series({from:170,to:100,reps:3}))if(t<=6200)counter.push(pose(profile,angle),t);
  assert.equal(counter.reps,2);
});
test('une courte perte de suivi ne remet pas la série à zéro',()=>{
  const profile={...POSE_PROFILES.squat,pattern:'squat'},counter=createRepCounter(profile);
  for(const [t,angle] of series({from:170,to:95,reps:5}))counter.push(t>5000&&t<5600?null:pose(profile,angle),t);
  assert.equal(counter.reps,5);
});
test('suit le côté qui bouge, même si l’autre reste visible',()=>{
  assert.equal(play('squat',{from:170,to:95,reps:4,other:172}),4);
});
test('aucune pompe ne compte quand la personne est debout',()=>{
  assert.equal(play('pushup',{from:165,to:70,reps:4}),4);
  assert.equal(play('pushup',{from:165,to:70,reps:4,standing:true}),0);
});
test('après une longue pause, un geste isolé ne s’ajoute pas à la série',()=>{
  assert.equal(play('curl',{from:160,to:50,reps:3},{from:160,to:50,reps:1,start:20000}),3);
});
test('le gain n’est pas net si les répétitions fantômes augmentent trop au repos',()=>{
  const sets=[1,2,3].map(()=>({exerciseId:'pompes',count:5,current:0,peaks:5}));
  assert.equal(summarize(sets,[{current:0,peaks:0},{current:0,peaks:1}]).clearGain,true);
  assert.equal(summarize(sets,[{current:0,peaks:1},{current:0,peaks:1}]).clearGain,false);
});
test('scores : erreur moyenne, part à ±1 et intervalle apparié',()=>{
  const rows=[{count:5,current:0,peaks:5},{count:8,current:2,peaks:7},{count:3,current:0,peaks:3}];
  assert.deepEqual(score(rows,'peaks'),{n:3,mae:.33,withinOne:100,exact:67});
  assert.ok(pairedInterval(rows)[1]<0);
  // Une seule séance : le tirage par groupe ne laisse aucune variation.
  const [low,high]=pairedInterval(rows.map(r=>({...r,group:'w00'})));
  assert.equal(low,high);
});
