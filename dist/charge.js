import {L,locale} from './i18n.js';
// La charge dessinée : disques à monter de chaque côté d'une barre, ou règle graduée
// pour tout ce qui n'est pas une barre. Calcul et SVG seulement, aucun accès au carnet.
export const BAR_KG=20;
export const PLATES=[25,20,15,10,5,2.5,1.25];

// Diamètre et épaisseur dans le repère du dessin, couleurs des disques de compétition.
const PLATE_STYLE={
  25:{d:112,w:27,fill:'#d63a31',ink:'#fff'},
  20:{d:112,w:24,fill:'#2f6fd6',ink:'#fff'},
  15:{d:112,w:21,fill:'#f2be2e',ink:'#241318'},
  10:{d:86,w:18,fill:'#2f9150',ink:'#fff'},
  5:{d:64,w:15,fill:'#f1ece7',ink:'#241318'},
  2.5:{d:52,w:11,fill:'#d63a31',ink:''},
  1.25:{d:42,w:8,fill:'#b9b2b1',ink:''}
};
const kg=n=>Number(n).toLocaleString(locale,{maximumFractionDigits:2});

// Disques d'un côté, du plus lourd au plus léger. `rest` : ce que les disques usuels ne permettent pas (total).
export function loadPlates(total,bar=BAR_KG){
  if(!Number.isFinite(total)||total<bar)return null;
  let side=Math.round((total-bar)/2*100)/100;
  const plates=[];
  for(const plate of PLATES)while(side>=plate){plates.push(plate);side=Math.round((side-plate)*100)/100;}
  return {plates,rest:Math.round(side*200)/100};
}

export function platesText(total){
  const load=loadPlates(total);
  if(!load)return L(`Moins qu’une barre de ${BAR_KG} kg`,`Less than a ${BAR_KG} kg bar`);
  if(!load.plates.length&&!load.rest)return L(`Barre de ${BAR_KG} kg à vide`,`Empty ${BAR_KG} kg bar`);
  const side=load.plates.length?`${load.plates.map(kg).join(' + ')} kg ${L('par côté','per side')}`:L('Barre à vide','Empty bar');
  return `${side}${load.rest?L(`, reste ${kg(load.rest)} kg`,`, ${kg(load.rest)} kg left over`):''}, ${L(`barre de ${BAR_KG} kg`,`${BAR_KG} kg bar`)}`;
}

export function barbellSvg(total){
  const plates=loadPlates(total)?.plates||[];
  let x=62;
  const drawn=[];
  for(const plate of plates){
    const s=PLATE_STYLE[plate];
    if(x+s.w>236)break; // Le manchon est plein : le texte sous le dessin donne le compte exact.
    drawn.push(`<g><rect x="${x}" y="${60-s.d/2}" width="${s.w}" height="${s.d}" rx="3" fill="${s.fill}"/><rect x="${x+s.w-3}" y="${60-s.d/2+3}" width="1.5" height="${s.d-6}" fill="#000" opacity=".22"/>${s.ink?`<text x="${x+s.w/2-1}" y="64.5" text-anchor="middle" fill="${s.ink}">${plate}</text>`:''}</g>`);
    x+=s.w+1.5;
  }
  return `<svg class="charge-dessin" viewBox="0 0 246 120" aria-hidden="true"><rect class="barre" x="0" y="56" width="52" height="8"/><rect class="barre" x="52" y="46" width="8" height="28" rx="2"/><rect class="barre" x="60" y="52" width="184" height="16" rx="2"/>${drawn.join('')}</svg>`;
}

// Pas « rond » pour une dizaine de graduations chiffrées au plus.
export function rulerStep(max){return [1,2,5,10,20,50,100,200,500].find(step=>max/step<=6)||1000;}

export function rulerSvg(value,record){
  const top=Math.max(value||0,record||0,5)*1.12,step=rulerStep(top),minor=step/5,left=10,width=280;
  const x=v=>Math.round((left+v/top*width)*10)/10;
  const ticks=[];
  for(let i=0;i*minor<=top;i++){
    const v=Math.round(i*minor*100)/100,major=i%5===0;
    ticks.push(`<path d="M${x(v)} 62v${major?20:10}"/>${major?`<text x="${x(v)}" y="104" text-anchor="middle">${kg(v)}</text>`:''}`);
  }
  return `<svg class="charge-dessin regle" viewBox="0 0 300 120" aria-hidden="true"><path class="regle-base" d="M${left} 62H${left+width}"/>${ticks.join('')}${value>0?`<rect class="regle-valeur" x="${left}" y="40" width="${Math.max(2,x(value)-left)}" height="18"/>`:''}${record>0?`<path class="regle-record" d="M${x(record)} 34v28"/><text x="${Math.min(262,Math.max(30,x(record)))}" y="25" text-anchor="middle">record</text>`:''}</svg>`;
}

