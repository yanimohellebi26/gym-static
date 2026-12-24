import {syncRestNotification,enableRestNotifications} from './rest-notifications.js';
import {isNativeApp,mobileHaptic,installMobileLifecycle} from './native-mobile.js';
import {exerciseRestSeconds,workoutRecap} from './training.js';
import {connectAccount,saveAccount,isVisitor} from './account.js';
import {BAR_KG,barbellSvg,dumbbellSvg,fullBarSvg,platesMiniSvg,platesText,routineBarSvg,rulerStep,rulerSvg,stackSvg} from './charge.js';
import {weekActivity,nextRoutine,sessionCompletion} from './dashboard.js';
import {STORAGE_KEY,uid,today,emptyState,newSet,newSession,completedSets,numberValue,validSet,lastPerformance,progression,carryWeight,duplicateSession,startTimer,remainingSeconds,pauseTimer,resumeTimer,parseBackup,makeBackup,loadState,normalizeText,buildMachineCatalogIndex,matchRecognizedExercises,validateCustomExercise,BUILTIN_PROGRAMS,sessionFromRoutine,validateProgram,GYM_PROFILES,getGymProfile,getGymMachineLabel,adaptProgramForGym,encodeShareCode,decodeShareCode} from './domain.js';
import {startPoseCoach,stopPoseCoach,setPoseCoachVoice,resetPoseCoachCounter,poseCoachErrorMessage} from './pose-coach.js';

import {getPoseProfile} from './pose-analysis.js';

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
const fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2});
const formatDate=(date,options={day:'numeric',month:'long'})=>new Date(date+'T12:00:00').toLocaleDateString('fr-FR',options);
const timeFormat=seconds=>`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
const groups=['Pectoraux','Dos','Jambes','Épaules','Bras','Compléments'];
const sessionPresets=[
  ['Tous','Tous les muscles',null],
  ['Push','Séance Push (Pec · Épaules · Triceps)',['Pectoraux','Épaules','Bras']],
  ['Pull','Séance Pull (Dos · Biceps)',['Dos','Bras']],
  ['Jambes','Séance Jambes & Fessiers',['Jambes','Compléments']],
  ...groups.filter(g=>g!=='Jambes').map(g=>[g,g,[g]])
];
const nav=[['session','Séance','workout','ENTRAÎNEMENT'],['programs','Programmes','layers','TON PROGRAMME'],['exercises','Exercices','book','LES MOUVEMENTS'],['history','Historique','history','TON PARCOURS'],['progress','Progression','chart','PROGRESSION']];

let baseCatalog=[],catalog=[],byId=new Map(),state=emptyState(),view='session',editing=null,editingDirty=false,storageBlocked=false,rawRecovery=null,pendingImport=null,confirmAction=null,modalKind=null,returnToScanner=false;
let filters={search:'',group:'Tous',equipment:'Tous',scope:'essential',limit:60};
let pickerFilters={search:'',group:'Tous',equipment:'Tous',scope:'essential',limit:60};
let progPickerFilters={search:'',group:'Tous',scope:'essential'};
let progDraft=null,progRoutineIndex=0;
let pendingSharedItem=null,activeShareContext=null;
let scannerState={status:'idle',imageDataUrl:null,mimeType:'image/jpeg',error:null,missingKey:false,result:null,matchedExercises:[]};
let poseCoachState={exerciseId:null,entryId:null,facingMode:'user',voiceEnabled:false,reps:0,videoFile:null,status:'idle'};
let deferredInstallPrompt=null;
let appConnected=false;
const PWA_ONBOARDING_KEY='serie_pwa_onboarding_v1';
let progressId='',toastTimeout;
const collapsedExercises=new Set();

function hasSeenPwaOnboarding(){
  // Le visiteur vient voir l'application, pas l'installer.
  if(isVisitor())return true;
  try { return localStorage.getItem(PWA_ONBOARDING_KEY) === '1'; } catch { return false; }
}
function markPwaOnboardingSeen(){
  try { localStorage.setItem(PWA_ONBOARDING_KEY, '1'); } catch {}
}

window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  deferredInstallPrompt=event;
  if(appConnected && !isStandaloneMode() && !hasSeenPwaOnboarding() && !modalKind){
    openPwaInstallModal();
  }
});

window.addEventListener('appinstalled',()=>{
  deferredInstallPrompt=null;
  markPwaOnboardingSeen();
  if(modalKind==='pwa-install')closeModal();
  toast('SÉRIE. a été ajoutée à ton écran d’accueil !');
});

function isStandaloneMode(){
  return isNativeApp() || window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function openPwaInstallModal(showManualGuide=false){
  if(isStandaloneMode())return;
  const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  openModal(
    'Ajouter SÉRIE. à l’écran d’accueil',
    `<div class="pwa-onboarding-card">
      <div class="pwa-onboarding-head">
        <img src="./assets/icon-192.png" alt="SÉRIE." class="pwa-onboarding-icon">
        <div>
          <strong>SÉRIE. — Ton carnet de salle</strong>
          <p>Accès direct en 1 clic, plein écran sans barre d’adresse et catalogue disponible hors-ligne à la salle.</p>
        </div>
      </div>
      <ul class="pwa-perks-list">
        <li>${icon('check')}<span>Ouverture instantanée depuis ton écran d’accueil</span></li>
        <li>${icon('check')}<span>Coach mouvement 3D &amp; Scanner IA de machines</span></li>
        <li>${icon('check')}<span>Fonctionne même quand le réseau de la salle capte mal</span></li>
      </ul>
      ${showManualGuide ? `<div class="pwa-manual-guide">
        ${isIOS
          ? `<p><strong>Sur iPhone / iPad (Safari) :</strong></p><ol class="steps"><li>Touche l’icône <strong>Partager</strong> en bas de ton écran Safari.</li><li>Fais défiler et touche <strong>Sur l’écran d’accueil</strong>.</li><li>Touche <strong>Ajouter</strong> en haut à droite.</li></ol>`
          : `<p><strong>Depuis le menu de ton navigateur :</strong></p><ol class="steps"><li>Ouvre le menu <strong>⋮</strong> en haut à droite du navigateur.</li><li>Touche <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</li></ol>`}
      </div>` : ''}
    </div>`,
    `${showManualGuide
      ? `<button class="button primary" data-action="dismiss-pwa-prompt">J’ai compris ${icon('check')}</button>`
      : `<button class="button ghost" data-action="dismiss-pwa-prompt">Plus tard</button><button class="button primary" data-action="install-pwa">${icon('plus')}Ajouter</button>`}`,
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
function showStorageError(message){const el=$('#storage-alert');el.hidden=false;el.innerHTML=`${esc(message)} <button data-action="export">Exporter mes données</button>${rawRecovery?' <button data-action="recover-raw">Récupérer le fichier original</button>':''}`;$('#save-status').textContent='Non sauvegardé';}
function persist(){ syncRestNotification(state.timer); return saveAccount(state); }

function changed(){if(editing){editingDirty=true;}else persist();updateSessionSummary();}
function navMarkup(){return nav.map(([id,label,i])=>`<a href="#${id}" class="nav-link ${view===id?'active':''}" ${view===id?'aria-current="page"':''}>${icon(id==='session'&&activeSession()?'workout':i)}<span>${id==='session'&&activeSession()?'Ma séance':label}</span>${id==='session'&&state.draft?'<i class="live-dot" aria-label="Séance en cours"></i>':''}</a>`).join('');}
function heading(title,subtitle='',extra=''){return `<div class="page-heading"><div><h1>${title}</h1>${subtitle?`<p>${subtitle}</p>`:''}</div>${extra}</div>`;}
// « Push — Pectoraux, Épaules & Triceps » : le premier mot en grand, le reste dessous. Le texte complet reste dans la page.
function routineName(name){
  const [head,...rest]=String(name).split(' — ');
  if(!rest.length||head.length>16)return `<span class="nom-seul">${esc(name)}</span>`;
  return `<span class="nom-fort">${esc(head)}</span><span class="nom-lien"> — </span><span class="nom-suite">${esc(rest.join(' — '))}</span>`;
}
const shortName=name=>String(name).split(/ — | · /)[0];
const plural=(n,word)=>`${n} ${word}${n>1?'s':''}`;
const setsOf=routine=>routine.exercises.reduce((n,e)=>n+e.setsCount,0);
// Photo de départ, remplacée par la position d'arrivée au survol : le mouvement se lit sans ouvrir la fiche.
function photo(ex,className=''){
  return `<span class="photo ${className}"><img src="${media(ex)}" alt="" loading="lazy">${ex?.images?.[1]?`<img class="photo-fin" src="${media(ex,1)}" alt="" loading="lazy">`:''}</span>`;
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
  $('#desktop-nav').innerHTML=navMarkup();$('#mobile-nav').innerHTML=navMarkup();$('#breadcrumb-current').textContent=nav.find(n=>n[0]===view)?.[3]||'';
  $('#main').innerHTML=view==='session'?(activeSession()?workoutPage():homePage()):view==='programs'?programsPage():view==='exercises'?catalogPage():view==='history'?historyPage():progressPage();
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));updateTimer();watchPlaque();
}
function go(target){
  if(editingDirty&&target!=='session'){confirm('Quitter la modification ?','Les changements de cette séance ne sont pas encore enregistrés.',()=>{editing=null;editingDirty=false;go(target);},'Quitter sans enregistrer');return;}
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
        <strong>Dans quelle salle t’entraînes-tu ?</strong>
        <small>On Air, Fitness Park, Basic-Fit ou à la maison</small>
      </span>
      <span class="gym-bar-cta">Choisir</span>
    </button>`;
  }
  return `<button type="button" class="gym-selector-bar active" data-action="gym-selector">
    <span class="gym-pin">${icon(gym.isHome ? 'home' : 'workout')}</span>
    <span class="gym-bar-text">
      <strong>${esc(gym.name)}</strong>
      <small>Programmes et machines adaptés à cette salle</small>
    </span>
    <span class="gym-bar-cta">Changer</span>
  </button>`;
}

function openGymSelectorModal(){
  const current = state.gymProfile || '';
  openModal(
    'Où est-ce que tu t’entraînes ?',
    `<div class="gym-modal-intro">
      <p>Choisis ta salle ou ton équipement maison : les programmes et les exercices proposés s’adaptent au matériel que tu as.</p>
      <div class="gym-cards-list">
        ${GYM_PROFILES.map(g => `<button type="button" class="gym-choice-card ${current === g.id ? 'selected' : ''}" data-action="select-gym" data-gym="${esc(g.id)}">
          <div class="gym-choice-top">
            <strong>${esc(g.name)}</strong>
            <span class="gym-choice-badge">${esc(g.badge)}</span>
          </div>
          <p>${esc(g.description)}</p>
          <span class="gym-choice-check">${current === g.id ? `${icon('check')} Ta salle` : 'Choisir'}</span>
        </button>`).join('')}
      </div>
    </div>`,
    `${current ? `<button class="button ghost" data-action="select-gym" data-gym="">Toutes les salles (standard)</button>` : ''}<button class="button primary" data-action="close-modal">Continuer</button>`,
    'MA SALLE & MON ÉQUIPEMENT',
    'gym-selector'
  );
}

function routineButton(prog,routine,label='Démarrer',className='primary'){
  return `<button class="button ${className}" data-action="start-routine" data-program="${esc(prog.id)}" data-routine="${esc(routine.id)}" aria-label="Démarrer la routine ${esc(routine.name)}">${icon('play')}${label}</button>`;
}

function weekMarkup(){
  const days=weekActivity(state.sessions,today()),count=days.reduce((n,d)=>n+d.sessions.length,0);
  return `<section class="week-card" aria-label="Activité de la semaine">
    <div class="section-heading"><h2>Cette semaine</h2><span class="week-count"><strong>${count}</strong> séance${count>1?'s':''}</span></div>
    <div class="week-strip">${days.map(d=>`<div class="week-day ${d.today?'is-today':''} ${d.sessions.length?'is-done':''}" ${d.today?'aria-current="date"':''}><span>${d.label}</span><strong>${d.day}</strong><small>${d.sessions.length?esc(shortName(d.sessions[0].name)):d.today?'auj.':''}</small></div>`).join('')}</div>
  </section>`;
}
// Le mois en cours, puis les mois précédents où il y a eu des séances.
function monthsMarkup(){
  const now=today(),months=[now.slice(0,7),...[...new Set(state.sessions.map(s=>s.date.slice(0,7)))].sort().reverse()].filter((m,i,all)=>all.indexOf(m)===i).slice(0,3);
  return `<section class="calendrier" aria-label="Jours de séance">${months.map(month=>{
    const sessions=state.sessions.filter(s=>s.date.startsWith(month)),trained=new Set(sessions.map(s=>s.date)),[y,m]=month.split('-').map(Number);
    const offset=(new Date(y,m-1,1).getDay()+6)%7,days=new Date(y,m,0).getDate();
    return `<div class="mois"><div class="section-heading"><h2>${esc(formatDate(month+'-01',{month:'long',year:'numeric'}))}</h2><span><strong>${sessions.length}</strong> séance${sessions.length>1?'s':''}</span></div>
      <div class="mois-grille"><span aria-hidden="true">L</span><span aria-hidden="true">M</span><span aria-hidden="true">M</span><span aria-hidden="true">J</span><span aria-hidden="true">V</span><span aria-hidden="true">S</span><span aria-hidden="true">D</span>${Array.from({length:days},(_,i)=>{const key=`${month}-${String(i+1).padStart(2,'0')}`;return `<i class="${trained.has(key)?'faite':''} ${key===now?'aujourdhui':''}" ${i?'':`style="grid-column:${offset+1}"`}>${i+1}</i>`;}).join('')}</div></div>`;
  }).join('')}</section>`;
}

function lastSessionOf(routine){
  return [...state.sessions].sort((a,b)=>b.date.localeCompare(a.date)||b.startedAt.localeCompare(a.startedAt)).find(s=>s.name===routine.name);
}
function routineCard(prog,routine){
  const detail=`data-action="routine-detail" data-program="${esc(prog.id)}" data-routine="${esc(routine.id)}"`,last=lastSessionOf(routine);
  return `<article class="routine-card compact-routine">
    <div class="routine-texte"><h3><button ${detail}>${routineName(routine.name)}</button></h3><p>${plural(routine.exercises.length,'exercice')}, ${plural(setsOf(routine),'série')}${last?`. Dernière fois le ${esc(formatDate(last.date,{day:'numeric',month:'long'}))}`:''}</p></div>
    <div class="routine-photos" aria-hidden="true">${routine.exercises.slice(0,5).map(e=>byId.get(e.exerciseId)).filter(Boolean).map(ex=>photo(ex)).join('')}</div>
    ${routineButton(prog,routine,'<span>Démarrer</span>','secondary routine-start')}
  </article>`;
}
// La prochaine séance du programme : son nom, la barre du premier exercice déjà chargée, puis chaque exercice en photo.
function nextRoutineCard(prog,routine){
  const last=lastSessionOf(routine),rows=routine.exercises.map(item=>({item,ex:byId.get(item.exerciseId)})).filter(r=>r.ex).map(r=>({...r,best:progression(state.sessions,r.ex.id).at(-1)}));
  const bar=rows.find(r=>isBarbell(r.ex)&&r.best?.weight>=BAR_KG);
  return `<article class="recommended-routine plaque">
    <div class="prochaine-texte"><p class="plaque-serie">${last?`Prochaine séance, faite la dernière fois le ${esc(formatDate(last.date))}`:'Prochaine séance'}</p>
    <h3><button data-action="routine-detail" data-program="${esc(prog.id)}" data-routine="${esc(routine.id)}">${routineName(routine.name)}</button></h3>
    ${routineButton(prog,routine,'Démarrer la séance','primary grand')}</div>
    ${bar?`<div class="prochaine-barre">${fullBarSvg(bar.best.weight)}<p><b>${fmt(bar.best.weight)} kg</b> au ${esc(bar.ex.name.toLowerCase())}<span>${esc(platesText(bar.best.weight))}</span></p></div>`:''}
    <ul class="plaque-liste" style="--exos:${rows.length}">${rows.map(({item,ex,best})=>`<li><button data-action="exercise" data-id="${esc(ex.id)}">${photo(ex)}<span class="exo-nom">${esc(ex.name)}</span><span class="exo-charge">${best?(best.weight?`<strong>${fmt(best.weight)}</strong> kg`:`<strong>${best.reps}</strong> reps`):''}<small>${plural(item.setsCount,'série')}</small></span></button></li>`).join('')}</ul>
  </article>`;
}

