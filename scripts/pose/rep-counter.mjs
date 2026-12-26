// Comptage des répétitions par pics et creux, indépendant des repères de forme.
// Mesuré contre l'algorithme à seuils fixes dans docs/REP-COUNTING.md.
export const DEFAULTS={
  minRange:.5,       // part de l'amplitude nominale du signal : une oscillation plus petite n'est jamais une répétition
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
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function angle(a,b,c){
  const u=[a.x-b.x,a.y-b.y],v=[c.x-b.x,c.y-b.y],lengths=Math.hypot(...u)*Math.hypot(...v);
  return lengths>1e-8?Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/lengths)))*180/Math.PI:null;
}

// Signaux suivis. ids : repères du côté gauche (+1 à droite). range : amplitude nominale. value : grandit vers la position cible.
const angleSignal=profile=>({ids:JOINTS[profile.joint],range:Math.abs(profile.target-profile.start),
  value:q=>{const v=angle(...q);return v===null?null:profile.target>profile.start?v:-v;}});
// Hauteur d'un repère dans l'image, en tailles de corps (y descend). sign 1 : la cible est en bas.
const height=(id,sign,range)=>({ids:[id],range,value:([p],scale)=>sign*p.y/scale});
// Un angle projeté devient illisible quand le membre pointe vers la caméra ; la hauteur du corps reste mesurable.
const wrist=sign=>({ids:[11,15],range:.6,value:([s,w],scale)=>sign*(s.y-w.y)/scale});
const BODY={
  squat:[height(11,1,.4),height(23,1,.5)],
  lunge:[height(11,1,.4),height(23,1,.5)],
  pushup:[height(11,1,.4),{ids:[11,15],range:.5,value:([s,w],scale)=>(s.y-w.y)/scale}],
  bench_press:[wrist(-1),{ids:[11,15],range:.4,value:([s,w],scale)=>-distance(s,w)/scale}],
  front_raise:[wrist(1)],
  vertical_pull:[height(11,-1,.5),{ids:[11,15],range:.5,value:([s,w],scale)=>(w.y-s.y)/scale}]
};
const PULLDOWN=new Set(['tirage-vertical']); // assis : seules les mains bougent
const FREE_CURL=new Set(['curl-barre','curl-alterne','curl-marteau']);
const BENT_ROW=new Set(['rowing-barre','rowing-haltere']);

// Hauteur d'un repère au-dessus de l'épaule du même côté, en longueurs de buste.
const above=(p,i,o)=>(p[11+o].y-p[i+o].y)/(distance(p[11+o],p[23+o])||1);
const lean=p=>Math.max(...[0,1].map(o=>Math.atan2(Math.abs(p[11+o].x-p[23+o].x),p[23+o].y-p[11+o].y)*180/Math.PI));
// Posture sans laquelle le mouvement ne peut pas être l'exercice choisi : top à la position cible, low au départ.
function posture(pattern,exerciseId){
  if(pattern==='overhead_triceps')return (top,low,o)=>above(top,13,o)>=.2;
  if(pattern==='overhead_press')return (top,low,o)=>above(top,15,o)>=.2;
  if(pattern==='lateral_raise')return (top,low,o)=>above(top,15,o)>=-.35;
  if(pattern==='front_raise')return (top,low,o)=>above(top,15,o)>=-.7;
  if(BENT_ROW.has(exerciseId))return top=>lean(top)>=12;
  if(FREE_CURL.has(exerciseId))return (top,low,o)=>above(top,15,o)>=-.45&&above(low,15,o)<=-.5;
  if(pattern==='vertical_pull')return (top,low,o)=>above(low,15,o)>=0;
  return null;
}

