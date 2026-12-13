// Shared helpers for talking to the Audius API.
// Your keys live in Vercel environment variables, never in the browser.
export const BASE = 'https://api.audius.co/v1';

export function authParams(extra = {}) {
  const p = new URLSearchParams({ app_name: process.env.APP_NAME || 'Musicana', ...extra });
  if (process.env.AUDIUS_API_KEY) p.set('api_key', process.env.AUDIUS_API_KEY);
  return p;
}

export function authHeaders() {
  const h = { Accept: 'application/json' };
  if (process.env.AUDIUS_BEARER_TOKEN) h.Authorization = `Bearer ${process.env.AUDIUS_BEARER_TOKEN}`;
  return h;
}

export async function audius(path, params) {
  const r = await fetch(`${BASE}${path}?${params}`, { headers: authHeaders() });
  if (!r.ok) throw Object.assign(new Error(`Audius answered ${r.status}`), { status: r.status });
  const body = await r.json();
  return body.data || [];
}

// Pick an image size, plus a copy of it on a backup ("mirror") server.
function pics(obj, size = '480x480') {
  const o = obj || {};
  const main = o[size] || o['480x480'] || o['150x150'] || '';
  const mirror = Array.isArray(o.mirrors) && o.mirrors[0] ? String(o.mirrors[0]).replace(/\/$/, '') : '';
  return [main, main && mirror ? main.replace(/^https:\/\/[^/]+/, mirror) : ''];
}

// Strip download-site junk that people leave in uploaded titles.
export function cleanTitle(s) {
  let t = String(s || '').replace(/_/g, ' ');
  t = t
    .replace(/^\s*(y2mate\.(com|is)|ytmp3\.\w+|savefrom\.net|mp3juices?\.\w+)\s*-\s*/i, '')
    .replace(/\s*[([]\s*(mp3|m4a)[\s_-]*\d*\s*k?(bps)?\s*[)\]]/gi, '')
    .replace(/\.(mp3|wav|m4a|flac)$/i, '')
    .replace(/\b(official\s+)?(lyric(al)?\s+)?(music\s+)?(video|audio)(\s+song)?\b/gi, '')
    .replace(/\s*[|]\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s\-|:]+|[\s\-|:]+$/g, '');
  return t || String(s || 'Untitled').trim() || 'Untitled';
}

// Keep only what the player needs, and skip tracks that can't be streamed for free.
export function slim(t) {
  if (!t || !t.id || t.is_streamable === false || t.stream_conditions) return null;
  const [art, art2] = pics(t.artwork);
  return {
    src: 'audius',
    id: String(t.id),
    title: cleanTitle(t.title),
    artist: String((t.user && t.user.name) || 'Unknown artist'),
    artistId: t.user && t.user.id ? String(t.user.id) : '',
    art,
    art2,
    duration: Number(t.duration) || 0,
    genre: String(t.genre || ''),
    plays: Number(t.play_count) || 0,
    link: t.permalink ? `https://audius.co${t.permalink}` : 'https://audius.co',
  };
}

export function slimUser(u) {
  if (!u || !u.id) return null;
  const [pic, pic2] = pics(u.profile_picture, '480x480');
  return {
    id: String(u.id),
    name: String(u.name || u.handle || 'Artist'),
    handle: String(u.handle || ''),
    pic,
    pic2,
    followers: Number(u.follower_count) || 0,
    tracks: Number(u.track_count) || 0,
    verified: Boolean(u.is_verified),
    link: u.handle ? `https://audius.co/${encodeURIComponent(u.handle)}` : 'https://audius.co',
  };
}

// Rank search results: how well the words match, plus how popular the track is.
const norm = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
export function rank(tracks, query) {
  const q = norm(query);
  const words = q.split(' ').filter(Boolean);
  const score = (t) => {
    const title = norm(t.title);
    const artist = norm(t.artist);
    const both = ` ${title} ${artist} `;
    let s = 0;
    if (title === q || artist === q) s += 60;
    else if (title.startsWith(q + ' ')) s += 40; // starts with the whole word(s)
    if (words.length && words.every((w) => both.includes(` ${w} `))) s += 35; // whole words
    else if (words.length && words.every((w) => both.includes(w))) s += 12; // inside other words
    if (artist.includes(q)) s += 15;
    if (t.duration && t.duration < 45) s -= 15; // snippets and ringtones
    return s + Math.log10(t.plays + 1) * 9;
  };
  return tracks.map((t) => [score(t), t]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}
