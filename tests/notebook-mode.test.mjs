import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {emptyState,loadState,STORAGE_KEY} from '../dist/domain.js';

const source=fs.readFileSync(new URL('../dist/notebook-mode.js',import.meta.url),'utf8').replace(/^import .*;$/gm,'').replace(/export /g,'');
const storage=(initial={},blocked=false)=>{
  const data={...initial};
  return new Proxy(data,{get(target,key){
    const guard=fn=>(...args)=>{if(blocked)throw new Error('refusé');return fn(...args);};
    return {getItem:guard(k=>target[k]??null),setItem:guard((k,v)=>{target[k]=String(v);}),removeItem:guard(k=>{delete target[k];})}[key]??target[key];
  }});
};
function open({href='https://serie.test/',local={},session={},blocked=false}={}){
  const localStorage=storage(local,blocked),sessionStorage=storage(session,blocked);
  const location={href,reload(){this.reloaded=true;}},history={state:null,replaceState(_s,_t,url){location.href=String(url);}};
  const context=vm.createContext({URL,URLSearchParams,Object,Date,JSON,localStorage,sessionStorage,location,history,navigator:{userAgent:''},window:{addEventListener(){}},emptyState,loadState,STORAGE_KEY});
  vm.runInContext(source+';globalThis.api={requestedMode,startMode,leaveMode,openGuest,saveGuest,unreadableGuest,eraseGuest};',context);
  return {...context.api,localStorage,sessionStorage,location};
}

test('« ?try » ouvre un carnet sans compte, retenu aux visites suivantes',()=>{
  const first=open({href:'https://serie.test/?try=1&share=abc#session'});
  assert.equal(first.requestedMode(),'guest');
  assert.equal(first.location.href,'https://serie.test/?share=abc#session');
  assert.equal(open({local:{...first.localStorage}}).requestedMode(),'guest');
});
test('un compte déjà ouvert et les liens reçus par email passent avant « ?try »',()=>{
  assert.equal(open({href:'https://serie.test/?try=1',local:{'sb-abc-auth-token':'x'}}).requestedMode(),'account');
  assert.equal(open({href:'https://serie.test/#access_token=x&type=recovery',local:{'serie.mode':'guest'}}).requestedMode(),'account');
});
test('le carnet sans compte s’enregistre et se retrouve',()=>{
  const first=open(),state=first.openGuest([]);
  assert.equal(state.sessions.length,0);
  assert.equal(first.saveGuest({...state,settings:{restSeconds:120,autoRest:false}}),true);
  assert.equal(open({local:{...first.localStorage}}).openGuest([]).settings.restSeconds,120);
});
test('un carnet illisible est mis de côté, jamais écrasé',()=>{
  const page=open({local:{[STORAGE_KEY]:'{abîmé'}}),state=page.openGuest([]);
  assert.equal(state.sessions.length,0);page.saveGuest(state);
  assert.equal(page.unreadableGuest(),'{abîmé');
});
test('un stockage refusé se signale au lieu de mentir',()=>{
  const page=open({href:'https://serie.test/?try=1',blocked:true});
  assert.equal(page.requestedMode(),'guest');page.openGuest([]);assert.equal(page.saveGuest(emptyState()),false);
});
test('tout effacer enlève le carnet et la clé, pas la langue ni les comptes hors ligne',()=>{
  const page=open({local:{[STORAGE_KEY]:'{}','serie.mode':'guest','serie.gemini_api_key.v1':'k','serie.illisible.1':'x','serie.langue':'en','serie.offline.hote.id':'{}'}});
  page.eraseGuest();page.saveGuest(emptyState());
  assert.deepEqual(Object.keys(page.localStorage).sort(),['serie.langue','serie.offline.hote.id']);
});
