// Scanner de machine : reçoit une photo, interroge Gemini (Vertex AI) et rend la réponse.
// Ce que protègent les limites ci-dessous, et ce qu'elles ne protègent pas : docs/SCANNER.md.
import { readFileSync } from 'node:fs';
import { isIP } from 'node:net';
import { buildMachineCatalogIndex } from '../dist/domain.js';

// Modèle évalué dans docs/SCANNER-EVALUATION.md.
export const DEFAULT_MODEL = 'gemini-3.5-flash';
const PRODUCTION_ORIGIN = 'https://gym-static-kohl.vercel.app';
// Photo réduite à 1024 px par le navigateur : 100 à 400 Ko en général.
export const MAX_IMAGE_BYTES = 1_200_000;
const MAX_BODY_BYTES = Math.ceil(MAX_IMAGE_BYTES * 4 / 3) + 2_000;
const HOUR = 3_600_000;
const CALL_TIMEOUT_MS = 40_000;

const setting = name => (process.env[name] || '').trim();
const positive = (name, fallback) => {
  const n = Number(setting(name) || NaN);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
};

// L'index complet des 646 exercices fait environ 65 000 caractères ;
// au-delà du maximum, on coupe entre deux lignes, jamais au milieu d'un id.
export const MAX_CATALOG_CHARS = 120000;

export function limitCatalogIndex(value, max = MAX_CATALOG_CHARS) {
  const text = String(value ?? '');
  if (text.length <= max) return text;
  return text.slice(0, Math.max(0, text.lastIndexOf('\n', max)));
}

// Le catalogue vient du dépôt, jamais du navigateur : le client ne choisit pas le contenu du prompt.
let catalogIndex;
function serverCatalogIndex() {
  catalogIndex ??= buildMachineCatalogIndex(JSON.parse(readFileSync(new URL('../dist/data/exercises.json', import.meta.url), 'utf8')));
  return catalogIndex;
}

export const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    isGymEquipment: { type: 'BOOLEAN' },
    machineName: { type: 'STRING' },
    englishMachineName: { type: 'STRING' },
    equipmentCategory: {
      type: 'STRING',
      enum: ['Machine', 'Poulie', 'Barre', 'Haltères', 'Poids du corps']
    },
    summary: { type: 'STRING' },
    setupTip: { type: 'STRING' },
    searchKeywords: {
      type: 'ARRAY',
      items: { type: 'STRING' }
    },
    exercises: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          exerciseId: { type: 'STRING' },
          name: { type: 'STRING' },
          englishName: { type: 'STRING' },
          group: {
            type: 'STRING',
            enum: ['Pectoraux', 'Dos', 'Jambes', 'Épaules', 'Bras', 'Compléments']
          },
          muscles: {
            type: 'ARRAY',
            items: { type: 'STRING' }
          },
          equipment: {
            type: 'STRING',
            enum: ['Machine', 'Poulie', 'Barre', 'Haltères', 'Poids du corps']
          },
          weightMode: {
            type: 'STRING',
            enum: ['total', 'per-dumbbell', 'bodyweight']
          },
          isPrimary: { type: 'BOOLEAN' },
          machineHowTo: { type: 'STRING' },
          steps: {
            type: 'ARRAY',
            items: { type: 'STRING' }
          },
          tip: { type: 'STRING' }
        },
        required: [
          'exerciseId',
          'name',
          'englishName',
          'group',
          'muscles',
          'equipment',
          'weightMode',
          'isPrimary',
          'machineHowTo',
          'steps',
          'tip'
        ]
      }
    }
  },
  required: [
    'isGymEquipment',
    'machineName',
    'englishMachineName',
    'equipmentCategory',
    'summary',
    'setupTip',
    'searchKeywords',
    'exercises'
  ]
};

// Le prompt évalué (docs/SCANNER-EVALUATION.md) est en français. En anglais, seule la langue des textes rendus change.
const TEXT_LANGUAGE = {
  fr: '',
  en: `

Langue de la réponse : l'application est affichée en anglais. Rédige en anglais simple, à la deuxième personne, tous les textes ("machineName", "summary", "setupTip", "name", "machineHowTo", "steps", "tip"), même si une consigne ci-dessus demande du français. Garde les valeurs imposées par le schéma (groupe, équipement) telles quelles.`
};

