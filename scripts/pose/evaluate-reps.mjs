// Compare le comptage de l'application (dist/pose-analysis.js) au comptage par pics et creux.
//   node scripts/pose/evaluate-reps.mjs repcount <dossier de extract-landmarks.py> [sortie.json]
//   node scripts/pose/evaluate-reps.mjs clips        (six clips de docs/POSE-VIDEO-VALIDATION.md)
// Réglage sur « train » seulement, un seul jeu de paramètres pour tous les exercices ; chiffres sur « test ».
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createPoseTracker,evaluatePoseFrame,getPoseProfile} from '../../dist/pose-analysis.js';
import {countReps,DEFAULTS} from './rep-counter.mjs';

export function currentCount(frames,exerciseId,{width,height}){
  const tracker=createPoseTracker({id:exerciseId});
  // L'application n'accepte que des temps strictement croissants.
  for(const {t,landmarks} of frames)evaluatePoseFrame(landmarks,tracker,{timestamp:t,width,height});
  return tracker.reps;
}
const mean=l=>l.reduce((a,b)=>a+b,0)/l.length;
export function score(rows,key){
  const errors=rows.map(r=>Math.abs(r[key]-r.count));
  return {n:rows.length,mae:+mean(errors).toFixed(2),withinOne:Math.round(100*mean(errors.map(e=>e<=1?1:0))),exact:Math.round(100*mean(errors.map(e=>e===0?1:0)))};
}
// Bootstrap apparié : intervalle à 95 % de la différence d'erreur (nouveau - actuel).
export function pairedInterval(rows,draws=2000){
  let seed=20261222;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32;};
  const d=rows.map(r=>Math.abs(r.peaks-r.count)-Math.abs(r.current-r.count));
  const means=Array.from({length:draws},()=>mean(d.map(()=>d[Math.floor(random()*d.length)]))).sort((a,b)=>a-b);
  return [means[Math.floor(draws*.025)],means[Math.floor(draws*.975)]].map(v=>+v.toFixed(2));
}
export function*grid(){
  for(const minAmplitude of [20,30,40,50])for(const adapt of [0,.4,.6])for(const returnRatio of [.5,.7])for(const tauMs of [0,100,200])for(const minVisibility of [.3,.5,.65])yield {minAmplitude,adapt,returnRatio,tauMs,minVisibility};
}

async function repcount(dir,out='docs/rep-counting-evaluation.json'){
  const files=(await fs.readdir(dir)).filter(f=>f.endsWith('.json'));
  const videos=await Promise.all(files.map(async f=>JSON.parse(await fs.readFile(path.join(dir,f),'utf8'))));
  const train=videos.filter(v=>v.split==='train'),test=videos.filter(v=>v.split==='test');
  if(!train.length||!test.length)throw new Error(`Il faut des vidéos train et test (reçu ${train.length} et ${test.length}).`);
  // À erreur égale, les réglages par défaut sont gardés.
  const {minAmplitude,adapt,returnRatio,tauMs,minVisibility}=DEFAULTS;
  let best=null;
  for(const params of [{minAmplitude,adapt,returnRatio,tauMs,minVisibility},...grid()]){
    const mae=mean(train.map(v=>Math.abs(countReps(v.frames,getPoseProfile({id:v.exerciseId}),{...v,...params}).reps-v.count)));
    if(!best||mae<best.mae)best={mae,params};
  }
  const rows=test.map(v=>({name:v.name,exerciseId:v.exerciseId,count:v.count,current:currentCount(v.frames,v.exerciseId,v),
    peaks:countReps(v.frames,getPoseProfile({id:v.exerciseId}),{...v,...best.params}).reps}));
  const by={};for(const r of rows)(by[r.exerciseId]??=[]).push(r);
  const report={date:new Date().toISOString().slice(0,10),train:train.length,test:test.length,params:best.params,trainMae:+best.mae.toFixed(2),
    current:score(rows,'current'),peaks:score(rows,'peaks'),maeDifference95:pairedInterval(rows),
    byExercise:Object.fromEntries(Object.entries(by).map(([k,l])=>[k,{current:score(l,'current'),peaks:score(l,'peaks')}])),
    // Gain net : erreur plus faible avec un intervalle qui exclut zéro, et aucun exercice où la part à ±1 recule.
    clearGain:pairedInterval(rows)[1]<0&&Object.values(by).every(l=>score(l,'peaks').withinOne>=score(l,'current').withinOne),
    worst:[...rows].sort((a,b)=>Math.abs(b.peaks-b.count)-Math.abs(a.peaks-a.count)).slice(0,10),rows};
  await fs.writeFile(out,JSON.stringify(report,null,1)+'\n');
  const {rows:_,worst,...summary}=report;console.log(JSON.stringify(summary,null,1));
}

async function clips(){
  // Comptes visuels du 6 novembre 2026. « ≥ 1 » : un cycle complet au milieu, bords du clip non notés.
  const truth={squat:'2','squat-side':'2',pushups:'3','bench-side':'≥ 1',shoulder:'≥ 1',curl:'non noté'};
  console.log('clip | exercice | vérité visuelle | actuel | pics et creux | images mesurées');
  for(const [clip,seen] of Object.entries(truth)){
    const d=JSON.parse(await fs.readFile(`artifacts/pose-real/fixed-chrome-${clip}.json`,'utf8')),size={width:d.frames[0].width,height:d.frames[0].height};
    const frames=d.frames.map(f=>({t:f.time*1000,landmarks:f.landmarks})).filter((f,i,a)=>!i||f.t>a[i-1].t);
    const next=countReps(frames,getPoseProfile({id:d.exerciseId}),{...size,...DEFAULTS});
    console.log([clip,d.exerciseId,seen,currentCount(frames,d.exerciseId,size),next.reps,Math.round(next.measured*100)+' %'].join(' | '));
  }
}

if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const [command,...args]=process.argv.slice(2);
  if(command==='repcount'&&args[0])await repcount(...args);
  else if(command==='clips')await clips();
  else throw new Error('Usage : evaluate-reps.mjs repcount <dossier> [sortie.json] | clips');
}
