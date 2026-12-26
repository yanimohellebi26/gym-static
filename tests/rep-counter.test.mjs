import test from 'node:test';
import assert from 'node:assert/strict';
import {POSE_PROFILES} from '../dist/pose-analysis.js';
import {createRepCounter} from '../scripts/pose/rep-counter.mjs';
import {score,pairedInterval,summarize} from '../scripts/pose/evaluate-reps.mjs';

// Squelette plan, dessiné à partir de l'angle voulu à l'articulation suivie. L'autre côté est masqué, sauf si on le demande.
const UPPER=.15,LEG=.22,TORSO=.28;
const bone=(from,length,degrees)=>({x:from.x+length*Math.sin(degrees*Math.PI/180),y:from.y+length*Math.cos(degrees*Math.PI/180)}); // 0° : vers le bas
function skeleton(name,value,{lean=0,raised=false,drop=0}={}){
  const bend=180-value;
  if(name==='squat'){
    const ankle={x:.5,y:.95},knee=bone(ankle,LEG,180-bend/2),hip=bone(knee,LEG,180+bend/2),shoulder=bone(hip,TORSO,180-bend/3);
    const elbow=bone(shoulder,UPPER,0);
    return {shoulder,elbow,wrist:bone(elbow,UPPER,0),hip,knee,ankle};
  }
  if(name==='pushup'){ // mains au sol, corps horizontal : l'épaule descend quand le coude plie
    const wrist={x:.3,y:.8-drop},reach=2*UPPER*Math.sin(value*Math.PI/360),shoulder={x:.3,y:wrist.y-reach};
    return {shoulder,elbow:{x:.3+UPPER*Math.cos(value*Math.PI/360),y:wrist.y-reach/2},wrist,hip:{x:.3+TORSO,y:.72-drop},knee:{x:.3+TORSO+LEG,y:.76-drop},ankle:{x:.3+TORSO+2*LEG,y:.8-drop}};
  }
  const hip={x:.5,y:.6},shoulder=bone(hip,TORSO,180-lean);
  const upper=name==='overhead_press'?180-value/2:name==='overhead_triceps'&&raised?180:0;
  const elbow=bone(shoulder,UPPER,name==='overhead_press'?90+(value-90)/2:upper);
  const wrist=name==='overhead_press'?{x:shoulder.x,y:elbow.y-Math.sqrt(Math.max(0,UPPER**2-(elbow.x-shoulder.x)**2))}:bone(elbow,UPPER,upper+bend);
  return {shoulder,elbow,wrist,hip,knee:bone(hip,LEG,0),ankle:bone(hip,2*LEG,0)};
}
const IDS={shoulder:11,elbow:13,wrist:15,hip:23,knee:25,ankle:27};
function pose(profile,angle,{other=null,...options}={}){
  const lm=Array.from({length:33},()=>({x:.5,y:.5,visibility:0}));
  const draw=(side,value)=>{for(const [k,q] of Object.entries(skeleton(profile.pattern,value,options)))lm[IDS[k]+side]={...q,visibility:.9};};
  // Le côté masqué suit le corps : MediaPipe estime toujours sa position.
  draw(1,other??angle);if(other===null)for(const i of Object.values(IDS))lm[i+1].visibility=.1;
  draw(0,angle);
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
  const profile={...POSE_PROFILES[name],pattern:name},counter=createRepCounter(profile,{exerciseId:parts[0].id});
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
  assert.equal(play('curl',{from:160,to:50,reps:4,other:172}),4);
});
test('se mettre au sol avant la série ne bloque pas le compte',()=>{
  const profile={...POSE_PROFILES.pushup,pattern:'pushup'},counter=createRepCounter(profile);
  for(let t=0;t<1500;t+=100)counter.push(pose(profile,165,{drop:.6*(1-t/1500)}),t);
  for(const [t,angle] of series({from:165,to:70,reps:6,start:1500}))counter.push(pose(profile,angle),t);
  assert.equal(counter.reps,6);
});
test('un angle de coude illisible n’empêche pas de compter les pompes',()=>{
  const profile={...POSE_PROFILES.pushup,pattern:'pushup'},counter=createRepCounter(profile);
  for(const [t,angle] of series({from:165,to:70,reps:5})){const lm=pose(profile,angle);lm[13]={...lm[13],x:.3};counter.push(lm,t);}
  assert.equal(counter.reps,5);
});
test('des gestes de repos ne passent pas pour l’exercice choisi',()=>{
  assert.equal(play('row',{from:160,to:70,reps:4,lean:40,id:'rowing-haltere'}),4);
  assert.equal(play('row',{from:160,to:70,reps:4,id:'rowing-haltere'}),0);          // debout, buste droit
  assert.equal(play('row',{from:160,to:70,reps:4,id:'tirage-horizontal'}),4);       // assis à la poulie : le buste reste droit
  assert.equal(play('overhead_triceps',{from:80,to:165,reps:4,raised:true}),4);
  assert.equal(play('overhead_triceps',{from:80,to:165,reps:4}),0);                 // coudes le long du corps
  assert.equal(play('curl',{from:160,to:50,reps:4,id:'curl-barre'}),4);
  assert.equal(play('curl',{from:80,to:20,reps:4,id:'curl-barre'}),0);              // mains déjà plus hautes que le coude, bras jamais descendus
});
test('aucune pompe ne compte quand la personne est debout',()=>{
  assert.equal(play('pushup',{from:165,to:70,reps:4}),4);
  // Un squat, coudes pliés au même rythme, filmé avec l'exercice « pompes ».
  const profile={...POSE_PROFILES.pushup,pattern:'pushup'},counter=createRepCounter(profile);
  for(const [t,angle] of series({from:165,to:70,reps:4}))counter.push(pose({...profile,pattern:'curl'},angle),t);
  assert.equal(counter.reps,0);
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
