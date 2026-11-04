const cache = new Map();

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=86400');

  const urlObj = new URL(req.url, 'http://localhost');
  const q = (urlObj.searchParams.get('q') || '').trim();
  if (!q) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Paramètre q manquant.' }));
    return;
  }

  const key = q.toLowerCase();
  if (cache.has(key)) {
    res.statusCode = 200;
    res.end(JSON.stringify({ videoId: cache.get(key) }));
    return;
  }

  try {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(q + ' exercise demonstration form')}`;
    const response = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9,fr;q=0.8'
      },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const html = await response.text();
    const match = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
    const videoId = match ? match[1] : null;
    if (!videoId) {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: 'Aucune vidéo trouvée pour cet exercice.' }));
      return;
    }
    cache.set(key, videoId);
    res.statusCode = 200;
    res.end(JSON.stringify({ videoId }));
  } catch (err) {
    res.statusCode = 502;
    res.end(JSON.stringify({ error: 'Impossible de charger la vidéo pour le moment.' }));
  }
}
