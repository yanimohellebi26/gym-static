import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';
import {openNotebook,notebook} from './fixtures.mjs';

// Curl : seul l'avant-bras bouge, comme dans le faux modèle. Le compteur affiche les deux premières répétitions ensemble.
const curlNotebook=()=>{const book=notebook();book.draft.exercises[0].exerciseId='machine-bicep-curl';return book;};
async function reps(page,n){
  for(let i=0;i<n;i++){
    await page.evaluate(()=>window.poseFixture.angle=40);await expect(page.locator('#pose-phase')).toContainText('Amplitude atteinte');
    await page.evaluate(()=>window.poseFixture.angle=175);await expect(page.locator('#pose-phase')).toContainText('Prêt');
  }
}
async function cameraFixture(page,{denied=false,delayed=false,photo=null}={}){
  await page.addInitScript(({denied,delayed,photo})=>{
    window.poseFixture={angle:175,seen:true,streams:[],models:[],delegates:[],detections:[],denied,delayed,photo};
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{
      const f=window.poseFixture;
      if(f.denied)throw new DOMException('Permission denied','NotAllowedError');
      if(f.delayed)await new Promise(resolve=>{f.grant=resolve;});
      const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;
      const ctx=canvas.getContext('2d');let img=null;
      if(f.photo){img=new Image();img.src=f.photo;await img.decode();canvas.width=img.width;canvas.height=img.height;}
      const draw=()=>{ctx.fillStyle='#193249';ctx.fillRect(0,0,canvas.width,canvas.height);if(img)ctx.drawImage(img,0,0);else{ctx.fillStyle='#5087ae';ctx.fillRect(20,20,4+Date.now()%200,10);}};
      draw();const stream=canvas.captureStream(15),timer=setInterval(draw,60);
      for(const track of stream.getTracks()){
        const stop=track.stop.bind(track);track.stop=()=>{clearInterval(timer);stop();};
      }
      f.streams.push(stream);return stream;
    }}});
  },{denied,delayed,photo});
}
const fakeModel=`
export const FilesetResolver={forVisionTasks:async()=>({})};
export const PoseLandmarker={createFromOptions:async(_,options)=>{
  const f=window.poseFixture;f.delegates.push(options.baseOptions.delegate);
  if(f.failGpu&&options.baseOptions.delegate==='GPU')throw new Error('GPU unavailable');
  const instance={closed:false,close(){this.closed=true;},detectForVideo(video){
    f.detections.push({time:video.currentTime,paused:video.paused});
    if(f.coldStartMs&&!this.warmed){const until=performance.now()+f.coldStartMs;while(performance.now()<until){}this.warmed=true;}
    if(f.throwFrames)throw new Error('Inference failed');
    if(!f.seen)return {landmarks:[]};
    const points=Array.from({length:33},()=>({x:.4,y:.5,visibility:.99,presence:.99}));
    const put=(i,x,y)=>{points[i]={x:x*.75,y,visibility:.99,presence:.99};points[i+1]={...points[i]};};
    put(11,.4,.18);put(23,.4,.48);put(25,.4,.70);put(27,.4,.92);put(13,.4,.43);put(15,.4,.66);
    const theta=-Math.PI/2+f.angle*Math.PI/180;
    put(15,.4+.20*Math.cos(theta),.43+.20*Math.sin(theta));
    return {landmarks:[points]};
  }};f.models.push(instance);return instance;
}};`;
async function useFakeModel(page){
  await page.route('**/vendor/mediapipe/vision_bundle.mjs',route=>route.fulfill({contentType:'text/javascript',body:fakeModel}));
  await page.route('**/models/pose_landmarker_lite.task',route=>route.fulfill({body:Buffer.alloc(32)}));
}
async function openCoach(page,id='developpe-couche-barre',entry=true){
  if(entry){
    await page.locator('[data-action="exercise-options"][data-entry="live-0"]').tap();
    await page.locator('#modal [data-action="pose-coach"]').tap();
  }else{
    await page.locator('#catalog-search').fill(id==='crunch'?'Crunch':id==='developpe-militaire'?'Développé militaire':'Développé couché barre');
    await page.locator('[data-action="exercise"][data-id="'+id+'"]').first().tap();
    await page.locator('#modal [data-action="pose-coach"]').tap();
  }
  await expect(page.locator('#modal')).toHaveAttribute('data-kind','pose-coach');
}
async function stopped(page){
  await expect.poll(()=>page.evaluate(()=>window.poseFixture.streams.every(s=>s.getTracks().every(t=>t.readyState==='ended')))).toBe(true);
}
test('setup is explicit, accessible, neutral, and cannot save a zero rep',async({page},info)=>{
  await cameraFixture(page);await openNotebook(page,curlNotebook());await openCoach(page);
  await expect(page.locator('#pose-angle')).toHaveText('—');
  await expect(page.locator('#pose-save-reps-btn')).toBeDisabled();
  expect(await page.evaluate(()=>window.poseFixture.streams.length)).toBe(0);
  expect(await page.locator('#modal').innerText()).not.toMatch(/100%|Posture OK|QUALITÉ POSTURE/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const audit=await new AxeBuilder({page}).include('#modal').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(audit.violations).toEqual([]);
  await page.screenshot({path:'artifacts/mobile/after/'+info.project.name+'-pose-setup.png'});
});
test('permission refusal has a readable error and working retry',async({page})=>{
  await cameraFixture(page,{denied:true});await openNotebook(page,notebook());await useFakeModel(page);await openCoach(page);
  await page.locator('#pose-start-btn').tap();
  await expect(page.locator('#pose-error')).toContainText('Accès à la caméra refusé');
  await expect(page.locator('#pose-start-btn')).toHaveText('Réessayer');
  await page.evaluate(()=>window.poseFixture.denied=false);await page.locator('#pose-start-btn').tap();
  await expect(page.locator('#pose-loading-overlay')).toBeHidden();
  await expect(page.locator('#pose-angle')).not.toHaveText('—');
  await page.locator('#modal [data-action="close-modal"]').tap();await stopped(page);
});
test('GPU fallback, full repetition, reset, mirror alignment and saving preserve the workout',async({page},info)=>{
  await cameraFixture(page);await openNotebook(page,curlNotebook());await useFakeModel(page);await openCoach(page);
  await page.evaluate(()=>window.poseFixture.failGpu=true);await page.locator('#pose-start-btn').tap();
  await expect(page.locator('#pose-phase')).toHaveText('Prêt, commence le mouvement');
  expect(await page.evaluate(()=>window.poseFixture.delegates)).toEqual(['GPU','CPU']);
  await expect(page.locator('#pose-video')).toHaveClass('is-mirrored');
  const bounds=await page.evaluate(()=>['pose-video','pose-canvas'].map(id=>{const r=document.getElementById(id).getBoundingClientRect();return [r.x,r.y,r.width,r.height];}));
  expect(bounds[0]).toEqual(bounds[1]);
  await reps(page,2);await expect(page.locator('#pose-reps')).toHaveText('2');
  await page.locator('[data-action="pose-reset"]').tap();await expect(page.locator('#pose-reps')).toHaveText('0');
  await expect(page.locator('#pose-save-reps-btn')).toBeDisabled();
  await expect(page.locator('#pose-phase')).toContainText('Prêt');
  await reps(page,2);await expect(page.locator('#pose-reps')).toHaveText('2');
  await page.screenshot({path:'artifacts/mobile/after/'+info.project.name+'-pose-tracking.png'});
  await page.locator('#pose-save-reps-btn').tap();await expect(page.locator('#modal')).not.toBeVisible();await stopped(page);
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('serie.ui.fixture')));
  expect(state.draft.exercises[0].sets[0]).toMatchObject({reps:2,weight:60,completed:false});
  expect(state.draft.exercises[0].sets[1].reps).toBe(10);
});
test('closing while permission is pending stops a late stream and leaves the next modal alone',async({page})=>{
  await cameraFixture(page,{delayed:true});await openNotebook(page,notebook());await useFakeModel(page);await openCoach(page);
  await page.locator('#pose-start-btn').tap();await expect.poll(()=>page.evaluate(()=>!!window.poseFixture.grant)).toBe(true);
  await page.locator('#modal [data-action="close-modal"]').tap();
  await page.evaluate(()=>window.poseFixture.grant());await stopped(page);
  await expect(page.locator('#modal')).not.toBeVisible();
  expect(await page.evaluate(()=>window.poseFixture.models.length)).toBe(0);
});
test('missing person and an inference error do not claim correct form; camera switching releases the previous stream',async({page})=>{
  await cameraFixture(page);await openNotebook(page,curlNotebook());await useFakeModel(page);await openCoach(page);
  await page.evaluate(()=>window.poseFixture.seen=false);await page.locator('#pose-start-btn').tap();
  await expect(page.locator('#pose-feedback-bar')).toContainText('Aucune personne détectée');
  await expect(page.locator('#pose-angle')).toHaveText('—');
  await page.locator('[data-action="pose-flip-camera"]').tap();
  await expect.poll(()=>page.evaluate(()=>window.poseFixture.streams.length)).toBe(2);
  expect(await page.evaluate(()=>window.poseFixture.streams[0].getTracks()[0].readyState)).toBe('ended');
  await expect(page.locator('#pose-video')).not.toHaveClass('is-mirrored');
  await page.evaluate(()=>window.poseFixture.throwFrames=true);
  await expect(page.locator('#pose-error')).toBeVisible();await stopped(page);
  await expect(page.locator('#pose-save-reps-btn')).toBeDisabled();
});
test('the bench asks to count by hand and offers no count to save',async({page})=>{
  await cameraFixture(page);await openNotebook(page,notebook());await openCoach(page);
  await expect(page.locator('#pose-reps')).toHaveText('—');
  await expect(page.locator('.pose-metrics-grid')).toContainText('Au banc, compte toi-même');
  await expect(page.locator('#pose-save-reps-btn')).toHaveCount(0);
  await expect(page.locator('#pose-start-btn')).toBeVisible();
});
test('an unsupported exercise shows its own visual guide without starting a camera',async({page})=>{
  await cameraFixture(page);await openNotebook(page,notebook(),'#exercises');await openCoach(page,'crunch',false);
  await expect(page.locator('.pose-reference')).toHaveAttribute('open','');
  await expect(page.locator('.pose-reference img')).toHaveCount(2);
  await expect(page.locator('.pose-setup')).toContainText('ne sont pas disponibles');
  await expect(page.locator('#pose-start-btn')).toHaveCount(0);
  expect(await page.evaluate(()=>window.poseFixture.streams.length)).toBe(0);
});
test('an imported clip plays once, seeking resets reps, and stop releases its URL',async({page})=>{
  await cameraFixture(page);await openNotebook(page,curlNotebook());await useFakeModel(page);await openCoach(page);
  await page.locator('#pose-video-file').setInputFiles(path.resolve('tests/browser/fixtures/pose-clip.webm'));
  await expect(page.locator('#pose-phase')).toContainText('Prêt');
  expect(await page.evaluate(()=>window.poseFixture.streams.length)).toBe(0);
  await expect(page.locator('#pose-video')).not.toHaveClass('is-mirrored');
  await reps(page,2);await expect(page.locator('#pose-reps')).toHaveText('2');
  await page.evaluate(()=>{document.getElementById('pose-video').currentTime=6;});
  await expect(page.locator('#pose-reps')).toHaveText('0');
  await expect(page.locator('#pose-save-reps-btn')).toBeDisabled();
  await expect(page.locator('#pose-source-label')).toContainText('Analyse terminée',{timeout:8000});
  expect(await page.locator('#pose-video').evaluate(v=>({ended:v.ended,loop:v.loop}))).toEqual({ended:true,loop:false});
  await page.locator('[data-action="pose-stop"]').tap();
  expect(await page.locator('#pose-video').getAttribute('src')).toBe(null);
});
test('a slow first inference warms up with the imported clip paused at its beginning',async({page})=>{
  await cameraFixture(page);await openNotebook(page,notebook());await useFakeModel(page);await openCoach(page);
  await page.evaluate(()=>window.poseFixture.coldStartMs=1200);
  await page.locator('#pose-video-file').setInputFiles(path.resolve('tests/browser/fixtures/pose-clip.webm'));
  await expect(page.locator('#pose-phase')).toContainText('Prêt');
  const frames=await page.evaluate(()=>window.poseFixture.detections);
  expect(frames[0].paused).toBe(true);
  expect(frames[0].time).toBeLessThan(.05);
  expect(frames[1].paused).toBe(false);
  expect(frames[1].time).toBeLessThan(.25);
  await page.locator('#modal [data-action="close-modal"]').tap();
});
test('a corrupt upload fails visibly and keeps camera and retry controls available',async({page})=>{
  await cameraFixture(page);await openNotebook(page,curlNotebook());await useFakeModel(page);await openCoach(page);
  await page.locator('#pose-video-file').setInputFiles({name:'invalid.webm',mimeType:'video/webm',buffer:Buffer.from('not a video')});
  await expect(page.locator('#pose-error')).toBeVisible();
  await expect(page.locator('#pose-start-btn')).toHaveText('Réessayer');
  await expect(page.locator('#pose-save-reps-btn')).toBeDisabled();
  await page.locator('[data-action="pose-flip-camera"]').tap();await page.locator('#pose-start-btn').tap();
  await expect(page.locator('#pose-angle')).not.toHaveText('—');
});
// GitHub runners have no GPU: WebGL runs on SwiftShader and one MediaPipe frame
// takes about a second. The coach treats a gap over 600 ms between two frames as
// a cut, so it never leaves calibration there. Without WebGL, MediaPipe's CPU
// delegate fails too (it still reads the video through WebGL). The two tests
// that run the real model are therefore local only.
const REAL_MODEL_LOCAL_ONLY='real MediaPipe model needs a GPU: about 1 frame/s on CI, slower than the coach\'s 600 ms frame gap';
test('real bundled model detects a person in the app without any external model requests',async({page},info)=>{
  test.skip(!!process.env.CI,REAL_MODEL_LOCAL_ONLY);
  test.setTimeout(60000);
  const requests=[],errors=[];page.on('request',req=>requests.push(req.url()));page.on('pageerror',error=>errors.push(error.message));
  await cameraFixture(page,{photo:'/assets/exercises/curl-barre-start.jpg'});
  await openNotebook(page,notebook(),'#exercises');await openCoach(page,'developpe-militaire',false);
  await page.locator('#pose-start-btn').tap();
  await expect(page.locator('#pose-angle')).not.toHaveText('—',{timeout:45000});
  await expect(page.locator('#pose-error')).toBeHidden();
  await expect(page.locator('#pose-loading-overlay')).toBeHidden();
  await expect(page.locator('#pose-reps')).toHaveText('0');
  expect(requests.filter(url=>/mediapipe|\.wasm|\.task/.test(url)).every(url=>new URL(url).hostname==='127.0.0.1')).toBe(true);
  expect(requests.some(url=>url.endsWith('.wasm'))).toBe(true);expect(errors).toEqual([]);
  await page.screenshot({path:'artifacts/mobile/after/'+info.project.name+'-pose-real-model.png'});
  await page.locator('#modal [data-action="close-modal"]').tap();await stopped(page);
});

test.describe('cached local model',()=>{
  test.use({serviceWorkers:'allow'});
  test('the real model works after an offline reload',async({page,context})=>{
    test.skip(!!process.env.CI,REAL_MODEL_LOCAL_ONLY);
    test.setTimeout(60000);
    await cameraFixture(page,{photo:'/assets/exercises/curl-barre-start.jpg'});
    await openNotebook(page,notebook(),'#exercises');
    await page.evaluate(()=>navigator.serviceWorker.ready);
    await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
    await openCoach(page,'developpe-militaire',false);await page.locator('#pose-start-btn').tap();
    await expect(page.locator('#pose-angle')).not.toHaveText('—',{timeout:30000});
    await page.locator('#modal [data-action="close-modal"]').tap();await stopped(page);
    await context.setOffline(true);await page.reload();
    await page.locator('#catalog-search').waitFor();
    await openCoach(page,'developpe-militaire',false);await page.locator('#pose-start-btn').tap();
    await expect(page.locator('#pose-angle')).not.toHaveText('—',{timeout:30000});
    await expect(page.locator('#pose-error')).toBeHidden();
    await page.locator('#modal [data-action="close-modal"]').tap();await stopped(page);
  });
});
