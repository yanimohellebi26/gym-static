import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {randomUUID} from 'node:crypto';

const source=fs.readFileSync(new URL('../dist/google-auth.js',import.meta.url),'utf8').replace(/^import .*;$/gm,'').replace(/export /g,'');
function harness({native=true,storage=new Map(),launchUrl,enabled=true,online=true,setSessionError,closeWait}={}){
  const listeners=new Map(),calls=[],errors=[],sessions=[];let now=Date.now(),oauth;
  const FakeDate=class extends Date{static now(){return now;}};
  const session={user:{id:'native-account'}};
  const context=vm.createContext({
    L:fr=>fr,URL,URLSearchParams,Date:FakeDate,crypto:{randomUUID},navigator:{onLine:online},
    localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)},
    location:{assign:url=>calls.push(['navigate',url])},Capacitor:{isNativePlatform:()=>native},
    App:{addListener:async(name,fn)=>{listeners.set(name,fn);return {remove:async()=>listeners.delete(name)};},getLaunchUrl:async()=>({url:launchUrl})},
    Browser:{open:async options=>calls.push(['open',options.url]),close:async()=>{calls.push(['close']);await closeWait;},addListener:async(name,fn)=>{listeners.set(name,fn);return {remove:async()=>listeners.delete(name)};}},
    client:{auth:{
      signInWithOAuth:async options=>{oauth=options;calls.push(['oauth']);return {data:{url:'https://project.supabase.co/auth/v1/authorize?provider=google'},error:null};},
      setSession:async tokens=>{calls.push(['session',tokens]);return {data:{session},error:setSessionError};}
    }},
    options:{projectUrl:'https://project.supabase.co',publishableKey:'public-test-key',authUrl:new URL('https://serie.example/?share=shared-program'),request:async()=>({ok:true,json:async()=>({external:{google:enabled}})}),onSession:value=>sessions.push(value),onError:error=>errors.push(error),onCancel:()=>calls.push(['cancel'])}
  });
  vm.runInContext(source+';globalThis.api=createGoogleSignIn(client,options);',context);
  return {api:context.api,calls,listeners,errors,sessions,storage,oauth:()=>oauth,advance:ms=>{now+=ms;}};
}
function callback(oauth,{error=false}={}){
  const url=new URL(oauth.options.redirectTo);
  url.hash=error?'error=access_denied':'access_token=test-access&refresh_token=test-refresh';
  return url.href;
}
async function emit(h,url){await h.listeners.get('appUrlOpen')({url});await new Promise(resolve=>setImmediate(resolve));}

test('Google web préserve le partage et ouvre la redirection, sans navigateur natif ni portée Gmail',async()=>{
  const h=harness({native:false});await h.api.start();
  const options=h.oauth().options;
  assert.equal(new URL(options.redirectTo).searchParams.get('share'),'shared-program');
  assert.equal(new URL(options.redirectTo).searchParams.get('auth'),'google');
  assert.equal(options.queryParams.prompt,'select_account');
  assert.equal(options.scopes,undefined);
  assert.equal(h.calls.at(-1)[0],'navigate');assert.equal(h.listeners.size,0);
});

test('Google natif ouvre le navigateur système et accepte une seule fois le retour associé',async()=>{
  const h=harness();await h.api.start();
  assert.equal(h.calls.some(call=>call[0]==='open'),true);
  assert.equal(h.calls.some(call=>call[0]==='navigate'),false);
  const url=callback(h.oauth());await emit(h,url);
  assert.equal(h.sessions.length,1);assert.equal(h.calls.filter(call=>call[0]==='session').length,1);
  assert.equal(h.storage.size,0);
  await emit(h,url);assert.equal(h.sessions.length,1);
  h.api.dispose();assert.equal(h.listeners.size,0);
});

test('les retours natifs d’une autre origine, d’un autre chemin ou d’une autre tentative sont ignorés',async()=>{
  const h=harness();await h.api.start();
  const original=new URL(callback(h.oauth()));
  for(const mutate of [url=>url.protocol='other-app:',url=>url.hostname='other-host',url=>url.pathname='/other-path',url=>url.searchParams.set('request','another-request')]){
    const url=new URL(original);mutate(url);await emit(h,url.href);
  }
  assert.equal(h.sessions.length,0);assert.equal(h.calls.filter(call=>call[0]==='session').length,0);
  await emit(h,original.href);assert.equal(h.sessions.length,1);
});

test('une tentative Google native expirée ne peut pas ouvrir de session',async()=>{
  const h=harness();await h.api.start();h.advance(10*60_000+1);
  await emit(h,callback(h.oauth()));assert.equal(h.sessions.length,0);
  assert.equal(h.calls.filter(call=>call[0]==='session').length,0);
});

test('le retour Google peut reprendre après le redémarrage de l’application native',async()=>{
  const original=harness();await original.api.start();
  const restored=harness({storage:original.storage,launchUrl:callback(original.oauth())});
  await restored.api.ready;assert.equal(restored.sessions.length,1);
});

test('fermer Google annule la tentative et un retour tardif ne connecte pas le compte',async()=>{
  const h=harness();await h.api.start();const url=callback(h.oauth());
  h.listeners.get('browserFinished')();await emit(h,url);
  assert.equal(h.calls.filter(call=>call[0]==='cancel').length,1);assert.equal(h.sessions.length,0);
  assert.equal(h.storage.size,0);
});

test('un refus Google ou un jeton rejeté ne débouche jamais sur un carnet connecté',async()=>{
  const cancelled=harness();await cancelled.api.start();await emit(cancelled,callback(cancelled.oauth(),{error:true}));
  assert.equal(cancelled.errors[0].code,'google_cancelled');assert.equal(cancelled.sessions.length,0);
  const denied=harness({setSessionError:{code:'bad_jwt'}});await denied.api.start();await emit(denied,callback(denied.oauth()));
  assert.equal(denied.errors[0].code,'bad_jwt');assert.equal(denied.sessions.length,0);
});

test('quitter la connexion pendant le retour natif empêche une authentification tardive',async()=>{
  let close;
  const h=harness({closeWait:new Promise(resolve=>{close=resolve;})});await h.api.start();
  h.listeners.get('appUrlOpen')({url:callback(h.oauth())});h.api.dispose();close();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.calls.filter(call=>call[0]==='session').length,0);assert.equal(h.sessions.length,0);
});

test('Google désactivé ou téléphone hors ligne : aucun départ OAuth ni navigateur ouvert',async()=>{
  for(const [options,code] of [[{enabled:false},'google_not_configured'],[{online:false},'google_network']]){
    const h=harness(options);await assert.rejects(h.api.start(),error=>error.code===code);assert.equal(h.calls.length,0);assert.equal(h.storage.size,0);
  }
});
