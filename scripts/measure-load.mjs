// Temps d'affichage et poids au premier chargement, dans un Chrome qui imite un téléphone d'entrée de
// gamme : processeur ralenti six fois, réseau à 1,6 Mbit/s et 150 ms de latence. C'est une simulation.
//   node scripts/measure-load.mjs <adresse du site> [nombre de passages]
import {chromium} from '@playwright/test';
const base=process.argv[2],runs=Number(process.argv[3]||3);
if(!base){console.error('usage : node scripts/measure-load.mjs <adresse du site> [nombre de passages]');process.exit(2);}
const screens={connexion:['','#account-title'],'carnet sans compte':['?try','#main h1'],'carnet d’exemple':['?visiteur','#main h1']};
const median=list=>[...list].sort((a,b)=>a-b)[Math.floor(list.length/2)];
const browser=await chromium.launch({channel:'chrome'});
for(const [name,[query,ready]] of Object.entries(screens)){
  const rows=[];
  for(let i=0;i<runs;i++){
    const context=await browser.newContext({viewport:{width:360,height:780},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'fr-FR',serviceWorkers:'block'});
    const page=await context.newPage(),cdp=await context.newCDPSession(page),kinds=new Map(),bytes={};
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6e6/8,uploadThroughput:.75e6/8});
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:6});
    cdp.on('Network.responseReceived',e=>kinds.set(e.requestId,e.type));
    cdp.on('Network.loadingFinished',e=>{const type=kinds.get(e.requestId),kind=['Preload','Other'].includes(type)?'Fetch':type;bytes[kind]=(bytes[kind]||0)+e.encodedDataLength;});
    await page.goto(new URL(query,base).href,{waitUntil:'commit'});
    await page.locator(ready).filter({hasText:/\S/}).first().waitFor();
    const shown=await page.evaluate(()=>performance.now());
    await page.waitForLoadState('networkidle');await page.waitForTimeout(500);
    const paint=await page.evaluate(()=>new Promise(done=>new PerformanceObserver(list=>done({lcp:list.getEntries().at(-1).startTime,fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime})).observe({type:'largest-contentful-paint',buffered:true})));
    rows.push({shown,...paint,bytes});await context.close();
  }
  const s=key=>(median(rows.map(r=>r[key]))/1000).toFixed(1)+' s',kb=kind=>Math.round(median(rows.map(r=>r.bytes[kind]||0))/1000)+' Ko';
  console.log(`${name} : écran utilisable ${s('shown')}, première image ${s('fcp')}, LCP ${s('lcp')} | JS ${kb('Script')}, CSS ${kb('Stylesheet')}, données ${kb('Fetch')}, police ${kb('Font')}, images ${kb('Image')}`);
}
await browser.close();
