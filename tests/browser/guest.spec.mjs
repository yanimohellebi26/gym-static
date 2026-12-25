import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Réglages de production : inscriptions et Google fermés. Aucun échange Supabase n'est attendu.
async function open(page,path='/auth-closed.html'){
  const outside=[];
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1')return route.continue();
    outside.push(url.href);return route.abort();
  });
  await page.goto(path);return outside;
}

test('inscriptions fermées : le dire, garder la connexion, ne montrer ni Google ni mot de passe oublié',async({page})=>{
  await open(page);
  await expect(page.locator('.account-closed')).toBeVisible();
  await expect(page.getByRole('button',{name:'Se connecter',exact:true})).toBeEnabled();
  await expect(page.getByRole('button',{name:/Google|Inscription|Créer mon compte|oublié/})).toHaveCount(0);
  const audit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(audit.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))).toEqual([]);
});

test('sans compte : carnet vide, séance retrouvée après rechargement, puis tout effacer',async({page})=>{
  const outside=await open(page);
  await page.getByRole('button',{name:'Commencer sans compte'}).click();
  await expect(page.locator('.start-empty')).toBeVisible();
  await page.goto('/auth-closed.html#history');
  await expect(page.locator('#main')).not.toContainText('séries');
  await page.goto('/auth-closed.html#session');
  await page.locator('[data-action=start-routine]').first().click();
  await page.locator('.workout-card input[data-field=weight]').first().fill('60');
  await page.locator('.workout-card input[data-field=reps]').first().fill('10');
  await page.locator('[data-action=complete-set]').first().click();
  await page.reload();
  await expect(page.locator('.set-row.completed')).toHaveCount(1);
  await page.evaluate(()=>document.querySelector('[data-action=settings]').click());
  await page.locator('[data-action=erase-guest]').click();
  await page.locator('dialog[open] .modal-actions .button').last().click();
  await expect(page.getByRole('button',{name:'Commencer sans compte'})).toBeVisible();
  expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key!=='serie.langue'))).toEqual([]);
  expect(outside).toEqual([]);
});

test('le carnet d’exemple ne touche pas au carnet gardé sur l’appareil',async({page})=>{
  await open(page,'/auth-closed.html?try');
  await expect(page.locator('.start-empty')).toBeVisible();
  await page.goto('/auth-closed.html#session');
  await page.locator('[data-action=start-routine]').first().click();
  const mine=()=>page.evaluate(()=>localStorage.getItem('serie.workouts.v1'));
  await expect.poll(mine).toContain('draft');const before=await mine();
  await page.goto('/auth-closed.html?visiteur');
  await expect(page.locator('body')).toContainText('Carnet d’exemple');
  expect(await mine()).toBe(before);
});

test('accueil : moins de 100 Ko d’images sur téléphone, toutes chargées',async({page})=>{
  const sizes=[],missing=[];
  page.on('response',response=>{
    if(response.request().resourceType()!=='image')return;
    if(!response.ok())missing.push(response.url());else sizes.push(response.body().then(body=>body.length));
  });
  const outside=await open(page,'/auth-closed.html?visiteur');
  await expect(page.locator('.plaque-liste .photo img').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  const bytes=(await Promise.all(sizes)).reduce((sum,size)=>sum+size,0);
  expect(bytes).toBeGreaterThan(10_000);expect(bytes).toBeLessThan(100_000);
  expect(missing).toEqual([]);expect(outside).toEqual([]);
});

test.describe('navigateur en anglais',()=>{
  test.use({locale:'en-US'});
  // Mots français courants ; les libellés communs aux deux langues n'y figurent pas.
  const french=/[àâçèêëîïôûùœ]|\b(séance|série|séries|exercice|exercices|repos|avec|pour|dans|les|une|des|salle|ajouter|voir|dernière|aucun|semaine)\b/i;
  test('interface, exercices et page des données en anglais ; le choix du français est retenu',async({page})=>{
    await open(page);
    await expect(page.locator('html')).toHaveAttribute('lang','en');
    const leftovers=async()=>(await page.locator('body').innerText()).split('\n').filter(line=>french.test(line.replaceAll('SÉRIE','')));
    expect(await leftovers()).toEqual([]);
    await page.getByRole('button',{name:'Start without an account'}).click();
    await expect(page.locator('.start-empty')).toBeVisible();
    for(const view of ['session','programs','exercises','history','progress']){
      await page.goto('/auth-closed.html#'+view);await expect(page.locator('#main h1')).toBeVisible();
      expect(await leftovers(),view).toEqual([]);
    }
    await page.goto('/privacy.html');await expect(page.locator('article[lang=en]')).toBeVisible();await expect(page.locator('article[lang=fr]')).toBeHidden();
    await page.goto('/auth-closed.html');
    await page.locator('[data-language=fr], [data-value=fr]').first().click();
    await expect(page.locator('html')).toHaveAttribute('lang','fr');
    await page.reload();await expect(page.locator('html')).toHaveAttribute('lang','fr');
  });
});
