// The MediaPipe model weights are not versioned. This script fetches the
// pinned official file once into dist/models/ and verifies its SHA-256, so
// local builds reuse it and clean builds (CI, Vercel) recreate it.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

export const POSE_MODEL_URL='https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
export const POSE_MODEL_SHA256='59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a';
export const POSE_MODEL_PATH='dist/models/pose_landmarker_lite.task';

const sha256=buffer=>createHash('sha256').update(buffer).digest('hex');

export async function ensurePoseModel(target=POSE_MODEL_PATH){
  try{
    if(sha256(await fs.readFile(target))===POSE_MODEL_SHA256)return target;
  }catch(error){if(error.code!=='ENOENT')throw error;}
  const response=await fetch(POSE_MODEL_URL,{signal:AbortSignal.timeout(60000)});
  if(!response.ok)throw new Error(`Téléchargement du modèle de pose impossible (HTTP ${response.status}).`);
  const model=Buffer.from(await response.arrayBuffer());
  if(sha256(model)!==POSE_MODEL_SHA256)throw new Error('Le modèle téléchargé ne correspond pas à l’empreinte SHA-256 documentée.');
  await fs.mkdir(path.dirname(target),{recursive:true});
  const temporary=`${target}.download`;
  await fs.writeFile(temporary,model);
  await fs.rename(temporary,target);
  console.log(`Modèle de pose téléchargé dans ${target}`);
  return target;
}

if(import.meta.url===pathToFileURL(process.argv[1]||'').href)await ensurePoseModel(process.argv[2]);
