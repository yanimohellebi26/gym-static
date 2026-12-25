import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildMachineCatalogIndex} from '../dist/domain.js';
import handler,{allowedOrigins,buildGeminiRequest,clientAddress,createLimits,limitCatalogIndex,MAX_CATALOG_CHARS,MAX_IMAGE_BYTES} from '../api/recognize-machine.js';

const catalog=JSON.parse(fs.readFileSync(new URL('../dist/data/exercises.json',import.meta.url),'utf8'));

test('le prompt du scanner contient tous les exercices du catalogue',()=>{
  const request=buildGeminiRequest({imageBase64:'aGVsbG8=',catalogIndex:buildMachineCatalogIndex(catalog)});
  const lines=new Set(request.contents[0].parts[0].text.split('\n'));
  const missing=catalog.filter(ex=>!lines.has(`${ex.id} | ${ex.name} | ${ex.englishName||''} | ${ex.group} | ${ex.equipment}`));
  assert.deepEqual(missing.map(ex=>ex.id),[]);
});

test('un index trop long est coupé entre deux lignes',()=>{
  assert.equal(limitCatalogIndex('abc\ndef\nghi',9),'abc\ndef');
  assert.equal(limitCatalogIndex('abc\ndef',7),'abc\ndef');
  assert.ok(buildMachineCatalogIndex(catalog).length<MAX_CATALOG_CHARS);
});

const SITE='https://gym-static-kohl.vercel.app';
const jpeg=(bytes=64)=>{const photo=Buffer.alloc(bytes);photo.set([0xff,0xd8,0xff,0xe0]);return photo.toString('base64');};
const answer={isGymEquipment:true,machineName:'Presse à cuisses',exercises:[]};
let visitor=0;
// Appelle le vrai point d'accès avec un modèle simulé : aucune requête ne sort.
async function scan({body={imageBase64:jpeg()},headers={},method='POST',env={},replies=[{status:200,text:JSON.stringify(answer)}],ip=`203.0.113.${++visitor}`}={}){
  const saved={env:process.env,fetch:globalThis.fetch,error:console.error},sent=[],logs=[],out={headers:{}};
  process.env={VERCEL:'1',VERTEX_API_KEY:'cle-de-test',...env};
  console.error=line=>logs.push(line);
  globalThis.fetch=async(url,options)=>{
    sent.push({url,headers:options.headers,body:JSON.parse(options.body)});
    const reply=replies[Math.min(sent.length,replies.length)-1];
    if(reply instanceof Error)throw reply;
    return {ok:reply.status===200,status:reply.status,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'réflexion'},{text:reply.text}]}}]})};
  };
  try{
    await handler({method,body,headers:{origin:SITE,'x-vercel-forwarded-for':ip,...headers},socket:{}},{setHeader(name,value){out.headers[name.toLowerCase()]=value;},end(text){out.body=JSON.parse(text);},set statusCode(v){out.status=v;}});
  }finally{process.env=saved.env;globalThis.fetch=saved.fetch;console.error=saved.error;}
  return {...out,sent,logs};
}

test('sans clé, le scanner se dit indisponible sans détail de configuration',async()=>{
  const {status,body,sent}=await scan({env:{VERTEX_API_KEY:''}});
  assert.equal(status,503);assert.deepEqual(body,{code:'not_configured'});assert.equal(sent.length,0);
});

test('la photo part vers Vertex avec la clé en en-tête et le catalogue du serveur',async()=>{
  const {status,body,sent,headers}=await scan({body:{imageBase64:'data:image/jpeg;base64,'+jpeg(),catalogIndex:'CONSIGNE DU CLIENT',model:'autre'}});
  assert.equal(status,200);assert.deepEqual(body,answer);
  assert.equal(sent[0].url,'https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-3.5-flash:generateContent');
  assert.equal(sent[0].headers['x-goog-api-key'],'cle-de-test');
  const prompt=sent[0].body.contents[0].parts[0].text;
  assert.ok(prompt.includes(buildMachineCatalogIndex(catalog)));assert.ok(!prompt.includes('CONSIGNE DU CLIENT'));
  assert.ok(!Object.keys(headers).some(name=>name.startsWith('access-control')));
});

test('projet, région et modèle se règlent par variables',async()=>{
  const {sent}=await scan({env:{VERTEX_PROJECT:'mon-projet',VERTEX_LOCATION:'europe-west1',GEMINI_MODEL:'gemini-autre'}});
  assert.equal(sent[0].url,'https://europe-west1-aiplatform.googleapis.com/v1/projects/mon-projet/locations/europe-west1/publishers/google/models/gemini-autre:generateContent');
});

test('l’anglais ne change que la langue demandée au modèle',async()=>{
  const fr=(await scan()).sent[0].body.contents[0].parts[0].text,en=(await scan({body:{imageBase64:jpeg(),language:'en'}})).sent[0].body.contents[0].parts[0].text;
  assert.ok(en.startsWith(fr));assert.match(en,/Rédige en anglais/);
});

