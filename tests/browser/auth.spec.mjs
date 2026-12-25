import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {notebook} from './fixtures.mjs';

const address='athlete@example.test';
const password='Mon-carnet-2026!';
const user={id:'246034b5-3899-48da-844e-7db9b4d78159',aud:'authenticated',role:'authenticated',email:address,email_confirmed_at:'2026-11-01T10:00:00Z',app_metadata:{provider:'email',providers:['email']},user_metadata:{},identities:[],created_at:'2026-11-01T10:00:00Z'};
function session(){
  const now=Math.floor(Date.now()/1000);
  const token=[{alg:'HS256',typ:'JWT'},{sub:user.id,role:'authenticated',aud:'authenticated',iat:now,exp:now+3600}].map(value=>Buffer.from(JSON.stringify(value)).toString('base64url')).join('.')+'.test-signature';
  return {access_token:token,refresh_token:'isolated-refresh-token',token_type:'bearer',expires_in:3600,expires_at:now+3600,user};
}
function link(type){
  const current=session();
  return '/auth.html?source=email#'+new URLSearchParams({access_token:current.access_token,refresh_token:current.refresh_token,expires_in:'3600',token_type:'bearer',type});
}
async function setup(page){
  const calls=[],handlers=new Map(),state=notebook({draft:false});
  await page.addInitScript(()=>localStorage.setItem('serie_pwa_onboarding_v1','1'));
  await page.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());
    if(url.hostname==='127.0.0.1')return route.continue();
    if(url.hostname!=='auth.serie.test')return route.abort();
    const name=url.pathname.split('/').at(-1);
    const call={name,method:request.method(),url,body:request.postDataJSON(),headers:request.headers()};calls.push(call);
    const handler=handlers.get(name);
    if(handler){
      const response=await handler(call);
      if(response==='abort')return route.abort();
      // WebKit's interception API cannot fulfill a 302. This isolated consent
      // page returns to the same callback URL, exercising real SDK initialization.
      if(response?.returnTo)return route.fulfill({contentType:'text/html',body:`<!doctype html><title>OAuth test</title><script>location.replace(${JSON.stringify(response.returnTo).replace(/</g,'\\u003c')})</script>`});
      if(response)return route.fulfill({json:response.body,status:response.status||200,headers:{'x-supabase-api-version':'2024-01-01','access-control-expose-headers':'x-supabase-api-version',...response.headers}});
    }
    if(name==='settings')return route.fulfill({json:{external:{email:true,google:true},disable_signup:false}});
    if(name==='token')return route.fulfill({json:session()});
    if(name==='signup')return route.fulfill({json:{...user,email_confirmed_at:null,identities:[{provider:'email'}]}});
    if(name==='user')return route.fulfill({json:user});
    if(name==='workout_notebooks'){
      if(request.method()==='GET')return route.fulfill({json:[{data:state,revision:1}]});
      return route.fulfill({json:[{revision:2}]});
    }
    return route.fulfill({json:{}});
  });
  return {calls,handlers,state};
}
async function signIn(page,value=password){
  await page.getByLabel('Adresse email',{exact:true}).fill(address);
  await page.getByLabel('Mot de passe',{exact:true}).fill(value);
  await page.getByRole('button',{name:'Se connecter',exact:true}).click();
}
const failure=(code,status=400)=>({status,body:{code,msg:'API detail that must not leak to the UI'}});

