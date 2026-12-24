import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {openNotebook,notebook} from './fixtures.mjs';
const runtimeErrors=new WeakMap();
test.beforeEach(async({page})=>{const errors=[];runtimeErrors.set(page,errors);page.on('pageerror',e=>errors.push(e.message));});
test.afterEach(async({page})=>{expect(runtimeErrors.get(page),'erreurs JavaScript du parcours').toEqual([]);});
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('serie.ui.fixture')));
async function withinViewport(page,locator){
  const box=await locator.boundingBox(),viewport=page.viewportSize();expect(box).not.toBeNull();
  expect(box.x).toBeGreaterThanOrEqual(-1);expect(box.x+box.width).toBeLessThanOrEqual(viewport.width+1);
  expect(box.y).toBeGreaterThanOrEqual(-1);expect(box.y+box.height).toBeLessThanOrEqual(viewport.height+1);
}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);}
async function screenshot(page,testInfo,name){await page.screenshot({path:`artifacts/mobile/after/${testInfo.project.name}-${name}.png`});}

test('accueil sans séance : routines et noms longs restent lisibles',async({page},testInfo)=>{
  await openNotebook(page,notebook({draft:false,longNames:true}));
  await expect(page.locator('h1')).toHaveText('Entraînement');await noOverflow(page);
  await screenshot(page,testInfo,'home');
  await page.locator('[data-action="routine-detail"]').first().tap();
  await expect(page.locator('#modal')).toBeVisible();await withinViewport(page,page.locator('.modal-actions'));
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(axe.violations).toEqual([]);
});

test('sélection multiple : recherche, filtres et bouton fixe',async({page},testInfo)=>{
  await openNotebook(page,notebook());await page.locator('[data-action="picker"]').first().tap();
  await expect(page.locator('[data-action="picker-add"]')).toBeDisabled();
  await expect(page.locator('#picker-filters')).toBeHidden();
  await page.locator('[data-action="toggle-filters"]').tap();await expect(page.locator('#picker-filters')).toBeVisible();
  await page.locator('#picker-equipment').selectOption('Poids du corps');
  await page.locator('[data-action="toggle-filters"]').tap();
  await page.locator('#picker-search').fill('pompes');
  await page.locator('.picker-item:not([disabled])').first().tap();
  await expect(page.locator('[data-action="picker-add"]')).toHaveText('Ajouter 1 exercice');
  await page.locator('[data-action="toggle-filters"]').tap();await page.locator('#picker-equipment').selectOption('Tous');await page.locator('[data-action="toggle-filters"]').tap();
  await page.locator('#picker-search').fill('curl');await page.locator('.picker-item:not([disabled])').first().tap();
  await expect(page.locator('[data-action="picker-add"]')).toHaveText('Ajouter 2 exercices');
  await page.locator('#picker-search').fill('');await page.locator('#modal-title').focus();
  await page.locator('.modal-body').evaluate(el=>{el.scrollTop=el.scrollHeight;});
  await withinViewport(page,page.locator('.modal-header'));await withinViewport(page,page.locator('.modal-actions'));
  await screenshot(page,testInfo,'picker-selected');
  await page.locator('[data-action="picker-add"]').tap();await expect(page.locator('#modal')).not.toBeVisible();
  await expect(page.locator('.workout-card')).toHaveCount(5);
  expect((await saved(page)).draft.exercises).toHaveLength(5);
});

test('saisie : actions visibles, clavier réduit, validation puis série suivante',async({page},testInfo)=>{
  await openNotebook(page,notebook());
  await page.locator('[data-set="live-0-0"][data-field="weight"]').fill('62,5');
  await page.setViewportSize({width:page.viewportSize().width,height:430});
  await expect(page.locator('#mobile-nav')).toBeHidden();
  await withinViewport(page,page.locator('[data-action="quick-validate-set"]'));
  await withinViewport(page,page.locator('[data-set="live-0-0"][data-field="weight"]'));
  await page.locator('[data-action="quick-next-field"]').tap();
  await expect(page.locator('[data-set="live-0-0"][data-field="reps"]')).toBeFocused();
  await page.locator('[data-action="quick-step"][data-delta="1"]').tap();
  await expect(page.locator('[data-set="live-0-0"][data-field="reps"]')).toHaveValue('11');
  await screenshot(page,testInfo,'input-compact');
  await page.locator('[data-action="quick-validate-set"]').tap();
  await expect(page.locator('[data-set="live-0-0"].complete-set')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-set="live-0-1"][data-field="weight"]')).toBeFocused();
  const state=await saved(page);expect(state.draft.exercises[0].sets[0]).toMatchObject({weight:62.5,reps:11,completed:true});
  expect(state.timer.running).toBe(true);
});

test('supprimer puis annuler restaure la série et les données',async({page})=>{
  await openNotebook(page,notebook());await page.locator('[data-action="exercise-options"]').first().tap();
  await page.locator('#modal [data-action="manage-sets"]').tap();
  await page.locator('[data-workout-entry="live-0"] [data-action="remove-set"]').first().tap();
  await expect(page.locator('[data-workout-entry="live-0"] .set-row')).toHaveCount(2);
  await page.locator('#undo-removal button').tap();
  await expect(page.locator('[data-workout-entry="live-0"] .set-row')).toHaveCount(3);
  expect((await saved(page)).draft.exercises[0].sets[0].id).toBe('live-0-0');
});