// Un signal d'un côté du corps. La position cible est toujours en haut du signal suivi.
function createSignalCounter(signal,side,valid,p){
  const floor=p.minRange*signal.range,ids=signal.ids.map(i=>i+side);
  let phase,value,low,high,dip,recent,last=null,lastRep=-Infinity,pending=[],usual=[],reps=0;
  const restart=()=>{phase='low';value=low=high=dip=null;recent=[];};
  restart();
  const near=(a,b)=>Math.min(a,b)/Math.max(a,b)>=p.similar;
  // partial : le retour n'est pas complet, l'amplitude est celle du retour et doit ressembler à la série.
  const close=(amplitude,now,partial)=>{
    if(now-low.t<p.minRepMs||now-low.t>p.maxRepMs||(valid&&!valid(high.points,low.points,side)))return;
    if(now-lastRep>p.pauseMs)pending=[];
    lastRep=now;
    if(!pending){if(!partial||near(amplitude,median(usual.slice(-5)))){reps++;usual.push(amplitude);}return;}
    pending=pending.filter(a=>near(a,amplitude));
    pending.push(amplitude);
    if(pending.length>1){reps+=pending.length;usual.push(...pending);pending=null;}
  };
  return {
    get reps(){return reps;},
    push(points,scale,now){
      const tracked=ids.map(i=>points[i]);
      if(!tracked.every(q=>q.visibility>=p.minVisibility))return;
      const raw=signal.value(tracked,scale);
      if(!Number.isFinite(raw)||now===last)return;
      if(last!==null&&(now<last||now-last>p.maxGapMs))restart();
      recent=[...recent.filter(r=>now-r.t<p.spikeMs),{t:now,x:raw}];
      const x=recent.length<3?raw:median(recent.map(r=>r.x));
      value=value===null?x:value+(1-Math.exp(-(now-last)/p.tauMs))*(x-value);last=now;
      const here={x:value,t:now,points},needed=Math.max(floor,usual.length?p.adapt*median(usual.slice(-5)):0);
      if(phase==='low'){
        if(!low||value<=low.x)low=here;
        if(value-low.x>=needed){phase='high';high=dip=here;}
        return;
      }
      if(value>=high.x)high=dip=here;
      if(value<dip.x)dip=here;
      if(high.x-value>=p.returnRatio*(high.x-low.x)){
        close(high.x-low.x,now,false);phase='low';low=here;
      }else if(high.x-dip.x>=needed&&value-dip.x>=needed/2){
        // Se mettre au sol ou attraper la barre dépasse de loin une répétition : on repart du creux, sans attendre un retour complet.
        close(high.x-dip.x,now,true);low=dip;high=dip=here;
      }
    }
  };
}

// Debout : épaules, bassin, genoux et chevilles étagés. Aucune pompe ni développé couché ne se fait ainsi.
function standing(points){
  const level=i=>({x:(points[i].x+points[i+1].x)/2,y:(points[i].y+points[i+1].y)/2});
  const [s,h,k,a]=[11,23,25,27].map(level),xs=[s,h,k,a].map(q=>q.x),tall=a.y-s.y;
  return s.y<h.y&&h.y<k.y&&k.y<a.y&&tall>1.5*(Math.max(...xs)-Math.min(...xs))&&tall>1.8*distance(s,h);
}

// Taille du corps dans l'image : le plus long de quatre segments, pour rester stable quand l'un d'eux pointe vers la caméra.
function bodySize(points){
  const o=points[11].visibility>=points[12].visibility?0:1;
  return Math.max(distance(points[11+o],points[23+o]),distance(points[11],points[12]),distance(points[11+o],points[13+o]),distance(points[23+o],points[25+o]));
}

// Chaque signal est compté des deux côtés du corps, puis le compte retenu est la médiane des signaux :
// une oscillation vue par un seul signal ne compte pas, un signal illisible n'empêche pas les autres de compter.
export function createRepCounter(profile,{exerciseId=null,...params}={}){
  const p={...DEFAULTS,...params},valid=p.postures===false?null:posture(profile.pattern,exerciseId);
  const signals=[angleSignal(profile),...(!PULLDOWN.has(exerciseId)&&BODY[profile.pattern]||[])]
    .map(signal=>[0,1].map(side=>createSignalCounter(signal,side,valid,p)));
  let reps=0,scale=null;
  return {
    get reps(){return reps;},
    push(landmarks,now,aspect=1){
      if(!landmarks||landmarks.length<29)return reps;
      const points=landmarks.map(q=>({x:q.x*aspect,y:q.y,visibility:q.visibility??0}));
      const size=bodySize(points);
      if(!(size>0)||(LYING.has(profile.pattern)&&standing(points)))return reps;
      scale=scale===null?size:scale+(size-scale)*.02;
      for(const sides of signals)for(const side of sides)side.push(points,scale,now);
      return reps=median(signals.map(sides=>Math.max(...sides.map(side=>side.reps))));
    }
  };
}

export function countReps(frames,profile,{width=1,height:h=1,...options}={}){
  const counter=createRepCounter(profile,options);
  for(const {t,landmarks} of frames)counter.push(landmarks,t,width/h);
  return counter.reps;
}
