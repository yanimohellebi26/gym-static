// Comptage des répétitions par pics et creux de l'angle, indépendant des repères de forme.
// Expérimental : comparé à dist/pose-analysis.js par evaluate-reps.mjs, pas utilisé par l'application.
import {calculateAngle} from '../../dist/pose-analysis.js';

export const DEFAULTS={
  minAmplitude:35,  // degrés : une oscillation plus petite n'est jamais une répétition
  adapt:0.4,        // part de l'amplitude habituelle de la série exigée pour la suivante
  returnRatio:0.6,  // part de l'amplitude à reparcourir pour valider le retour
  tauMs:100,        // constante de temps du lissage, indépendante de la cadence d'analyse
  minVisibility:0.5,
  minRepMs:500,maxRepMs:30000,
  maxGapMs:1000     // une perte plus courte ne remet pas la série à zéro
};
const JOINTS={elbow:[11,13,15],knee:[23,25,27],hip:[11,23,25],shoulder:[23,11,13]};
const median=list=>{const s=[...list].sort((a,b)=>a-b);return s[Math.floor(s.length/2)];};

// Machine à deux états sur le signal « progression » (la position cible est toujours en haut).
export function createRepCounter(profile,params={}){
  const p={...DEFAULTS,...params},sign=profile.target>profile.start?1:-1;
  let phase='low',value=null,last=null,low=null,lowAt=0,high=null,amplitudes=[],reps=0;
  const restart=()=>{phase='low';value=low=high=null;};
  return {
    get reps(){return reps;},
    push(angle,now){
      if(angle===null||!Number.isFinite(angle))return reps;
      if(last!==null&&now-last>p.maxGapMs)restart();
      const x=sign*angle,dt=last===null?0:now-last;last=now;
      value=value===null||!p.tauMs?x:value+(1-Math.exp(-dt/p.tauMs))*(x-value);
      if(phase==='low'){
        if(low===null||value<=low){low=value;lowAt=now;}
        const needed=Math.max(p.minAmplitude,amplitudes.length?p.adapt*median(amplitudes.slice(-5)):0);
        if(value-low>=needed){phase='high';high=value;}
      }else{
        high=Math.max(high,value);
        const amplitude=high-low;
        if(high-value>=p.returnRatio*amplitude){
          const duration=now-lowAt;
          if(duration>=p.minRepMs&&duration<=p.maxRepMs){reps++;amplitudes.push(amplitude);}
          phase='low';low=value;lowAt=now;
        }
      }
      return reps;
    }
  };
}

// Suit le côté le mieux visible ; n'en change que s'il est perdu plus longtemps que maxGapMs.
export function countReps(frames,profile,{width=1,height=1,...params}={}){
  const p={...DEFAULTS,...params},counter=createRepCounter(profile,p),ids=JOINTS[profile.joint];
  let side=null,seen=null,measured=0;
  const quality=(lm,s)=>Math.min(...ids.map(i=>lm[i+s]?.visibility??0));
  for(const {t,landmarks:lm} of frames){
    if(!lm)continue;
    if(side===null||(quality(lm,side)<p.minVisibility&&t-seen>p.maxGapMs))side=quality(lm,0)>=quality(lm,1)?0:1;
    if(quality(lm,side)<p.minVisibility){seen??=t;continue;}
    seen=t;measured++;
    counter.push(calculateAngle(...ids.map(i=>({x:lm[i+side].x*width/height,y:lm[i+side].y}))),t);
  }
  return {reps:counter.reps,measured:frames.length?measured/frames.length:0};
}
