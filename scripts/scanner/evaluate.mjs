// Évalue le scanner sur les photos de dataset.json.
//   node --env-file=.env scripts/scanner/evaluate.mjs complet|tronque|sans-catalogue
//   node scripts/scanner/evaluate.mjs rapport
// Les photos sont lues dans artifacts/scanner-eval/ (non redistribuées) ; un appel déjà fait n'est pas refait.
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {buildMachineCatalogIndex,matchRecognizedExercises,normalizeText} from '../../dist/domain.js';
import {recognize,loadCatalog,MODEL} from './gemini.mjs';

const DIR='artifacts/scanner-eval/',RESULTS='docs/scanner-evaluation.json';
const ARMS=['complet','tronque','sans-catalogue'];
// Règles fixées avant les appels : la machine est correcte si le nom français ou anglais contient un de ces termes.
const NAMES={
  'leg-press':/leg press|presse a cuisses|presse a jambes|presse inclinee/,'leg-extension':/leg extension|extension des jambes|quadriceps/,
  'leg-curl':/leg curl|ischio/,'calf':/calf|mollet/,'pec-deck':/pec deck|butterfly|pec fly|chest fly|rear delt|reverse fly|ecarte/,
  'chest-press':/chest press|bench press machine|developpe (assis|couche|pectoraux)|presse pectora|presse a pectoraux/,
  'shoulder-press':/shoulder press|developpe (epaules|militaire)|presse a epaules/,'row':/row|rameur|tirage horizontal/,
  'hack-squat':/hack|squat machine|lying squat|machine a squat|leg press|presse a cuisses/,'smith':/smith|barre guidee/,
  'lat-pulldown':/pulldown|pull down|tirage vertical|tirage poitrine|poulie haute/,'cable':/cable|poulie|crossover|functional trainer|pulldown/,
  'multi-gym':/multi|cable|poulie|station/,'dip':/dip/,'ab-crunch':/ab |crunch|abdo/,'biceps-machine':/bicep/,'preacher':/preacher|larry|pupitre/,
  'triceps-machine':/tricep/,'hip-adab':/abduct|adduct/,'back-extension':/extension|hyper|lombaire|glute ham|ghd|roman chair|chaise romaine/,
  'treadmill':/treadmill|tapis/,'elliptical':/elliptic|cross trainer/,'bike':/bike|velo/,'rower':/row|rameur/,'stairs':/stair|step|escalier|climber/,
  'bench-press':/bench|banc|developpe/,'situp-bench':/sit up|situp|ab bench|abdo|decline|banc/,'bench':/bench|banc/,'rack':/rack|cage|smith/,
  'dumbbells':/dumbbell|haltere/,'kettlebells':/kettlebell/
};

async function run(arm){
  const catalog=await loadCatalog(),dataset=JSON.parse(await fs.readFile(new URL('dataset.json',import.meta.url),'utf8'));
  const old=catalog.filter(ex=>ex.equipment!=='Haltères');
  const index={complet:buildMachineCatalogIndex(catalog),tronque:buildMachineCatalogIndex(old).slice(0,35000),'sans-catalogue':''}[arm];
  const file=`${DIR}${arm}.json`,done=existsSync(file)?JSON.parse(await fs.readFile(file,'utf8')):{};
  let writing=Promise.resolve();
  const save=()=>writing=writing.then(()=>fs.writeFile(file,JSON.stringify(done)));
  const todo=dataset.filter(d=>!done[d.id]),started=Date.now();
  await Promise.all(Array.from({length:14},async()=>{
    for(let d;(d=todo.shift());){
      try{const {result,usage,ms}=await recognize(DIR+d.file,index);done[d.id]={model:MODEL,date:new Date().toISOString(),result,usage,ms};await save();}
      catch(e){console.log(arm,d.id,e.message.slice(0,120));}
    }
  }));
  console.log(`${arm} : ${Object.keys(done).length}/${dataset.length} en ${Math.round((Date.now()-started)/1000)} s`);
}

