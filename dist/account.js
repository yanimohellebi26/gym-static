import {createClient} from '@supabase/supabase-js';
import {emptyState,validateState,STORAGE_KEY} from './domain.js';
const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_PUBLISHABLE_KEY;
let client,user,revision=0,queue=Promise.resolve(),failed=false,pending=0,localKey,localRecord;
function cache(record){localStorage.setItem(localKey,JSON.stringify(record));localRecord=record;}
const status=text=>{const el=document.querySelector('#save-status');if(el)el.textContent=text;};
const message=text=>{document.querySelector('#account-message').textContent=text;};
export async function connectAccount(ids){
  if(!url||!key)throw new Error('Configuration Supabase manquante. Voir DEPLOYMENT.md.');
  client=createClient(url,key);
  const overlay=document.createElement('section');overlay.id='account-gate';overlay.className='account-gate';
  overlay.innerHTML=`<form class="panel account-form"><a class="brand" href="/">SÉRIE.</a><h1>Connexion</h1><p>Connecte-toi pour retrouver tes séances et tes programmes.</p><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Mot de passe<input name="password" type="password" autocomplete="current-password" minlength="8" required></label><button class="button primary" type="submit">Se connecter</button><button class="button secondary" type="button" id="signup">Créer un compte</button><button class="text-button" type="button" id="reset-password">Mot de passe oublié</button><p id="account-message" role="status"></p></form>`;
  document.body.append(overlay);
  const form=overlay.querySelector('form'),email=form.elements.email,password=form.elements.password;
  let recovery=location.hash.includes('type=recovery');
  const lock=busy=>form.querySelectorAll('button').forEach(b=>b.disabled=busy);
  const action=async fn=>{lock(true);try{await fn();}catch(e){message(e.message||'Connexion impossible. Réessaie.');}finally{lock(false);}};
  client.auth.onAuthStateChange((event,session)=>{
    if(event==='PASSWORD_RECOVERY'){recovery=true;overlay.hidden=false;email.closest('label').hidden=true;email.required=false;form.querySelector('[type=submit]').textContent='Enregistrer le nouveau mot de passe';message('Choisis ton nouveau mot de passe.');}
    if(user&&(event==='SIGNED_OUT'||session?.user?.id&&session.user.id!==user.id))location.reload();
  });
  form.addEventListener('submit',e=>{e.preventDefault();action(async()=>{
    const result=recovery?await client.auth.updateUser({password:password.value}):await client.auth.signInWithPassword({email:email.value,password:password.value});
    if(result.error)throw new Error(recovery?'Le mot de passe n’a pas pu être changé. Demande un nouveau lien.':'Email ou mot de passe incorrect.');
    location.replace(location.pathname);
  });});
  form.querySelector('#signup').onclick=()=>action(async()=>{
    if(!form.reportValidity())return;
    const {data,error}=await client.auth.signUp({email:email.value,password:password.value,options:{emailRedirectTo:location.origin}});
    if(error)throw error;
    if(data?.session){
      location.replace(location.pathname);
      return;
    }
    const signIn=await client.auth.signInWithPassword({email:email.value,password:password.value});
    if(signIn.data?.session){
      location.replace(location.pathname);
      return;
    }
    message('Compte créé ! Connecte-toi ou vérifie ta boîte mail si la confirmation est activée.');
  });
  form.querySelector('#reset-password').onclick=()=>action(async()=>{if(!email.reportValidity())return;const {error}=await client.auth.resetPasswordForEmail(email.value,{redirectTo:location.origin});if(error)throw error;message('Si ce compte existe, un lien de réinitialisation sera envoyé.');});
  // Offline access only opens this device's cached notebook; server writes still
  // require Supabase authentication and RLS when connectivity returns.
  let session;
  if(!navigator.onLine){
    try{session=JSON.parse(localStorage.getItem(`sb-${new URL(url).hostname.split('.')[0]}-auth-token`)||'null');}catch{}
  }
  if(!session?.user){const result=await client.auth.getSession();if(result.error)throw result.error;session=result.data.session;}
  if(!session||recovery)await new Promise(()=>{});
  user=session.user;
  localKey=`serie.offline.${new URL(url).hostname}.${user.id}`;
  try{localRecord=JSON.parse(localStorage.getItem(localKey)||'null');}catch{}
  const {data:row,error:readError}=navigator.onLine?await client.from('workout_notebooks').select('data,revision').eq('user_id',user.id).maybeSingle():{data:null,error:new Error('Hors ligne')};
  if(readError&&!localRecord){message('Impossible de charger ton carnet. Reconnecte-toi au réseau pour la première ouverture.');await new Promise(()=>{});}
  revision=localRecord?.dirty?localRecord.revision:row?.revision||localRecord?.revision||0;
  let data=validateState(localRecord?.dirty||readError?localRecord.data:row?.data||emptyState(),ids);
  if(!localRecord?.dirty)try{cache({data,revision,dirty:false});}catch{}
  window.addEventListener('online',()=>{if(localRecord?.dirty)saveAccount(localRecord.data);});
  setInterval(()=>{if(localRecord?.dirty&&!pending&&navigator.onLine)saveAccount(localRecord.data);},15000);
  if(localRecord?.dirty)setTimeout(()=>saveAccount(data),0);
  overlay.remove();
  const account=document.createElement('button');account.className='settings-link';account.textContent='Se déconnecter';account.onclick=async()=>{
    await queue;if(failed&&!window.confirm('Certaines modifications ne sont pas synchronisées. Exporte ton carnet avant de quitter. Te déconnecter quand même ?'))return;
    const {error}=await client.auth.signOut();if(error)alert('Déconnexion impossible. Réessaie.');else location.reload();
  };document.querySelector('.topbar-right').append(account);
  if(!row&&localStorage.getItem(STORAGE_KEY)){
    const notice=document.createElement('p');notice.className='storage-alert';notice.textContent='Un ancien carnet existe sur cet appareil. Pour le transférer, exporte-le depuis l’ancienne version puis utilise « Sauvegardes & réglages » → « Restaurer un fichier ». Aucun transfert automatique entre comptes.';document.querySelector('#main').before(notice);
  }
  window.addEventListener('beforeunload',e=>{if(failed){e.preventDefault();e.returnValue='';}});
  status(navigator.onLine?'Connecté · '+user.email:'Hors ligne · carnet enregistré sur ce téléphone');
  return data;
}
export function saveAccount(data){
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
