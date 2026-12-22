// Enregistre les réponses du modèle pour les photos d'exemple du mode visiteur.
//   node --env-file=.env scripts/scanner/record-examples.mjs
// Écrit dist/data/scanner-examples.json : réponse brute, non retouchée, avec le modèle et la date.
import fs from 'node:fs/promises';
import {buildMachineCatalogIndex} from '../../dist/domain.js';
import {recognize,loadCatalog,MODEL} from './gemini.mjs';

const PHOTOS=[
  ['presse','Presse inclinée','Teemeah','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/','https://commons.wikimedia.org/wiki/File:Leg_press_machine.jpg'],
  ['barre-guidee','Cadre avec barre sur rails','Wikideas1','CC0','https://creativecommons.org/publicdomain/zero/1.0/','https://commons.wikimedia.org/wiki/File:Smith_machine.webp'],
  ['banc','Banc plat et barre','Wikideas1','CC0','https://creativecommons.org/publicdomain/zero/1.0/','https://commons.wikimedia.org/wiki/File:Bench_press.webp'],
  ['abducteurs','Siège avec coussins latéraux','Teemeah','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/','https://commons.wikimedia.org/wiki/File:Hip_abductor_machine.jpg'],
  ['lombaires','Banc avec appuis de cuisses','Teemeah','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/','https://commons.wikimedia.org/wiki/File:Hyper_bench.jpg'],
  ['poulies','Double poulie','Rashed Hossain','CC0','https://creativecommons.org/publicdomain/zero/1.0/','https://wordpress.org/photos/photo/7986a27d89/']
];
const index=buildMachineCatalogIndex(await loadCatalog());
const examples=await Promise.all(PHOTOS.map(async([id,alt,author,license,licenseUrl,source])=>({
  id,alt,image:`./assets/scanner/${id}.jpg`,author,license,licenseUrl,source,
  result:(await recognize(`dist/assets/scanner/${id}.jpg`,index)).result
})));
await fs.writeFile('dist/data/scanner-examples.json',JSON.stringify({model:MODEL,recordedAt:new Date().toISOString().slice(0,10),examples},null,1)+'\n');
for(const e of examples)console.log(e.id,'→',e.result.machineName,'|',e.result.exercises.map(x=>x.exerciseId).join(', '));
