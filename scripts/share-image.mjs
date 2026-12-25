// Image de partage (1200 × 630) : la séance du carnet d'exemple, en anglais comme les balises Open Graph.
//   npm run build && node scripts/serve.mjs    puis, dans un autre terminal :
//   node scripts/share-image.mjs http://localhost:4173/ dist/partage.jpg
import {chromium} from '@playwright/test';
const [base,out]=process.argv.slice(2);
const browser=await chromium.launch({channel:'chrome'});
const page=await browser.newPage({viewport:{width:1440,height:756},deviceScaleFactor:1200/1440,locale:'en-US',serviceWorkers:'block'});
await page.goto(new URL('?visiteur',base).href);
await page.locator('.photo img').first().waitFor();
// Sans les réglages, le bandeau, le titre de page ni la date de la dernière séance, qui vieillirait.
await page.addStyleTag({content:'.topbar,.visitor-banner,.page-heading,.sidebar-bottom{display:none!important}#main{padding-top:20px!important}'});
await page.getByText(/^Next workout/).first().evaluate(el=>{el.textContent='Next workout';});
await page.waitForLoadState('networkidle');
await page.screenshot({path:out,type:'jpeg',quality:86});
await browser.close();
