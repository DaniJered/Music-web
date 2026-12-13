// Shared helpers for talking to the Audius API.
// Your keys live in Vercel environment variables, never in the browser.
export const BASE = 'https://api.audius.co/v1';

export function authParams(extra = {}) {
  const p = new URLSearchParams({ app_name: process.env.APP_NAME || 'Tunebox', ...extra });
  if (process.env.AUDIUS_API_KEY) p.set('api_key', process.env.AUDIUS_API_KEY);
  return p;
}

export function authHeaders() {
  const h = { Accept: 'application/json' };
  if (process.env.AUDIUS_BEARER_TOKEN) h.Authorization = `Bearer ${process.env.AUDIUS_BEARER_TOKEN}`;
  return h;
}

// Keep only what the player needs, and skip tracks that can't be streamed for free.
export function slim(t) {
  if (!t || !t.id || t.is_streamable === false || t.stream_conditions) return null;
  const art = t.artwork || {};
  return {
    src: 'audius',
    id: String(t.id),
    title: String(t.title || 'Untitled'),
    artist: String((t.user && t.user.name) || 'Unknown artist'),
    art: art['480x480'] || art['150x150'] || '',
    duration: Number(t.duration) || 0,
    genre: String(t.genre || ''),
    plays: Number(t.play_count) || 0,
    link: t.permalink ? `https://audius.co${t.permalink}` : 'https://audius.co',
  };
}
