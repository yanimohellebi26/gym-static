import {Capacitor} from '@capacitor/core';
import {App} from '@capacitor/app';
import {Browser} from '@capacitor/browser';
import {L} from './i18n.js';

export const GOOGLE_NATIVE_REDIRECT='com.serie.carnet://auth/callback';
const FLOW_KEY='serie.auth.google.native';
const FLOW_LIFETIME=10*60_000;

export function googleReturnMessage(params){
  return params.get('error')==='access_denied'&&!params.get('error_code')
    ?L('Connexion Google annulée. Tu peux réessayer quand tu veux.','Google sign-in cancelled. You can try again any time.')
    :L('La connexion Google n’a pas abouti. Réessaie ou utilise ton adresse email.','Google sign-in didn’t work. Try again or use your email address.');
}

// Web uses a full-page redirect (including installed PWAs). Native builds use
// Safari / Chrome Custom Tabs, never the app WebView, then validate the deep link.
export function createGoogleSignIn(client,{projectUrl,publishableKey,authUrl,request=fetch,onSession,onError,onCancel,onPending}){
  const native=Capacitor.isNativePlatform(),listeners=[];
  let disposed=false,completing=false,starting=false;
  function pending(){
    try{
      const value=JSON.parse(localStorage.getItem(FLOW_KEY)||'null');
      return value?.nonce&&Date.now()-value.createdAt<FLOW_LIFETIME&&value.createdAt<=Date.now()?value:null;
    }catch{return null;}
  }
  function clearPending(){try{localStorage.removeItem(FLOW_KEY);}catch{}}
  function cancel(){if(disposed||completing||!pending())return;clearPending();onCancel();}
  async function handleReturn(value){
    let returned;
    try{returned=new URL(value);}catch{return false;}
    const expected=new URL(GOOGLE_NATIVE_REDIRECT),flow=pending();
    if(disposed||completing||!flow||returned.protocol!==expected.protocol||returned.host!==expected.host||returned.pathname!==expected.pathname||returned.searchParams.get('request')!==flow.nonce)return false;
    completing=true;clearPending();
    onPending?.();
    try{
      const params=new URLSearchParams(returned.hash.slice(1));
      await Browser.close().catch(()=>{});
      if(disposed)return false;
      if(params.has('error')||params.has('error_code')){
        onError({code:params.get('error')==='access_denied'?'google_cancelled':'google_failed'});return true;
      }
      const access_token=params.get('access_token'),refresh_token=params.get('refresh_token');
      if(!access_token||!refresh_token){onError({code:'google_failed'});return true;}
      const {data,error}=await client.auth.setSession({access_token,refresh_token});
      if(error)throw error;
      if(!disposed)onSession(data.session);
    }catch(error){if(!disposed)onError(error);}
    finally{completing=false;}
    return true;
  }
  const ready=native?(async()=>{
    const linkListener=await App.addListener('appUrlOpen',({url})=>{void handleReturn(url);});
    if(disposed){await linkListener.remove();return;}
    listeners.push(linkListener);
    const browserListener=await Browser.addListener('browserFinished',cancel);
    if(disposed){await browserListener.remove();return;}
    listeners.push(browserListener);
    const launch=await App.getLaunchUrl();
    if(launch?.url)await handleReturn(launch.url);
  })():Promise.resolve();

  return {
    ready,
    async start(){
      if(disposed||starting)return;
      starting=true;
      try{
        await ready;
        if(!navigator.onLine)throw {code:'google_network'};
        // The SDK constructs the authorize URL without contacting the provider.
        // Check first so a disabled provider never strands the user on a JSON error.
        const response=await request(new URL('/auth/v1/settings',projectUrl),{headers:{apikey:publishableKey}});
        if(!response.ok)throw {code:'google_unavailable'};
        const settings=await response.json();
        if(settings.external?.google!==true)throw {code:'google_not_configured'};
        const redirect=new URL(native?GOOGLE_NATIVE_REDIRECT:authUrl.origin+authUrl.pathname);
        redirect.searchParams.set('auth','google');
        if(native){
          const flow={nonce:crypto.randomUUID(),createdAt:Date.now()};
          localStorage.setItem(FLOW_KEY,JSON.stringify(flow));
          redirect.searchParams.set('request',flow.nonce);
        }else if(authUrl.searchParams.has('share'))redirect.searchParams.set('share',authUrl.searchParams.get('share'));
        const {data,error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:redirect.href,skipBrowserRedirect:true,queryParams:{prompt:'select_account'}}});
        if(error)throw error;
        // Only navigate to this project's authorization endpoint supplied by the SDK.
        const authorization=new URL(data.url),project=new URL(projectUrl);
        if(authorization.origin!==project.origin||authorization.pathname!=='/auth/v1/authorize')throw {code:'google_failed'};
        if(native)await Browser.open({url:authorization.href,toolbarColor:'#ffffff',presentationStyle:'fullscreen'});
        else location.assign(authorization.href);
      }catch(error){if(native)clearPending();throw error;}
      finally{starting=false;}
    },
    dispose(){disposed=true;clearPending();listeners.splice(0).forEach(listener=>{listener.remove().catch(()=>{});});}
  };
}
