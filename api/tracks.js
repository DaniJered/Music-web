// GET /api/tracks?type=trending&genre=Electronic&time=week
// GET /api/tracks?type=search&q=rain        -> ranked tracks
// GET /api/tracks?type=artists&q=akira      -> matching artists
// GET /api/tracks?type=artist&id=R9Ooz      -> one artist's most played tracks
import { audius, authParams, slim, slimUser, rank } from './_audius.js';

const TIMES = ['week', 'month', 'year', 'allTime'];
const dedupe = (list) => {
  const seen = new Set();
  return list.filter((t) => {
    const k = `${t.title.toLowerCase()}|${t.artist.toLowerCase()}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

export default async function handler(req, res) {
  const { type = 'trending', q = '', genre = '', time = 'week', id = '' } = req.query;
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 40, 1), 100);
  const query = String(q).trim().slice(0, 100);

  try {
    let out;
    if (type === 'trending') {
      const p = authParams({ limit: String(limit), time: TIMES.includes(time) ? time : 'week' });
      if (genre) p.set('genre', String(genre).slice(0, 40));
      out = { tracks: (await audius('/tracks/trending', p)).map(slim).filter(Boolean) };
    } else if (type === 'search') {
      if (!query) return res.status(400).json({ error: 'Type something to search for.' });
      // Ask for a wide pool, then rank it ourselves.
      const raw = await audius('/tracks/search', authParams({ query, limit: '100' }));
      out = { tracks: dedupe(rank(raw.map(slim).filter(Boolean), query)).slice(0, limit) };
    } else if (type === 'artists') {
      if (!query) return res.status(400).json({ error: 'Type something to search for.' });
      const raw = await audius('/users/search', authParams({ query, limit: '12' }));
      const artists = raw.map(slimUser).filter((a) => a && a.tracks > 0);
      artists.sort((a, b) => b.verified - a.verified || b.followers - a.followers);
      out = { artists: artists.slice(0, 8) };
    } else if (type === 'artist') {
      if (!/^[A-Za-z0-9]{1,32}$/.test(String(id))) return res.status(400).json({ error: 'Bad artist id.' });
      const [user, raw] = await Promise.all([
        audius(`/users/${id}`, authParams()),
        audius(`/users/${id}/tracks`, authParams({ limit: '100', sort_method: 'plays' })),
      ]);
      const tracks = raw.map(slim).filter(Boolean).sort((a, b) => b.plays - a.plays).slice(0, limit);
      out = { artist: slimUser(Array.isArray(user) ? user[0] : user), tracks };
    } else {
      return res.status(400).json({ error: 'Unknown type.' });
    }
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json(out);
  } catch (e) {
    const msg = e.status
      ? `${e.message}. Check your API key in Vercel settings.`
      : 'Could not reach Audius right now.';
    return res.status(502).json({ error: msg });
  }
}
