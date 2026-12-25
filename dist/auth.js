import {Capacitor} from '@capacitor/core';
import {createGoogleSignIn,googleReturnMessage} from './google-auth.js';
import {fullBarSvg} from './charge.js';
import {startMode} from './notebook-mode.js';
import {L,languageSwitch} from './i18n.js';

// Fermés par défaut, au moment du build (voir DEPLOYMENT.md). SIGNUP_ENABLED couvre aussi les autres
// liens envoyés par email : confirmation et mot de passe oublié.
const SIGNUP=process.env.SIGNUP_ENABLED==='true',GOOGLE=process.env.GOOGLE_SIGNIN_ENABLED==='true';

const RECOVERY_KEY='serie.auth.recovery';
const COOLDOWN_MS=60_000;
const copy={
  signin:[L('Connexion','Sign in'),L('Retrouve tes séances, tes programmes et ta progression.','Find your workouts, programs and progress again.'),L('Se connecter','Sign in')],
  signup:[L('Créer ton compte','Create your account'),L('Ton carnet de salle, toujours avec toi.','Your gym notebook, always with you.'),L('Créer mon compte','Create my account')],
  forgot:[L('Mot de passe oublié ?','Forgot your password?'),L('Saisis ton email pour recevoir un lien de réinitialisation.','Enter your email to get a reset link.'),L('Envoyer le lien','Send the link')],
  resend:[L('Confirmer ton email','Confirm your email'),L('Reçois un nouveau lien pour activer ton compte.','Get a new link to activate your account.'),L('Envoyer la confirmation','Send the confirmation')],
  confirm:[L('Vérifie tes emails','Check your email'),L('Ouvre le lien reçu pour activer ton compte. Si tu es déjà inscrit, retourne à la connexion.','Open the link we sent to activate your account. If you already have one, go back to sign in.'),L('Renvoyer le lien','Send it again')],
  sent:[L('Consulte tes emails','Check your email'),L('Si un compte correspond à cette adresse, tu recevras un lien pour choisir un nouveau mot de passe.','If an account matches this address, you’ll get a link to choose a new password.'),L('Renvoyer le lien','Send it again')],
  recovery:[L('Nouveau mot de passe','New password'),L('Choisis un nouveau mot de passe pour retrouver ton carnet.','Choose a new password to get back to your notebook.'),L('Enregistrer le mot de passe','Save password')],
  expired:[L('Ce lien n’est plus valide','This link no longer works'),SIGNUP?L('Il a expiré ou a déjà été utilisé. Demande un nouveau lien pour continuer.','It has expired or was already used. Ask for a new one to continue.'):L('Il a expiré ou a déjà été utilisé.','It has expired or was already used.'),''],
  'link-error':[L('Impossible de vérifier le lien','Couldn’t check the link'),L('Vérifie ta connexion, puis réessaie pour ouvrir ton lien.','Check your connection, then try your link again.'),L('Réessayer','Try again')],
  loading:[L('Ouverture de ton carnet…','Opening your notebook…'),L('Encore un instant.','One moment.'),''],
  unavailable:[L('Ton carnet n’a pas pu s’ouvrir','Your notebook couldn’t open'),L('Vérifie ta connexion, puis réessaie. Tes séances sont conservées.','Check your connection, then try again. Your workouts are safe.'),L('Réessayer','Try again')]
};