// Charges des derniers exercices suivis : première et dernière séance, sans extrapolation.
function progressSummary(ids){
  const rows=ids.map(id=>({ex:byId.get(id),points:progression(state.sessions,id)})).filter(r=>r.ex&&r.points.length).slice(0,6);
  if(!rows.length)return '';
  return `<section class="cote-bloc" aria-label="Progression"><div class="section-heading"><h2>Tes charges</h2><a href="#progress" class="text-button">Voir la progression</a></div><ul class="cote-liste">${rows.map(({ex,points})=>{
    const {now,unit,text}=trend(points);
    return `<li>${isBarbell(ex)?platesMiniSvg(now):''}<span>${esc(ex.name)}<small>${text}</small></span><strong>${fmt(now)}<small> ${unit}</small></strong></li>`;
  }).join('')}</ul></section>`;
}
// Écart entre la première et la dernière séance d'un exercice.
function trend(points){
  const last=points.at(-1),first=points[0],useReps=points.every(p=>p.weight===0),unit=useReps?'reps':'kg',now=useReps?last.reps:last.weight,delta=now-(useReps?first.reps:first.weight);
  const since=esc(formatDate(first.date,{day:'numeric',month:'short'}));
  return {now,unit,delta,useReps,text:points.length<2?'une seule séance':delta?`${delta>0?'+':'−'}${fmt(Math.abs(delta))} ${unit} depuis le ${since}`:`stable depuis le ${since}`};
}

function homePage(){
  const active=getActiveProgram(),suggested=allPrograms().find(p=>p.builtin)||BUILTIN_PROGRAMS[0],prog=active||suggested;
  const next=active?nextRoutine(active,state.sessions):null;
  const routines=prog.routines.filter(r=>r.id!==next?.id);
  const custom=(state.programs||[]).filter(p=>p.id!==active?.id);
  const recent=[...state.sessions].sort((a,b)=>b.date.localeCompare(a.date)||b.startedAt.localeCompare(a.startedAt)).slice(0,1);
  const followed=(next||prog.routines[0])?.exercises.map(e=>e.exerciseId)||[];
  return `${heading('Entraînement','',`<button class="icon-button" data-action="settings" aria-label="Réglages">${icon('settings')}</button>`)}
    ${next?nextRoutineCard(prog,next):''}
    <div class="accueil"><div class="accueil-principal">
    <section class="routines-section"><div class="section-heading routines-heading"><div><h2>${next?'Les autres séances':active?'Mes routines':'Routines de départ'}</h2><p>${esc(prog.name)}</p></div><div class="section-heading-actions"><button class="icon-button" data-action="open-import-code" aria-label="Importer un code de programme">${icon('share')}</button><button class="text-button" data-action="new-program">${icon('plus')}Créer</button></div></div>
      <div class="routine-grid">${routines.map(r=>routineCard(prog,r)).join('')}</div>
    </section>
    ${custom.map(p=>`<section class="routines-section"><div class="section-heading"><h2>${esc(p.name)}</h2><button class="text-button" data-action="edit-program" data-id="${esc(p.id)}">Modifier</button></div><div class="routine-grid">${p.routines.map(r=>routineCard(p,r)).join('')}</div></section>`).join('')}
    <div class="start-actions"><button class="button ${next?'secondary':'primary'} start-empty" data-action="start">${icon('plus')}Commencer une séance libre</button><button class="button secondary scan-shortcut" data-action="scanner" aria-label="Scanner une machine">${icon('camera')}<span>Scanner une machine</span></button></div>
    ${gymBannerMarkup()}
    </div><aside class="cote" aria-label="Semaine et progression">${weekMarkup()}${progressSummary(followed)}
    ${recent.length?`<section class="recent-section"><div class="section-heading"><h2>Dernière séance</h2><a href="#history" class="text-button">Ouvrir le carnet</a></div>${recent.map(s=>historyItem(s,true)).join('')}</section>`:''}</aside></div>`;
}

function routineDetail(programId,routineId){
  const prog=allPrograms().find(p=>p.id===programId),routine=prog?.routines.find(r=>r.id===routineId);
  if(!routine)return;
  openModal(esc(routine.name),`<p class="routine-detail-meta">${plural(routine.exercises.length,'exercice')}, ${plural(setsOf(routine),'série')}</p><ul class="routine-detail-list">${routine.exercises.map(item=>{const ex=byId.get(item.exerciseId),best=ex&&progression(state.sessions,ex.id).at(-1);return ex?`<li><button data-action="exercise" data-id="${esc(ex.id)}">${photo(ex)}<span><strong>${esc(ex.name)}</strong><small>${esc(ex.group)}, ${esc(ex.equipment.toLowerCase())}</small></span></button><span>${plural(item.setsCount,'série')}${best?.weight?`<b>${fmt(best.weight)} kg</b>`:''}</span></li>`:'';}).join('')}</ul>`,routineButton(prog,routine,'Démarrer cette séance'),'','routine');
}

function programCardMarkup(prog, isActive){
  const isShared=prog.visibility==='shared';
  const facts=[prog.frequency?.replace('/ sem.','par semaine'),prog.level].filter(Boolean).map(esc);
  return `<article class="program-card ${isActive?'active-program':''}">
    <div class="program-card-header">
      <div><h2>${esc(prog.name)}</h2>
        <p class="program-faits">${facts.map(f=>`<span>${f}</span>`).join('')}${prog.builtin?'':`<span class="program-badge">${icon(isShared?'globe':'lock')}${isShared?'Partagé':'Privé'}</span>`}</p>
        ${prog.description?`<p class="program-desc">${esc(prog.description)}</p>`:''}</div>
      <button class="icon-button" data-action="program-options" data-id="${esc(prog.id)}" aria-label="Options de ${esc(prog.name)}" aria-haspopup="dialog">${icon('more')}</button>
    </div>
    ${isActive?'':`<div class="program-barres">${prog.routines.map(r=>`<p>${routineBarSvg(r.exercises.map(e=>e.setsCount))}<span>${esc(prog.routines.every(v=>shortName(v.name)===shortName(r.name))?r.name.split(' — ').slice(1).join(' — ')||r.name:shortName(r.name))}<small>${plural(setsOf(r),'série')}</small></span></p>`).join('')}</div>`}
    <details class="program-details" ${isActive?'open':''}><summary><span>${plural(prog.routines.length,'séance')}</span><span>${icon('chevron')}</span></summary><div class="program-routines-list">
      ${prog.routines.map(r=>`<div class="program-routine-row">
        <button class="program-routine-link" data-action="routine-detail" data-program="${esc(prog.id)}" data-routine="${esc(r.id)}">${isActive?`<span class="seance-photos" aria-hidden="true">${r.exercises.slice(0,3).map(e=>byId.get(e.exerciseId)).filter(Boolean).map(ex=>photo(ex)).join('')}</span>`:''}<span class="seance-nom">${routineName(r.name)}</span><small>${plural(r.exercises.length,'exercice')}, ${plural(setsOf(r),'série')}</small></button>
        ${isActive?`<ul class="seance-exos">${r.exercises.map(e=>{const ex=byId.get(e.exerciseId),best=ex&&progression(state.sessions,ex.id).at(-1);return ex?`<li><span>${esc(ex.name)}</span><span>${e.setsCount} ×</span><b>${best?best.weight?`${fmt(best.weight)} kg`:`${best.reps} reps`:''}</b></li>`:'';}).join('')}</ul>`:''}
        ${routineButton(prog,r,'<span>Démarrer</span>','secondary routine-start')}
      </div>`).join('')}
    </div></details>
    ${isActive?'':`<button class="button secondary program-use" data-action="activate-program" data-id="${esc(prog.id)}">Choisir ce programme</button>`}
  </article>`;
}

function programOptions(id){
  const prog=allPrograms().find(p=>p.id===id);if(!prog)return;
  openModal(esc(prog.name),`<div class="action-list">
    <button data-action="${prog.builtin?'customize-program':'edit-program'}" data-id="${esc(id)}">${icon('edit')}${prog.builtin?'Personnaliser':'Modifier le programme'}${icon('chevron')}</button>
    <button data-action="share-program" data-id="${esc(id)}">${icon('share')}${prog.visibility==='shared'?'Voir le code de partage':'Partager le programme'}${icon('chevron')}</button>
    ${state.activeProgramId===id?`<button data-action="deactivate-program">${icon('pause')}Désactiver le programme</button>`:''}
    ${prog.builtin?'':`<button class="destructive-action" data-action="delete-program" data-id="${esc(id)}">${icon('trash')}Supprimer le programme</button>`}
  </div>`,'','','program-options');
}

function programsPage(){
  const custom=(Array.isArray(state.programs)?state.programs:[]),active=getActiveProgram(),mine=custom.filter(p=>p.id!==active?.id);
  const builtins=allPrograms().filter(p=>p.builtin&&p.id!==active?.id);
  const legend='Sur chaque barre, un disque par exercice : plus il est haut, plus il a de séries.';
  return `${heading('Programmes','',`<div class="heading-actions-row"><button class="icon-button heading-icon" data-action="open-import-code" aria-label="Importer un code de programme">${icon('share')}</button><button class="button secondary create-icon" data-action="new-program" aria-label="Créer un programme">${icon('plus')}<span>Créer un programme</span></button></div>`)}
  ${active?`<section class="programs-section en-cours" aria-label="Programme en cours">${programCardMarkup(active,true)}</section>`:''}
  ${gymBannerMarkup()}
  ${mine.length?`<section class="programs-section"><div class="section-heading"><div><h2>Mes programmes</h2><p>${legend}</p></div></div><div class="programs-stack">${mine.map(p=>programCardMarkup(p,false)).join('')}</div></section>`:''}
  <section class="programs-section">
    <div class="section-heading"><div><h2>${active?'Changer de programme':'Choisir un programme'}</h2><p>${mine.length?'':legend}</p></div></div>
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
      'Remplacer la séance en cours ?',
      `Ta séance en cours sera remplacée par « ${routine.name} » du programme ${prog.name}.`,
      launch,
      'Lancer cette séance'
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
      progDraft.name = asCopy ? `${sourceProg.name} (Perso)` : sourceProg.name;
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
  progPickerFilters = { search: '', group: 'Tous', scope: 'essential' };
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
    const hay = normalizeText([ex.name, ex.englishName, ex.group, ex.equipment, ...(ex.muscles || [])].join(' '));
    return q.split(/\s+/).every(tok => hay.includes(tok));
  }).slice(0, 40);

  return `<div class="prog-picker-box">
    <div class="prog-picker-header">
      <h4>Ajouter des exercices à « ${esc(currentRoutine?.name || 'la séance')} »</h4>
      <div class="scope-tabs">
        <button class="scope-tab ${!searching && progPickerFilters.scope==='essential'?'active':''}" data-action="prog-picker-scope" data-scope="essential">Les plus connus</button>
        <button class="scope-tab ${searching || progPickerFilters.scope==='all'?'active':''}" data-action="prog-picker-scope" data-scope="all">Tous (${catalog.length})</button>
      </div>
    </div>
    <div class="search-box" style="margin:10px 0">${icon('search')}<input type="search" id="prog-picker-search" placeholder="Chercher un exercice à ajouter (ex: Développé, Tirage, Squat…)" value="${esc(progPickerFilters.search)}"></div>
    <div class="chips" style="margin-bottom:12px">${sessionPresets.map(([key,label])=>`<button class="chip ${key===progPickerFilters.group?'active':''}" data-action="prog-picker-group" data-group="${key}">${label}</button>`).join('')}</div>
    <div class="picker-grid prog-picker-grid">
      ${list.map(ex => `<button class="picker-item ${selectedIds.has(ex.id)?'selected':''}" data-action="prog-toggle-exercise" data-id="${esc(ex.id)}">
        ${photo(ex)}
        <span><strong>${esc(ex.name)}</strong><small>${esc(ex.group)}, ${esc(ex.equipment.toLowerCase())}</small></span>
        ${icon(selectedIds.has(ex.id)?'check':'plus')}
      </button>`).join('') || '<p class="no-results">Aucun exercice trouvé.</p>'}
    </div>
  </div>`;
}

function progBuilderBodyMarkup(){
  if (!progDraft) return '';
  const currentRoutine = progDraft.routines[progRoutineIndex] || progDraft.routines[0];
  const isShared = progDraft.visibility === 'shared';
  return `<div class="prog-builder">
    <div class="prog-meta-grid">
      <label>Nom du programme
        <input type="text" id="prog-name-input" maxlength="120" value="${esc(progDraft.name)}" placeholder="Ex: Mon Split 4 jours">
      </label>
      <label>Fréquence souhaitée
        <input type="text" id="prog-freq-input" maxlength="60" value="${esc(progDraft.frequency)}" placeholder="Ex: 3 séances / sem.">
      </label>
    </div>
    <label class="prog-desc-label">Objectif ou note (optionnel)
      <input type="text" id="prog-desc-input" maxlength="300" value="${esc(progDraft.description)}" placeholder="Ex: Focus prise de force haut du corps et rappel jambes">
    </label>

    <div class="visibility-picker">
      <span class="visibility-label">Visibilité du programme</span>
      <div class="visibility-choices">
        <button type="button" class="visibility-choice ${!isShared ? 'active' : ''}" data-action="prog-set-visibility" data-visibility="private">
          ${icon('lock')}
          <span>
            <strong>Privé</strong>
            <small>Uniquement dans mon carnet</small>
          </span>
        </button>
        <button type="button" class="visibility-choice ${isShared ? 'active' : ''}" data-action="prog-set-visibility" data-visibility="shared">
          ${icon('globe')}
          <span>
            <strong>Partager (Code &amp; Lien)</strong>
            <small>Tout le monde peut le faire avec le code</small>
          </span>
        </button>
      </div>
      ${isShared ? `<p class="visibility-hint">${icon('share')} Dès l’enregistrement, tu obtiendras un <strong>code à partager</strong> et un lien direct à envoyer à tes amis.</p>` : ''}
    </div>

    <div class="prog-routines-tabs">
      <div class="prog-tabs-list">
        ${progDraft.routines.map((r, i) => `<button class="prog-tab ${i === progRoutineIndex ? 'active' : ''}" data-action="prog-select-routine" data-index="${i}">
          <span>Séance ${i + 1}</span>
          <strong>${esc(r.name)}</strong>
          <small>${r.exercises.length} ex.</small>
        </button>`).join('')}
        <button class="prog-tab add-tab" data-action="prog-add-routine">${icon('plus')}Ajouter une séance</button>
      </div>
    </div>

    ${currentRoutine ? `<div class="prog-routine-editor panel">
      <div class="prog-routine-editor-head">
        <label style="flex:1">Nom de la séance ${progRoutineIndex + 1}
          <input type="text" id="prog-routine-name-input" maxlength="120" value="${esc(currentRoutine.name)}" placeholder="Ex: Séance Push — Pectoraux & Épaules">
        </label>
        ${progDraft.routines.length > 1 ? `<button class="button danger small" data-action="prog-remove-routine" data-index="${progRoutineIndex}">${icon('trash')}Supprimer cette séance</button>` : ''}
      </div>

      <div class="prog-selected-exercises">
        <h4>Exercices de cette séance (${currentRoutine.exercises.length})</h4>
        ${currentRoutine.exercises.length ? `<div class="prog-selected-list">
          ${currentRoutine.exercises.map((item, idx) => {
            const ex = byId.get(item.exerciseId);
            if (!ex) return '';
            return `<div class="prog-selected-row">
              <span class="set-number">${idx + 1}</span>
              <img src="${media(ex)}" alt="">
              <div class="prog-selected-name">
                <strong>${esc(ex.name)}</strong>
                <small>${esc(ex.group)}, ${esc(ex.equipment.toLowerCase())}</small>
              </div>
              <div class="prog-sets-stepper">
                <button class="icon-button" data-action="prog-sets-delta" data-index="${idx}" data-delta="-1" aria-label="Moins de séries">−</button>
                <span><strong>${item.setsCount}</strong> séries</span>
                <button class="icon-button" data-action="prog-sets-delta" data-index="${idx}" data-delta="1" aria-label="Plus de séries">+</button>
              </div>
              <button class="icon-button" data-action="prog-remove-exercise" data-index="${idx}" aria-label="Retirer ${esc(ex.name)}">${icon('close')}</button>
            </div>`;
          }).join('')}
        </div>` : `<p class="prog-empty-hint">Aucun exercice dans cette séance pour l’instant. Clique sur les exercices ci-dessous pour les ajouter.</p>`}
      </div>

      <div id="prog-picker-container">${progBuilderPickerMarkup()}</div>
    </div>` : ''}
  </div>`;
}

function renderProgramBuilderModal(){
  openModal(
    'Modifier le programme',
    `<div id="prog-builder-root">${progBuilderBodyMarkup()}</div>`,
    `<button class="button ghost" data-action="close-modal">Annuler</button><button class="button primary" data-action="save-program">${icon('check')}Enregistrer mon programme</button>`,
    'PROGRAMME PERSONNALISÉ',
    'program-builder'
  );
}

function saveProgramDraft(){
  if (!progDraft) return;
  progDraft.name = progDraft.name.trim() || 'Mon programme';
  const emptyRoutine = progDraft.routines.find(r => !r.exercises.length);
  if (emptyRoutine) {
    toast(`Ajoute au moins un exercice dans « ${emptyRoutine.name} » avant d’enregistrer.`);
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
    toast(`Programme « ${validated.name} » enregistré et prêt à partager !`);
  } else {
    toast(`Programme « ${validated.name} » enregistré (privé) et activé.`);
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
    toast('Ajoute au moins un exercice à ta séance avant de la partager.');
    return;
  }
  const isBuiltin = !!item.builtin;
  const isShared = isBuiltin || item.visibility === 'shared';
  const code = encodeShareCode(type, item, baseCatalog.map(e => e.id));
  const link = buildShareLink(code);
  activeShareContext = { type, item, code, link };

  const typeLabel = type === 'program' ? 'programme' : 'séance';
  openModal(
    `Partager : ${esc(item.name)}`,
    `<div class="share-modal-box">
      ${!isBuiltin ? `<div class="visibility-picker">
        <span class="visibility-label">Statut de ce ${typeLabel === 'programme' ? 'programme' : 'cette séance'}</span>
        <div class="visibility-choices">
          <button type="button" class="visibility-choice ${!isShared ? 'active' : ''}" data-action="toggle-share-visibility" data-visibility="private">
            ${icon('lock')}
            <span>
              <strong>Privé</strong>
              <small>Uniquement pour moi</small>
            </span>
          </button>
          <button type="button" class="visibility-choice ${isShared ? 'active' : ''}" data-action="toggle-share-visibility" data-visibility="shared">
            ${icon('globe')}
            <span>
              <strong>Partagé</strong>
              <small>Ouvert via code ou lien</small>
            </span>
          </button>
        </div>
      </div>` : ''}

      <div class="share-code-card panel">
        
        <p class="share-help">Envoie ce code ou le lien direct à n’importe qui : il lui suffit de cliquer sur <strong>« Entrer un code »</strong> dans l’application pour récupérer ${type === 'program' ? 'ton programme complet' : 'ta séance'}.</p>
        <div class="share-code-row">
          <input type="text" id="share-code-output" readonly value="${esc(code)}" aria-label="Code de partage">
          <button type="button" class="button secondary small" data-action="copy-share-code">${icon('copy')}Copier le code</button>
        </div>
      </div>

      <div class="share-actions-stack">
        <button type="button" class="button primary" data-action="native-share">${icon('share')}Envoyer à un ami (WhatsApp, SMS, AirDrop…)</button>
        <button type="button" class="button secondary" data-action="copy-share-link">${icon('copy')}Copier le lien direct</button>
      </div>
    </div>`,
    `<button class="button ghost" data-action="close-modal">Fermer</button>`,
    type === 'program' ? 'PARTAGE DE PROGRAMME' : 'PARTAGE DE SÉANCE',
    'share-modal'
  );
}

function openImportCodeModal(prefill = ''){
  openModal(
    'Importer avec un code',
    `<div class="share-modal-box">
      <p class="share-help">Colle ici le <strong>code de partage</strong> (<code>SERIE-P-...</code> ou <code>SERIE-S-...</code>) ou le lien envoyé par un ami pour récupérer son programme ou lancer sa séance :</p>
      <div class="share-import-row">
        <textarea id="import-share-code-input" rows="3" placeholder="Colle le code SERIE-P-... ou SERIE-S-... ici">${esc(prefill)}</textarea>
        <button type="button" class="button ghost small" data-action="paste-share-code">${icon('copy')}Coller depuis le presse-papiers</button>
      </div>
      <div id="import-share-error" class="storage-alert" hidden></div>
    </div>`,
    `<button class="button ghost" data-action="close-modal">Annuler</button><button class="button primary" data-action="decode-share-code">${icon('check')}Voir le contenu</button>`,
    'CODE DE PARTAGE',
    'import-code'
  );
}

function openSharedPreviewModal(decoded){
  pendingSharedItem = decoded;
  if (decoded.type === 'program') {
    const p = decoded.program;
    openModal(
      esc(p.name),
      `<div class="shared-preview-box">
        <div class="program-badges" style="margin-bottom:10px">
          <span class="program-badge shared-badge">${icon('globe')}Programme partagé</span>
          <span class="program-badge">${esc(p.frequency)}</span>
          <span class="program-badge muted-badge">${p.routines.length} séance${p.routines.length > 1 ? 's' : ''}</span>
        </div>
        ${p.description ? `<p class="program-desc" style="margin-bottom:12px">${esc(p.description)}</p>` : ''}
        <div class="program-routines-grid">
          ${p.routines.map((r, idx) => `<div class="program-routine-box">
            <div class="program-routine-top">
              <div>
                <span class="routine-day-badge">Séance ${idx + 1}</span>
                <h3>${esc(r.name)}</h3>
              </div>
            </div>
            <ul class="program-exercise-list">
              ${r.exercises.map(item => {
                const ex = byId.get(item.exerciseId);
                if (!ex) return '';
                return `<li>
                  <span class="program-ex-link">
                    <img src="${media(ex)}" alt="" loading="lazy">
                    <span>${esc(ex.name)}</span>
                  </span>
                  <strong class="program-ex-sets">${item.setsCount} séries</strong>
                </li>`;
              }).join('')}
            </ul>
          </div>`).join('')}
        </div>
      </div>`,
      `<button class="button ghost" data-action="close-modal">Annuler</button><button class="button primary" data-action="confirm-import-shared">${icon('plus')}Ajouter à mes programmes</button>`,
      'PROGRAMME REÇU PAR CODE',
      'shared-preview'
    );
  } else if (decoded.type === 'session') {
    const s = decoded.session;
    openModal(
      esc(s.name),
      `<div class="shared-preview-box">
        <div class="program-badges" style="margin-bottom:10px">
          <span class="program-badge shared-badge">${icon('globe')}Séance partagée</span>
          <span class="program-badge">${s.exercises.length} exercice${s.exercises.length > 1 ? 's' : ''}</span>
          <span class="program-badge muted-badge">${s.exercises.reduce((n, e) => n + e.sets.length, 0)} séries</span>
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
                <img src="${media(ex)}" alt="" style="width:42px;height:42px;border-radius:8px;object-fit:cover">
                <span>
                  <strong>${esc(ex.name)}</strong>
                  <small>${esc(ex.group)}, ${esc(ex.equipment.toLowerCase())}</small>
                </span>
              </div>
              <span>${entry.sets.length} séries${sampleReps ? ` × ${sampleReps}` : ''}${sampleWeight ? ` (${fmt(sampleWeight)} kg)` : ''}</span>
            </li>`;
          }).join('')}
        </ul>
      </div>`,
      `<button class="button secondary" data-action="save-shared-session-as-program">${icon('layers')}Sauver en programme</button><button class="button primary" data-action="start-shared-session">${icon('play')}Faire cette séance</button>`,
      'SÉANCE REÇUE PAR CODE',
      'shared-preview'
    );
  }
}

