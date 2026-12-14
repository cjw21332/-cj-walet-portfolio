# CJ Walet Portfolio

Personal portfolio of Charles James “CJ” J. Walet, BSIT student at Quezon City University: web and mobile systems, internship experience, GitHub activity, credentials and contact.

Live: https://charlesjameswalet-portfolio.vercel.app

## Stack

- React 18, TypeScript, Vite, Tailwind CSS
- three.js via @react-three/fiber and drei (hero contribution skyline, lazy-loaded)
- framer-motion (navigation indicator, mobile menu)
- Vercel serverless functions in `api/` (CommonJS, see `api/package.json`)

## Sections

- **Work**: eight projects in order of first commit, each with a captioned screen walkthrough (`public/shots/<project>/manifest.json`)
- **Experience**: Concentrix internship
- **GitHub**: contribution calendar with a year selector, a replica of the github.com profile graph
- **Skills**, **Credentials** (certificate PDF viewer), **Education**, **Contact** (hCaptcha + email)

## Develop

```bash
npm install
npm run dev     # http://localhost:5173 (Vite does not serve /api; the GitHub graph falls back to the bundled snapshot)
npm run build   # refreshes src/data/contributions.json first (prebuild), then type-checks and builds
```

Use `vercel dev` to run the `/api` functions locally.

| Command | What it does |
| --- | --- |
| `node scripts/snapshot-contributions.cjs` | Rebuilds `src/data/contributions.json` through `api/github-contributions.js` (GraphQL with `GITHUB_TOKEN`, public mirror without) |
| `node scripts/sync-walkthroughs.cjs` | Validates `public/shots/*/manifest.json`, makes thumbnails (needs ffmpeg) and writes `src/data/walkthroughs.json` |
| `node scripts/calendar.test.ts` | Self-check for the contribution calendar layout |

## Environment variables (Vercel)

| Name | Used by |
| --- | --- |
| `GITHUB_TOKEN` | `/api/github-contributions` (GraphQL; includes private contribution counts) |
| `HCAPTCHA_SECRET` | `/api/send-email` captcha check |
| `MAILEROO_FROM_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` | `/api/send-email` |
| `PORTFOLIO_LINKEDIN_URL` (optional) | email templates |

## API

- `GET /api/github-contributions?year=2025` returns `{ username, years, year, total, days: [[date, count, level], …] }`. Omit `year` for the last 12 months.
- `POST /api/send-email` with `{ name, email, message, captchaToken }`
