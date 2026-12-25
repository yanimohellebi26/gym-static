import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const INSTAGRAM='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Instagram 360.0.0.0.0 Android';
const IPHONE='Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

async function open(page){
  await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
  await page.goto('/auth-closed.html?try');
  await expect(page.locator('.start-empty')).toBeVisible();
}
const install=page=>page.locator('.start-actions .installer');

test('le bouton Installer est visible à l’accueil et ouvre la fenêtre du navigateur',async({page})=>{
  await open(page);
  await page.evaluate(()=>{
    const event=new Event('beforeinstallprompt',{cancelable:true});
    event.prompt=async()=>{window.promptOpened=true;};event.userChoice=Promise.resolve({outcome:'dismissed'});
    window.dispatchEvent(event);
  });
  await expect(install(page)).toBeVisible();
  const box=await install(page).boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
  const audit=await new AxeBuilder({page}).include('.start-actions').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(audit.violations.map(v=>v.id)).toEqual([]);
  await install(page).click();
  expect(await page.evaluate(()=>window.promptOpened)).toBe(true);
  await page.evaluate(()=>window.dispatchEvent(new Event('appinstalled')));
  await expect(install(page)).toBeHidden();
});

test.describe('depuis Instagram',()=>{
  test.use({userAgent:INSTAGRAM});
  test('le guide dit d’ouvrir la page dans le navigateur',async({page})=>{
    await open(page);await install(page).click();
    await expect(page.locator('.pwa-manual-guide')).toContainText('Chrome');
    await expect(page.locator('.pwa-manual-guide')).toContainText('ne peut rien installer');
  });
});

test.describe('sur iPhone',()=>{
  test.use({userAgent:IPHONE});
  test('le guide prévient que le carnet de Safari ne suit pas',async({page})=>{
    await open(page);await install(page).click();
    const guide=page.locator('.pwa-manual-guide');
    await expect(guide).toContainText('Sur l’écran d’accueil');
    await expect(guide).not.toContainText('séparé');
    await page.locator('[data-action=dismiss-pwa-prompt]').click();
    await page.goto('/auth-closed.html#session');
    await page.locator('[data-action=start-routine]').first().click();
    await page.evaluate(()=>document.querySelector('[data-action=settings]')?.click());
    await page.locator('dialog[open] [data-action=install-pwa]').click();
    await expect(guide).toContainText('séparé de celui de Safari');
  });
});