function matchesPresetGroup(ex, groupFilter){
  if (groupFilter === 'Tous') return true;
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
    if (f.equipment !== 'Tous' && ex.equipment !== f.equipment) return false;
    if (!searching) return true;
    const machineLabel = getGymMachineLabel(ex.id, state.gymProfile);
    const hay = normalizeText([ex.name, ex.englishName, ex.group, ex.equipment, machineLabel, ...(ex.muscles || [])].join(' '));
    return q.split(/\s+/).every(token => hay.includes(token));
  });
}

function toolbar(picker=false){
  const f=picker?pickerFilters:filters;
  const gym = getGymProfile(state.gymProfile);
  const searching = f.search.trim().length > 0;
  const prefix=picker?'picker':'catalog',filterCount=Number(f.group!=='Tous')+Number(f.equipment!=='Tous');
  const scope=searching?'all':f.scope;
  const scopes=[['recent','Récents'],...(gym?[['gym',gym.isHome?'Maison':'Ma salle']]:[]),['essential','Essentiels'],['all','Tous']];
  return `
    <div class="catalog-toolbar">
      <div class="search-box">${icon('search')}<input type="search" id="${prefix}-search" placeholder="Rechercher un exercice" aria-label="Rechercher un exercice" value="${esc(f.search)}"><button class="search-clear icon-button" data-action="clear-search" data-prefix="${prefix}" aria-label="Effacer la recherche" ${searching?'':'hidden'}>${icon('close')}</button></div>
      <button class="icon-button filter-toggle ${filterCount?'active':''}" data-action="toggle-filters" data-prefix="${prefix}" aria-label="Filtres${filterCount?' actifs : '+filterCount:''}" aria-controls="${prefix}-filters" aria-expanded="${filterCount>0}">${icon('filter')}${filterCount?`<span class="filter-count">${filterCount}</span>`:''}</button>
    </div>
    <div class="scope-bar">
      <div class="scope-tabs" role="group" aria-label="Affichage du catalogue">
        ${scopes.map(([id,label])=>`<button class="scope-tab ${scope===id?'active':''}" data-action="${prefix}-scope" data-scope="${id}" aria-pressed="${scope===id}">${label}</button>`).join('')}
      </div>
    </div>
    <div id="${prefix}-filters" class="catalog-filter-panel" ${filterCount?'':'hidden'}>
      <label class="filter-field" for="${prefix}-equipment">Matériel</label>
      <select id="${picker?'picker':'catalog'}-equipment" aria-label="Filtrer par matériel">${['Tous','Barre','Haltères','Machine','Poulie','Poids du corps'].map(v=>`<option ${f.equipment===v?'selected':''} value="${v}">${v==='Tous'?'Tout le matériel':v}</option>`).join('')}</select>
    <div class="chips" aria-label="Séances et groupes musculaires">${sessionPresets.map(([key,label])=>`<button class="chip ${key===f.group?'active':''}" data-action="${picker?'picker':'catalog'}-group" data-group="${key}" aria-pressed="${key===f.group}">${key==='Tous'?'Tous':key}</button>`).join('')}</div>
    </div>`;
}

function refreshCatalog(picker=false,resetScroll=false){
  const prefix=picker?'picker':'catalog',f=picker?pickerFilters:filters;
  const scope=f.search.trim()?'all':f.scope;
  $('#'+prefix+'-results').innerHTML=picker?pickerResults():catalogResults();
  document.querySelectorAll(`[data-action="${prefix}-scope"]`).forEach(el=>{const on=el.dataset.scope===scope;el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on));});
  document.querySelectorAll(`[data-action="${prefix}-group"]`).forEach(el=>{const on=el.dataset.group===f.group;el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on));});
  const count=Number(f.group!=='Tous')+Number(f.equipment!=='Tous');
  const toggle=document.querySelector(`[data-action="toggle-filters"][data-prefix="${prefix}"]`);
  toggle.classList.toggle('active',!!count);toggle.setAttribute('aria-label',count?`Filtres actifs : ${count}`:'Filtres');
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
  return `<div class="no-results"><span class="empty-search-icon">${icon(recent?'history':'search')}</span><h3>${recent?'Tes exercices, au même endroit':'Aucun résultat'}</h3><p>${recent?'Après ta première séance, retrouve ici les exercices que tu as réalisés.':'Essaie un autre nom ou élargis les filtres.'}</p><button class="button secondary" data-action="reset-search" data-prefix="${picker?'picker':'catalog'}">${recent?'Parcourir les exercices':'Réinitialiser la recherche'}</button></div>`;
}

function catalogPage(){
  return `${heading('Exercices',`${catalog.length} mouvements en photos`,`<button class="button secondary heading-scan" data-action="scanner" aria-label="Scanner une machine">${icon('camera')}<span>Scanner une machine</span></button>`)}<div class="catalog-scroll-start" aria-hidden="true"></div><div class="catalog-controls">${toolbar()}</div>${gymBannerMarkup()}<div id="catalog-results">${catalogResults()}</div>`;
}

function exerciseCardMarkup(ex){
  const machineLabel=getGymMachineLabel(ex.id,state.gymProfile),best=progression(state.sessions,ex.id).at(-1);
  return `<article class="exercise-row"><button class="exercise-row-main" data-action="exercise" data-id="${esc(ex.id)}">${photo(ex)}<span class="exo-texte"><strong>${esc(ex.name)}</strong><small>${esc(ex.group)}, ${esc(ex.equipment.toLowerCase())}</small>${machineLabel?`<small class="gym-machine-tag">${esc(machineLabel)}</small>`:''}${best?`<em>${isBarbell(ex)?platesMiniSvg(best.weight):''}${best.weight?`${fmt(best.weight)} kg × ${best.reps}`:`${best.reps} reps`} la dernière fois</em>`:''}</span></button><button class="add-round" data-action="quick-add" data-id="${esc(ex.id)}" aria-label="Ajouter ${esc(ex.name)} à ma séance">${icon('plus')}</button></article>`;
}

function catalogResults(){
  const list=filtered(filters);
  const searching = filters.search.trim().length > 0;
  const effectiveScope = searching ? 'all' : filters.scope;

  if (!list.length) {
    return emptyCatalogMarkup(filters);
  }

  if (effectiveScope === 'essential' && filters.group === 'Tous' && filters.equipment === 'Tous') {
    return `<p class="results-label">${list.length} exercices essentiels. <button class="text-button" data-action="catalog-scope" data-scope="all">Voir les ${catalog.length} exercices</button></p>` +
      groups.map(g => {
        const gList = list.filter(ex => ex.group === g);
        if (!gList.length) return '';
        return `<section class="catalog-group-section"><div class="catalog-group-header"><h2>${esc(g)}</h2><span>${gList.length} exercices</span></div><div class="exercise-grid">${gList.map(exerciseCardMarkup).join('')}</div></section>`;
      }).join('');
  }

  const shown = list.slice(0, filters.limit);
  const more = list.length - shown.length;
  return `<p class="results-label">${plural(list.length,'exercice')}${effectiveScope==='recent'?' de tes dernières séances':''}</p><div class="exercise-grid">${shown.map(exerciseCardMarkup).join('')}</div>${more>0?`<div class="load-more-wrap"><button class="button secondary" data-action="catalog-more">Afficher ${Math.min(60,more)} exercices de plus (${more} restants)</button></div>`:''}`;
}

