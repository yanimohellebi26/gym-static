const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

// L'index complet des 646 exercices fait environ 65 000 caractères. La marge couvre
// les exercices personnalisés ; au-delà, on coupe entre deux lignes, jamais au milieu d'un id.
export const MAX_CATALOG_CHARS = 120000;

export function limitCatalogIndex(value, max = MAX_CATALOG_CHARS) {
  const text = String(value ?? '');
  if (text.length <= max) return text;
  return text.slice(0, Math.max(0, text.lastIndexOf('\n', max)));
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

export function buildRecognitionPrompt(catalogIndexText = '') {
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
${catalogIndexText}`;
}

// Corps de la requête Gemini, partagé avec scripts/scanner/ : les exemples enregistrés
// et l'évaluation passent par le même prompt et le même schéma que la production.
export function buildGeminiRequest({ imageBase64, mimeType = 'image/jpeg', catalogIndex = '' }) {
  return {
    contents: [
      {
        role: 'user',
        parts: [
          { text: buildRecognitionPrompt(limitCatalogIndex(catalogIndex)) },
          { inline_data: { mime_type: mimeType, data: imageBase64 } }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA
    }
  };
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body) return JSON.parse(req.body);
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 10 * 1024 * 1024) throw new Error('Image trop volumineuse (10 Mo max).');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Méthode non autorisée. Utilise POST.' }));
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: err.message || 'Requête JSON invalide.' }));
    return;
  }

  const apiKey = (body.apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    res.statusCode = 503;
    res.end(JSON.stringify({
      error: 'Scanner indisponible pour le moment.',
      missingKey: true
    }));
    return;
  }

  const { imageBase64, mimeType = 'image/jpeg', catalogIndex = '' } = body;
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Aucune image fournie pour l’analyse.' }));
    return;
  }

  const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildGeminiRequest({ imageBase64: cleanBase64, mimeType, catalogIndex })),
      signal: AbortSignal.timeout(45000)
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      const msg = payload?.error?.message || `Erreur Gemini (${response.status})`;
      res.statusCode = response.status === 400 || response.status === 403 ? 400 : 502;
      res.end(JSON.stringify({ error: `Analyse impossible : ${msg}` }));
      return;
    }

    const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      res.statusCode = 502;
      res.end(JSON.stringify({ error: 'Réponse vide du modèle de vision.' }));
      return;
    }

    const parsed = JSON.parse(text);
    res.statusCode = 200;
    res.end(JSON.stringify(parsed));
  } catch (err) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: err.message || 'Erreur lors de l’analyse de l’image.' }));
  }
}
