import {Capacitor} from '@capacitor/core';
import {LocalNotifications} from '@capacitor/local-notifications';
let signature='',queue=Promise.resolve();
export function syncRestNotification(timer){
  if(!Capacitor.isNativePlatform())return;
  const end=timer?.running?timer.endsAt:0;
  if(String(end)===signature)return;
  signature=String(end);
  queue=queue.then(async()=>{
    await LocalNotifications.cancel({notifications:[{id:7101}]});
    if(end>Date.now()&&(await LocalNotifications.checkPermissions()).display==='granted'){
      await LocalNotifications.schedule({notifications:[{id:7101,title:'Repos terminé',body:'Prêt pour la prochaine série ?',schedule:{at:new Date(end)},sound:'default'}]});
    }
  }).catch(()=>{signature='';});
}
export async function enableRestNotifications(timer){
  if(!Capacitor.isNativePlatform())return 'Pour une alerte fiable écran verrouillé, utilise l’application iOS ou Android. Dans le navigateur, garde la séance ouverte.';
  try{
    const result=await LocalNotifications.requestPermissions();
    if(result.display!=='granted')return 'Notifications désactivées. Tu peux les autoriser dans les réglages du téléphone.';
    signature='';syncRestNotification(timer);
    return 'Alertes de repos activées. Leur délai dépend des réglages de notifications du téléphone.';
  }catch{return 'Impossible d’activer les alertes. Vérifie les réglages du téléphone.';}
}
