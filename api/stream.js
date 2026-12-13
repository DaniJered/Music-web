// GET /api/stream?id=TRACK_ID  ->  redirects the <audio> player to the real audio file.
import { BASE, authParams, authHeaders } from './_audius.js';

export default async function handler(req, res) {
  const id = String(req.query.id || '');
  if (!/^[A-Za-z0-9]{1,32}$/.test(id)) return res.status(400).send('Bad track id');

  const url = `${BASE}/tracks/${id}/stream?${authParams()}`;
  try {
    // Ask Audius where the file lives, then send the browser straight there.
    const r = await fetch(url, { redirect: 'manual', headers: authHeaders() });
    const loc = r.headers.get('location');
    if (loc && r.status >= 300 && r.status < 400) {
      res.setHeader('Cache-Control', 'no-store');
      return res.redirect(302, loc);
    }
  } catch (e) {
    /* fall through */
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.redirect(302, url);
}
