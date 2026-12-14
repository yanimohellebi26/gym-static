import {createClient} from '@supabase/supabase-js';
import {emptyState,validateState,STORAGE_KEY} from './domain.js';
import {createAccountGate,accountFetch} from './auth.js';
import {visitorRequested,demoState,leaveVisitor} from './demo.js';
const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_PUBLISHABLE_KEY;
let client,user,revision=0,queue=Promise.resolve(),failed=false,pending=0,localKey,localRecord,visitor=false;
function cache(record){localStorage.setItem(localKey,JSON.stringify(record));localRecord=record;}
const status=text=>{const el=document.querySelector('#save-status');if(el)el.textContent=text;};
// Mode visiteur : carnet de démonstration, aucun client Supabase créé, aucune écriture.
function startVisitor(ids){
  visitor=true;
  const banner=document.createElement('p');banner.className='storage-alert visitor-banner';
  banner.textContent='Mode visiteur : carnet de démonstration. Tes modifications restent dans cet onglet et ne sont envoyées nulle part. ';
  const signup=document.createElement('button');signup.type='button';signup.className='text-button';signup.textContent='Créer mon compte';signup.onclick=leaveVisitor;
  banner.append(signup);document.querySelector('#main')?.before(banner);
  const leave=document.createElement('button');leave.className='settings-link';leave.textContent='Quitter la démo';leave.onclick=leaveVisitor;
  document.querySelector('.topbar-right')?.append(leave);
  status('Mode visiteur · rien n’est enregistré');
  return demoState(ids);
}
export const isVisitor=()=>visitor;
export async function connectAccount(ids){
  if(visitorRequested())return startVisitor(ids);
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
    revision=localRecord?.dirty?localRecord.revision:row?.revision||localRecord?.revision||0;
    let data=validateState(localRecord?.dirty||readError?localRecord.data:row?.data||emptyState(),ids);
    if(!localRecord?.dirty)try{cache({data,revision,dirty:false});}catch{}
    window.addEventListener('online',()=>{if(localRecord?.dirty)saveAccount(localRecord.data);});
    setInterval(()=>{if(localRecord?.dirty&&!pending&&navigator.onLine)saveAccount(localRecord.data);},15000);
    if(localRecord?.dirty)setTimeout(()=>saveAccount(data),0);
    gate.close();
    const account=document.createElement('button');account.className='settings-link';account.textContent='Se déconnecter';account.onclick=async()=>{
      await queue;if(failed&&!window.confirm('Certaines modifications ne sont pas synchronisées. Exporte ton carnet avant de quitter. Te déconnecter quand même ?'))return;
      const {error}=await client.auth.signOut({scope:'local'});if(error)alert('Déconnexion impossible. Réessaie.');else location.reload();
    };document.querySelector('.topbar-right').append(account);
    if(!row&&localStorage.getItem(STORAGE_KEY)){
      const notice=document.createElement('p');notice.className='storage-alert';notice.textContent='Un ancien carnet existe sur cet appareil. Pour le transférer, exporte-le depuis l’ancienne version puis utilise « Sauvegardes & réglages » → « Restaurer un fichier ». Aucun transfert automatique entre comptes.';document.querySelector('#main').before(notice);
    }
    window.addEventListener('beforeunload',e=>{if(failed){e.preventDefault();e.returnValue='';}});
    status(navigator.onLine?'Connecté · '+user.email:'Hors ligne · carnet enregistré sur ce téléphone');
    return data;
  }catch(error){gate.close();throw error;}
}
export function saveAccount(data){
  if(visitor){status('Mode visiteur · rien n’est enregistré');return true;}
  const snapshot=structuredClone(data);
  try{cache({data:snapshot,revision,dirty:true});failed=false;}
  catch{failed=true;status('Stockage local indisponible — garde cette page ouverte');return false;}
  status('Enregistré sur ce téléphone');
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
        status('Conflit entre appareils — copie locale conservée');
        const box=document.querySelector('#storage-alert');box.hidden=false;box.textContent='Le carnet a été modifié sur un autre appareil. Exporte cette copie depuis les réglages avant de résoudre le conflit. Aucune donnée distante écrasée.';return;
      }
      const result=revision?await client.from('workout_notebooks').update({data:sent,revision:revision+1}).eq('user_id',user.id).eq('revision',revision).select('revision').maybeSingle():await client.from('workout_notebooks').insert({user_id:user.id,data:sent,revision:1}).select('revision').single();
      if(result.error||!result.data)throw new Error('Écriture à réessayer');
      revision=result.data.revision;
      cache({data:localRecord.data,revision,dirty:JSON.stringify(localRecord.data)!==JSON.stringify(sent)});
    }
    status(localRecord.dirty?'Enregistré sur ce téléphone':'Synchronisé avec ton compte');
  })().catch(()=>status('Enregistré sur ce téléphone · synchronisation à réessayer')).finally(()=>pending--);
  return true;
}
