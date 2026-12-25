// Appel du scanner hors production, par Vertex AI, avec la requête de api/recognize-machine.js.
// La clé vient de .env (ignoré par git) : node --env-file=.env scripts/scanner/…
import fs from 'node:fs/promises';
import {buildGeminiRequest,DEFAULT_MODEL} from '../../api/recognize-machine.js';

export const MODEL=process.env.SCANNER_MODEL||process.env.GEMINI_MODEL||DEFAULT_MODEL;
export const loadCatalog=async()=>JSON.parse(await fs.readFile(new URL('../../dist/data/exercises.json',import.meta.url),'utf8'));

export async function recognize(file,catalogIndex,model=MODEL){
  const key=process.env.VERTEX_API_KEY;
  if(!key)throw new Error('VERTEX_API_KEY manquante : lancer avec node --env-file=.env');
  const imageBase64=(await fs.readFile(file)).toString('base64');
  const body=JSON.stringify(buildGeminiRequest({imageBase64,mimeType:'image/jpeg',catalogIndex}));
  const url=`https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(model)}:generateContent`;
  for(let attempt=0;;attempt++){
    const started=Date.now();
    const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body,signal:AbortSignal.timeout(90000)});
    if((response.status===429||response.status>=500)&&attempt<3){await new Promise(r=>setTimeout(r,4000*2**attempt));continue;}
    const payload=await response.json().catch(()=>null);
    if(!response.ok)throw new Error(`Gemini ${response.status} : ${payload?.error?.message||'réponse illisible'}`);
    const text=payload?.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||'').join('');
    return {result:JSON.parse(text),usage:payload.usageMetadata,ms:Date.now()-started};
  }
}
