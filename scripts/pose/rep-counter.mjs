// Comptage des répétitions par pics et creux de l'angle, indépendant des repères de forme.
// Mesuré contre l'ancien algorithme à seuils fixes dans docs/REP-COUNTING.md.
export const DEFAULTS={
  minRange:.5,       // part de l'amplitude nominale de l'exercice : une oscillation plus petite n'est jamais une répétition
  adapt:.5,          // part de l'amplitude habituelle de la série exigée pour la suivante
  returnRatio:.6,    // part de l'amplitude à reparcourir pour valider le retour
  tauMs:100,         // constante de temps du lissage, indépendante de la cadence d'analyse
  spikeMs:250,       // fenêtre de la médiane qui efface les sauts de repères
  minVisibility:.3,
  minRepMs:400,maxRepMs:30000,
  maxGapMs:1000,     // une perte de suivi plus courte ne remet pas le mouvement à zéro
  similar:.75,       // deux répétitions d'amplitude proche ouvrent une série ; un geste isolé ne compte pas
  pauseMs:6000       // au-delà, il faut de nouveau deux répétitions proches
};
const JOINTS={elbow:[11,13,15],knee:[23,25,27],hip:[11,23,25],shoulder:[23,11,13]};
const LYING=new Set(['pushup','bench_press','lying_triceps','hip_thrust','leg_raise']);
const median=list=>{const s=[...list].sort((a,b)=>a-b);return s[s.length>>1];};

// Un côté du corps. La position cible est toujours en haut du signal suivi.
function createSideCounter(profile,p){
  const sign=profile.target>profile.start?1:-1,floor=p.minRange*Math.abs(profile.target-profile.start);
  let phase,value,low,lowAt,high,recent,last=null,lastRep=-Infinity,pending=[],usual=[],reps=0;
  const restart=()=>{phase='low';value=low=high=null;recent=[];};
  restart();
  const close=(amplitude,now)=>{
    if(now-lastRep>p.pauseMs)pending=[];
    lastRep=now;
    if(!pending){reps++;usual.push(amplitude);return;}
    pending=pending.filter(a=>Math.min(a,amplitude)/Math.max(a,amplitude)>=p.similar);
    pending.push(amplitude);
    if(pending.length>1){reps+=pending.length;usual.push(...pending);pending=null;}
  };
  return {
    get reps(){return reps;},
    push(angle,now){
      if(last!==null&&(now<last||now-last>p.maxGapMs))restart();
      recent=[...recent.filter(r=>now-r.t<p.spikeMs),{t:now,x:sign*angle}];
      const x=recent.length<3?sign*angle:median(recent.map(r=>r.x));
      value=value===null?x:value+(1-Math.exp(-(now-last)/p.tauMs))*(x-value);last=now;
      if(phase==='low'){
        if(low===null||value<=low){low=value;lowAt=now;}
        if(value-low>=Math.max(floor,usual.length?p.adapt*median(usual.slice(-5)):0)){phase='high';high=value;}
      }else{
        high=Math.max(high,value);
        const amplitude=high-low;
        if(high-value>=p.returnRatio*amplitude){
          if(now-lowAt>=p.minRepMs&&now-lowAt<=p.maxRepMs)close(amplitude,now);
          phase='low';low=value;lowAt=now;
        }
      }
    }
  };
}

// Debout : épaules, bassin, genoux et chevilles étagés. Aucune pompe ni développé couché ne se fait ainsi.
function standing(lm,aspect){
  const level=i=>({x:(lm[i].x+lm[i+1].x)/2*aspect,y:(lm[i].y+lm[i+1].y)/2});
  const [s,h,k,a]=[11,23,25,27].map(level),xs=[s,h,k,a].map(p=>p.x),height=a.y-s.y;
  return s.y<h.y&&h.y<k.y&&k.y<a.y&&height>1.5*(Math.max(...xs)-Math.min(...xs))&&height>1.8*Math.hypot(s.x-h.x,s.y-h.y);
}

// Les deux côtés sont suivis en parallèle : le compte est celui du côté qui en a fait le plus.
export function createRepCounter(profile,params={}){
  const p={...DEFAULTS,...params},ids=JOINTS[profile.joint],sides=[0,1].map(()=>createSideCounter(profile,p));
  return {
    get reps(){return Math.max(sides[0].reps,sides[1].reps);},
    push(lm,now,aspect=1){
      if(!lm||lm.length<29||(LYING.has(profile.pattern)&&standing(lm,aspect)))return this.reps;
      sides.forEach((side,o)=>{
        const points=ids.map(i=>lm[i+o]);
        if(!points.every(q=>q&&(q.visibility??0)>=p.minVisibility))return;
        const [a,b,c]=points,u=[(a.x-b.x)*aspect,a.y-b.y],v=[(c.x-b.x)*aspect,c.y-b.y];
        const lengths=Math.hypot(...u)*Math.hypot(...v);
        if(lengths>1e-8)side.push(Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/lengths)))*180/Math.PI,now);
      });
      return this.reps;
    }
  };
}

export function countReps(frames,profile,{width=1,height=1,...params}={}){
  const counter=createRepCounter(profile,params);
  for(const {t,landmarks} of frames)counter.push(landmarks,t,width/height);
  return counter.reps;
}
