import {Capacitor} from '@capacitor/core';
import {createGoogleSignIn,googleReturnMessage} from './google-auth.js';
import {fullBarSvg} from './charge.js';

const RECOVERY_KEY='serie.auth.recovery';
const COOLDOWN_MS=60_000;
const copy={
  signin:['Connexion','Retrouve tes séances, tes programmes et ta progression.','Se connecter'],
  signup:['Créer ton compte','Ton carnet de salle, toujours avec toi.','Créer mon compte'],
  forgot:['Mot de passe oublié ?','Saisis ton email pour recevoir un lien de réinitialisation.','Envoyer le lien'],
  resend:['Confirmer ton email','Reçois un nouveau lien pour activer ton compte.','Envoyer la confirmation'],
  confirm:['Vérifie tes emails','Ouvre le lien reçu pour activer ton compte. Si tu es déjà inscrit, retourne à la connexion.','Renvoyer le lien'],
  sent:['Consulte tes emails','Si un compte correspond à cette adresse, tu recevras un lien pour choisir un nouveau mot de passe.','Renvoyer le lien'],
  recovery:['Nouveau mot de passe','Choisis un nouveau mot de passe pour retrouver ton carnet.','Enregistrer le mot de passe'],
  expired:['Ce lien n’est plus valide','Il a expiré ou a déjà été utilisé. Demande un nouveau lien pour continuer.',''],
  'link-error':['Impossible de vérifier le lien','Vérifie ta connexion, puis réessaie pour ouvrir ton lien.','Réessayer'],
  loading:['Ouverture de ton carnet…','Encore un instant.',''],
  unavailable:['Ton carnet n’a pas pu s’ouvrir','Vérifie ta connexion, puis réessaie. Tes séances sont conservées.','Réessayer']
};

export function authErrorMessage(error){
  const messages={
    google_not_configured:'La connexion Google n’est pas encore activée. Tu peux réessayer plus tard.',
    google_unavailable:'La connexion Google est momentanément indisponible. Réessaie dans un instant.',
    google_network:'Connexion à Google impossible. Vérifie ton réseau, puis réessaie.',
    google_cancelled:'Connexion Google annulée. Tu peux réessayer quand tu veux.',
    google_failed:'La connexion Google n’a pas abouti. Réessaie ou utilise ton adresse email.',
    invalid_credentials:'Email ou mot de passe incorrect. Vérifie ta saisie ou utilise « Mot de passe oublié ».',
    email_not_confirmed:'Confirme ton adresse email avant de te connecter.',
    email_address_invalid:'Cette adresse email n’est pas valide. Vérifie ta saisie.',
    validation_failed:'Vérifie ton email et ton mot de passe, puis réessaie.',
    weak_password:'Ce mot de passe est trop faible. Choisis un mot de passe plus long et difficile à deviner.',
    same_password:'Choisis un mot de passe différent de l’ancien.',
    user_already_exists:'Impossible de créer ce compte. Essaie de te connecter ou de réinitialiser ton mot de passe.',
    email_exists:'Impossible de créer ce compte. Essaie de te connecter ou de réinitialiser ton mot de passe.',
    signup_disabled:'Les inscriptions sont momentanément fermées. Réessaie plus tard.',
    email_provider_disabled:'La connexion par email est momentanément indisponible.',
    email_address_not_authorized:'L’envoi des emails n’est pas disponible pour cette adresse. Contacte le responsable de l’application.',
    over_email_send_rate_limit:'La limite d’envoi des emails a été atteinte. Réessaie plus tard. Si le problème persiste, contacte le responsable de l’application.',
    over_request_rate_limit:'Trop de tentatives rapprochées. Patiente quelques instants avant de réessayer.',
    otp_expired:'Ce lien a expiré ou a déjà été utilisé. Demande un nouveau lien.',
    session_not_found:'Ta connexion a expiré. Reconnecte-toi.',
    refresh_token_not_found:'Ta connexion a expiré. Reconnecte-toi.',
    refresh_token_already_used:'Ta connexion a expiré. Reconnecte-toi.',
    user_banned:'Ce compte est désactivé. Contacte le responsable de l’application.'
  };
  if(messages[error?.code])return messages[error.code];
  if(error?.status===429)return messages.over_request_rate_limit;
  if(error?.status>=500)return 'Le service de connexion est momentanément indisponible. Réessaie dans un instant.';
  if(error?.name==='AuthSessionMissingError')return messages.session_not_found;
  if(!navigator.onLine||['AuthRetryableFetchError','TypeError','AbortError','TimeoutError'].includes(error?.name))return 'Connexion au serveur impossible. Vérifie ton réseau, puis réessaie.';
  return 'Le service de connexion est momentanément indisponible. Réessaie dans un instant.';
}

