import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {notebook,openNotebook} from './fixtures.mjs';

const found={isGymEquipment:true,machineName:'Presse à cuisses',summary:'',exercises:[{exerciseId:'presse-cuisses',name:'Presse à cuisses',isPrimary:true},{exerciseId:'calf-press-on-the-leg-press-machine',name:'Mollets à la presse'}]};
const scanPhoto=async page=>{
  await page.getByRole('button',{name:'Scanner une machine'}).first().click();
  await page.locator('#gallery-file').setInputFiles('dist/assets/scanner/presse.jpg');
};

// /auth-closed.html charge le vrai module de compte, réglé comme en production.
test('carnet d’exemple : une photo enregistrée donne la machine et des exercices, sans appel au serveur',async({page},info)=>{
  const external=[],recognize=[];
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.pathname.startsWith('/api/'))recognize.push(url.pathname);
    if(url.hostname==='127.0.0.1')return route.continue();
    external.push(url.hostname);return route.abort();
  });
  await page.goto('/auth-closed.html?visiteur');
  await page.getByRole('button',{name:'Scanner une machine'}).first().click();
  const dialog=page.locator('#modal');
  await expect(dialog.getByRole('button',{name:'Prendre une photo'})).toBeVisible();
  await expect(dialog).toContainText('Gemini');
  await expect(dialog.locator('.scanner-example')).toHaveCount(6);
  await expect(dialog.locator('input[type="password"]')).toHaveCount(0);
  const audit=await new AxeBuilder({page}).include('#modal').withTags(['wcag2a','wcag2aa']).analyze();
  expect(audit.violations).toEqual([]);
  await page.screenshot({path:`artifacts/mobile/scanner-exemples-${info.project.name}.png`});
  await dialog.getByRole('button',{name:'Presse inclinée'}).click();
  await expect(dialog.locator('.scanner-machine-info h3')).toContainText(/presse/i);
  await expect(dialog.locator('.scanner-credit')).toContainText('Teemeah');
  const card=dialog.locator('.scanner-proposal-card').first(),name=await card.locator('h4').textContent();
  await card.getByRole('button',{name:'Ajouter cet exercice'}).click();
  await expect(dialog.locator('.scanner-proposal-card').first()).toHaveClass(/is-added/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await dialog.getByRole('button',{name:/Voir ma séance/}).click();
  await expect(page.locator('#main')).toContainText(name);
  expect(recognize).toEqual([]);
  expect(external.filter(h=>h.includes('supabase')||h==='auth.serie.test')).toEqual([]);
});

test('sa propre photo : réduite en JPEG, envoyée sans catalogue ni clé, puis exercices proposés',async({page})=>{
  await openNotebook(page,notebook({draft:false}));
  const sent=[];
  await page.route('**/api/recognize-machine',route=>{sent.push(route.request().postDataJSON());return route.fulfill({json:found});});
  await scanPhoto(page);
  await expect(page.locator('#modal .scanner-proposal-card')).toHaveCount(2);
  expect(sent).toHaveLength(1);
  expect(sent[0].catalogIndex).toBeUndefined();expect(sent[0].apiKey).toBeUndefined();expect(sent[0].language).toBe('fr');
  const photo=Buffer.from(sent[0].imageBase64.replace(/^data:image\/jpeg;base64,/,''),'base64');
  expect([...photo.subarray(0,3)]).toEqual([0xff,0xd8,0xff]);expect(photo.length).toBeLessThan(1_200_000);
});

test('autre chose qu’une machine : refus, aucun exercice proposé',async({page})=>{
  await openNotebook(page,notebook({draft:false}));
  await page.route('**/api/recognize-machine',route=>route.fulfill({json:{...found,isGymEquipment:false,machineName:'Chaise',summary:'On dirait une chaise.'}}));
  await scanPhoto(page);
  await expect(page.locator('#modal')).toContainText('On dirait une chaise.');
  await expect(page.locator('#modal .scanner-proposal-card')).toHaveCount(0);
});

for(const [status,code] of [[503,'not_configured'],[429,'ip_limit'],[429,'day_limit'],[504,'timeout']])test(`scanner refusé (${code}) : une phrase claire, sans détail technique`,async({page})=>{
  await openNotebook(page,notebook({draft:false}));
  await page.route('**/api/recognize-machine',route=>route.fulfill({status,json:{code}}));
  await scanPhoto(page);
  const alert=page.locator('#modal .scanner-error, #modal [role=alert]').first();
  await expect(alert).toBeVisible();
  await expect(page.locator('#modal')).not.toContainText(new RegExp(`${code}|undefined|VERTEX|GEMINI_API_KEY`));
  await expect(page.locator('#modal .scanner-proposal-card')).toHaveCount(0);
});
