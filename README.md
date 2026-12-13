# Musicana

> Your own music website. Stream lakhs of free tracks from independent artists, and play your own songs too.

**Live:** https://tunebox-gamma.vercel.app

![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black) ![Audius](https://img.shields.io/badge/music-Audius-7E1BCC)

## Features

- Now-playing stage: a spinning vinyl with the song's cover, and the whole app glows in that song's colour
- Mood tiles (Lo-fi study, Workout, Rainy day…), a trending shelf, and the chart by genre and week, month or all time
- Smart search over a million songs from [Audius](https://audius.co): ranked by match and popularity, junk like "y2mate.com" stripped from titles, a top result, and matching artists
- Artist pages with their most played songs
- Up next queue, recent searches, and a `/` shortcut to jump to search
- Player bar: play, pause, next, previous, seek, volume, shuffle, repeat
- Liked songs, saved in your browser
- **Your songs**: drop in your own MP3s; they stay saved in your browser
- Works on phone and desktop, light and dark mode, space bar to play or pause
- Lock-screen and headphone controls through the Media Session API

## How the music gets in

```
Visitor -> your site -> /api/tracks (Vercel function) -> Audius API
                                                         | song list
Visitor's browser <- /api/stream?id=... -> redirect -> Audius audio file
```

Your site stores no songs. Audius hosts the files and the artists' rights. Your API key stays hidden inside the Vercel function.

## Project structure

```
music-web/
├── index.html        # the whole website
├── api/
│   ├── _audius.js    # shared helpers (not an endpoint)
│   ├── tracks.js     # GET /api/tracks?type=trending|search
│   └── stream.js     # GET /api/stream?id=TRACK_ID
├── songs/            # demo songs that ship with the site
├── songs.json        # list of those demo songs
└── package.json
```

## Deploy (free)

### 1. Get an Audius API key

1. Go to **https://api.audius.co/plans** and create a free API key.
2. Keep the **API Key** and **Bearer Token** it gives you. Don't paste them into `index.html`.

### 2. Put the project on GitHub

```powershell
cd music-web
git init
git add .
git commit -m "Musicana music website"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/music-web.git
git push -u origin main
```

### 3. Import it on Vercel

1. Go to **vercel.com/new**, pick the `music-web` repo, and leave every setting as it is (no framework, no build command).
2. Before deploying, open **Environment Variables** and add:

| Name | Value |
| --- | --- |
| `AUDIUS_BEARER_TOKEN` | the Bearer Token from step 1 |
| `AUDIUS_API_KEY` | the API Key from step 1 |
| `APP_NAME` | your site's name, e.g. `Musicana` |

3. Click **Deploy**. When it finishes, open the link. The "Demo mode" banner should be gone and trending music should load.

To use the CLI instead: `npm i -g vercel`, then `vercel` inside the folder, then add the same variables with `vercel env add`.

### 4. Test locally (optional)

```powershell
npm i -g vercel
vercel dev
```

Then open http://localhost:3000. Opening `index.html` directly only gives you demo mode, because the `/api` functions need Vercel.

## Make it yours

- **Name:** change `APP_NAME` near the top of the `<script>` in `index.html` and the `<title>`.
- **Colours:** edit the tokens in the first `<style>` block. `--tint` is set per song by the script.
- **Genres:** edit the `GENRES` list in `index.html`.
- **Your own songs for everyone:** copy MP3s into `songs/` and add them to `songs.json`:

```json
{ "title": "My Song", "artist": "Me", "file": "songs/my-song.mp3", "cover": "songs/my-song.jpg" }
```

## If something doesn't work

- **Still in demo mode after deploying:** in Vercel, open your project, then *Logs*, and look at the `/api/tracks` requests. A 401 or 403 means the API key is missing or wrong: check the environment variables, then redeploy.
- **A track won't play:** some Audius tracks are pay-to-unlock and get filtered out, and a rare one may fail. The player skips to the next track automatically.

## Rules to stay free and legal

- Vercel's free Hobby plan is for **personal, non-commercial** sites. No ads or subscriptions unless you upgrade.
- Audius asks that you **always credit the artist**. The player shows the artist name and links to the track on Audius.
- Don't add songs to `songs/` that you don't have the rights to share.

## License

MIT
