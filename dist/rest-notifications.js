import {Capacitor} from '@capacitor/core';
import {LocalNotifications} from '@capacitor/local-notifications';
import {L} from './i18n.js';
let signature='',queue=Promise.resolve();
export function syncRestNotification(timer){
  if(!Capacitor.isNativePlatform())return;
  const end=timer?.running?timer.endsAt:0;
  if(String(end)===signature)return;
  signature=String(end);
  queue=queue.then(async()=>{
    await LocalNotifications.cancel({notifications:[{id:7101}]});
    if(end>Date.now()&&(await LocalNotifications.checkPermissions()).display==='granted'){
      await LocalNotifications.schedule({notifications:[{id:7101,title:L('Repos terminé','Rest is over'),body:L('Prêt pour la prochaine série ?','Ready for the next set?'),schedule:{at:new Date(end)},sound:'default'}]});
    }
  }).catch(()=>{signature='';});
}
export async function enableRestNotifications(timer){
  if(!Capacitor.isNativePlatform())return L('Pour une alerte fiable écran verrouillé, utilise l’application iOS ou Android. Dans le navigateur, garde la séance ouverte.','In a browser, rest alerts only work while your workout stays open on the screen.');
  try{
    const result=await LocalNotifications.requestPermissions();
    if(result.display!=='granted')return L('Notifications désactivées. Tu peux les autoriser dans les réglages du téléphone.','Notifications are off. You can allow them in your phone settings.');
    signature='';syncRestNotification(timer);
    return L('Alertes de repos activées. Leur délai dépend des réglages de notifications du téléphone.','Rest alerts are on. Their timing depends on your phone’s notification settings.');
  }catch{return L('Impossible d’activer les alertes. Vérifie les réglages du téléphone.','Couldn’t turn on alerts. Check your phone settings.');}
}