export function buildRecognitionPrompt(catalogIndexText = '', language = 'fr') {
  return `Tu es un coach expert en musculation et équipements de salle de sport pour l'application française "SÉRIE.".
L'utilisateur vient de prendre en photo une machine ou un équipement dans sa salle de sport.

Ta mission :
1. Identifier précisément la machine ou l'équipement visible sur la photo (ex: Presse à cuisses / Leg Press, Tirage vertical / Lat Pulldown, Pec Deck / Butterfly, Poulie vis-à-vis / Cable Crossover, Leg Extension, Leg Curl assis ou couché, Hack Squat, Machine convergente Chest Press / Shoulder Press / Iso Row, Smith Machine / Barre guidée, Pupitre à biceps / Preacher Curl, Machine adducteurs/abducteurs, Banc à lombaires, Chaise romaine, etc.).
2. Si la photo ne montre pas du tout un équipement de sport/musculation, mets "isGymEquipment": false et explique gentiment dans "summary" qu'aucune machine de musculation n'a été détectée.
3. Proposer entre 3 et 6 exercices pertinents que la personne peut réaliser avec cette machine (l'exercice principal classique + les variantes utiles sur ce même poste, par exemple prise large/serrée, unilatéral, pieds hauts/bas, mollets sur la presse, etc.).
4. Pour chaque exercice proposé :
   - Si l'exercice correspond à un exercice de la liste de référence ci-dessous, utilise EXACTEMENT son "id" dans le champ "exerciseId".
   - Sinon, crée un identifiant kebab-case descriptif (ex: "machine-chest-press-unilateral").
   - Rédige "machineHowTo" en français (1 phrase claire expliquant comment faire cet exercice ou cette variante spécifiquement sur cette machine).
   - Fournis 3 étapes claires en français dans "steps" et un conseil de posture dans "tip".

Liste de référence des exercices du catalogue (format: id | nom français | nom anglais | groupe | équipement) :
${catalogIndexText}${TEXT_LANGUAGE[language] || ''}`;
}

// Corps de la requête Gemini, partagé avec scripts/scanner/ : les exemples enregistrés
// et l'évaluation passent par le même prompt et le même schéma que la production.
export function buildGeminiRequest({ imageBase64, mimeType = 'image/jpeg', catalogIndex = '', language = 'fr' }) {
  return {
    contents: [
      {
        role: 'user',
        parts: [
          { text: buildRecognitionPrompt(limitCatalogIndex(catalogIndex), language) },
          { inline_data: { mime_type: mimeType, data: imageBase64 } }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.2,
      // Réflexion comprise. Maximum observé pendant l'évaluation : environ 5 000 jetons.
      maxOutputTokens: 8192,
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA
    }
  };
}

export function allowedOrigins(env = process.env) {
  const origins = new Set([PRODUCTION_ORIGIN]);
  for (const origin of (env.SCANNER_ORIGINS || '').split(',')) if (origin.trim()) origins.add(origin.trim().replace(/\/$/, ''));
  // Adresses de ce déploiement, fournies par Vercel : les aperçus restent testables.
  for (const name of ['VERCEL_URL', 'VERCEL_BRANCH_URL', 'VERCEL_PROJECT_PRODUCTION_URL']) if (env[name]) origins.add(`https://${env[name]}`);
  if (!env.VERCEL) for (const port of [4173, env.PORT]) if (port) origins.add(`http://localhost:${port}`).add(`http://127.0.0.1:${port}`);
  return origins;
}

// Vercel écrit lui-même ces en-têtes et écarte ceux du client. Une connexion IPv6 dispose
// d'un /64 entier : elle compte pour une seule adresse.
export function clientAddress(req) {
  const forwarded = req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'];
  const ip = String(process.env.VERCEL && forwarded || req.socket?.remoteAddress || '').split(',')[0].trim();
  if (isIP(ip) !== 6) return ip || 'inconnue';
  if (ip.toLowerCase().startsWith('::ffff:') && isIP(ip.slice(7)) === 4) return ip.slice(7);
  const [head, rest] = ip.toLowerCase().split('::');
  const start = head ? head.split(':') : [], end = rest ? rest.split(':') : [];
  const groups = rest === undefined ? start : [...start, ...Array(Math.max(0, 8 - start.length - end.length)).fill('0'), ...end];
  return groups.slice(0, 4).map(g => g.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

// Compteurs en mémoire : propres à chaque instance, remis à zéro quand elle redémarre.
export function createLimits() {
  const perAddress = new Map();
  let day = '', used = 0;
  return {
    take(address, { hourly, daily, now = Date.now() }) {
      const today = new Date(now).toISOString().slice(0, 10);
      if (today !== day) { day = today; used = 0; }
      if (used >= daily) return { code: 'day_limit', retryAfter: Math.ceil((Date.parse(today) + 24 * HOUR - now) / 1000) };
      // Rangées de la plus ancienne à la plus récente : on oublie celles de plus d'une heure.
      for (const [key, times] of perAddress) { if (now - times.at(-1) < HOUR) break; perAddress.delete(key); }
      const recent = (perAddress.get(address) || []).filter(t => now - t < HOUR);
      if (recent.length >= hourly) return { code: 'ip_limit', retryAfter: Math.max(1, Math.ceil(((recent[0] ?? now) + HOUR - now) / 1000)) };
      if (perAddress.size >= 5000) perAddress.delete(perAddress.keys().next().value);
      perAddress.delete(address);
      perAddress.set(address, [...recent, now]);
      if (daily !== Infinity) used++;
      return null;
    }
  };
}
const limits = createLimits();

class ScannerError extends Error {
  constructor(status, code, detail = '') { super(code); this.status = status; this.code = code; this.detail = detail; }
}

async function readJsonBody(req) {
  if (Number(req.headers['content-length']) > MAX_BODY_BYTES) throw new ScannerError(413, 'too_large');
  try {
    // Vercel a déjà lu le corps ; en local, il arrive en flux.
    if (req.body && typeof req.body === 'object') return req.body;
    if (typeof req.body === 'string' && req.body) return JSON.parse(req.body);
    const chunks = [];
    let total = 0;
    for await (const chunk of req) {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) throw new ScannerError(413, 'too_large');
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch (error) {
    throw error instanceof ScannerError ? error : new ScannerError(400, 'bad_request');
  }
}

// Seul un JPEG est accepté : c'est ce que le navigateur produit après réduction.
export function readPhoto(value) {
  if (typeof value !== 'string' || !value) throw new ScannerError(400, 'bad_image');
  const base64 = value.replace(/^data:image\/jpeg;base64,/, '');
  if (base64.length > Math.ceil(MAX_IMAGE_BYTES * 4 / 3) + 4) throw new ScannerError(413, 'too_large');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) throw new ScannerError(400, 'bad_image');
  const bytes = Buffer.from(base64, 'base64');
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) throw new ScannerError(400, 'bad_image');
  return base64;
}

// Clé du serveur : Vertex AI. Clé personnelle de l'utilisateur : API Gemini (AI Studio).
// Dans les deux cas elle voyage dans un en-tête, jamais dans l'adresse.
export function modelEndpoint(personalKey) {
  const model = encodeURIComponent(setting('GEMINI_MODEL') || DEFAULT_MODEL);
  if (personalKey) return { url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, key: personalKey };
  const key = setting('VERTEX_API_KEY');
  if (!key) return null;
  const project = setting('VERTEX_PROJECT'), location = setting('VERTEX_LOCATION') || 'global';
  const host = location === 'global' ? 'aiplatform.googleapis.com' : `${location}-aiplatform.googleapis.com`;
  const parent = project ? `projects/${encodeURIComponent(project)}/locations/${encodeURIComponent(location)}/` : '';
  return { url: `https://${host}/v1/${parent}publishers/google/models/${model}:generateContent`, key };
}

async function askModel({ url, key }, request) {
  const body = JSON.stringify(request), signal = AbortSignal.timeout(CALL_TIMEOUT_MS);
  let response;
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt) await new Promise(resolve => setTimeout(resolve, 1000));
      response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body, signal });
      if (response.status !== 429 && response.status < 500) break;
    }
    // Le corps de l'erreur peut nommer le projet Google : seul le code est gardé.
    if (!response.ok) throw new ScannerError(502, 'model_error', `HTTP ${response.status}`);
    const payload = await response.json(), candidate = payload?.candidates?.[0];
    const text = candidate?.content?.parts?.filter(part => !part.thought).map(part => part.text || '').join('');
    if (!text) throw new ScannerError(502, 'model_error', `vide ${candidate?.finishReason || payload?.promptFeedback?.blockReason || ''}`.trim());
    let result;
    try { result = JSON.parse(text); } catch { throw new ScannerError(502, 'model_error', `illisible ${candidate.finishReason || ''}`.trim()); }
    if (!result || typeof result !== 'object' || typeof result.isGymEquipment !== 'boolean') throw new ScannerError(502, 'model_error', 'forme inattendue');
    return result;
  } catch (error) {
    if (error instanceof ScannerError) throw error;
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') throw new ScannerError(504, 'timeout');
    throw new ScannerError(502, 'model_error', error?.name || 'réseau');
  }
}

