# Кодові імена

Codenames in Ukrainian for a TV browser. The TV shows 25 words, each captain sees the
colors on a phone, and the cards are opened with the TV remote.

## How to play

1. Open the site on the TV. It shows two QR codes, one per captain.
2. Each captain scans their own code. The links keep working for all following games.
3. The captain says a clue and a number out loud. The team picks a word with the arrows,
   and presses OK to open it. Each result has its own sound.
4. Own color: the team continues. Neutral or the other team's color: the turn passes.
   Black: the team loses at once.
5. "Завершити хід" passes the turn without a mistake.

## Development

```bash
npm install
npm run dev
npm test
```

Add or remove words in `lib/words.ts`.

Listen to all sounds at `/sounds`, and choose the ones for the game in `CHOSEN` in `lib/sounds.ts`.

## Deployment

Needs Node.js 20.9 or newer.

```bash
npm ci
npm run build
pm2 start npm --name codenames -- start -- -H 127.0.0.1 -p 3000
```

Run **one** process only (no pm2 cluster mode): games live in its memory. They are also
saved to `data/rooms.json`, so a restart does not lose them.

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
}
```

## Old TV browsers

The build targets Chromium 56+ (see `browserslist` in `package.json`). Missing browser
APIs are added in `lib/polyfills.ts`, and `styles/globals.css` avoids newer CSS.
