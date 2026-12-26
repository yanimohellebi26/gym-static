// Compare le comptage de l'application (dist/pose-analysis.js) au comptage par pics et creux.
//   node scripts/pose/evaluate-reps.mjs reglage <dossier RepCount> <dossier MM-Fit>   (partie « train » seulement)
//   node scripts/pose/evaluate-reps.mjs test <dossier RepCount> <dossier MM-Fit> [sortie.json]
//   node scripts/pose/evaluate-reps.mjs neuf <dossier des repères> [sortie.json]   (UCFRep et nouveaux repos)
//   node scripts/pose/evaluate-reps.mjs clips        (six clips de docs/POSE-VIDEO-VALIDATION.md)
// Les dossiers viennent de extract_landmarks.py. Un seul jeu de paramètres pour tous les exercices : DEFAULTS.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {getPoseProfile} from '../../dist/pose-analysis.js';
import {countReps,DEFAULTS} from './rep-counter.mjs';

// Ancien algorithme, à seuils fixes : tel qu'il était en production le 26 décembre 2026.
const OLD='084fd34';
let old;
async function loadOld(){
  const source=execFileSync('git',['show',`${OLD}:dist/pose-analysis.js`],{encoding:'utf8',cwd:path.dirname(fileURLToPath(import.meta.url))})
    .replace("import {L} from './i18n.js';",'const L=text=>text;');
  old=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
}
function currentCount(frames,exerciseId,{width,height}){
  const tracker=old.createPoseTracker({id:exerciseId});
  // L'application n'accepte que des temps strictement croissants.
  let accepted=0;
  for(const {t,landmarks} of frames){const e=old.evaluatePoseFrame(landmarks,tracker,{timestamp:t,width,height});if(e.detected||e.phase==='calibrating')accepted++;}
  return {current:tracker.reps,accepted:+(accepted/frames.length).toFixed(2)};
}
const mean=l=>l.reduce((a,b)=>a+b,0)/l.length;
export function score(rows,key){
  const errors=rows.map(r=>Math.abs(r[key]-r.count));
  return {n:rows.length,mae:+mean(errors).toFixed(2),withinOne:Math.round(100*mean(errors.map(e=>e<=1?1:0))),exact:Math.round(100*mean(errors.map(e=>e===0?1:0)))};
}
// Bootstrap apparié : intervalle à 95 % de la différence d'erreur (nouveau - actuel). Tirage par groupe (row.group)
// quand plusieurs séries viennent de la même séance, sinon par vidéo.
export function pairedInterval(rows,draws=2000){
  let seed=20261222;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32;};
  const groups=new Map();
  rows.forEach((r,i)=>{const k=r.group??i;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(Math.abs(r.peaks-r.count)-Math.abs(r.current-r.count));});
  const list=[...groups.values()];
  const means=Array.from({length:draws},()=>mean(list.flatMap(()=>list[Math.floor(random()*list.length)]))).sort((a,b)=>a-b);
  return [means[Math.floor(draws*.025)],means[Math.floor(draws*.975)]].map(v=>+v.toFixed(2));
}
// MM-Fit compte les curls alternés des deux bras ensemble ; l'application compte ceux d'un bras.
const perSide=v=>v.dataset==='MM-Fit'&&v.exerciseId==='curl-alterne'?{...v,count:v.count/2}:v;
async function load(dir,split){
  const files=(await fs.readdir(dir)).filter(f=>f.startsWith(split)&&f.endsWith('.json')).sort();
  const videos=await Promise.all(files.map(async f=>JSON.parse(await fs.readFile(path.join(dir,f),'utf8'))));
  // Un extrait de repos est analysé avec l'exercice de la série qui le suit.
  const next=new Map(videos.filter(v=>!v.rest).map(v=>[v.name,v.exerciseId]));
  return {sets:videos.filter(v=>!v.rest).map(perSide),rest:videos.filter(v=>v.rest&&next.has(v.name)).map(v=>({...v,exerciseId:next.get(v.name)}))};
}
const peaks=(v,params)=>countReps(v.frames,getPoseProfile({id:v.exerciseId}),{width:v.width,height:v.height,exerciseId:v.exerciseId,...params});
const compare=(v,params)=>({name:v.name,group:v.dataset==='MM-Fit'?v.name.slice(0,3):undefined,exerciseId:v.exerciseId,count:v.count??0,
  ...currentCount(v.frames,v.exerciseId,v),peaks:peaks(v,params)});
