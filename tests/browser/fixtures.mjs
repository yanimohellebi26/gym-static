import {emptyState,GYM_PROFILES} from '../../dist/domain.js';
export function notebook({draft=true,longNames=false}={}){
  const state=emptyState();state.gymProfile=GYM_PROFILES[0].id;state.activeProgramId='prog-ppl';
  const exercises=['developpe-couche-barre','developpe-incline-halteres','triceps-corde'];
  for(let day=1;day<=3;day++)state.sessions.push({id:`history-${day}`,name:longNames?'Séance du haut du corps — progression et travail complémentaire avec haltères':'Push · Pectoraux et triceps',date:`2026-11-0${day}`,startedAt:`2026-11-0${day}T09:00:00Z`,endedAt:`2026-11-0${day}T09:45:00Z`,notes:'',exercises:exercises.map((exerciseId,i)=>({id:`entry-${day}-${i}`,exerciseId,sets:[0,1,2].map(n=>({id:`set-${day}-${i}-${n}`,weight:i?20:40+day*5,reps:10-n,completed:true}))}))});
  if(draft)state.draft={id:'live',name:longNames?'Ma séance très longue pour les pectoraux, les épaules et les triceps':'Push · Pectoraux et triceps',date:'2026-11-04',startedAt:new Date().toISOString(),endedAt:null,notes:'',exercises:exercises.map((exerciseId,i)=>({id:`live-${i}`,exerciseId,sets:[0,1,2].map(n=>({id:`live-${i}-${n}`,weight:i?20:60,reps:10,completed:false}))}))};
  return state;
}
export async function openNotebook(page,state,path='#session'){
  await page.addInitScript(value=>{
    if(!localStorage.getItem('serie.ui.fixture'))localStorage.setItem('serie.ui.fixture',JSON.stringify(value));
    localStorage.setItem('serie_pwa_onboarding_v1','1');
  },state);
  // WebKit routes local blob videos too; compare origins so uploads keep
  // working while all external account/media requests remain isolated.
  await page.route('**/*',route=>new URL(route.request().url()).origin===`http://127.0.0.1:${process.env.UI_TEST_PORT||4187}`?route.continue():route.abort());
  await page.goto('/'+path);
  await page.locator('#main .page-heading, #main .session-toolbar').first().waitFor();
}
