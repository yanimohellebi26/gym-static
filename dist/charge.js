// La charge dessinée : disques à monter de chaque côté d'une barre, ou règle graduée
// pour tout ce qui n'est pas une barre. Calcul et SVG seulement, aucun accès au carnet.
export const BAR_KG=20;
export const PLATES=[25,20,15,10,5,2.5,1.25];

// Diamètre et épaisseur dans le repère du dessin, couleurs des disques de compétition assourdies.
const PLATE_STYLE={
  25:{d:112,w:27,fill:'#9d3029',ink:'#fff'},
  20:{d:112,w:24,fill:'#34557c',ink:'#fff'},
  15:{d:112,w:21,fill:'#c39a3a',ink:'#1d2021'},
  10:{d:86,w:18,fill:'#3d6b48',ink:'#fff'},
  5:{d:64,w:15,fill:'#e9e9e4',ink:'#1d2021'},
  2.5:{d:52,w:11,fill:'#9d3029',ink:''},
  1.25:{d:42,w:8,fill:'#a9afae',ink:''}
};
const kg=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2});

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
  if(!load)return `Moins qu’une barre de ${BAR_KG} kg`;
  if(!load.plates.length&&!load.rest)return `Barre de ${BAR_KG} kg à vide`;
  const side=load.plates.length?`${load.plates.map(kg).join(' + ')} kg par côté`:'Barre à vide';
  return `${side}${load.rest?`, reste ${kg(load.rest)} kg`:''} · barre de ${BAR_KG} kg`;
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
