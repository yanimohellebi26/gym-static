import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {openNotebook,notebook} from './fixtures.mjs';
import {startTimer} from '../../dist/domain.js';

const errors=new WeakMap();
test.beforeEach(({page})=>{const list=[];errors.set(page,list);page.on('pageerror',e=>list.push(e.message));});
test.afterEach(({page})=>{expect(errors.get(page),'erreurs JavaScript').toEqual([]);});
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('serie.ui.fixture')));
const capture=(page,info,name)=>page.screenshot({path:`artifacts/mobile/after/${info.project.name}-${name}.png`});

test('replier un exercice conserve ses séries et le repos, le sommaire peut le rouvrir',async({page},info)=>{
  const state=notebook();state.draft.exercises[0].sets.forEach(s=>{s.completed=true;});state.timer=startTimer(90);
  await openNotebook(page,state);
  const card=page.locator('[data-workout-entry="live-0"]');
  await card.locator('.exercise-fold').tap();
  await expect(card.locator('.exercise-fold')).toHaveAttribute('aria-expanded','false');
  await expect(card.locator('.workout-card-body')).toBeHidden();
  await expect(card.locator('.workout-name')).toBeInViewport();
  expect((await saved(page)).draft.exercises).toEqual(state.draft.exercises);
  expect((await saved(page)).timer.endsAt).toBe(state.timer.endsAt);
  await capture(page,info,'completed-exercise');
  expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
  await page.locator('#mobile-nav a[href="#history"]').tap();await expect(page.locator('body')).toHaveAttribute('data-view','history');
  await page.locator('.resume-session').tap();await expect(page.locator('body')).toHaveAttribute('data-view','session');
  await expect(card.locator('.workout-card-body')).toBeHidden();
  await page.locator('[data-action="session-outline"]').tap();
  await page.locator('.outline-item[data-entry="live-0"]').tap();
  await expect(card.locator('.workout-card-body')).toBeVisible();
  await expect(card.locator('[data-set-row="live-0-0"]')).toBeInViewport();
  await expect(page.locator('#quick-stepper')).toBeHidden();
});

test('une erreur de saisie reste visible et la gestion des séries déplie un exercice',async({page})=>{
  const state=notebook();state.draft.exercises[0].sets.forEach(s=>{s.completed=true;});
  await openNotebook(page,state);
  const card=page.locator('[data-workout-entry="live-0"]'),weight=card.locator('[data-set="live-0-0"][data-field="weight"]');
  await weight.fill('-2');await card.locator('.exercise-fold').tap();
  await expect(card.locator('.workout-card-body')).toBeVisible();await expect(weight).toHaveAttribute('aria-invalid','true');
  await weight.fill('60');await card.locator('.exercise-fold').tap();
  await expect(card.locator('.workout-card-body')).toBeHidden();
  await card.locator('[data-action="exercise-options"]').tap();await page.locator('#modal [data-action="manage-sets"]').tap();
  await expect(card.locator('.workout-card-body')).toBeVisible();
  await expect(card.locator('[data-action="remove-set"]').first()).toBeVisible();
  await card.locator('[data-action="manage-sets"]').tap();
  await card.locator('[data-action="add-set"]').tap();
  await expect(card.locator('.set-row')).toHaveCount(4);await expect(card.locator('.exercise-fold')).toBeHidden();
  expect((await saved(page)).draft.exercises[0].sets.at(-1)).toMatchObject({weight:60,reps:10,completed:false});
});

test('l’historique est groupé par mois et le titre comme la date ouvrent la bonne séance',async({page},info)=>{
  const state=notebook({draft:false});
  const older={...structuredClone(state.sessions[0]),id:'older',date:'2026-10-30',startedAt:'2026-10-30T09:00:00Z',endedAt:'2026-10-30T09:45:00Z',name:'Pull · Dos et biceps'};
  older.exercises.forEach((entry,i)=>{entry.id=`older-${i}`;entry.sets.forEach((set,n)=>{set.id=`older-${i}-${n}`;});});
  state.sessions.push(older);
  await openNotebook(page,state,'#history');
  await expect(page.locator('.history-month')).toHaveCount(2);
  await expect(page.locator('.history-month h2')).toHaveText(['novembre 2026','octobre 2026']);
  await page.locator('.history-item[data-id="history-3"] .history-title').tap();
  await expect(page.locator('#modal-title')).toHaveText(state.sessions[2].name);
  await page.locator('.modal-header [data-action="close-modal"]').tap();
  await page.locator('.history-item[data-id="older"] .history-date').tap();
  await expect(page.locator('#modal-title')).toHaveText('Pull · Dos et biceps');
  await page.locator('.modal-header [data-action="close-modal"]').tap();
  await page.evaluate(()=>window.scrollTo(0,0));await capture(page,info,'monthly-history');
  expect((await saved(page)).sessions).toHaveLength(4);
});

test('la recherche reste accessible après défilement et repart du premier résultat',async({page},info)=>{
  await openNotebook(page,notebook(),'#exercises');
  await page.locator('.scope-tabs [data-action="catalog-scope"][data-scope="all"]').tap();
  await page.evaluate(()=>window.scrollTo(0,900));
  await expect(page.locator('#catalog-search')).toBeInViewport();
  await page.locator('#catalog-search').fill('curl');
  await expect(page.locator('.exercise-row').first()).toBeInViewport();
  const controls=await page.locator('.catalog-controls').boundingBox(),first=await page.locator('.exercise-row').first().boundingBox();
  expect(first.y).toBeGreaterThanOrEqual(controls.y+controls.height-1);
  await page.locator('#main').focus();
  await page.locator('#mobile-nav a[href="#session"]').tap();await expect(page.locator('body')).toHaveAttribute('data-view','session');
  await page.locator('[data-action="picker"]').first().tap();
  await page.locator('.scope-tabs [data-action="picker-scope"][data-scope="all"]').tap();
  await page.locator('.modal-body').evaluate(el=>{el.scrollTop=800;});
  const search=await page.locator('#picker-search').boundingBox(),header=await page.locator('.modal-header').boundingBox();
  expect(search.y).toBeGreaterThanOrEqual(header.y+header.height-1);
  await page.locator('#picker-search').fill('curl');
  await expect(page.locator('.picker-item').first()).toBeInViewport();
  expect(await page.locator('.modal-body').evaluate(el=>el.scrollTop)).toBeLessThan(10);
  await page.locator('#modal-title').focus();await capture(page,info,'sticky-search');
});

test('l’action de la prochaine routine est accessible dès l’arrivée sur le petit écran',async({page})=>{
  await openNotebook(page,notebook({draft:false}));
  const start=await page.locator('.recommended-routine [data-action="start-routine"]').boundingBox();
  const nav=await page.locator('#mobile-nav').boundingBox();
  expect(start.y).toBeGreaterThan(0);expect(start.y+start.height).toBeLessThanOrEqual(nav.y);
});
