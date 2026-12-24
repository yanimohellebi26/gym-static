import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {openNotebook,notebook} from './fixtures.mjs';

const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('serie.ui.fixture')));
const accessible=async page=>expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);

test('la plaque règle et valide la série, puis passe au repos et à la série suivante',async({page})=>{
  await openNotebook(page,notebook());
  const plaque=page.locator('#plaque');
  await expect(plaque).toContainText('Série 1 sur 3');await expect(plaque).toContainText('20 kg par côté');
  await plaque.getByRole('button',{name:'Augmenter la charge de 2,5'}).tap();
  await plaque.getByRole('button',{name:'Diminuer les répétitions de 1'}).tap();
  await expect(plaque).toContainText('20 + 1,25 kg par côté');
  await expect(page.locator('[data-set="live-0-0"][data-field="weight"]')).toHaveValue('62,5');
  await expect(page.locator('[data-set="live-0-0"][data-field="reps"]')).toHaveValue('9');
  const before=(await plaque.boundingBox()).height;
  await plaque.getByRole('button',{name:'Série faite'}).tap();
  expect((await saved(page)).draft.exercises[0].sets[0]).toMatchObject({weight:62.5,reps:9,completed:true});
  await expect(page.locator('[data-set="live-0-0"].complete-set')).toHaveAttribute('aria-pressed','true');
  await expect(plaque.locator('[data-plaque-repos]')).toHaveText(/01:(30|2\d)/);
  await expect(plaque).toContainText('Série 2 sur 3');
  await expect(plaque.locator('.plaque-suite')).toContainText('62,5 kg');
  await expect(page.locator('[data-set="live-0-1"][data-field="weight"]')).toHaveValue('62,5');
  expect(Math.abs((await plaque.boundingBox()).height-before),'la page ne saute pas au début du repos').toBeLessThanOrEqual(12);
  await accessible(page);
  // La plaque porte ses propres commandes de repos : la barre du bas ne la double pas.
  await expect(page.locator('.workout-dock')).toBeHidden();
  await plaque.getByRole('button',{name:'Passer le repos'}).tap();
  await expect(plaque.getByRole('button',{name:'Série faite'})).toBeVisible();
});

test('la plaque suit l’exercice validé dans la feuille et propose de terminer à la fin',async({page})=>{
  const state=notebook();state.settings.autoRest=false;
  await openNotebook(page,state);
  await page.locator('[data-set="live-1-0"].complete-set').tap();
  await expect(page.locator('#plaque')).toContainText('Développé incliné haltères');
  await expect(page.locator('#plaque')).toContainText('Série 2 sur 3');
  for(let i=0;i<8;i++)await page.locator('#plaque').getByRole('button',{name:'Série faite'}).tap();
  await expect(page.locator('#plaque')).toContainText('Toutes les séries sont faites');
  await page.locator('#plaque').getByRole('button',{name:'Terminer la séance'}).tap();
  await expect(page.locator('#modal-title')).toHaveText('Séance terminée');
});

test('sur ordinateur, la semaine et la progression sont à côté de la séance',async({page},info)=>{
  await page.setViewportSize({width:1440,height:900});await openNotebook(page,notebook());
  await expect(page.locator('.sidebar')).toBeVisible();await expect(page.locator('#mobile-nav')).toBeHidden();
  const plaque=await page.locator('#plaque').boundingBox(),side=await page.locator('.workout-aside').boundingBox();
  expect(side.x).toBeGreaterThan(plaque.x+plaque.width);expect(side.y).toBeLessThan(plaque.y+20);
  await expect(page.locator('.workout-aside .week-card')).toBeVisible();await expect(page.locator('#cote-exercice .chart')).toBeVisible();
  await page.locator('#plaque').getByRole('button',{name:'Série faite'}).click();
  await expect(page.locator('#plaque').getByRole('button',{name:'Passer le repos'})).toBeVisible();
  await expect(page.locator('.workout-dock')).toBeHidden();
  await page.evaluate(()=>window.scrollTo(0,900));await expect(page.locator('.workout-dock [data-action="timer-stop"]')).toBeVisible();
  await page.evaluate(()=>window.scrollTo(0,0));await expect(page.locator('.workout-dock')).toBeHidden();
  await accessible(page);
  await page.screenshot({path:`artifacts/mobile/after/${info.project.name}-ordinateur-seance.png`});
  for(const view of ['programs','exercises','history','progress','session']){
    await page.locator(`#desktop-nav a[href="#${view}"]`).click();
    await expect(page.locator('body')).toHaveAttribute('data-view',view);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),view).toBeLessThanOrEqual(0);
    await accessible(page);
  }
});
