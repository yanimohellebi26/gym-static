import {createPoseTracker,evaluatePoseFrame,resetPoseTracking} from './pose-analysis.js';
import {L} from './i18n.js';

const PAIRS=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
let assetsPromise=null;
let activeSession=null;
function deadline(promise,ms,message) {
  let timer;
  return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms);})]).finally(()=>clearTimeout(timer));
}
async function getAssets() {
  if (!assetsPromise) {
    assetsPromise=(async()=>{
      const root=new URL('./',document.baseURI);
      const bundle=new URL('vendor/mediapipe/vision_bundle.mjs',root).href;
      const vision=await deadline(import(bundle),25000,L('Le moteur de suivi n’a pas pu être chargé. Réessaie avec une connexion Internet.','The tracker couldn’t load. Try again with an internet connection.'));
      const [fileset,response]=await Promise.all([
        deadline(vision.FilesetResolver.forVisionTasks(new URL('vendor/mediapipe/wasm',root).href),25000,L('Le moteur de suivi ne répond pas.','The tracker isn’t responding.')),
        fetch(new URL('models/pose_landmarker_lite.task',root),{signal:AbortSignal.timeout(30000)})
      ]);
      if (!response.ok) throw new Error(L('Modèle de suivi indisponible. Réessaie après avoir actualisé l’application.','The tracking model isn’t available. Reload the app and try again.'));
      return {vision,fileset,model:new Uint8Array(await response.arrayBuffer())};
    })().catch(error=>{assetsPromise=null;throw error;});
  }
  return assetsPromise;
}
async function createLandmarker(session,delegate='GPU') {
  const {vision,fileset,model}=await getAssets();
  if (!session.running) return null;
  const create=async selected=>{
    const pending=vision.PoseLandmarker.createFromOptions(fileset,{
      baseOptions:{modelAssetBuffer:model,delegate:selected},runningMode:'VIDEO',numPoses:1,
      minPoseDetectionConfidence:0.6,minPosePresenceConfidence:0.6,minTrackingConfidence:0.6
    });
    let expired=false;
    pending.then(value=>{if(expired || !session.running)value.close();},()=>{});
    let result;
    try {result=await deadline(pending,30000,L('Initialisation trop longue. Réessaie ou utilise un autre navigateur.','Starting took too long. Try again or use another browser.'));}
    catch(error){expired=true;throw error;}
    if(!session.running)return null;
    session.delegate=selected;
    return result;
  };
  try {return await create(delegate);}
  catch(error){
    if(delegate==='CPU'||!session.running)throw error;
    session.onStatus?.('loading',L('Adaptation du suivi à cet appareil…','Adapting tracking to this device…'));
    return create('CPU');
  }
}
function say(text,session) {
  if (!session.voiceEnabled || !text || !window.speechSynthesis) return;
  const now=performance.now(),tracker=session.tracker;
  if (now-tracker.lastVoiceTimestamp<4000 && !/^\d+$/.test(text)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.lang=L('fr-FR','en-US');utterance.rate=1;
    window.speechSynthesis.speak(utterance);tracker.lastVoiceTimestamp=now;
  } catch {}
}
// CSS mirrors the video; these mirrored canvas coordinates preserve readable text.
export function drawPoseOverlay(ctx,landmarks,evaluation,mirrored=false) {
  const {width:w,height:h}=ctx.canvas;
  ctx.clearRect(0,0,w,h);
  if (!landmarks?.length) return;
  const point=i=>{const p=landmarks[i];return p&&{x:(mirrored?1-p.x:p.x)*w,y:p.y*h};};
  const visible=i=>landmarks[i] && (landmarks[i].visibility??0)>=0.65;
  const scale=Math.max(1,w/640);
  const segment=(a,b,color,lineWidth)=>{
    if(!visible(a)||!visible(b))return;
    const pa=point(a),pb=point(b);
    ctx.beginPath();ctx.moveTo(pa.x,pa.y);ctx.lineTo(pb.x,pb.y);
    ctx.strokeStyle=color;ctx.lineWidth=lineWidth*scale;ctx.lineCap='round';ctx.stroke();
  };
  PAIRS.forEach(([a,b])=>segment(a,b,'rgba(235,242,255,.5)',2));
  for(const s of evaluation.segments||[])segment(s.a,s.b,s.ok?'#70e3ac':'#ffad66',4);
  for(const i of new Set(PAIRS.flat())){
    if(!visible(i))continue;
    const p=point(i);ctx.beginPath();ctx.arc(p.x,p.y,4*scale,0,2*Math.PI);
    ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=1.5*scale;ctx.strokeStyle='#172a3b';ctx.stroke();
  }
  if(evaluation.angleBadge){
    const badge=evaluation.angleBadge,text=badge.angle+'°';
    const x=Math.max(8,Math.min(w-70*scale,(mirrored?1-badge.x:badge.x)*w+12*scale));
    const y=Math.max(24*scale,Math.min(h-8,badge.y*h));
    ctx.font='600 '+16*scale+'px sans-serif';ctx.fillStyle='#142434';
    ctx.fillRect(x,y-24*scale,60*scale,30*scale);ctx.fillStyle='#fff';ctx.fillText(text,x+8*scale,y-3*scale);
  }
}
export function poseCoachErrorMessage(error) {
  const messages={
    NotAllowedError:L('Accès à la caméra refusé. Autorise la caméra dans les réglages du navigateur, puis réessaie. Tu peux aussi importer une vidéo.','Camera access was refused. Allow the camera in your browser settings, then try again. You can also choose a video.'),
    NotFoundError:L('Aucune caméra disponible. Branche une caméra ou importe une vidéo.','No camera found. Plug one in or choose a video.'),
    NotReadableError:L('La caméra est déjà utilisée ou indisponible. Ferme les autres applications qui l’utilisent puis réessaie.','The camera is busy or unavailable. Close other apps that use it, then try again.'),
    OverconstrainedError:L('Cette caméra ne prend pas en charge le mode demandé. Essaie l’autre caméra.','This camera doesn’t support that mode. Try the other one.'),
    SecurityError:L('La caméra nécessite une connexion sécurisée (HTTPS). Ouvre la version sécurisée de l’application.','The camera needs a secure connection (HTTPS). Open the secure version of the app.'),
    NotSupportedError:L('Cette vidéo ne peut pas être lue. Essaie un fichier MP4 ou WebM compatible avec ton navigateur.','This video can’t be played. Try an MP4 or WebM file.'),
    TimeoutError:L('Le chargement du modèle a expiré. Vérifie ta connexion puis réessaie.','Loading the model took too long. Check your connection, then try again.')
  };
  // Sans WebGL, MediaPipe échoue avec une TypeError en anglais, illisible pour la personne.
  if(error?.name==='TypeError'||/activeTexture|webgl/i.test(error?.message||''))return L('Le suivi ne peut pas démarrer dans ce navigateur. Essaie un autre navigateur ou un autre appareil.','Tracking can’t start in this browser. Try another browser or device.');
  return messages[error?.name] || error?.message || L('Le suivi a été interrompu. Réessaie ou importe une vidéo.','Tracking stopped. Try again or choose a video.');
}
function dispose(session) {
  if(!session)return;
  session.running=false;cancelAnimationFrame(session.rafId);
  session.cleanups.forEach(fn=>fn());session.cleanups=[];
  session.stream?.getTracks().forEach(track=>track.stop());
  session.videoEl.pause();session.videoEl.srcObject=null;
  session.videoEl.removeAttribute('src');session.videoEl.load();
  if(session.objectUrl)URL.revokeObjectURL(session.objectUrl);
  try{session.landmarker?.close();}catch{}
  session.landmarker=null;
  session.canvasEl.getContext('2d')?.clearRect(0,0,session.canvasEl.width,session.canvasEl.height);
  try{window.speechSynthesis?.cancel();}catch{}
  if(activeSession===session)activeSession=null;
}
export function stopPoseCoach() {dispose(activeSession);}
export async function startPoseCoach({exercise,videoEl,canvasEl,facingMode='user',videoFile=null,voiceEnabled=false,onUpdate,onStatus,onError}) {
  stopPoseCoach();
  const session={running:true,rafId:0,stream:null,videoEl,canvasEl,objectUrl:null,landmarker:null,
    delegate:null,voiceEnabled,mirrored:!videoFile&&facingMode==='user',tracker:createPoseTracker(exercise),
    cleanups:[],onStatus,onUpdate,lastVideoTime:-1,lastFrame:0};
  activeSession=session;
  const current=()=>session.running&&activeSession===session;
  const fail=error=>{if(!current())return;dispose(session);onError?.(error);};
  const listen=(target,event,fn)=>{target.addEventListener(event,fn);session.cleanups.push(()=>target.removeEventListener(event,fn));};
  const emitNeutral=()=>onUpdate?.(evaluatePoseFrame(null,session.tracker));
  try {
    if(!session.tracker.profile.supported)throw new Error(L('Utilise le guide visuel pour cet exercice : aucun comptage automatique n’est disponible.','Use the visual guide for this exercise. Automatic counting isn’t available.'));
    videoEl.muted=true;videoEl.playsInline=true;videoEl.loop=false;videoEl.controls=!!videoFile;
    videoEl.classList.toggle('is-mirrored',session.mirrored);
    onStatus?.('loading',videoFile?L('Ouverture de la vidéo…','Opening the video…'):L('Autorise l’accès à la caméra…','Allow camera access…'));
    if(videoFile){
      if(videoFile.size>250*1024*1024)throw new Error(L('Choisis une vidéo de moins de 250 Mo.','Choose a video under 250 MB.'));
      if(videoFile.type && !videoFile.type.startsWith('video/'))throw new Error(L('Choisis un fichier vidéo MP4, WebM ou MOV.','Choose an MP4, WebM or MOV video.'));
      session.objectUrl=URL.createObjectURL(videoFile);videoEl.src=session.objectUrl;
    } else {
      if(!window.isSecureContext)throw new DOMException('HTTPS requis','SecurityError');
      if(!navigator.mediaDevices?.getUserMedia)throw new DOMException('Caméra indisponible','NotFoundError');
      const pending=navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facingMode},width:{ideal:640},height:{ideal:480}},audio:false});
      pending.then(stream=>{if(!current())stream.getTracks().forEach(track=>track.stop());},()=>{});
      session.stream=await deadline(pending,45000,L('Aucune réponse de la caméra. Vérifie son autorisation puis réessaie.','The camera isn’t responding. Check its permission, then try again.'));
      if(!current())return null;
      videoEl.srcObject=session.stream;
      session.stream.getVideoTracks().forEach(track=>listen(track,'ended',()=>fail(new Error(L('La caméra a été déconnectée. Rebranche-la puis réessaie.','The camera was disconnected. Plug it back in, then try again.')))));
    }
    listen(videoEl,'error',()=>fail(new DOMException('Vidéo illisible','NotSupportedError')));
    await deadline(videoEl.play(),15000,L('Impossible de démarrer la vidéo. Essaie un fichier MP4 ou une autre caméra.','The video couldn’t start. Try an MP4 file or another camera.'));
    if(!current())return null;
    if(videoFile)videoEl.pause();
    onStatus?.('loading',L('Chargement du suivi sur cet appareil…','Loading tracking on this device…'));
    session.landmarker=await createLandmarker(session);
    if(!current())return null;
    if(videoFile){
      // The first inference compiles GPU/WASM kernels and can take seconds.
      // Keep the clip paused until that warm-up finishes, or the media clock
      // advances while JS is blocked and the first repetitions disappear.
      if(videoEl.currentTime!==0){
        await deadline(new Promise(resolve=>{
          videoEl.addEventListener('seeked',resolve,{once:true});videoEl.currentTime=0;
        }),10000,L('Impossible de revenir au début de la vidéo.','Couldn’t go back to the start of the video.'));
      }
      if(!current())return null;
      onStatus?.('loading',L('Préparation de l’analyse avant la lecture…','Preparing before playback…'));
      try{session.landmarker.detectForVideo(videoEl,performance.now());}
      catch(error){
        if(session.delegate!=='GPU')throw error;
        session.landmarker.close();session.landmarker=await createLandmarker(session,'CPU');
        if(!current())return null;
        session.landmarker.detectForVideo(videoEl,performance.now());
      }
      if(!current())return null;
      await videoEl.play();
    }
    if(!current())return null;
    const ctx=canvasEl.getContext('2d');
    if(!ctx)throw new Error(L('Ce navigateur ne permet pas d’afficher le suivi. Essaie un autre navigateur.','This browser can’t show the tracking. Try another one.'));
    const status=()=>onStatus?.('running',videoFile?L('Analyse de la vidéo','Analysing the video'):L('Caméra active','Camera on'));
    status();
    listen(videoEl,'seeking',()=>{resetPoseTracking(session.tracker,true);session.lastVideoTime=-1;emitNeutral();ctx.clearRect(0,0,canvasEl.width,canvasEl.height);});
    listen(videoEl,'pause',()=>{resetPoseTracking(session.tracker);onStatus?.(videoEl.ended?'ended':'paused',videoEl.ended?L('Analyse terminée','Analysis finished'):L('Vidéo en pause','Video paused'));});
    listen(videoEl,'play',status);
    listen(videoEl,'ended',()=>onStatus?.('ended',L('Analyse terminée — relire la vidéo remet le compteur à zéro.','Analysis finished. Playing the video again resets the counter.')));
    listen(document,'visibilitychange',()=>{if(document.hidden&&current()){dispose(session);onStatus?.('stopped',L('Suivi arrêté pendant l’absence. Tu peux le relancer.','Tracking stopped while you were away. You can start it again.'));}});
    listen(window,'pagehide',()=>dispose(session));
    const loop=async timestamp=>{
      if(!current())return;
      if(!videoEl.paused && videoEl.readyState>=2 && videoEl.videoWidth && videoEl.currentTime!==session.lastVideoTime && timestamp-session.lastFrame>=80){
        session.lastFrame=timestamp;session.lastVideoTime=videoEl.currentTime;
        try {
          videoEl.parentElement.style.aspectRatio=videoEl.videoWidth+'/'+videoEl.videoHeight;
          if(canvasEl.width!==videoEl.videoWidth||canvasEl.height!==videoEl.videoHeight){canvasEl.width=videoEl.videoWidth;canvasEl.height=videoEl.videoHeight;}
          const result=session.landmarker.detectForVideo(videoEl,performance.now());
          const landmarks=result?.landmarks?.[0] || null;
          const evaluation=evaluatePoseFrame(landmarks,session.tracker,{width:videoEl.videoWidth,height:videoEl.videoHeight,timestamp:videoFile?videoEl.currentTime*1000:timestamp});
          drawPoseOverlay(ctx,landmarks,evaluation,session.mirrored);
          say(evaluation.voiceAlert,session);onUpdate?.(evaluation);
        } catch(error){
          if(session.delegate==='GPU'){
            session.landmarker.close();session.landmarker=null;
            onStatus?.('loading',L('Adaptation du suivi à cet appareil…','Adapting tracking to this device…'));
            try{session.landmarker=await createLandmarker(session,'CPU');if(!current())return;resetPoseTracking(session.tracker);status();}
            catch(fallbackError){fail(fallbackError);return;}
          }else{fail(error);return;}
        }
      }
      if(current())session.rafId=requestAnimationFrame(loop);
    };
    session.rafId=requestAnimationFrame(loop);
    return session;
  } catch(error){fail(error);return null;}
}
export function setPoseCoachVoice(enabled) {
  if(activeSession)activeSession.voiceEnabled=enabled;
  if(!enabled)try{window.speechSynthesis?.cancel();}catch{}
}
export function resetPoseCoachCounter() {
  if(!activeSession)return;
  resetPoseTracking(activeSession.tracker,true);
  activeSession.onUpdate?.(evaluatePoseFrame(null,activeSession.tracker));
}