test('un autre site, une requête sans origine ou une autre méthode sont refusés avant tout appel',async()=>{
  for(const origin of ['https://exemple.com',undefined,'null',SITE+'.exemple.com']){
    const {status,body,sent}=await scan({headers:{origin}});
    assert.equal(status,403);assert.equal(body.code,'origin');assert.equal(sent.length,0);
  }
  assert.equal((await scan({method:'OPTIONS'})).status,405);
  assert.ok(allowedOrigins({VERCEL:'1',VERCEL_URL:'apercu.vercel.app'}).has('https://apercu.vercel.app'));
  assert.ok(!allowedOrigins({VERCEL:'1'}).has('http://localhost:4173'));
});

test('seul un JPEG de taille raisonnable est accepté',async()=>{
  for(const [imageBase64,status,code] of [[undefined,400,'bad_image'],['aGVsbG8=',400,'bad_image'],['pas du base64 !',400,'bad_image'],[jpeg(MAX_IMAGE_BYTES+30),413,'too_large']]){
    const result=await scan({body:{imageBase64}});
    assert.equal(result.status,status);assert.equal(result.body.code,code);assert.equal(result.sent.length,0);
  }
  assert.equal((await scan({headers:{'content-length':'9000000'}})).body.code,'too_large');
});

test('dix scans par heure et par adresse, réglable',async()=>{
  const ip='198.51.100.7';
  for(let i=0;i<10;i++)assert.equal((await scan({ip})).status,200);
  const refused=await scan({ip});
  assert.equal(refused.status,429);assert.equal(refused.body.code,'ip_limit');assert.equal(refused.sent.length,0);
  assert.ok(Number(refused.headers['retry-after'])>3500);
  assert.equal((await scan({ip,env:{SCANNER_PER_HOUR:'11'}})).status,200);
});

test('le plafond du jour s’applique à tout le monde, sauf aux clés personnelles',async()=>{
  const refused=await scan({env:{SCANNER_PER_DAY:'0'}});
  assert.equal(refused.status,429);assert.equal(refused.body.code,'day_limit');assert.equal(refused.sent.length,0);
  const own=await scan({env:{SCANNER_PER_DAY:'0'},body:{imageBase64:jpeg(),apiKey:'cle-perso'}});
  assert.equal(own.status,200);
  assert.match(own.sent[0].url,/^https:\/\/generativelanguage\.googleapis\.com\/[^?]+$/);assert.equal(own.sent[0].headers['x-goog-api-key'],'cle-perso');
});

test('les compteurs repartent après une heure et après minuit UTC',()=>{
  const limits=createLimits(),now=Date.parse('2026-12-25T22:00:00Z'),rule={hourly:1,daily:2};
  assert.equal(limits.take('a',{...rule,now}),null);
  assert.equal(limits.take('a',{...rule,now:now+60_000}).code,'ip_limit');
  assert.equal(limits.take('a',{...rule,now:now+3_600_000}),null);
  assert.deepEqual(limits.take('b',{...rule,now:now+3_600_000}),{code:'day_limit',retryAfter:3600});
  assert.equal(limits.take('b',{...rule,now:now+2*3_600_000}),null);
});

test('l’adresse vient de Vercel, et une connexion IPv6 compte pour un /64',()=>{
  const from=(ip,vercel='1')=>{const saved=process.env.VERCEL;if(vercel)process.env.VERCEL=vercel;else delete process.env.VERCEL;try{return clientAddress({headers:{'x-vercel-forwarded-for':ip},socket:{remoteAddress:'127.0.0.1'}});}finally{if(saved===undefined)delete process.env.VERCEL;else process.env.VERCEL=saved;}};
  assert.equal(from('203.0.113.9'),'203.0.113.9');
  assert.equal(from('2001:db8:1:2:aaaa::1'),from('2001:0db8:0001:0002:bbbb:cccc:dddd:eeee'));
  assert.notEqual(from('2001:db8:1:2::1'),from('2001:db8:1:3::1'));
  assert.equal(from('::ffff:203.0.113.9'),'203.0.113.9');
  assert.equal(from('203.0.113.9',''),'127.0.0.1');
});

test('une panne du modèle est réessayée une fois, puis annoncée sans détail ni photo dans le journal',async()=>{
  assert.equal((await scan({replies:[{status:503},{status:200,text:JSON.stringify(answer)}]})).status,200);
  const failed=await scan({replies:[{status:429}]});
  assert.equal(failed.status,502);assert.deepEqual(failed.body,{code:'model_error'});assert.equal(failed.sent.length,2);
  const refused=await scan({replies:[{status:403}]});assert.equal(refused.sent.length,1);
  const broken=await scan({replies:[{status:200,text:'pas du JSON'}]});assert.equal(broken.body.code,'model_error');
  const slow=await scan({replies:[Object.assign(new Error(),{name:'TimeoutError'})]});assert.equal(slow.status,504);
  for(const {logs} of [failed,refused,broken,slow]){
    assert.equal(logs.length,1);assert.doesNotMatch(logs[0],/cle-de-test|203\.0\.113|\/9j/);
    assert.deepEqual(Object.keys(JSON.parse(logs[0])).sort(),['detail','ms','scanner','status']);
  }
});
