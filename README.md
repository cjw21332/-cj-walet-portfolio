# cjwalet.is-a.dev

Portfolio of Charles James "CJ" Walet, web and mobile developer in Quezon City. Eight systems sit on one long counter, each running its real screens. The city outside the window is this account's GitHub history: one tower per day with contributions.

## How it is built

- React 18, TypeScript, Vite and Tailwind CSS. Every page is prerendered to HTML, so it reads without JavaScript.
- The counter is modelled, lit and baked in Blender by script (`scene/`), then drawn with three.js (`src/scene/counter.ts`). It loads after the page is usable and only redraws when something moves.
- Without WebGL, on data saver, or with motion switched off, rendered stills take its place.
- Two Vercel functions in `api/`: the contact form and the contribution calendar.

| Folder | What is in it |
| --- | --- |
| `src/pages` | Home, project page, project list, not found |
| `src/data` | All text and facts. `cases.json` holds each project's parts, decisions and limits, linked to exact commits |
| `src/scene` | The live counter and the contribution city |
| `scene` | Blender source for the counter, and the printed props in `scene/art` |
| `public/shots` | Captured screens per project, with captions in `manifest.json` |

## Develop

```bash
npm install
npm run dev     # http://localhost:5173, without /api
npm run build   # refreshes contributions, type-checks, builds, prerenders 11 pages
npm test        # calendar, city and mailer checks
```

| Command | What it does |
| --- | --- |
| `node scripts/snapshot-contributions.cjs` | Rebuilds `src/data/contributions.json` (GraphQL with `GITHUB_TOKEN`, public mirror without) |
| `node scripts/sync-walkthroughs.cjs` | Checks `public/shots/*/manifest.json`, makes web copies and thumbnails (needs ffmpeg), writes `walkthroughs.json` |

### Changing the counter

Needs Blender 5 and Python with NumPy, OpenCV and Pillow 11.3 or newer. The order matters: `mesh` saves the geometry that every bake then opens.

```bash
blender -b --factory-startup -P scene/counter.py -- mesh public/counter
blender -b --factory-startup -P scene/counter.py -- bake 0,1,2,3,4,5,6,7,8,9 night bakes 2048 96   # then day, then off at 1024
blender -b --factory-startup -P scene/counter.py -- env bakes
python scene/textures.py bakes
```

## Environment variables (Vercel)

| Name | Used by |
| --- | --- |
| `GITHUB_TOKEN` | `/api/github-contributions`, to include private contribution counts |
| `HCAPTCHA_SECRET` | `/api/send-email` |
| `MAILEROO_FROM_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` | `/api/send-email` |
| `PORTFOLIO_LINKEDIN_URL` (optional) | Adds LinkedIn to the emails |
