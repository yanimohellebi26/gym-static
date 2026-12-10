import fs from 'node:fs/promises';
import path from 'node:path';

export async function preparePoseAssets(root) {
  const destination=path.join(root,'vendor/mediapipe');
  await fs.mkdir(destination,{recursive:true});
  await fs.copyFile('node_modules/@mediapipe/tasks-vision/vision_bundle.mjs',path.join(destination,'vision_bundle.mjs'));
  await fs.copyFile('dist/models/mediapipe-LICENSE.txt',path.join(destination,'LICENSE.txt'));
  await fs.cp('node_modules/@mediapipe/tasks-vision/wasm',path.join(destination,'wasm'),{recursive:true});
}
