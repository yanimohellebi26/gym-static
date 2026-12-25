// Trois façons d'ouvrir le carnet : avec un compte, sans compte (« guest », tout reste sur l'appareil)
// ou avec le carnet d'exemple (« example », séances inventées, rien n'est écrit).
import {emptyState,loadState,STORAGE_KEY} from './domain.js';

const MODE_KEY='serie.mode',EXAMPLE_KEY='serie.visiteur',UNREADABLE='serie.illisible.',GEMINI_KEY='serie.gemini_api_key.v1',NOTICE_KEY='serie.notice';
const storageKeys=prefix=>{try{return Object.keys(localStorage).filter(k=>k.startsWith(prefix)).sort();}catch{return [];}};
const hasAccountSession=()=>storageKeys('sb-').some(k=>k.endsWith('-auth-token'));

// Liens directs : « ?visiteur » (exemple, lien du portfolio) et « ?try » (sans compte).
export function requestedMode(){
  const url=new URL(location.href),params=url.searchParams,hash=new URLSearchParams(url.hash.slice(1));
  // Retour d'un lien reçu par email ou de Google : l'écran de connexion passe avant tout.
  if(params.has('auth')||hash.has('access_token')||hash.has('error')||hash.has('error_code')||hash.has('type'))return 'account';
  if(params.has('visiteur')){try{sessionStorage.setItem(EXAMPLE_KEY,'1');}catch{}return 'example';}
  if(params.has('try')&&!hasAccountSession()){
    try{
      sessionStorage.removeItem(EXAMPLE_KEY);localStorage.setItem(MODE_KEY,'guest');
      params.delete('try');history.replaceState(history.state,'',url);
    }catch{/* Stockage refusé : « ?try » reste dans l'adresse et le carnet prévient au premier enregistrement. */}
    return 'guest';
  }
  try{
    if(sessionStorage.getItem(EXAMPLE_KEY)==='1')return 'example';
    if(localStorage.getItem(MODE_KEY)==='guest')return 'guest';
  }catch{}
  return 'account';
}

function open(parameter){
  const url=new URL(location.href);
  url.searchParams.delete('visiteur');url.searchParams.delete('try');
  if(parameter)url.searchParams.set(parameter,'1');
  if(url.href===location.href)location.reload();else location.href=url.href;
}
export function startMode(mode){
  if(mode==='guest')try{sessionStorage.removeItem(EXAMPLE_KEY);}catch{}
  open(mode==='guest'?'try':'visiteur');
}
// Retour à l'écran de connexion. Le carnet sans compte reste sur l'appareil.
export function leaveMode(){
  try{sessionStorage.removeItem(EXAMPLE_KEY);localStorage.removeItem(MODE_KEY);}catch{}
  open();
}

let erased=false;
export function openGuest(ids){
  let storage=null;
  try{storage=localStorage;}catch{return emptyState();}
  const {state,error,raw}=loadState(storage,ids);
  // Carnet illisible : le texte d'origine est mis de côté avant que le premier enregistrement ne le remplace.
  if(error&&raw)try{storage.setItem(UNREADABLE+Date.now(),raw);storage.removeItem(STORAGE_KEY);}catch{}
  // Même carnet ouvert dans un autre onglet : on relit plutôt que d'écraser.
  window.addEventListener('storage',event=>{if(event.key===STORAGE_KEY&&!erased)location.reload();});
  return state;
}
export function saveGuest(data){
  if(erased)return true;
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(data));return true;}catch{return false;}
}
export function unreadableGuest(){
  const key=storageKeys(UNREADABLE).at(-1);
  try{return key?localStorage.getItem(key):null;}catch{return null;}
}
// Efface le carnet sans compte, ses copies illisibles et la clé Gemini personnelle.
// La langue et les carnets de comptes gardés hors ligne (serie.offline.*) ne sont pas touchés.
export function eraseGuest(){
  erased=true;
  try{for(const key of [STORAGE_KEY,MODE_KEY,GEMINI_KEY,NOTICE_KEY,...storageKeys(UNREADABLE)])localStorage.removeItem(key);}catch{}
  leaveMode();
}

// Une seule fois : où vont les séances. Le navigateur intégré d'Instagram a son propre stockage.
export const inAppBrowser=()=>/Instagram|FBAN|FBAV/.test(navigator.userAgent);
export function guestNoticePending(){try{return localStorage.getItem(NOTICE_KEY)!=='1';}catch{return true;}}
export function dismissGuestNotice(){try{localStorage.setItem(NOTICE_KEY,'1');}catch{}}