const restRate=(rows,key)=>rows.length?+mean(rows.map(r=>r[key])).toFixed(2):null;
export function summarize(sets,rest=[]){
  const by={};for(const r of sets)(by[r.exerciseId]??=[]).push(r);
  const difference=pairedInterval(sets),falseReps={n:rest.length,current:restRate(rest,'current'),peaks:restRate(rest,'peaks')};
  return {current:score(sets,'current'),peaks:score(sets,'peaks'),maeDifference95:difference,falseRepsPer30sRest:falseReps,
    byExercise:Object.fromEntries(Object.entries(by).map(([k,l])=>[k,{current:score(l,'current'),peaks:score(l,'peaks')}])),
    // Règle fixée avant la mesure, voir docs/REP-COUNTING.md.
    clearGain:difference[1]<0&&Object.values(by).every(l=>score(l,'peaks').withinOne>=score(l,'current').withinOne)&&(falseReps.peaks??0)<=.5};
}
// Résultats sur la partie de réglage, puis l'effet de chaque paramètre changé seul.
async function tune(dirs){
  const data=await Promise.all(dirs.map(d=>load(d,'train')));
  for(const {sets,rest} of data)console.log(JSON.stringify(summarize(sets.map(v=>compare(v)),rest.map(v=>compare(v))),null,1));
  const variants={minRange:[.4,.6],adapt:[.4,.6],returnRatio:[.5,.7],tauMs:[50,150],minVisibility:[.2,.5],minRepMs:[300,600],similar:[.65,.85],pauseMs:[4000,8000]};
  console.log('paramètre | erreur moyenne par jeu | répétitions fantômes par 30 s de repos');
  for(const params of [{},...Object.entries(variants).flatMap(([k,l])=>l.map(v=>({[k]:v})))])
    console.log([JSON.stringify(params),data.map(({sets})=>mean(sets.map(v=>Math.abs(peaks(v,params)-v.count))).toFixed(2)).join(' / '),mean(data.flatMap(d=>d.rest).map(v=>peaks(v,params))).toFixed(2)].join(' | '));
}
async function test(dirs,out='docs/rep-counting-evaluation.json'){
  const report={date:new Date().toISOString().slice(0,10),params:DEFAULTS,datasets:{}};
  for(const dir of dirs){
    const {sets,rest}=await load(dir,'test'),rows=sets.map(v=>compare(v)),idle=rest.map(v=>compare(v));
    const falseReps={};for(const r of idle){const f=falseReps[r.exerciseId]??={n:0,current:0,peaks:0};f.n++;f.current+=r.current;f.peaks+=r.peaks;}
    report.datasets[sets[0].dataset]={...summarize(rows,idle),falseReps,
      // Ajouté après la mesure : vidéos dont l'ancien algorithme accepte le cadrage sur au moins 80 % des images.
      framingAccepted:{current:score(rows.filter(r=>r.accepted>=.8),'current'),peaks:score(rows.filter(r=>r.accepted>=.8),'peaks')},
      failures:rows.filter(r=>Math.abs(r.peaks-r.count)>1).sort((a,b)=>Math.abs(b.peaks-b.count)-Math.abs(a.peaks-a.count))};
  }
  report.clearGain=Object.values(report.datasets).every(d=>d.clearGain);
  await fs.writeFile(out,JSON.stringify(report,null,1)+'\n');
  console.log(JSON.stringify(report,(k,v)=>k==='failures'?v.length:v,1));
}
// Données jamais utilisées pour régler ni pour décider avant : UCFRep et les nouveaux repos des séances MM-Fit de test.
async function fresh(dir,out='docs/rep-counting-evaluation-2.json'){
  const read=async test=>Promise.all((await fs.readdir(dir)).filter(f=>test.test(f)).sort().map(async f=>JSON.parse(await fs.readFile(path.join(dir,f),'utf8'))));
  // Bornes de répétitions : n bornes pour n - 1 répétitions. Un groupe UCF101 (g01…) montre la même scène.
  const rows=(await read(/^ucf-/)).map(v=>({...compare({...v,count:v.marks.length-1}),group:v.exerciseId+v.name.match(/_g\d+/)[0]}));
  const next=new Map((await read(/^mm-test-w\d+-\d+\.json$/)).map(v=>[v.name,v.exerciseId]));
  const rest=(await read(/^mm-test-.*-neuf\d+\.json$/)).filter(v=>next.has(v.name)).map(v=>compare({...v,exerciseId:next.get(v.name)}));
  const falseReps={};for(const r of rest){const f=falseReps[r.exerciseId]??={n:0,current:0,peaks:0};f.n++;f.current+=r.current;f.peaks+=r.peaks;}
  const report={date:new Date().toISOString().slice(0,10),params:DEFAULTS,...summarize(rows,rest),falseReps,rows};
  await fs.writeFile(out,JSON.stringify(report,null,1)+'\n');
  console.log(JSON.stringify(report,(k,v)=>k==='rows'?v.length:v,1));
}

async function clips(){
  // Comptes visuels du 6 novembre 2026. « ≥ 1 » : un cycle complet au milieu, bords du clip non notés.
  const truth={squat:'2','squat-side':'2',pushups:'3','bench-side':'≥ 1',shoulder:'≥ 1',curl:'non noté'};
  console.log('clip | exercice | vérité visuelle | actuel | pics et creux');
  for(const [clip,seen] of Object.entries(truth)){
    const d=JSON.parse(await fs.readFile(`artifacts/pose-real/fixed-chrome-${clip}.json`,'utf8')),size={width:d.frames[0].width,height:d.frames[0].height};
    const frames=d.frames.map(f=>({t:f.time*1000,landmarks:f.landmarks})).filter((f,i,a)=>!i||f.t>a[i-1].t);
    const next=countReps(frames,getPoseProfile({id:d.exerciseId}),{...size,exerciseId:d.exerciseId});
    console.log([clip,d.exerciseId,seen,currentCount(frames,d.exerciseId,size).current,next].join(' | '));
  }
}

if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const [command,...args]=process.argv.slice(2);
  await loadOld();
  if(command==='reglage'&&args[1])await tune(args.slice(0,2));
  else if(command==='test'&&args[1])await test(args.slice(0,2),args[2]);
  else if(command==='neuf'&&args[0])await fresh(args[0],args[1]);
  else if(command==='clips')await clips();
  else throw new Error('Usage : evaluate-reps.mjs reglage|test <RepCount> <MM-Fit> [sortie.json] | neuf <dossier> [sortie.json] | clips');
}