test('inscription : validation, adresse normalisée et confirmation sans connexion prématurée',async({page})=>{
  const {calls}=await setup(page);await page.goto('/auth.html');
  await page.getByRole('button',{name:'Inscription',exact:true}).click();
  await page.getByLabel('Adresse email',{exact:true}).fill(' Athlete@Example.test ');
  await page.getByLabel('Mot de passe',{exact:true}).fill(password);
  await page.getByLabel('Confirmer le mot de passe').fill('autre-mot-de-passe');
  await page.getByRole('button',{name:'Créer mon compte',exact:true}).click();
  expect(calls.filter(call=>call.name==='signup')).toHaveLength(0);
  await page.getByLabel('Confirmer le mot de passe').fill(password);
  await page.getByRole('button',{name:'Afficher le mot de passe',exact:true}).click();
  await expect(page.getByLabel('Mot de passe',{exact:true})).toHaveAttribute('type','text');
  await page.getByRole('button',{name:'Créer mon compte',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Vérifie tes emails'})).toBeVisible();
  await expect(page.locator('#account-email-sent')).toHaveText(address);
  expect(calls.filter(call=>call.name==='signup')).toHaveLength(1);
  expect(calls.find(call=>call.name==='signup').body.email).toBe(address);
  expect(calls.find(call=>call.name==='signup').url.searchParams.get('redirect_to')).toBe(`http://127.0.0.1:${process.env.UI_TEST_PORT||4187}/`);
  expect(calls.filter(call=>['token','workout_notebooks'].includes(call.name))).toHaveLength(0);
  await expect(page.getByRole('button',{name:/Renvoyer dans/})).toBeDisabled();
  expect(await page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}))).not.toContain(password);
});

test('compte non confirmé : renvoi possible, délai respecté et erreur de quota explicite',async({page})=>{
  const {calls,handlers}=await setup(page);handlers.set('token',()=>failure('email_not_confirmed'));
  await page.clock.install();await page.goto('/auth.html');await signIn(page);
  await expect(page.getByRole('heading',{name:'Vérifie tes emails'})).toBeVisible();
  await expect(page.locator('#account-message')).toContainText('Confirme ton adresse email');
  await page.getByRole('button',{name:'Renvoyer le lien',exact:true}).click();
  await expect(page.getByRole('button',{name:/Renvoyer dans/})).toBeDisabled();
  expect(calls.find(call=>call.name==='resend').body).toMatchObject({type:'signup',email:address});
  handlers.set('resend',()=>failure('over_email_send_rate_limit',429));
  await page.clock.fastForward(61_000);
  await page.getByRole('button',{name:'Renvoyer le lien',exact:true}).click();
  await expect(page.locator('#account-message')).toContainText('limite d’envoi des emails');
  await expect(page.getByRole('button',{name:'Renvoyer le lien',exact:true})).toBeEnabled();
  expect(calls.filter(call=>call.name==='workout_notebooks')).toHaveLength(0);
});

