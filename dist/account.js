import {createClient} from '@supabase/supabase-js';
import {emptyState,validateState,STORAGE_KEY} from './domain.js';
const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_PUBLISHABLE_KEY;
let client,user,revision=0,queue=Promise.resolve(),failed=false,pending=0;
const status=text=>{const el=document.querySelector('#save-status');if(el)el.textContent=text;};
const message=text=>{document.querySelector('#account-message').textContent=text;};
export async function connectAccount(ids){
  if(!url||!key)throw new Error('Configuration Supabase manquante. Voir DEPLOYMENT.md.');
  client=createClient(url,key);
  const overlay=document.createElement('section');overlay.id='account-gate';overlay.className='account-gate';
  overlay.innerHTML=`<form class="panel account-form"><a class="brand" href="/">SÉRIE.</a><h1>Ton carnet te suit.</h1><p>Connecte-toi pour retrouver tes séances sur tous tes appareils.</p><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Mot de passe<input name="password" type="password" autocomplete="current-password" minlength="8" required></label><button class="button primary" type="submit">Se connecter</button><button class="button secondary" type="button" id="signup">Créer mon compte</button><button class="text-button" type="button" id="reset-password">Mot de passe oublié</button><p id="account-message" role="status"></p></form>`;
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
    if(result.error)throw new Error(recovery?'Le mot de passe n’a pas pu être changé. Demande un nouveau lien.':'Email ou mot de passe incorrect, ou email non confirmé.');
    location.replace(location.pathname);
  });});
  form.querySelector('#signup').onclick=()=>action(async()=>{if(!form.reportValidity())return;const {error}=await client.auth.signUp({email:email.value,password:password.value,options:{emailRedirectTo:location.origin}});if(error)throw error;message('Consulte ta boîte mail pour confirmer ton inscription, puis connecte-toi.');});
  form.querySelector('#reset-password').onclick=()=>action(async()=>{if(!email.reportValidity())return;const {error}=await client.auth.resetPasswordForEmail(email.value,{redirectTo:location.origin});if(error)throw error;message('Si ce compte existe, un lien de réinitialisation sera envoyé.');});
  const {data:{session},error}=await client.auth.getSession();if(error)throw error;
  if(!session||recovery)await new Promise(()=>{});
  user=session.user;
  const {data:row,error:readError}=await client.from('workout_notebooks').select('data,revision').eq('user_id',user.id).maybeSingle();
  if(readError){message('Impossible de charger ton carnet. Vérifie la configuration de la base ou réessaie plus tard.');await new Promise(()=>{});}
  let data=row?validateState(row.data,ids):emptyState();revision=row?.revision||0;
  overlay.remove();
  const account=document.createElement('button');account.className='settings-link';account.textContent='Se déconnecter';account.onclick=async()=>{
    await queue;if(failed&&!window.confirm('Certaines modifications ne sont pas synchronisées. Exporte ton carnet avant de quitter. Te déconnecter quand même ?'))return;
    const {error}=await client.auth.signOut();if(error)alert('Déconnexion impossible. Réessaie.');else location.reload();
  };document.querySelector('.topbar-right').append(account);
  if(!row&&localStorage.getItem(STORAGE_KEY)){
    const notice=document.createElement('p');notice.className='storage-alert';notice.textContent='Un ancien carnet existe sur cet appareil. Pour le transférer, exporte-le depuis l’ancienne version puis utilise « Sauvegardes & réglages » → « Restaurer un fichier ». Aucun transfert automatique entre comptes.';document.querySelector('#main').before(notice);
  }
  window.addEventListener('beforeunload',e=>{if(pending||failed){e.preventDefault();e.returnValue='';}});
  status('Connecté · '+user.email);
  return data;
}
export function saveAccount(data){
  const snapshot=structuredClone(data);pending++;status('Synchronisation…');
  queue=queue.then(async()=>{
    if(failed)throw new Error('Synchronisation suspendue. Exporte le carnet puis recharge pour récupérer la dernière version.');
    let result;
    if(!revision)result=await client.from('workout_notebooks').insert({user_id:user.id,data:snapshot,revision:1}).select('revision').single();
    else result=await client.from('workout_notebooks').update({data:snapshot,revision:revision+1}).eq('user_id',user.id).eq('revision',revision).select('revision').maybeSingle();
    if(result.error||!result.data)throw new Error('Sauvegarde impossible ou carnet modifié ailleurs. Exporte tes données puis recharge avant de continuer.');
    revision=result.data.revision;
  }).catch(e=>{failed=true;status('Non synchronisé');const box=document.querySelector('#storage-alert');box.hidden=false;box.textContent=e.message+' Tu peux exporter ton carnet dans les réglages.';}).finally(()=>{pending--;if(!failed&&!pending)status('Synchronisé avec ton compte');});
  return true;
}
