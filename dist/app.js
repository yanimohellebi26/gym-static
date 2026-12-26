import {syncRestNotification,enableRestNotifications} from './rest-notifications.js';
import {isNativeApp,mobileHaptic,installMobileLifecycle} from './native-mobile.js';
import {exerciseRestSeconds,workoutRecap} from './training.js';
import {connectAccount,saveAccount,accountMode,guestRecovery,deleteOnlineNotebook} from './account.js';
import {eraseGuest,leaveMode,startMode} from './notebook-mode.js';
import {L,lang,locale,tr,setLanguage,languageSwitch,localizeCatalog,translatePage} from './i18n.js';
import {BAR_KG,barbellSvg,dumbbellSvg,fullBarSvg,platesMiniSvg,platesText,routineBarSvg,rulerStep,rulerSvg,stackSvg} from './charge.js';
import {weekActivity,nextRoutine,sessionCompletion} from './dashboard.js';
import {STORAGE_KEY,uid,today,emptyState,newSet,newSession,completedSets,numberValue,validSet,lastPerformance,progression,carryWeight,duplicateSession,startTimer,remainingSeconds,pauseTimer,resumeTimer,parseBackup,makeBackup,loadState,normalizeText,buildMachineCatalogIndex,matchRecognizedExercises,validateCustomExercise,BUILTIN_PROGRAMS,sessionFromRoutine,validateProgram,GYM_PROFILES,getGymProfile,getGymMachineLabel,adaptProgramForGym,encodeShareCode,decodeShareCode} from './domain.js';
import {startPoseCoach,stopPoseCoach,setPoseCoachVoice,resetPoseCoachCounter,poseCoachErrorMessage} from './pose-coach.js';

import {canCountReps,getPoseProfile} from './pose-analysis.js';

const GEMINI_KEY_STORAGE = 'serie.gemini_api_key.v1';

const paths={
  filter:'<path d="M4 7h16M7 12h10M10 17h4"/>',
  more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
  workout:'<path d="M6 4v16M3 8v8M18 4v16M21 8v8M6 12h12"/>',
  book:'<path d="M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H3V4h1ZM13 7a3 3 0 0 1 3-3h5v15h-4a4 4 0 0 0-4 2"/>',
  history:'<path d="M3 11a9 9 0 1 1 2.8 7.5M3 4v7h7M12 7v5l3 2"/>',
  chart:'<path d="M4 3v17h17M7 15l4-5 4 3 6-8"/>',
  settings:'<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM10 3h4l1 3 3 1 2 3v4l-2 3-3 1-1 3h-4l-1-3-3-1-2-3v-4l2-3 3-1Z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  play:'<path d="m8 5 11 7-11 7Z"/>',
  pause:'<path d="M8 5v14M16 5v14"/>',
  timer:'<circle cx="12" cy="14" r="8"/><path d="M9 2h6m-3 4V2m0 12 3-3m3-6 2 2"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  repeat:'<path d="M3 10V5h13l4 4m1 5v5H8l-4-4M16 5l4 4-4 4M8 11l-4 4 4 4"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>',
  external:'<path d="M14 3h7v7m0-7L10 14M10 3H3v18h18v-7"/>',
  bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-7Z"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-11v1"/>',
  edit:'<path d="m14 5 5 5M3 21l5-1L21 7l-4-4L4 16Z"/>',
  trophy:'<path d="M8 3h8v7a4 4 0 0 1-8 0V3ZM8 5H3v3a4 4 0 0 0 5 4m8-7h5v3a4 4 0 0 1-5 4m-4 2v7m-4 0h8"/>',
  camera:'<path d="M4 8h3l2-3h6l2 3h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="14" r="3.5"/>',
  sparkle:'<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM5 3v4M3 5h4M19 17v4M17 19h4"/>',
  layers:'<path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Zm-9 9 9 4.5 9-4.5m-18 4.5L12 21l9-4.5"/>',
  share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'
};
const icon=name=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${paths[name]||paths.workout}</svg>`;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>document.querySelector(s);
const fmt=n=>Number(n).toLocaleString(locale,{maximumFractionDigits:2,useGrouping:lang==='fr'});
const formatDate=(date,options={day:'numeric',month:'long'})=>new Date(date+'T12:00:00').toLocaleDateString(locale,options);
const timeFormat=seconds=>`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
const groups=['Pectoraux','Dos','Jambes','Épaules','Bras','Compléments'];
const sessionPresets=[
  [L('Tous','All'),L('Tous les muscles','All muscles'),null],
  ['Push',L('Séance Push (Pec · Épaules · Triceps)','Push (chest · shoulders · triceps)'),['Pectoraux','Épaules','Bras']],
  ['Pull',L('Séance Pull (Dos · Biceps)','Pull (back · biceps)'),['Dos','Bras']],
  ['Jambes',L('Séance Jambes & Fessiers','Legs & glutes'),['Jambes','Compléments']],
  ...groups.filter(g=>g!=='Jambes').map(g=>[g,tr(g),[g]])
];
const nav=[['session',L('Séance','Workout'),'workout'],['programs',L('Programmes','Programs'),'layers'],['exercises',L('Exercices','Exercises'),'book'],['history',L('Historique','History'),'history'],['progress',L('Progression','Progress'),'chart']];

let baseCatalog=[],catalog=[],byId=new Map(),state=emptyState(),view='session',editing=null,editingDirty=false,storageBlocked=false,rawRecovery=null,pendingImport=null,confirmAction=null,modalKind=null,returnToScanner=false;
let filters={search:'',group:L('Tous','All'),equipment:L('Tous','All'),scope:'essential',limit:60};
let pickerFilters={search:'',group:L('Tous','All'),equipment:L('Tous','All'),scope:'essential',limit:60};
let progPickerFilters={search:'',group:L('Tous','All'),scope:'essential'};
let progDraft=null,progRoutineIndex=0;
let pendingSharedItem=null,activeShareContext=null;
let scannerState={status:'idle',imageDataUrl:null,mimeType:'image/jpeg',error:null,result:null,matchedExercises:[]};
let poseCoachState={exerciseId:null,entryId:null,facingMode:'user',voiceEnabled:false,reps:0,videoFile:null,status:'idle'};
let deferredInstallPrompt=null;
let appConnected=false;
const PWA_ONBOARDING_KEY='serie_pwa_onboarding_v1';
let progressId='',toastTimeout;
const collapsedExercises=new Set();

function hasSeenPwaOnboarding(){
  // Sans compte, on vient essayer : l'installation reste proposée dans les réglages.
  if(accountMode()!=='account')return true;
  try { return localStorage.getItem(PWA_ONBOARDING_KEY) === '1'; } catch { return false; }
}
function markPwaOnboardingSeen(){
  try { localStorage.setItem(PWA_ONBOARDING_KEY, '1'); } catch {}
}

window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  deferredInstallPrompt=event;
  document.querySelectorAll('.installer').forEach(el=>{el.hidden=!canOfferInstall();});
  if(appConnected && !isStandaloneMode() && !hasSeenPwaOnboarding() && !modalKind){
    openPwaInstallModal();
  }
});

window.addEventListener('appinstalled',()=>{
  deferredInstallPrompt=null;
  document.querySelectorAll('.installer').forEach(el=>{el.hidden=true;});
  markPwaOnboardingSeen();
  if(modalKind==='pwa-install')closeModal();
  toast(L('SÉRIE. a été ajoutée à ton écran d’accueil !','SÉRIE. is on your home screen.'));
});

function isStandaloneMode(){
  return isNativeApp() || !!window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator?.standalone === true;
}

// Le navigateur intégré d'Instagram, Facebook ou TikTok ouvre les liens mais n'installe rien.
function isInAppBrowser(){return /Instagram|FBAN|FBAV|FB_IAB|musical_ly|TikTok|BytedanceWebview/i.test(navigator.userAgent||'');}
// Sur un écran tactile, un guide remplace la fenêtre du navigateur quand elle manque (iPhone, Firefox).
function canOfferInstall(){return !isStandaloneMode()&&(!!deferredInstallPrompt||globalThis.navigator?.maxTouchPoints>0);}
function installButton(){return isStandaloneMode()?'':`<button class="button secondary installer" data-action="install-pwa"${canOfferInstall()?'':' hidden'}>${icon('download')}${L('Installer l’application','Install the app')}</button>`;}

function openPwaInstallModal(showManualGuide=false){
  if(isStandaloneMode())return;
  const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  // Sur iPhone, l'application installée a son propre stockage : un carnet commencé dans Safari n'y passe pas.
  const separateNotebook=isIOS&&accountMode()==='guest'&&(state.sessions.length||state.draft);
  openModal(
    L('Ajouter SÉRIE. à l’écran d’accueil','Add SÉRIE. to your home screen'),
    `<div class="pwa-onboarding-card">
      <div class="pwa-onboarding-head">
        <img src="./assets/icon-192.png" alt="SÉRIE." class="pwa-onboarding-icon">
        <div>
          <strong>${L('SÉRIE. — Ton carnet de salle','SÉRIE. — Your gym notebook')}</strong>
          <p>${L('Accès direct en 1 clic, plein écran sans barre d’adresse et catalogue disponible hors-ligne à la salle.','Opens full screen, without the address bar, and works offline at the gym.')}</p>
        </div>
      </div>
      <ul class="pwa-perks-list">
        <li>${icon('check')}<span>${L('Ouverture instantanée depuis ton écran d’accueil','Opens from your home screen')}</span></li>
        <li>${icon('check')}<span>${L('Coach mouvement 3D &amp; Scanner IA de machines','Machine scanner and camera coach (experimental)')}</span></li>
        <li>${icon('check')}<span>${L('Fonctionne même quand le réseau de la salle capte mal','Your notebook works even with no signal at the gym')}</span></li>
      </ul>
      ${showManualGuide ? `<div class="pwa-manual-guide">
        ${isInAppBrowser()
          ? `<p><strong>${L('Ouvre d’abord SÉRIE. dans ton navigateur :','First open SÉRIE. in your browser:')}</strong></p><p>${L('Tu es dans le navigateur d’une autre application, qui ne peut rien installer.','You’re in another app’s browser, which can’t install anything.')}</p><ol class="steps"><li>${L('Ouvre le menu','Open the')} <strong>⋯</strong> ${L('en haut à droite.','menu at the top right.')}</li><li>${L('Choisis d’ouvrir la page dans','Choose to open the page in')} <strong>${isIOS?'Safari':'Chrome'}</strong> ${L('ou dans le navigateur externe.','or in the external browser.')}</li><li>${L('Touche','Tap')} <strong>${L('Installer l’application','Install the app')}</strong> ${L('une fois la page ouverte.','once the page is open.')}</li></ol>`
          : isIOS
          ? `<p><strong>${L('Sur iPhone / iPad (Safari) :','On iPhone or iPad (Safari):')}</strong></p><ol class="steps"><li>${L('Touche l’icône','Tap the')} <strong>${L('Partager','Share')}</strong> ${L('en bas de ton écran Safari.','icon at the bottom of Safari.')}</li><li>${L('Fais défiler et touche','Scroll down and tap')} <strong>${L('Sur l’écran d’accueil','Add to Home Screen')}</strong>.</li><li>${L('Touche','Tap')} <strong>${L('Ajouter','Add')}</strong> ${L('en haut à droite.','at the top right.')}</li></ol>${separateNotebook?`<p>${L('L’application installée a son propre carnet, séparé de celui de Safari. Exporte d’abord une sauvegarde dans les réglages, puis restaure-la dans l’application.','The installed app has its own notebook, separate from the one in Safari. Export a backup from Settings first, then restore it in the app.')}</p>`:''}`
          : `<p><strong>${L('Depuis le menu de ton navigateur :','From your browser menu:')}</strong></p><ol class="steps"><li>${L('Ouvre le menu','Open the')} <strong>⋮</strong> ${L('en haut à droite du navigateur.','menu at the top right of the browser.')}</li><li>${L('Touche','Tap')} <strong>${L('Installer l’application','Install app')}</strong> ${L('ou','or')} <strong>${L('Ajouter à l’écran d’accueil','Add to Home screen')}</strong>.</li></ol>`}
      </div>` : ''}
    </div>`,
    `${showManualGuide
      ? `<button class="button primary" data-action="dismiss-pwa-prompt">${L('J’ai compris','Got it')} ${icon('check')}</button>`
      : `<button class="button ghost" data-action="dismiss-pwa-prompt">${L('Plus tard','Later')}</button><button class="button primary" data-action="install-pwa">${icon('plus')}${L('Ajouter','Add')}</button>`}`,
    'APPLICATION MOBILE',
    'pwa-install'
  );
}

async function triggerPwaInstall(){
  if(deferredInstallPrompt){
    const promptEvent=deferredInstallPrompt;
    deferredInstallPrompt=null;
    try{
      await promptEvent.prompt();
      const choice=await promptEvent.userChoice;
      if(choice?.outcome==='accepted'){
        markPwaOnboardingSeen();
        closeModal();
      }
    }catch{
      openPwaInstallModal(true);
    }
  }else{
    openPwaInstallModal(true);
  }
}

function hapticTap(pattern=10){
  mobileHaptic(pattern);
}

let wakeLockSentinel=null;
async function syncWakeLock(){
  try {
    const navObj = globalThis.navigator;
    if (!navObj?.wakeLock) return;
    if (activeSession() && !wakeLockSentinel) {
      wakeLockSentinel = await navObj.wakeLock.request('screen');
      wakeLockSentinel.addEventListener?.('release', () => { wakeLockSentinel = null; });
    } else if (!activeSession() && wakeLockSentinel) {
      await wakeLockSentinel.release();
      wakeLockSentinel = null;
    }
  } catch {}
}

function playRestCompleteFeedback(){
  hapticTap([220, 100, 220]);
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    for (const [freq, delay] of [[660, 0], [880, 0.16]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.15);
    }
  } catch {}
}

const activeSession=()=>editing||state.draft;
const media=(exercise,index=0)=>esc(exercise?.images?.[index]||'./assets/favicon.svg');

function syncCatalogWithCustom(){
  const custom = Array.isArray(state.customExercises) ? state.customExercises : [];
  const seen = new Set(baseCatalog.map(ex => ex.id));
  const extras = custom.filter(ex => ex && ex.id && !seen.has(ex.id));
  catalog = [...baseCatalog, ...extras];
  byId = new Map(catalog.map(ex => [ex.id, ex]));
}

function registerCustomExercise(ex){
  if (!ex || byId.has(ex.id)) return byId.get(ex?.id);
  const valid = validateCustomExercise(ex);
  if (!Array.isArray(state.customExercises)) state.customExercises = [];
  if (!state.customExercises.some(c => c.id === valid.id)) {
    state.customExercises.push(valid);
  }
  syncCatalogWithCustom();
  return valid;
}

function toast(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('#toast').hidden=true,4500);}
function showStorageError(message){const el=$('#storage-alert');el.hidden=false;el.innerHTML=`${esc(message)} <button data-action="export">${L('Exporter mes données','Export my data')}</button>${rawRecovery?L(' <button data-action="recover-raw">Récupérer le fichier original</button>',' <button data-action="recover-raw">Get the original file</button>'):''}`;$('#save-status').textContent=L('Non sauvegardé','Not saved');}
function persist(){
  syncRestNotification(state.timer);
  const saved=saveAccount(state);
  if(saved===false&&accountMode()==='guest')showStorageError(L('Ce navigateur refuse d’enregistrer tes séances. Exporte-les avant de fermer la page.','This browser won’t save your workouts. Export them before you close the page.'));
  return saved;
}

function changed(){if(editing){editingDirty=true;}else persist();updateSessionSummary();}
function navMarkup(){return nav.map(([id,label,i])=>`<a href="#${id}" class="nav-link ${view===id?'active':''}" ${view===id?'aria-current="page"':''}>${icon(id==='session'&&activeSession()?'workout':i)}<span>${id==='session'&&activeSession()?L('Ma séance','My workout'):label}</span>${id==='session'&&state.draft?L('<i class="live-dot" aria-label="Séance en cours"></i>','<i class="live-dot" aria-label="Workout in progress"></i>'):''}</a>`).join('');}
function heading(title,subtitle='',extra=''){return `<div class="page-heading"><div><h1>${title}</h1>${subtitle?`<p>${subtitle}</p>`:''}</div>${extra}</div>`;}
// « Push — Pectoraux, Épaules & Triceps » : le premier mot en grand, le reste dessous. Le texte complet reste dans la page.
function routineName(name){
  name=tr(name);
  const [head,...rest]=String(name).split(' — ');
  if(!rest.length||head.length>16)return `<span class="nom-seul">${esc(name)}</span>`;
  return `<span class="nom-fort">${esc(head)}</span><span class="nom-lien"> — </span><span class="nom-suite">${esc(rest.join(' — '))}</span>`;
}
const shortName=name=>String(tr(name)).split(/ — | · /)[0];
const WORDS={exercice:'exercise',série:'set',séance:'workout',record:'record'};
const plural=(n,word)=>lang==='en'?`${n} ${WORDS[word]}${n===1?'':'s'}`:`${n} ${word}${n>1?'s':''}`;
const setsOf=routine=>routine.exercises.reduce((n,e)=>n+e.setsCount,0);
// Miniature de la photo de départ (scripts/thumbnails.py). Un exercice ajouté à la main n'en a pas.
function thumb(ex,extra=''){
  const known=baseCatalog.some(item=>item.id===ex?.id),mini=`./assets/mini/${esc(ex?.id)}`;
  if(!known)return `<img src="${media(ex)}" alt="" ${extra} loading="lazy">`;
  return `<img src="${mini}.webp" srcset="${mini}.webp 200w, ${ex.essential?`${mini}-480.webp 480w, `:''}${media(ex)} 850w" sizes="auto, 90px" alt="" ${extra} loading="lazy">`;
}
// Photo de départ, remplacée par la position d'arrivée au survol : le mouvement se lit sans ouvrir la fiche.
function photo(ex,className=''){
  return `<span class="photo ${className}">${thumb(ex)}${ex?.images?.[1]?`<img class="photo-fin" src="${media(ex,1)}" alt="" loading="lazy">`:''}</span>`;
}
const isBarbell=ex=>ex?.equipment==='Barre';
// La charge dessinée selon le matériel : disques, haltère, pile à goupille, ou règle pour le poids du corps.
function loadDrawing(ex,value,record){
  if(isBarbell(ex))return barbellSvg(value);
  if(ex.weightMode==='per-dumbbell')return dumbbellSvg(value);
  if(['Machine','Poulie'].includes(ex.equipment))return stackSvg(value,record);
  return rulerSvg(value,record);
}
// Séries d'un exercice comme on les écrit dans un carnet : 65 kg × 10, 10, 10, 8.
function setsText(sets,ex){
  if(!sets.length)return '';
  const bodyweight=ex?.weightMode==='bodyweight',same=sets.every(s=>s.weight===sets[0].weight);
  if(same)return `${bodyweight&&!sets[0].weight?'':`<b>${fmt(sets[0].weight)}</b> kg × `}${sets.map(s=>s.reps).join(', ')}${bodyweight&&!sets[0].weight?' reps':''}`;
  return sets.map(s=>`<b>${fmt(s.weight)}</b> × ${s.reps}`).join(', ');
}
function render(){
  document.body.dataset.view=view;
  document.body.classList.toggle('is-training',view==='session'&&!!activeSession());
  hideQuickStepper();
  syncWakeLock();
  plaqueSignature='';
  $('#desktop-nav').innerHTML=navMarkup();$('#mobile-nav').innerHTML=navMarkup();$('#breadcrumb-current').textContent=nav.find(n=>n[0]===view)?.[1]||'';
  $('#main').innerHTML=view==='session'?(activeSession()?workoutPage():homePage()):view==='programs'?programsPage():view==='exercises'?catalogPage():view==='history'?historyPage():progressPage();
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));updateTimer();watchPlaque();
}
function go(target){
  if(editingDirty&&target!=='session'){confirm(L('Quitter la modification ?','Stop editing?'),L('Les changements de cette séance ne sont pas encore enregistrés.','Your changes to this workout aren’t saved yet.'),()=>{editing=null;editingDirty=false;go(target);},L('Quitter sans enregistrer','Leave without saving'));return;}
  if(target!=='session')editing=null;
  if(location.hash===`#${target}`){view=target;render();}else location.hash=target;
}

function allPrograms(){
  const custom = Array.isArray(state.programs) ? state.programs : [];
  const validIds = byId.size ? new Set(byId.keys()) : null;
  const builtins = state.gymProfile
    ? BUILTIN_PROGRAMS.map(p => adaptProgramForGym(p, state.gymProfile, validIds))
    : BUILTIN_PROGRAMS;
  return [...custom, ...builtins];
}
function getActiveProgram(){
  const list = allPrograms();
  if (state.activeProgramId) {
    const found = list.find(p => p.id === state.activeProgramId);
    if (found) return found;
  }
  return null;
}

function gymBannerMarkup(){
  const gym = getGymProfile(state.gymProfile);
  if (!gym) {
    return `<button type="button" class="gym-selector-bar" data-action="gym-selector">
      <span class="gym-pin">${icon('workout')}</span>
      <span class="gym-bar-text">
        <strong>${L('Dans quelle salle t’entraînes-tu ?','Where do you train?')}</strong>
        <small>${L('On Air, Fitness Park, Basic-Fit ou à la maison','On Air, Fitness Park, Basic-Fit or at home')}</small>
      </span>
      <span class="gym-bar-cta">${L('Choisir','Choose')}</span>
    </button>`;
  }
  return `<button type="button" class="gym-selector-bar active" data-action="gym-selector">
    <span class="gym-pin">${icon(gym.isHome ? 'home' : 'workout')}</span>
    <span class="gym-bar-text">
      <strong>${esc(tr(gym.name))}</strong>
      <small>${L('Programmes et machines adaptés à cette salle','Programs and machines match this gym')}</small>
    </span>
    <span class="gym-bar-cta">${L('Changer','Change')}</span>
  </button>`;
}

function openGymSelectorModal(){
  const current = state.gymProfile || '';
  openModal(
    L('Où est-ce que tu t’entraînes ?','Where do you train?'),
    `<div class="gym-modal-intro">
      <p>${L('Choisis ta salle ou ton équipement maison : les programmes et les exercices proposés s’adaptent au matériel que tu as.','Choose your gym or your home equipment. Programs and exercises adapt to what you have.')}</p>
      <div class="gym-cards-list">
        ${GYM_PROFILES.map(g => `<button type="button" class="gym-choice-card ${current === g.id ? 'selected' : ''}" data-action="select-gym" data-gym="${esc(g.id)}">
          <div class="gym-choice-top">
            <strong>${esc(tr(g.name))}</strong>
            <span class="gym-choice-badge">${esc(tr(g.badge))}</span>
          </div>
          <p>${esc(tr(g.description))}</p>
          <span class="gym-choice-check">${current === g.id ? `${icon('check')}${L(' Ta salle',' Your gym')}` : L('Choisir','Choose')}</span>
        </button>`).join('')}
      </div>
    </div>`,
    `${current ? `<button class="button ghost" data-action="select-gym" data-gym="">${L('Toutes les salles (standard)','Any gym')}</button>` : ''}<button class="button primary" data-action="close-modal">${L('Continuer','Continue')}</button>`,
    'MA SALLE & MON ÉQUIPEMENT',
    'gym-selector'
  );
}

function routineButton(prog,routine,label=L('Démarrer','Start'),className='primary'){
  return `<button class="button ${className}" data-action="start-routine" data-program="${esc(prog.id)}" data-routine="${esc(routine.id)}" aria-label="${L(`Démarrer la routine ${esc(routine.name)}`,`Start ${esc(tr(routine.name))}`)}">${icon('play')}${label}</button>`;
}

function weekMarkup(){
  const days=weekActivity(state.sessions,today()),count=days.reduce((n,d)=>n+d.sessions.length,0);
  return `<section class="week-card" aria-label="${L('Activité de la semaine','This week’s activity')}">
    <div class="section-heading"><h2>${L('Cette semaine','This week')}</h2><span class="week-count">${L(`<strong>${count}</strong> séance${count>1?'s':''}`,`<strong>${count}</strong> workout${count===1?'':'s'}`)}</span></div>
    <div class="week-strip">${days.map(d=>`<div class="week-day ${d.today?'is-today':''} ${d.sessions.length?'is-done':''}" ${d.today?'aria-current="date"':''}><span>${d.label}</span><strong>${d.day}</strong><small>${d.sessions.length?esc(shortName(d.sessions[0].name)):d.today?L('auj.','today'):''}</small></div>`).join('')}</div>
  </section>`;
}
// Le mois en cours, puis les mois précédents où il y a eu des séances.
function monthsMarkup(){
  const now=today(),months=[now.slice(0,7),...[...new Set(state.sessions.map(s=>s.date.slice(0,7)))].sort().reverse()].filter((m,i,all)=>all.indexOf(m)===i).slice(0,3);
  return `<section class="calendrier" aria-label="${L('Jours de séance','Workout days')}">${months.map(month=>{
    const sessions=state.sessions.filter(s=>s.date.startsWith(month)),trained=new Set(sessions.map(s=>s.date)),[y,m]=month.split('-').map(Number);
    const offset=(new Date(y,m-1,1).getDay()+6)%7,days=new Date(y,m,0).getDate();
    return `<div class="mois"><div class="section-heading"><h2>${esc(formatDate(month+'-01',{month:'long',year:'numeric'}))}</h2><span>${L(`<strong>${sessions.length}</strong> séance${sessions.length>1?'s':''}`,`<strong>${sessions.length}</strong> workout${sessions.length===1?'':'s'}`)}</span></div>
      <div class="mois-grille">${[...L('LMMJVSD','MTWTFSS')].map(d=>`<span aria-hidden="true">${d}</span>`).join('')}${Array.from({length:days},(_,i)=>{const key=`${month}-${String(i+1).padStart(2,'0')}`;return `<i class="${trained.has(key)?'faite':''} ${key===now?'aujourdhui':''}" ${i?'':`style="grid-column:${offset+1}"`}>${i+1}</i>`;}).join('')}</div></div>`;
  }).join('')}</section>`;
}

