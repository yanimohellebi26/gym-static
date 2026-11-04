import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
import {openNotebook,notebook} from './fixtures.mjs';
test('cinq écrans : limites, cibles tactiles et accessibilité',async({page},testInfo)=>{
  await openNotebook(page,notebook());
  const report=[];
  for(const view of ['session','programs','exercises','history','progress']){
    await page.locator(`#mobile-nav a[href="#${view}"]`).click();
    await expect(page.locator('body')).toHaveAttribute('data-view',view);
    await page.screenshot({path:`artifacts/mobile/after/${testInfo.project.name}-${view}.png`,fullPage:false});
    const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,small:[...document.querySelectorAll('button,a,input,select')].filter(el=>{const r=el.getBoundingClientRect();return r.width&&r.height&&r.top>=0&&r.bottom<innerHeight&&(r.height<44||r.width<44);}).map(el=>({label:el.textContent.trim().slice(0,55)||el.getAttribute('aria-label'),width:Math.round(el.getBoundingClientRect().width),height:Math.round(el.getBoundingClientRect().height)}))}));
    const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    expect(layout.scroll,view+' ne doit pas déborder').toBeLessThanOrEqual(layout.width);
    expect(layout.small,view+' : cibles tactiles').toEqual([]);
    expect(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),view+' : accessibilité').toEqual([]);
    report.push({view,layout,violations:axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});
  }
  await page.locator('#mobile-nav a[href="#session"]').click();await expect(page.locator('body')).toHaveAttribute('data-view','session');
  await page.locator('[data-action="picker"]').first().click();
  await page.screenshot({path:`artifacts/mobile/after/${testInfo.project.name}-picker.png`});
  await fs.writeFile(`artifacts/mobile/after/${testInfo.project.name}-audit.json`,JSON.stringify(report,null,2));
});