// La barre entière, chargée des deux côtés : prochaine séance, record, fin de séance.
export function fullBarSvg(total){
  const plates=loadPlates(total)?.plates||[],side=[],sleeve=246;
  let x=8;
  plates.forEach((plate,i)=>{
    const s=PLATE_STYLE[plate],w=s.w*1.15,d=s.d*1.5;
    if(x+w>sleeve-10)return; // Manchon plein : le texte voisin donne le compte exact.
    side.push(`<g class="disque" style="--rang:${i}"><rect x="${x}" y="${100-d/2}" width="${w}" height="${d}" rx="4" fill="${s.fill}"/><rect x="${x+w-4}" y="${100-d/2+4}" width="2" height="${d-8}" fill="#000" opacity=".25"/><rect x="${x+2}" y="${100-d/2+4}" width="1.5" height="${d-8}" fill="#fff" opacity=".3"/></g>`);
    x+=w+2;
  });
  const half=`<rect class="barre" x="-14" y="82" width="14" height="36" rx="3"/><rect class="barre" x="0" y="90" width="${sleeve}" height="20" rx="3"/>${side.join('')}`;
  return `<svg class="barre-entiere" viewBox="0 0 1000 200" aria-hidden="true"><rect class="barre" x="250" y="95" width="500" height="10"/><path class="moletage" d="M300 95v10M308 95v10M316 95v10M324 95v10M332 95v10M340 95v10M348 95v10M356 95v10M364 95v10M372 95v10M628 95v10M636 95v10M644 95v10M652 95v10M660 95v10M668 95v10M676 95v10M684 95v10M692 95v10M700 95v10"/><g transform="translate(750 0)">${half}</g><g transform="translate(250 0) scale(-1 1)">${half}</g></svg>`;
}

// Les disques d'un côté, en petit, à côté d'une charge dans une liste.
export function platesMiniSvg(total){
  const plates=loadPlates(total)?.plates||[];
  if(!plates.length)return '';
  let x=0;
  const drawn=plates.slice(0,6).map(plate=>{const s=PLATE_STYLE[plate],w=plate>=10?6:4,h=s.d/4;const r=`<rect x="${x}" y="${15-h/2}" width="${w}" height="${h}" rx="1.5" fill="${s.fill}"/>`;x+=w+1.5;return r;}).join('');
  return `<svg class="disques-mini" viewBox="0 0 ${x} 30" style="width:${x}px" aria-hidden="true">${drawn}</svg>`;
}

// Une haltère : la charge écrite sur les deux têtes, qui grossissent avec elle.
export function dumbbellSvg(value){
  const has=Number.isFinite(value)&&value>0,h=has?Math.min(112,54+value*1.3):54,w=h*.62,text=has?kg(value):'';
  const head=x=>`<path class="tete" d="M${x+9} ${60-h/2}h${w-18}l9 9v${h-18}l-9 9h${-(w-18)}l-9 -9v${-(h-18)}z"/>${text?`<text x="${x+w/2}" y="67" text-anchor="middle">${text}</text>`:''}`;
  return `<svg class="charge-dessin haltere" viewBox="0 0 300 120" aria-hidden="true"><rect class="barre" x="${100-6}" y="51" width="112" height="18" rx="4"/>${head(100-w)}${head(200)}</svg>`;
}

// Une pile à goupille : les plaques soulevées sont claires, la goupille est sur la charge, un trait marque le record.
export function stackSvg(value,record){
  const top=Math.max(value||0,record||0,10),step=[2.5,5,10,20,25,50,100].find(v=>top*1.15/v<=9)||200,count=Math.max(4,Math.ceil(top*1.15/step));
  const height=Math.min(18,132/count),row=v=>Math.max(0,Math.ceil(v/step-1e-9)-1);
  const slabs=Array.from({length:count},(_,i)=>{const y=4+i*height,v=(i+1)*step,on=value>0&&i<=row(value);
    return `<rect class="plaque-pile${on?' levee':''}" x="70" y="${y}" width="120" height="${height-2}" rx="2"/><text class="${on?'levee':''}" x="130" y="${y+height/2+3}" text-anchor="middle">${kg(v)}</text>`;}).join('');
  const pin=value>0?`<g class="goupille"><rect x="176" y="${4+row(value)*height+height/2-3}" width="40" height="4" rx="2"/><circle cx="220" cy="${4+row(value)*height+height/2-1}" r="6"/><text x="232" y="${4+row(value)*height+height/2+4}">${kg(value)} kg</text></g>`:'';
  const mark=record>0?`<path class="regle-record" d="M50 ${4+(row(record)+1)*height-1}h18"/><text class="record-texte" x="45" y="${4+(row(record)+1)*height+3}" text-anchor="end">record</text>`:'';
  return `<svg class="charge-dessin pile" viewBox="0 0 300 140" aria-hidden="true">${slabs}${pin}${mark}</svg>`;
}

// Une séance en un coup d'œil : un disque de fonte par exercice, d'autant plus haut qu'il a de séries.
export function routineBarSvg(setCounts){
  const drawn=setCounts.slice(0,12).map((n,i)=>{const h=Math.min(44,10+n*7.5);return `<rect class="fonte-disque" x="${18+i*15}" y="${24-h/2}" width="12" height="${h}" rx="2.5"/>`;}).join('');
  const end=18+Math.min(12,setCounts.length)*15;
  return `<svg class="barre-seance" viewBox="0 0 ${end+26} 48" style="width:${end+26}px" aria-hidden="true"><rect class="barre" x="0" y="21" width="${end+26}" height="6" rx="2"/><rect class="barre" x="8" y="15" width="6" height="18" rx="1.5"/>${drawn}</svg>`;
}