function lastSessionOf(routine){
  return [...state.sessions].sort((a,b)=>b.date.localeCompare(a.date)||b.startedAt.localeCompare(a.startedAt)).find(s=>s.name===routine.name);
}
function routineCard(prog,routine){
  const detail=`data-action="routine-detail" data-program="${esc(prog.id)}" data-routine="${esc(routine.id)}"`,last=lastSessionOf(routine);
  return `<article class="routine-card compact-routine">
    <div class="routine-texte"><h3><button ${detail}>${routineName(routine.name)}</button></h3><p>${plural(routine.exercises.length,'exercice')}, ${plural(setsOf(routine),'série')}${last?L(`. Dernière fois le ${esc(formatDate(last.date,{day:'numeric',month:'long'}))}`,`. Last done on ${esc(formatDate(last.date,{day:'numeric',month:'long'}))}`):''}</p></div>
    <div class="routine-photos" aria-hidden="true">${routine.exercises.slice(0,5).map(e=>byId.get(e.exerciseId)).filter(Boolean).map(ex=>photo(ex)).join('')}</div>
    ${routineButton(prog,routine,L('<span>Démarrer</span>','<span>Start</span>'),'secondary routine-start')}
  </article>`;
}
// La prochaine séance du programme : son nom, la barre du premier exercice déjà chargée, puis chaque exercice en photo.
function nextRoutineCard(prog,routine){
  const last=lastSessionOf(routine),rows=routine.exercises.map(item=>({item,ex:byId.get(item.exerciseId)})).filter(r=>r.ex).map(r=>({...r,best:progression(state.sessions,r.ex.id).at(-1)}));
  const bar=rows.find(r=>isBarbell(r.ex)&&r.best?.weight>=BAR_KG);
  return `<article class="recommended-routine plaque">
    <div class="prochaine-texte"><p class="plaque-serie">${last?L(`Prochaine séance, faite la dernière fois le ${esc(formatDate(last.date))}`,`Next workout, last done on ${esc(formatDate(last.date))}`):L('Prochaine séance','Next workout')}</p>
    <h3><button data-action="routine-detail" data-program="${esc(prog.id)}" data-routine="${esc(routine.id)}">${routineName(routine.name)}</button></h3>
    ${routineButton(prog,routine,L('Démarrer la séance','Start workout'),'primary grand')}</div>
    ${bar?`<div class="prochaine-barre">${fullBarSvg(bar.best.weight)}<p>${L(`<b>${fmt(bar.best.weight)} kg</b> au ${esc(bar.ex.name.toLowerCase())}`,`<b>${fmt(bar.best.weight)} kg</b> on ${esc(bar.ex.name.toLowerCase())}`)}<span>${esc(platesText(bar.best.weight))}</span></p></div>`:''}
    <ul class="plaque-liste" style="--exos:${rows.length}">${rows.map(({item,ex,best})=>`<li><button data-action="exercise" data-id="${esc(ex.id)}">${photo(ex)}<span class="exo-nom">${esc(ex.name)}</span><span class="exo-charge">${best?(best.weight?`<strong>${fmt(best.weight)}</strong> kg`:`<strong>${best.reps}</strong> reps`):''}<small>${plural(item.setsCount,'série')}</small></span></button></li>`).join('')}</ul>
  </article>`;
}

// Charges des derniers exercices suivis : première et dernière séance, sans extrapolation.
function progressSummary(ids){
  const rows=ids.map(id=>({ex:byId.get(id),points:progression(state.sessions,id)})).filter(r=>r.ex&&r.points.length).slice(0,6);
  if(!rows.length)return '';
  return `<section class="cote-bloc" aria-label="${L('Progression','Progress')}"><div class="section-heading"><h2>${L('Tes charges','Your weights')}</h2><a href="#progress" class="text-button">${L('Voir la progression','See progress')}</a></div><ul class="cote-liste">${rows.map(({ex,points})=>{
    const {now,unit,text}=trend(points);
    return `<li>${isBarbell(ex)?platesMiniSvg(now):''}<span>${esc(ex.name)}<small>${text}</small></span><strong>${fmt(now)}<small> ${unit}</small></strong></li>`;
  }).join('')}</ul></section>`;
}
// Écart entre la première et la dernière séance d'un exercice.
function trend(points){
  const last=points.at(-1),first=points[0],useReps=points.every(p=>p.weight===0),unit=useReps?'reps':'kg',now=useReps?last.reps:last.weight,delta=now-(useReps?first.reps:first.weight);
  const since=esc(formatDate(first.date,{day:'numeric',month:'short'}));
  return {now,unit,delta,useReps,text:points.length<2?L('une seule séance','only one workout'):delta?L(`${delta>0?'+':'−'}${fmt(Math.abs(delta))} ${unit} depuis le ${since}`,`${delta>0?'+':'−'}${fmt(Math.abs(delta))} ${unit} since ${since}`):L(`stable depuis le ${since}`,`same since ${since}`)};
}

function homePage(){
  const active=getActiveProgram(),suggested=allPrograms().find(p=>p.builtin)||BUILTIN_PROGRAMS[0],prog=active||suggested;
  const next=active?nextRoutine(active,state.sessions):null;
  const routines=prog.routines.filter(r=>r.id!==next?.id);
  const custom=(state.programs||[]).filter(p=>p.id!==active?.id);
  const recent=[...state.sessions].sort((a,b)=>b.date.localeCompare(a.date)||b.startedAt.localeCompare(a.startedAt)).slice(0,1);
  const followed=(next||prog.routines[0])?.exercises.map(e=>e.exerciseId)||[];
  // Premier passage : commencer ou scanner d'abord, les séances proposées ensuite.
  const premiere=!active&&!state.sessions.length,actions=`<div class="start-actions"><button class="button ${next?'secondary':'primary'} start-empty" data-action="start">${icon('plus')}${L('Commencer une séance libre','Start an empty workout')}</button><button class="button secondary scan-shortcut" data-action="scanner" aria-label="${L('Scanner une machine','Scan a machine')}">${icon('camera')}<span>${L('Scanner une machine','Scan a machine')}</span></button>${installButton()}</div>`;
  return `${heading(L('Entraînement','Training'),'',`<button class="icon-button" data-action="settings" aria-label="${L('Réglages','Settings')}">${icon('settings')}</button>`)}
    ${next?nextRoutineCard(prog,next):''}
    <div class="accueil"><div class="accueil-principal">
    ${premiere?actions:''}
    <section class="routines-section"><div class="section-heading routines-heading"><div><h2>${next?L('Les autres séances','Other workouts'):active?L('Mes routines','My workouts'):L('Routines de départ','Starter workouts')}</h2><p>${esc(tr(prog.name))}</p></div><div class="section-heading-actions"><button class="icon-button" data-action="open-import-code" aria-label="${L('Importer un code de programme','Enter a program code')}">${icon('share')}</button><button class="text-button" data-action="new-program">${icon('plus')}${L('Créer','Create')}</button></div></div>
      <div class="routine-grid">${routines.map(r=>routineCard(prog,r)).join('')}</div>
    </section>
    ${custom.map(p=>`<section class="routines-section"><div class="section-heading"><h2>${esc(tr(p.name))}</h2><button class="text-button" data-action="edit-program" data-id="${esc(p.id)}">${L('Modifier','Edit')}</button></div><div class="routine-grid">${p.routines.map(r=>routineCard(p,r)).join('')}</div></section>`).join('')}
    ${premiere?'':actions}
    ${gymBannerMarkup()}
    </div><aside class="cote" aria-label="${L('Semaine et progression','Week and progress')}">${weekMarkup()}${progressSummary(followed)}
    ${recent.length?`<section class="recent-section"><div class="section-heading"><h2>${L('Dernière séance','Last workout')}</h2><a href="#history" class="text-button">${L('Ouvrir le carnet','Open notebook')}</a></div>${recent.map(s=>historyItem(s,true)).join('')}</section>`:''}</aside></div>`;
}

function routineDetail(programId,routineId){
  const prog=allPrograms().find(p=>p.id===programId),routine=prog?.routines.find(r=>r.id===routineId);
  if(!routine)return;
  openModal(esc(tr(routine.name)),`<p class="routine-detail-meta">${plural(routine.exercises.length,'exercice')}, ${plural(setsOf(routine),'série')}</p><ul class="routine-detail-list">${routine.exercises.map(item=>{const ex=byId.get(item.exerciseId),best=ex&&progression(state.sessions,ex.id).at(-1);return ex?`<li><button data-action="exercise" data-id="${esc(ex.id)}">${photo(ex)}<span><strong>${esc(ex.name)}</strong><small>${esc(tr(ex.group))}, ${esc(tr(ex.equipment).toLowerCase())}</small></span></button><span>${plural(item.setsCount,'série')}${best?.weight?`<b>${fmt(best.weight)} kg</b>`:''}</span></li>`:'';}).join('')}</ul>`,routineButton(prog,routine,L('Démarrer cette séance','Start this workout')),'','routine');
}

function programCardMarkup(prog, isActive){
  const isShared=prog.visibility==='shared';
  const facts=[tr(prog.frequency)?.replace('/ sem.','par semaine'),tr(prog.level)].filter(Boolean).map(esc);
  return `<article class="program-card ${isActive?'active-program':''}">
    <div class="program-card-header">
      <div><h2>${esc(tr(prog.name))}</h2>
        <p class="program-faits">${facts.map(f=>`<span>${f}</span>`).join('')}${prog.builtin?'':`<span class="program-badge">${icon(isShared?'globe':'lock')}${isShared?L('Partagé','Shared'):L('Privé','Private')}</span>`}</p>
        ${prog.description?`<p class="program-desc">${esc(tr(prog.description))}</p>`:''}</div>
      <button class="icon-button" data-action="program-options" data-id="${esc(prog.id)}" aria-label="${L(`Options de ${esc(prog.name)}`,`Options for ${esc(tr(prog.name))}`)}" aria-haspopup="dialog">${icon('more')}</button>
    </div>
    ${isActive?'':`<div class="program-barres">${prog.routines.map(r=>`<p>${routineBarSvg(r.exercises.map(e=>e.setsCount))}<span>${esc(prog.routines.every(v=>shortName(v.name)===shortName(r.name))?tr(r.name).split(' — ').slice(1).join(' — ')||tr(r.name):shortName(r.name))}<small>${plural(setsOf(r),'série')}</small></span></p>`).join('')}</div>`}
    <details class="program-details" ${isActive?'open':''}><summary><span>${plural(prog.routines.length,'séance')}</span><span>${icon('chevron')}</span></summary><div class="program-routines-list">
      ${prog.routines.map(r=>`<div class="program-routine-row">
        <button class="program-routine-link" data-action="routine-detail" data-program="${esc(prog.id)}" data-routine="${esc(r.id)}">${isActive?`<span class="seance-photos" aria-hidden="true">${r.exercises.slice(0,3).map(e=>byId.get(e.exerciseId)).filter(Boolean).map(ex=>photo(ex)).join('')}</span>`:''}<span class="seance-nom">${routineName(r.name)}</span><small>${plural(r.exercises.length,'exercice')}, ${plural(setsOf(r),'série')}</small></button>
        ${isActive?`<ul class="seance-exos">${r.exercises.map(e=>{const ex=byId.get(e.exerciseId),best=ex&&progression(state.sessions,ex.id).at(-1);return ex?`<li><span>${esc(ex.name)}</span><span>${e.setsCount} ×</span><b>${best?best.weight?`${fmt(best.weight)} kg`:`${best.reps} reps`:''}</b></li>`:'';}).join('')}</ul>`:''}
        ${routineButton(prog,r,L('<span>Démarrer</span>','<span>Start</span>'),'secondary routine-start')}
      </div>`).join('')}
    </div></details>
    ${isActive?'':`<button class="button secondary program-use" data-action="activate-program" data-id="${esc(prog.id)}">${L('Choisir ce programme','Choose this program')}</button>`}
  </article>`;
}

function programOptions(id){
  const prog=allPrograms().find(p=>p.id===id);if(!prog)return;
  openModal(esc(tr(prog.name)),`<div class="action-list">
    <button data-action="${prog.builtin?'customize-program':'edit-program'}" data-id="${esc(id)}">${icon('edit')}${prog.builtin?L('Personnaliser','Customise'):L('Modifier le programme','Edit program')}${icon('chevron')}</button>
    <button data-action="share-program" data-id="${esc(id)}">${icon('share')}${prog.visibility==='shared'?L('Voir le code de partage','See the share code'):L('Partager le programme','Share program')}${icon('chevron')}</button>
    ${state.activeProgramId===id?`<button data-action="deactivate-program">${icon('pause')}${L('Désactiver le programme','Stop this program')}</button>`:''}
    ${prog.builtin?'':`<button class="destructive-action" data-action="delete-program" data-id="${esc(id)}">${icon('trash')}${L('Supprimer le programme','Delete program')}</button>`}
  </div>`,'','','program-options');
}

function programsPage(){
  const custom=(Array.isArray(state.programs)?state.programs:[]),active=getActiveProgram(),mine=custom.filter(p=>p.id!==active?.id);
  const builtins=allPrograms().filter(p=>p.builtin&&p.id!==active?.id);
  const legend=L('Sur chaque barre, un disque par exercice : plus il est haut, plus il a de séries.','On each bar, one plate per exercise. A taller plate means more sets.');
  return `${heading(L('Programmes','Programs'),'',`<div class="heading-actions-row"><button class="icon-button heading-icon" data-action="open-import-code" aria-label="${L('Importer un code de programme','Enter a program code')}">${icon('share')}</button><button class="button secondary create-icon" data-action="new-program" aria-label="${L('Créer un programme','Create a program')}">${icon('plus')}<span>${L('Créer un programme','Create a program')}</span></button></div>`)}
  ${active?`<section class="programs-section en-cours" aria-label="${L('Programme en cours','Current program')}">${programCardMarkup(active,true)}</section>`:''}
  ${gymBannerMarkup()}
  ${mine.length?`<section class="programs-section"><div class="section-heading"><div><h2>${L('Mes programmes','My programs')}</h2><p>${legend}</p></div></div><div class="programs-stack">${mine.map(p=>programCardMarkup(p,false)).join('')}</div></section>`:''}
  <section class="programs-section">
    <div class="section-heading"><div><h2>${active?L('Changer de programme','Switch program'):L('Choisir un programme','Choose a program')}</h2><p>${mine.length?'':legend}</p></div></div>
    <div class="programs-stack">${builtins.map(p=>programCardMarkup(p,false)).join('')}</div>
  </section>`;
}

function startRoutineWorkout(programId, routineId){
  const prog = allPrograms().find(p => p.id === programId);
  const routine = prog?.routines.find(r => r.id === routineId);
  if (!routine) return;
  const launch = () => {
    state.draft = sessionFromRoutine(routine, byId, state.sessions);
    state.timer = null;
    persist();
    closeModal();
    go('session');
    render();
  };
  if (state.draft && state.draft.exercises.length) {
    confirm(
      L('Remplacer la séance en cours ?','Replace your current workout?'),
      L(`Ta séance en cours sera remplacée par « ${routine.name} » du programme ${prog.name}.`,`Your current workout will be replaced by “${tr(routine.name)}” from ${tr(prog.name)}.`),
      launch,
      L('Lancer cette séance','Start this workout')
    );
  } else {
    launch();
  }
}

function openProgramBuilder(sourceProg = null, asCopy = false){
  if (sourceProg) {
    progDraft = structuredClone(sourceProg);
    if (asCopy || progDraft.builtin) {
      progDraft.id = 'prog-' + uid();
      progDraft.name = asCopy ? `${tr(sourceProg.name)}${L(' (Perso)',' (my version)')}` : sourceProg.name;
      progDraft.builtin = false;
      progDraft.visibility = 'private';
      progDraft.routines = progDraft.routines.map(r => ({ ...r, id: 'rt-' + uid() }));
    } else if (!progDraft.visibility) {
      progDraft.visibility = 'private';
    }
  } else {
    progDraft = {
      id: 'prog-' + uid(),
      name: 'Mon programme personnalisé',
      frequency: '3 séances / sem.',
      level: 'Personnalisé',
      description: '',
      builtin: false,
      visibility: 'private',
      routines: [
        { id: 'rt-' + uid(), name: 'Séance 1 — Haut du corps', exercises: [] },
        { id: 'rt-' + uid(), name: 'Séance 2 — Bas du corps', exercises: [] }
      ]
    };
  }
  progRoutineIndex = 0;
  progPickerFilters = { search: '', group: L('Tous','All'), scope: 'essential' };
  renderProgramBuilderModal();
}

function progBuilderPickerMarkup(){
  const currentRoutine = progDraft.routines[progRoutineIndex];
  const selectedIds = new Set(currentRoutine?.exercises.map(e => e.exerciseId));
  const q = normalizeText(progPickerFilters.search);
  const searching = q.length > 0;
  const effectiveScope = searching ? 'all' : progPickerFilters.scope;
  const list = catalog.filter(ex => {
    if (effectiveScope === 'essential' && !ex.essential && !ex.isCustom) return false;
    if (!matchesPresetGroup(ex, progPickerFilters.group)) return false;
    if (!searching) return true;
    const hay = normalizeText([ex.name, ex.englishName, ex.frenchName, tr(ex.group), tr(ex.equipment), ...(ex.muscles || []).map(tr), ex.group, ex.equipment, ...(ex.muscles || [])].join(' '));
    return q.split(/\s+/).every(tok => hay.includes(tok));
  }).slice(0, 40);

  return `<div class="prog-picker-box">
    <div class="prog-picker-header">
      <h4>${L(`Ajouter des exercices à « ${esc(currentRoutine?.name || 'la séance')} »`,`Add exercises to “${esc(tr(currentRoutine?.name) || 'the workout')}”`)}</h4>
      <div class="scope-tabs">
        <button class="scope-tab ${!searching && progPickerFilters.scope==='essential'?'active':''}" data-action="prog-picker-scope" data-scope="essential">${L('Les plus connus','Best known')}</button>
        <button class="scope-tab ${searching || progPickerFilters.scope==='all'?'active':''}" data-action="prog-picker-scope" data-scope="all">${L(`Tous (${catalog.length})`,`All (${catalog.length})`)}</button>
      </div>
    </div>
    <div class="search-box" style="margin:10px 0">${icon('search')}<input type="search" id="prog-picker-search" placeholder="${L('Chercher un exercice à ajouter (ex: Développé, Tirage, Squat…)','Find an exercise to add (e.g. bench press, row, squat…)')}" value="${esc(progPickerFilters.search)}"></div>
    <div class="chips" style="margin-bottom:12px">${sessionPresets.map(([key,label])=>`<button class="chip ${key===progPickerFilters.group?'active':''}" data-action="prog-picker-group" data-group="${key}">${label}</button>`).join('')}</div>
    <div class="picker-grid prog-picker-grid">
      ${list.map(ex => `<button class="picker-item ${selectedIds.has(ex.id)?'selected':''}" data-action="prog-toggle-exercise" data-id="${esc(ex.id)}">
        ${photo(ex)}
        <span><strong>${esc(ex.name)}</strong><small>${esc(tr(ex.group))}, ${esc(tr(ex.equipment).toLowerCase())}</small></span>
        ${icon(selectedIds.has(ex.id)?'check':'plus')}
      </button>`).join('') || L('<p class="no-results">Aucun exercice trouvé.</p>','<p class="no-results">No exercise found.</p>')}
    </div>
  </div>`;
}

function progBuilderBodyMarkup(){
  if (!progDraft) return '';
  const currentRoutine = progDraft.routines[progRoutineIndex] || progDraft.routines[0];
  const isShared = progDraft.visibility === 'shared';
  return `<div class="prog-builder">
    <div class="prog-meta-grid">
      <label>${L('Nom du programme','Program name')}
        <input type="text" id="prog-name-input" maxlength="120" value="${esc(tr(progDraft.name))}" placeholder="${L('Ex: Mon Split 4 jours','E.g. My 4-day split')}">
      </label>
      <label>${L('Fréquence souhaitée','How often')}
        <input type="text" id="prog-freq-input" maxlength="60" value="${esc(tr(progDraft.frequency))}" placeholder="${L('Ex: 3 séances / sem.','E.g. 3 workouts a week')}">
      </label>
    </div>
    <label class="prog-desc-label">${L('Objectif ou note (optionnel)','Goal or note (optional)')}
      <input type="text" id="prog-desc-input" maxlength="300" value="${esc(tr(progDraft.description))}" placeholder="${L('Ex: Focus prise de force haut du corps et rappel jambes','E.g. Upper-body strength, plus some legs')}">
    </label>

    <div class="visibility-picker">
      <span class="visibility-label">${L('Visibilité du programme','Who can see this program')}</span>
      <div class="visibility-choices">
        <button type="button" class="visibility-choice ${!isShared ? 'active' : ''}" data-action="prog-set-visibility" data-visibility="private">
          ${icon('lock')}
          <span>
            <strong>${L('Privé','Private')}</strong>
            <small>${L('Uniquement dans mon carnet','Only in my notebook')}</small>
          </span>
        </button>
        <button type="button" class="visibility-choice ${isShared ? 'active' : ''}" data-action="prog-set-visibility" data-visibility="shared">
          ${icon('globe')}
          <span>
            <strong>${L('Partager (Code &amp; Lien)','Share (code &amp; link)')}</strong>
            <small>${L('Tout le monde peut le faire avec le code','Anyone with the code can use it')}</small>
          </span>
        </button>
      </div>
      ${isShared ? `<p class="visibility-hint">${icon('share')} ${L('Dès l’enregistrement, tu obtiendras un <strong>code à partager</strong> et un lien direct à envoyer à tes amis.','Once you save, you’ll get a <strong>code to share</strong> and a direct link to send to your friends.')}</p>` : ''}
    </div>

    <div class="prog-routines-tabs">
      <div class="prog-tabs-list">
        ${progDraft.routines.map((r, i) => `<button class="prog-tab ${i === progRoutineIndex ? 'active' : ''}" data-action="prog-select-routine" data-index="${i}">
          <span>${L(`Séance ${i + 1}`,`Workout ${i + 1}`)}</span>
          <strong>${esc(tr(r.name))}</strong>
          <small>${r.exercises.length} ex.</small>
        </button>`).join('')}
        <button class="prog-tab add-tab" data-action="prog-add-routine">${icon('plus')}${L('Ajouter une séance','Add a workout')}</button>
      </div>
    </div>

    ${currentRoutine ? `<div class="prog-routine-editor panel">
      <div class="prog-routine-editor-head">
        <label style="flex:1">${L(`Nom de la séance ${progRoutineIndex + 1}`,`Name of workout ${progRoutineIndex + 1}`)}
          <input type="text" id="prog-routine-name-input" maxlength="120" value="${esc(tr(currentRoutine.name))}" placeholder="${L('Ex: Séance Push — Pectoraux & Épaules','E.g. Push — Chest & shoulders')}">
        </label>
        ${progDraft.routines.length > 1 ? `<button class="button danger small" data-action="prog-remove-routine" data-index="${progRoutineIndex}">${icon('trash')}${L('Supprimer cette séance','Delete this workout')}</button>` : ''}
      </div>

      <div class="prog-selected-exercises">
        <h4>${L(`Exercices de cette séance (${currentRoutine.exercises.length})`,`Exercises in this workout (${currentRoutine.exercises.length})`)}</h4>
        ${currentRoutine.exercises.length ? `<div class="prog-selected-list">
          ${currentRoutine.exercises.map((item, idx) => {
            const ex = byId.get(item.exerciseId);
            if (!ex) return '';
            return `<div class="prog-selected-row">
              <span class="set-number">${idx + 1}</span>
              ${thumb(ex)}
              <div class="prog-selected-name">
                <strong>${esc(ex.name)}</strong>
                <small>${esc(tr(ex.group))}, ${esc(tr(ex.equipment).toLowerCase())}</small>
              </div>
              <div class="prog-sets-stepper">
                <button class="icon-button" data-action="prog-sets-delta" data-index="${idx}" data-delta="-1" aria-label="${L('Moins de séries','Fewer sets')}">−</button>
                <span>${L(`<strong>${item.setsCount}</strong> séries`,`<strong>${item.setsCount}</strong> sets`)}</span>
                <button class="icon-button" data-action="prog-sets-delta" data-index="${idx}" data-delta="1" aria-label="${L('Plus de séries','More sets')}">+</button>
              </div>
              <button class="icon-button" data-action="prog-remove-exercise" data-index="${idx}" aria-label="${L(`Retirer ${esc(ex.name)}`,`Remove ${esc(ex.name)}`)}">${icon('close')}</button>
            </div>`;
          }).join('')}
        </div>` : `<p class="prog-empty-hint">${L('Aucun exercice dans cette séance pour l’instant. Clique sur les exercices ci-dessous pour les ajouter.','No exercises in this workout yet. Tap the exercises below to add them.')}</p>`}
      </div>

      <div id="prog-picker-container">${progBuilderPickerMarkup()}</div>
    </div>` : ''}
  </div>`;
}

function renderProgramBuilderModal(){
  openModal(
    L('Modifier le programme','Edit program'),
    `<div id="prog-builder-root">${progBuilderBodyMarkup()}</div>`,
    `<button class="button ghost" data-action="close-modal">${L('Annuler','Cancel')}</button><button class="button primary" data-action="save-program">${icon('check')}${L('Enregistrer mon programme','Save my program')}</button>`,
    'PROGRAMME PERSONNALISÉ',
    'program-builder'
  );
}

function saveProgramDraft(){
  if (!progDraft) return;
  progDraft.name = progDraft.name.trim() || 'Mon programme';
  const emptyRoutine = progDraft.routines.find(r => !r.exercises.length);
  if (emptyRoutine) {
    toast(L(`Ajoute au moins un exercice dans « ${emptyRoutine.name} » avant d’enregistrer.`,`Add at least one exercise to “${tr(emptyRoutine.name)}” before you save.`));
    return;
  }
  const validIds = new Set(catalog.map(e => e.id));
  const validated = validateProgram(progDraft, validIds);
  if (!Array.isArray(state.programs)) state.programs = [];
  const idx = state.programs.findIndex(p => p.id === validated.id);
  if (idx >= 0) state.programs[idx] = validated;
  else state.programs.unshift(validated);
  state.activeProgramId = validated.id;
  persist();
  progDraft = null;
  closeModal();
  go('programs');
  render();
  if (validated.visibility === 'shared') {
    openShareModal('program', validated);
    toast(L(`Programme « ${validated.name} » enregistré et prêt à partager !`,`“${tr(validated.name)}” is saved and ready to share.`));
  } else {
    toast(L(`Programme « ${validated.name} » enregistré (privé) et activé.`,`“${tr(validated.name)}” is saved (private) and active.`));
  }
}

