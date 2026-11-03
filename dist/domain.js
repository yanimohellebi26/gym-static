export const STORAGE_KEY = 'serie.workouts.v1';
export const uid = () => globalThis.crypto.randomUUID();
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
export const emptyState = () => ({version:1,sessions:[],draft:null,settings:{restSeconds:90,autoRest:true},timer:null});
export const newSet = (weightMode = 'total') => ({id:uid(),weight:weightMode === 'bodyweight' ? 0 : null,reps:null,completed:false});
export const newSession = () => ({id:uid(),name:'Ma séance',date:today(),startedAt:new Date().toISOString(),endedAt:null,notes:'',exercises:[]});
export const completedSets = session => session.exercises.flatMap(e=>e.sets.filter(s=>s.completed));
export const numberValue = value => {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const n = Number(typeof value === 'string' ? value.replace(',','.') : value);
  return Number.isFinite(n) ? n : null;
};
export const validSet = s => Number.isInteger(s.reps) && s.reps > 0 && Number.isFinite(s.weight) && s.weight >= 0;
export function lastPerformance(sessions, exerciseId, excludeId) {
  return [...sessions].filter(s=>s.id!==excludeId).sort((a,b)=>b.date.localeCompare(a.date)||b.startedAt.localeCompare(a.startedAt))
    .map(s=>({date:s.date,sets:s.exercises.filter(e=>e.exerciseId===exerciseId).flatMap(e=>e.sets.filter(v=>v.completed))})).find(s=>s.sets.length) || null;
}
export function progression(sessions, exerciseId) {
  return [...sessions].sort((a,b)=>a.date.localeCompare(b.date)||a.startedAt.localeCompare(b.startedAt)).flatMap(session=>{
    const sets=session.exercises.filter(e=>e.exerciseId===exerciseId).flatMap(e=>e.sets.filter(s=>s.completed));
    if (!sets.length) return [];
    const best=[...sets].sort((a,b)=>b.weight-a.weight||b.reps-a.reps)[0];
    return [{sessionId:session.id,date:session.date,weight:best.weight,reps:best.reps,sets:sets.length}];
  });
}
export function duplicateSession(session) {
  return {...newSession(),name:session.name,exercises:session.exercises.map(e=>({...e,id:uid(),sets:e.sets.map(s=>({...s,id:uid(),completed:false}))}))};
}
export function startTimer(seconds, now = Date.now()) {return {running:true,endsAt:now+seconds*1000,remainingMs:seconds*1000,durationMs:seconds*1000};}
export function remainingSeconds(timer, now = Date.now()) {return timer ? Math.max(0,Math.ceil((timer.running ? timer.endsAt-now : timer.remainingMs)/1000)) : 0;}
export function pauseTimer(timer, now = Date.now()) {return {...timer,running:false,remainingMs:remainingSeconds(timer,now)*1000,endsAt:null};}
export function resumeTimer(timer, now = Date.now()) {return {...timer,running:true,endsAt:now+timer.remainingMs};}

const fail = message => {throw new Error(message);};
const object = v => !!v && typeof v === 'object' && !Array.isArray(v);
const string = (v,max=200) => typeof v==='string' && v.length<=max;
const dateValid = s => typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
const isoValid = s => typeof s==='string' && s.length<=40 && Number.isFinite(Date.parse(s));
export function validateState(input, catalogIds) {
  if(!object(input)||input.version!==1) fail('Ce format de sauvegarde n’est pas compatible.');
  const ids = new Set(catalogIds);
  const recordIds = new Set();
  function id(value) {
    if(!string(value,100)||!value||recordIds.has(value)) fail('La sauvegarde contient un identifiant invalide ou répété.');
    recordIds.add(value); return value;
  }
  function readSession(s,draft) {
    if(!object(s)||!string(s.name)||!dateValid(s.date)||!isoValid(s.startedAt)||!(s.endedAt===null||isoValid(s.endedAt))||!string(s.notes,5000)||!Array.isArray(s.exercises)||s.exercises.length>80) fail('Une séance de la sauvegarde est invalide.');
    if(!draft && s.endedAt===null) fail('Une séance terminée n’a pas de date de fin.');
    if(draft && s.endedAt!==null) fail('La séance en cours est invalide.');
    const session={id:id(s.id),name:s.name,date:s.date,startedAt:s.startedAt,endedAt:s.endedAt,notes:s.notes,exercises:s.exercises.map(e=>{
      if(!object(e)||!ids.has(e.exerciseId)||!Array.isArray(e.sets)||e.sets.length>100||e.sets.length<1) fail('La sauvegarde contient un exercice inconnu ou invalide.');
      return {id:id(e.id),exerciseId:e.exerciseId,sets:e.sets.map(set=>{
        if(!object(set)||typeof set.completed!=='boolean'||!(set.weight===null||Number.isFinite(set.weight)&&set.weight>=0)||!(set.reps===null||Number.isInteger(set.reps)&&set.reps>=0)||set.completed&&!validSet(set)) fail('Une série contient des répétitions ou une charge invalides.');
        return {id:id(set.id),weight:set.weight,reps:set.reps,completed:set.completed};
      })};
    })};
    if(!draft && !completedSets(session).length) fail('Une séance terminée ne contient aucune série réalisée.');
    return session;
  }
  if(!Array.isArray(input.sessions)||input.sessions.length>10000) fail('La liste des séances est invalide.');
  if(!object(input.settings)||!Number.isInteger(input.settings.restSeconds)||input.settings.restSeconds<15||input.settings.restSeconds>600||typeof input.settings.autoRest!=='boolean') fail('Les réglages de repos sont invalides.');
  let timer=null;
  if(input.timer!==null) {
    const t=input.timer;
    if(!object(t)||typeof t.running!=='boolean'||!Number.isFinite(t.remainingMs)||t.remainingMs<0||!Number.isFinite(t.durationMs)||t.durationMs<=0||t.running&&!Number.isFinite(t.endsAt)||!t.running&&t.endsAt!==null) fail('Le minuteur sauvegardé est invalide.');
    timer={running:t.running,endsAt:t.endsAt,remainingMs:t.remainingMs,durationMs:t.durationMs};
  }
  return {version:1,sessions:input.sessions.map(s=>readSession(s,false)),draft:input.draft===null?null:readSession(input.draft,true),settings:{restSeconds:input.settings.restSeconds,autoRest:input.settings.autoRest},timer};
}
export function parseBackup(text, catalogIds) {
  let file;
  try {file=JSON.parse(text);} catch {fail('Ce fichier n’est pas un JSON valide.');}
  if(!object(file)||file.app!=='serie'||file.version!==1) fail('Choisis une sauvegarde JSON exportée depuis SÉRIE.');
  return validateState(file.data,catalogIds);
}
export function makeBackup(state) {return JSON.stringify({app:'serie',version:1,exportedAt:new Date().toISOString(),data:state},null,2);}
export function loadState(storage, catalogIds) {
  let raw=null;
  try {
    raw=storage.getItem(STORAGE_KEY);
    return {state:raw ? validateState(JSON.parse(raw),catalogIds) : emptyState(),error:null,raw};
  } catch(error) {return {state:emptyState(),error,raw};}
}