let modalOpener=null;
function openModal(title,body,actions='',eyebrow='TON CARNET',kind='other'){
  if(modalKind==='pose-coach')stopPoseCoach();
  if(!$('#modal').open)modalOpener=document.activeElement;
  modalKind=kind;$('#modal').dataset.kind=kind;$('#modal-content').innerHTML=`<header class="modal-header"><div class="sheet-grabber" aria-hidden="true"></div><div><h2 id="modal-title" tabindex="-1">${title}</h2></div><button class="icon-button" data-action="close-modal" aria-label="Fermer">${icon('close')}</button></header><div class="modal-body">${body}</div>${actions?`<footer class="modal-actions">${actions}</footer>`:''}`;
  if(!$('#modal').open)$('#modal').showModal();$('.modal-body').scrollTop=0;
  // Sans rien à activer dedans, un texte qui défile doit pouvoir prendre le focus pour défiler au clavier.
  if(!/<(button|a|input|select|textarea|summary|video)\b/.test(body))$('.modal-body').setAttribute('tabindex','0');
  $('#modal-title').focus({preventScroll:true});
}
function closeModal(){stopPoseCoach();$('#modal').close();$('#modal-content').innerHTML='';modalKind=null;confirmAction=null;pendingImport=null;returnToScanner=false;if(modalOpener?.isConnected)modalOpener.focus({preventScroll:true});modalOpener=null;}
function confirm(title,message,fn,label='Confirmer'){
  confirmAction=fn;openModal(esc(title),`<p class="confirm-copy">${esc(message)}</p>`,`<button class="button ghost" data-action="close-modal">Annuler</button><button class="button primary" data-action="confirm">${esc(label)}</button>`,'À CONFIRMER','confirm');
}
function exercisePhotosMarkup(ex){
  return `<div class="exercise-photos">${ex.images.map((src,i)=>{const label=esc(ex.imageLabels?.[i]||(i?'Arrivée':'Départ'));return `<figure class="exercise-photo"><img src="${esc(src)}" alt="${esc(ex.name)} : ${label}"><figcaption>${label}</figcaption></figure>`;}).join('')}</div>`;
}
function exerciseVideoMarkup(videoId, ex){
  return `<div class="exercise-video-wrap"><iframe class="exercise-video-frame" src="https://www.youtube-nocookie.com/embed/${esc(videoId)}?autoplay=1&rel=0&modestbranding=1&playsinline=1" title="Démonstration vidéo : ${esc(ex.name)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe><button class="video-back-photos" data-action="show-photos" data-id="${esc(ex.id)}">Revenir aux photos</button></div>`;
}
async function playExerciseVideo(id){
  const ex=byId.get(id) || scannerState.matchedExercises.find(e=>e.id===id);
  if(!ex)return;
  const stage=$('#exercise-media-stage');
  const btn=document.querySelector('[data-action="play-video"]');
  if(!stage)return;
  if(ex.youtubeId){
    stage.innerHTML=exerciseVideoMarkup(ex.youtubeId,ex);
    if(btn)btn.innerHTML=`${icon('book')}Voir les photos`;
    if(btn)btn.dataset.action='show-photos';
    return;
  }
  stage.innerHTML=`<div class="exercise-video-loading"><div class="scanner-spinner"></div><p>Chargement de la vidéo de démonstration…</p></div>`;
  try{
    const res=await fetch(`/api/exercise-video?q=${encodeURIComponent(ex.englishName||ex.name)}`);
    const data=await res.json().catch(()=>null);
    if(!res.ok||!data?.videoId)throw new Error(data?.error||'Vidéo indisponible pour cet exercice.');
    ex.youtubeId=data.videoId;
    if($('#exercise-media-stage')){
      $('#exercise-media-stage').innerHTML=exerciseVideoMarkup(ex.youtubeId,ex);
      if(btn){btn.innerHTML=`${icon('book')}Voir les photos`;btn.dataset.action='show-photos';}
    }
  }catch(err){
    if($('#exercise-media-stage'))$('#exercise-media-stage').innerHTML=exercisePhotosMarkup(ex);
    toast(err.message||'Impossible de charger la vidéo.');
  }
}
function showExercisePhotos(id){
  const ex=byId.get(id) || scannerState.matchedExercises.find(e=>e.id===id);
  if(!ex)return;
  const stage=$('#exercise-media-stage');
  if(stage)stage.innerHTML=exercisePhotosMarkup(ex);
  const btn=document.querySelector('[data-action="show-photos"]');
  if(btn){btn.innerHTML=`${icon('play')}Voir la vidéo`;btn.dataset.action='play-video';}
}
// Ce que le carnet sait de cet exercice : record et dernières séances.
function exerciseRecordMarkup(ex){
  const points=progression(state.sessions,ex.id);
  if(!points.length)return '';
  const useReps=points.every(p=>p.weight===0),best=[...points].sort((a,b)=>b.weight-a.weight||b.reps-a.reps)[0],value=useReps?best.reps:best.weight;
  return `<section class="fiche-record"><h3>Ton record</h3><p class="fiche-chiffre">${fmt(value)}<small> ${useReps?'reps':weightLabel(ex)}</small></p>${loadDrawing(ex,value,0)}<ul>${[...points].reverse().slice(0,3).map(p=>`<li><span>${esc(formatDate(p.date))}</span><b>${useReps?`${p.reps} reps`:`${fmt(p.weight)} kg × ${p.reps}`}</b></li>`).join('')}</ul></section>`;
}
function exerciseModal(id, fromScanner=false){
  const ex=byId.get(id) || scannerState.matchedExercises.find(e=>e.id===id);
  if(!ex)return;
  returnToScanner = fromScanner;
  openModal(
    esc(ex.name),
    `<div class="fiche"><div id="exercise-media-stage">${exercisePhotosMarkup(ex)}</div>
      <div class="fiche-texte"><p class="muscle-tags">${ex.muscles.map(m=>`<span>${esc(m)}</span>`).join('')}<span>${esc(ex.equipment)}</span></p>
        <ol class="steps">${ex.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
        <p class="exercise-tip">${icon('info')}<span>${esc(ex.tip)}</span></p>
        <p class="source-note">${ex.englishName&&ex.englishName!==ex.name?`En anglais : ${esc(ex.englishName)}. `:''}Photos : <a href="${esc(ex.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(ex.sourceName||'Free Exercise DB')}</a>.</p></div>
      ${exerciseRecordMarkup(ex)}</div>`,
    `${fromScanner?`<button class="button ghost" data-action="back-to-scanner">Retour à la machine</button>`:''}<button class="button ghost" data-action="pose-coach" data-id="${ex.id}">${icon('camera')}Coach mouvement</button><button class="button secondary" data-action="play-video" data-id="${ex.id}">${icon('play')}Voir la vidéo</button><button class="button primary" data-action="quick-add" data-id="${ex.id}">${icon('plus')}Ajouter à ma séance</button>`,
    '',
    'exercise'
  );
}