function buildShareLink(code){
  try {
    const u = new URL(window.location.href);
    u.hash = '';
    u.search = `?share=${encodeURIComponent(code)}`;
    return u.toString();
  } catch {
    return `?share=${encodeURIComponent(code)}`;
  }
}

function openShareModal(type, item){
  if (!item) return;
  if (type === 'session' && (!item.exercises || !item.exercises.length)) {
    toast(L('Ajoute au moins un exercice à ta séance avant de la partager.','Add at least one exercise to your workout before you share it.'));
    return;
  }
  const isBuiltin = !!item.builtin;
  const isShared = isBuiltin || item.visibility === 'shared';
  const code = encodeShareCode(type, item, baseCatalog.map(e => e.id));
  const link = buildShareLink(code);
  activeShareContext = { type, item, code, link };

  const typeLabel = type === 'program' ? 'programme' : 'séance';
  openModal(
    L(`Partager : ${esc(item.name)}`,`Share: ${esc(tr(item.name))}`),
    `<div class="share-modal-box">
      ${!isBuiltin ? `<div class="visibility-picker">
        <span class="visibility-label">${L(`Statut de ce ${typeLabel === 'programme' ? 'programme' : 'cette séance'}`,`Who can use this ${typeLabel === 'programme' ? 'program' : 'workout'}`)}</span>
        <div class="visibility-choices">
          <button type="button" class="visibility-choice ${!isShared ? 'active' : ''}" data-action="toggle-share-visibility" data-visibility="private">
            ${icon('lock')}
            <span>
              <strong>${L('Privé','Private')}</strong>
              <small>${L('Uniquement pour moi','Only for me')}</small>
            </span>
          </button>
          <button type="button" class="visibility-choice ${isShared ? 'active' : ''}" data-action="toggle-share-visibility" data-visibility="shared">
            ${icon('globe')}
            <span>
              <strong>${L('Partagé','Shared')}</strong>
              <small>${L('Ouvert via code ou lien','Open with a code or link')}</small>
            </span>
          </button>
        </div>
      </div>` : ''}

      <div class="share-code-card panel">
        
        <p class="share-help">${L(`Envoie ce code ou le lien direct à n’importe qui : il lui suffit de cliquer sur <strong>« Entrer un code »</strong> dans l’application pour récupérer ${type === 'program' ? 'ton programme complet' : 'ta séance'}.`,`Send this code or the direct link to anyone. They tap <strong>“Enter a code”</strong> in the app to get ${type === 'program' ? 'your whole program' : 'your workout'}.`)}</p>
        <div class="share-code-row">
          <input type="text" id="share-code-output" readonly value="${esc(code)}" aria-label="${L('Code de partage','Share code')}">
          <button type="button" class="button secondary small" data-action="copy-share-code">${icon('copy')}${L('Copier le code','Copy code')}</button>
        </div>
      </div>

      <div class="share-actions-stack">
        <button type="button" class="button primary" data-action="native-share">${icon('share')}${L('Envoyer à un ami (WhatsApp, SMS, AirDrop…)','Send to a friend (WhatsApp, SMS, AirDrop…)')}</button>
        <button type="button" class="button secondary" data-action="copy-share-link">${icon('copy')}${L('Copier le lien direct','Copy direct link')}</button>
      </div>
    </div>`,
    `<button class="button ghost" data-action="close-modal">${L('Fermer','Close')}</button>`,
    type === 'program' ? 'PARTAGE DE PROGRAMME' : 'PARTAGE DE SÉANCE',
    'share-modal'
  );
}

function openImportCodeModal(prefill = ''){
  openModal(
    L('Importer avec un code','Enter a code'),
    `<div class="share-modal-box">
      <p class="share-help">${L('Colle ici le <strong>code de partage</strong> (<code>SERIE-P-...</code> ou <code>SERIE-S-...</code>) ou le lien envoyé par un ami pour récupérer son programme ou lancer sa séance :','Paste the <strong>share code</strong> (<code>SERIE-P-...</code> or <code>SERIE-S-...</code>) or the link a friend sent you to get their program or start their workout:')}</p>
      <div class="share-import-row">
        <textarea id="import-share-code-input" rows="3" placeholder="${L('Colle le code SERIE-P-... ou SERIE-S-... ici','Paste the SERIE-P-... or SERIE-S-... code here')}">${esc(prefill)}</textarea>
        <button type="button" class="button ghost small" data-action="paste-share-code">${icon('copy')}${L('Coller depuis le presse-papiers','Paste from clipboard')}</button>
      </div>
      <div id="import-share-error" class="storage-alert" hidden></div>
    </div>`,
    `<button class="button ghost" data-action="close-modal">${L('Annuler','Cancel')}</button><button class="button primary" data-action="decode-share-code">${icon('check')}${L('Voir le contenu','See what’s inside')}</button>`,
    'CODE DE PARTAGE',
    'import-code'
  );
}

function openSharedPreviewModal(decoded){
  pendingSharedItem = decoded;
  if (decoded.type === 'program') {
    const p = decoded.program;
    openModal(
      esc(tr(p.name)),
      `<div class="shared-preview-box">
        <div class="program-badges" style="margin-bottom:10px">
          <span class="program-badge shared-badge">${icon('globe')}${L('Programme partagé','Shared program')}</span>
          <span class="program-badge">${esc(tr(p.frequency))}</span>
          <span class="program-badge muted-badge">${p.routines.length} séance${p.routines.length > 1 ? 's' : ''}</span>
        </div>
        ${p.description ? `<p class="program-desc" style="margin-bottom:12px">${esc(tr(p.description))}</p>` : ''}
        <div class="program-routines-grid">
          ${p.routines.map((r, idx) => `<div class="program-routine-box">
            <div class="program-routine-top">
              <div>
                <span class="routine-day-badge">${L('Séance','Workout')} ${idx + 1}</span>
                <h3>${esc(tr(r.name))}</h3>
              </div>
            </div>
            <ul class="program-exercise-list">
              ${r.exercises.map(item => {
                const ex = byId.get(item.exerciseId);
                if (!ex) return '';
                return `<li>
                  <span class="program-ex-link">
                    ${thumb(ex)}
                    <span>${esc(ex.name)}</span>
                  </span>
                  <strong class="program-ex-sets">${L(`${item.setsCount} séries`,`${item.setsCount} sets`)}</strong>
                </li>`;
              }).join('')}
            </ul>
          </div>`).join('')}
        </div>
      </div>`,
      `<button class="button ghost" data-action="close-modal">${L('Annuler','Cancel')}</button><button class="button primary" data-action="confirm-import-shared">${icon('plus')}${L('Ajouter à mes programmes','Add to my programs')}</button>`,
      'PROGRAMME REÇU PAR CODE',
      'shared-preview'
    );
  } else if (decoded.type === 'session') {
    const s = decoded.session;
    openModal(
      esc(tr(s.name)),
      `<div class="shared-preview-box">
        <div class="program-badges" style="margin-bottom:10px">
          <span class="program-badge shared-badge">${icon('globe')}${L('Séance partagée','Shared workout')}</span>
          <span class="program-badge">${L(`${s.exercises.length} exercice${s.exercises.length > 1 ? 's' : ''}`,`${s.exercises.length} exercise${s.exercises.length === 1 ? '' : 's'}`)}</span>
          <span class="program-badge muted-badge">${L(`${s.exercises.reduce((n, e) => n + e.sets.length, 0)} séries`,`${s.exercises.reduce((n, e) => n + e.sets.length, 0)} sets`)}</span>
        </div>
        ${s.notes ? `<p class="program-desc" style="margin-bottom:12px">${esc(s.notes)}</p>` : ''}
        <ul class="routine-detail-list">
          ${s.exercises.map(entry => {
            const ex = byId.get(entry.exerciseId);
            if (!ex) return '';
            const sampleWeight = entry.sets.find(v => v.weight !== null)?.weight;
            const sampleReps = entry.sets.find(v => v.reps !== null)?.reps;
            return `<li>
              <div style="display:flex;align-items:center;gap:10px">
                ${thumb(ex,'style="width:42px;height:42px;border-radius:8px;object-fit:cover"')}
                <span>
                  <strong>${esc(ex.name)}</strong>
                  <small>${esc(tr(ex.group))}, ${esc(tr(ex.equipment).toLowerCase())}</small>
                </span>
              </div>
              <span>${L(`${entry.sets.length} séries`,`${entry.sets.length} sets`)}${sampleReps ? ` × ${sampleReps}` : ''}${sampleWeight ? ` (${fmt(sampleWeight)} kg)` : ''}</span>
            </li>`;
          }).join('')}
        </ul>
      </div>`,
      `<button class="button secondary" data-action="save-shared-session-as-program">${icon('layers')}${L('Sauver en programme','Save as a program')}</button><button class="button primary" data-action="start-shared-session">${icon('play')}${L('Faire cette séance','Do this workout')}</button>`,
      'SÉANCE REÇUE PAR CODE',
      'shared-preview'
    );
  }
}

function matchesPresetGroup(ex, groupFilter){
  if (groupFilter === L('Tous','All')) return true;
  if (groupFilter === 'Push') return ['Pectoraux', 'Épaules'].includes(ex.group) || ex.muscles.includes('Triceps');
  if (groupFilter === 'Pull') return ex.group === 'Dos' || ex.muscles.includes('Biceps');
  return ex.group === groupFilter;
}

function recentExerciseIds(){
  const sessions=[...state.sessions].sort((a,b)=>b.date.localeCompare(a.date)||b.startedAt.localeCompare(a.startedAt));
  return [...new Set(sessions.flatMap(s=>s.exercises.filter(e=>e.sets.some(set=>set.completed)&&byId.has(e.exerciseId)).map(e=>e.exerciseId)))].slice(0,20);
}

function filtered(f){
  const q = normalizeText(f.search);
  const searching = q.length > 0;
  const gym = getGymProfile(state.gymProfile);
  const featuredSet = gym ? new Set(gym.featuredExerciseIds) : null;
  const effectiveScope = searching ? 'all' : f.scope;
  const source=effectiveScope==='recent'?recentExerciseIds().map(id=>byId.get(id)):catalog;
  return source.filter(ex => {
    if (effectiveScope === 'gym' && featuredSet) {
      if (!featuredSet.has(ex.id) && !ex.isCustom) return false;
    } else if (effectiveScope === 'essential') {
      if (gym?.isHome) {
        if (!featuredSet.has(ex.id) && !(ex.essential && gym.allowedEquipment.includes(ex.equipment)) && !ex.isCustom) return false;
      } else if (!ex.essential && !ex.isCustom) {
        return false;
      }
    }
    if (!matchesPresetGroup(ex, f.group)) return false;
    if (f.equipment !== L('Tous','All') && ex.equipment !== f.equipment) return false;
    if (!searching) return true;
    const machineLabel = getGymMachineLabel(ex.id, state.gymProfile);
    const hay = normalizeText([ex.name, ex.englishName, ex.frenchName, tr(ex.group), tr(ex.equipment), ...(ex.muscles || []).map(tr), ex.group, ex.equipment, machineLabel, ...(ex.muscles || [])].join(' '));
    return q.split(/\s+/).every(token => hay.includes(token));
  });
}

function toolbar(picker=false){
  const f=picker?pickerFilters:filters;
  const gym = getGymProfile(state.gymProfile);
  const searching = f.search.trim().length > 0;
  const prefix=picker?'picker':'catalog',filterCount=Number(f.group!==L('Tous','All'))+Number(f.equipment!==L('Tous','All'));
  const scope=searching?'all':f.scope;
  const scopes=[['recent',L('Récents','Recent')],...(gym?[['gym',gym.isHome?L('Maison','Home'):L('Ma salle','My gym')]]:[]),['essential',L('Essentiels','Essentials')],['all',L('Tous','All')]];
  return `
    <div class="catalog-toolbar">
      <div class="search-box">${icon('search')}<input type="search" id="${prefix}-search" placeholder="${L('Rechercher un exercice','Search exercises')}" aria-label="${L('Rechercher un exercice','Search exercises')}" value="${esc(f.search)}"><button class="search-clear icon-button" data-action="clear-search" data-prefix="${prefix}" aria-label="${L('Effacer la recherche','Clear search')}" ${searching?'':'hidden'}>${icon('close')}</button></div>
      <button class="icon-button filter-toggle ${filterCount?'active':''}" data-action="toggle-filters" data-prefix="${prefix}" aria-label="${L(`Filtres${filterCount?' actifs : '+filterCount:''}`,`Filters${filterCount?', '+filterCount+' on':''}`)}" aria-controls="${prefix}-filters" aria-expanded="${filterCount>0}">${icon('filter')}${filterCount?`<span class="filter-count">${filterCount}</span>`:''}</button>
    </div>
    <div class="scope-bar">
      <div class="scope-tabs" role="group" aria-label="${L('Affichage du catalogue','Catalogue view')}">
        ${scopes.map(([id,label])=>`<button class="scope-tab ${scope===id?'active':''}" data-action="${prefix}-scope" data-scope="${id}" aria-pressed="${scope===id}">${label}</button>`).join('')}
      </div>
    </div>
    <div id="${prefix}-filters" class="catalog-filter-panel" ${filterCount?'':'hidden'}>
      <label class="filter-field" for="${prefix}-equipment">${L('Matériel','Equipment')}</label>
      <select id="${picker?'picker':'catalog'}-equipment" aria-label="${L('Filtrer par matériel','Filter by equipment')}">${[L('Tous','All'),'Barre','Haltères','Machine','Poulie','Poids du corps'].map(v=>`<option ${f.equipment===v?'selected':''} value="${v}">${v===L('Tous','All')?L('Tout le matériel','All equipment'):tr(v)}</option>`).join('')}</select>
    <div class="chips" aria-label="${L('Séances et groupes musculaires','Workout types and muscle groups')}">${sessionPresets.map(([key,label])=>`<button class="chip ${key===f.group?'active':''}" data-action="${picker?'picker':'catalog'}-group" data-group="${key}" aria-pressed="${key===f.group}">${tr(key)}</button>`).join('')}</div>
    </div>`;
}

function refreshCatalog(picker=false,resetScroll=false){
  const prefix=picker?'picker':'catalog',f=picker?pickerFilters:filters;
  const scope=f.search.trim()?'all':f.scope;
  $('#'+prefix+'-results').innerHTML=picker?pickerResults():catalogResults();
  document.querySelectorAll(`[data-action="${prefix}-scope"]`).forEach(el=>{const on=el.dataset.scope===scope;el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on));});
  document.querySelectorAll(`[data-action="${prefix}-group"]`).forEach(el=>{const on=el.dataset.group===f.group;el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on));});
  const count=Number(f.group!==L('Tous','All'))+Number(f.equipment!==L('Tous','All'));
  const toggle=document.querySelector(`[data-action="toggle-filters"][data-prefix="${prefix}"]`);
  toggle.classList.toggle('active',!!count);toggle.setAttribute('aria-label',count?L(`Filtres actifs : ${count}`,`Filters, ${count} on`):L('Filtres','Filters'));
  toggle.innerHTML=icon('filter')+(count?`<span class="filter-count">${count}</span>`:'');
  document.querySelector(`[data-action="clear-search"][data-prefix="${prefix}"]`).hidden=!f.search;
  if(resetScroll){
    if(picker)$('.modal-body').scrollTop=0;
    else{
      const controls=$('.catalog-controls'),anchor=$('.catalog-scroll-start');
      const top=anchor.getBoundingClientRect().top+window.scrollY-(parseFloat(getComputedStyle(controls).top)||0);
      if(window.scrollY>top)window.scrollTo({top,behavior:'instant'});
    }
  }
}

function emptyCatalogMarkup(f,picker=false){
  const recent=!f.search.trim()&&f.scope==='recent'&&!recentExerciseIds().length;
  return `<div class="no-results"><span class="empty-search-icon">${icon(recent?'history':'search')}</span><h3>${recent?L('Tes exercices, au même endroit','Your exercises, in one place'):L('Aucun résultat','No results')}</h3><p>${recent?L('Après ta première séance, retrouve ici les exercices que tu as réalisés.','After your first workout, the exercises you’ve done show up here.'):L('Essaie un autre nom ou élargis les filtres.','Try another name or loosen the filters.')}</p><button class="button secondary" data-action="reset-search" data-prefix="${picker?'picker':'catalog'}">${recent?L('Parcourir les exercices','Browse exercises'):L('Réinitialiser la recherche','Reset search')}</button></div>`;
}

function catalogPage(){
  return `${heading(L('Exercices','Exercises'),L(`${catalog.length} mouvements en photos`,`${catalog.length} exercises with photos`),`<button class="button secondary heading-scan" data-action="scanner" aria-label="${L('Scanner une machine','Scan a machine')}">${icon('camera')}<span>${L('Scanner une machine','Scan a machine')}</span></button>`)}<div class="catalog-scroll-start" aria-hidden="true"></div><div class="catalog-controls">${toolbar()}</div>${gymBannerMarkup()}<div id="catalog-results">${catalogResults()}</div>`;
}

function exerciseCardMarkup(ex){
  const machineLabel=getGymMachineLabel(ex.id,state.gymProfile),best=progression(state.sessions,ex.id).at(-1);
  return `<article class="exercise-row"><button class="exercise-row-main" data-action="exercise" data-id="${esc(ex.id)}">${photo(ex)}<span class="exo-texte"><strong>${esc(ex.name)}</strong><small>${esc(tr(ex.group))}, ${esc(tr(ex.equipment).toLowerCase())}</small>${machineLabel?`<small class="gym-machine-tag">${esc(tr(machineLabel))}</small>`:''}${best?`<em>${isBarbell(ex)?platesMiniSvg(best.weight):''}${best.weight?`${fmt(best.weight)} kg × ${best.reps}`:`${best.reps} reps`} ${L('la dernière fois','last time')}</em>`:''}</span></button><button class="add-round" data-action="quick-add" data-id="${esc(ex.id)}" aria-label="${L(`Ajouter ${esc(ex.name)} à ma séance`,`Add ${esc(ex.name)} to my workout`)}">${icon('plus')}</button></article>`;
}

function catalogResults(){
  const list=filtered(filters);
  const searching = filters.search.trim().length > 0;
  const effectiveScope = searching ? 'all' : filters.scope;

  if (!list.length) {
    return emptyCatalogMarkup(filters);
  }

  if (effectiveScope === 'essential' && filters.group === L('Tous','All') && filters.equipment === L('Tous','All')) {
    return `<p class="results-label">${L(`${list.length} exercices essentiels.`,`${list.length} essential exercises.`)} <button class="text-button" data-action="catalog-scope" data-scope="all">${L(`Voir les ${catalog.length} exercices`,`See all ${catalog.length} exercises`)}</button></p>` +
      groups.map(g => {
        const gList = list.filter(ex => ex.group === g);
        if (!gList.length) return '';
        return `<section class="catalog-group-section"><div class="catalog-group-header"><h2>${esc(tr(g))}</h2><span>${L(`${gList.length} exercices`,`${gList.length} exercises`)}</span></div><div class="exercise-grid">${gList.map(exerciseCardMarkup).join('')}</div></section>`;
      }).join('');
  }

  const shown = list.slice(0, filters.limit);
  const more = list.length - shown.length;
  return `<p class="results-label">${plural(list.length,'exercice')}${effectiveScope==='recent'?L(' de tes dernières séances',' from your recent workouts'):''}</p><div class="exercise-grid">${shown.map(exerciseCardMarkup).join('')}</div>${more>0?`<div class="load-more-wrap"><button class="button secondary" data-action="catalog-more">${L(`Afficher ${Math.min(60,more)} exercices de plus (${more} restants)`,`Show ${Math.min(60,more)} more exercises (${more} left)`)}</button></div>`:''}`;
}

let modalOpener=null;
function openModal(title,body,actions='',eyebrow='TON CARNET',kind='other'){
  if(modalKind==='pose-coach')stopPoseCoach();
  if(!$('#modal').open)modalOpener=document.activeElement;
  modalKind=kind;$('#modal').dataset.kind=kind;$('#modal-content').innerHTML=`<header class="modal-header"><div class="sheet-grabber" aria-hidden="true"></div><div><h2 id="modal-title" tabindex="-1">${title}</h2></div><button class="icon-button" data-action="close-modal" aria-label="${L('Fermer','Close')}">${icon('close')}</button></header><div class="modal-body">${body}</div>${actions?`<footer class="modal-actions">${actions}</footer>`:''}`;
  if(!$('#modal').open)$('#modal').showModal();$('.modal-body').scrollTop=0;
  // Sans rien à activer dedans, un texte qui défile doit pouvoir prendre le focus pour défiler au clavier.
  if(!/<(button|a|input|select|textarea|summary|video)\b/.test(body))$('.modal-body').setAttribute('tabindex','0');
  $('#modal-title').focus({preventScroll:true});
}
function closeModal(){stopPoseCoach();$('#modal').close();$('#modal-content').innerHTML='';modalKind=null;confirmAction=null;pendingImport=null;returnToScanner=false;if(modalOpener?.isConnected)modalOpener.focus({preventScroll:true});modalOpener=null;}
function confirm(title,message,fn,label=L('Confirmer','Confirm')){
  confirmAction=fn;openModal(esc(title),`<p class="confirm-copy">${esc(message)}</p>`,`<button class="button ghost" data-action="close-modal">${L('Annuler','Cancel')}</button><button class="button primary" data-action="confirm">${esc(label)}</button>`,'À CONFIRMER','confirm');
}
function exercisePhotosMarkup(ex){
  return `<div class="exercise-photos">${ex.images.map((src,i)=>{const label=esc(tr(ex.imageLabels?.[i]||(i?'Arrivée':'Départ')));return `<figure class="exercise-photo"><img src="${esc(src)}" alt="${esc(ex.name)}, ${label}"><figcaption>${label}</figcaption></figure>`;}).join('')}</div>`;
}
const videoSearch=ex=>`https://www.youtube.com/results?search_query=${encodeURIComponent(L(`${ex.name} exercice technique`,`${ex.englishName||ex.name} exercise form`))}`;
// Ce que le carnet sait de cet exercice : record et dernières séances.
function exerciseRecordMarkup(ex){
  const points=progression(state.sessions,ex.id);
  if(!points.length)return '';
  const useReps=points.every(p=>p.weight===0),best=[...points].sort((a,b)=>b.weight-a.weight||b.reps-a.reps)[0],value=useReps?best.reps:best.weight;
  return `<section class="fiche-record"><h3>${L('Ton record','Your record')}</h3><p class="fiche-chiffre">${fmt(value)}<small> ${useReps?'reps':weightLabel(ex)}</small></p>${loadDrawing(ex,value,0)}<ul>${[...points].reverse().slice(0,3).map(p=>`<li><span>${esc(formatDate(p.date))}</span><b>${useReps?`${p.reps} reps`:`${fmt(p.weight)} kg × ${p.reps}`}</b></li>`).join('')}</ul></section>`;
}
function exerciseModal(id, fromScanner=false){
  const ex=byId.get(id) || scannerState.matchedExercises.find(e=>e.id===id);
  if(!ex)return;
  returnToScanner = fromScanner;
  openModal(
    esc(ex.name),
    `<div class="fiche"><div id="exercise-media-stage">${exercisePhotosMarkup(ex)}</div>
      <div class="fiche-texte"><p class="muscle-tags">${ex.muscles.map(m=>`<span>${esc(tr(m))}</span>`).join('')}<span>${esc(tr(ex.equipment))}</span></p>
        <ol class="steps">${ex.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
        <p class="exercise-tip">${icon('info')}<span>${esc(ex.tip)}</span></p>
        <p class="source-note">${ex.englishName&&(ex.frenchName||ex.englishName)!==ex.name?`${L(`En anglais : ${esc(ex.englishName)}.`,`In French: ${esc(ex.frenchName||ex.name)}. `)} `:''}${L('Photos :','Photos:')} <a href="${esc(ex.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(ex.sourceName||'Free Exercise DB')}</a>.</p></div>
      ${exerciseRecordMarkup(ex)}</div>`,
    `${fromScanner?`<button class="button ghost" data-action="back-to-scanner">${L('Retour à la machine','Back to the machine')}</button>`:''}<button class="button ghost" data-action="pose-coach" data-id="${ex.id}">${icon('camera')}${L('Coach mouvement','Form coach')}</button><a class="button secondary" href="${esc(videoSearch(ex))}" target="_blank" rel="noopener noreferrer">${icon('external')}${L('Vidéos sur YouTube','Videos on YouTube')}</a><button class="button primary" data-action="quick-add" data-id="${ex.id}">${icon('plus')}${L('Ajouter à ma séance','Add to my workout')}</button>`,
    '',
    'exercise'
  );
}

