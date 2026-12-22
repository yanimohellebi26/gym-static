// Extrait les repères MediaPipe des vidéos RepCount (partie A) pour evaluate-reps.mjs.
//   npm ci && npm run models      (Google Chrome est nécessaire : le Chromium de Playwright ne lit pas le H.264)
//   node scripts/pose/extract-landmarks.mjs --annotations RepCount/annotation --videos RepCount/video --out artifacts/repcount
// Options : --fps 10 (cadence d'un téléphone), --workers 4, --limit N (essai : N vidéos par partie).
// Même runtime, même modèle et mêmes seuils que dist/pose-coach.js. Attendu : <annotations>/{train,valid,test}.csv
// avec les colonnes type, name, count. Les vidéos (YouTube) ne sont ni versionnées ni redistribuées : seuls les
// repères sont écrits, dans un dossier ignoré par git. Une vidéo déjà traitée est sautée.
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {chromium} from '@playwright/test';
import {ensurePoseModel} from '../pose-model.mjs';

const {values:args}=parseArgs({options:{annotations:{type:'string'},videos:{type:'string'},out:{type:'string'},fps:{type:'string',default:'10'},workers:{type:'string',default:'4'},limit:{type:'string'}}});
if(!args.annotations||!args.videos||!args.out)throw new Error('Options requises : --annotations, --videos, --out.');
// Exercices communs à RepCount et à l'application ; le jeu contient plusieurs orthographes.
const EXERCISES={squat:'bodyweight-squat',squant:'bodyweight-squat',push_up:'pompes',pushups:'pompes',pull_up:'tractions',pullups:'tractions',
  bench_pressing:'developpe-couche-barre',benchpressing:'developpe-couche-barre',front_raise:'elevations-frontales',frontraise:'elevations-frontales'};

const ORIGIN='http://pose.local',VENDOR=path.resolve('node_modules/@mediapipe/tasks-vision'),MODEL=path.resolve('dist/models/pose_landmarker_lite.task');
const MIME={'.mjs':'text/javascript','.js':'text/javascript','.wasm':'application/wasm'};

// Les CSV n'ont ni guillemets ni virgules dans les champs.
function parseCsv(text){
  const [head,...lines]=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean).map(l=>l.split(','));
  return lines.map(l=>Object.fromEntries(head.map((k,i)=>[k,l[i]])));
}
async function newPage(browser){
  const page=await browser.newPage();
  await page.route('**/*',async route=>{
    const {pathname}=new URL(route.request().url());
    if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>pose</title>'});
    if(pathname==='/model.task')return route.fulfill({contentType:'application/octet-stream',body:await fs.readFile(MODEL)});
    if(pathname==='/video')return route.fulfill({contentType:'video/'+(/webm$/i.test(page.current)?'webm':'mp4'),body:await fs.readFile(page.current)});
    const file=path.resolve(VENDOR,'.'+pathname);
    if(!file.startsWith(VENDOR+path.sep)||!existsSync(file))return route.fulfill({status:404});
    return route.fulfill({contentType:MIME[path.extname(file)]||'application/octet-stream',body:await fs.readFile(file)});
  });
  await page.goto(ORIGIN);
  await page.evaluate(async()=>{
    const {FilesetResolver,PoseLandmarker}=await import('/vision_bundle.mjs');
    const files=await FilesetResolver.forVisionTasks('/wasm'),model=new Uint8Array(await (await fetch('/model.task')).arrayBuffer());
    // Un détecteur neuf par vidéo : le mode VIDEO garde un suivi d'une image à l'autre.
    window.open_=async()=>{window.detector?.close();window.detector=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetBuffer:model.slice(),delegate:'CPU'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.6,minPosePresenceConfidence:.6,minTrackingConfidence:.6});};
    // La vidéo est lue image par image, par déplacements : la cadence ne dépend pas de la vitesse de la machine.
    window.run=async(fps)=>{
      const url=URL.createObjectURL(await (await fetch('/video')).blob()),video=document.createElement('video');video.muted=true;
      const once=name=>new Promise((resolve,reject)=>{video.addEventListener(name,resolve,{once:true});video.addEventListener('error',()=>reject(new Error('vidéo illisible')),{once:true});});
      try{
        const loaded=once('loadeddata');video.src=url;await loaded;
        const frames=[],r=(v,n)=>+v.toFixed(n);
        for(let i=0;i/fps<video.duration;i++){
          if(i){const seeked=once('seeked');video.currentTime=i/fps;await seeked;}
          const lm=window.detector.detectForVideo(video,Math.round(i*1000/fps)).landmarks[0];
          frames.push({t:Math.round(i*1000/fps),landmarks:lm?lm.map(p=>({x:r(p.x,4),y:r(p.y,4),visibility:r(p.visibility??0,3)})):null});
        }
        return {width:video.videoWidth,height:video.videoHeight,frames};
      }finally{video.removeAttribute('src');URL.revokeObjectURL(url);}
    };
  });
  return page;
}
async function extract(page,job,fps){
  page.current=job.file;
  await page.evaluate(()=>window.open_());
  const {frames,...size}=await page.evaluate(f=>window.run(f),fps);
  if(!frames.length)throw new Error('aucune image lue');
  const {file,out,...meta}=job;
  await fs.writeFile(out,JSON.stringify({...meta,...size,frames}));
  return frames;
}

await ensurePoseModel();
await fs.mkdir(args.out,{recursive:true});
const videos=new Map((await fs.readdir(args.videos,{recursive:true})).filter(f=>/\.(mp4|webm|mkv|avi)$/i.test(f)).map(f=>[path.basename(f),path.join(args.videos,f)]));
const jobs=[];let missing=0;
for(const split of ['train','valid','test']){
  const table=path.join(args.annotations,split+'.csv');if(!existsSync(table))continue;
  const rows=parseCsv(await fs.readFile(table,'utf8')).filter(r=>EXERCISES[r.type]&&r.count!=='');
  for(const row of rows.slice(0,args.limit?Number(args.limit):undefined)){
    const file=videos.get(row.name),out=path.join(args.out,`${split}-${path.parse(row.name).name}.json`);
    if(!file)missing++;
    else if(!existsSync(out))jobs.push({name:row.name,split,exerciseId:EXERCISES[row.type],count:Math.round(Number(row.count)),file,out});
  }
}
console.log(`${jobs.length} vidéos à traiter, ${missing} introuvables`);
const browser=await chromium.launch({channel:existsSync('/usr/bin/google-chrome')?'chrome':undefined});
let done=0,failed=0;const total=jobs.length,started=Date.now();
await Promise.all(Array.from({length:Math.min(Number(args.workers),total)},async()=>{
  const page=await newPage(browser);
  for(let job;(job=jobs.shift());){
    try{const frames=await extract(page,job,Number(args.fps));console.log(`[${++done}/${total}] ${job.name} : ${frames.length} images, personne vue sur ${Math.round(100*frames.filter(f=>f.landmarks).length/frames.length)} %`);}
    catch(error){failed++;console.log(`[${++done}/${total}] ${job.name} : ÉCHEC ${error.message.slice(0,160)}`);}
  }
}));
await browser.close();
console.log(`terminé en ${Math.round((Date.now()-started)/1000)} s, ${failed} échec(s)`);
