import {createClient} from '@supabase/supabase-js';
import {emptyState,validateState,STORAGE_KEY} from './domain.js';
import {createAccountGate,accountFetch} from './auth.js';
import {demoState} from './demo.js';
import {requestedMode,startMode,leaveMode,openGuest,saveGuest,unreadableGuest,inAppBrowser,guestNoticePending,dismissGuestNotice} from './notebook-mode.js';
import {L} from './i18n.js';
const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_PUBLISHABLE_KEY;
let client,user,revision=0,queue=Promise.resolve(),failed=false,pending=0,localKey,localRecord,mode='account',erased=false;
function cache(record){localStorage.setItem(localKey,JSON.stringify(record));localRecord=record;}
const status=text=>{const el=document.querySelector('#save-status');if(el)el.textContent=text;};
function banner(text,buttons){
  const el=document.createElement('p');el.className='visitor-banner';
  const span=document.createElement('span');span.textContent=text;el.append(span);
  for(const [label,action] of buttons){const button=document.createElement('button');button.type='button';button.className='text-button';button.textContent=label;button.onclick=()=>action(el);el.append(button);}
  document.querySelector('#main')?.before(el);
}
function topbarButton(label,action){
  const button=document.createElement('button');button.type='button';button.className='settings-link';button.textContent=label;button.onclick=action;
  document.querySelector('.topbar-right').append(button);
}
// Aucun client Supabase n'est créé dans ces deux modes.
function openExample(ids){
  document.body.classList.add('is-visitor');
  banner(L('Carnet d’exemple : ses séances sont inventées.','Example notebook: its workouts are made up.'),[[L('Commencer le mien','Start my own'),()=>startMode('guest')],[L('Quitter','Leave'),()=>leaveMode()]]);
  status(L('Exemple · rien n’est enregistré','Example · nothing is saved'));
  return demoState(ids);
}
function openWithoutAccount(ids){
  const data=openGuest(ids);
  if(guestNoticePending())banner(inAppBrowser()
    ?L('Tu es dans le navigateur d’Instagram ou de Facebook. Ouvre cette page dans Safari ou Chrome pour retrouver tes séances plus tard.','You’re in the Instagram or Facebook browser. Open this page in Safari or Chrome to find your workouts again later.')
    :L('Tes séances restent sur cet appareil, sans compte.','Your workouts stay on this device, no account needed.'),[['OK',el=>{dismissGuestNotice();el.remove();}]]);
  topbarButton(L('Se connecter','Sign in'),leaveMode);
  status(L('Sur cet appareil','On this device'));
  return data;
}
export const accountMode=()=>mode;
export const guestRecovery=()=>mode==='guest'?unreadableGuest():null;
export async function connectAccount(ids){
  mode=requestedMode();
  if(mode==='example')return openExample(ids);
  if(mode==='guest')return openWithoutAccount(ids);
  if(!url||!key)throw new Error('Configuration Supabase manquante. Voir DEPLOYMENT.md.');
  // Capture callback details before the SDK consumes and removes the URL tokens.
  const authUrl=new URL(location.href);
  client=createClient(url,key,{global:{fetch:accountFetch}});
  client.auth.onAuthStateChange((event,session)=>{
    if(user&&(event==='SIGNED_OUT'||session?.user?.id&&session.user.id!==user.id))location.reload();
  });
  const gate=createAccountGate(client,{authUrl,projectUrl:url,publishableKey:key,storageKey:`sb-${new URL(url).hostname.split('.')[0]}-auth-token`});
  const session=await gate.session;
  try{
    user=session.user;
    localKey=`serie.offline.${new URL(url).hostname}.${user.id}`;
    try{localRecord=JSON.parse(localStorage.getItem(localKey)||'null');}catch{}
    let row,readError;
    // A temporary network failure must leave a working retry, not a frozen login form.
    do{
      const result=navigator.onLine?await client.from('workout_notebooks').select('data,revision').eq('user_id',user.id).maybeSingle():{data:null,error:new Error('Hors ligne')};
      row=result.data;readError=result.error;
      if(readError&&!localRecord)await gate.retry();
    }while(readError&&!localRecord);
    // Carnet absent en base (supprimé depuis un autre appareil) : on repart de 0, sinon chaque écriture serait vue comme un conflit.
    revision=(localRecord?.dirty||readError?localRecord.revision:row?.revision)||0;
    let data=validateState(localRecord?.dirty||readError?localRecord.data:row?.data||emptyState(),ids);
    if(!localRecord?.dirty)try{cache({data,revision,dirty:false});}catch{}
    window.addEventListener('online',()=>{if(localRecord?.dirty)saveAccount(localRecord.data);});
    setInterval(()=>{if(localRecord?.dirty&&!pending&&navigator.onLine)saveAccount(localRecord.data);},15000);
    if(localRecord?.dirty)setTimeout(()=>saveAccount(data),0);
    gate.close();
    topbarButton(L('Se déconnecter','Sign out'),async()=>{
      await queue;if(failed&&!window.confirm(L('Certaines modifications ne sont pas synchronisées. Exporte ton carnet avant de quitter. Te déconnecter quand même ?','Some changes haven’t synced. Export your notebook before you leave. Sign out anyway?')))return;
      const {error}=await client.auth.signOut({scope:'local'});if(error)alert(L('Déconnexion impossible. Réessaie.','Couldn’t sign out. Try again.'));else location.reload();
    });
    if(!row&&localStorage.getItem(STORAGE_KEY)){
      const notice=document.createElement('p');notice.className='storage-alert';notice.textContent=L('Cet appareil garde aussi un carnet sans compte. Pour le mettre ici : déconnecte-toi, choisis « Commencer sans compte », exporte une sauvegarde dans les réglages, puis restaure ce fichier dans ton compte.','This device also has a notebook without an account. To move it here: sign out, choose “Start without an account”, export a backup in Settings, then restore that file in your account.');document.querySelector('#main').before(notice);
    }
    window.addEventListener('beforeunload',e=>{if(failed){e.preventDefault();e.returnValue='';}});
    status(navigator.onLine?L('Connecté · ','Signed in · ')+user.email:L('Hors ligne · carnet enregistré sur ce téléphone','Offline · saved on this phone'));
    return data;
  }catch(error){gate.close();throw error;}
}
// Supprime le carnet en base et sa copie sur cet appareil. Le compte (adresse email) reste : il est commun à MovieCard.
export async function deleteOnlineNotebook(){
  erased=true;
  try{
    await queue;
    const {error}=await client.from('workout_notebooks').delete().eq('user_id',user.id);
    if(error)throw error;
  }catch(error){erased=false;if(localRecord?.dirty)saveAccount(localRecord.data);throw error;}
  localRecord=null;failed=false;
  try{localStorage.removeItem(localKey);}catch{}
  await client.auth.signOut({scope:'local'}).catch(()=>{});
  location.reload();
}
export function saveAccount(data){
  if(mode==='example')return true;
  if(mode==='guest'){
    const saved=saveGuest(data);
    status(saved?L('Enregistré sur cet appareil','Saved on this device'):L('Non enregistré','Not saved'));
    return saved;
  }
  if(erased)return true;
  const snapshot=structuredClone(data);
  try{cache({data:snapshot,revision,dirty:true});failed=false;}
  catch{failed=true;status(L('Stockage local indisponible — garde cette page ouverte','Local storage unavailable: keep this page open'));return false;}
  status(L('Enregistré sur ce téléphone','Saved on this phone'));
  if(pending||!navigator.onLine)return true;
  pending++;
  queue=(async()=>{
    while(localRecord.dirty&&navigator.onLine){
      const sent=structuredClone(localRecord.data);
      const remote=await client.from('workout_notebooks').select('data,revision').eq('user_id',user.id).maybeSingle();
      if(remote.error)throw remote.error;
      if((remote.data?.revision||0)!==revision){
        if(JSON.stringify(remote.data?.data)===JSON.stringify(sent)){
          revision=remote.data.revision;
          cache({data:localRecord.data,revision,dirty:JSON.stringify(localRecord.data)!==JSON.stringify(sent)});continue;
        }
        status(L('Conflit entre appareils — copie locale conservée','Conflict between devices: local copy kept'));
        const box=document.querySelector('#storage-alert');box.hidden=false;box.textContent=L('Le carnet a été modifié sur un autre appareil. Exporte cette copie depuis les réglages avant de résoudre le conflit. Aucune donnée distante écrasée.','This notebook was changed on another device. Export this copy from Settings before you resolve the conflict. Nothing was overwritten in your account.');return;
      }
      const result=revision?await client.from('workout_notebooks').update({data:sent,revision:revision+1}).eq('user_id',user.id).eq('revision',revision).select('revision').maybeSingle():await client.from('workout_notebooks').insert({user_id:user.id,data:sent,revision:1}).select('revision').single();
      if(result.error||!result.data)throw new Error('Écriture à réessayer');
      revision=result.data.revision;
      cache({data:localRecord.data,revision,dirty:JSON.stringify(localRecord.data)!==JSON.stringify(sent)});
    }
    status(localRecord.dirty?L('Enregistré sur ce téléphone','Saved on this phone'):L('Synchronisé avec ton compte','Synced with your account'));
  })().catch(()=>status(L('Enregistré sur ce téléphone · synchronisation à réessayer','Saved on this phone · sync will retry'))).finally(()=>pending--);
  return true;
}