// Camera coach: explicit setup, local analysis, and exercise-specific guidance.
function poseCoachModalMarkup(ex){
  const profile=getPoseProfile(ex);
  const guide=`<details class="pose-reference" ${profile.supported?'':'open'}><summary>${icon('book')}${L('Les positions de référence','Reference positions')}${icon('chevron')}</summary><div>${exercisePhotosMarkup(ex)}<ol class="steps">${ex.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><p class="exercise-tip">${icon('info')}<span>${esc(ex.tip)}</span></p></div></details>`;
  if(!profile.supported)return `<div class="pose-coach-shell"><div class="pose-setup"><h3>${L('Les repères pour ce mouvement','What to look for')}</h3><p>${esc(profile.cue)}</p><p>${L('Utilise les deux positions et les conseils ci-dessous pour comparer ton exécution.','Use the two positions and the tips below to compare your form.')}</p></div>${guide}</div>`;
  return `<div class="pose-coach-shell">
    <div class="pose-setup"><h3>${L(`Installe-toi ${profile.view==='front'?'de face':'de profil'}`,`${profile.view==='front'?'Face the camera':'Stand side-on to the camera'}`)}</h3><p>${esc(profile.setup)}</p><p class="pose-local-note">${icon('lock')}${L('La vidéo reste sur cet appareil.','The video stays on this device.')}</p></div>
    <div class="pose-stage">
      <video id="pose-video" playsinline muted aria-label="${L('Aperçu de ton mouvement','Preview of your movement')}"></video>
      <canvas id="pose-canvas" aria-hidden="true"></canvas>
      <div id="pose-loading-overlay" class="pose-loading-overlay">
        <span id="pose-spinner" class="scanner-spinner" hidden></span>
        <span class="pose-camera-mark">${icon('camera')}</span>
        <p id="pose-stage-message">${L('Active la caméra ou choisis une vidéo.','Turn on the camera or choose a video.')}</p>
      </div>
      <span id="pose-source-label" class="pose-source-label" hidden>${L('Caméra active','Camera on')}</span>
    </div>
    <div class="pose-controls">
      <button class="button primary" id="pose-start-btn" data-action="pose-start">${icon('camera')}${L('Activer la caméra','Turn on the camera')}</button>
      <button class="button secondary" data-action="pose-upload-video">${icon('upload')}${L('Importer une vidéo','Choose a video')}</button>
      <button class="button secondary" id="pose-stop-btn" data-action="pose-stop" hidden>${icon('pause')}${L('Arrêter le suivi','Stop tracking')}</button>
    </div>
    <div id="pose-error" class="pose-error" role="alert" hidden></div>
    <div class="pose-toolbar-actions">
      <button class="button ghost small" data-action="pose-flip-camera">${icon('repeat')}${poseCoachState.facingMode==='user'?L('Caméra avant','Front camera'):L('Caméra arrière','Back camera')}</button>
      <button class="button ghost small" data-action="pose-toggle-voice" aria-pressed="${poseCoachState.voiceEnabled}">${L(`Voix ${poseCoachState.voiceEnabled?'activée':'désactivée'}`,`Voice ${poseCoachState.voiceEnabled?'on':'off'}`)}</button>
      <button class="button ghost small" data-action="pose-reset">${L('Remettre à zéro','Reset')}</button>
    </div>
    <div id="pose-feedback-bar" class="pose-feedback-bar neutral" role="status">${L('Le suivi attend le démarrage.','Tracking hasn’t started.')} ${esc(profile.cue)}</div>
    <div class="pose-metrics-grid">
      <div class="pose-metric-box"><small>${L('Répétitions détectées','Reps detected')}</small><strong id="pose-reps">${canCountReps(ex)?'0':'—'}</strong><span>${canCountReps(ex)?L('Le compte s’affiche à partir de 2','The count shows from rep 2'):L('Au banc, compte toi-même','On the bench, count yourself')}</span></div>
      <div class="pose-metric-box"><small>${L('Angle observé','Measured angle')}</small><strong id="pose-angle">—</strong><span id="pose-phase">${L('En attente','Waiting')}</span></div>
    </div>
    <div class="pose-range"><div><span>${L('Progression du mouvement','Range of motion')}</span><strong id="pose-rom-text">—</strong></div><div class="pose-rom-bar"><span id="pose-rom-fill" style="width:0%"></span></div></div>
    <ul id="pose-checks" class="pose-checks"></ul>
    <p class="pose-limit">${L('Suivi expérimental : vérifie le compte avant de l’enregistrer. Il mesure les articulations visibles et ne certifie ni la bonne exécution, ni la position du dos, ni la sécurité de la charge.','Experimental: check the count before you save it. It measures the joints it can see. It can’t tell you that your form, your back position or the weight is safe.')}</p>
    ${guide}
  </div>`;
}
function updatePoseCoachHud(ev){
  if(modalKind!=='pose-coach')return;
  poseCoachState.reps=ev.reps;
  const repsEl=$('#pose-reps');if(repsEl)repsEl.textContent=canCountReps(byId.get(poseCoachState.exerciseId))?String(ev.reps):'—';
  const angleEl=$('#pose-angle');if(angleEl)angleEl.textContent=ev.detected?`${ev.angle}°`:'—';
  const romFill=$('#pose-rom-fill');if(romFill)romFill.style.width=`${ev.romPercent??0}%`;
  const romText=$('#pose-rom-text');if(romText)romText.textContent=ev.romPercent===null?'—':`${ev.romPercent}%`;
  const phases={waiting:L('Position de départ','Start position'),calibrating:L('Cadrage en cours','Getting you in frame'),ready:L('Prêt, commence le mouvement','Ready, start moving'),moving:L('Mouvement en cours','Moving'),target:L('Amplitude atteinte, reviens','Far enough, come back')};
  const phase=$('#pose-phase');if(phase)phase.textContent=phases[ev.phase]||L('En attente','Waiting');
  const bar=$('#pose-feedback-bar');
  if(bar){bar.className=`pose-feedback-bar ${ev.status}`;bar.textContent=ev.feedback;}
  const checks=$('#pose-checks');
  if(checks)checks.innerHTML=(ev.checks||[]).map(c=>`<li class="${c.ok?'tracked':'attention'}">${icon(c.ok?'check':'info')}${esc(c.label)}</li>`).join('');
  const saveBtn=$('#pose-save-reps-btn');
  if(saveBtn){saveBtn.disabled=!Number.isInteger(ev.reps)||ev.reps<1;saveBtn.textContent=L(`Reporter ${ev.reps} rép. dans ma série`,`Add ${ev.reps} reps to my set`);}
}
function updatePoseCoachStatus(status,message){
  if(modalKind!=='pose-coach')return;
  poseCoachState.status=status;
  const busy=status==='loading',active=['loading','running','paused','ended'].includes(status);
  const loading=$('#pose-loading-overlay');if(loading)loading.hidden=status!=='idle'&&status!=='loading';
  const spinner=$('#pose-spinner');if(spinner)spinner.hidden=!busy;
  const mark=$('.pose-camera-mark');if(mark)mark.hidden=busy;
  const stageMessage=$('#pose-stage-message');if(stageMessage)stageMessage.textContent=message;
  const source=$('#pose-source-label');if(source){source.hidden=!['running','paused','ended'].includes(status);source.textContent=message;}
  const start=$('#pose-start-btn');if(start){start.hidden=active;start.textContent=status==='error'?L('Réessayer','Try again'):poseCoachState.videoFile?L('Relancer la vidéo','Play the video again'):L('Activer la caméra','Turn on the camera');}
  const stop=$('#pose-stop-btn');if(stop)stop.hidden=!active;
  if(['stopped','paused','ended'].includes(status)){
    const bar=$('#pose-feedback-bar');if(bar){bar.className='pose-feedback-bar neutral';bar.textContent=message;}
  }
}
async function launchPoseCoachStream(){
  const ex=byId.get(poseCoachState.exerciseId),videoEl=$('#pose-video'),canvasEl=$('#pose-canvas');
  if(!ex||!videoEl||!canvasEl)return;
  const current=()=>modalKind==='pose-coach'&&$('#pose-video')===videoEl;
  $('#pose-error').hidden=true;
  updatePoseCoachHud({reps:0,detected:false,angle:null,romPercent:null,phase:'waiting',status:'neutral',feedback:L('En attente du suivi…','Waiting for tracking…'),checks:[]});
  await startPoseCoach({
    exercise:ex,videoEl,canvasEl,facingMode:poseCoachState.facingMode,videoFile:poseCoachState.videoFile,voiceEnabled:poseCoachState.voiceEnabled,
    onStatus:(status,message)=>{if(current())updatePoseCoachStatus(status,message);},
    onUpdate:ev=>{if(current())updatePoseCoachHud(ev);},
    onError:error=>{
      if(!current())return;
      updatePoseCoachStatus('error',L('Suivi indisponible','Tracking unavailable'));
      const message=poseCoachErrorMessage(error),errorEl=$('#pose-error');
      errorEl.textContent=message;errorEl.hidden=false;
      $('#pose-feedback-bar').textContent=L('Aucune analyse en cours.','Nothing is being analysed.');
    }
  });
}
function openPoseCoachModal(exerciseId,entryId=null,videoFile=null){
  const ex=byId.get(exerciseId)||scannerState.matchedExercises.find(e=>e.id===exerciseId);
  if(!ex)return;
  if(!byId.has(ex.id))registerCustomExercise(ex);
  poseCoachState={exerciseId:ex.id,entryId,facingMode:poseCoachState.facingMode||'user',voiceEnabled:poseCoachState.voiceEnabled??false,reps:0,videoFile,status:'idle'};
  const supported=getPoseProfile(ex).supported;
  openModal(
    L(`Coach mouvement : ${esc(ex.name)}`,`Form coach: ${esc(ex.name)}`),poseCoachModalMarkup(ex),
    `<button class="button ghost" data-action="exercise" data-id="${esc(ex.id)}">${L('Retour à l’exercice','Back to the exercise')}</button>${entryId&&supported&&canCountReps(ex)?`<button class="button primary" id="pose-save-reps-btn" data-action="pose-save-set" disabled>${L('Reporter 0 rép. dans ma série','Add 0 reps to my set')}</button>`:!entryId?`<button class="button primary" data-action="quick-add" data-id="${esc(ex.id)}">${icon('plus')}${L('Ajouter à ma séance','Add to my workout')}</button>`:''}`,
    'TON MOUVEMENT EN DIRECT','pose-coach'
  );
  if(videoFile&&supported)launchPoseCoachStream();
}
function savePoseCoachRepsToSet(){
  const entry=getEntry(poseCoachState.entryId),reps=poseCoachState.reps;
  if(!entry||!Number.isInteger(reps)||reps<1)return;
  const targetSet=entry.sets.find(s=>!s.completed);
  if(!targetSet){toast(L('Toutes les séries sont déjà terminées. Ajoute une série pour reporter ces répétitions.','All your sets are done. Add a set to log these reps.'));return;}
  targetSet.reps=reps;
  const ex=byId.get(entry.exerciseId);
  if(targetSet.weight===null&&ex?.weightMode==='bodyweight')targetSet.weight=0;
  changed();closeModal();render();
  toast(L(`${reps} répétition${reps>1?'s':''} reportée${reps>1?'s':''}. Vérifie puis coche ta série.`,`${reps} rep${reps===1?'':'s'} added. Check, then tick your set.`));
}

let pendingExercises=new Set();
function pickerItemMarkup(ex, selected){
  return `<button class="picker-item ${selected.has(ex.id)||pendingExercises.has(ex.id)?'selected':''}" data-action="pick" data-id="${ex.id}" aria-pressed="${selected.has(ex.id)||pendingExercises.has(ex.id)}" ${selected.has(ex.id)?'disabled':''}>${photo(ex)}<span><strong>${esc(ex.name)}</strong><small>${esc(tr(ex.group))}, ${esc(tr(ex.equipment).toLowerCase())}</small></span>${icon(selected.has(ex.id)||pendingExercises.has(ex.id)?'check':'plus')}</button>`;
}

function pickerResults(){
  const list=filtered(pickerFilters),selected=new Set(activeSession()?.exercises.map(e=>e.exerciseId));
  const searching = pickerFilters.search.trim().length > 0;
  const effectiveScope = searching ? 'all' : pickerFilters.scope;

  if (!list.length) {
    return emptyCatalogMarkup(pickerFilters,true);
  }

  if (effectiveScope === 'essential' && pickerFilters.group === L('Tous','All') && pickerFilters.equipment === L('Tous','All')) {
    return groups.map(g => {
      const gList = list.filter(ex => ex.group === g);
      if (!gList.length) return '';
      return `<div class="picker-group-block"><div class="picker-group-title"><strong>${esc(g)}</strong></div><div class="picker-grid">${gList.map(ex => pickerItemMarkup(ex, selected)).join('')}</div></div>`;
    }).join('') + `<div class="picker-more-footer"><button class="button ghost small" data-action="picker-scope" data-scope="all">${L(`Voir les ${catalog.length} exercices`,`See all ${catalog.length} exercises`)}</button></div>`;
  }

  const shown = list.slice(0, pickerFilters.limit);
  const more = list.length - shown.length;
  return `<div class="picker-grid">${shown.map(ex=>pickerItemMarkup(ex, selected)).join('')}</div>${more>0?`<div class="picker-more-footer"><button class="button secondary small" data-action="picker-more">${L(`Afficher ${Math.min(60,more)} résultats supplémentaires (${more} restants)`,`Show ${Math.min(60,more)} more results (${more} left)`)}</button></div>`:''}`;
}

function pickerModal(){
  pendingExercises=new Set();
  const selected=new Set(activeSession()?.exercises.map(e=>e.exerciseId));
  const hasRecent=recentExerciseIds().some(id=>!selected.has(id));
  pickerFilters={search:'',group:L('Tous','All'),equipment:L('Tous','All'),scope:hasRecent?'recent':'essential',limit:60};
  openModal(L('Ajouter des exercices','Add exercises'),`<div class="catalog-controls">${toolbar(true)}</div><div id="picker-results">${pickerResults()}</div>`,`<div id="picker-selection" class="picker-selection" aria-label="${L('Exercices sélectionnés','Selected exercises')}" hidden></div><button class="button primary" data-action="picker-add" disabled>${L('Choisir des exercices','Choose exercises')}</button>`,'AJOUTER DES EXERCICES','picker');
}

function updatePickerSelection(){
  const selection=$('#picker-selection');
  selection.hidden=!pendingExercises.size;
  selection.innerHTML=[...pendingExercises].map(id=>`<button data-action="unpick" data-id="${esc(id)}" aria-label="${L(`Retirer ${esc(byId.get(id).name)} de la sélection`,`Remove ${esc(byId.get(id).name)} from the selection`)}"><span>${esc(byId.get(id).name)}</span>${icon('close')}</button>`).join('');
  const add=document.querySelector('[data-action="picker-add"]');
  add.disabled=!pendingExercises.size;
  add.textContent=pendingExercises.size?`${L('Ajouter','Add')} ${pendingExercises.size} exercice${pendingExercises.size>1?'s':''}`:L('Choisir des exercices','Choose exercises');
}