// Intervalle de Wilson à 95 %.
function wilson(k,n){if(!n)return [0,0];const z=1.96,p=k/n,c=p+z*z/(2*n),h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n)),d=1+z*z/n;return [(c-h)/d,(c+h)/d];}
const share=(k,n)=>{const [a,b]=wilson(k,n),pc=v=>Math.round(v*100);return {k,n,pct:pc(k/n),ci95:[pc(a),pc(b)]};};

async function report(){
  const catalog=await loadCatalog(),ids=new Set(catalog.map(e=>e.id)),dataset=JSON.parse(await fs.readFile(new URL('dataset.json',import.meta.url),'utf8'));
  const out={arms:{},photos:dataset.map(({file,...d})=>d)};
  for(const arm of ARMS){
    const raw=JSON.parse(await fs.readFile(`${DIR}${arm}.json`,'utf8'));
    const items=dataset.filter(d=>raw[d.id]).map(d=>{
      const {result:r,usage,model,date}=raw[d.id],names=normalizeText(`${r.machineName} / ${r.englishMachineName}`).replace(/-/g,' ');
      const off=d.label==='hors-sujet',matched=matchRecognizedExercises(r,catalog);
      return {id:d.id,label:d.label,model,date,isGymEquipment:r.isGymEquipment,machineName:r.machineName,englishMachineName:r.englishMachineName,
        ok:off?r.isGymEquipment===false:r.isGymEquipment!==false&&NAMES[d.label].test(names),
        exercises:off?[]:(r.exercises||[]).map(e=>({exerciseId:e.exerciseId,real:ids.has(e.exerciseId)})),
        matched:off?[]:matched.map(e=>e.id),inCatalog:off?0:matched.filter(e=>ids.has(e.id)).length,
        expected:d.exerciseId?matched.some(e=>e.id===d.exerciseId):null,tokens:usage?.totalTokenCount};
    });
    const gym=items.filter(i=>i.label!=='hors-sujet'),offs=items.filter(i=>i.label==='hors-sujet'),byDb=gym.filter(i=>i.expected!==null),mine=gym.filter(i=>i.expected===null);
    const ex=gym.flatMap(i=>i.exercises),count=(l,f)=>l.filter(f).length;
    out.arms[arm]={model:items[0]?.model,dates:[items.map(i=>i.date).sort()[0],items.map(i=>i.date).sort().at(-1)],
      machine:share(count(gym,i=>i.ok),gym.length),machineFreeExerciseDb:share(count(byDb,i=>i.ok),byDb.length),machineCommonsFlickr:share(count(mine,i=>i.ok),mine.length),
      refusals:share(count(offs,i=>i.ok),offs.length),realIds:share(count(ex,e=>e.real),ex.length),
      matchedInCatalog:share(gym.reduce((s,i)=>s+i.inCatalog,0),gym.reduce((s,i)=>s+i.matched.length,0)),
      sourceExerciseProposed:share(count(byDb,i=>i.expected),byDb.length),meanTokens:Math.round(items.reduce((s,i)=>s+(i.tokens||0),0)/items.length),items};
  }
  await fs.writeFile(RESULTS,JSON.stringify(out,null,1)+'\n');
  for(const [arm,a] of Object.entries(out.arms)){
    console.log('\n'+arm,a.model,a.meanTokens+' jetons/appel');
    for(const k of ['machine','machineFreeExerciseDb','machineCommonsFlickr','refusals','realIds','matchedInCatalog','sourceExerciseProposed'])console.log(' ',k.padEnd(24),`${a[k].k}/${a[k].n} = ${a[k].pct} % [${a[k].ci95.join(' – ')}]`);
    console.log('  erreurs :',a.items.filter(i=>!i.ok).map(i=>`${i.id} ${i.label} → ${i.isGymEquipment===false?'refus':i.englishMachineName}`).join(' ; ')||'aucune');
  }
}

const command=process.argv[2];
if(command==='rapport')await report();
else if(ARMS.includes(command))await run(command);
else throw new Error('Usage : evaluate.mjs '+[...ARMS,'rapport'].join('|'));
