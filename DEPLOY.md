# Putting Bodyweight Ladder online

The web version is static files on Cloudflare Workers: no server code, database, account or secrets. Progress saves in each person's browser. The old VPS copy is gone.

## Build and check

```bash
npm ci
npm run test:web    # builds dist/, then checks it in Chromium and WebKit at phone and computer sizes
```

`scripts/build-web.cjs` makes `dist/`, the only folder that goes public. It adds what only the website needs, from `web/`:

| File | What it does |
|---|---|
| `web/sw.js` | Opens the app and its pictures with no signal after the first visit |
| `web/web-app.js`, `web/web-app.css` | Privacy and Support links, and the iPhone "Add to Home Screen" tip |
| `web/_headers` | Caching and basic security headers |

The phone apps are packaged separately (`npm run mobile:prepare`) and don't include these.

## Put it live

Only with the owner's go-ahead. `wrangler.jsonc` holds the Worker name and the `bodyweight.ashbi.ca` address.

```bash
npx wrangler deploy
```

The old address, `ladder.ashbi.ca`, was retired on purpose in November 2026 and still shows its own notice. Leave it alone. If Cloudflare says an address already has a DNS record, check what is on it before changing anything.

Then check that these load: `/`, `/privacy.html`, `/support.html`, `/img/icon.webp`, `/manifest.webmanifest`.

## Undo

```bash
npx wrangler rollback
```

People who already opened the app keep a saved copy on their device and get the restored version on their next visit.