// --- SCANNER DE MACHINE (PHOTO + IA VISION) ---
function getStoredGeminiKey(){
  try { return localStorage.getItem(GEMINI_KEY_STORAGE) || ''; } catch { return ''; }
}
function setStoredGeminiKey(val){
  try {
    if (val) localStorage.setItem(GEMINI_KEY_STORAGE, val.trim());
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch {}
}

// Photos d'exemple : réponses du modèle enregistrées (scripts/scanner/record-examples.mjs), rapprochées
// du catalogue par le code normal. Aucun appel à /api/recognize-machine.
let scannerExamples=null,scannerExamplesError='';
async function loadScannerExamples(){
  try{
    const read=async name=>{const response=await fetch(`./data/${name}.json`);if(!response.ok)throw new Error(name);return response.json();};
    const [recorded,english]=await Promise.all([read('scanner-examples'),lang==='en'?read('scanner-examples-en'):null]);
    if(english)for(const example of recorded.examples)translateExample(example,english[example.id]);
    scannerExamples=recorded;scannerExamplesError='';
  }catch{scannerExamplesError=L('Les photos d’exemple ne se chargent pas. Vérifie ta connexion puis rouvre le scanner.','The sample photos won’t load. Check your connection, then open the scanner again.');}
  if(modalKind==='scanner'&&scannerState.status==='idle')renderScannerModal();
}
function translateExample(example,text){
  const {result}=example;
  if(!text)return;
  example.alt=text.alt;
  Object.assign(result,{machineName:result.englishMachineName,summary:text.summary,setupTip:text.setupTip});
  for(const item of result.exercises){
    const en=text.exercises[item.exerciseId]||{};
    Object.assign(item,{name:en.name||item.englishName,machineHowTo:en.howTo,steps:en.steps||item.steps,tip:en.tip||item.tip});
  }
}
function openScannerExample(id){
  const example=scannerExamples?.examples.find(e=>e.id===id);if(!example)return;
  scannerState={...scannerState,status:'done',imageDataUrl:example.image,error:null,result:example.result,example,matchedExercises:matchRecognizedExercises(example.result,catalog)};
  renderScannerModal();
}
function scannerRecordedNote(){
  const date=esc(formatDate(scannerExamples.recordedAt,{day:'numeric',month:'long',year:'numeric'}));
  return L(`Réponse de ${esc(scannerExamples.model)} enregistrée le ${date}, affichée sans retouche.`,`Answer from ${esc(scannerExamples.model)} recorded on ${date}, translated from French.`);
}
function scannerExamplesMarkup(){
  if(!scannerExamples&&!scannerExamplesError)return '';
  return `<section class="scanner-samples">
    <div class="scanner-examples-intro"><h3>${L('Pas de machine sous la main ?','No machine around?')}</h3>
      <p>${scannerExamplesError||L('Essaie une de ces photos. La réponse du modèle est déjà enregistrée.','Try one of these photos. The model’s answer is already recorded.')}</p></div>
    <div class="scanner-examples">${(scannerExamples?.examples||[]).map(e=>`<button class="scanner-example" data-action="scanner-example" data-id="${esc(e.id)}"><img src="${esc(e.image)}" alt=""><span>${esc(e.alt)}</span></button>`).join('')}</div>
  </section>`;
}
const scannerPrivacy=()=>`<p class="scanner-privacy">${icon('info')}<span>${L('Ta photo est envoyée à un modèle de Google (Gemini) pour être reconnue. SÉRIE ne la conserve pas.','Your photo is sent to a Google model (Gemini) to be recognised. SÉRIE doesn’t keep it.')} <a href="./privacy.html">${L('Tes données','Your data')}</a></span></p>`;
// Codes renvoyés par api/recognize-machine.js.
function scannerErrorText(code,retryAfter){
  const minutes=Math.max(1,Math.ceil((retryAfter||3600)/60));
  return {
    ip_limit:L(`Tu as fait beaucoup de scans en peu de temps. Réessaie dans ${minutes} min, ou essaie une photo d’exemple.`,`That’s a lot of scans in a short time. Try again in ${minutes} min, or use a sample photo.`),
    day_limit:L('Le nombre de scans gratuits du jour est atteint pour tout le monde. Reviens demain, ou essaie une photo d’exemple.','Today’s free scans have all been used, for everyone. Come back tomorrow, or use a sample photo.'),
    too_large:L('Cette photo est trop lourde. Essaie avec une autre.','This photo is too large. Try another one.'),
    bad_image:L('Cette photo ne peut pas être lue. Essaie avec une autre.','This photo can’t be read. Try another one.'),
    not_configured:L('Le scanner est indisponible pour le moment. Tu peux essayer une photo d’exemple.','The scanner isn’t available right now. You can try a sample photo.'),
    timeout:L('La réponse a mis trop de temps. Réessaie.','The answer took too long. Try again.'),
    offline:L('Pas de connexion. Le scanner a besoin d’Internet.','You’re offline. The scanner needs the internet.')
  }[code]||L('L’analyse n’a pas abouti. Réessaie dans un instant.','The scan didn’t work. Try again in a moment.');
}

function scannerMarkup(){
  const selectedIds = new Set(activeSession()?.exercises.map(e => e.exerciseId));

  if (scannerState.status === 'analyzing') {
    return `<div class="scanner-stage">
      ${scannerState.imageDataUrl ? `<div class="scanner-preview analyzing"><img src="${esc(scannerState.imageDataUrl)}" alt="${L('Photo de la machine','Photo of the machine')}"><div class="scanner-scanline"></div></div>` : ''}
      <div class="scanner-loading">
        <div class="scanner-spinner"></div>
        <h3>${L('Analyse de ta photo…','Looking at your photo…')}</h3>
        <p>${L('Ça prend une dizaine de secondes.','This takes about ten seconds.')}</p>
      </div>
    </div>`;
  }

  if (scannerState.status === 'done' && scannerState.result) {
    const r = scannerState.result;
    const exercises = scannerState.matchedExercises, refused = r.isGymEquipment === false;
    return `<div class="scanner-results">
      <div class="scanner-machine-card panel">
        ${scannerState.imageDataUrl ? `<img class="scanner-machine-thumb" src="${esc(scannerState.imageDataUrl)}" alt="${L('Photo prise','Your photo')}">` : ''}
        <div class="scanner-machine-info">
          <h3>${refused ? L('Ce n’est pas une machine de musculation','That’s not gym equipment') : esc(r.machineName || L('Équipement détecté','Equipment found'))}</h3>
          ${!refused && r.englishMachineName && r.englishMachineName !== r.machineName ? `<small class="muted">${esc(r.englishMachineName)}</small>` : ''}
          <p>${esc(r.summary || '')}</p>
          ${scannerState.example ? `<small class="scanner-credit muted">${scannerRecordedNote()} ${L('Photo :','Photo:')} <a href="${esc(scannerState.example.source)}" target="_blank" rel="noopener noreferrer">${esc(scannerState.example.author)}</a>, <a href="${esc(scannerState.example.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(scannerState.example.license)}</a>.</small>` : ''}
          ${!refused && r.setupTip ? `<div class="scanner-setup-tip">${icon('info')}<span>${esc(r.setupTip)}</span></div>` : ''}
        </div>
      </div>

      ${exercises.length ? `
        <div class="scanner-proposals-header">
          <div>
            <h3>${L('À faire sur cette machine','What to do on this machine')}</h3>
            
          </div>
          <span class="scanner-count-badge">${L(`${exercises.length} proposé${exercises.length > 1 ? 's' : ''}`,`${exercises.length} suggested`)}</span>
        </div>
        <div class="scanner-proposals-list">
          ${exercises.map(ex => {
            const added = selectedIds.has(ex.id);
            return `<article class="scanner-proposal-card ${added ? 'is-added' : ''}">
              <button class="scanner-proposal-img" data-action="scanner-exercise-detail" data-id="${ex.id}" aria-label="${L(`Voir la démonstration de ${esc(ex.name)}`,`See how to do ${esc(ex.name)}`)}">
                <img src="${media(ex)}" alt="${esc(ex.name)}" loading="lazy">
              </button>
              <div class="scanner-proposal-body">
                <div class="scanner-proposal-top">
                  <span class="scanner-badge ${ex.isPrimary ? 'primary' : ''}">${ex.isPrimary ? L('Exercice principal','Main exercise') : L('Variante possible','Variation')}</span>
                  <span class="scanner-group-tag">${esc(ex.muscles.slice(0, 2).map(tr).join(', '))}</span>
                </div>
                <h4>${esc(ex.name)}</h4>
                <p class="scanner-howto">${esc(ex.machineHowTo || ex.tip)}</p>
                <div class="scanner-proposal-actions">
                  <button class="text-button" data-action="scanner-exercise-detail" data-id="${ex.id}">${L('Voir les étapes','See the steps')} ${icon('external')}</button>
                  <button class="button ${added ? 'secondary' : 'primary'} small" data-action="scanner-add-exercise" data-id="${ex.id}" ${added ? 'disabled' : ''}>
                    ${icon(added ? 'check' : 'plus')}${added ? L('Ajouté à ma séance','Added to my workout') : L('Ajouter cet exercice','Add this exercise')}
                  </button>
                </div>
              </div>
            </article>`;
          }).join('')}
        </div>
        <p class="scanner-caution">${L('Le modèle peut se tromper. Vérifie l’étiquette de la machine avant de charger.','The model can be wrong. Check the label on the machine before you add weight.')}</p>
      ` : refused ? '' : `
        <div class="no-results">
          <p>${L('Aucun exercice correspondant n’a pu être identifié sur cette photo. Essaie de reprendre la machine de façon plus visible.','No matching exercise was found for this photo. Try again with the whole machine in the frame.')}</p>
        </div>
      `}
    </div>`;
  }

  return `<div class="scanner-intro">
    ${scannerState.imageDataUrl ? `<div class="scanner-preview"><img src="${esc(scannerState.imageDataUrl)}" alt="${L('Ta photo','Your photo')}"></div>` : `
      <div class="scanner-dropzone">
        <div class="scanner-camera-badge">${icon('camera')}</div>
        <h3>${L('Prends une machine en photo','Take a photo of a machine')}</h3>
        <p>${L('Cadre-la en entier. Tu verras son nom, les muscles qu’elle travaille et les exercices à faire dessus.','Get the whole machine in the frame. You’ll see its name, the muscles it works and what to do on it.')}</p>
      </div>
    `}
    ${scannerState.error ? `<div class="storage-alert" role="alert">${esc(scannerState.error)}</div>` : ''}
    <div class="scanner-capture-buttons">
      ${scannerState.error && scannerState.imageDataUrl ? `<button class="button primary" data-action="scanner-retry">${icon('repeat')}${L('Réessayer avec cette photo','Try this photo again')}</button>` : ''}
      <button class="button ${scannerState.error && scannerState.imageDataUrl ? 'secondary' : 'primary'}" data-action="trigger-camera">${icon('camera')}${L('Prendre une photo','Take a photo')}</button>
      <button class="button secondary" data-action="trigger-gallery">${icon('upload')}${L('Choisir une photo','Choose a photo')}</button>
    </div>
    ${scannerPrivacy()}
    ${scannerExamplesMarkup()}
  </div>`;
}

function scannerFooterMarkup(){
  if (scannerState.status === 'done') {
    return `<button class="button ghost" data-action="scanner-reset">${icon('camera')}${L('Scanner une autre machine','Scan another machine')}</button><button class="button primary" data-action="scanner-finish">${L('Voir ma séance','See my workout')} ${icon('arrow')}</button>`;
  }
  return `<button class="button ghost" data-action="close-modal">${L('Fermer','Close')}</button>`;
}

function renderScannerModal(){
  openModal(L('Scanner une machine','Scan a machine'), `<div id="scanner-container">${scannerMarkup()}</div>`, scannerFooterMarkup(), '', 'scanner');
}

function scannerModal(reset=false){
  if (reset) {
    scanRequest++;
    scannerState = {status:'idle',imageDataUrl:null,mimeType:'image/jpeg',error:null,result:null,matchedExercises:[]};
  }
  renderScannerModal();
  if(!scannerExamples)loadScannerExamples();
}

async function compressImageFile(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire cette image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format d’image non supporté.'));
      img.onload = () => {
        const maxDim = 1024;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        // Redessiner la photo retire aussi ses métadonnées, dont la position GPS. Le serveur refuse au-delà de 1,2 Mo.
        let dataUrl;
        for (const quality of [0.82, 0.65, 0.45]) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
          if (dataUrl.length < 1_300_000) break;
        }
        resolve({ dataUrl, mimeType: 'image/jpeg' });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

let scanRequest=0;
async function analyzeMachinePhoto(dataUrl, mimeType='image/jpeg'){
  const request=++scanRequest;
  scannerState={status:'analyzing',imageDataUrl:dataUrl,mimeType,error:null,result:null,matchedExercises:[]};
  renderScannerModal();
  const next={};
  try{
    if(!navigator.onLine)throw Object.assign(new Error(),{code:'offline'});
    const response=await fetch('/api/recognize-machine',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({imageBase64:dataUrl,language:lang,apiKey:getStoredGeminiKey()||undefined}),
      signal:AbortSignal.timeout(58000)
    });
    const data=await response.json().catch(()=>null);
    if(!response.ok||!data)throw Object.assign(new Error(),{code:data?.code||(response.status===413?'too_large':'internal'),retryAfter:Number(response.headers.get('Retry-After'))});
    // Photo refusée : aucune proposition, même si un mot de la réponse ressemble à un exercice.
    Object.assign(next,{status:'done',result:data,matchedExercises:data.isGymEquipment===false?[]:matchRecognizedExercises(data,catalog)});
  }catch(error){
    Object.assign(next,{status:'idle',error:scannerErrorText(error.name==='TimeoutError'?'timeout':error.code,error.retryAfter)});
  }
  // Une autre photo est partie entre-temps : cette réponse ne compte plus.
  if(request!==scanRequest)return;
  Object.assign(scannerState,next);
  if(modalKind==='scanner')renderScannerModal();
  else toast(L('Ton scan est prêt : rouvre le scanner.','Your scan is ready: open the scanner again.'));
}

function weightLabel(ex){return ex.weightMode==='per-dumbbell'?L('kg / haltère','kg / dumbbell'):ex.weightMode==='bodyweight'?L('kg ajoutés','kg added'):'kg';}
let activeSetInput=null;
// Charge prévue des séries modifiées à la main, le temps de la séance.
const plannedWeights=new Map();
const rememberPlanned=s=>{if(!s.completed&&!plannedWeights.has(s.id))plannedWeights.set(s.id,s.weight);};
const weightStep=entry=>byId.get(entry?.exerciseId)?.weightMode==='per-dumbbell'?1:2.5;
// Applique une valeur à une série depuis un bouton, sans reconstruire la page.
function adjustSet(entry,s,field,delta){
  const current=Number.isFinite(s[field])?s[field]:0;
  const next=field==='reps'?Math.max(0,Math.round(current+delta)):Math.max(0,Math.round((current+delta)*100)/100);
  if(field==='weight')rememberPlanned(s);
  s[field]=next;
  const row=document.querySelector(`[data-set-row="${s.id}"]`),input=row?.querySelector(`[data-field="${field}"]`);
  if(s.completed&&!validSet(s)){s.completed=false;row?.classList.remove('completed');row?.querySelector('.complete-set')?.setAttribute('aria-pressed','false');}
  if(input){input.value=field==='weight'?fmt(next).replace(/\s/g,''):String(next);input.setAttribute('aria-invalid','false');input.setCustomValidity?.('');}
  hapticTap(8);
  changed();
}
function hideQuickStepper(){
  activeSetInput=null;
  const el=$('#quick-stepper');
  if(el){el.hidden=true;el.innerHTML='';}
}
function showQuickStepper(input){
  if(!input?.matches?.('input[data-set]'))return;
  activeSetInput=input;
  const field=input.dataset.field;
  const isWeight=field==='weight';
  const el=$('#quick-stepper');
  if(!el)return;
  const step=isWeight?weightStep(getEntry(input.dataset.entry)):1;
  const deltas=[-step,step];
  const unit=isWeight?' kg':' reps';
  el.innerHTML=`<div class="quick-stepper-inner">
    <span class="quick-stepper-label">${isWeight?'kg':'reps'}</span>
    <div class="quick-stepper-buttons">
      ${deltas.map(d=>`<button type="button" class="quick-step-btn" data-action="quick-step" data-delta="${d}" aria-label="${L(`${d>0?'Ajouter':'Retirer'} ${fmt(Math.abs(d))}${unit}`,`${d>0?'Add':'Remove'} ${fmt(Math.abs(d))}${unit}`)}">${d>0?'+'+fmt(d):fmt(d)}</button>`).join('')}
      ${isWeight?`<button type="button" class="quick-step-btn next" data-action="quick-next-field" aria-label="${L('Passer aux répétitions','Go to reps')}">Reps</button>`:''}
      <button type="button" class="quick-step-btn validate" data-action="quick-validate-set">${icon('check')}${L('Valider','Done')}</button>
    </div>
  </div>`;
  el.hidden=false;
}
function applyQuickDelta(delta){
  if(!activeSetInput)return;
  const entry=getEntry(activeSetInput.dataset.entry),s=entry?.sets.find(v=>v.id===activeSetInput.dataset.set);
  if(!s)return;
  adjustSet(entry,s,activeSetInput.dataset.field,delta);
  activeSetInput.focus?.();
}
function copyPreviousSet(entryId,setId,weight,reps){
  const entry=getEntry(entryId),s=entry?.sets.find(v=>v.id===setId);
  if(!s)return;
  if(Number.isFinite(weight)){rememberPlanned(s);s.weight=weight;}
  if(Number.isInteger(reps))s.reps=reps;
  const row=document.querySelector(`[data-set-row="${setId}"]`);
  const wInput=row?.querySelector('[data-field="weight"]');
  const rInput=row?.querySelector('[data-field="reps"]');
  if(wInput&&Number.isFinite(weight)){wInput.setCustomValidity('');wInput.value=fmt(weight).replace(/\s/g,'');wInput.setAttribute('aria-invalid','false');}
  if(rInput&&Number.isInteger(reps)){rInput.setCustomValidity('');rInput.value=String(reps);rInput.setAttribute('aria-invalid','false');}
  hapticTap(12);
  changed();
  toast(L('Valeurs de la dernière séance copiées.','Copied from your last workout.'));
}
function setRow(s,index,entry,ex,previous){
  const p=previous?.sets[index];
  const prevCell=p?`<button type="button" class="previous-set copyable" data-action="copy-prev-set" data-entry="${entry.id}" data-set="${s.id}" data-weight="${p.weight}" data-reps="${p.reps}" title="${L(`Toucher pour copier ${fmt(p.weight)} × ${p.reps}`,`Tap to copy ${fmt(p.weight)} × ${p.reps}`)}">${fmt(p.weight)} × ${p.reps}</button>`:`<span class="previous-set">—</span>`;
  return `<div class="set-row ${s.completed?'completed':''}" data-set-row="${s.id}"><span class="set-number">${index+1}</span>${prevCell}<input type="text" inputmode="decimal" data-set="${s.id}" data-field="weight" data-entry="${entry.id}" aria-label="${L(`Charge en ${weightLabel(ex)}, série ${index+1}, ${esc(ex.name)}`,`Weight in ${weightLabel(ex)}, set ${index+1}, ${esc(ex.name)}`)}" value="${s.weight===null?'':fmt(s.weight).replace(/\s/g,'')}" placeholder="${ex.weightMode==='bodyweight'?'0':'—'}" autocomplete="off" enterkeyhint="next"><input type="text" inputmode="numeric" data-set="${s.id}" data-field="reps" data-entry="${entry.id}" aria-label="${L(`Répétitions, série ${index+1}, ${esc(ex.name)}`,`Reps, set ${index+1}, ${esc(ex.name)}`)}" value="${s.reps??''}" placeholder="—" autocomplete="off"><button class="complete-set" data-action="complete-set" data-entry="${entry.id}" data-set="${s.id}" aria-label="${L(`Valider la série ${index+1} de ${esc(ex.name)}`,`Mark set ${index+1} of ${esc(ex.name)} as done`)}" aria-pressed="${s.completed}">${icon('check')}</button><button class="remove-set" data-action="remove-set" data-entry="${entry.id}" data-set="${s.id}" aria-label="${L(`Supprimer la série ${index+1} de ${esc(ex.name)}`,`Delete set ${index+1} of ${esc(ex.name)}`)}">${icon('close')}</button></div>`;
}
function workoutCard(entry){
  const ex=byId.get(entry.exerciseId),previous=lastPerformance(state.sessions,ex.id,activeSession().id);
  const rest=exerciseRestSeconds(ex.id,state.settings);
  const done=entry.sets.filter(s=>s.completed).length,collapsed=collapsedExercises.has(entry.id);
  return `<section class="workout-card panel ${collapsed?'is-collapsed':''}" data-workout-entry="${entry.id}">
    <div class="workout-card-header"><button class="exercise-thumbnail" data-action="exercise" data-id="${ex.id}" aria-label="${L(`Démonstration de ${esc(ex.name)}`,`How to do ${esc(ex.name)}`)}">${photo(ex)}</button>
      <div class="workout-card-title"><button class="workout-name" data-action="exercise" data-id="${ex.id}">${esc(ex.name)}</button><p class="exercise-completion">${L(`${done} sur ${plural(entry.sets.length,'série')}`,`${done} of ${plural(entry.sets.length,'série')}`)}</p></div>
      <button class="icon-button exercise-more" data-action="exercise-options" data-entry="${entry.id}" aria-label="${L(`Options de ${esc(ex.name)}`,`Options for ${esc(ex.name)}`)}" aria-haspopup="dialog">${icon('more')}</button>
    </div>
    <div id="workout-body-${entry.id}" class="workout-card-body" ${collapsed?'hidden':''}>
    <div class="exercise-context">${editing?'':`<button class="text-button rest-chip" data-action="exercise-rest" data-entry="${entry.id}">${icon('timer')}${L(`Repos ${rest?timeFormat(rest):'désactivé'}`,`Rest ${rest?timeFormat(rest):'off'}`)}</button>`}<button class="text-button previous-link" data-action="exercise-history" data-entry="${entry.id}">${icon('history')}${previous?L('Dernière séance','Last workout'):L('Historique','History')}</button></div>
    <div class="manage-sets-header"><span>${L('Gestion des séries','Edit sets')}</span><button class="text-button" data-action="manage-sets" data-entry="${entry.id}">${L('Terminé','Done')}</button></div>
    <div class="set-header"><span>${L('Série','Set')}</span><span><abbr title="${L('Dernière séance','Last workout')}">${L('Préc.','Prev.')}</abbr></span><span>${weightLabel(ex)}</span><span>Reps</span><span>${L('Fait','Done')}</span><span></span></div>
    ${entry.sets.map((set,i)=>setRow(set,i,entry,ex,previous)).join('')}
    <button class="add-set" data-action="add-set" data-id="${entry.id}">${icon('plus')}${L('Ajouter une série','Add set')}</button>
    </div>
    <button class="exercise-fold" data-action="fold-exercise" data-entry="${entry.id}" aria-controls="workout-body-${entry.id}" aria-expanded="${!collapsed}" ${done===entry.sets.length||collapsed?'':'hidden'}><span>${icon('check')}${L('Séries terminées','Sets done')}</span><span class="fold-label">${collapsed?L('Afficher','Show'):L('Replier','Hide')}</span>${icon('chevron')}</button>
  </section>`;
}
function syncExercisePresentation(entry){
  const card=document.querySelector(`[data-workout-entry="${entry.id}"]`);if(!card)return;
  const done=entry.sets.filter(s=>s.completed).length,collapsed=collapsedExercises.has(entry.id);
  card.classList.toggle('is-collapsed',collapsed);
  card.querySelector('.exercise-completion').textContent=L(`${done} sur ${plural(entry.sets.length,'série')}`,`${done} of ${plural(entry.sets.length,'série')}`);
  card.querySelector('.workout-card-body').hidden=collapsed;
  const fold=card.querySelector('.exercise-fold');fold.hidden=done!==entry.sets.length&&!collapsed;
  fold.setAttribute('aria-expanded',String(!collapsed));fold.querySelector('.fold-label').textContent=collapsed?L('Afficher','Show'):L('Replier','Hide');
}
function revealExercise(entryId){
  collapsedExercises.delete(entryId);
  const entry=getEntry(entryId);if(entry)syncExercisePresentation(entry);
}
function exerciseOptions(entryId){
  const entry=getEntry(entryId);if(!entry)return;
  const ex=byId.get(entry.exerciseId),index=activeSession().exercises.indexOf(entry);
  openModal(esc(ex.name),`<div class="action-list">
    <button data-action="exercise" data-id="${ex.id}">${icon('play')}${L('Voir le mouvement','See the movement')}${icon('chevron')}</button>
    <button data-action="exercise-history" data-entry="${entry.id}">${icon('history')}${L('Mes dernières performances','My recent sets')}${icon('chevron')}</button>
    <button data-action="manage-sets" data-entry="${entry.id}">${icon('edit')}${L('Modifier les séries','Edit sets')}${icon('chevron')}</button>
    <div class="order-actions"><button data-action="move-exercise" data-entry="${entry.id}" data-direction="-1" ${index===0?'disabled':''}>${L('↑ Monter','↑ Move up')}</button><button data-action="move-exercise" data-entry="${entry.id}" data-direction="1" ${index===activeSession().exercises.length-1?'disabled':''}>${L('↓ Descendre','↓ Move down')}</button></div>
    <button data-action="pose-coach" data-id="${ex.id}" data-entry="${entry.id}">${icon('camera')}${L('Coach avec caméra','Camera coach')}${icon('chevron')}</button>
    <button class="destructive-action" data-action="remove-exercise" data-id="${entry.id}">${icon('trash')}${L('Retirer cet exercice','Remove this exercise')}</button>
  </div>`,'','','exercise-options');
}
function moveExercise(entryId,direction){
  if(!validateVisibleFields())return;
  const session=activeSession(),index=session?.exercises.findIndex(e=>e.id===entryId),target=index+direction;
  if(!session||index<0||![-1,1].includes(direction)||target<0||target>=session.exercises.length)return;
  const [entry]=session.exercises.splice(index,1);session.exercises.splice(target,0,entry);
  changed();closeModal();render();document.querySelector(`[data-workout-entry="${entryId}"]`)?.scrollIntoView({block:'center'});
}
function exerciseHistory(entryId){
  const entry=getEntry(entryId);if(!entry)return;
  const ex=byId.get(entry.exerciseId);
  const logs=[...state.sessions].filter(s=>s.id!==activeSession().id).sort((a,b)=>b.date.localeCompare(a.date)||b.startedAt.localeCompare(a.startedAt))
    .map(s=>({session:s,sets:s.exercises.filter(e=>e.exerciseId===ex.id).flatMap(e=>e.sets.filter(v=>v.completed))})).filter(log=>log.sets.length).slice(0,5);
  openModal(esc(ex.name),logs.length?`<p class="sheet-description">${L(`Tes ${logs.length} dernières séances avec cet exercice.`,`Your last ${logs.length} workout${logs.length===1?'':'s'} with this exercise.`)}</p><div class="exercise-history-list">${logs.map(({session,sets})=>`<section><div class="section-heading"><h3>${esc(formatDate(session.date,{day:'numeric',month:'short',year:'numeric'}))}</h3><span>${L(`${sets.length} séries`,`${sets.length} set${sets.length===1?'':'s'}`)}</span></div><p>${esc(tr(session.name))}</p><div class="previous-performance-list">${sets.map((set,i)=>`<div><span>${i+1}</span><strong>${fmt(set.weight)} ${weightLabel(ex)}</strong><span>× ${set.reps} reps</span></div>`).join('')}</div></section>`).join('')}</div>`:L('<div class="empty-history"><p>Pas encore de séance enregistrée pour cet exercice.</p><span>Tes séries réalisées apparaîtront ici après la fin de ta séance.</span></div>','<div class="empty-history"><p>No workout logged for this exercise yet.</p><span>Your sets show up here once you finish your workout.</span></div>'),`<button class="button primary" data-action="close-modal">${L('Revenir à ma séance','Back to my workout')}</button>`,'','exercise-history');
}
function exerciseRestModal(entryId){
  const entry=getEntry(entryId);if(!entry)return;
  const ex=byId.get(entry.exerciseId),rest=exerciseRestSeconds(ex.id,state.settings);
  openModal(L('Repos entre les séries','Rest between sets'),`<p class="sheet-description">${L(`${esc(ex.name)}. Ce réglage sera conservé pour tes prochaines séances.`,`${esc(ex.name)}. This setting is kept for your next workouts.`)}</p><div class="rest-choices">${[0,30,60,90,120,150,180,240,300].map(seconds=>`<button class="${seconds===rest?'selected':''}" data-action="set-exercise-rest" data-entry="${entry.id}" data-seconds="${seconds}" aria-pressed="${seconds===rest}">${seconds?timeFormat(seconds):L('Sans repos','No rest')}</button>`).join('')}</div><p class="sheet-description">${L('Le repos démarre à la validation d’une série. Un repos déjà lancé garde sa durée.','The rest timer starts when you tick a set. A timer that’s already running keeps its length.')}</p><button class="text-button" data-action="set-exercise-rest" data-entry="${entry.id}" data-seconds="default">${L('Revenir au réglage par défaut','Back to the default')}</button>`, `<button class="text-button" data-action="rest-notifications">${L('Activer les alertes','Turn on alerts')}</button><button class="button primary" data-action="start-exercise-rest" data-entry="${entry.id}">${icon('play')}${L(`Démarrer ${timeFormat(rest||state.settings.restSeconds)}`,`Start ${timeFormat(rest||state.settings.restSeconds)}`)}</button>`,'','exercise-rest');
}
function setExerciseRest(entryId,value){
  const entry=getEntry(entryId);if(!entry)return;
  if(value!=='default'&&(!Number.isInteger(Number(value))||Number(value)<0||Number(value)>600))return;
  state.settings.exerciseRest??={};
  if(value==='default')delete state.settings.exerciseRest[entry.exerciseId];else state.settings.exerciseRest[entry.exerciseId]=Number(value);
  persist();closeModal();
  const chip=document.querySelector(`[data-action="exercise-rest"][data-entry="${entryId}"]`),rest=exerciseRestSeconds(entry.exerciseId,state.settings);
  if(chip)chip.innerHTML=`${icon('timer')}${L(`Repos ${rest?timeFormat(rest):'désactivé'}`,`Rest ${rest?timeFormat(rest):'off'}`)}`;
}
// La série à faire, en très grand : lisible à deux mètres, réglable et validable sans viser une case du tableau.
let plaqueSignature='',plaqueEntryId=null;
function plaqueTarget(session){
  const open=session.exercises.filter(e=>e.sets.some(s=>!s.completed));
  const entry=open.find(e=>e.id===plaqueEntryId)||open[0];
  return entry?{entry,set:entry.sets.find(s=>!s.completed)}:null;
}
const chars=text=>Math.max(2,[...text].reduce((n,c)=>n+(',.: '.includes(c)?.4:1),0)).toFixed(1);
function plaqueReadout(field,value,unit,step){
  const text=Number.isFinite(value)?fmt(value):'—',name=field==='weight'?L('la charge','the weight'):L('les répétitions','the reps');
  return `<div class="plaque-reglage"><button type="button" data-action="plaque-step" data-key="${field}-moins" data-field="${field}" data-delta="${-step}" aria-label="${L(`Diminuer ${name} de ${fmt(step)}`,`Lower ${name} by ${fmt(step)}`)}">−</button><p class="plaque-chiffre" style="--n:${chars(text)}"><strong>${text}</strong><span>${unit}</span></p><button type="button" data-action="plaque-step" data-key="${field}-plus" data-field="${field}" data-delta="${step}" aria-label="${L(`Augmenter ${name} de ${fmt(step)}`,`Raise ${name} by ${fmt(step)}`)}">+</button></div>`;
}
function plaqueMarkup(session,resting){
  const target=plaqueTarget(session);
  const tally=entry=>`<span class="plaque-coches" aria-hidden="true">${entry.sets.map(s=>`<i class="${s.completed?'faite':''}"></i>`).join('')}</span>`;
  if(!target)return `<p class="plaque-serie"><span>${L('Séance complète','Workout complete')}</span></p><h2>${L('Toutes les séries sont faites','All your sets are done')}</h2><button type="button" class="button primary grand" data-action="${editing?'save-edit':'finish'}">${icon('check')}${editing?L('Enregistrer','Save'):L('Terminer la séance','Finish workout')}</button>`;
  const {entry,set}=target,ex=byId.get(entry.exerciseId),rank=entry.sets.indexOf(set)+1;
  const previous=lastPerformance(state.sessions,ex.id,session.id),before=previous?.sets[rank-1]||previous?.sets.at(-1);
  const bodyweight=ex.weightMode==='bodyweight',unit=weightLabel(ex);
  const record=progression(state.sessions,ex.id).reduce((n,p)=>Math.max(n,bodyweight?p.reps:p.weight),0);
  const value=bodyweight?set.reps:set.weight,beats=!!record&&value>record;
  const head=`<div class="plaque-tete"><button type="button" class="plaque-photo" data-action="exercise" data-id="${esc(ex.id)}" data-key="photo" aria-label="${L(`Voir le mouvement : ${esc(ex.name)}`,`See the movement: ${esc(ex.name)}`)}">${photo(ex)}</button><div><p class="plaque-serie"><span>${L(`Série ${rank} sur ${entry.sets.length}`,`Set ${rank} of ${entry.sets.length}`)}</span>${tally(entry)}</p><h2><button type="button" data-action="jump-exercise" data-entry="${entry.id}" data-key="exercice">${esc(ex.name)}</button></h2></div></div>`;
  const drawing=`<div class="plaque-dessin">${loadDrawing(ex,value,record)}<p>${isBarbell(ex)?esc(platesText(set.weight)):record?`${L(`${beats?'Au-dessus du record':'Record'} :`,`${beats?'Above your record':'Record'}:`)} ${fmt(record)} ${bodyweight?'reps':unit}`:L('Première fois sur cet exercice','First time on this exercise')}</p><p>${before?`${L('Dernière fois :','Last time:')} ${before.weight?`${fmt(before.weight)} ${unit} × `:''}${before.reps}${before.weight?'':' reps'}`:L('Pas encore de séance enregistrée','No workout logged yet')}${isBarbell(ex)&&beats?`<b class="plaque-record">${L(`Au-dessus de ton record (${fmt(record)} kg)`,`Above your record (${fmt(record)} kg)`)}</b>`:''}</p></div>`;
  if(resting)return `${head}<div class="plaque-corps"><div class="plaque-reglages en-repos"><p class="plaque-chiffre plaque-repos" style="--n:4.9"><strong data-plaque-repos>${timeFormat(remainingSeconds(state.timer))}</strong><span>${state.timer.running?L('de repos','rest'):L('en pause','paused')}</span></p><span class="plaque-jauge" aria-hidden="true"><i data-plaque-jauge></i></span><p class="plaque-suite">${L('Ensuite','Next')} <b>${Number.isFinite(set.weight)&&(set.weight||!bodyweight)?`${fmt(set.weight)} ${unit}`:bodyweight?L('poids du corps','bodyweight'):L('charge à choisir','choose a weight')} × ${set.reps??'—'}</b></p></div>${drawing}</div>
    <div class="plaque-actions"><button type="button" class="button" data-action="timer-less" data-key="moins" aria-label="${L('Retirer quinze secondes de repos','Take fifteen seconds off the rest')}">−15 s</button><button type="button" class="button primary grand" data-action="timer-stop" data-key="valider">${L('Passer le repos','Skip rest')}</button><button type="button" class="button" data-action="timer-add" data-key="plus" aria-label="${L('Ajouter quinze secondes de repos','Add fifteen seconds of rest')}">+15 s</button></div>`;
  return `${head}<div class="plaque-corps"><div class="plaque-reglages">${plaqueReadout('weight',set.weight,unit,weightStep(entry))}${plaqueReadout('reps',set.reps,'reps',1)}</div>${drawing}</div>
    <div class="plaque-actions"><button type="button" class="button primary grand" data-action="plaque-valider" data-key="valider">${icon('check')}${L('Série faite','Set done')}</button></div>`;
}
// Plaque hors de l'écran : la barre du repos prend le relais (tablette et ordinateur).
let plaqueObserver=null;
function watchPlaque(){
  plaqueObserver?.disconnect();
  const el=$('#plaque');document.body.classList.toggle('plaque-visible',!!el);
  if(!el||!window.IntersectionObserver)return;
  plaqueObserver=new IntersectionObserver(([entry])=>document.body.classList.toggle('plaque-visible',entry.isIntersecting),{rootMargin:'-140px 0px -80px'});
  plaqueObserver.observe(el);
}
function updatePlaque(){
  const session=activeSession(),el=$('#plaque');
  if(!el||!session?.exercises.length)return;
  const resting=!editing&&!!state.timer&&remainingSeconds(state.timer)>0,target=plaqueTarget(session);
  const signature=JSON.stringify([session.id,resting,resting&&state.timer.running,target?.entry.id,target?.set,target?.entry.sets.map(s=>s.completed)]);
  if(signature!==plaqueSignature){
    plaqueSignature=signature;
    const key=el.contains?.(document.activeElement)?document.activeElement.dataset.key:null;
    el.innerHTML=plaqueMarkup(session,resting);
    if(key)(el.querySelector(`[data-key="${key}"]`)||el.querySelector('[data-key="valider"]'))?.focus({preventScroll:true});
    const side=$('#cote-exercice');if(side)side.innerHTML=target?exerciseAside(target.entry.exerciseId):'';
  }
  if(resting){
    const clock=el.querySelector('[data-plaque-repos]'),gauge=el.querySelector('[data-plaque-jauge]'),left=remainingSeconds(state.timer);
    if(clock)clock.textContent=timeFormat(left);
    gauge?.setAttribute('style',`transform:scaleX(${Math.min(1,left*1000/(state.timer.durationMs||1)).toFixed(3)})`);
  }
}
function exerciseAside(exerciseId){
  const ex=byId.get(exerciseId),points=progression(state.sessions,exerciseId),useReps=points.every(p=>p.weight===0);
  if(!points.length)return `<h2>${esc(ex.name)}</h2><p class="muted">${L('La courbe commencera à la fin de cette séance.','Your chart starts when you finish this workout.')}</p>`;
  return `<h2>${esc(ex.name)}</h2><p class="muted">${trend(points).text}</p>${chartMarkup(points,useReps,[340,220])}<ul class="cote-liste">${[...points].reverse().slice(0,3).map(p=>`<li><span>${esc(formatDate(p.date,{weekday:'short',day:'numeric',month:'short'}))}</span><strong>${useReps?p.reps:fmt(p.weight)}<small> ${useReps?'reps':`kg × ${p.reps}`}</small></strong></li>`).join('')}</ul>`;
}
function sessionElapsed(s){
  return Math.max(0,Math.floor(((s.endedAt?new Date(s.endedAt).getTime():Date.now())-new Date(s.startedAt).getTime())/1000));
}
function workoutPage(){
  const s=activeSession();
  const isShared=s.visibility==='shared';
  return `<div class="session-toolbar"><button class="session-outline-trigger" data-action="session-outline" aria-label="${L('Voir les exercices de la séance','See the exercises in this workout')}">${icon('layers')}<span>${editing?L('Modifier la séance','Edit workout'):L('Séance en cours','Workout in progress')}</span>${icon('chevron')}</button><div>${editing?L('<button class="text-button" data-action="cancel-edit">Annuler</button>','<button class="text-button" data-action="cancel-edit">Cancel</button>'):''}<button class="button primary small" data-action="${editing?'save-edit':'finish'}">${editing?L('Enregistrer','Save'):L('Terminer','Finish')}</button></div></div>
    <div class="page-heading session-heading"><div><h1 class="session-name-heading"><button data-action="session-details" aria-label="${L('Modifier le nom et la date de la séance','Edit the workout name and date')}"><span id="workout-session-name">${esc(tr(s.name))}</span>${icon('edit')}</button></h1><div class="session-meta"><span id="workout-session-date">${esc(formatDate(s.date,{weekday:'short',day:'numeric',month:'short'}))}</span><button type="button" class="visibility-pill ${isShared?'is-shared':''}" data-action="share-current-session">${icon(isShared?'globe':'share')}${isShared?L('Séance partagée','Shared workout'):L('Partager','Share')}</button></div></div></div>
    <div class="workout-layout"><div>${s.exercises.length?L('<section class="plaque" id="plaque" aria-label="Série à faire"></section>','<section class="plaque" id="plaque" aria-label="Current set"></section>'):''}${workoutProgressMarkup(s)}<div class="workout-list">${s.exercises.length?s.exercises.map(workoutCard).join(''):`<section class="workout-empty"><h2>${L('Aucun exercice','No exercises')}</h2><p>${L('Ajoute les exercices de ta séance ou entre un code reçu d’un ami.','Add your exercises, or enter a code from a friend.')}</p><div class="workout-empty-actions"><button class="button primary" data-action="picker">${icon('plus')}${L('Ajouter des exercices','Add exercises')}</button><button class="button secondary" data-action="open-import-code">${icon('share')}${L('Entrer un code','Enter a code')}</button></div></section>`}</div>
    ${s.exercises.length?`<div class="workout-add-row"><button class="button secondary" data-action="picker">${icon('plus')}${L('Ajouter un exercice','Add an exercise')}</button><button class="text-button" data-action="scanner">${icon('camera')}${L('Scanner une machine','Scan a machine')}</button></div>`:''}
    <div class="session-notes"><label for="session-notes">${L('Notes de séance','Workout notes')}</label><textarea id="session-notes" maxlength="5000" placeholder="${L('Ajouter une note…','Add a note…')}">${esc(s.notes)}</textarea></div>${editing?'':`<button class="discard-button" data-action="discard">${L('Annuler la séance','Discard workout')}</button>`}</div><aside class="cote workout-aside" aria-label="${L('Semaine et progression','Week and progress')}"><section class="cote-bloc" id="cote-exercice"></section>${weekMarkup()}</aside></div>`;
}
function sessionDetails(){
  const session=activeSession();if(!session)return;
  const isShared=session.visibility==='shared';
  openModal(L('Détails de la séance','Workout details'),`<div class="session-details-form"><label for="session-name">${L('Nom de la séance','Workout name')}</label><input id="session-name" maxlength="200" value="${esc(tr(session.name))}" enterkeyhint="done"><label for="session-date">Date</label><input id="session-date" type="date" value="${session.date}"><div class="visibility-picker" style="margin-top:10px"><span class="visibility-label">${L('Visibilité de la séance','Who can see this workout')}</span><div class="visibility-choices"><button type="button" class="visibility-choice ${!isShared?'active':''}" data-action="session-set-visibility" data-visibility="private">${icon('lock')}<span><strong>${L('Privé','Private')}</strong><small>${L('Uniquement pour moi','Only for me')}</small></span></button><button type="button" class="visibility-choice ${isShared?'active':''}" data-action="session-set-visibility" data-visibility="shared">${icon('globe')}<span><strong>${L('Partager','Share')}</strong><small>${L('Avec code ou lien','With a code or link')}</small></span></button></div></div></div>`,`${session.exercises.length?`<button class="button secondary" data-action="share-current-session">${icon('share')}${L('Code de partage','Share code')}</button>`:''}<button class="button primary" data-action="close-modal">${L('Terminé','Done')}</button>`,'','session-details');
}
function sessionOutline(){
  const session=activeSession();if(!session)return;
  const next=session.exercises.find(e=>e.sets.some(s=>!s.completed));
  openModal(L('Les exercices de ta séance','Exercises in your workout'),`<p class="outline-intro">${L('Touche un exercice pour le retrouver dans ta séance.','Tap an exercise to jump to it.')}</p><div class="session-outline">${session.exercises.map((entry,i)=>{
    const ex=byId.get(entry.exerciseId),done=entry.sets.filter(s=>s.completed).length,complete=done===entry.sets.length;
    return `<button class="outline-item ${complete?'is-complete':''}" data-action="jump-exercise" data-entry="${entry.id}" ${next?.id===entry.id?'aria-current="step"':''}><span class="outline-index">${complete?icon('check'):i+1}</span><span><strong>${esc(ex.name)}</strong><small>${L(`${done} / ${entry.sets.length} séries`,`${done} / ${entry.sets.length} sets`)}${complete?L(', terminé',', done'):next?.id===entry.id?L(', à suivre',', next'):''}</small></span>${icon('chevron')}</button>`;
  }).join('')}</div>`,next?`<button class="button primary" data-action="jump-exercise" data-entry="${next.id}">${L('Reprendre la prochaine série','Go to the next set')} ${icon('arrow')}</button>`:`<button class="button primary" data-action="close-modal">${L('Revenir à la séance','Back to the workout')}</button>`,'','session-outline');
}
function jumpToExercise(entryId){
  const entry=getEntry(entryId);if(!entry)return;
  plaqueEntryId=entryId;closeModal();hideQuickStepper();revealExercise(entryId);updatePlaque();
  requestAnimationFrame(()=>{
    const card=document.querySelector(`[data-workout-entry="${entryId}"]`);
    const set=entry.sets.find(s=>!s.completed)||entry.sets[0];
    const row=card?.querySelector(`[data-set-row="${set.id}"]`);
    card?.querySelector('.workout-name')?.focus({preventScroll:true});
    row?.scrollIntoView({block:'center',behavior:'instant'});
    row?.classList.add('is-target');setTimeout(()=>row?.classList.remove('is-target'),1800);
  });
}
function workoutProgressMarkup(s){
  const {done,total,percent}=sessionCompletion(s),reps=completedSets(s).reduce((n,v)=>n+v.reps,0);
  return `<div class="workout-progress"><div class="session-metrics"><div><span>${L('Durée','Time')}</span><strong data-session-elapsed>${timeFormat(sessionElapsed(s))}</strong></div><div><span>${L('Répétitions','Reps')}</span><strong id="summary-reps">${reps}</strong></div><div><span>${L('Séries','Sets')}</span><strong><span id="session-count">${done}</span> / <span id="workout-total">${total}</span></strong></div></div><progress id="workout-progress-bar" value="${done}" max="${total||1}" aria-label="${L('Séries réalisées','Sets done')}" style="--series:${total||1}">${percent}%</progress></div>`;
}
function updateSessionSummary(){
  const s=activeSession();if(!s)return;
  const sets=completedSets(s),completion=sessionCompletion(s),bar=$('#workout-progress-bar');
  if(bar){bar.max=completion.total||1;bar.value=completion.done;}
  updatePlaque();
  for(const [selector,value] of [['#workout-total',completion.total],['#session-count',sets.length],['#summary-reps',sets.reduce((n,v)=>n+v.reps,0)]])if($(selector))$(selector).textContent=value;
  s.exercises.forEach(syncExercisePresentation);
}

function addExercise(id, stayInScanner=false){
  let ex=byId.get(id);
  if(!ex){
    const customCandidate = scannerState.matchedExercises.find(e => e.id === id);
    if (customCandidate) ex = registerCustomExercise(customCandidate);
  }
  if(!ex)return;
  if(!activeSession())state.draft=newSession();
  const s=activeSession();if(s.exercises.some(e=>e.exerciseId===id)){toast(L('Cet exercice est déjà dans ta séance.','This exercise is already in your workout.'));return;}
  s.exercises.push({id:uid(),exerciseId:id,sets:Array.from({length:lastPerformance(state.sessions,id)?.sets.length||3},(_,i)=>{const previous=lastPerformance(state.sessions,id)?.sets[i];return {...newSet(ex.weightMode),...(previous?{weight:previous.weight,reps:previous.reps}:{})};})});changed();
  if(stayInScanner || modalKind==='scanner'){renderScannerModal();render();}
  else if(modalKind==='picker'){$('#picker-results').innerHTML=pickerResults();render();}
  else if(returnToScanner){returnToScanner=false;renderScannerModal();render();}
  else{closeModal();go('session');render();}
  toast(L(`${ex.name} ajouté à ta séance.`,`${ex.name} added to your workout.`));
}
let undoRemoval=null,undoTimeout;
function offerUndo(entry,set=null){
  const session=activeSession(),entryIndex=session.exercises.indexOf(entry),setIndex=set?entry.sets.indexOf(set):-1;
  undoRemoval=()=>{if(activeSession()?.id!==session.id)return;if(!session.exercises.some(e=>e.id===entry.id))session.exercises.splice(entryIndex,0,entry);else if(set&&!entry.sets.some(s=>s.id===set.id))entry.sets.splice(setIndex,0,set);changed();render();};
  let bar=document.querySelector('#undo-removal');if(!bar){bar=document.createElement('div');bar.id='undo-removal';bar.setAttribute('role','status');document.body.append(bar);}
  bar.innerHTML=L('Suppression effectuée <button type="button">Annuler</button>','Removed <button type="button">Undo</button>');bar.hidden=false;
  bar.querySelector('button').onclick=()=>{undoRemoval?.();undoRemoval=null;bar.hidden=true;};
  clearTimeout(undoTimeout);undoTimeout=setTimeout(()=>{bar.hidden=true;undoRemoval=null;},10000);
}
function getEntry(id){return activeSession()?.exercises.find(e=>e.id===id);}
function validateVisibleFields(){const invalid=document.querySelector('[data-set][aria-invalid="true"]');if(invalid){invalid.focus();toast(L('Corrige la valeur signalée avant de continuer.','Fix the highlighted value first.'));return false;}return true;}
function toggleSet(entryId,setId){
  const entry=getEntry(entryId),s=entry?.sets.find(s=>s.id===setId);if(!s)return;
  if(!validateVisibleFields())return;
  if(!s.completed&&!validSet(s)){hapticTap([30,40,30]);toast(L('Indique une charge (0 pour le poids du corps) et au moins une répétition.','Enter a weight (0 for bodyweight) and at least one rep.'));const row=document.querySelector(`[data-set-row="${setId}"]`);row?.querySelector(`[data-field="${s.weight===null?'weight':'reps'}"]`)?.focus();return;}
  s.completed=!s.completed;plaqueEntryId=entryId;
  if(s.completed&&!editing)for(const next of carryWeight(entry.sets,s,plannedWeights.get(s.id),plannedWeights)){
    const input=document.querySelector(`[data-set-row="${next.id}"] [data-field="weight"]`);if(input)input.value=fmt(next.weight).replace(/\s/g,'');
  }
  hapticTap(s.completed?[15,40,25]:10);
  if(s.completed&&!editing){const seconds=exerciseRestSeconds(entry.exerciseId,state.settings);state.timer=seconds?startTimer(seconds):null;}
  changed();
  const row=document.querySelector(`[data-set-row="${setId}"]`);
  row?.classList.toggle('completed',s.completed);
  row?.querySelector('.complete-set')?.setAttribute('aria-pressed',String(s.completed));
  updateTimer();
}
function finishSession(){
  if(!validateVisibleFields())return;
  const session=activeSession();if(!session)return;
  if(!completedSets(session).length){hapticTap([30,40,30]);toast(L('Valide au moins une série pour enregistrer ta séance.','Tick at least one set to save your workout.'));return;}
  const remaining=session.exercises.flatMap(e=>e.sets).filter(set=>!set.completed).length;
  if(!editing&&remaining){
    confirm(L('Terminer la séance ?','Finish this workout?'),L(`${remaining} série${remaining>1?'s restent':' reste'} non réalisée${remaining>1?'s':''}. Seules les séries validées compteront dans ton bilan.`,`${remaining} set${remaining===1?' isn’t':'s aren’t'} done. Only the sets you ticked will count.`),()=>saveFinishedSession(session),L('Terminer la séance','Finish workout'));
  }else saveFinishedSession(session);
}
function saveFinishedSession(session){
  if(activeSession()?.id!==session.id)return;
  const oldSessions=state.sessions,oldDraft=state.draft,oldTimer=state.timer;
  const finished={...structuredClone(session),name:session.name.trim()||'Ma séance',endedAt:editing?session.endedAt:new Date().toISOString()};
  if(editing){
    state.sessions=state.sessions.map(s=>s.id===session.id?finished:s);
  }else{state.sessions=[...state.sessions,finished];state.draft=null;state.timer=null;}
  if(persist()===false){state.sessions=oldSessions;state.draft=oldDraft;state.timer=oldTimer;toast(L('Enregistrement impossible. Ta séance reste ouverte.','Couldn’t save. Your workout stays open.'));return;}
  const wasEditing=!!editing;editing=null;editingDirty=false;
  hapticTap([30,60,40]);go('history');
  if(wasEditing)toast(L('Les modifications sont enregistrées.','Your changes are saved.'));else showWorkoutRecap(finished);
}
function showWorkoutRecap(session){
  const recap=workoutRecap(session,state.sessions),program=getActiveProgram(),next=program&&program.routines.some(r=>r.name===session.name)?nextRoutine(program,state.sessions):null;
  const bar=recap.records.find(r=>r.kind==='weight'&&isBarbell(byId.get(r.exerciseId)));
  const done=session.exercises.map(e=>({ex:byId.get(e.exerciseId),sets:e.sets.filter(s=>s.completed)})).filter(e=>e.sets.length);
  // Sans record à la barre, la charge la plus lourde montée aujourd'hui.
  const heaviest=bar?bar.value:Math.max(0,...done.filter(e=>isBarbell(e.ex)).flatMap(e=>e.sets.map(s=>s.weight)));
  openModal(L('Séance terminée','Workout done'),`<div class="recap"><div class="recap-heading"><h3>${routineName(session.name)}</h3><p>${esc(formatDate(session.date,{weekday:'long',day:'numeric',month:'long'}))}</p></div>
    ${heaviest>=BAR_KG?`<div class="recap-barre">${fullBarSvg(heaviest)}<p><b>${fmt(heaviest)} kg</b>${bar?L(` au ${esc(byId.get(bar.exerciseId).name.toLowerCase())}`,` on ${esc(byId.get(bar.exerciseId).name.toLowerCase())}`):L(' sur la barre, ta plus lourde du jour',' on the bar, your heaviest today')}</p></div>`:''}
    <div class="recap-stats"><div><strong>${Math.floor(recap.seconds/60)}<small> min</small></strong><span>${L('Durée','Time')}</span></div><div><strong>${recap.exercises}</strong><span>${recap.exercises>1?L('Exercices','Exercises'):L('Exercice','Exercise')}</span></div><div><strong>${recap.sets}</strong><span>${recap.sets>1?L('Séries faites','Sets done'):L('Série faite','Set done')}</span></div><div><strong>${recap.reps}</strong><span>${L('Répétitions','Reps')}</span></div></div>
    ${recap.records.length?`<section class="recap-records"><h3>${L(`${recap.records.length} nouveau${recap.records.length>1?'x':''} record${recap.records.length>1?'s':''}`,`${recap.records.length} new record${recap.records.length===1?'':'s'}`)}</h3><ul>${recap.records.map(record=>{const ex=byId.get(record.exerciseId),unit=record.kind==='reps'?'reps':'kg';return `<li>${isBarbell(ex)?platesMiniSvg(record.value):''}<span>${esc(ex.name)}<small>${L(`${fmt(record.previous)} ${unit} avant aujourd’hui`,`${fmt(record.previous)} ${unit} before today`)}</small></span><strong>${fmt(record.value)}<small> ${record.kind==='reps'?'reps':weightLabel(ex)}</small></strong></li>`;}).join('')}</ul></section>`:''}
    <section class="recap-feuille"><h3>${L('Ce que tu as fait','What you did')}</h3><ul>${done.map(({ex,sets})=>`<li><span>${esc(ex.name)}</span><span>${setsText(sets,ex)}</span></li>`).join('')}</ul>${next?`<p class="recap-suite">${L('La prochaine :','Next up:')} <b>${esc(tr(next.name))}</b></p>`:''}</section></div>`,`<button class="button secondary" data-action="share-session" data-id="${esc(session.id)}">${icon('share')}${L('Partager la séance','Share workout')}</button><button class="button primary" data-action="close-modal">${L('Voir mon carnet','See my notebook')}</button>`,'','recap');
}
function historyItem(s,compact=false){
  const entries=s.exercises.map(e=>({ex:byId.get(e.exerciseId),sets:e.sets.filter(v=>v.completed)})).filter(e=>e.sets.length);
  const isShared=s.visibility==='shared',minutes=s.endedAt?Math.round((Date.parse(s.endedAt)-Date.parse(s.startedAt))/60000):0;
  const beaten=compact?new Map():new Map(workoutRecap(s,state.sessions).records.map(r=>[r.exerciseId,r]));
  return `<button class="history-item" data-action="history-detail" data-id="${s.id}" aria-label="${L(`Voir la séance ${esc(s.name)} du ${esc(formatDate(s.date))}`,`Open ${esc(tr(s.name))}, ${esc(formatDate(s.date))}`)}"><span class="history-date"><strong>${new Date(s.date+'T12:00:00').getDate()}</strong><small>${esc(formatDate(s.date,{weekday:'short'}).replace('.',''))}</small></span><span class="history-body"><span class="history-title">${routineName(s.name)}</span><small class="history-summary">${plural(completedSets(s).length,'série')}${minutes>0?`, ${minutes} min`:''}${isShared?L(', partagée',', shared'):''}${beaten.size?`<b class="history-record">${plural(beaten.size,'record')}</b>`:''}</small></span>${compact?icon('chevron'):`<span class="history-lignes">${entries.map(({ex,sets})=>`<span class="${beaten.has(ex?.id)?'record':''}"><span>${esc(ex?.name||L('Exercice','Exercise'))}</span><span>${setsText(sets,ex)}</span></span>`).join('')}</span>`}</button>`;
}
function historyPage(){
  const sessions=[...state.sessions].sort((a,b)=>b.date.localeCompare(a.date)||b.startedAt.localeCompare(a.startedAt));
  const months=new Map();for(const session of sessions){const key=session.date.slice(0,7);if(!months.has(key))months.set(key,[]);months.get(key).push(session);}
  const history=[...months].map(([month,items])=>`<section class="history-month"><div class="section-heading"><h2>${esc(formatDate(month+'-01',{month:'long',year:'numeric'}))}</h2><span>${plural(items.length,'séance')}</span></div><div class="history-list">${items.map(s=>historyItem(s)).join('')}</div></section>`).join('');
  return `${heading(L('Historique','History'),'',sessions.length?`<button class="button secondary heading-scan" data-action="export" aria-label="${L('Exporter le carnet','Export notebook')}">${icon('download')}<span>${L('Exporter le carnet','Export notebook')}</span></button>`:'')}<div class="carnet">${monthsMarkup()}<div class="carnet-pages">${sessions.length?history:emptyPanel('history',L('Aucune séance enregistrée','No workouts yet'),L('Les séances terminées apparaîtront ici, avec chaque série.','Finished workouts show up here, with every set.'),L('Commencer une séance','Start a workout'),'start')}</div></div>`;
}
function emptyPanel(i,title,text,button,action){return `<div class="empty-large"><h2>${title}</h2><p>${text}</p><button class="button primary" data-action="${action}">${icon('plus')}${button}</button></div>`;}
function historyModal(id){const s=state.sessions.find(s=>s.id===id);if(!s)return;openModal(esc(tr(s.name)),`<p class="routine-detail-meta">${esc(formatDate(s.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}</p><div class="history-detail">${s.exercises.map(entry=>{const ex=byId.get(entry.exerciseId)||{name:entry.exerciseId,weightMode:'total'};return `<section class="detail-exercise">${ex.id?photo(ex):''}<div><h3>${esc(ex.name)}</h3><ol>${entry.sets.map(v=>`<li class="${v.completed?'':'pending'}"><b>${v.weight===null?'—':fmt(v.weight)}</b> ${weightLabel(ex)} × ${v.reps??'—'}${v.completed?'':L(' <small>non faite</small>',' <small>not done</small>')}</li>`).join('')}</ol></div></section>`;}).join('')}${s.notes?`<p class="detail-notes">${esc(s.notes)}</p>`:''}</div>`,`<button class="button danger small" data-action="delete-session" data-id="${id}" aria-label="${L('Supprimer cette séance','Delete this workout')}">${icon('trash')}</button><button class="button secondary small" data-action="share-session" data-id="${id}">${icon('share')}${L('Partager','Share')}</button><button class="button secondary small" data-action="edit-session" data-id="${id}">${icon('edit')}${L('Modifier','Edit')}</button><button class="button primary small" data-action="repeat-session" data-id="${id}">${icon('repeat')}${L('Refaire','Repeat')}</button>`,'','history');}
// L'axe suit les charges réelles : il ne part pas de zéro, chaque point porte sa valeur.
function chartMarkup(points,useReps,[w,h]=[340,230]){
  const shown=points.slice(-12),values=shown.map(p=>useReps?p.reps:p.weight),low=Math.min(...values),high=Math.max(...values);
  const step=rulerStep(Math.max(high-low,useReps?2:5)*1.4),min=Math.max(0,Math.floor((low-step*.6)/step)*step),max=Math.ceil((high+step*.6)/step)*step;
  const left=44,right=24,top=30,bottom=34;
  const x=i=>Math.round((shown.length===1?(w+left-right)/2:left+16+i*(w-left-right-32)/(shown.length-1))*10)/10,y=v=>Math.round((h-bottom-(v-min)/(max-min)*(h-top-bottom))*10)/10;
  const path=shown.map((p,i)=>`${i?'L':'M'}${x(i)} ${y(values[i])}`).join(' ');
  const grid=Array.from({length:Math.round((max-min)/step)+1},(_,i)=>min+i*step).map(v=>`<line x1="${left}" x2="${w-right}" y1="${y(v)}" y2="${y(v)}"/><text class="axe" x="${left-10}" y="${y(v)+4}" text-anchor="end">${fmt(v)}</text>`).join('');
  const best=values.indexOf(high),labelled=i=>shown.length<=6||i===0||i===shown.length-1||i===best;
  const dated=i=>i===0||i===shown.length-1||(shown.length<=4||i===Math.floor((shown.length-1)/2));
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${L(`Meilleure série des ${shown.length} dernières séances, de ${fmt(values[0])} à ${fmt(values.at(-1))} ${useReps?'répétitions':'kg'}`,`Best set of the last ${shown.length} workouts, from ${fmt(values[0])} to ${fmt(values.at(-1))} ${useReps?'reps':'kg'}`)}">${grid}${shown.length>1?`<path d="${path}" class="chart-trait"/>`:''}${shown.map((p,i)=>`<circle class="${i===best?'record':''}" cx="${x(i)}" cy="${y(values[i])}" r="${i===best?8:5.5}"><title>${esc(formatDate(p.date))}, ${L(`${fmt(p.weight)} kg × ${p.reps} répétitions`,`${fmt(p.weight)} kg × ${p.reps} reps`)}</title></circle>${labelled(i)?`<text class="valeur" x="${x(i)}" y="${y(values[i])-15}" text-anchor="middle">${fmt(values[i])}</text>`:''}${dated(i)?`<text class="axe" x="${x(i)}" y="${h-8}" text-anchor="middle">${esc(formatDate(p.date,{day:'numeric',month:'short'}))}</text>`:''}`).join('')}</svg>`;
}
// Courbe sans axe, pour comparer les exercices d'un coup d'œil.
function sparkline(points,useReps){
  const values=points.slice(-12).map(p=>useReps?p.reps:p.weight),low=Math.min(...values),span=Math.max(...values)-low;
  if(values.length<2)return '';
  return `<svg class="mini-courbe" viewBox="0 0 80 28" aria-hidden="true"><path d="${values.map((v,i)=>`${i?'L':'M'}${Math.round(4+i*72/(values.length-1))} ${Math.round(span?24-(v-low)/span*20:14)}`).join(' ')}"/></svg>`;
}
function progressPage(){
  const practiced=catalog.filter(ex=>state.sessions.some(s=>s.exercises.some(e=>e.exerciseId===ex.id&&e.sets.some(v=>v.completed))));
  if(!practiced.length)return `${heading(L('Progression','Progress'))}${emptyPanel('chart',L('Rien à montrer pour le moment','Nothing to show yet'),L('Termine une séance pour voir évoluer tes charges et tes répétitions, exercice par exercice.','Finish a workout to see how your weights and reps change, exercise by exercise.'),L('Commencer une séance','Start a workout'),'start')}`;
  const rows=practiced.map(ex=>{const points=progression(state.sessions,ex.id);return {ex,points,...trend(points)};});
  if(!practiced.some(ex=>ex.id===progressId))progressId=(rows.find(r=>isBarbell(r.ex))||rows[0]).ex.id;
  const ex=byId.get(progressId),{points,useReps,delta,unit}=rows.find(r=>r.ex.id===progressId);
  const best=points.reduce((a,p)=>(useReps?p.reps>a.reps:p.weight>a.weight||p.weight===a.weight&&p.reps>a.reps)?p:a),value=useReps?best.reps:best.weight,first=points[0];
  const story=points.length<2?L('Une seule séance pour l’instant : c’est ta référence.','Only one workout so far. That’s your starting point.'):delta>0?L(`${fmt(delta)} ${unit} de plus que le ${esc(formatDate(first.date))}, en ${points.length} séances.`,`${fmt(delta)} ${unit} more than on ${esc(formatDate(first.date))}, in ${points.length} workouts.`):delta<0?L(`Ta dernière séance est ${fmt(-delta)} ${unit} sous celle du ${esc(formatDate(first.date))}.`,`Your last workout is ${fmt(-delta)} ${unit} below the one on ${esc(formatDate(first.date))}.`):L(`Même charge depuis le ${esc(formatDate(first.date))}, en ${points.length} séances.`,`Same weight since ${esc(formatDate(first.date))}, in ${points.length} workouts.`);
  return `${heading(L('Progression','Progress'))}<div class="progression">
    <div class="progress-select"><label for="progress-exercise">${L('Exercice','Exercise')}</label><select id="progress-exercise">${practiced.map(p=>`<option value="${p.id}" ${p.id===progressId?'selected':''}>${esc(tr(p.name))}</option>`).join('')}</select></div>
    <section class="record plaque" aria-label="${L(`Record : ${esc(ex.name)}`,`Record: ${esc(ex.name)}`)}"><div class="record-texte"><p class="plaque-serie">${L(`Record du ${esc(formatDate(best.date))}`,`Record from ${esc(formatDate(best.date))}`)}</p><h2>${esc(ex.name)}</h2><p class="record-chiffre">${fmt(value)}<small> ${useReps?'reps':`${weightLabel(ex)} × ${best.reps}`}</small></p><p class="record-suite">${story}</p></div>
      <div class="record-dessin">${isBarbell(ex)?`${fullBarSvg(value)}<p>${esc(platesText(value))}</p>`:loadDrawing(ex,value,0)}</div></section>
    <section class="chart-panel"><div class="section-heading"><div><h2>${L('Séance après séance','Workout after workout')}</h2><p>${useReps?L('Le plus de répétitions au poids du corps.','Most reps at bodyweight.'):L('La série la plus lourde de chaque séance.','The heaviest set of each workout.')}</p></div></div>${chartMarkup(points,useReps,window.innerWidth>=700?[760,300]:undefined)}</section>
    <section class="progress-log"><h2>${L('Dernières performances','Recent results')}</h2><ol>${[...points].reverse().map(p=>`<li><time datetime="${p.date}">${esc(formatDate(p.date,{weekday:'short',day:'numeric',month:'long'}))}</time><strong>${fmt(p.weight)} <span>kg × ${p.reps}</span></strong><small>${plural(p.sets,'série')}</small></li>`).join('')}</ol></section>
    <section class="tous-exercices"><h2>${L('Tous tes exercices','All your exercises')}</h2><ul>${rows.map(r=>`<li><button data-action="progress-pick" data-id="${esc(r.ex.id)}" aria-pressed="${r.ex.id===progressId}">${photo(r.ex)}<span>${esc(r.ex.name)}<small>${r.text}</small></span>${sparkline(r.points,r.useReps)}<strong>${fmt(r.now)}<small> ${r.unit}</small></strong></button></li>`).join('')}</ul></section></div>`;
}

function settingsModal(){
  const mode=accountMode(),standalone=isStandaloneMode();
  const block=(title,body)=>`<section class="settings-block"><h3>${title}</h3>${body}</section>`;
  const backup=`<div class="settings-buttons"><button class="button ${mode==='account'?'primary':'secondary'}" data-action="export">${icon('download')}${L('Exporter une sauvegarde','Export a backup')}</button><button class="button secondary" data-action="import">${icon('upload')}${L('Restaurer un fichier','Restore a file')}</button></div>`;
  const notebook={
    guest:()=>block(L('Tes séances sont sur cet appareil','Your workouts are on this device'),`<p>${L('Elles restent dans ce navigateur et ne sont envoyées nulle part. Si tu effaces les données du navigateur, elles disparaissent : exporte une sauvegarde de temps en temps. Safari peut aussi les effacer après sept jours sans visite, sauf si SÉRIE est sur ton écran d’accueil.','They stay in this browser and aren’t sent anywhere. If you clear your browser data, they’re gone, so export a backup now and then. Safari can also delete them after seven days without a visit, unless SÉRIE is on your home screen.')}</p>${backup}<button class="button danger" data-action="erase-guest">${icon('trash')}${L('Tout effacer de cet appareil','Erase everything on this device')}</button>`),
    example:()=>block(L('Tu regardes un carnet d’exemple','You’re looking at an example notebook'),`<p>${L('Ses séances sont inventées et rien n’est enregistré.','Its workouts are made up and nothing is saved.')}</p><div class="settings-buttons"><button class="button primary" data-action="start-guest">${L('Commencer mon carnet','Start my own notebook')}</button></div>`),
    account:()=>block(L('Tes séances suivent ton compte','Your workouts follow your account'),`<p>${L('Garde aussi une copie de ton carnet dans un fichier. En cas de conflit entre appareils, exporte tes changements avant de recharger.','Keep a copy of your notebook in a file too. If two devices disagree, export your changes before you reload.')}</p>${backup}<button class="button danger" data-action="delete-notebook">${icon('trash')}${L('Supprimer mon carnet en ligne','Delete my online notebook')}</button><p class="muted">${L('Ton adresse email reste enregistrée pour la connexion.','Your email address stays on file for signing in.')} <a href="./privacy.html">${L('La faire supprimer aussi','Have it deleted too')}</a></p>`)
  }[mode]();
  const install=block(L('Application mobile','On your phone'),`<p>${isNativeApp()?L('SÉRIE. utilise les commandes et les alertes de ton téléphone.','SÉRIE. uses your phone’s controls and alerts.'):standalone?L('SÉRIE. est installée sur cet appareil.','SÉRIE. is installed on this device.'):L('Ajoute SÉRIE. à ton écran d’accueil pour l’ouvrir en plein écran, même sans réseau.','Add SÉRIE. to your home screen to open it full screen, even offline.')}</p>${standalone?'':`<div class="settings-buttons"><button class="button secondary small" data-action="install-pwa">${icon('download')}${L('Installer l’application','Install the app')}</button></div><p class="muted">${L('Sur iPhone (Safari) : touche <strong>Partager</strong> puis <strong>Sur l’écran d’accueil</strong>.','On iPhone (Safari): tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.')}</p>`}`);
  const rest=block(L('Le temps de repos','Rest time'),`<label class="settings-field">${L('Durée par défaut','Default')} <input type="number" id="settings-rest" min="15" max="600" step="1" value="${state.settings.restSeconds}"> ${L('secondes','seconds')}</label><label class="settings-field"><input type="checkbox" id="settings-auto" ${state.settings.autoRest?'checked':''}>${L('Démarrer après chaque série faite','Start after every set')}</label><p>${L('Le repos choisi sur un exercice passe avant ce réglage.','A rest time set on an exercise overrides this one.')}</p><button class="text-button" data-action="rest-notifications">${L('Activer les alertes de repos','Turn on rest alerts')}</button>`);
  const key=mode==='example'?'':`<details class="settings-block settings-more"><summary>${L('Utiliser ma propre clé Gemini','Use my own Gemini key')}${icon('chevron')}</summary><p>${L('Facultatif. Avec ta clé API Google Gemini, tes scans ne comptent pas dans la limite commune du jour. La clé reste dans ce navigateur et passe par notre serveur à chaque scan, sans y être gardée.','Optional. With your own Google Gemini API key, your scans don’t count towards the shared daily limit. The key stays in this browser and goes through our server with each scan, without being kept there.')}</p><div class="scanner-key-row"><input type="password" id="settings-gemini-key" aria-label="${L('Clé API Gemini','Gemini API key')}" value="${esc(getStoredGeminiKey())}" autocomplete="off"><button class="button secondary small" data-action="save-gemini-key">${L('Enregistrer','Save')}</button></div></details>`;
  openModal(L('Réglages','Settings'),`<section class="settings-block settings-langue"><h3>${L('Langue','Language')}</h3>${languageSwitch()}</section>${notebook}${rest}${install}${key}${block(L('À propos','About'),`<p><a href="./privacy.html">${L('Tes données : ce qui est gardé, et où','Your data: what is kept, and where')}</a></p><p><button class="text-button" data-action="credits">${L('Sources et licences','Sources and licences')}</button></p>`)}`,undefined,'','settings');
}
function creditsModal(){openModal(L('Sources et licences','Sources and licences'),`<section class="settings-block"><h3>${L(`Images et catalogue (${catalog.length} exercices)`,`Photos and catalogue (${catalog.length} exercises)`)}</h3><p>${L('Photographies originales de','Original photos from')} <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener noreferrer">Free Exercise DB</a>${L(', qui publie sa collection sous The Unlicense. Les noms et étapes en français sont adaptés pour ce carnet.',', which publishes its collection under The Unlicense. English names and steps come from there too.')}</p><p><a href="./assets/media-credits.txt" target="_blank" rel="noopener">${L('Sources détaillées et licence des images','Detailed sources and image licence')}</a></p></section><section class="settings-block"><h3>${L('Vidéos','Videos')}</h3><p>${L('Le bouton « Vidéos sur YouTube » ouvre une recherche YouTube avec le nom de l’exercice. SÉRIE n’a pas choisi ces vidéos.','The “Videos on YouTube” button opens a YouTube search for the exercise. SÉRIE didn’t pick those videos.')}</p></section><section class="settings-block"><h3>${L('Typographie','Typeface')}</h3><p>${L('Archivo, intégrée localement sous SIL Open Font License.','Archivo, bundled under the SIL Open Font License.')} <a href="./assets/fonts/archivo-OFL.txt" target="_blank" rel="noopener">${L('Licence Archivo','Archivo licence')}</a>.</p></section>`,undefined,'LES SOURCES','credits');}
function download(text,name){const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
function exportBackup(){download(makeBackup(state),`serie-sauvegarde-${today()}.json`);toast(L('Ta sauvegarde est prête à être conservée.','Your backup is ready.'));}
function importPreview(incoming){
  pendingImport=incoming;openModal(L('Restaurer ce carnet ?','Restore this notebook?'),`<p class="confirm-copy">${L('Ce fichier remplacera ton carnet actuel. Tu peux d’abord en télécharger une copie.','This file will replace your current notebook. You can download a copy of it first.')}</p><div class="backup-preview"><span>${L(`<strong>${incoming.sessions.length}</strong> séances terminées`,`<strong>${incoming.sessions.length}</strong> finished workout${incoming.sessions.length===1?'':'s'}`)}</span><span>${incoming.draft?L('1 séance en cours','1 workout in progress'):L('Aucune séance en cours','No workout in progress')}</span></div>`,`<button class="button ghost" data-action="export">${icon('download')}${L('Sauvegarder l’actuel','Back up the current one')}</button><button class="button primary" data-action="confirm-import">${L('Restaurer ce fichier','Restore this file')}</button>`,'RESTAURER UNE SAUVEGARDE','import');
}
function restoreImport(){
  if(!pendingImport)return;const incoming=pendingImport;
  if(saveAccount(incoming)===false){toast(L('Enregistrement impossible. Ton carnet n’a pas changé.','Couldn’t save. Your notebook hasn’t changed.'));return;}
  state=incoming;syncCatalogWithCustom();editing=null;editingDirty=false;storageBlocked=false;rawRecovery=null;$('#storage-alert').hidden=true;closeModal();go('session');render();toast(L('Ton carnet a été restauré.','Your notebook is restored.'));
}
let timerAnnounced=null,timerDockSignature='';
function updateTimer(){
  const session=activeSession();
  if(session)document.querySelectorAll('[data-session-elapsed]').forEach(el=>el.textContent=timeFormat(sessionElapsed(session)));
  if(state.timer?.running&&remainingSeconds(state.timer)===0){
    if(timerAnnounced!==state.timer.endsAt){timerAnnounced=state.timer.endsAt;playRestCompleteFeedback();toast(L('Repos terminé. Prêt pour la prochaine série ?','Rest is over. Ready for the next set?'));}
    state.timer=pauseTimer(state.timer);persist();
  }
  const seconds=state.timer?remainingSeconds(state.timer):state.settings.restSeconds;
  const resume=!!state.draft&&view!=='session';
  const dock=!!state.timer;
  const signature=JSON.stringify([resume,view,dock,!!state.timer?.running,seconds===0,state.draft?.id,state.draft?.name]);
  if(signature!==timerDockSignature){
    timerDockSignature=signature;
    $('#timer-dock').innerHTML=resume||dock?`<aside class="workout-dock" aria-label="${L('Séance et repos','Workout and rest')}">
      ${resume?`<a class="resume-session" href="#session"><span><strong>${esc(shortName(state.draft.name))}</strong><small data-resume-elapsed>${timeFormat(sessionElapsed(state.draft))}</small></span><b>${L('Reprendre','Resume')}</b></a>`:''}
      ${dock?`<div class="timer-dock"><button class="text-button" data-action="timer-less" aria-label="${L('Retirer quinze secondes de repos','Take fifteen seconds off the rest')}">−15 s</button><button class="dock-countdown" data-action="timer-toggle" aria-label="${state.timer.running?L('Mettre le repos en pause','Pause the rest timer'):L('Reprendre le repos','Resume the rest timer')}"><span class="dock-title"><small>${seconds===0?L('Repos fini','Rest over'):state.timer.running?L('Repos','Rest'):L('En pause','Paused')}</small><strong data-dock-seconds>${timeFormat(seconds)}</strong></span>${icon(state.timer.running?'pause':'play')}</button><button class="text-button" data-action="timer-add" aria-label="${L('Ajouter quinze secondes de repos','Add fifteen seconds of rest')}">+15 s</button><button class="button primary small skip-rest" data-action="timer-stop">${L('Passer','Skip')}</button></div>`:''}
    </aside>`:'';
    document.body.classList.toggle('has-workout-dock',resume||dock);
  }
  updatePlaque();
  const dockValue=$('[data-dock-seconds]');if(dockValue)dockValue.textContent=timeFormat(seconds);
  const resumeElapsed=$('[data-resume-elapsed]');if(resumeElapsed&&state.draft)resumeElapsed.textContent=timeFormat(sessionElapsed(state.draft));

}
function timerAction(action){
  if(action==='timer-stop')state.timer=null;
  else if(action==='timer-toggle')state.timer=state.timer&&remainingSeconds(state.timer)>0?(state.timer.running?pauseTimer(state.timer):resumeTimer(state.timer)):startTimer(state.settings.restSeconds);
  else if(action==='timer-less'){const seconds=Math.max(0,remainingSeconds(state.timer)-15);state.timer=seconds?(state.timer?.running?startTimer(seconds):pauseTimer(startTimer(seconds))):null;}
  else if(action==='timer-add'){
    if(!state.timer||remainingSeconds(state.timer)===0)state.timer=startTimer((state.timer?0:state.settings.restSeconds)+15);
    else{state.timer.remainingMs=remainingSeconds(state.timer)*1000+15000;if(state.timer.running)state.timer.endsAt=Date.now()+state.timer.remainingMs;state.timer.durationMs=Math.max(state.timer.durationMs,state.timer.remainingMs);}
  }
  persist();updateTimer();
}

document.addEventListener('click',event=>{
  const route=event.target.closest('a[href^="#"]');
  if(route&&nav.some(n=>`#${n[0]}`===route.getAttribute('href'))){event.preventDefault();go(route.getAttribute('href').slice(1));return;}
  const button=event.target.closest('[data-action]');if(!button)return;
  const a=button.dataset.action,id=button.dataset.id;
  if(a.startsWith('timer-')){timerAction(a);return;}
  switch(a){
    case 'start':if(!state.draft)state.draft=newSession();persist();go('session');render();if(!state.draft.exercises.length)pickerModal();break;
    case 'progress-pick':progressId=id;render();window.scrollTo?.({top:0,behavior:'instant'});document.querySelector(`[data-action="progress-pick"][data-id="${id}"]`)?.focus?.({preventScroll:true});break;
    case 'routine-detail':routineDetail(button.dataset.program,button.dataset.routine);break;
    case 'start-routine':startRoutineWorkout(button.dataset.program,button.dataset.routine);break;
    case 'program-options':programOptions(id);break;
    case 'activate-program':state.activeProgramId=id;persist();closeModal();render();toast(L('Programme activé. Tu peux lancer tes séances en un clic.','Program on. Start a workout whenever you’re ready.'));break;
    case 'deactivate-program':delete state.activeProgramId;persist();closeModal();render();toast(L('Programme désactivé.','Program off.'));break;
    case 'new-program':openProgramBuilder(null,false);break;
    case 'customize-program':openProgramBuilder(allPrograms().find(p=>p.id===id),true);break;
    case 'edit-program':openProgramBuilder(allPrograms().find(p=>p.id===id),false);break;
    case 'delete-program':{
      const target=state.programs?.find(p=>p.id===id);if(!target)break;
      confirm(L('Supprimer ce programme ?','Delete this program?'),L(`Le programme « ${target.name} » sera supprimé. Tes séances passées restent dans ton historique.`,`“${tr(target.name)}” will be deleted. Your past workouts stay in your history.`),()=>{
        state.programs=(state.programs||[]).filter(p=>p.id!==id);
        if(state.activeProgramId===id)delete state.activeProgramId;
        persist();render();toast(L('Programme supprimé.','Program deleted.'));
      },L('Supprimer','Delete'));
      break;
    }
    case 'prog-select-routine':progRoutineIndex=Number(button.dataset.index)||0;$('#prog-builder-root').innerHTML=progBuilderBodyMarkup();break;
    case 'prog-add-routine':if(!progDraft)break;progDraft.routines.push({id:'rt-'+uid(),name:`${L('Séance','Workout')} ${progDraft.routines.length+1}`,exercises:[]});progRoutineIndex=progDraft.routines.length-1;$('#prog-builder-root').innerHTML=progBuilderBodyMarkup();break;
    case 'prog-remove-routine':if(!progDraft||progDraft.routines.length<=1)break;progDraft.routines.splice(Number(button.dataset.index),1);progRoutineIndex=Math.max(0,progRoutineIndex-1);$('#prog-builder-root').innerHTML=progBuilderBodyMarkup();break;
    case 'prog-toggle-exercise':{
      const r=progDraft?.routines[progRoutineIndex];if(!r)break;
      const existingIdx=r.exercises.findIndex(e=>e.exerciseId===id);
      if(existingIdx>=0)r.exercises.splice(existingIdx,1);
      else r.exercises.push({exerciseId:id,setsCount:3});
      $('#prog-builder-root').innerHTML=progBuilderBodyMarkup();
      break;
    }
    case 'prog-remove-exercise':{
      const r=progDraft?.routines[progRoutineIndex];if(!r)break;
      r.exercises.splice(Number(button.dataset.index),1);
      $('#prog-builder-root').innerHTML=progBuilderBodyMarkup();
      break;
    }
    case 'prog-sets-delta':{
      const r=progDraft?.routines[progRoutineIndex];if(!r)break;
      const item=r.exercises[Number(button.dataset.index)];if(!item)break;
      item.setsCount=Math.max(1,Math.min(15,item.setsCount+Number(button.dataset.delta)));
      $('#prog-builder-root').innerHTML=progBuilderBodyMarkup();
      break;
    }
    case 'prog-picker-group':progPickerFilters.group=button.dataset.group;$('#prog-picker-container').innerHTML=progBuilderPickerMarkup();break;
    case 'prog-picker-scope':progPickerFilters.scope=button.dataset.scope;$('#prog-picker-container').innerHTML=progBuilderPickerMarkup();break;
    case 'prog-set-visibility':{
      if(!progDraft)break;
      progDraft.visibility=button.dataset.visibility==='shared'?'shared':'private';
      hapticTap(10);
      $('#prog-builder-root').innerHTML=progBuilderBodyMarkup();
      break;
    }
    case 'session-set-visibility':{
      const s=activeSession();if(!s)break;
      s.visibility=button.dataset.visibility==='shared'?'shared':'private';
      hapticTap(10);
      changed();
      sessionDetails();
      render();
      break;
    }
    case 'share-program':{
      const target=allPrograms().find(p=>p.id===id);if(!target)break;
      if(!target.builtin && target.visibility!=='shared'){
        target.visibility='shared';
        const custom=(state.programs||[]).find(p=>p.id===id);
        if(custom)custom.visibility='shared';
        persist();
        render();
      }
      openShareModal('program',target);
      break;
    }
    case 'share-current-session':{
      const s=activeSession();if(!s)break;
      if(!s.exercises.length){toast(L('Ajoute au moins un exercice à ta séance avant de la partager.','Add at least one exercise to your workout before you share it.'));break;}
      s.visibility='shared';
      changed();
      render();
      openShareModal('session',s);
      break;
    }
    case 'share-session':{
      const s=state.sessions.find(v=>v.id===id);if(!s)break;
      s.visibility='shared';
      persist();
      render();
      openShareModal('session',s);
      break;
    }
    case 'toggle-share-visibility':{
      if(!activeShareContext)break;
      const nextVis=button.dataset.visibility==='shared'?'shared':'private';
      const {type,item}=activeShareContext;
      item.visibility=nextVis;
      if(type==='program'){
        const custom=(state.programs||[]).find(p=>p.id===item.id);
        if(custom)custom.visibility=nextVis;
      }
      hapticTap(10);
      persist();
      render();
      openShareModal(type,item);
      toast(nextVis==='shared'?L('Partage activé : toute personne ayant le code peut l’utiliser.','Sharing is on. Anyone with the code can use it.'):L('Repassé en mode privé.','Private again.'));
      break;
    }
    case 'copy-share-code':{
      if(!activeShareContext?.code)break;
      hapticTap(12);
      navigator.clipboard?.writeText(activeShareContext.code).then(()=>toast(L('Code de partage copié ! Envoie-le à tes amis.','Share code copied.'))).catch(()=>{
        const input=$('#share-code-output');if(input){input.focus();input.select();}
        toast(L('Sélectionne et copie le code affiché.','Select and copy the code shown.'));
      });
      break;
    }
    case 'copy-share-link':{
      if(!activeShareContext?.link)break;
      hapticTap(12);
      navigator.clipboard?.writeText(activeShareContext.link).then(()=>toast(L('Lien direct copié !','Direct link copied.'))).catch(()=>toast(L('Impossible de copier automatiquement.','Couldn’t copy it automatically.')));
      break;
    }
    case 'native-share':{
      if(!activeShareContext)break;
      const {type,item,code,link}=activeShareContext;
      const shareTitle=`SÉRIE. — ${tr(item.name)}`;
      const shareText=type==='program'
        ? L(`Tiens mon programme « ${item.name} » sur SÉRIE. ! Entre le code ${code} ou ouvre directement ce lien :`,`Here’s my program “${tr(item.name)}” on SÉRIE. Enter the code ${code} or open this link:`)
        : L(`Tiens ma séance « ${item.name} » sur SÉRIE. ! Entre le code ${code} ou ouvre directement ce lien :`,`Here’s my workout “${tr(item.name)}” on SÉRIE. Enter the code ${code} or open this link:`);
      if(navigator.share){
        navigator.share({title:shareTitle,text:shareText,url:link}).catch(()=>{});
      }else{
        navigator.clipboard?.writeText(`${shareText} ${link}`).then(()=>toast(L('Lien et code copiés dans le presse-papiers !','Link and code copied.'))).catch(()=>{});
      }
      break;
    }
    case 'open-import-code':openImportCodeModal();break;
    case 'paste-share-code':{
      navigator.clipboard?.readText().then(text=>{
        const input=$('#import-share-code-input');
        if(input&&text){input.value=text.trim();toast(L('Code collé depuis le presse-papiers.','Code pasted.'));}
      }).catch(()=>toast(L('Colle directement le code dans le champ texte.','Paste the code into the text box.')));
      break;
    }
    case 'decode-share-code':{
      const raw=$('#import-share-code-input')?.value||'';
      const errEl=$('#import-share-error');
      try{
        const decoded=decodeShareCode(raw,baseCatalog.map(e=>e.id));
        openSharedPreviewModal(decoded);
      }catch(err){
        if(errEl){errEl.hidden=false;errEl.textContent=L(err.message||'Code de partage invalide.','This share code isn’t valid.');}
        else toast(L(err.message||'Code de partage invalide.','This share code isn’t valid.'));
      }
      break;
    }
    case 'confirm-import-shared':{
      if(!pendingSharedItem||pendingSharedItem.type!=='program')break;
      const validIds=new Set(catalog.map(e=>e.id));
      const validated=validateProgram(pendingSharedItem.program,validIds);
      if(!Array.isArray(state.programs))state.programs=[];
      state.programs.unshift(validated);
      state.activeProgramId=validated.id;
      pendingSharedItem=null;
      hapticTap(15);
      persist();
      closeModal();
      go('programs');
      render();
      toast(L(`Programme « ${validated.name} » ajouté et activé !`,`“${tr(validated.name)}” is added and active.`));
      break;
    }
    case 'start-shared-session':{
      if(!pendingSharedItem||pendingSharedItem.type!=='session')break;
      const incomingSession=structuredClone(pendingSharedItem.session);
      const launch=()=>{
        state.draft=incomingSession;
        state.timer=null;
        pendingSharedItem=null;
        hapticTap(15);
        persist();
        closeModal();
        go('session');
        render();
        toast(L(`Séance partagée « ${incomingSession.name} » prête !`,`Shared workout “${tr(incomingSession.name)}” is ready.`));
      };
      if(state.draft&&state.draft.exercises.length){
        confirm(L('Remplacer la séance en cours ?','Replace your current workout?'),L(`Ta séance en cours sera remplacée par la séance partagée « ${incomingSession.name} ».`,`Your current workout will be replaced by the shared workout “${tr(incomingSession.name)}”.`),launch,L('Lancer cette séance','Start this workout'));
      }else launch();
      break;
    }
    case 'save-shared-session-as-program':{
      if(!pendingSharedItem||pendingSharedItem.type!=='session')break;
      const s=pendingSharedItem.session;
      const validIds=new Set(catalog.map(e=>e.id));
      const asProg=validateProgram({
        id:'prog-'+uid(),
        name:s.name,
        frequency:'Séance partagée',
        level:'Partagé',
        description:s.notes||'Séance importée via code de partage.',
        visibility:'shared',
        routines:[{
          id:'rt-'+uid(),
          name:s.name,
          exercises:s.exercises.map(e=>({exerciseId:e.exerciseId,setsCount:Math.max(1,Math.min(20,e.sets.length||3))}))
        }]
      },validIds);
      if(!Array.isArray(state.programs))state.programs=[];
      state.programs.unshift(asProg);
      state.activeProgramId=asProg.id;
      pendingSharedItem=null;
      hapticTap(15);
      persist();
      closeModal();
      go('programs');
      render();
      toast(L(`Séance « ${asProg.name} » enregistrée dans tes programmes !`,`“${tr(asProg.name)}” is saved in your programs.`));
      break;
    }
    case 'save-program':saveProgramDraft();break;
    case 'exercise':exerciseModal(id,false);break;
    case 'pose-coach':openPoseCoachModal(id,button.dataset.entry||null,null);break;
    case 'pose-start':launchPoseCoachStream();break;
    case 'pose-stop':stopPoseCoach();updatePoseCoachStatus('stopped',L('Suivi arrêté. Les répétitions détectées sont conservées.','Tracking stopped. The reps it counted are kept.'));break;
    case 'pose-flip-camera':{
      const running=['loading','running','paused','ended'].includes(poseCoachState.status);
      stopPoseCoach();poseCoachState.facingMode=poseCoachState.facingMode==='user'?'environment':'user';poseCoachState.videoFile=null;
      openPoseCoachModal(poseCoachState.exerciseId,poseCoachState.entryId);
      if(running)launchPoseCoachStream();
      break;
    }
    case 'pose-upload-video':$('#pose-video-file').value='';$('#pose-video-file').click();break;
    case 'pose-toggle-voice':poseCoachState.voiceEnabled=!poseCoachState.voiceEnabled;setPoseCoachVoice(poseCoachState.voiceEnabled);button.textContent=poseCoachState.voiceEnabled?L('Voix activée','Voice on'):L('Voix désactivée','Voice off');button.setAttribute('aria-pressed',String(poseCoachState.voiceEnabled));break;
    case 'pose-reset':resetPoseCoachCounter();updatePoseCoachHud({reps:0,detected:false,angle:null,romPercent:null,phase:'waiting',status:'neutral',feedback:L('Compteur remis à zéro. Reprends la position de départ.','Counter reset. Go back to the start position.'),checks:[]});break;
    case 'pose-save-set':savePoseCoachRepsToSet();break;
    case 'scanner-exercise-detail':exerciseModal(id,true);break;
    case 'back-to-scanner':returnToScanner=false;renderScannerModal();break;
    case 'quick-add':addExercise(id,false);break;
    case 'pick':if(pendingExercises.has(id))pendingExercises.delete(id);else pendingExercises.add(id);refreshCatalog(true);updatePickerSelection();break;
    case 'unpick':pendingExercises.delete(id);refreshCatalog(true);updatePickerSelection();break;
    case 'picker-add':for(const selectedId of pendingExercises)addExercise(selectedId,false);pendingExercises.clear();closeModal();go('session');render();break;
    case 'rest-notifications':enableRestNotifications(state.timer).then(toast);break;
    case 'exercise-options':exerciseOptions(button.dataset.entry);break;
    case 'exercise-history':exerciseHistory(button.dataset.entry);break;
    case 'exercise-rest':exerciseRestModal(button.dataset.entry);break;
    case 'start-exercise-rest':{const entry=getEntry(button.dataset.entry);if(!entry||editing)break;state.timer=startTimer(exerciseRestSeconds(entry.exerciseId,state.settings)||state.settings.restSeconds);persist();closeModal();updateTimer();break;}
    case 'set-exercise-rest':setExerciseRest(button.dataset.entry,button.dataset.seconds);break;
    case 'move-exercise':moveExercise(button.dataset.entry,Number(button.dataset.direction));break;
    case 'fold-exercise':{
      const entry=getEntry(button.dataset.entry);if(!entry)break;
      if(!collapsedExercises.has(entry.id)&&!validateVisibleFields())break;
      if(collapsedExercises.has(entry.id))collapsedExercises.delete(entry.id);else if(entry.sets.every(s=>s.completed))collapsedExercises.add(entry.id);
      hideQuickStepper();syncExercisePresentation(entry);hapticTap(10);
      document.querySelector(`[data-workout-entry="${entry.id}"]`)?.scrollIntoView({block:'start',behavior:'instant'});break;
    }
    case 'manage-sets':{closeModal();revealExercise(button.dataset.entry);const card=document.querySelector(`[data-workout-entry="${button.dataset.entry}"]`);card?.classList.toggle('manage-sets');card?.scrollIntoView({block:'center'});break;}
    case 'scanner-add-exercise':addExercise(id,true);break;
    case 'picker':pickerModal();break;
    case 'scanner':scannerModal(false);break;
    case 'scanner-reset':scannerModal(true);break;
    case 'scanner-example':openScannerExample(id);break;
    case 'scanner-finish':closeModal();go('session');render();break;
    case 'trigger-camera':$('#camera-file').value='';$('#camera-file').click();break;
    case 'trigger-gallery':$('#gallery-file').value='';$('#gallery-file').click();break;
    case 'scanner-retry':if(scannerState.imageDataUrl)analyzeMachinePhoto(scannerState.imageDataUrl,scannerState.mimeType);break;
    case 'language':setLanguage(button.dataset.language);break;
    case 'start-guest':startMode('guest');break;
    case 'start-example':startMode('example');break;
    case 'leave-mode':leaveMode();break;
    case 'reload':location.reload();break;
    case 'delete-notebook':confirm(L('Supprimer ton carnet en ligne ?','Delete your online notebook?'),L('Tes séances, tes programmes et tes réglages seront supprimés de ton compte et de cet appareil, puis tu seras déconnecté. Il n’en restera pas de copie, sauf si tu as exporté une sauvegarde.','Your workouts, programs and settings will be deleted from your account and from this device, then you’ll be signed out. No copy will be left unless you exported a backup.'),()=>deleteOnlineNotebook().catch(()=>toast(L('Suppression impossible. Ton carnet n’a pas changé. Vérifie ta connexion, puis réessaie.','Couldn’t delete it. Your notebook hasn’t changed. Check your connection, then try again.'))),L('Supprimer mon carnet','Delete my notebook'));break;
    case 'erase-guest':confirm(L('Tout effacer ?','Erase everything?'),L('Tes séances, tes programmes et tes réglages seront supprimés de cet appareil. Il n’en existe pas d’autre copie, sauf si tu as exporté une sauvegarde.','Your workouts, programs and settings will be deleted from this device. There is no other copy unless you exported a backup.'),eraseGuest,L('Tout effacer','Erase everything'));break;
    case 'save-gemini-key':{
      const keyInput=$('#settings-gemini-key');
      setStoredGeminiKey(keyInput?.value||'');
      toast(keyInput?.value?.trim()?L('Clé API Gemini enregistrée sur cet appareil.','Gemini API key saved on this device.'):L('Clé API Gemini retirée.','Gemini API key removed.'));
      break;
    }
    case 'close-modal':closeModal();break;
    case 'gym-selector':openGymSelectorModal();break;
    case 'select-gym':{
      const gymId=button.dataset.gym||'';
      if(gymId){
        state.gymProfile=gymId;
        filters.scope='gym';
        pickerFilters.scope='gym';
      }else{
        delete state.gymProfile;
        filters.scope='essential';
        pickerFilters.scope='essential';
      }
      hapticTap(12);
      persist();
      closeModal();
      render();
      const chosen=getGymProfile(gymId);
      toast(chosen?L(`Lieu activé : ${chosen.name}. Tes programmes et machines sont adaptés !`,`${tr(chosen.name)} selected. Your programs and machines now match it.`):L('Affichage standard toutes salles activé.','Showing programs for any gym.'));
      if(!isStandaloneMode()&&!hasSeenPwaOnboarding()){
        setTimeout(()=>{if(!modalKind&&!isStandaloneMode()&&!hasSeenPwaOnboarding())openPwaInstallModal(false);},500);
      }
      break;
    }
    case 'dismiss-pwa-prompt':markPwaOnboardingSeen();closeModal();break;
    case 'install-pwa':triggerPwaInstall();break;
    case 'settings':settingsModal();break;
    case 'credits':creditsModal();break;
    case 'export':exportBackup();break;
    case 'recover-raw':if(rawRecovery)download(rawRecovery,`serie-original-${today()}.json`);break;
    case 'import':$('#import-file').value='';$('#import-file').click();break;
    case 'confirm-import':restoreImport();break;
    case 'confirm':{const fn=confirmAction;closeModal();fn?.();break;}
    case 'session-details':sessionDetails();break;
    case 'session-outline':sessionOutline();break;
    case 'jump-exercise':jumpToExercise(button.dataset.entry);break;
    case 'toggle-filters':{const panel=$('#'+button.dataset.prefix+'-filters');panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));break;}
    case 'clear-search':case 'reset-search':{
      const prefix=button.dataset.prefix,f=prefix==='picker'?pickerFilters:filters;
      f.search='';f.limit=60;
      if(a==='reset-search'){f.group=L('Tous','All');f.equipment=L('Tous','All');f.scope='all';$('#'+prefix+'-equipment').value=L('Tous','All');}
      const input=$('#'+prefix+'-search');input.value='';refreshCatalog(prefix==='picker',true);input.focus();break;
    }
    case 'catalog-group':case 'picker-group':{const picker=a==='picker-group',f=picker?pickerFilters:filters;f.group=button.dataset.group;f.limit=60;refreshCatalog(picker,true);break;}
    case 'catalog-scope':case 'picker-scope':{const picker=a==='picker-scope',f=picker?pickerFilters:filters;f.scope=button.dataset.scope;f.search='';f.limit=60;$('#'+(picker?'picker':'catalog')+'-search').value='';refreshCatalog(picker,true);break;}
    case 'catalog-more':filters.limit+=60;$('#catalog-results').innerHTML=catalogResults();break;
    case 'picker-more':pickerFilters.limit+=60;$('#picker-results').innerHTML=pickerResults();break;
    case 'add-set':{hapticTap(10);const entry=getEntry(id);if(entry.sets.length>=100){toast(L('Cette séance contient déjà 100 séries pour cet exercice.','This workout already has 100 sets of this exercise.'));break;}const last=entry.sets.at(-1);entry.sets.push({...newSet(byId.get(entry.exerciseId).weightMode),weight:last.weight,reps:last.reps});collapsedExercises.delete(id);changed();render();break;}
    case 'copy-prev-set':copyPreviousSet(button.dataset.entry,button.dataset.set,Number(button.dataset.weight),Number(button.dataset.reps));break;
    case 'quick-step':applyQuickDelta(Number(button.dataset.delta));break;
    case 'quick-next-field':{
      if(!activeSetInput)break;
      const row=activeSetInput.closest('.set-row');
      const repsInput=row?.querySelector('[data-field="reps"]');
      if(repsInput){repsInput.focus();repsInput.select?.();}
      break;
    }
    case 'quick-validate-set':{
      if(!activeSetInput)break;
      const entryId=activeSetInput.dataset.entry,setId=activeSetInput.dataset.set;
      const entry=getEntry(entryId),s=entry?.sets.find(v=>v.id===setId);
      if(s&&!s.completed)toggleSet(entryId,setId);
      else if(s?.completed)hapticTap(10);
      if(s&&!s.completed)break;
      const current=activeSetInput;const fields=[...document.querySelectorAll('[data-set][data-field="weight"]')].filter(el=>!el.closest('[hidden]'));const next=fields[fields.findIndex(el=>el.dataset.set===setId)+1];
      current.blur();hideQuickStepper();if(next){next.focus();next.select();}
      break;
    }
    case 'plaque-step':case 'plaque-valider':{
      const target=activeSession()&&plaqueTarget(activeSession());if(!target)break;
      if(a==='plaque-step')adjustSet(target.entry,target.set,button.dataset.field,Number(button.dataset.delta));
      else toggleSet(target.entry.id,target.set.id);
      break;
    }
    case 'complete-set':toggleSet(button.dataset.entry,button.dataset.set);break;
    case 'remove-set':{const entry=getEntry(button.dataset.entry),s=entry?.sets.find(s=>s.id===button.dataset.set);if(!s)return;const remove=()=>{offerUndo(entry,s);if(entry.sets.length===1)activeSession().exercises=activeSession().exercises.filter(e=>e.id!==entry.id);else entry.sets=entry.sets.filter(v=>v.id!==s.id);changed();render();};if(s.completed)confirm(L('Supprimer cette série ?','Delete this set?'),L('Cette série réalisée sera retirée de la séance.','This finished set will be removed from the workout.'),remove,L('Supprimer la série','Delete set'));else remove();break;}
    case 'remove-exercise':{const entry=getEntry(id);confirm(L('Retirer cet exercice ?','Remove this exercise?'),L(`Les ${entry.sets.length} séries de cet exercice seront retirées de la séance.`,`This exercise and its sets (${entry.sets.length}) will be removed from the workout.`),()=>{offerUndo(entry);activeSession().exercises=activeSession().exercises.filter(e=>e.id!==id);changed();render();},L('Retirer l’exercice','Remove exercise'));break;}
    case 'finish':case 'save-edit':finishSession();break;
    case 'discard':confirm(L('Abandonner cette séance ?','Discard this workout?'),L('La séance en cours sera supprimée. Les séances terminées restent dans ton historique.','Your current workout will be deleted. Finished workouts stay in your history.'),()=>{state.draft=null;state.timer=null;persist();render();},L('Abandonner la séance','Discard workout'));break;
    case 'history-detail':historyModal(id);break;
    case 'delete-session':confirm(L('Supprimer cette séance ?','Delete this workout?'), L('Cette séance sera retirée de ton historique et de tes statistiques.','This workout will be removed from your history and stats.'),()=>{state.sessions=state.sessions.filter(s=>s.id!==id);persist();render();toast(L('La séance a été supprimée.','Workout deleted.'));},L('Supprimer la séance','Delete workout'));break;
    case 'edit-session':editing=structuredClone(state.sessions.find(s=>s.id===id));editingDirty=false;closeModal();go('session');render();break;
    case 'cancel-edit':{const cancel=()=>{editing=null;editingDirty=false;go('history');render();};if(editingDirty)confirm(L('Annuler les modifications ?','Discard your changes?'),L('La séance conservera ses valeurs précédentes.','The workout keeps its previous values.'),cancel,L('Annuler les modifications','Discard changes'));else cancel();break;}
    case 'repeat-session':{const source=state.sessions.find(s=>s.id===id);const repeat=()=>{state.draft=duplicateSession(source);state.timer=null;persist();go('session');render();toast(L('Nouvelle séance prête. Les séries restent à réaliser.','New workout ready. No sets done yet.'));};if(state.draft)confirm(L('Remplacer la séance en cours ?','Replace your current workout?'),L('Tu as une séance en cours. Elle sera remplacée par une copie de cette séance.','You have a workout in progress. It will be replaced by a copy of this one.'),repeat,L('Remplacer la séance','Replace workout'));else{closeModal();repeat();}break;}
  }
});
document.addEventListener('input',event=>{
  const el=event.target;
  if(el.id==='catalog-search'){filters.search=el.value;filters.limit=60;refreshCatalog(false,true);return;}
  if(el.id==='picker-search'){pickerFilters.search=el.value;pickerFilters.limit=60;refreshCatalog(true,true);return;}
  if(el.id==='prog-picker-search'){progPickerFilters.search=el.value;$('#prog-picker-container').innerHTML=progBuilderPickerMarkup();const input=$('#prog-picker-search');if(input){input.focus();input.setSelectionRange(input.value.length,input.value.length);}return;}
  if(el.id==='prog-name-input'&&progDraft){progDraft.name=el.value;return;}
  if(el.id==='prog-freq-input'&&progDraft){progDraft.frequency=el.value;return;}
  if(el.id==='prog-desc-input'&&progDraft){progDraft.description=el.value;return;}
  if(el.id==='prog-routine-name-input'&&progDraft){
    const r=progDraft.routines[progRoutineIndex];if(r){r.name=el.value;const tab=document.querySelector(`[data-action="prog-select-routine"][data-index="${progRoutineIndex}"] strong`);if(tab)tab.textContent=el.value;}
    return;
  }
  if(el.id==='session-name'){activeSession().name=el.value;const title=$('#workout-session-name');if(title)title.textContent=el.value||L('Ma séance','My workout');changed();return;}
  if(el.id==='session-notes'){activeSession().notes=el.value;changed();return;}
  if(el.dataset.set){
    const entry=getEntry(el.dataset.entry),s=entry?.sets.find(s=>s.id===el.dataset.set),n=numberValue(el.value);if(!s)return;
    const invalid=el.value.trim()!==''&&(n===null||n<0||el.dataset.field==='reps'&&!Number.isInteger(n));
    el.setAttribute('aria-invalid',invalid);el.setCustomValidity(invalid?L('Utilise un nombre positif, entier pour les répétitions.','Use a positive number, whole for reps.'):'');if(invalid)return;
    if(el.dataset.field==='weight')rememberPlanned(s);
    s[el.dataset.field]=n;
    if(s.completed&&!validSet(s)){s.completed=false;const row=el.closest('.set-row');row.classList.remove('completed');row.querySelector('.complete-set').setAttribute('aria-pressed','false');}
    changed();
  }
});
document.addEventListener('change',async event=>{
  const el=event.target;
  if(el.id==='catalog-equipment'){filters.equipment=el.value;filters.limit=60;refreshCatalog(false,true);}
  if(el.id==='picker-equipment'){pickerFilters.equipment=el.value;pickerFilters.limit=60;refreshCatalog(true,true);}
  if(el.id==='progress-exercise'){progressId=el.value;render();}
  if(el.id==='session-date'){
    if(el.value&&el.validity.valid){activeSession().date=el.value;const date=$('#workout-session-date');if(date)date.textContent=formatDate(el.value,{weekday:'short',day:'numeric',month:'short'});changed();}else{el.value=activeSession().date;toast(L('Choisis une date valide.','Choose a valid date.'));}
  }
  if(el.id==='settings-auto'){state.settings.autoRest=el.checked;persist();}
  if(el.id==='settings-rest'){
    const n=Number(el.value);if(Number.isInteger(n)&&n>=15&&n<=600){state.settings.restSeconds=n;persist();updateTimer();}else{el.value=state.settings.restSeconds;toast(L('Choisis une durée de 15 à 600 secondes.','Choose between 15 and 600 seconds.'));}
  }
  if(el.id==='import-file'&&el.files[0]){
    try{if(el.files[0].size>20*1024*1024)throw new Error('Le fichier est trop volumineux (20 Mo maximum).');const incoming=parseBackup(await el.files[0].text(),catalog.map(ex=>ex.id));importPreview(incoming);}catch(error){toast(L(error.message,'This file can’t be restored. Choose a SÉRIE backup under 20 MB.'));}
  }
  if((el.id==='camera-file'||el.id==='gallery-file')&&el.files[0]){
    try{
      const { dataUrl, mimeType } = await compressImageFile(el.files[0]);
      await analyzeMachinePhoto(dataUrl, mimeType);
    }catch(error){
      toast(L('Impossible de lire cette photo. Essaie avec une autre.','This photo can’t be read. Try another one.'));
    }
  }
  if(el.id==='pose-video-file'&&el.files[0]&&modalKind==='pose-coach'){
    openPoseCoachModal(poseCoachState.exerciseId,poseCoachState.entryId,el.files[0]);
  }
});
$('#modal').addEventListener('cancel',event=>{event.preventDefault();closeModal();});
$('#modal').addEventListener('click',event=>{if(event.target===$('#modal')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeModal();}});

document.addEventListener('mousedown',event=>{
  if(event.target.closest('#quick-stepper button')&&activeSetInput)event.preventDefault();
});

// Auto-select & Quick Stepper on workout set inputs
document.addEventListener('focusin',event=>{
  const el=event.target;
  if(el?.matches?.('input[data-set]')){
    setTimeout(()=>{try{el.select?.();}catch{}},20);
    showQuickStepper(el);
  }
});
document.addEventListener('focusout',event=>{
  if(event.target?.matches?.('input[data-set]')){
    setTimeout(()=>{
      const active=document.activeElement;
      if(!active?.matches?.('input[data-set]') && !active?.closest?.('#quick-stepper'))hideQuickStepper();
    },150);
  }
});

// Pull-down to dismiss Bottom Sheet modal + Horizontal swipe between main tabs
let sheetDrag={active:false,startY:0,dy:0};
$('#modal').addEventListener('touchstart',event=>{
  const t=event.touches?.[0];if(!t)return;
  const inHeader=!!event.target.closest('.modal-header');
  if(inHeader && !event.target.closest('button,input')){
    sheetDrag={active:true,startY:t.clientY,dy:0,inHeader};
  }else{
    sheetDrag.active=false;
  }
},{passive:true});
$('#modal').addEventListener('touchmove',event=>{
  if(!sheetDrag.active)return;
  const t=event.touches?.[0];if(!t)return;
  const dy=t.clientY-sheetDrag.startY;
  if(dy>0&&(sheetDrag.inHeader||$('#modal').scrollTop<=0)){
    sheetDrag.dy=dy;
    $('#modal').style.transform=`translateY(${Math.min(dy*0.75,260)}px)`;
    $('#modal').style.transition='none';
  }else if(dy<0){
    sheetDrag.active=false;
    $('#modal').style.transform='';
  }
},{passive:true});
$('#modal').addEventListener('touchend',()=>{
  if(!sheetDrag.active)return;
  const dy=sheetDrag.dy;
  sheetDrag.active=false;
  $('#modal').style.transition='transform .2s ease';
  $('#modal').style.transform='';
  if(dy>85){hapticTap(10);closeModal();}
},{passive:true});

const tabScrollPositions=new Map();
window.addEventListener('hashchange',()=>{
  if(!appConnected)return;
  const next=location.hash.slice(1),target=nav.some(n=>n[0]===next)?next:'session';
  if(editingDirty&&target!=='session'){history.replaceState(null,'','#session');confirm(L('Quitter la modification ?','Stop editing?'),L('Les changements de cette séance ne sont pas enregistrés.','Your changes to this workout aren’t saved.'),()=>{editing=null;editingDirty=false;go(target);},L('Quitter sans enregistrer','Leave without saving'));return;}
  tabScrollPositions.set(view,window.scrollY);view=target;if(view!=='session')editing=null;render();window.scrollTo({top:tabScrollPositions.get(view)||0,behavior:'instant'});$('#main').focus({preventScroll:true});
});
window.addEventListener('beforeunload',event=>{if(editingDirty||!$('#storage-alert').hidden){event.preventDefault();event.returnValue='';}});
window.addEventListener('resize',()=>updateTimer());
window.matchMedia?.('(min-width:700px)').addEventListener?.('change',()=>{if(appConnected&&view==='progress')render();});
function handleMobileBack(){
  const focused=document.activeElement;
  if(focused?.matches('input,textarea,select')){focused.blur();hideQuickStepper();return true;}
  if(modalKind){closeModal();return true;}
  if(editing){confirm(L('Quitter la modification ?','Stop editing?'),L('Les changements non enregistrés seront annulés.','Unsaved changes will be lost.'),()=>{editing=null;editingDirty=false;go('history');},L('Quitter','Leave'));return true;}
  if(view!=='session'){go('session');return true;}
  return false;
}
async function init(){
  try{
    if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(()=>{});}
    const [response,english]=await Promise.all([fetch('./data/exercises.json'),lang==='en'?fetch('./data/exercises-en.json').then(r=>r.ok?r.json():null).catch(()=>null):null]);
    if(!response.ok)throw new Error('Catalogue indisponible');baseCatalog=localizeCatalog(await response.json(),english);if(!Array.isArray(baseCatalog)||baseCatalog.length<30)throw new Error('Catalogue incomplet');
    catalog=[...baseCatalog];byId=new Map(catalog.map(ex=>[ex.id,ex]));
    state=await connectAccount(catalog.map(ex=>ex.id));
    appConnected=true;
    rawRecovery=guestRecovery();
    if(rawRecovery)showStorageError(L('Ton ancien carnet n’a pas pu être lu. Il est gardé à part et tu repars sur un carnet vide.','Your previous notebook couldn’t be read. It’s kept aside and you’re starting with an empty one.'));
    installMobileLifecycle({onBack:handleMobileBack,onResume:()=>{updateTimer();syncWakeLock();}}).catch(()=>{});
    syncCatalogWithCustom();
    if(state.gymProfile){filters.scope='gym';pickerFilters.scope='gym';}
    const route=location.hash.slice(1);view=nav.some(n=>n[0]===route)?route:'session';render();
    setInterval(updateTimer,500);
    const sharedParam=new URLSearchParams(window.location.search||'').get('share');
    if(sharedParam){
      try{
        const decoded=decodeShareCode(sharedParam,baseCatalog.map(e=>e.id));
        history.replaceState?.(null,'',window.location.pathname+(window.location.hash||''));
        setTimeout(()=>openSharedPreviewModal(decoded),250);
      }catch(err){
        toast(L(err.message||'Lien de partage invalide.','This share link isn’t valid.'));
      }
    }else if(!state.gymProfile&&accountMode()==='account'){
      setTimeout(()=>{if(!modalKind&&!state.gymProfile)openGymSelectorModal();},450);
    }else if(!isStandaloneMode()&&!hasSeenPwaOnboarding()){
      setTimeout(()=>{if(!modalKind&&!isStandaloneMode()&&!hasSeenPwaOnboarding())openPwaInstallModal(false);},700);
    }
  }catch(error){$('#main').innerHTML=`<section class="empty-large panel"><h1>${L('Le carnet n’a pas pu s’ouvrir.','Your notebook couldn’t open.')}</h1><p>${L('Vérifie ta connexion puis actualise la page. Tes séances restent dans ce navigateur.','Check your connection, then reload the page. Your workouts are still in this browser.')}</p><button class="button primary" data-action="reload">${L('Réessayer','Try again')}</button></section>`;console.error(error);}
}
translatePage();
init();

function adaptKeyboard(){
  const viewport=window.visualViewport;
  const typing=!!document.activeElement?.matches('input,textarea');
  document.body.classList.toggle('keyboard-open',typing);
  const inset=viewport?Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop):0;
  document.documentElement.style.setProperty('--keyboard-inset',`${inset}px`);
  if(typing)requestAnimationFrame(()=>{
    const input=document.activeElement,rect=input?.getBoundingClientRect();if(!rect)return;
    const top=(viewport?.offsetTop||0)+80,bottom=(viewport?.offsetTop||0)+(viewport?.height||window.innerHeight)-90;
    if(rect.top<top||rect.bottom>bottom)input.scrollIntoView({block:'center',behavior:'instant'});
  });
}
window.visualViewport?.addEventListener('resize',adaptKeyboard);
document.addEventListener('focusin',adaptKeyboard);
document.addEventListener('focusout',()=>setTimeout(adaptKeyboard,180));
document.addEventListener('keydown',event=>{if(event.key!=='Enter'||!event.target.matches('input[data-set]'))return;event.preventDefault();if(event.target.dataset.field==='weight')event.target.closest('.set-row').querySelector('[data-field="reps"]').focus();else document.querySelector('[data-action="quick-validate-set"]')?.click();});
