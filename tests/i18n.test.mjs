import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as domain from '../dist/domain.js';

const read=name=>fs.readFileSync(new URL('../dist/'+name,import.meta.url),'utf8');
const catalog=JSON.parse(read('data/exercises.json')),english=JSON.parse(read('data/exercises-en.json'));
function load({languages=['fr-FR'],saved,search=''}={}){
  const stored=new Map(saved?[['serie.langue',saved]]:[]);
  const context=vm.createContext({URL,document:{},location:{href:'https://serie.test/'+search},history:{replaceState(){}},navigator:{languages,language:languages[0]},localStorage:{getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v)}});
  vm.runInContext(read('i18n.js').replace(/export /g,'')+';globalThis.api={lang,locale,L,tr,localizeCatalog,TERMS};',context);
  return {...context.api,stored};
}

test('la langue suit le navigateur, puis le choix enregistré, puis « ?lang »',()=>{
  assert.equal(load().lang,'fr');
  assert.equal(load({languages:['fr-CA','en']}).lang,'fr');
  assert.equal(load({languages:['en-US']}).lang,'en');
  assert.equal(load({languages:['de-DE','fr']}).lang,'en');
  assert.equal(load({languages:['en-US'],saved:'fr'}).lang,'fr');
  const asked=load({saved:'fr',search:'?lang=en'});
  assert.equal(asked.lang,'en');assert.equal(asked.stored.get('serie.langue'),'en');
});

test('toutes les valeurs françaises affichées ont une traduction',()=>{
  const {TERMS}=load({languages:['en']}),same=new Set(['Push','Pull','Machine','Biceps','Triceps','Quadriceps','Technogym Pectoral Machine','Technogym Rear Delt Machine','Technogym Selection Lat Machine']);
  const values=new Set();
  for(const ex of catalog){values.add(ex.group);values.add(ex.equipment);ex.muscles.forEach(m=>values.add(m));ex.imageLabels.forEach(l=>values.add(l));}
  for(const p of domain.BUILTIN_PROGRAMS){[p.name,p.frequency,p.level,p.description].forEach(v=>values.add(v));p.routines.forEach(r=>values.add(r.name));}
  const french=[...values].filter(v=>!same.has(v)&&!TERMS[v]);
  assert.deepEqual(french.filter(v=>v!=='Push / Pull / Legs (PPL)'),[]);
  const gyms=domain.GYM_PROFILES.flatMap(g=>[g.name,g.badge,g.description,...Object.values(g.machineLabels||{})]).filter(v=>v&&!same.has(v)&&!TERMS[v]&&/[À-ÿ]|\b(machine|poulie|presse|barre|guidée|assis|couché|triceps corde|mollets|haltères)\b/i.test(v));
  assert.deepEqual([...new Set(gyms)],[]);
});

test('en anglais, chaque exercice garde ses données et change de nom, d’étapes et de conseil',()=>{
  const {localizeCatalog}=load({languages:['en']}),result=localizeCatalog(catalog,english);
  const squat=result.find(ex=>ex.id==='squat-barre'),source=catalog.find(ex=>ex.id==='squat-barre');
  assert.equal(squat.name,source.englishName);assert.equal(squat.frenchName,source.name);
  assert.equal(squat.group,source.group);assert.deepEqual(squat.images,source.images);
  assert.deepEqual(result.filter(ex=>/[éèêàçù’]/.test(ex.steps.join(' ')+ex.tip).valueOf()&&/[éèêàçù]/.test(ex.steps.join(' ')+ex.tip)).map(ex=>ex.id),[]);
  assert.equal(load().localizeCatalog(catalog,english),catalog);
});
