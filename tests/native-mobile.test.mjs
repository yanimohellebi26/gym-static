import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../dist/native-mobile.js',import.meta.url),'utf8').replace(/^import .*;$/gm,'').replace(/export /g,'');
function harness(native,platform='android'){
  const calls=[],listeners=new Map();
  const context=vm.createContext({Capacitor:{isNativePlatform:()=>native,getPlatform:()=>platform},ImpactStyle:{Light:'LIGHT',Medium:'MEDIUM'},Haptics:{impact:async o=>calls.push(['impact',o.style]),vibrate:async o=>calls.push(['vibrate',o.duration])},App:{addListener:async (name,fn)=>listeners.set(name,fn),minimizeApp:async()=>calls.push(['minimize'])},navigator:{vibrate:p=>calls.push(['web',p])}});
  vm.runInContext(source+';globalThis.api={mobileHaptic,installMobileLifecycle};',context);
  return {api:context.api,calls,listeners};
}
test('les vibrations utilisent le module natif sur téléphone et un repli dans le navigateur',()=>{
  const native=harness(true);native.api.mobileHaptic(10);native.api.mobileHaptic([15,40,25]);native.api.mobileHaptic([220,100,220]);
  assert.deepEqual(native.calls,[['impact','LIGHT'],['impact','MEDIUM'],['vibrate',300]]);
  const web=harness(false);web.api.mobileHaptic(10);assert.deepEqual(web.calls,[['web',10]]);
});
test('Retour minimise seulement après consommation des panneaux et la reprise rafraîchit la séance',async()=>{
  const h=harness(true);let panel=true,resumes=0;
  await h.api.installMobileLifecycle({onBack:()=>panel,onResume:()=>resumes++});
  h.listeners.get('backButton')();assert.equal(h.calls.length,0);
  panel=false;h.listeners.get('backButton')();assert.deepEqual(h.calls,[['minimize']]);
  h.listeners.get('appStateChange')({isActive:false});assert.equal(resumes,0);
  h.listeners.get('appStateChange')({isActive:true});assert.equal(resumes,1);
});
test('le navigateur et iOS ne reçoivent pas le gestionnaire Retour Android',async()=>{
  const web=harness(false);await web.api.installMobileLifecycle({});assert.equal(web.listeners.size,0);
  const ios=harness(true,'ios');await ios.api.installMobileLifecycle({onResume(){}});assert.equal(ios.listeners.has('backButton'),false);
});