test('connexion d’un compte existant, session conservée et déconnexion de cet appareil',async({page})=>{
  const {calls}=await setup(page);await page.goto('/auth.html#history');
  // Existing accounts may predate the new 8-character signup rule.
  await signIn(page,'six123');
  await expect(page.locator('#account-gate')).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-view','history');
  expect(calls.find(call=>call.name==='workout_notebooks').url.searchParams.get('user_id')).toBe('eq.'+user.id);
  await page.reload();await expect(page.locator('#main .page-heading')).toBeVisible();
  expect(calls.filter(call=>call.name==='token')).toHaveLength(1);
  await page.getByRole('button',{name:'Se déconnecter',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Connexion',exact:true})).toBeVisible();
  expect(calls.find(call=>call.name==='logout').url.searchParams.get('scope')).toBe('local');
  expect(await page.evaluate(()=>localStorage.getItem('sb-auth-auth-token'))).toBeNull();
});

test('mot de passe oublié : aucun mot de passe requis et réponse discrète',async({page})=>{
  const {calls}=await setup(page);await page.goto('/auth.html');
  await page.getByRole('button',{name:'Mot de passe oublié ?'}).click();
  await page.getByLabel('Adresse email',{exact:true}).fill(address);
  await page.getByRole('button',{name:'Envoyer le lien',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Consulte tes emails'})).toBeVisible();
  await expect(page.locator('#account-description')).toContainText('Si un compte correspond');
  expect(calls.find(call=>call.name==='recover').body).toMatchObject({email:address});
  expect(calls.find(call=>call.name==='recover').body).not.toHaveProperty('password');
  await page.getByRole('button',{name:'Modifier l’adresse email'}).click();
  await page.getByLabel('Adresse email',{exact:true}).fill('autre@example.test');
  await expect(page.getByRole('button',{name:'Envoyer le lien',exact:true})).toBeEnabled();
});

test('lien de récupération : nouveau mot de passe après rechargement, puis ouverture du carnet',async({page})=>{
  const {calls}=await setup(page);await page.goto(link('recovery'));
  await expect(page.getByRole('heading',{name:'Nouveau mot de passe'})).toBeVisible();
  expect(calls.filter(call=>call.name==='workout_notebooks')).toHaveLength(0);
  await expect(page).toHaveURL(/auth\.html\?source=email$/);
  await page.reload();await expect(page.getByRole('heading',{name:'Nouveau mot de passe'})).toBeVisible();
  await page.getByLabel('Mot de passe',{exact:true}).fill(password);
  await page.getByLabel('Confirmer le mot de passe').fill(password);
  await page.getByRole('button',{name:'Enregistrer le mot de passe'}).click();
  await expect(page.locator('#account-gate')).toHaveCount(0);
  await expect(page.locator('#main .page-heading')).toBeVisible();
  expect(calls.find(call=>call.name==='user'&&call.method==='PUT').body).toMatchObject({password});
  expect(await page.evaluate(()=>sessionStorage.getItem('serie.auth.recovery'))).toBeNull();
  await page.reload();await expect(page.locator('#main .page-heading')).toBeVisible();
  await expect(page.locator('#account-gate')).toHaveCount(0);
});

test('confirmation reçue par lien : session acceptée et paramètres utiles conservés',async({page})=>{
  const {calls}=await setup(page);await page.goto(link('signup'));
  await expect(page.locator('#main .page-heading')).toBeVisible();
  await expect(page.locator('#account-gate')).toHaveCount(0);
  await expect(page).toHaveURL(/auth\.html\?source=email$/);
  expect(calls.filter(call=>call.name==='token')).toHaveLength(0);
  expect(calls.filter(call=>call.name==='workout_notebooks')).toHaveLength(1);
});

test('lien expiré : choix de récupération utilisable et aucun message serveur injecté',async({page})=>{
  await setup(page);await page.goto('/auth.html#error=access_denied&error_code=otp_expired&error_description='+encodeURIComponent('<img src=x onerror=alert(1)>'));
  await expect(page.getByRole('heading',{name:'Ce lien n’est plus valide'})).toBeVisible();
  await expect(page.locator('#account-gate img')).toHaveCount(0);
  await expect(page).toHaveURL(/auth\.html$/);
  await page.getByRole('button',{name:'Renvoyer la confirmation',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Confirmer ton email'})).toBeVisible();
  await expect(page.getByLabel('Adresse email',{exact:true})).toBeVisible();
});

test('lien de récupération invalide : ne pas modifier un autre compte déjà connecté',async({page})=>{
  const {handlers,calls}=await setup(page);
  await page.addInitScript(current=>localStorage.setItem('sb-auth-auth-token',JSON.stringify(current)),session());
  handlers.set('user',()=>failure('bad_jwt',401));
  await page.goto(link('recovery'));
  await expect(page.getByRole('heading',{name:'Ce lien n’est plus valide'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Enregistrer le mot de passe'})).toBeHidden();
  expect(calls.filter(call=>call.name==='workout_notebooks'||call.method==='PUT')).toHaveLength(0);
});

test('vérification du lien sans réseau : réessayer le lien sans utiliser une ancienne session',async({page})=>{
  const {handlers,calls}=await setup(page);
  await page.addInitScript(current=>localStorage.setItem('sb-auth-auth-token',JSON.stringify(current)),session());
  handlers.set('user',()=> 'abort');
  await page.goto(link('recovery'));
  await expect(page.getByRole('heading',{name:'Impossible de vérifier le lien'})).toBeVisible();
  expect(calls.filter(call=>call.name==='workout_notebooks'||call.method==='PUT')).toHaveLength(0);
  handlers.delete('user');
  await page.getByRole('button',{name:'Réessayer',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Nouveau mot de passe'})).toBeVisible();
});

test('erreurs de connexion : identifiants, limitation et panne réseau distincts',async({page})=>{
  const {handlers}=await setup(page);handlers.set('token',()=>failure('invalid_credentials'));
  await page.goto('/auth.html');await signIn(page);
  await expect(page.locator('#account-message')).toContainText('Email ou mot de passe incorrect');
  handlers.set('token',()=>failure('over_request_rate_limit',429));
  await page.getByRole('button',{name:'Se connecter',exact:true}).click();
  await expect(page.locator('#account-message')).toContainText('Trop de tentatives');
  handlers.set('token',()=> 'abort');
  await page.getByRole('button',{name:'Se connecter',exact:true}).click();
  await expect(page.locator('#account-message')).toContainText('Vérifie ton réseau');
  await expect(page.getByRole('button',{name:'Se connecter',exact:true})).toBeEnabled();
  await expect(page.locator('#account-gate')).not.toContainText('API detail');
});

test('inscription : échec SMTP affiché sans annoncer un compte créé',async({page})=>{
  const {handlers}=await setup(page);handlers.set('signup',()=>failure('email_address_not_authorized',403));
  await page.goto('/auth.html');await page.getByRole('button',{name:'Inscription',exact:true}).click();
  await page.getByLabel('Adresse email',{exact:true}).fill(address);
  await page.getByLabel('Mot de passe',{exact:true}).fill(password);
  await page.getByLabel('Confirmer le mot de passe').fill(password);
  await page.getByRole('button',{name:'Créer mon compte',exact:true}).click();
  await expect(page.locator('#account-message')).toContainText('L’envoi des emails n’est pas disponible');
  await expect(page.getByRole('heading',{name:'Créer ton compte'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Créer mon compte',exact:true})).toBeEnabled();
});

test('chargement du carnet interrompu : réessayer sans ressaisir ses identifiants',async({page})=>{
  const {handlers,calls}=await setup(page);handlers.set('workout_notebooks',()=>({status:403,body:{message:'Temporary read failure'}}));
  await page.goto('/auth.html');await signIn(page);
  await expect(page.getByRole('heading',{name:'Ton carnet n’a pas pu s’ouvrir'})).toBeVisible();
  handlers.delete('workout_notebooks');
  await page.getByRole('button',{name:'Réessayer',exact:true}).click();
  await expect(page.locator('#main .page-heading')).toBeVisible();
  await expect(page.locator('#account-gate')).toHaveCount(0);
  expect(calls.filter(call=>call.name==='token')).toHaveLength(1);
});

test('double validation pendant la connexion : une seule requête envoyée',async({page})=>{
  const {handlers,calls}=await setup(page);let release;
  const response=new Promise(resolve=>{release=resolve;});handlers.set('token',()=>response);
  await page.goto('/auth.html');await signIn(page);
  await expect(page.locator('.account-submit')).toBeDisabled();
  await page.locator('.account-form').dispatchEvent('submit');
  expect(calls.filter(call=>call.name==='token')).toHaveLength(1);
  release({body:session()});
  await expect(page.locator('#main .page-heading')).toBeVisible();
});

test('confirmation dans un autre onglet : le carnet s’ouvre dans l’onglet d’origine',async({page,context})=>{
  await setup(page);await page.goto('/auth.html');
  await expect(page.getByRole('heading',{name:'Connexion',exact:true})).toBeVisible();
  const confirmation=await context.newPage();await setup(confirmation);await confirmation.goto(link('signup'));
  await expect(confirmation.locator('#main .page-heading')).toBeVisible();
  await page.bringToFront();
  await expect(page.locator('#main .page-heading')).toBeVisible();
  await expect(page.locator('#account-gate')).toHaveCount(0);
});

test('connexion existante hors ligne : seul le carnet en cache de ce compte s’ouvre',async({page})=>{
  const {calls}=await setup(page);await page.goto('/auth.html');await signIn(page);
  await expect(page.locator('#main .page-heading')).toBeVisible();
  const reads=calls.filter(call=>call.name==='workout_notebooks').length;
  // Keep local assets reachable, but expose the offline state to the real account code.
  await page.addInitScript(()=>Object.defineProperty(navigator,'onLine',{get:()=>false}));
  await page.reload();await expect(page.locator('#main .page-heading')).toBeVisible();
  await expect(page.locator('#save-status')).toContainText('Hors ligne');
  expect(calls.filter(call=>call.name==='workout_notebooks')).toHaveLength(reads);
});

function googleSuccess(call){
  const current=session(),returned=new URL(call.url.searchParams.get('redirect_to'));
  returned.hash=new URLSearchParams({access_token:current.access_token,refresh_token:current.refresh_token,expires_in:'3600',token_type:'bearer'}).toString();
  return {returnTo:returned.href};
}
for(const mode of ['Connexion','Inscription'])test(`Google depuis ${mode} : accès au carnet sans mot de passe ni email de confirmation`,async({page})=>{
  const {calls,handlers}=await setup(page);handlers.set('authorize',googleSuccess);
  await page.goto('/auth.html');
  if(mode==='Inscription')await page.getByRole('button',{name:mode,exact:true}).click();
  await page.getByRole('button',{name:'Continuer avec Google'}).click();
  await expect(page.locator('#main .page-heading')).toBeVisible();
  await expect(page.locator('#account-gate')).toHaveCount(0);
  await expect(page).toHaveURL(/auth\.html$/);
  const authorize=calls.find(call=>call.name==='authorize');
  expect(authorize.url.searchParams.get('provider')).toBe('google');
  expect(authorize.url.searchParams.get('prompt')).toBe('select_account');
  expect(authorize.url.searchParams.get('scopes')).toBeNull();
  expect(calls.find(call=>call.name==='workout_notebooks').url.searchParams.get('user_id')).toBe('eq.'+user.id);
  expect(calls.filter(call=>['signup','resend','recover','token'].includes(call.name))).toHaveLength(0);
});

test('Google désactivé : rester dans l’application et permettre une nouvelle tentative après activation',async({page})=>{
  const {calls,handlers}=await setup(page);handlers.set('settings',()=>({body:{external:{google:false}}}));
  await page.goto('/auth.html');await page.getByRole('button',{name:'Continuer avec Google'}).click();
  await expect(page.locator('#account-message')).toContainText('Google n’est pas encore activée');
  await expect(page.getByRole('button',{name:'Se connecter',exact:true})).toBeEnabled();
  expect(calls.filter(call=>call.name==='authorize')).toHaveLength(0);
  handlers.delete('settings');handlers.set('authorize',googleSuccess);
  await page.getByRole('button',{name:'Continuer avec Google'}).click();
  await expect(page.locator('#main .page-heading')).toBeVisible();
});

test('Google sans réseau : message clair et formulaire email toujours utilisable',async({page})=>{
  const {calls,handlers}=await setup(page);handlers.set('settings',()=> 'abort');
  await page.goto('/auth.html');await page.getByRole('button',{name:'Continuer avec Google'}).click();
  await expect(page.locator('#account-message')).toContainText('Vérifie ton réseau');
  await expect(page.getByRole('button',{name:'Continuer avec Google'})).toBeEnabled();
  expect(calls.filter(call=>call.name==='authorize')).toHaveLength(0);
  await signIn(page);await expect(page.locator('#main .page-heading')).toBeVisible();
});

test('annulation Google : retour à la connexion, sans message serveur injecté',async({page})=>{
  const {calls}=await setup(page);
  await page.goto('/auth.html?auth=google#error=access_denied&error_description='+encodeURIComponent('<img src=x onerror=alert(1)>'));
  await expect(page.getByRole('heading',{name:'Connexion',exact:true})).toBeVisible();
  await expect(page.locator('#account-message')).toContainText('Connexion Google annulée');
  await expect(page.locator('#account-gate img')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Continuer avec Google'})).toBeEnabled();
  await expect(page).toHaveURL(/auth\.html$/);
  expect(calls.filter(call=>call.name==='workout_notebooks')).toHaveLength(0);
});

test('échec du retour Google : ne pas ouvrir un ancien compte ni afficher une erreur de lien email',async({page})=>{
  const {calls}=await setup(page);
  await page.addInitScript(current=>localStorage.setItem('sb-auth-auth-token',JSON.stringify(current)),session());
  await page.goto('/auth.html?auth=google#error=server_error&error_code=unexpected_failure');
  await expect(page.locator('#account-message')).toContainText('La connexion Google n’a pas abouti');
  await expect(page.getByRole('heading',{name:'Connexion',exact:true})).toBeVisible();
  expect(calls.filter(call=>call.name==='workout_notebooks')).toHaveLength(0);
});

test('retour navigateur depuis Google : les boutons sont de nouveau disponibles',async({page})=>{
  const {handlers}=await setup(page);
  handlers.set('authorize',()=>({body:{page:'Isolated Google consent placeholder'}}));
  await page.goto('/auth.html');await page.getByRole('button',{name:'Continuer avec Google'}).click();
  await expect(page).toHaveURL(/auth\.serie\.test\/auth\/v1\/authorize/);
  await page.goBack();
  await expect(page.getByRole('button',{name:'Continuer avec Google'})).toBeEnabled();
  await expect(page.getByRole('button',{name:'Se connecter',exact:true})).toBeEnabled();
});

test('auth mobile : écrans accessibles, cibles tactiles et absence de débordement',async({page},testInfo)=>{
  await setup(page);await page.goto('/auth.html');
  for(const [name,button] of [['signin',null],['signup','Inscription'],['forgot','Mot de passe oublié ?']]){
    if(name==='forgot')await page.getByRole('button',{name:'Connexion',exact:true}).click();
    if(button)await page.getByRole('button',{name:button,exact:true}).click();
    await expect(page.locator('#account-gate')).toHaveAttribute('data-mode',name);
    const metrics=await page.locator('#account-gate').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,small:[...el.querySelectorAll('button,input')].filter(node=>{const rect=node.getBoundingClientRect();return rect.width>0&&rect.height>0&&(rect.width<44||rect.height<44);}).map(node=>node.id||node.textContent)}));
    expect(metrics.scroll).toBeLessThanOrEqual(metrics.width);expect(metrics.small).toEqual([]);
    const audit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    expect(audit.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))).toEqual([]);
    await page.screenshot({path:`artifacts/mobile/after/${testInfo.project.name}-auth-${name}.png`});
  }
  // Simulate the short visible area left by a mobile keyboard; controls remain scrollable.
  const viewport=page.viewportSize();await page.setViewportSize({width:viewport.width,height:380});
  await page.getByLabel('Adresse email',{exact:true}).fill(address);
  await page.getByRole('button',{name:'Envoyer le lien',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Consulte tes emails'})).toBeVisible();
});

test('suppression du carnet en ligne : refus sans perte, puis serveur et appareil vidés',async({page})=>{
  const {calls,handlers}=await setup(page);await page.goto('/auth.html#history');await signIn(page);
  await expect(page.locator('#account-gate')).toHaveCount(0);
  const cached=()=>page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('serie.offline.')).length);
  expect(await cached()).toBe(1);
  const remove=async()=>{
    await page.evaluate(()=>document.querySelector('[data-action=settings]').click());
    await page.locator('[data-action=delete-notebook]').click();
    await page.getByRole('button',{name:'Supprimer mon carnet',exact:true}).click();
  };
  let refuse=true;
  handlers.set('workout_notebooks',call=>call.method==='DELETE'?(refuse?{status:403,body:{code:'42501',message:'denied'}}:{body:[]}):undefined);
  await remove();
  await expect(page.locator('#toast')).toContainText('Suppression impossible');
  expect(await cached()).toBe(1);
  refuse=false;await remove();
  await expect(page.getByRole('heading',{name:'Connexion',exact:true})).toBeVisible();
  expect(await cached()).toBe(0);
  expect(calls.filter(call=>call.method==='DELETE').every(call=>call.url.searchParams.get('user_id')==='eq.'+user.id)).toBe(true);
  expect(calls.filter(call=>call.name==='workout_notebooks').at(-1).method).toBe('DELETE');
});

test('carnet supprimé depuis un autre appareil : la première écriture repart sans conflit',async({page})=>{
  const {calls,handlers}=await setup(page);await page.goto('/auth.html#session');await signIn(page);
  await expect(page.locator('#account-gate')).toHaveCount(0);
  handlers.set('workout_notebooks',call=>call.method==='GET'?{body:[]}:{status:201,body:{revision:1}});
  await page.reload();await expect(page.locator('#main h1')).toBeVisible();
  await page.evaluate(()=>document.querySelector('[data-action=start-routine]').click());
  await expect.poll(()=>calls.some(call=>call.name==='workout_notebooks'&&call.method==='POST')).toBe(true);
  await expect(page.locator('#storage-alert')).toBeHidden();
});
