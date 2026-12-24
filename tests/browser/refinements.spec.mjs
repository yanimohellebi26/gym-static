import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {openNotebook,notebook} from './fixtures.mjs';
import {BUILTIN_PROGRAMS} from '../../dist/domain.js';

const errors=new WeakMap();
test.beforeEach(({page})=>{const list=[];errors.set(page,list);page.on('pageerror',e=>list.push(e.message));});
test.afterEach(({page})=>{expect(errors.get(page),'erreurs JavaScript').toEqual([]);});
const capture=(page,info,name)=>page.screenshot({path:`artifacts/mobile/after/${info.project.name}-${name}.png`});
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('serie.ui.fixture')));
async function accessible(page){
  expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
}

test('les récents sont dédupliqués et la recherche indique sa véritable portée',async({page},info)=>{
  const state=notebook();
  state.sessions[2].exercises=[state.sessions[2].exercises[1]];
  await openNotebook(page,state,'#exercises');
  await page.locator('[data-action="catalog-scope"][data-scope="recent"]').tap();
  await expect(page.locator('.exercise-row')).toHaveCount(3);
  await expect(page.locator('.exercise-row-main strong').first()).toHaveText('Développé incliné haltères');
  await page.locator('#catalog-search').fill('pompes');
  await expect(page.locator('[data-action="catalog-scope"][data-scope="all"]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-action="clear-search"]').tap();
  await expect(page.locator('#catalog-search')).toHaveValue('');
  await expect(page.locator('[data-action="catalog-scope"][data-scope="recent"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.exercise-row')).toHaveCount(3);
  await page.locator('#catalog-search').fill('aucun-mouvement-correspondant');
  await expect(page.locator('.no-results h3')).toHaveText('Aucun résultat');
  await page.locator('[data-action="reset-search"]').tap();
  await expect(page.locator('.exercise-row')).toHaveCount(60);
  await page.locator('[data-action="toggle-filters"]').tap();
  await page.locator('#catalog-equipment').selectOption('Haltères');
  await expect(page.locator('.filter-count')).toHaveText('1');
  await page.locator('#catalog-search').fill('curl');
  await page.locator('[data-action="catalog-scope"][data-scope="recent"]').tap();
  await expect(page.locator('#catalog-search')).toHaveValue('');
  await expect(page.locator('.exercise-row')).toHaveCount(1);
  await page.locator('[data-action="toggle-filters"]').tap();
  await capture(page,info,'recent-exercises');await accessible(page);
});

test('sans historique les récents expliquent comment commencer',async({page})=>{
  const state=notebook({draft:false});state.sessions=[];
  await openNotebook(page,state,'#exercises');
  await page.locator('[data-action="catalog-scope"][data-scope="recent"]').tap();
  await expect(page.locator('.exercise-row')).toHaveCount(0);
  await expect(page.locator('.no-results')).toContainText('Après ta première séance');
  await page.locator('[data-action="reset-search"]').tap();
  await expect(page.locator('.exercise-row')).toHaveCount(60);
});

test('la sélection reste visible entre deux recherches et permet de retirer un choix',async({page},info)=>{
  await openNotebook(page,notebook());await page.locator('[data-action="picker"]').first().tap();
  await page.locator('#picker-search').fill('pompes');
  const first=page.locator('.picker-item:not([disabled])').first();const firstId=await first.getAttribute('data-id');await first.tap();
  await page.locator('#picker-search').fill('curl');
  const second=page.locator('.picker-item:not([disabled])').first();const secondId=await second.getAttribute('data-id');await second.tap();
  await expect(page.locator('#picker-selection button')).toHaveCount(2);
  await page.locator(`#picker-selection [data-id="${firstId}"]`).tap();
  await expect(page.locator('#picker-search')).toHaveValue('curl');
  await expect(page.locator('#picker-selection button')).toHaveCount(1);
  await expect(page.locator('[data-action="picker-add"]')).toHaveText('Ajouter 1 exercice');
  await page.locator('#modal-title').focus();await capture(page,info,'selection-review');await accessible(page);
  await page.locator('[data-action="picker-add"]').tap();
  const ids=(await saved(page)).draft.exercises.map(e=>e.exerciseId);
  expect(ids).toContain(secondId);expect(ids).not.toContain(firstId);
});

test('le sommaire retrouve la prochaine série sans ouvrir le clavier ni changer les charges',async({page},info)=>{
  const state=notebook();state.draft.exercises[0].sets.forEach(s=>{s.completed=true;});state.draft.exercises[1].sets[0].completed=true;
  await openNotebook(page,state);
  await page.locator('[data-action="session-outline"]').tap();
  await expect(page.locator('.outline-item')).toHaveCount(3);
  await expect(page.locator('.outline-item').first()).toContainText('3 / 3 séries, terminé');
  await expect(page.locator('.outline-item[aria-current="step"]')).toHaveAttribute('data-entry','live-1');
  await capture(page,info,'session-outline');await accessible(page);
  await page.locator('.outline-item[data-entry="live-2"]').tap();
  await expect(page.locator('#modal')).not.toBeVisible();
  await expect(page.locator('[data-set-row="live-2-0"]')).toBeInViewport();
  await expect(page.locator('#quick-stepper')).toBeHidden();
  await page.locator('[data-action="session-outline"]').tap();
  await page.locator('.modal-actions [data-action="jump-exercise"]').tap();
  await expect(page.locator('[data-set-row="live-1-1"]')).toBeInViewport();
  await expect(page.locator('#quick-stepper')).toBeHidden();
  expect((await saved(page)).draft.exercises).toEqual(state.draft.exercises);
});

test('les programmes ouvrent les détails de routine et conservent leurs commandes dans le menu',async({page},info)=>{
  await openNotebook(page,notebook({draft:false}),'#programs');
  await expect(page.locator('.active-program .program-routine-row')).toHaveCount(3);
  await page.locator('.active-program [data-action="routine-detail"]').first().tap();
  await expect(page.locator('.routine-detail-list li')).toHaveCount(5);
  expect((await saved(page)).draft).toBeNull();
  await page.locator('.modal-header [data-action="close-modal"]').tap();
  await page.locator('.active-program [data-action="program-options"]').tap();
  await expect(page.locator('#modal [data-action="share-program"]')).toBeVisible();
  await expect(page.locator('#modal [data-action="customize-program"]')).toBeVisible();
  await capture(page,info,'program-options');await accessible(page);
  await page.locator('#modal [data-action="deactivate-program"]').tap();
  await expect(page.locator('#modal')).not.toBeVisible();await expect(page.locator('.active-program')).toHaveCount(0);
  await page.locator('[data-action="activate-program"][data-id="prog-ppl"]').tap();
  await expect(page.locator('.active-program')).toHaveCount(1);
  expect((await saved(page)).activeProgramId).toBe('prog-ppl');
});

test('la prochaine routine est mise en avant selon la dernière séance réalisée',async({page},info)=>{
  const state=notebook({draft:false}),program=BUILTIN_PROGRAMS.find(p=>p.id===state.activeProgramId);
  state.sessions[2].name=program.routines[0].name;
  await openNotebook(page,state);
  await expect(page.locator('.recommended-routine')).toHaveCount(1);
  await expect(page.locator('.recommended-routine h3')).toHaveText(program.routines[1].name);
  await expect(page.locator('.compact-routine')).toHaveCount(2);
  await capture(page,info,'next-routine');await accessible(page);
  await page.locator('.recommended-routine [data-action="start-routine"]').tap();
  await expect(page.locator('#workout-session-name')).toHaveText(program.routines[1].name);
  expect((await saved(page)).draft.name).toBe(program.routines[1].name);
});

test('le créateur de programme tient dans la largeur de la feuille',async({page})=>{
  await openNotebook(page,notebook(),'#programs');
  await page.locator('.page-heading .create-icon').tap();
  const body=page.locator('.modal-body');await expect(body.locator('.prog-builder')).toBeVisible();
  expect(await body.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0);
});