// Camera coach: explicit setup, local analysis, and exercise-specific guidance.
function poseCoachModalMarkup(ex){
  const profile=getPoseProfile(ex);
  const guide=`<details class="pose-reference" ${profile.supported?'':'open'}><summary>${icon('book')}Les positions de référence${icon('chevron')}</summary><div>${exercisePhotosMarkup(ex)}<ol class="steps">${ex.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><p class="exercise-tip">${icon('info')}<span>${esc(ex.tip)}</span></p></div></details>`;
  if(!profile.supported)return `<div class="pose-coach-shell"><div class="pose-setup"><h3>Les repères pour ce mouvement</h3><p>${esc(profile.cue)}</p><p>Utilise les deux positions et les conseils ci-dessous pour comparer ton exécution.</p></div>${guide}</div>`;
  return `<div class="pose-coach-shell">
    <div class="pose-setup"><h3>Installe-toi ${profile.view==='front'?'de face':'de profil'}</h3><p>${esc(profile.setup)}</p><p class="pose-local-note">${icon('lock')}La vidéo reste sur cet appareil.</p></div>
    <div class="pose-stage">
      <video id="pose-video" playsinline muted aria-label="Aperçu de ton mouvement"></video>
      <canvas id="pose-canvas" aria-hidden="true"></canvas>
      <div id="pose-loading-overlay" class="pose-loading-overlay">
        <span id="pose-spinner" class="scanner-spinner" hidden></span>
        <span class="pose-camera-mark">${icon('camera')}</span>
        <p id="pose-stage-message">Active la caméra ou choisis une vidéo.</p>
      </div>
      <span id="pose-source-label" class="pose-source-label" hidden>Caméra active</span>
    </div>
    <div class="pose-controls">
      <button class="button primary" id="pose-start-btn" data-action="pose-start">${icon('camera')}Activer la caméra</button>
      <button class="button secondary" data-action="pose-upload-video">${icon('upload')}Importer une vidéo</button>
      <button class="button secondary" id="pose-stop-btn" data-action="pose-stop" hidden>${icon('pause')}Arrêter le suivi</button>
    </div>
    <div id="pose-error" class="pose-error" role="alert" hidden></div>
    <div class="pose-toolbar-actions">
      <button class="button ghost small" data-action="pose-flip-camera">${icon('repeat')}${poseCoachState.facingMode==='user'?'Caméra avant':'Caméra arrière'}</button>
      <button class="button ghost small" data-action="pose-toggle-voice" aria-pressed="${poseCoachState.voiceEnabled}">Voix ${poseCoachState.voiceEnabled?'activée':'désactivée'}</button>
      <button class="button ghost small" data-action="pose-reset">Remettre à zéro</button>
    </div>
    <div id="pose-feedback-bar" class="pose-feedback-bar neutral" role="status">Le suivi attend le démarrage. ${esc(profile.cue)}</div>
    <div class="pose-metrics-grid">
      <div class="pose-metric-box"><small>Répétitions détectées</small><strong id="pose-reps">0</strong><span>Cycle complet, aller + retour</span></div>
      <div class="pose-metric-box"><small>Angle observé</small><strong id="pose-angle">—</strong><span id="pose-phase">En attente</span></div>
    </div>
    <div class="pose-range"><div><span>Progression du mouvement</span><strong id="pose-rom-text">—</strong></div><div class="pose-rom-bar"><span id="pose-rom-fill" style="width:0%"></span></div></div>
    <ul id="pose-checks" class="pose-checks"></ul>
    <p class="pose-limit">Le suivi mesure les articulations visibles. Il ne certifie pas la bonne exécution, la position du dos ou la sécurité de la charge.</p>
    ${guide}
  </div>`;
}
function updatePoseCoachHud(ev){
  if(modalKind!=='pose-coach')return;
  poseCoachState.reps=ev.reps;
  const repsEl=$('#pose-reps');if(repsEl)repsEl.textContent=String(ev.reps);
  const angleEl=$('#pose-angle');if(angleEl)angleEl.textContent=ev.detected?`${ev.angle}°`:'—';
  const romFill=$('#pose-rom-fill');if(romFill)romFill.style.width=`${ev.romPercent??0}%`;
  const romText=$('#pose-rom-text');if(romText)romText.textContent=ev.romPercent===null?'—':`${ev.romPercent}%`;
  const phases={waiting:'Position de départ',calibrating:'Cadrage en cours',ready:'Prêt, commence le mouvement',moving:'Mouvement en cours',target:'Amplitude atteinte, reviens'};
  const phase=$('#pose-phase');if(phase)phase.textContent=phases[ev.phase]||'En attente';
  const bar=$('#pose-feedback-bar');
  if(bar){bar.className=`pose-feedback-bar ${ev.status}`;bar.textContent=ev.feedback;}
  const checks=$('#pose-checks');
  if(checks)checks.innerHTML=(ev.checks||[]).map(c=>`<li class="${c.ok?'tracked':'attention'}">${icon(c.ok?'check':'info')}${esc(c.label)}</li>`).join('');
  const saveBtn=$('#pose-save-reps-btn');
  if(saveBtn){saveBtn.disabled=!Number.isInteger(ev.reps)||ev.reps<1;saveBtn.textContent=`Reporter ${ev.reps} rép. dans ma série`;}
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
  const start=$('#pose-start-btn');if(start){start.hidden=active;start.textContent=status==='error'?'Réessayer':poseCoachState.videoFile?'Relancer la vidéo':'Activer la caméra';}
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
  updatePoseCoachHud({reps:0,detected:false,angle:null,romPercent:null,phase:'waiting',status:'neutral',feedback:'En attente du suivi…',checks:[]});
  await startPoseCoach({
    exercise:ex,videoEl,canvasEl,facingMode:poseCoachState.facingMode,videoFile:poseCoachState.videoFile,voiceEnabled:poseCoachState.voiceEnabled,
    onStatus:(status,message)=>{if(current())updatePoseCoachStatus(status,message);},
    onUpdate:ev=>{if(current())updatePoseCoachHud(ev);},
    onError:error=>{
      if(!current())return;
      updatePoseCoachStatus('error','Suivi indisponible');
      const message=poseCoachErrorMessage(error),errorEl=$('#pose-error');
      errorEl.textContent=message;errorEl.hidden=false;
      $('#pose-feedback-bar').textContent='Aucune analyse en cours.';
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
    `Coach mouvement : ${esc(ex.name)}`,poseCoachModalMarkup(ex),
    `<button class="button ghost" data-action="exercise" data-id="${esc(ex.id)}">Retour à l’exercice</button>${entryId&&supported?`<button class="button primary" id="pose-save-reps-btn" data-action="pose-save-set" disabled>Reporter 0 rép. dans ma série</button>`:!entryId?`<button class="button primary" data-action="quick-add" data-id="${esc(ex.id)}">${icon('plus')}Ajouter à ma séance</button>`:''}`,
    'TON MOUVEMENT EN DIRECT','pose-coach'
  );
  if(videoFile&&supported)launchPoseCoachStream();
}
function savePoseCoachRepsToSet(){
  const entry=getEntry(poseCoachState.entryId),reps=poseCoachState.reps;
  if(!entry||!Number.isInteger(reps)||reps<1)return;
  const targetSet=entry.sets.find(s=>!s.completed);
  if(!targetSet){toast('Toutes les séries sont déjà terminées. Ajoute une série pour reporter ces répétitions.');return;}
  targetSet.reps=reps;
  const ex=byId.get(entry.exerciseId);
  if(targetSet.weight===null&&ex?.weightMode==='bodyweight')targetSet.weight=0;
  changed();closeModal();render();
  toast(`${reps} répétition${reps>1?'s':''} reportée${reps>1?'s':''}. Vérifie puis coche ta série.`);
}

let pendingExercises=new Set();
function pickerItemMarkup(ex, selected){
  return `<button class="picker-item ${selected.has(ex.id)||pendingExercises.has(ex.id)?'selected':''}" data-action="pick" data-id="${ex.id}" aria-pressed="${selected.has(ex.id)||pendingExercises.has(ex.id)}" ${selected.has(ex.id)?'disabled':''}>${photo(ex)}<span><strong>${esc(ex.name)}</strong><small>${esc(ex.group)}, ${esc(ex.equipment.toLowerCase())}</small></span>${icon(selected.has(ex.id)||pendingExercises.has(ex.id)?'check':'plus')}</button>`;
}

function pickerResults(){
  const list=filtered(pickerFilters),selected=new Set(activeSession()?.exercises.map(e=>e.exerciseId));
  const searching = pickerFilters.search.trim().length > 0;
  const effectiveScope = searching ? 'all' : pickerFilters.scope;

  if (!list.length) {
    return emptyCatalogMarkup(pickerFilters,true);
  }

  if (effectiveScope === 'essential' && pickerFilters.group === 'Tous' && pickerFilters.equipment === 'Tous') {
    return groups.map(g => {
      const gList = list.filter(ex => ex.group === g);
      if (!gList.length) return '';
      return `<div class="picker-group-block"><div class="picker-group-title"><strong>${esc(g)}</strong></div><div class="picker-grid">${gList.map(ex => pickerItemMarkup(ex, selected)).join('')}</div></div>`;
    }).join('') + `<div class="picker-more-footer"><button class="button ghost small" data-action="picker-scope" data-scope="all">Voir les ${catalog.length} exercices</button></div>`;
  }

  const shown = list.slice(0, pickerFilters.limit);
  const more = list.length - shown.length;
  return `<div class="picker-grid">${shown.map(ex=>pickerItemMarkup(ex, selected)).join('')}</div>${more>0?`<div class="picker-more-footer"><button class="button secondary small" data-action="picker-more">Afficher ${Math.min(60,more)} résultats supplémentaires (${more} restants)</button></div>`:''}`;
}

function pickerModal(){
  pendingExercises=new Set();
  const selected=new Set(activeSession()?.exercises.map(e=>e.exerciseId));
  const hasRecent=recentExerciseIds().some(id=>!selected.has(id));
  pickerFilters={search:'',group:'Tous',equipment:'Tous',scope:hasRecent?'recent':'essential',limit:60};
  openModal('Ajouter des exercices',`<div class="catalog-controls">${toolbar(true)}</div><div id="picker-results">${pickerResults()}</div>`,`<div id="picker-selection" class="picker-selection" aria-label="Exercices sélectionnés" hidden></div><button class="button primary" data-action="picker-add" disabled>Choisir des exercices</button>`,'AJOUTER DES EXERCICES','picker');
}

function updatePickerSelection(){
  const selection=$('#picker-selection');
  selection.hidden=!pendingExercises.size;
  selection.innerHTML=[...pendingExercises].map(id=>`<button data-action="unpick" data-id="${esc(id)}" aria-label="Retirer ${esc(byId.get(id).name)} de la sélection"><span>${esc(byId.get(id).name)}</span>${icon('close')}</button>`).join('');
  const add=document.querySelector('[data-action="picker-add"]');
  add.disabled=!pendingExercises.size;
  add.textContent=pendingExercises.size?`Ajouter ${pendingExercises.size} exercice${pendingExercises.size>1?'s':''}`:'Choisir des exercices';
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

// Mode visiteur : photos d'exemple et réponses du modèle enregistrées (scripts/scanner/record-examples.mjs),
// rapprochées du catalogue par le code normal. Aucun appel à /api/recognize-machine.
let scannerExamples=null;
async function loadScannerExamples(){
  try{
    const response=await fetch('./data/scanner-examples.json');if(!response.ok)throw new Error();
    scannerExamples=await response.json();
  }catch{scannerState.error='Les photos d’exemple ne se chargent pas. Vérifie ta connexion puis rouvre le scanner.';}
  if(modalKind==='scanner'&&scannerState.status==='idle')renderScannerModal();
}
function openScannerExample(id){
  const example=scannerExamples?.examples.find(e=>e.id===id);if(!example)return;
  scannerState={...scannerState,status:'done',imageDataUrl:example.image,error:null,missingKey:false,result:example.result,example,matchedExercises:matchRecognizedExercises(example.result,catalog)};
  renderScannerModal();
}
function scannerRecordedNote(){
  return `Réponse de ${esc(scannerExamples.model)} enregistrée le ${esc(formatDate(scannerExamples.recordedAt,{day:'numeric',month:'long',year:'numeric'}))}, affichée sans retouche.`;
}
function scannerExamplesMarkup(){
  return `<div class="scanner-intro">
    <div class="scanner-examples-intro"><h3>Choisis une photo d’exemple</h3>
      <p>En mode visiteur, le scanner rejoue l’analyse de photos déjà soumises au modèle. ${scannerExamples?scannerRecordedNote():''}</p></div>
    ${scannerState.error?`<div class="storage-alert">${esc(scannerState.error)}</div>`:''}
    <div class="scanner-examples">${(scannerExamples?.examples||[]).map(e=>`<button class="scanner-example" data-action="scanner-example" data-id="${esc(e.id)}"><img src="${esc(e.image)}" alt=""><span>${esc(e.alt)}</span></button>`).join('')}</div>
  </div>`;
}

function scannerMarkup(){
  const selectedIds = new Set(activeSession()?.exercises.map(e => e.exerciseId));
  const savedKey = getStoredGeminiKey();

  if (scannerState.status === 'analyzing') {
    return `<div class="scanner-stage">
      ${scannerState.imageDataUrl ? `<div class="scanner-preview analyzing"><img src="${esc(scannerState.imageDataUrl)}" alt="Photo de la machine"><div class="scanner-scanline"></div></div>` : ''}
      <div class="scanner-loading">
        <div class="scanner-spinner"></div>
        <h3>Analyse de ta machine en cours…</h3>
        <p>Identification du poste et recherche des exercices compatibles parmi les ${catalog.length} mouvements du carnet.</p>
      </div>
    </div>`;
  }

  if (scannerState.status === 'done' && scannerState.result) {
    const r = scannerState.result;
    const exercises = scannerState.matchedExercises;
    return `<div class="scanner-results">
      <div class="scanner-machine-card panel">
        ${scannerState.imageDataUrl ? `<img class="scanner-machine-thumb" src="${esc(scannerState.imageDataUrl)}" alt="Photo prise">` : ''}
        <div class="scanner-machine-info">
          ${r.isGymEquipment === false ? '<p>Photo non reconnue</p>' : ''}
          <h3>${esc(r.machineName || 'Équipement détecté')}</h3>
          ${r.englishMachineName && r.englishMachineName !== r.machineName ? `<small class="muted">${esc(r.englishMachineName)}</small>` : ''}
          <p>${esc(r.summary || '')}</p>
          ${scannerState.example ? `<small class="scanner-credit muted">${scannerRecordedNote()} Photo : <a href="${esc(scannerState.example.source)}" target="_blank" rel="noopener noreferrer">${esc(scannerState.example.author)}</a>, <a href="${esc(scannerState.example.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(scannerState.example.license)}</a>.</small>` : ''}
          ${r.setupTip ? `<div class="scanner-setup-tip">${icon('info')}<span>${esc(r.setupTip)}</span></div>` : ''}
        </div>
      </div>

      ${exercises.length ? `
        <div class="scanner-proposals-header">
          <div>
            <h3>À faire sur cette machine</h3>
            
          </div>
          <span class="scanner-count-badge">${exercises.length} proposé${exercises.length > 1 ? 's' : ''}</span>
        </div>
        <div class="scanner-proposals-list">
          ${exercises.map(ex => {
            const added = selectedIds.has(ex.id);
            return `<article class="scanner-proposal-card ${added ? 'is-added' : ''}">
              <button class="scanner-proposal-img" data-action="scanner-exercise-detail" data-id="${ex.id}" aria-label="Voir la démonstration de ${esc(ex.name)}">
                <img src="${media(ex)}" alt="${esc(ex.name)}" loading="lazy">
              </button>
              <div class="scanner-proposal-body">
                <div class="scanner-proposal-top">
                  <span class="scanner-badge ${ex.isPrimary ? 'primary' : ''}">${ex.isPrimary ? 'Exercice principal' : 'Variante possible'}</span>
                  <span class="scanner-group-tag">${esc(ex.muscles.slice(0, 2).join(', '))}</span>
                </div>
                <h4>${esc(ex.name)}</h4>
                <p class="scanner-howto">${esc(ex.machineHowTo || ex.tip)}</p>
                <div class="scanner-proposal-actions">
                  <button class="text-button" data-action="scanner-exercise-detail" data-id="${ex.id}">Voir les étapes ${icon('external')}</button>
                  <button class="button ${added ? 'secondary' : 'primary'} small" data-action="scanner-add-exercise" data-id="${ex.id}" ${added ? 'disabled' : ''}>
                    ${icon(added ? 'check' : 'plus')}${added ? 'Ajouté à ma séance' : 'Ajouter cet exercice'}
                  </button>
                </div>
              </div>
            </article>`;
          }).join('')}
        </div>
      ` : `
        <div class="no-results">
          <p>Aucun exercice correspondant n’a pu être identifié sur cette photo. Essaie de reprendre la machine de façon plus visible.</p>
        </div>
      `}
    </div>`;
  }

  if(isVisitor())return scannerExamplesMarkup();

  return `<div class="scanner-intro">
    ${scannerState.imageDataUrl ? `<div class="scanner-preview"><img src="${esc(scannerState.imageDataUrl)}" alt="Aperçu de la machine"></div>` : `
      <div class="scanner-dropzone">
        <div class="scanner-camera-badge">${icon('camera')}</div>
        <h3>Prends ta machine en photo</h3>
        <p>Cadre la machine en entier. L’IA la reconnaît et te propose les exercices à faire dessus.</p>
      </div>
    `}
    ${scannerState.error ? `<div class="storage-alert" style="margin-top:14px">${esc(scannerState.error)}</div>` : ''}
    ${scannerState.missingKey ? `
      <div class="scanner-key-box panel">
        <h4>Utiliser ta propre clé Gemini</h4>
        <p class="muted">Si tu as une clé API Google Gemini, colle-la ici pour analyser ta photo. Elle reste enregistrée sur cet appareil.</p>
        <div class="scanner-key-row">
          <input type="password" id="scanner-gemini-key" aria-label="Clé API Gemini" placeholder="AIzaSy..." value="${esc(savedKey)}" autocomplete="off">
          <button class="button primary small" data-action="scanner-retry-with-key">Analyser la photo</button>
        </div>
      </div>
    ` : ''}
    <div class="scanner-capture-buttons">
      <button class="button primary" data-action="trigger-camera">${icon('camera')}Prendre une photo</button>
      <button class="button secondary" data-action="trigger-gallery">${icon('upload')}Choisir une photo</button>
    </div>
  </div>`;
}

function scannerFooterMarkup(){
  if (scannerState.status === 'done') {
    return `<button class="button ghost" data-action="scanner-reset">${icon('camera')}Scanner une autre machine</button><button class="button primary" data-action="scanner-finish">Voir ma séance ${icon('arrow')}</button>`;
  }
  return `<button class="button ghost" data-action="close-modal">Fermer</button>`;
}

function renderScannerModal(){
  openModal('Scanner une machine', `<div id="scanner-container">${scannerMarkup()}</div>`, scannerFooterMarkup(), '', 'scanner');
}

function scannerModal(reset=false){
  if (reset || scannerState.status === 'analyzing') {
    scannerState = {status:'idle',imageDataUrl:null,mimeType:'image/jpeg',error:null,missingKey:false,result:null,matchedExercises:[]};
  }
  renderScannerModal();
  if(isVisitor()&&!scannerExamples)loadScannerExamples();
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
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve({ dataUrl, mimeType: 'image/jpeg' });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function analyzeMachinePhoto(dataUrl, mimeType='image/jpeg'){
  if(isVisitor())return;
  scannerState = {
    ...scannerState,
    status: 'analyzing',
    imageDataUrl: dataUrl,
    mimeType,
    error: null,
    missingKey: false
  };
  renderScannerModal();

  const catalogIndex = buildMachineCatalogIndex(catalog);
  const storedKey = getStoredGeminiKey();

  try {
    const response = await fetch('/api/recognize-machine', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64: dataUrl,
        mimeType,
        catalogIndex,
        apiKey: storedKey || undefined
      })
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      if (data?.missingKey) {
        scannerState.status = 'idle';
        scannerState.missingKey = true;
        scannerState.error = data.error;
        renderScannerModal();
        return;
      }
      throw new Error(data?.error || 'Impossible d’analyser la photo pour le moment.');
    }

    const matched = matchRecognizedExercises(data, catalog);
    scannerState.status = 'done';
    scannerState.result = data;
    scannerState.matchedExercises = matched;
    renderScannerModal();
  } catch (error) {
    scannerState.status = 'idle';
    scannerState.error = error.message || 'Erreur lors de l’analyse de la photo.';
    renderScannerModal();
  }
}

function weightLabel(ex){return ex.weightMode==='per-dumbbell'?'kg / haltère':ex.weightMode==='bodyweight'?'kg ajoutés':'kg';}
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
      ${deltas.map(d=>`<button type="button" class="quick-step-btn" data-action="quick-step" data-delta="${d}" aria-label="${d>0?'Ajouter':'Retirer'} ${fmt(Math.abs(d))}${unit}">${d>0?'+'+fmt(d):fmt(d)}</button>`).join('')}
      ${isWeight?`<button type="button" class="quick-step-btn next" data-action="quick-next-field" aria-label="Passer aux répétitions">Reps</button>`:''}
      <button type="button" class="quick-step-btn validate" data-action="quick-validate-set">${icon('check')}Valider</button>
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
  toast('Valeurs de la dernière séance copiées.');
}
function setRow(s,index,entry,ex,previous){
  const p=previous?.sets[index];
  const prevCell=p?`<button type="button" class="previous-set copyable" data-action="copy-prev-set" data-entry="${entry.id}" data-set="${s.id}" data-weight="${p.weight}" data-reps="${p.reps}" title="Toucher pour copier ${fmt(p.weight)} × ${p.reps}">${fmt(p.weight)} × ${p.reps}</button>`:`<span class="previous-set">—</span>`;
  return `<div class="set-row ${s.completed?'completed':''}" data-set-row="${s.id}"><span class="set-number">${index+1}</span>${prevCell}<input type="text" inputmode="decimal" data-set="${s.id}" data-field="weight" data-entry="${entry.id}" aria-label="Charge en ${weightLabel(ex)}, série ${index+1}, ${esc(ex.name)}" value="${s.weight===null?'':fmt(s.weight).replace(/\s/g,'')}" placeholder="${ex.weightMode==='bodyweight'?'0':'—'}" autocomplete="off" enterkeyhint="next"><input type="text" inputmode="numeric" data-set="${s.id}" data-field="reps" data-entry="${entry.id}" aria-label="Répétitions, série ${index+1}, ${esc(ex.name)}" value="${s.reps??''}" placeholder="—" autocomplete="off"><button class="complete-set" data-action="complete-set" data-entry="${entry.id}" data-set="${s.id}" aria-label="Valider la série ${index+1} de ${esc(ex.name)}" aria-pressed="${s.completed}">${icon('check')}</button><button class="remove-set" data-action="remove-set" data-entry="${entry.id}" data-set="${s.id}" aria-label="Supprimer la série ${index+1} de ${esc(ex.name)}">${icon('close')}</button></div>`;
}
function workoutCard(entry){
  const ex=byId.get(entry.exerciseId),previous=lastPerformance(state.sessions,ex.id,activeSession().id);
  const rest=exerciseRestSeconds(ex.id,state.settings);
  const done=entry.sets.filter(s=>s.completed).length,collapsed=collapsedExercises.has(entry.id);
  return `<section class="workout-card panel ${collapsed?'is-collapsed':''}" data-workout-entry="${entry.id}">
    <div class="workout-card-header"><button class="exercise-thumbnail" data-action="exercise" data-id="${ex.id}" aria-label="Démonstration de ${esc(ex.name)}">${photo(ex)}</button>
      <div class="workout-card-title"><button class="workout-name" data-action="exercise" data-id="${ex.id}">${esc(ex.name)}</button><p class="exercise-completion">${done} sur ${plural(entry.sets.length,'série')}</p></div>
      <button class="icon-button exercise-more" data-action="exercise-options" data-entry="${entry.id}" aria-label="Options de ${esc(ex.name)}" aria-haspopup="dialog">${icon('more')}</button>
    </div>
    <div id="workout-body-${entry.id}" class="workout-card-body" ${collapsed?'hidden':''}>
    <div class="exercise-context">${editing?'':`<button class="text-button rest-chip" data-action="exercise-rest" data-entry="${entry.id}">${icon('timer')}Repos ${rest?timeFormat(rest):'désactivé'}</button>`}<button class="text-button previous-link" data-action="exercise-history" data-entry="${entry.id}">${icon('history')}${previous?'Dernière séance':'Historique'}</button></div>
    <div class="manage-sets-header"><span>Gestion des séries</span><button class="text-button" data-action="manage-sets" data-entry="${entry.id}">Terminé</button></div>
    <div class="set-header"><span>Série</span><span><abbr title="Dernière séance">Préc.</abbr></span><span>${weightLabel(ex)}</span><span>Reps</span><span>Fait</span><span></span></div>
    ${entry.sets.map((set,i)=>setRow(set,i,entry,ex,previous)).join('')}
    <button class="add-set" data-action="add-set" data-id="${entry.id}">${icon('plus')}Ajouter une série</button>
    </div>
    <button class="exercise-fold" data-action="fold-exercise" data-entry="${entry.id}" aria-controls="workout-body-${entry.id}" aria-expanded="${!collapsed}" ${done===entry.sets.length||collapsed?'':'hidden'}><span>${icon('check')}Séries terminées</span><span class="fold-label">${collapsed?'Afficher':'Replier'}</span>${icon('chevron')}</button>
  </section>`;
}
function syncExercisePresentation(entry){
  const card=document.querySelector(`[data-workout-entry="${entry.id}"]`);if(!card)return;
  const done=entry.sets.filter(s=>s.completed).length,collapsed=collapsedExercises.has(entry.id);
  card.classList.toggle('is-collapsed',collapsed);
  card.querySelector('.exercise-completion').textContent=`${done} sur ${plural(entry.sets.length,'série')}`;
  card.querySelector('.workout-card-body').hidden=collapsed;
  const fold=card.querySelector('.exercise-fold');fold.hidden=done!==entry.sets.length&&!collapsed;
  fold.setAttribute('aria-expanded',String(!collapsed));fold.querySelector('.fold-label').textContent=collapsed?'Afficher':'Replier';
}
function revealExercise(entryId){
  collapsedExercises.delete(entryId);
  const entry=getEntry(entryId);if(entry)syncExercisePresentation(entry);
}
function exerciseOptions(entryId){
  const entry=getEntry(entryId);if(!entry)return;
  const ex=byId.get(entry.exerciseId),index=activeSession().exercises.indexOf(entry);
  openModal(esc(ex.name),`<div class="action-list">
    <button data-action="exercise" data-id="${ex.id}">${icon('play')}Voir le mouvement${icon('chevron')}</button>
    <button data-action="exercise-history" data-entry="${entry.id}">${icon('history')}Mes dernières performances${icon('chevron')}</button>
    <button data-action="manage-sets" data-entry="${entry.id}">${icon('edit')}Modifier les séries${icon('chevron')}</button>
    <div class="order-actions"><button data-action="move-exercise" data-entry="${entry.id}" data-direction="-1" ${index===0?'disabled':''}>↑ Monter</button><button data-action="move-exercise" data-entry="${entry.id}" data-direction="1" ${index===activeSession().exercises.length-1?'disabled':''}>↓ Descendre</button></div>
    <button data-action="pose-coach" data-id="${ex.id}" data-entry="${entry.id}">${icon('camera')}Coach avec caméra${icon('chevron')}</button>
    <button class="destructive-action" data-action="remove-exercise" data-id="${entry.id}">${icon('trash')}Retirer cet exercice</button>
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
  openModal(esc(ex.name),logs.length?`<p class="sheet-description">Tes ${logs.length} dernières séances avec cet exercice.</p><div class="exercise-history-list">${logs.map(({session,sets})=>`<section><div class="section-heading"><h3>${esc(formatDate(session.date,{day:'numeric',month:'short',year:'numeric'}))}</h3><span>${sets.length} séries</span></div><p>${esc(session.name)}</p><div class="previous-performance-list">${sets.map((set,i)=>`<div><span>${i+1}</span><strong>${fmt(set.weight)} ${weightLabel(ex)}</strong><span>× ${set.reps} reps</span></div>`).join('')}</div></section>`).join('')}</div>`:'<div class="empty-history"><p>Pas encore de séance enregistrée pour cet exercice.</p><span>Tes séries réalisées apparaîtront ici après la fin de ta séance.</span></div>',`<button class="button primary" data-action="close-modal">Revenir à ma séance</button>`,'','exercise-history');
}
function exerciseRestModal(entryId){
  const entry=getEntry(entryId);if(!entry)return;
  const ex=byId.get(entry.exerciseId),rest=exerciseRestSeconds(ex.id,state.settings);
  openModal('Repos entre les séries',`<p class="sheet-description">${esc(ex.name)}. Ce réglage sera conservé pour tes prochaines séances.</p><div class="rest-choices">${[0,30,60,90,120,150,180,240,300].map(seconds=>`<button class="${seconds===rest?'selected':''}" data-action="set-exercise-rest" data-entry="${entry.id}" data-seconds="${seconds}" aria-pressed="${seconds===rest}">${seconds?timeFormat(seconds):'Sans repos'}</button>`).join('')}</div><p class="sheet-description">Le repos démarre à la validation d’une série. Un repos déjà lancé garde sa durée.</p><button class="text-button" data-action="set-exercise-rest" data-entry="${entry.id}" data-seconds="default">Revenir au réglage par défaut</button>`, `<button class="text-button" data-action="rest-notifications">Activer les alertes</button><button class="button primary" data-action="start-exercise-rest" data-entry="${entry.id}">${icon('play')}Démarrer ${timeFormat(rest||state.settings.restSeconds)}</button>`,'','exercise-rest');
}
function setExerciseRest(entryId,value){
  const entry=getEntry(entryId);if(!entry)return;
  if(value!=='default'&&(!Number.isInteger(Number(value))||Number(value)<0||Number(value)>600))return;
  state.settings.exerciseRest??={};
  if(value==='default')delete state.settings.exerciseRest[entry.exerciseId];else state.settings.exerciseRest[entry.exerciseId]=Number(value);
  persist();closeModal();
  const chip=document.querySelector(`[data-action="exercise-rest"][data-entry="${entryId}"]`),rest=exerciseRestSeconds(entry.exerciseId,state.settings);
  if(chip)chip.innerHTML=`${icon('timer')}Repos ${rest?timeFormat(rest):'désactivé'}`;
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
  const text=Number.isFinite(value)?fmt(value):'—',name=field==='weight'?'la charge':'les répétitions';
  return `<div class="plaque-reglage"><button type="button" data-action="plaque-step" data-key="${field}-moins" data-field="${field}" data-delta="${-step}" aria-label="Diminuer ${name} de ${fmt(step)}">−</button><p class="plaque-chiffre" style="--n:${chars(text)}"><strong>${text}</strong><span>${unit}</span></p><button type="button" data-action="plaque-step" data-key="${field}-plus" data-field="${field}" data-delta="${step}" aria-label="Augmenter ${name} de ${fmt(step)}">+</button></div>`;
}
function plaqueMarkup(session,resting){
  const target=plaqueTarget(session);
  const tally=entry=>`<span class="plaque-coches" aria-hidden="true">${entry.sets.map(s=>`<i class="${s.completed?'faite':''}"></i>`).join('')}</span>`;
  if(!target)return `<p class="plaque-serie"><span>Séance complète</span></p><h2>Toutes les séries sont faites</h2><button type="button" class="button primary grand" data-action="${editing?'save-edit':'finish'}">${icon('check')}${editing?'Enregistrer':'Terminer la séance'}</button>`;
  const {entry,set}=target,ex=byId.get(entry.exerciseId),rank=entry.sets.indexOf(set)+1;
  const previous=lastPerformance(state.sessions,ex.id,session.id),before=previous?.sets[rank-1]||previous?.sets.at(-1);
  const bodyweight=ex.weightMode==='bodyweight',unit=weightLabel(ex);
  const record=progression(state.sessions,ex.id).reduce((n,p)=>Math.max(n,bodyweight?p.reps:p.weight),0);
  const value=bodyweight?set.reps:set.weight,beats=!!record&&value>record;
  const head=`<div class="plaque-tete"><button type="button" class="plaque-photo" data-action="exercise" data-id="${esc(ex.id)}" data-key="photo" aria-label="Voir le mouvement : ${esc(ex.name)}">${photo(ex)}</button><div><p class="plaque-serie"><span>Série ${rank} sur ${entry.sets.length}</span>${tally(entry)}</p><h2><button type="button" data-action="jump-exercise" data-entry="${entry.id}" data-key="exercice">${esc(ex.name)}</button></h2></div></div>`;
  const drawing=`<div class="plaque-dessin">${loadDrawing(ex,value,record)}<p>${isBarbell(ex)?esc(platesText(set.weight)):record?`${beats?'Au-dessus du record':'Record'} : ${fmt(record)} ${bodyweight?'reps':unit}`:'Première fois sur cet exercice'}</p><p>${before?`Dernière fois : ${before.weight?`${fmt(before.weight)} ${unit} × `:''}${before.reps}${before.weight?'':' reps'}`:'Pas encore de séance enregistrée'}${isBarbell(ex)&&beats?`<b class="plaque-record">Au-dessus de ton record (${fmt(record)} kg)</b>`:''}</p></div>`;
  if(resting)return `${head}<div class="plaque-corps"><div class="plaque-reglages en-repos"><p class="plaque-chiffre plaque-repos" style="--n:4.9"><strong data-plaque-repos>${timeFormat(remainingSeconds(state.timer))}</strong><span>${state.timer.running?'de repos':'en pause'}</span></p><span class="plaque-jauge" aria-hidden="true"><i data-plaque-jauge></i></span><p class="plaque-suite">Ensuite <b>${Number.isFinite(set.weight)&&(set.weight||!bodyweight)?`${fmt(set.weight)} ${unit}`:bodyweight?'poids du corps':'charge à choisir'} × ${set.reps??'—'}</b></p></div>${drawing}</div>
    <div class="plaque-actions"><button type="button" class="button" data-action="timer-less" data-key="moins" aria-label="Retirer quinze secondes de repos">−15 s</button><button type="button" class="button primary grand" data-action="timer-stop" data-key="valider">Passer le repos</button><button type="button" class="button" data-action="timer-add" data-key="plus" aria-label="Ajouter quinze secondes de repos">+15 s</button></div>`;
  return `${head}<div class="plaque-corps"><div class="plaque-reglages">${plaqueReadout('weight',set.weight,unit,weightStep(entry))}${plaqueReadout('reps',set.reps,'reps',1)}</div>${drawing}</div>
    <div class="plaque-actions"><button type="button" class="button primary grand" data-action="plaque-valider" data-key="valider">${icon('check')}Série faite</button></div>`;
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
  if(!points.length)return `<h2>${esc(ex.name)}</h2><p class="muted">La courbe commencera à la fin de cette séance.</p>`;
  return `<h2>${esc(ex.name)}</h2><p class="muted">${trend(points).text}</p>${chartMarkup(points,useReps,[340,220])}<ul class="cote-liste">${[...points].reverse().slice(0,3).map(p=>`<li><span>${esc(formatDate(p.date,{weekday:'short',day:'numeric',month:'short'}))}</span><strong>${useReps?p.reps:fmt(p.weight)}<small> ${useReps?'reps':`kg × ${p.reps}`}</small></strong></li>`).join('')}</ul>`;
}
function sessionElapsed(s){
  return Math.max(0,Math.floor(((s.endedAt?new Date(s.endedAt).getTime():Date.now())-new Date(s.startedAt).getTime())/1000));
}
function workoutPage(){
  const s=activeSession();
  const isShared=s.visibility==='shared';
  return `<div class="session-toolbar"><button class="session-outline-trigger" data-action="session-outline" aria-label="Voir les exercices de la séance">${icon('layers')}<span>${editing?'Modifier la séance':'Séance en cours'}</span>${icon('chevron')}</button><div>${editing?'<button class="text-button" data-action="cancel-edit">Annuler</button>':''}<button class="button primary small" data-action="${editing?'save-edit':'finish'}">${editing?'Enregistrer':'Terminer'}</button></div></div>
    <div class="page-heading session-heading"><div><h1 class="session-name-heading"><button data-action="session-details" aria-label="Modifier le nom et la date de la séance"><span id="workout-session-name">${esc(s.name)}</span>${icon('edit')}</button></h1><div class="session-meta"><span id="workout-session-date">${esc(formatDate(s.date,{weekday:'short',day:'numeric',month:'short'}))}</span><button type="button" class="visibility-pill ${isShared?'is-shared':''}" data-action="share-current-session">${icon(isShared?'globe':'share')}${isShared?'Séance partagée':'Partager'}</button></div></div></div>
    <div class="workout-layout"><div>${s.exercises.length?'<section class="plaque" id="plaque" aria-label="Série à faire"></section>':''}${workoutProgressMarkup(s)}<div class="workout-list">${s.exercises.length?s.exercises.map(workoutCard).join(''):`<section class="workout-empty"><h2>Aucun exercice</h2><p>Ajoute les exercices de ta séance ou entre un code reçu d’un ami.</p><div class="workout-empty-actions"><button class="button primary" data-action="picker">${icon('plus')}Ajouter des exercices</button><button class="button secondary" data-action="open-import-code">${icon('share')}Entrer un code</button></div></section>`}</div>
    ${s.exercises.length?`<div class="workout-add-row"><button class="button secondary" data-action="picker">${icon('plus')}Ajouter un exercice</button><button class="text-button" data-action="scanner">${icon('camera')}Scanner une machine</button></div>`:''}
    <div class="session-notes"><label for="session-notes">Notes de séance</label><textarea id="session-notes" maxlength="5000" placeholder="Ajouter une note…">${esc(s.notes)}</textarea></div>${editing?'':`<button class="discard-button" data-action="discard">Annuler la séance</button>`}</div><aside class="cote workout-aside" aria-label="Semaine et progression"><section class="cote-bloc" id="cote-exercice"></section>${weekMarkup()}</aside></div>`;
}
function sessionDetails(){
  const session=activeSession();if(!session)return;
  const isShared=session.visibility==='shared';
  openModal('Détails de la séance',`<div class="session-details-form"><label for="session-name">Nom de la séance</label><input id="session-name" maxlength="200" value="${esc(session.name)}" enterkeyhint="done"><label for="session-date">Date</label><input id="session-date" type="date" value="${session.date}"><div class="visibility-picker" style="margin-top:10px"><span class="visibility-label">Visibilité de la séance</span><div class="visibility-choices"><button type="button" class="visibility-choice ${!isShared?'active':''}" data-action="session-set-visibility" data-visibility="private">${icon('lock')}<span><strong>Privé</strong><small>Uniquement pour moi</small></span></button><button type="button" class="visibility-choice ${isShared?'active':''}" data-action="session-set-visibility" data-visibility="shared">${icon('globe')}<span><strong>Partager</strong><small>Avec code ou lien</small></span></button></div></div></div>`,`${session.exercises.length?`<button class="button secondary" data-action="share-current-session">${icon('share')}Code de partage</button>`:''}<button class="button primary" data-action="close-modal">Terminé</button>`,'','session-details');
}
function sessionOutline(){
  const session=activeSession();if(!session)return;
  const next=session.exercises.find(e=>e.sets.some(s=>!s.completed));
  openModal('Les exercices de ta séance',`<p class="outline-intro">Touche un exercice pour le retrouver dans ta séance.</p><div class="session-outline">${session.exercises.map((entry,i)=>{
    const ex=byId.get(entry.exerciseId),done=entry.sets.filter(s=>s.completed).length,complete=done===entry.sets.length;
    return `<button class="outline-item ${complete?'is-complete':''}" data-action="jump-exercise" data-entry="${entry.id}" ${next?.id===entry.id?'aria-current="step"':''}><span class="outline-index">${complete?icon('check'):i+1}</span><span><strong>${esc(ex.name)}</strong><small>${done} / ${entry.sets.length} séries${complete?', terminé':next?.id===entry.id?', à suivre':''}</small></span>${icon('chevron')}</button>`;
  }).join('')}</div>`,next?`<button class="button primary" data-action="jump-exercise" data-entry="${next.id}">Reprendre la prochaine série ${icon('arrow')}</button>`:`<button class="button primary" data-action="close-modal">Revenir à la séance</button>`,'','session-outline');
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
  return `<div class="workout-progress"><div class="session-metrics"><div><span>Durée</span><strong data-session-elapsed>${timeFormat(sessionElapsed(s))}</strong></div><div><span>Répétitions</span><strong id="summary-reps">${reps}</strong></div><div><span>Séries</span><strong><span id="session-count">${done}</span> / <span id="workout-total">${total}</span></strong></div></div><progress id="workout-progress-bar" value="${done}" max="${total||1}" aria-label="Séries réalisées" style="--series:${total||1}">${percent}%</progress></div>`;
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
  const s=activeSession();if(s.exercises.some(e=>e.exerciseId===id)){toast('Cet exercice est déjà dans ta séance.');return;}
  s.exercises.push({id:uid(),exerciseId:id,sets:Array.from({length:lastPerformance(state.sessions,id)?.sets.length||3},(_,i)=>{const previous=lastPerformance(state.sessions,id)?.sets[i];return {...newSet(ex.weightMode),...(previous?{weight:previous.weight,reps:previous.reps}:{})};})});changed();
  if(stayInScanner || modalKind==='scanner'){renderScannerModal();render();}
  else if(modalKind==='picker'){$('#picker-results').innerHTML=pickerResults();render();}
  else if(returnToScanner){returnToScanner=false;renderScannerModal();render();}
  else{closeModal();go('session');render();}
  toast(`${ex.name} ajouté à ta séance.`);
}
let undoRemoval=null,undoTimeout;
function offerUndo(entry,set=null){
  const session=activeSession(),entryIndex=session.exercises.indexOf(entry),setIndex=set?entry.sets.indexOf(set):-1;
  undoRemoval=()=>{if(activeSession()?.id!==session.id)return;if(!session.exercises.some(e=>e.id===entry.id))session.exercises.splice(entryIndex,0,entry);else if(set&&!entry.sets.some(s=>s.id===set.id))entry.sets.splice(setIndex,0,set);changed();render();};
  let bar=document.querySelector('#undo-removal');if(!bar){bar=document.createElement('div');bar.id='undo-removal';bar.setAttribute('role','status');document.body.append(bar);}
  bar.innerHTML='Suppression effectuée <button type="button">Annuler</button>';bar.hidden=false;
  bar.querySelector('button').onclick=()=>{undoRemoval?.();undoRemoval=null;bar.hidden=true;};
  clearTimeout(undoTimeout);undoTimeout=setTimeout(()=>{bar.hidden=true;undoRemoval=null;},10000);
}
function getEntry(id){return activeSession()?.exercises.find(e=>e.id===id);}
function validateVisibleFields(){const invalid=document.querySelector('[data-set][aria-invalid="true"]');if(invalid){invalid.focus();toast('Corrige la valeur signalée avant de continuer.');return false;}return true;}
function toggleSet(entryId,setId){
  const entry=getEntry(entryId),s=entry?.sets.find(s=>s.id===setId);if(!s)return;
  if(!validateVisibleFields())return;
  if(!s.completed&&!validSet(s)){hapticTap([30,40,30]);toast('Indique une charge (0 pour le poids du corps) et au moins une répétition.');const row=document.querySelector(`[data-set-row="${setId}"]`);row?.querySelector(`[data-field="${s.weight===null?'weight':'reps'}"]`)?.focus();return;}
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
  if(!completedSets(session).length){hapticTap([30,40,30]);toast('Valide au moins une série pour enregistrer ta séance.');return;}
  const remaining=session.exercises.flatMap(e=>e.sets).filter(set=>!set.completed).length;
  if(!editing&&remaining){
    confirm('Terminer la séance ?',`${remaining} série${remaining>1?'s restent':' reste'} non réalisée${remaining>1?'s':''}. Seules les séries validées compteront dans ton bilan.`,()=>saveFinishedSession(session),'Terminer la séance');
  }else saveFinishedSession(session);
}
function saveFinishedSession(session){
  if(activeSession()?.id!==session.id)return;
  const oldSessions=state.sessions,oldDraft=state.draft,oldTimer=state.timer;
  const finished={...structuredClone(session),name:session.name.trim()||'Ma séance',endedAt:editing?session.endedAt:new Date().toISOString()};
  if(editing){
    state.sessions=state.sessions.map(s=>s.id===session.id?finished:s);
  }else{state.sessions=[...state.sessions,finished];state.draft=null;state.timer=null;}
  if(persist()===false){state.sessions=oldSessions;state.draft=oldDraft;state.timer=oldTimer;toast('Enregistrement impossible. Ta séance reste ouverte.');return;}
  const wasEditing=!!editing;editing=null;editingDirty=false;
  hapticTap([30,60,40]);go('history');
  if(wasEditing)toast('Les modifications sont enregistrées.');else showWorkoutRecap(finished);
}
function showWorkoutRecap(session){
  const recap=workoutRecap(session,state.sessions),program=getActiveProgram(),next=program&&program.routines.some(r=>r.name===session.name)?nextRoutine(program,state.sessions):null;
  const bar=recap.records.find(r=>r.kind==='weight'&&isBarbell(byId.get(r.exerciseId)));
  const done=session.exercises.map(e=>({ex:byId.get(e.exerciseId),sets:e.sets.filter(s=>s.completed)})).filter(e=>e.sets.length);
  // Sans record à la barre, la charge la plus lourde montée aujourd'hui.
  const heaviest=bar?bar.value:Math.max(0,...done.filter(e=>isBarbell(e.ex)).flatMap(e=>e.sets.map(s=>s.weight)));
  openModal('Séance terminée',`<div class="recap"><div class="recap-heading"><h3>${routineName(session.name)}</h3><p>${esc(formatDate(session.date,{weekday:'long',day:'numeric',month:'long'}))}</p></div>
    ${heaviest>=BAR_KG?`<div class="recap-barre">${fullBarSvg(heaviest)}<p><b>${fmt(heaviest)} kg</b>${bar?` au ${esc(byId.get(bar.exerciseId).name.toLowerCase())}`:' sur la barre, ta plus lourde du jour'}</p></div>`:''}
    <div class="recap-stats"><div><strong>${Math.floor(recap.seconds/60)}<small> min</small></strong><span>Durée</span></div><div><strong>${recap.exercises}</strong><span>${recap.exercises>1?'Exercices':'Exercice'}</span></div><div><strong>${recap.sets}</strong><span>${recap.sets>1?'Séries faites':'Série faite'}</span></div><div><strong>${recap.reps}</strong><span>Répétitions</span></div></div>
    ${recap.records.length?`<section class="recap-records"><h3>${recap.records.length} nouveau${recap.records.length>1?'x':''} record${recap.records.length>1?'s':''}</h3><ul>${recap.records.map(record=>{const ex=byId.get(record.exerciseId),unit=record.kind==='reps'?'reps':'kg';return `<li>${isBarbell(ex)?platesMiniSvg(record.value):''}<span>${esc(ex.name)}<small>${fmt(record.previous)} ${unit} avant aujourd’hui</small></span><strong>${fmt(record.value)}<small> ${record.kind==='reps'?'reps':weightLabel(ex)}</small></strong></li>`;}).join('')}</ul></section>`:''}
    <section class="recap-feuille"><h3>Ce que tu as fait</h3><ul>${done.map(({ex,sets})=>`<li><span>${esc(ex.name)}</span><span>${setsText(sets,ex)}</span></li>`).join('')}</ul>${next?`<p class="recap-suite">La prochaine : <b>${esc(next.name)}</b></p>`:''}</section></div>`,`<button class="button secondary" data-action="share-session" data-id="${esc(session.id)}">${icon('share')}Partager la séance</button><button class="button primary" data-action="close-modal">Voir mon carnet</button>`,'','recap');
}
function historyItem(s,compact=false){
  const entries=s.exercises.map(e=>({ex:byId.get(e.exerciseId),sets:e.sets.filter(v=>v.completed)})).filter(e=>e.sets.length);
  const isShared=s.visibility==='shared',minutes=s.endedAt?Math.round((Date.parse(s.endedAt)-Date.parse(s.startedAt))/60000):0;
  const beaten=compact?new Map():new Map(workoutRecap(s,state.sessions).records.map(r=>[r.exerciseId,r]));
  return `<button class="history-item" data-action="history-detail" data-id="${s.id}" aria-label="Voir la séance ${esc(s.name)} du ${esc(formatDate(s.date))}"><span class="history-date"><strong>${new Date(s.date+'T12:00:00').getDate()}</strong><small>${esc(formatDate(s.date,{weekday:'short'}).replace('.',''))}</small></span><span class="history-body"><span class="history-title">${routineName(s.name)}</span><small class="history-summary">${plural(completedSets(s).length,'série')}${minutes>0?`, ${minutes} min`:''}${isShared?', partagée':''}${beaten.size?`<b class="history-record">${plural(beaten.size,'record')}</b>`:''}</small></span>${compact?icon('chevron'):`<span class="history-lignes">${entries.map(({ex,sets})=>`<span class="${beaten.has(ex?.id)?'record':''}"><span>${esc(ex?.name||'Exercice')}</span><span>${setsText(sets,ex)}</span></span>`).join('')}</span>`}</button>`;
}
function historyPage(){
  const sessions=[...state.sessions].sort((a,b)=>b.date.localeCompare(a.date)||b.startedAt.localeCompare(a.startedAt));
  const months=new Map();for(const session of sessions){const key=session.date.slice(0,7);if(!months.has(key))months.set(key,[]);months.get(key).push(session);}
  const history=[...months].map(([month,items])=>`<section class="history-month"><div class="section-heading"><h2>${esc(formatDate(month+'-01',{month:'long',year:'numeric'}))}</h2><span>${plural(items.length,'séance')}</span></div><div class="history-list">${items.map(s=>historyItem(s)).join('')}</div></section>`).join('');
  return `${heading('Historique','',sessions.length?`<button class="button secondary heading-scan" data-action="export" aria-label="Exporter le carnet">${icon('download')}<span>Exporter le carnet</span></button>`:'')}<div class="carnet">${monthsMarkup()}<div class="carnet-pages">${sessions.length?history:emptyPanel('history','Aucune séance enregistrée','Les séances terminées apparaîtront ici, avec chaque série.','Commencer une séance','start')}</div></div>`;
}
function emptyPanel(i,title,text,button,action){return `<div class="empty-large"><h2>${title}</h2><p>${text}</p><button class="button primary" data-action="${action}">${icon('plus')}${button}</button></div>`;}
function historyModal(id){const s=state.sessions.find(s=>s.id===id);if(!s)return;openModal(esc(s.name),`<p class="routine-detail-meta">${esc(formatDate(s.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}</p><div class="history-detail">${s.exercises.map(entry=>{const ex=byId.get(entry.exerciseId)||{name:entry.exerciseId,weightMode:'total'};return `<section class="detail-exercise">${ex.id?photo(ex):''}<div><h3>${esc(ex.name)}</h3><ol>${entry.sets.map(v=>`<li class="${v.completed?'':'pending'}"><b>${v.weight===null?'—':fmt(v.weight)}</b> ${weightLabel(ex)} × ${v.reps??'—'}${v.completed?'':' <small>non faite</small>'}</li>`).join('')}</ol></div></section>`;}).join('')}${s.notes?`<p class="detail-notes">${esc(s.notes)}</p>`:''}</div>`,`<button class="button danger small" data-action="delete-session" data-id="${id}" aria-label="Supprimer cette séance">${icon('trash')}</button><button class="button secondary small" data-action="share-session" data-id="${id}">${icon('share')}Partager</button><button class="button secondary small" data-action="edit-session" data-id="${id}">${icon('edit')}Modifier</button><button class="button primary small" data-action="repeat-session" data-id="${id}">${icon('repeat')}Refaire</button>`,'','history');}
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
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Meilleure série des ${shown.length} dernières séances, de ${fmt(values[0])} à ${fmt(values.at(-1))} ${useReps?'répétitions':'kg'}">${grid}${shown.length>1?`<path d="${path}" class="chart-trait"/>`:''}${shown.map((p,i)=>`<circle class="${i===best?'record':''}" cx="${x(i)}" cy="${y(values[i])}" r="${i===best?8:5.5}"><title>${esc(formatDate(p.date))} : ${fmt(p.weight)} kg × ${p.reps} répétitions</title></circle>${labelled(i)?`<text class="valeur" x="${x(i)}" y="${y(values[i])-15}" text-anchor="middle">${fmt(values[i])}</text>`:''}${dated(i)?`<text class="axe" x="${x(i)}" y="${h-8}" text-anchor="middle">${esc(formatDate(p.date,{day:'numeric',month:'short'}))}</text>`:''}`).join('')}</svg>`;
}
// Courbe sans axe, pour comparer les exercices d'un coup d'œil.
function sparkline(points,useReps){
  const values=points.slice(-12).map(p=>useReps?p.reps:p.weight),low=Math.min(...values),span=Math.max(...values)-low;
  if(values.length<2)return '';
  return `<svg class="mini-courbe" viewBox="0 0 80 28" aria-hidden="true"><path d="${values.map((v,i)=>`${i?'L':'M'}${Math.round(4+i*72/(values.length-1))} ${Math.round(span?24-(v-low)/span*20:14)}`).join(' ')}"/></svg>`;
}
function progressPage(){
  const practiced=catalog.filter(ex=>state.sessions.some(s=>s.exercises.some(e=>e.exerciseId===ex.id&&e.sets.some(v=>v.completed))));
  if(!practiced.length)return `${heading('Progression')}${emptyPanel('chart','Rien à montrer pour le moment','Termine une séance pour voir évoluer tes charges et tes répétitions, exercice par exercice.','Commencer une séance','start')}`;
  const rows=practiced.map(ex=>{const points=progression(state.sessions,ex.id);return {ex,points,...trend(points)};});
  if(!practiced.some(ex=>ex.id===progressId))progressId=(rows.find(r=>isBarbell(r.ex))||rows[0]).ex.id;
  const ex=byId.get(progressId),{points,useReps,delta,unit}=rows.find(r=>r.ex.id===progressId);
  const best=points.reduce((a,p)=>(useReps?p.reps>a.reps:p.weight>a.weight||p.weight===a.weight&&p.reps>a.reps)?p:a),value=useReps?best.reps:best.weight,first=points[0];
  const story=points.length<2?'Une seule séance pour l’instant : c’est ta référence.':delta>0?`${fmt(delta)} ${unit} de plus que le ${esc(formatDate(first.date))}, en ${points.length} séances.`:delta<0?`Ta dernière séance est ${fmt(-delta)} ${unit} sous celle du ${esc(formatDate(first.date))}.`:`Même charge depuis le ${esc(formatDate(first.date))}, en ${points.length} séances.`;
  return `${heading('Progression')}<div class="progression">
    <div class="progress-select"><label for="progress-exercise">Exercice</label><select id="progress-exercise">${practiced.map(p=>`<option value="${p.id}" ${p.id===progressId?'selected':''}>${esc(p.name)}</option>`).join('')}</select></div>
    <section class="record plaque" aria-label="Record : ${esc(ex.name)}"><div class="record-texte"><p class="plaque-serie">Record du ${esc(formatDate(best.date))}</p><h2>${esc(ex.name)}</h2><p class="record-chiffre">${fmt(value)}<small> ${useReps?'reps':`${weightLabel(ex)} × ${best.reps}`}</small></p><p class="record-suite">${story}</p></div>
      <div class="record-dessin">${isBarbell(ex)?`${fullBarSvg(value)}<p>${esc(platesText(value))}</p>`:loadDrawing(ex,value,0)}</div></section>
    <section class="chart-panel"><div class="section-heading"><div><h2>Séance après séance</h2><p>${useReps?'Le plus de répétitions au poids du corps.':'La série la plus lourde de chaque séance.'}</p></div></div>${chartMarkup(points,useReps,window.innerWidth>=700?[760,300]:undefined)}</section>
    <section class="progress-log"><h2>Dernières performances</h2><ol>${[...points].reverse().map(p=>`<li><time datetime="${p.date}">${esc(formatDate(p.date,{weekday:'short',day:'numeric',month:'long'}))}</time><strong>${fmt(p.weight)} <span>kg × ${p.reps}</span></strong><small>${plural(p.sets,'série')}</small></li>`).join('')}</ol></section>
    <section class="tous-exercices"><h2>Tous tes exercices</h2><ul>${rows.map(r=>`<li><button data-action="progress-pick" data-id="${esc(r.ex.id)}" aria-pressed="${r.ex.id===progressId}">${photo(r.ex)}<span>${esc(r.ex.name)}<small>${r.text}</small></span>${sparkline(r.points,r.useReps)}<strong>${fmt(r.now)}<small> ${r.unit}</small></strong></button></li>`).join('')}</ul></section></div>`;
}

function settingsModal(){
  const savedKey = getStoredGeminiKey();
  const standalone = isStandaloneMode();
  openModal('Réglages',`<section class="settings-block"><h3>Application mobile</h3><p>${isNativeApp() ? 'SÉRIE. utilise les commandes et les alertes de ton téléphone.' : standalone ? 'SÉRIE. est installée comme application sur cet appareil et fonctionne en plein écran avec accès hors-ligne au catalogue.' : 'Installe SÉRIE. sur ton écran d’accueil pour l’ouvrir en plein écran à la salle, sans barre de navigateur et avec cache hors-ligne.'}</p>${standalone ? '' : `<div class="settings-buttons"><button class="button primary small" data-action="install-pwa">${icon('download')}Installer l’application</button></div><p class="muted" >Sur iPhone (Safari) : touche <strong>Partager</strong> puis <strong>Sur l’écran d’accueil</strong>.</p>`}</section><section class="settings-block"><h3>Tes séances suivent ton compte.</h3><p>Les séances sont sauvegardées dans ton compte. Garde aussi une copie JSON de ton carnet. En cas de conflit entre appareils, exporte tes changements avant de recharger.</p><div class="settings-buttons"><button class="button primary" data-action="export">${icon('download')}Exporter ma sauvegarde</button><button class="button secondary" data-action="import">${icon('upload')}Restaurer un fichier</button></div></section><section class="settings-block"><h3>Le temps de repos</h3><label class="settings-field">Durée par défaut <input type="number" id="settings-rest" min="15" max="600" step="1" value="${state.settings.restSeconds}"> secondes</label><label class="settings-field"><input type="checkbox" id="settings-auto" ${state.settings.autoRest?'checked':''}>Démarrer par défaut après chaque série réalisée</label><p>Le repos choisi sur un exercice prend le dessus sur ce réglage.</p><button class="text-button" data-action="rest-notifications">Activer les alertes de repos</button></section>${isVisitor()?'':`<section class="settings-block"><h3>Reconnaissance photo des machines (IA)</h3><p>Prends une machine en photo à la salle pour voir les exercices associés. Si le scanner est indisponible, tu peux renseigner ta propre clé API Google Gemini :</p><div class="scanner-key-row" style="margin-top:10px"><input type="password" id="settings-gemini-key" placeholder="Clé API Gemini (facultative)" value="${esc(savedKey)}" autocomplete="off"><button class="button secondary small" data-action="save-gemini-key">Enregistrer</button></div></section>`}<section class="settings-block"><h3>Les démonstrations</h3><p>Les 30 exercices essentiels ont leurs images embarquées localement ; la base complète de ${catalog.length} mouvements provient de Free Exercise DB.</p><button class="text-button" data-action="credits">Voir les sources et les licences ${icon('external')}</button></section>`,undefined,'SAUVEGARDES & RÉGLAGES','settings');
}
function creditsModal(){openModal('Sources et licences',`<section class="settings-block"><h3>Images et catalogue (${catalog.length} exercices)</h3><p>Photographies originales de <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener noreferrer">Free Exercise DB</a>, qui publie sa collection sous The Unlicense. Les noms et étapes en français sont adaptés pour ce carnet.</p><p><a href="./assets/media-credits.txt" target="_blank" rel="noopener">Sources détaillées et licence des images</a></p></section><section class="settings-block"><h3>Démonstrations vidéo</h3><p>Liens vers les guides de <a href="https://www.muscleandstrength.com/exercises" target="_blank" rel="noopener noreferrer">Muscle & Strength</a>. Les vidéos restent sur leur site et ne sont pas téléchargées par SÉRIE.</p></section><section class="settings-block"><h3>Typographie</h3><p>Archivo, intégrée localement sous SIL Open Font License. <a href="./assets/fonts/archivo-OFL.txt" target="_blank" rel="noopener">Licence Archivo</a>.</p></section>`,undefined,'LES SOURCES','credits');}
function download(text,name){const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
function exportBackup(){download(makeBackup(state),`serie-sauvegarde-${today()}.json`);toast('Ta sauvegarde est prête à être conservée.');}
function importPreview(incoming){
  pendingImport=incoming;openModal('Restaurer ce carnet ?',`<p class="confirm-copy">Ce fichier remplacera toutes les séances actuellement enregistrées dans ton compte. Tu peux d’abord télécharger une copie de ton carnet actuel.</p><div class="backup-preview"><span><strong>${incoming.sessions.length}</strong> séances terminées</span><span>${incoming.draft?'1 séance en cours':'Aucune séance en cours'}</span></div>`,`<button class="button ghost" data-action="export">${icon('download')}Sauvegarder l’actuel</button><button class="button primary" data-action="confirm-import">Restaurer ce fichier</button>`,'RESTAURER UNE SAUVEGARDE','import');
}
function restoreImport(){
  if(!pendingImport)return;const incoming=pendingImport;
  saveAccount(incoming);
  state=incoming;syncCatalogWithCustom();editing=null;editingDirty=false;storageBlocked=false;rawRecovery=null;$('#storage-alert').hidden=true;closeModal();go('session');render();toast('Ton carnet a été restauré.');
}
let timerAnnounced=null,timerDockSignature='';
function updateTimer(){
  const session=activeSession();
  if(session)document.querySelectorAll('[data-session-elapsed]').forEach(el=>el.textContent=timeFormat(sessionElapsed(session)));
  if(state.timer?.running&&remainingSeconds(state.timer)===0){
    if(timerAnnounced!==state.timer.endsAt){timerAnnounced=state.timer.endsAt;playRestCompleteFeedback();toast('Repos terminé. Prêt pour la prochaine série ?');}
    state.timer=pauseTimer(state.timer);persist();
  }
  const seconds=state.timer?remainingSeconds(state.timer):state.settings.restSeconds;
  const resume=!!state.draft&&view!=='session';
  const dock=!!state.timer;
  const signature=JSON.stringify([resume,view,dock,!!state.timer?.running,seconds===0,state.draft?.id,state.draft?.name]);
  if(signature!==timerDockSignature){
    timerDockSignature=signature;
    $('#timer-dock').innerHTML=resume||dock?`<aside class="workout-dock" aria-label="Séance et repos">
      ${resume?`<a class="resume-session" href="#session"><span><strong>${esc(shortName(state.draft.name))}</strong><small data-resume-elapsed>${timeFormat(sessionElapsed(state.draft))}</small></span><b>Reprendre</b></a>`:''}
      ${dock?`<div class="timer-dock"><button class="text-button" data-action="timer-less" aria-label="Retirer quinze secondes de repos">−15 s</button><button class="dock-countdown" data-action="timer-toggle" aria-label="${state.timer.running?'Mettre le repos en pause':'Reprendre le repos'}"><span class="dock-title"><small>${seconds===0?'Repos fini':state.timer.running?'Repos':'En pause'}</small><strong data-dock-seconds>${timeFormat(seconds)}</strong></span>${icon(state.timer.running?'pause':'play')}</button><button class="text-button" data-action="timer-add" aria-label="Ajouter quinze secondes de repos">+15 s</button><button class="button primary small skip-rest" data-action="timer-stop">Passer</button></div>`:''}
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
    case 'activate-program':state.activeProgramId=id;persist();closeModal();render();toast('Programme activé. Tu peux lancer tes séances en un clic.');break;
    case 'deactivate-program':delete state.activeProgramId;persist();closeModal();render();toast('Programme désactivé.');break;
    case 'new-program':openProgramBuilder(null,false);break;
    case 'customize-program':openProgramBuilder(allPrograms().find(p=>p.id===id),true);break;
    case 'edit-program':openProgramBuilder(allPrograms().find(p=>p.id===id),false);break;
    case 'delete-program':{
      const target=state.programs?.find(p=>p.id===id);if(!target)break;
      confirm('Supprimer ce programme ?',`Le programme « ${target.name} » sera supprimé. Tes séances passées restent dans ton historique.`,()=>{
        state.programs=(state.programs||[]).filter(p=>p.id!==id);
        if(state.activeProgramId===id)delete state.activeProgramId;
        persist();render();toast('Programme supprimé.');
      },'Supprimer');
      break;
    }
    case 'prog-select-routine':progRoutineIndex=Number(button.dataset.index)||0;$('#prog-builder-root').innerHTML=progBuilderBodyMarkup();break;
    case 'prog-add-routine':if(!progDraft)break;progDraft.routines.push({id:'rt-'+uid(),name:`Séance ${progDraft.routines.length+1}`,exercises:[]});progRoutineIndex=progDraft.routines.length-1;$('#prog-builder-root').innerHTML=progBuilderBodyMarkup();break;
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
      if(!s.exercises.length){toast('Ajoute au moins un exercice à ta séance avant de la partager.');break;}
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
      toast(nextVis==='shared'?'Partage activé : toute personne ayant le code peut l’utiliser.':'Repassé en mode privé.');
      break;
    }
    case 'copy-share-code':{
      if(!activeShareContext?.code)break;
      hapticTap(12);
      navigator.clipboard?.writeText(activeShareContext.code).then(()=>toast('Code de partage copié ! Envoie-le à tes amis.')).catch(()=>{
        const input=$('#share-code-output');if(input){input.focus();input.select();}
        toast('Sélectionne et copie le code affiché.');
      });
      break;
    }
    case 'copy-share-link':{
      if(!activeShareContext?.link)break;
      hapticTap(12);
      navigator.clipboard?.writeText(activeShareContext.link).then(()=>toast('Lien direct copié !')).catch(()=>toast('Impossible de copier automatiquement.'));
      break;
    }
    case 'native-share':{
      if(!activeShareContext)break;
      const {type,item,code,link}=activeShareContext;
      const shareTitle=`SÉRIE. — ${item.name}`;
      const shareText=type==='program'
        ? `Tiens mon programme « ${item.name} » sur SÉRIE. ! Entre le code ${code} ou ouvre directement ce lien :`
        : `Tiens ma séance « ${item.name} » sur SÉRIE. ! Entre le code ${code} ou ouvre directement ce lien :`;
      if(navigator.share){
        navigator.share({title:shareTitle,text:shareText,url:link}).catch(()=>{});
      }else{
        navigator.clipboard?.writeText(`${shareText} ${link}`).then(()=>toast('Lien et code copiés dans le presse-papiers !')).catch(()=>{});
      }
      break;
    }
    case 'open-import-code':openImportCodeModal();break;
    case 'paste-share-code':{
      navigator.clipboard?.readText().then(text=>{
        const input=$('#import-share-code-input');
        if(input&&text){input.value=text.trim();toast('Code collé depuis le presse-papiers.');}
      }).catch(()=>toast('Colle directement le code dans le champ texte.'));
      break;
    }
    case 'decode-share-code':{
      const raw=$('#import-share-code-input')?.value||'';
      const errEl=$('#import-share-error');
      try{
        const decoded=decodeShareCode(raw,baseCatalog.map(e=>e.id));
        openSharedPreviewModal(decoded);
      }catch(err){
        if(errEl){errEl.hidden=false;errEl.textContent=err.message||'Code de partage invalide.';}
        else toast(err.message||'Code de partage invalide.');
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
      toast(`Programme « ${validated.name} » ajouté et activé !`);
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
        toast(`Séance partagée « ${incomingSession.name} » prête !`);
      };
      if(state.draft&&state.draft.exercises.length){
        confirm('Remplacer la séance en cours ?',`Ta séance en cours sera remplacée par la séance partagée « ${incomingSession.name} ».`,launch,'Lancer cette séance');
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
      toast(`Séance « ${asProg.name} » enregistrée dans tes programmes !`);
      break;
    }
    case 'save-program':saveProgramDraft();break;
    case 'exercise':exerciseModal(id,false);break;
    case 'pose-coach':openPoseCoachModal(id,button.dataset.entry||null,null);break;
    case 'pose-start':launchPoseCoachStream();break;
    case 'pose-stop':stopPoseCoach();updatePoseCoachStatus('stopped','Suivi arrêté. Les répétitions détectées sont conservées.');break;
    case 'pose-flip-camera':{
      const running=['loading','running','paused','ended'].includes(poseCoachState.status);
      stopPoseCoach();poseCoachState.facingMode=poseCoachState.facingMode==='user'?'environment':'user';poseCoachState.videoFile=null;
      openPoseCoachModal(poseCoachState.exerciseId,poseCoachState.entryId);
      if(running)launchPoseCoachStream();
      break;
    }
    case 'pose-upload-video':$('#pose-video-file').value='';$('#pose-video-file').click();break;
    case 'pose-toggle-voice':poseCoachState.voiceEnabled=!poseCoachState.voiceEnabled;setPoseCoachVoice(poseCoachState.voiceEnabled);button.textContent=poseCoachState.voiceEnabled?'Voix activée':'Voix désactivée';button.setAttribute('aria-pressed',String(poseCoachState.voiceEnabled));break;
    case 'pose-reset':resetPoseCoachCounter();updatePoseCoachHud({reps:0,detected:false,angle:null,romPercent:null,phase:'waiting',status:'neutral',feedback:'Compteur remis à zéro. Reprends la position de départ.',checks:[]});break;
    case 'pose-save-set':savePoseCoachRepsToSet();break;
    case 'play-video':playExerciseVideo(id);break;
    case 'show-photos':showExercisePhotos(id);break;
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
    case 'scanner-retry-with-key':{
      const keyInput=$('#scanner-gemini-key');
      if(keyInput?.value.trim()){
        setStoredGeminiKey(keyInput.value.trim());
        if(scannerState.imageDataUrl)analyzeMachinePhoto(scannerState.imageDataUrl,scannerState.mimeType);
      }else{
        toast('Renseigne ta clé API Gemini pour lancer l’analyse.');
      }
      break;
    }
    case 'save-gemini-key':{
      const keyInput=$('#settings-gemini-key');
      setStoredGeminiKey(keyInput?.value||'');
      toast(keyInput?.value?.trim()?'Clé API Gemini enregistrée sur cet appareil.':'Clé API Gemini retirée.');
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
      toast(chosen?`Lieu activé : ${chosen.name}. Tes programmes et machines sont adaptés !`:'Affichage standard toutes salles activé.');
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
      if(a==='reset-search'){f.group='Tous';f.equipment='Tous';f.scope='all';$('#'+prefix+'-equipment').value='Tous';}
      const input=$('#'+prefix+'-search');input.value='';refreshCatalog(prefix==='picker',true);input.focus();break;
    }
    case 'catalog-group':case 'picker-group':{const picker=a==='picker-group',f=picker?pickerFilters:filters;f.group=button.dataset.group;f.limit=60;refreshCatalog(picker,true);break;}
    case 'catalog-scope':case 'picker-scope':{const picker=a==='picker-scope',f=picker?pickerFilters:filters;f.scope=button.dataset.scope;f.search='';f.limit=60;$('#'+(picker?'picker':'catalog')+'-search').value='';refreshCatalog(picker,true);break;}
    case 'catalog-more':filters.limit+=60;$('#catalog-results').innerHTML=catalogResults();break;
    case 'picker-more':pickerFilters.limit+=60;$('#picker-results').innerHTML=pickerResults();break;
    case 'add-set':{hapticTap(10);const entry=getEntry(id);if(entry.sets.length>=100){toast('Cette séance contient déjà 100 séries pour cet exercice.');break;}const last=entry.sets.at(-1);entry.sets.push({...newSet(byId.get(entry.exerciseId).weightMode),weight:last.weight,reps:last.reps});collapsedExercises.delete(id);changed();render();break;}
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
    case 'remove-set':{const entry=getEntry(button.dataset.entry),s=entry?.sets.find(s=>s.id===button.dataset.set);if(!s)return;const remove=()=>{offerUndo(entry,s);if(entry.sets.length===1)activeSession().exercises=activeSession().exercises.filter(e=>e.id!==entry.id);else entry.sets=entry.sets.filter(v=>v.id!==s.id);changed();render();};if(s.completed)confirm('Supprimer cette série ?','Cette série réalisée sera retirée de la séance.',remove,'Supprimer la série');else remove();break;}
    case 'remove-exercise':{const entry=getEntry(id);confirm('Retirer cet exercice ?',`Les ${entry.sets.length} séries de cet exercice seront retirées de la séance.`,()=>{offerUndo(entry);activeSession().exercises=activeSession().exercises.filter(e=>e.id!==id);changed();render();},'Retirer l’exercice');break;}
    case 'finish':case 'save-edit':finishSession();break;
    case 'discard':confirm('Abandonner cette séance ?','La séance en cours sera supprimée. Les séances terminées restent dans ton historique.',()=>{state.draft=null;state.timer=null;persist();render();},'Abandonner la séance');break;
    case 'history-detail':historyModal(id);break;
    case 'delete-session':confirm('Supprimer cette séance ?', 'Cette séance sera retirée de ton historique et de tes statistiques.',()=>{state.sessions=state.sessions.filter(s=>s.id!==id);persist();render();toast('La séance a été supprimée.');},'Supprimer la séance');break;
    case 'edit-session':editing=structuredClone(state.sessions.find(s=>s.id===id));editingDirty=false;closeModal();go('session');render();break;
    case 'cancel-edit':{const cancel=()=>{editing=null;editingDirty=false;go('history');render();};if(editingDirty)confirm('Annuler les modifications ?','La séance conservera ses valeurs précédentes.',cancel,'Annuler les modifications');else cancel();break;}
    case 'repeat-session':{const source=state.sessions.find(s=>s.id===id);const repeat=()=>{state.draft=duplicateSession(source);state.timer=null;persist();go('session');render();toast('Nouvelle séance prête. Les séries restent à réaliser.');};if(state.draft)confirm('Remplacer la séance en cours ?','Tu as une séance en cours. Elle sera remplacée par une copie de cette séance.',repeat,'Remplacer la séance');else{closeModal();repeat();}break;}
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
  if(el.id==='session-name'){activeSession().name=el.value;const title=$('#workout-session-name');if(title)title.textContent=el.value||'Ma séance';changed();return;}
  if(el.id==='session-notes'){activeSession().notes=el.value;changed();return;}
  if(el.dataset.set){
    const entry=getEntry(el.dataset.entry),s=entry?.sets.find(s=>s.id===el.dataset.set),n=numberValue(el.value);if(!s)return;
    const invalid=el.value.trim()!==''&&(n===null||n<0||el.dataset.field==='reps'&&!Number.isInteger(n));
    el.setAttribute('aria-invalid',invalid);el.setCustomValidity(invalid?'Utilise un nombre positif, entier pour les répétitions.':'');if(invalid)return;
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
    if(el.value&&el.validity.valid){activeSession().date=el.value;const date=$('#workout-session-date');if(date)date.textContent=formatDate(el.value,{weekday:'short',day:'numeric',month:'short'});changed();}else{el.value=activeSession().date;toast('Choisis une date valide.');}
  }
  if(el.id==='settings-auto'){state.settings.autoRest=el.checked;persist();}
  if(el.id==='settings-rest'){
    const n=Number(el.value);if(Number.isInteger(n)&&n>=15&&n<=600){state.settings.restSeconds=n;persist();updateTimer();}else{el.value=state.settings.restSeconds;toast('Choisis une durée de 15 à 600 secondes.');}
  }
  if(el.id==='import-file'&&el.files[0]){
    try{if(el.files[0].size>20*1024*1024)throw new Error('Le fichier est trop volumineux (20 Mo maximum).');const incoming=parseBackup(await el.files[0].text(),catalog.map(ex=>ex.id));importPreview(incoming);}catch(error){toast(error.message);}
  }
  if((el.id==='camera-file'||el.id==='gallery-file')&&el.files[0]){
    try{
      const { dataUrl, mimeType } = await compressImageFile(el.files[0]);
      await analyzeMachinePhoto(dataUrl, mimeType);
    }catch(error){
      toast(error.message||'Impossible de charger la photo.');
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
  if(editingDirty&&target!=='session'){history.replaceState(null,'','#session');confirm('Quitter la modification ?','Les changements de cette séance ne sont pas enregistrés.',()=>{editing=null;editingDirty=false;go(target);},'Quitter sans enregistrer');return;}
  tabScrollPositions.set(view,window.scrollY);view=target;if(view!=='session')editing=null;render();window.scrollTo({top:tabScrollPositions.get(view)||0,behavior:'instant'});$('#main').focus({preventScroll:true});
});
window.addEventListener('beforeunload',event=>{if(editingDirty||!$('#storage-alert').hidden){event.preventDefault();event.returnValue='';}});
window.addEventListener('resize',()=>updateTimer());
window.matchMedia?.('(min-width:700px)').addEventListener?.('change',()=>{if(appConnected&&view==='progress')render();});
function handleMobileBack(){
  const focused=document.activeElement;
  if(focused?.matches('input,textarea,select')){focused.blur();hideQuickStepper();return true;}
  if(modalKind){closeModal();return true;}
  if(editing){confirm('Quitter la modification ?','Les changements non enregistrés seront annulés.',()=>{editing=null;editingDirty=false;go('history');},'Quitter');return true;}
  if(view!=='session'){go('session');return true;}
  return false;
}
async function init(){
  try{
    if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(()=>{});}
    const response=await fetch('./data/exercises.json');if(!response.ok)throw new Error('Catalogue indisponible');baseCatalog=await response.json();if(!Array.isArray(baseCatalog)||baseCatalog.length<30)throw new Error('Catalogue incomplet');
    catalog=[...baseCatalog];byId=new Map(catalog.map(ex=>[ex.id,ex]));
    state=await connectAccount(catalog.map(ex=>ex.id));
    appConnected=true;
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
        toast(err.message||'Lien de partage invalide.');
      }
    }else if(!state.gymProfile){
      setTimeout(()=>{if(!modalKind&&!state.gymProfile)openGymSelectorModal();},450);
    }else if(!isStandaloneMode()&&!hasSeenPwaOnboarding()){
      setTimeout(()=>{if(!modalKind&&!isStandaloneMode()&&!hasSeenPwaOnboarding())openPwaInstallModal(false);},700);
    }
  }catch(error){$('#main').innerHTML=`<section class="empty-large panel"><h1>Le carnet n’a pas pu s’ouvrir.</h1><p>Vérifie ta connexion puis actualise la page. Tes séances restent dans ce navigateur.</p><button class="button primary" onclick="location.reload()">Réessayer</button></section>`;console.error(error);}
}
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