test('repos personnalisé et reprise après rechargement',async({page},testInfo)=>{
  await openNotebook(page,notebook());await page.locator('[data-action="exercise-rest"]').first().tap();
  await withinViewport(page,page.locator('.modal-actions'));await screenshot(page,testInfo,'rest-sheet');
  await page.locator('[data-action="set-exercise-rest"][data-seconds="180"]').tap();
  await page.locator('[data-set="live-0-0"].complete-set').tap();
  await expect(page.locator('#plaque [data-plaque-repos]')).toHaveText(/02:5\d|03:00/);
  await page.locator('[data-action="timer-add"]:visible').last().tap();expect((await saved(page)).timer.remainingMs).toBeGreaterThan(180000);
  await page.reload();await expect(page.locator('[data-set="live-0-0"].complete-set')).toHaveAttribute('aria-pressed','true');
  await page.locator('#mobile-nav a[href="#history"]').tap();await expect(page.locator('body')).toHaveAttribute('data-view','history');
  await withinViewport(page,page.locator('.resume-session'));await withinViewport(page,page.locator('.timer-dock'));
  await screenshot(page,testInfo,'resume');
  await page.locator('.resume-session').tap();await expect(page.locator('body')).toHaveAttribute('data-view','session');
  await page.locator('[data-action="timer-stop"]:visible').last().tap();await expect(page.locator('.timer-dock')).toHaveCount(0);
});

test('fin de séance : confirmation et bilan sans données inventées',async({page},testInfo)=>{
  await openNotebook(page,notebook());await page.locator('[data-set="live-0-0"].complete-set').tap();
  await page.locator('[data-action="finish"]').tap();await expect(page.locator('#modal-title')).toHaveText('Terminer la séance ?');
  await page.locator('[data-action="confirm"]').tap();await expect(page.locator('#modal-title')).toHaveText('Séance terminée');
  await expect(page.locator('.recap-stats > div').nth(2).locator('strong')).toHaveText('1');
  await expect(page.locator('.recap-records h3')).toContainText('1 nouveau record');
  await withinViewport(page,page.locator('.modal-actions'));await screenshot(page,testInfo,'recap');
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(axe.violations).toEqual([]);
  expect((await saved(page)).draft).toBeNull();expect((await saved(page)).sessions).toHaveLength(4);
});

test('détails longs et zone de sécurité : aucune action masquée',async({page},testInfo)=>{
  await openNotebook(page,notebook({longNames:true}));
  await page.evaluate(()=>{document.documentElement.style.setProperty('--safe-top','47px');document.documentElement.style.setProperty('--safe-bottom','34px');});
  await noOverflow(page);await page.locator('[data-action="session-details"]').tap();
  await page.locator('#session-name').fill('Séance personnalisée · épaules et pectoraux');
  await page.locator('.modal-actions [data-action="close-modal"]').tap();
  await expect(page.locator('#workout-session-name')).toHaveText('Séance personnalisée · épaules et pectoraux');
  await expect(page.locator('#mobile-nav')).toBeVisible();await withinViewport(page,page.locator('#mobile-nav'));
  await screenshot(page,testInfo,'safe-areas');
  await noOverflow(page);
});

test('paysage : la liste défile, les actions du panneau restent accessibles',async({page},testInfo)=>{
  await page.setViewportSize({width:844,height:390});await openNotebook(page,notebook());
  await page.locator('[data-action="picker"]').first().tap();
  await noOverflow(page);await withinViewport(page,page.locator('.modal-header'));await withinViewport(page,page.locator('.modal-actions'));
  expect(await page.locator('.modal-body').evaluate(el=>el.clientHeight)).toBeGreaterThan(80);
  await screenshot(page,testInfo,'landscape');
});

test('une saisie invalide bloque la validation puis la copie précédente corrige le champ',async({page})=>{
  await openNotebook(page,notebook());const input=page.locator('[data-set="live-0-0"][data-field="weight"]');
  await input.fill('-5');await page.locator('[data-action="quick-validate-set"]').tap();
  await expect(input).toHaveAttribute('aria-invalid','true');expect((await saved(page)).draft.exercises[0].sets[0].completed).toBe(false);
  await page.locator('[data-action="copy-prev-set"][data-set="live-0-0"]').tap();
  await expect(input).toHaveValue('55');await expect(input).toHaveAttribute('aria-invalid','false');
  expect(await input.evaluate(el=>el.validity.valid)).toBe(true);
  await page.locator('[data-set="live-0-0"].complete-set').tap();
  await expect(page.locator('#quick-stepper')).toBeHidden();await expect(page.locator('[data-action="timer-stop"]:visible').last()).toBeVisible();
});

test('la reprise conserve la position dans une longue séance',async({page})=>{
  await openNotebook(page,notebook());await page.evaluate(()=>window.scrollTo(0,600));
  const previous=await page.evaluate(()=>window.scrollY);
  await page.locator('#mobile-nav a[href="#progress"]').tap();await expect(page.locator('body')).toHaveAttribute('data-view','progress');
  await page.locator('.resume-session').tap();await expect(page.locator('body')).toHaveAttribute('data-view','session');
  expect(Math.abs((await page.evaluate(()=>window.scrollY))-previous)).toBeLessThan(20);
});

test('texte agrandi à 150 % : titres et commandes restent dans la largeur',async({page},testInfo)=>{
  await openNotebook(page,notebook({longNames:true}));
  await page.evaluate(()=>{
    const sizes=[...document.querySelectorAll('body *:not(svg):not(svg *)')].map(el=>[el,parseFloat(getComputedStyle(el).fontSize)]);
    for(const [el,size] of sizes)el.style.fontSize=`${size*1.5}px`;
  });
  await noOverflow(page);await withinViewport(page,page.locator('#mobile-nav'));
  await screenshot(page,testInfo,'large-text');
});
