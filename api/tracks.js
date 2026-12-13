// GET /api/tracks?type=trending&genre=Electronic&time=week
// GET /api/tracks?type=search&q=rain
import { BASE, authParams, authHeaders, slim } from './_audius.js';

const TIMES = ['week', 'month', 'year', 'allTime'];

export default async function handler(req, res) {
  const { type = 'trending', q = '', genre = '', time = 'week' } = req.query;
  const limit = String(Math.min(Math.max(parseInt(req.query.limit, 10) || 40, 1), 100));

  let path;
  const params = authParams({ limit });
  if (type === 'search') {
    const query = String(q).trim().slice(0, 100);
    if (!query) return res.status(400).json({ error: 'Type something to search for.' });
    path = '/tracks/search';
    params.set('query', query);
  } else if (type === 'trending') {
    path = '/tracks/trending';
    params.set('time', TIMES.includes(time) ? time : 'week');
    if (genre) params.set('genre', String(genre).slice(0, 40));
  } else {
    return res.status(400).json({ error: 'Unknown type.' });
  }

  try {
    const r = await fetch(`${BASE}${path}?${params}`, { headers: authHeaders() });
    if (!r.ok) {
      return res.status(502).json({ error: `Audius answered ${r.status}. Check your API key in Vercel settings.` });
    }
    const body = await r.json();
    const tracks = (body.data || []).map(slim).filter(Boolean);
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({ tracks });
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach Audius right now.' });
  }
}