export default async function handler(req, res) {
  const started = Date.now();
  const send = (status, body) => { res.statusCode = status; res.end(JSON.stringify(body)); };
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  // Aucun en-tête CORS : seul le site lui-même appelle cette fonction.
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(405, { code: 'method' });
  }
  try {
    if (!allowedOrigins().has(req.headers.origin)) throw new ScannerError(403, 'origin');
    const body = await readJsonBody(req);
    const photo = readPhoto(body?.imageBase64);
    const personalKey = typeof body.apiKey === 'string' ? body.apiKey.trim().slice(0, 200) : '';
    const endpoint = modelEndpoint(personalKey);
    if (!endpoint) throw new ScannerError(503, 'not_configured');
    const refusal = limits.take(clientAddress(req), {
      hourly: positive('SCANNER_PER_HOUR', 10),
      // Une clé personnelle ne consomme pas le quota commun.
      daily: personalKey ? Infinity : positive('SCANNER_PER_DAY', 100)
    });
    if (refusal) {
      res.setHeader('Retry-After', String(refusal.retryAfter));
      throw new ScannerError(429, refusal.code);
    }
    const language = body.language === 'en' ? 'en' : 'fr';
    return send(200, await askModel(endpoint, buildGeminiRequest({ imageBase64: photo, mimeType: 'image/jpeg', catalogIndex: serverCatalogIndex(), language })));
  } catch (error) {
    const known = error instanceof ScannerError;
    // Ni la photo, ni l'adresse IP, ni la clé : seulement de quoi comprendre la panne.
    console.error(JSON.stringify({ scanner: known ? error.code : 'internal', status: known ? error.status : 500, detail: known ? error.detail : error?.name, ms: Date.now() - started }));
    return send(known ? error.status : 500, { code: known ? error.code : 'internal' });
  }
}