export function authErrorMessage(error){
  const existing=L('Impossible de créer ce compte. Essaie de te connecter ou de réinitialiser ton mot de passe.','Couldn’t create this account. Try signing in or resetting your password.');
  const expired=L('Ta connexion a expiré. Reconnecte-toi.','Your session has expired. Sign in again.');
  const messages={
    google_not_configured:L('La connexion Google n’est pas encore activée. Tu peux réessayer plus tard.','Google sign-in isn’t turned on yet. Try again later.'),
    google_unavailable:L('La connexion Google est momentanément indisponible. Réessaie dans un instant.','Google sign-in is unavailable right now. Try again in a moment.'),
    google_network:L('Connexion à Google impossible. Vérifie ton réseau, puis réessaie.','Couldn’t reach Google. Check your connection, then try again.'),
    google_cancelled:L('Connexion Google annulée. Tu peux réessayer quand tu veux.','Google sign-in cancelled. You can try again any time.'),
    google_failed:L('La connexion Google n’a pas abouti. Réessaie ou utilise ton adresse email.','Google sign-in didn’t work. Try again or use your email address.'),
    invalid_credentials:SIGNUP?L('Email ou mot de passe incorrect. Vérifie ta saisie ou utilise « Mot de passe oublié ».','Wrong email or password. Check them, or use “Forgot your password?”.'):L('Email ou mot de passe incorrect. Vérifie ta saisie.','Wrong email or password. Check what you typed.'),
    email_not_confirmed:SIGNUP?L('Confirme ton adresse email avant de te connecter.','Confirm your email address before you sign in.'):L('Cette adresse email n’a jamais été confirmée, et les confirmations sont fermées pour l’instant. Tu peux utiliser SÉRIE sans compte.','This email address was never confirmed, and confirmations are closed for now. You can use SÉRIE without an account.'),
    email_address_invalid:L('Cette adresse email n’est pas valide. Vérifie ta saisie.','This email address isn’t valid. Check what you typed.'),
    validation_failed:L('Vérifie ton email et ton mot de passe, puis réessaie.','Check your email and password, then try again.'),
    weak_password:L('Ce mot de passe est trop faible. Choisis un mot de passe plus long et difficile à deviner.','This password is too weak. Choose a longer one that’s hard to guess.'),
    same_password:L('Choisis un mot de passe différent de l’ancien.','Choose a password different from the old one.'),
    user_already_exists:existing,
    email_exists:existing,
    signup_disabled:L('Les inscriptions sont momentanément fermées. Réessaie plus tard.','Sign-ups are closed for now. Try again later.'),
    email_provider_disabled:L('La connexion par email est momentanément indisponible.','Email sign-in is unavailable right now.'),
    email_address_not_authorized:L('L’envoi des emails n’est pas disponible pour cette adresse. Contacte le responsable de l’application.','Emails can’t be sent to this address. Contact the person who runs the app.'),
    over_email_send_rate_limit:L('La limite d’envoi des emails a été atteinte. Réessaie plus tard. Si le problème persiste, contacte le responsable de l’application.','The email limit has been reached. Try again later. If it keeps happening, contact the person who runs the app.'),
    over_request_rate_limit:L('Trop de tentatives rapprochées. Patiente quelques instants avant de réessayer.','Too many attempts. Wait a moment before you try again.'),
    otp_expired:L('Ce lien a expiré ou a déjà été utilisé. Demande un nouveau lien.','This link has expired or was already used. Ask for a new one.'),
    session_not_found:expired,refresh_token_not_found:expired,refresh_token_already_used:expired,
    user_banned:L('Ce compte est désactivé. Contacte le responsable de l’application.','This account is disabled. Contact the person who runs the app.')
  };
  const unavailable=L('Le service de connexion est momentanément indisponible. Réessaie dans un instant.','Sign-in is unavailable right now. Try again in a moment.');
  if(messages[error?.code])return messages[error.code];
  if(error?.status===429)return messages.over_request_rate_limit;
  if(error?.status>=500)return unavailable;
  if(error?.name==='AuthSessionMissingError')return messages.session_not_found;
  if(!navigator.onLine||['AuthRetryableFetchError','TypeError','AbortError','TimeoutError'].includes(error?.name))return L('Connexion au serveur impossible. Vérifie ton réseau, puis réessaie.','Couldn’t reach the server. Check your connection, then try again.');
  return unavailable;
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
  overlay.innerHTML=`<div class="account-affiche"><span class="account-photo" aria-hidden="true"></span><div><div class="account-tete"><div class="brand account-brand" aria-label="SÉRIE"><span class="brand-icon" aria-hidden="true"></span>SÉRIE<span class="brand-dot">.</span></div>${languageSwitch()}</div><p>${L('Note chaque série. La fois d’après, ta charge t’attend.','Log every set. Next time, your weight is waiting.')}</p>${fullBarSvg(100)}<div class="account-start"><button class="button primary" type="button" id="account-guest">${L('Commencer sans compte','Start without an account')}</button><button class="button secondary account-visitor" type="button" id="account-visitor">${L('Voir un carnet d’exemple','See an example notebook')}</button></div><p class="account-start-note">${L('Sans compte, tes séances restent sur cet appareil.','Without an account, your workouts stay on this device.')}</p><div class="affiche-liens"><a href="./privacy.html">${L('Tes données','Your data')}</a><a href="https://github.com/yanimohellebi26/gym-static">${L('Code source','Source code')}</a><a href="https://www.yanimohellebi.tech">${L('Portfolio de Yani Mohellebi','Yani Mohellebi’s portfolio')}</a></div></div></div><div class="account-content">
    ${SIGNUP?`<div class="account-tabs" aria-label="${L('Accès au compte','Account access')}"><button type="button" data-mode="signin">${L('Connexion','Sign in')}</button><button type="button" data-mode="signup">${L('Inscription','Sign up')}</button></div>`:''}
    <header class="account-heading"><h1 id="account-title" tabindex="-1"></h1><p id="account-description"></p></header>
    ${GOOGLE?`<div class="account-social"><button class="button google-button" id="google-signin" type="button"><span class="google-mark" aria-hidden="true"></span><span>${L('Continuer avec Google','Continue with Google')}</span></button><div class="account-divider"><span>${L('ou avec ton email','or with your email')}</span></div></div>`:''}
    <form class="account-form" aria-labelledby="account-title" novalidate>
      <label id="account-email-label" for="account-email">${L('Adresse email','Email address')}<input id="account-email" name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" placeholder="${L('toi@exemple.fr','you@example.com')}" enterkeyhint="next"></label>
      <div id="account-password-field" class="account-field"><label for="account-password">${L('Mot de passe','Password')}</label><div class="account-password"><input id="account-password" name="password" type="password" autocomplete="current-password" enterkeyhint="go"><button type="button" id="toggle-password" aria-label="${L('Afficher le mot de passe','Show password')}" aria-pressed="false">${L('Afficher','Show')}</button></div><small id="account-password-hint" hidden>${L('Au moins 8 caractères.','At least 8 characters.')}</small></div>
      <label id="account-confirm-label" for="account-confirm">${L('Confirmer le mot de passe','Confirm password')}<input id="account-confirm" name="confirm" type="password" autocomplete="new-password" enterkeyhint="go"></label>
      ${SIGNUP?`<button class="text-button account-forgot" type="button" data-mode="forgot">${L('Mot de passe oublié ?','Forgot your password?')}</button>`:''}
      <div class="account-email-sent" hidden><span class="account-mail-icon" aria-hidden="true">✉</span><strong id="account-email-sent"></strong><p>${L('Regarde aussi dans tes courriers indésirables.','Check your spam folder too.')}</p></div>
      <p id="account-message" class="account-message" role="status" aria-live="polite" aria-atomic="true" hidden></p>
      <button class="button primary account-submit" type="submit"></button>
    </form>
    ${SIGNUP?'':`<p class="account-closed">${L('Les inscriptions et la réinitialisation du mot de passe sont fermées pour l’instant. Les comptes existants marchent toujours.','Sign-ups and password resets are closed for now. Existing accounts still work.')}</p>`}
    <div class="account-links">
      <button class="button primary" type="button" id="confirmed-email">${L('J’ai confirmé mon email','I’ve confirmed my email')}</button>
      <button class="text-button" type="button" id="change-email">${L('Modifier l’adresse email','Change email address')}</button>
      <button class="button secondary" type="button" id="new-recovery" data-mode="forgot">${L('Réinitialiser mon mot de passe','Reset my password')}</button>
      <button class="text-button" type="button" id="new-confirmation" data-mode="resend">${L('Renvoyer la confirmation','Resend the confirmation')}</button>
      <button class="text-button" type="button" id="back-signin" data-mode="signin">${L('Retour à la connexion','Back to sign in')}</button>
      <button class="text-button" type="button" id="account-signout">${L('Se déconnecter','Sign out')}</button>
    </div>
  </div>`;
  document.body.append(overlay);
  const $=selector=>overlay.querySelector(selector);
  // Sans compte : rien n'est écrit dans Supabase (voir notebook-mode.js).
  $('#account-guest').onclick=()=>startMode('guest');
  $('#account-visitor').onclick=()=>startMode('example');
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
    submit.textContent=busy?L('Un instant…','One moment…'):seconds?L(`Renvoyer dans ${seconds} s`,`Resend in ${seconds}s`):copy[mode][2];
  }
  function render(next,{focus=true}={}){
    mode=next;message('');
    const hasEmail=['signin','signup','forgot','resend'].includes(mode),hasPassword=['signin','signup','recovery'].includes(mode),newPassword=['signup','recovery'].includes(mode),sent=['confirm','sent'].includes(mode);
    overlay.dataset.mode=mode;
    $('#account-title').textContent=copy[mode][0];$('#account-description').textContent=copy[mode][1];
    document.title=copy[mode][0]+', SÉRIE.';
    for(const el of overlay.querySelectorAll('.account-tabs,.account-social'))el.hidden=!['signin','signup'].includes(mode);
    const closed=$('.account-closed');if(closed)closed.hidden=!['signin','expired'].includes(mode);
    overlay.querySelectorAll('.account-tabs button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
    $('#account-email-label').hidden=!hasEmail;email.required=hasEmail;email.disabled=!hasEmail;email.value=emailValue;
    email.enterKeyHint=hasPassword?'next':'go';
    $('#account-password-field').hidden=!hasPassword;password.required=hasPassword;password.disabled=!hasPassword;
    password.autocomplete=newPassword?'new-password':'current-password';
    if(newPassword)password.minLength=8;else password.removeAttribute('minlength');
    password.value='';password.type='password';password.enterKeyHint=newPassword?'next':'go';
    $('#toggle-password').textContent=L('Afficher','Show');$('#toggle-password').setAttribute('aria-label',L('Afficher le mot de passe','Show password'));$('#toggle-password').setAttribute('aria-pressed','false');
    $('#account-password-hint').hidden=!newPassword;
    if(newPassword)password.setAttribute('aria-describedby','account-password-hint');else password.removeAttribute('aria-describedby');
    $('#account-confirm-label').hidden=!newPassword;confirmation.required=newPassword;confirmation.disabled=!newPassword;confirmation.value='';confirmation.type='password';confirmation.setCustomValidity('');
    const forgot=$('.account-forgot');if(forgot)forgot.hidden=mode!=='signin';
    $('.account-email-sent').hidden=!sent;$('#account-email-sent').textContent=emailValue;
    submit.hidden=['loading','expired'].includes(mode);
    $('#confirmed-email').hidden=mode!=='confirm';
    $('#change-email').hidden=!sent;
    $('#new-recovery').hidden=!SIGNUP||mode!=='expired';
    $('#new-confirmation').hidden=!SIGNUP||!['signin','expired'].includes(mode);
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
      if(SIGNUP&&error.code==='email_not_confirmed'){render('confirm');message(authErrorMessage(error),true);}
      else message(authErrorMessage(error),true);
    }
    finally{busy=false;if(!closed)controls();}
  }
  overlay.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>{
    if(busy)return;rememberEmail();render(button.dataset.mode);
  });
  $('#confirmed-email').onclick=()=>{render('signin');message(L('Connecte-toi avec ton mot de passe après avoir ouvert le lien de confirmation.','Open the confirmation link, then sign in with your password.'));};
  $('#change-email').onclick=()=>render(mode==='confirm'?'resend':'forgot');
  $('#toggle-password').onclick=()=>{
    const show=password.type==='password';password.type=confirmation.type=show?'text':'password';
    $('#toggle-password').textContent=show?L('Masquer','Hide'):L('Afficher','Show');$('#toggle-password').setAttribute('aria-label',show?L('Masquer le mot de passe','Hide password'):L('Afficher le mot de passe','Show password'));$('#toggle-password').setAttribute('aria-pressed',String(show));
  };
  email.addEventListener('input',()=>{emailValue=email.value.trim().toLowerCase();controls();});
  [password,confirmation].forEach(input=>input.addEventListener('input',()=>confirmation.setCustomValidity('')));
  $('#account-signout').onclick=()=>action(async()=>{
    const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;
    writeStorage(RECOVERY_KEY,null);location.reload();
  });
  const google=!GOOGLE?{ready:Promise.resolve(),dispose(){}}:createGoogleSignIn(client,{projectUrl,publishableKey,authUrl,request:accountFetch,
    onPending:()=>{if(!closed){busy=true;controls();}},
    onSession:accept,
    onError:error=>{if(!closed){busy=false;render('signin');message(authErrorMessage(error),true);}},
    onCancel:()=>{if(!closed){busy=false;render('signin');message(authErrorMessage({code:'google_cancelled'}));}}
  });
  if(GOOGLE)$('#google-signin').onclick=()=>action(async()=>{
    await google.start();
    if(Capacitor.isNativePlatform()&&!closed)message(L('Choisis ton compte dans Google pour continuer.','Choose your account in Google to continue.'));
  });
  // A browser Back navigation may restore the page with its previous busy state.
  const restore=event=>{if(event.persisted&&!closed){busy=false;controls();}};
  window.addEventListener('pageshow',restore);
  form.addEventListener('submit',event=>{
    event.preventDefault();if(busy)return;
    if(mode==='link-error'){history.replaceState(history.state,'',authUrl.href);location.reload();return;}
    if(mode==='unavailable'){render('loading');retryResolve?.();retryResolve=null;return;}
    rememberEmail();
    if(!confirmation.disabled)confirmation.setCustomValidity(password.value===confirmation.value?'':L('Les mots de passe ne correspondent pas.','The passwords don’t match.'));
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
        markSent();render('confirm');message(L('Si ton compte attend une confirmation, un nouveau lien va arriver.','If your account is waiting for confirmation, a new link is on its way.'));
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