// Bound stalled requests while retaining any cancellation signal supplied by the SDK.
export async function accountFetch(input,options={}){
  const controller=new AbortController();
  const abort=()=>controller.abort();
  if(options.signal?.aborted)abort();
  else options.signal?.addEventListener('abort',abort,{once:true});
  const timeout=setTimeout(abort,15_000);
  try{return await fetch(input,{...options,signal:controller.signal});}
  finally{clearTimeout(timeout);options.signal?.removeEventListener('abort',abort);}
}

function readStorage(key){try{return JSON.parse(sessionStorage.getItem(key)||'null');}catch{return null;}}
function writeStorage(key,value){try{if(value===null)sessionStorage.removeItem(key);else sessionStorage.setItem(key,JSON.stringify(value));}catch{}}

export function createAccountGate(client,{storageKey,projectUrl,publishableKey,authUrl=new URL(location.href)}){
  const params=new URLSearchParams(authUrl.hash.slice(1));
  const callbackError=params.has('error')||params.has('error_code')||params.has('error_description');
  const googleCallback=authUrl.searchParams.get('auth')==='google';
  let recovery=params.get('type')==='recovery';
  let recoverySession=null,mode='loading',busy=false,initializing=true,accepted=false,closed=false,retryResolve;
  let emailValue='',cooldownTimer;
  const redirectTo=Capacitor.isNativePlatform()?'https://gym-static-kohl.vercel.app/':new URL('./',authUrl).href;
  const originalTitle=document.title;
  const background=[...document.body.children].filter(el=>el instanceof HTMLElement).map(el=>({el,inert:el.inert}));
  background.forEach(({el})=>el.inert=true);
  document.body.classList.add('account-open');
  const overlay=document.createElement('section');
  overlay.id='account-gate';overlay.className='account-gate';
  overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','account-title');
  overlay.innerHTML=`<div class="account-affiche"><span class="account-photo" aria-hidden="true"></span><div><div class="brand account-brand" aria-label="SÉRIE"><span class="brand-icon" aria-hidden="true"></span>SÉRIE<span class="brand-dot">.</span></div><p>Note chaque série. La fois d’après, ta charge t’attend.</p>${fullBarSvg(100)}<button class="button secondary account-visitor" type="button" id="account-visitor">Explorer en visiteur</button><div class="affiche-liens"><a href="https://github.com/yanimohellebi26/gym-static">Code source</a><a href="https://www.yanimohellebi.tech">Portfolio de Yani Mohellebi</a></div></div></div><div class="account-content">
    <div class="account-tabs" aria-label="Accès au compte"><button type="button" data-mode="signin">Connexion</button><button type="button" data-mode="signup">Inscription</button></div>
    <header class="account-heading"><h1 id="account-title" tabindex="-1"></h1><p id="account-description"></p></header>
    <div class="account-social"><button class="button google-button" id="google-signin" type="button"><span class="google-mark" aria-hidden="true"></span><span>Continuer avec Google</span></button><div class="account-divider"><span>ou avec ton email</span></div></div>
    <form class="account-form" aria-labelledby="account-title" novalidate>
      <label id="account-email-label" for="account-email">Adresse email<input id="account-email" name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" placeholder="toi@exemple.fr" enterkeyhint="next"></label>
      <div id="account-password-field" class="account-field"><label for="account-password">Mot de passe</label><div class="account-password"><input id="account-password" name="password" type="password" autocomplete="current-password" enterkeyhint="go"><button type="button" id="toggle-password" aria-label="Afficher le mot de passe" aria-pressed="false">Afficher</button></div><small id="account-password-hint" hidden>Au moins 8 caractères.</small></div>
      <label id="account-confirm-label" for="account-confirm">Confirmer le mot de passe<input id="account-confirm" name="confirm" type="password" autocomplete="new-password" enterkeyhint="go"></label>
      <button class="text-button account-forgot" type="button" data-mode="forgot">Mot de passe oublié ?</button>
      <div class="account-email-sent" hidden><span class="account-mail-icon" aria-hidden="true">✉</span><strong id="account-email-sent"></strong><p>Regarde aussi dans tes courriers indésirables.</p></div>
      <p id="account-message" class="account-message" role="status" aria-live="polite" aria-atomic="true" hidden></p>
      <button class="button primary account-submit" type="submit"></button>
    </form>
    <div class="account-links">
      <button class="button primary" type="button" id="confirmed-email">J’ai confirmé mon email</button>
      <button class="text-button" type="button" id="change-email">Modifier l’adresse email</button>
      <button class="button secondary" type="button" id="new-recovery" data-mode="forgot">Réinitialiser mon mot de passe</button>
      <button class="text-button" type="button" id="new-confirmation" data-mode="resend">Renvoyer la confirmation</button>
      <button class="text-button" type="button" id="back-signin" data-mode="signin">Retour à la connexion</button>
      <button class="text-button" type="button" id="account-signout">Se déconnecter</button>
    </div>
    <p class="account-footer">Tes séances. Tes progrès. Ton carnet.</p>
  </div>`;
  document.body.append(overlay);
  const $=selector=>overlay.querySelector(selector);
  // Sans compte : carnet de démonstration (voir demo.js), rien n'est écrit dans Supabase.
  $('#account-visitor').addEventListener('click',()=>{try{sessionStorage.setItem('serie.visiteur','1');}catch{}location.reload();});
  const form=$('form'),email=form.elements.email,password=form.elements.password,confirmation=form.elements.confirm,submit=$('[type=submit]');
  let resolveSession;
  const session=new Promise(resolve=>{resolveSession=resolve;});

  function message(text,error=false){
    const el=$('#account-message');el.textContent=text;el.hidden=!text;el.classList.toggle('is-error',error);
    if(text)requestAnimationFrame(()=>{if(!closed)el.scrollIntoView({block:'nearest',behavior:'instant'});});
  }
  function emailKind(){return ['forgot','sent'].includes(mode)?'recovery':'signup';}
  function remaining(){
    const sent=readStorage('serie.auth.sent.'+emailKind());
    return sent?.email===emailValue?Math.max(0,Math.ceil((sent.at+COOLDOWN_MS-Date.now())/1000)):0;
  }
  function controls(){
    const isMail=['forgot','sent','resend','confirm'].includes(mode),seconds=isMail?remaining():0;
    overlay.querySelectorAll('button').forEach(button=>{button.disabled=busy;});
    form.querySelectorAll('input').forEach(input=>{input.readOnly=busy;});
    form.setAttribute('aria-busy',String(busy));
    submit.disabled=busy||seconds>0;
    submit.textContent=busy?'Un instant…':seconds?`Renvoyer dans ${seconds} s`:copy[mode][2];
  }
  function render(next,{focus=true}={}){
    mode=next;message('');
    const hasEmail=['signin','signup','forgot','resend'].includes(mode),hasPassword=['signin','signup','recovery'].includes(mode),newPassword=['signup','recovery'].includes(mode),sent=['confirm','sent'].includes(mode);
    overlay.dataset.mode=mode;
    $('#account-title').textContent=copy[mode][0];$('#account-description').textContent=copy[mode][1];
    document.title=copy[mode][0]+', SÉRIE.';
    $('.account-tabs').hidden=!['signin','signup'].includes(mode);
    $('.account-social').hidden=!['signin','signup'].includes(mode);
    overlay.querySelectorAll('.account-tabs button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
    $('#account-email-label').hidden=!hasEmail;email.required=hasEmail;email.disabled=!hasEmail;email.value=emailValue;
    email.enterKeyHint=hasPassword?'next':'go';
    $('#account-password-field').hidden=!hasPassword;password.required=hasPassword;password.disabled=!hasPassword;
    password.autocomplete=newPassword?'new-password':'current-password';
    if(newPassword)password.minLength=8;else password.removeAttribute('minlength');
    password.value='';password.type='password';password.enterKeyHint=newPassword?'next':'go';
    $('#toggle-password').textContent='Afficher';$('#toggle-password').setAttribute('aria-label','Afficher le mot de passe');$('#toggle-password').setAttribute('aria-pressed','false');
    $('#account-password-hint').hidden=!newPassword;
    if(newPassword)password.setAttribute('aria-describedby','account-password-hint');else password.removeAttribute('aria-describedby');
    $('#account-confirm-label').hidden=!newPassword;confirmation.required=newPassword;confirmation.disabled=!newPassword;confirmation.value='';confirmation.type='password';confirmation.setCustomValidity('');
    $('.account-forgot').hidden=mode!=='signin';
    $('.account-email-sent').hidden=!sent;$('#account-email-sent').textContent=emailValue;
    submit.hidden=['loading','expired'].includes(mode);
    $('#confirmed-email').hidden=mode!=='confirm';
    $('#change-email').hidden=!sent;
    $('#new-recovery').hidden=mode!=='expired';
    $('#new-confirmation').hidden=!['signin','expired'].includes(mode);
    $('#back-signin').hidden=['signin','signup','recovery','loading','unavailable'].includes(mode);
    $('#account-signout').hidden=!['recovery','unavailable'].includes(mode);
    controls();
    if(focus){$('#account-title').focus({preventScroll:true});overlay.scrollTop=0;}
  }
  function rememberEmail(){emailValue=email.value.trim().toLowerCase();email.value=emailValue;}
  function markSent(){writeStorage('serie.auth.sent.'+emailKind(),{email:emailValue,at:Date.now()});}
  function accept(current){
    if(!current?.user||accepted||closed)return;
    accepted=true;recoverySession=current;busy=false;render('loading');resolveSession(current);
  }
  function clearCallback(){
    const current=new URL(location.href);
    if(googleCallback)current.searchParams.delete('auth');
    if(params.has('access_token')||callbackError||params.has('type')||googleCallback){
      current.hash='';history.replaceState(history.state,'',current.pathname+current.search);
    }
  }
  function enterRecovery(current){
    recovery=true;recoverySession=current;writeStorage(RECOVERY_KEY,current.user.id);render('recovery');
  }
  async function action(fn){
    if(busy)return;
    busy=true;message('');controls();
    try{await fn();}
    catch(error){
      if(error.code==='email_not_confirmed'){render('confirm');message(authErrorMessage(error),true);}
      else message(authErrorMessage(error),true);
    }
    finally{busy=false;if(!closed)controls();}
  }
  overlay.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>{
    if(busy)return;rememberEmail();render(button.dataset.mode);
  });
  $('#confirmed-email').onclick=()=>{render('signin');message('Connecte-toi avec ton mot de passe après avoir ouvert le lien de confirmation.');};
  $('#change-email').onclick=()=>render(mode==='confirm'?'resend':'forgot');
  $('#toggle-password').onclick=()=>{
    const show=password.type==='password';password.type=confirmation.type=show?'text':'password';
    $('#toggle-password').textContent=show?'Masquer':'Afficher';$('#toggle-password').setAttribute('aria-label',show?'Masquer le mot de passe':'Afficher le mot de passe');$('#toggle-password').setAttribute('aria-pressed',String(show));
  };
  email.addEventListener('input',()=>{emailValue=email.value.trim().toLowerCase();controls();});
  [password,confirmation].forEach(input=>input.addEventListener('input',()=>confirmation.setCustomValidity('')));
  $('#account-signout').onclick=()=>action(async()=>{
    const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;
    writeStorage(RECOVERY_KEY,null);location.reload();
  });
  const google=createGoogleSignIn(client,{projectUrl,publishableKey,authUrl,request:accountFetch,
    onPending:()=>{if(!closed){busy=true;controls();}},
    onSession:accept,
    onError:error=>{if(!closed){busy=false;render('signin');message(authErrorMessage(error),true);}},
    onCancel:()=>{if(!closed){busy=false;render('signin');message(authErrorMessage({code:'google_cancelled'}));}}
  });
  $('#google-signin').onclick=()=>action(async()=>{
    await google.start();
    if(Capacitor.isNativePlatform()&&!closed)message('Choisis ton compte dans Google pour continuer.');
  });
  // A browser Back navigation may restore the page with its previous busy state.
  const restore=event=>{if(event.persisted&&!closed){busy=false;controls();}};
  window.addEventListener('pageshow',restore);
  form.addEventListener('submit',event=>{
    event.preventDefault();if(busy)return;
    if(mode==='link-error'){history.replaceState(history.state,'',authUrl.href);location.reload();return;}
    if(mode==='unavailable'){render('loading');retryResolve?.();retryResolve=null;return;}
    rememberEmail();
    if(!confirmation.disabled)confirmation.setCustomValidity(password.value===confirmation.value?'':'Les mots de passe ne correspondent pas.');
    if(!form.reportValidity())return;
    if(['forgot','sent','resend','confirm'].includes(mode)&&remaining()>0)return;
    action(async()=>{
      if(mode==='signin'){
        const {data,error}=await client.auth.signInWithPassword({email:emailValue,password:password.value});
        if(error)throw error;accept(data.session);
      }else if(mode==='signup'){
        const {data,error}=await client.auth.signUp({email:emailValue,password:password.value,options:{emailRedirectTo:redirectTo}});
        if(error)throw error;
        if(data.session)accept(data.session);
        else{markSent();render('confirm');}
      }else if(mode==='recovery'){
        const {error}=await client.auth.updateUser({password:password.value});if(error)throw error;
        writeStorage(RECOVERY_KEY,null);recovery=false;accept(recoverySession);
      }else if(['forgot','sent'].includes(mode)){
        const {error}=await client.auth.resetPasswordForEmail(emailValue,{redirectTo});if(error)throw error;
        markSent();render('sent');
      }else if(['resend','confirm'].includes(mode)){
        const {error}=await client.auth.resend({type:'signup',email:emailValue,options:{emailRedirectTo:redirectTo}});if(error)throw error;
        markSent();render('confirm');message('Si ton compte attend une confirmation, un nouveau lien va arriver.');
      }
    });
  });

  // Supabase holds its auth lock during callbacks: never await another Auth call here.
  const {data:{subscription}}=client.auth.onAuthStateChange((event,current)=>{
    if(closed||accepted)return;
    if(event==='PASSWORD_RECOVERY'&&current)enterRecovery(current);
    else if(event==='SIGNED_IN'&&!initializing&&!busy&&!recovery&&mode!=='expired')accept(current);
  });
  render('loading',{focus:false});
  cooldownTimer=setInterval(()=>{if(!closed&&!busy&&['forgot','sent','resend','confirm'].includes(mode))controls();},1000);
  (async()=>{
    let current;
    try{
      await google.ready.catch(()=>{});
      if(accepted||closed)return;
      // Offline access is only to this device's cached notebook. RLS still guards server data.
      if(!navigator.onLine&&!params.has('access_token')&&!callbackError){try{current=JSON.parse(localStorage.getItem(storageKey)||'null');}catch{}}
      if(!current?.user){
        // getSession can retain an older session after a failed URL callback.
        // Check the callback result before offering to change that account's password.
        const {error}=await client.auth.initialize();
        if(error&&(params.has('access_token')||callbackError)){
          if(googleCallback){initializing=false;clearCallback();render('signin');message(googleReturnMessage(params),true);return;}
          const retryable=error.name==='AuthRetryableFetchError';
          initializing=false;clearCallback();render(retryable?'link-error':'expired');return;
        }
        if(error)throw error;
      }
      if(!current?.user){const {data,error}=await client.auth.getSession();if(error)throw error;current=data.session;}
      if(accepted||closed)return;
      initializing=false;
      if(callbackError){clearCallback();render(googleCallback?'signin':'expired');if(googleCallback)message(googleReturnMessage(params),true);return;}
      if(recovery||current?.user.id===readStorage(RECOVERY_KEY)){
        clearCallback();
        if(current)enterRecovery(current);else{writeStorage(RECOVERY_KEY,null);render('expired');}
      }else if(current){clearCallback();accept(current);}
      else{clearCallback();render('signin',{focus:false});}
    }catch(error){initializing=false;clearCallback();render('signin',{focus:false});message(authErrorMessage(error),true);}
  })();

  return {
    session,
    retry(){busy=false;render('unavailable');return new Promise(resolve=>{retryResolve=resolve;});},
    close(){closed=true;clearInterval(cooldownTimer);subscription.unsubscribe();google.dispose();window.removeEventListener('pageshow',restore);overlay.remove();background.forEach(({el,inert})=>el.inert=inert);document.body.classList.remove('account-open');document.title=originalTitle;}
  };
}
