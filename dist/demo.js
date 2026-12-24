// Mode visiteur : un carnet de démonstration pour voir l'application sans créer de compte.
// Rien ne part vers Supabase ; les modifications du visiteur restent dans l'onglet ouvert.
import {BUILTIN_PROGRAMS,adaptProgramForGym,emptyState,validateState} from './domain.js';

export const VISITOR_KEY='serie.visiteur';

// « ?visiteur » dans l'adresse (lien du portfolio) ou le bouton de l'écran de connexion.
export function visitorRequested(){
  try{
    if(new URLSearchParams(location.search).has('visiteur'))sessionStorage.setItem(VISITOR_KEY,'1');
    return sessionStorage.getItem(VISITOR_KEY)==='1';
  }catch{return false;}
}

export function leaveVisitor(){
  try{sessionStorage.removeItem(VISITOR_KEY);}catch{}
  location.href=location.pathname;
}

// Charges de départ en kg (par haltère pour les exercices aux haltères), +2,5 kg par semaine.
const START={
  'developpe-couche-barre':60,'developpe-incline-halteres':22,'developpe-epaules-halteres':18,'elevations-laterales':8,'triceps-corde':25,
  'tirage-vertical':55,'rowing-barre':50,'tirage-horizontal':50,'oiseau-halteres':7,'reverse-machine-flyes':25,'curl-barre':25,'curl-marteau':12,
  'squat-barre':80,'presse-cuisses':140,'souleve-terre-roumain':70,'leg-extension':45,'leg-curl-couche':35,'mollets-debout':60
};
const SMALL_STEP=new Set(['reverse-machine-flyes','elevations-laterales','oiseau-halteres','curl-marteau','developpe-epaules-halteres','developpe-incline-halteres']);
const isoDate=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

// Trois semaines de Push / Pull / Legs, la dernière séance avant-hier.
export function demoState(catalogIds,now=new Date()){
  const known=new Set(catalogIds);
  // Les séances suivent le programme tel que la salle l'adapte : la prochaine séance retrouve ainsi ses charges.
  const gymProfile='on-air',program=adaptProgramForGym(BUILTIN_PROGRAMS.find(p=>p.id==='prog-ppl'),gymProfile,known);
  // Salle choisie d'avance : sans elle, l'application ouvre d'abord le choix de la salle.
  const state={...emptyState(),gymProfile,activeProgramId:program.id};
  let n=0;
  const id=()=>`demo-${++n}`;
  for(let week=0;week<3;week++){
    program.routines.forEach((routine,index)=>{
      const day=new Date(now);day.setHours(18,0,0,0);day.setDate(day.getDate()-(20-week*7-index*2));
      const exercises=routine.exercises.filter(e=>known.has(e.exerciseId)).map(e=>{
        const step=SMALL_STEP.has(e.exerciseId)?1:2.5;
        const weight=(START[e.exerciseId]??20)+week*step;
        return {id:id(),exerciseId:e.exerciseId,sets:Array.from({length:e.setsCount},(_,k)=>({id:id(),weight,reps:k<e.setsCount-1?10:8,completed:true}))};
      });
      if(!exercises.length)return;
      state.sessions.push({id:id(),name:routine.name,date:isoDate(day),startedAt:day.toISOString(),endedAt:new Date(day.getTime()+55*60000).toISOString(),notes:'',exercises});
    });
  }
  return validateState(state,catalogIds);
}
