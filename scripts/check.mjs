import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {ensurePoseModel,POSE_MODEL_PATH,POSE_MODEL_SHA256} from './pose-model.mjs';

for(const file of ['dist/app.js','dist/account.js','dist/auth.js','dist/google-auth.js','dist/domain.js','dist/i18n.js','dist/notebook-mode.js','dist/demo.js','dist/privacy.js','dist/dashboard.js','dist/training.js','dist/charge.js','dist/native-mobile.js','dist/rest-notifications.js','dist/pose-coach.js','dist/pose-analysis.js','dist/rep-counter.js','dist/sw.js','scripts/serve.mjs','scripts/pose-model.mjs','api/recognize-machine.js'])execFileSync(process.execPath,['--check',file]);
await ensurePoseModel();
const model=await fs.readFile(POSE_MODEL_PATH);
assert.ok(model.length>5000000,'Modèle de suivi local absent ou tronqué');
assert.equal(createHash('sha256').update(model).digest('hex'),POSE_MODEL_SHA256,'Le modèle local doit correspondre à la version officielle documentée.');
const pwaManifest=JSON.parse(await fs.readFile('dist/manifest.webmanifest','utf8'));
assert.equal(pwaManifest.display,'standalone');
assert.ok(pwaManifest.icons.length>=2);
const catalog=JSON.parse(await fs.readFile('dist/data/exercises.json','utf8'));
assert.ok(catalog.length>=500,`Catalogue attendu >= 500 exercices, reçu ${catalog.length}`);
assert.equal(new Set(catalog.map(ex=>ex.id)).size,catalog.length);
const english=JSON.parse(await fs.readFile('dist/data/exercises-en.json','utf8'));
for(const ex of catalog)assert.ok(ex.englishName&&english.steps[ex.id]?.length&&english.tips[ex.tip],`Anglais incomplet : ${ex.id}`);
const essentials=catalog.filter(ex=>ex.essential);
assert.equal(essentials.length,30);
const counts=new Map();let photos=0;
for(const ex of catalog){
  assert.ok(ex.name&&ex.steps.length>=3&&ex.tip&&ex.muscles.length,ex.id);
  assert.ok(['total','per-dumbbell','bodyweight'].includes(ex.weightMode),ex.id);
  await fs.access(`dist/assets/mini/${ex.id}.webp`);if(ex.essential)await fs.access(`dist/assets/mini/${ex.id}-480.webp`);
  assert.equal(ex.images.length,2);assert.equal(ex.imageLabels.length,2);
  assert.equal(new URL(ex.videoUrl).hostname,'www.muscleandstrength.com');
  assert.ok(new URL(ex.videoUrl).pathname.startsWith('/exercises'));
  if(ex.essential){
    counts.set(ex.group,(counts.get(ex.group)||0)+1);
    for(const image of ex.images){
      assert.ok(image.startsWith('./assets/exercises/'));
      const bytes=await fs.readFile(path.join('dist',image));
      assert.ok(bytes.length>1000);assert.equal(bytes[0],0xff);assert.equal(bytes[1],0xd8);photos++;
    }
  }
}
assert.equal(counts.size,6);for(const count of counts.values())assert.equal(count,5);
const html=await fs.readFile('dist/index.html','utf8'),css=await fs.readFile('dist/styles.css','utf8');
for(const match of [...html.matchAll(/(?:src|href)="(\.\/[^"#]+)"/g),...css.matchAll(/url\('(\.\/[^']+)'\)/g)])await fs.access(path.join('dist',match[1]));
assert.match(html,/<html lang="fr"/);assert.match(html,/name="viewport"/);
const manifest=JSON.parse(await fs.readFile('.openai/hosting.json','utf8'));assert.equal(manifest.static.directory,'dist');assert.ok(manifest.project_id);
console.log(`OK — JavaScript valide, ${catalog.length} exercices (${essentials.length} essentiels), ${photos} images locales, références et manifeste valides.`);
