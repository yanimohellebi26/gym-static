import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {notebook,openNotebook} from './fixtures.mjs';

// /auth.html charge le vrai module de compte : ?visiteur y suit le même chemin qu'en production.
test('visiteur : une photo d’exemple donne la machine et des exercices ajoutables, sans appel au serveur',async({page},info)=>{
  const external=[],recognize=[];
  await page.addInitScript(()=>localStorage.setItem('serie_pwa_onboarding_v1','1'));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.pathname.startsWith('/api/'))recognize.push(url.pathname);
    if(url.hostname==='127.0.0.1')return route.continue();
    external.push(url.hostname);return route.abort();
  });
  await page.goto('/auth.html?visiteur');
  await page.getByRole('button',{name:'Scanner une machine'}).first().click();
  const dialog=page.locator('#modal');
  await expect(dialog.locator('.scanner-example')).toHaveCount(6);
  await expect(dialog.getByText(/Réponse de gemini-.+ enregistrée le/)).toBeVisible();
  await expect(dialog.locator('input[type="password"]')).toHaveCount(0);
  await expect(dialog.getByRole('button',{name:'Prendre une photo'})).toHaveCount(0);
  const audit=await new AxeBuilder({page}).include('#modal').withTags(['wcag2a','wcag2aa']).analyze();
  expect(audit.violations).toEqual([]);

  await page.screenshot({path:`artifacts/mobile/scanner-exemples-${info.project.name}.png`});
  await dialog.getByRole('button',{name:'Presse inclinée'}).click();
  await expect(dialog.locator('.scanner-machine-info h3')).toContainText(/presse/i);
  await expect(dialog.locator('.scanner-credit')).toContainText('Teemeah');
  await page.screenshot({path:`artifacts/mobile/scanner-resultat-${info.project.name}.png`});
  const card=dialog.locator('.scanner-proposal-card').first(),name=await card.locator('h4').textContent();
  await card.getByRole('button',{name:'Ajouter cet exercice'}).click();
  await expect(dialog.locator('.scanner-proposal-card').first()).toHaveClass(/is-added/);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await dialog.getByRole('button',{name:/Voir ma séance/}).click();
  await expect(page.locator('#main')).toContainText(name);
  expect(recognize).toEqual([]);
  expect(external.filter(h=>h.includes('supabase')||h==='auth.serie.test')).toEqual([]);
});

test('hors visiteur : sans clé serveur, le scanner est indisponible et accepte une clé personnelle',async({page})=>{
  await openNotebook(page,notebook({draft:false}));
  const sent=[];
  await page.route('**/api/recognize-machine',route=>{
    const body=route.request().postDataJSON();sent.push(body);
    return body.apiKey
      ?route.fulfill({json:{isGymEquipment:true,machineName:'Presse à cuisses',summary:'',exercises:[{exerciseId:'presse-cuisses',name:'Presse à cuisses',isPrimary:true},{exerciseId:'calf-press-on-the-leg-press-machine',name:'Mollets à la presse'}]}})
      :route.fulfill({status:503,json:{error:'Scanner indisponible pour le moment.',missingKey:true}});
  });
  await page.getByRole('button',{name:'Scanner une machine'}).first().click();
  await page.locator('#gallery-file').setInputFiles('dist/assets/scanner/presse.jpg');
  const dialog=page.locator('#modal');
  await expect(dialog).toContainText('Scanner indisponible pour le moment.');
  await expect(dialog).not.toContainText(/\.env|GEMINI_API_KEY/);
  await dialog.locator('#scanner-gemini-key').fill('cle-de-test');
  await dialog.getByRole('button',{name:'Analyser la photo'}).click();
  await expect(dialog.locator('.scanner-proposal-card')).toHaveCount(2);
  expect(sent.map(b=>b.apiKey)).toEqual([undefined,'cle-de-test']);
  expect(sent[0].catalogIndex.split('\n').length).toBeGreaterThanOrEqual(646);
});
