import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../dist/account.js',import.meta.url),'utf8').replace(/^import .*;$/gm,'').replace(/export /g,'');
function harness(){
  const stored=new Map(),status={textContent:''},alert={};let remote=null,writes=0;
  const client={from(){let operation='read',value,expected;const query={select(){return query;},eq(key,v){if(key==='revision')expected=v;return query;},insert(v){operation='write';value=v;return query;},update(v){operation='write';value=v;return query;},async maybeSingle(){if(operation==='write'){if(remote&&expected!==remote.revision)return {data:null};remote=structuredClone(value);writes++;}return {data:remote};},async single(){return query.maybeSingle();}};return query;}};
  const context=vm.createContext({process:{env:{}},L:fr=>fr,structuredClone,navigator:{onLine:false},document:{querySelector:s=>s==='#save-status'?status:alert},localStorage:{setItem:(k,v)=>stored.set(k,v)},fakeClient:client});
  vm.runInContext(source+`;client=fakeClient;user={id:'a'};localKey='a';globalThis.api={saveAccount,done:()=>queue};`,context);
  return {api:context.api,context,stored,status,get remote(){return remote;},get writes(){return writes;},setRemote(v){remote=v;}};
}
test('une modification hors ligne est durable avant toute écriture réseau puis synchronisée',async()=>{
 const h=harness();h.api.saveAccount({draft:{reps:8}});
 assert.equal(JSON.parse(h.stored.get('a')).data.draft.reps,8);assert.equal(h.writes,0);
 h.context.navigator.onLine=true;h.api.saveAccount({draft:{reps:9}});await h.api.done();
 assert.equal(h.remote.data.draft.reps,9);assert.equal(JSON.parse(h.stored.get('a')).dirty,false);
});
test('des saisies rapprochées conservent la dernière valeur',async()=>{
 const h=harness();h.context.navigator.onLine=true;h.api.saveAccount({reps:8});h.api.saveAccount({reps:10});await h.api.done();
 assert.equal(h.remote.data.reps,10);assert.equal(JSON.parse(h.stored.get('a')).dirty,false);
});
test('une autre révision distante ne peut pas être écrasée',async()=>{
 const h=harness();h.setRemote({data:{reps:12},revision:3});h.context.navigator.onLine=true;h.api.saveAccount({reps:8});await h.api.done();
 assert.equal(h.remote.data.reps,12);assert.equal(h.writes,0);assert.equal(JSON.parse(h.stored.get('a')).dirty,true);
});
