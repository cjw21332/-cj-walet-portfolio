// Runs after both Vite builds: writes one finished HTML file per page, plus the sitemap.
import fs from 'node:fs'
import path from 'node:path'
import { paths, render } from '../dist-ssr/entry-server.js'

const dist = path.resolve('dist'), shell = fs.readFileSync(path.join(dist, 'index.html'), 'utf8'), manifest = JSON.parse(fs.readFileSync(path.join(dist, '.vite/manifest.json'), 'utf8'))
const source = { home: 'src/pages/Home.tsx', list: 'src/pages/WorkList.tsx', case: 'src/pages/Case.tsx', missing: 'src/pages/NotFound.tsx' }
const files = (key, seen = new Set()) => { if (seen.has(key)) return seen; seen.add(key); (manifest[key].imports ?? []).forEach(k => files(k, seen)); return seen }
for (const p of paths) {
  const { page, head, html } = render(p)
  if (!html.includes('<h1')) throw new Error(`${p}: no heading rendered`)
  const preload = [...files(source[page])].map(k => manifest[k].file).filter(f => f.endsWith('.js') && !shell.includes(f)).map(f => `<link rel="modulepreload" href="/${f}" />`).join('\n    ')
  const out = path.join(dist, p.endsWith('/') ? `${p}index.html` : p); fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, shell.replace('<!--app-head-->', () => `${head}\n    ${preload}`).replace('<!--app-html-->', () => html))
}
const { SITE } = { SITE: /canonical" href="([^"]+?)\/"/.exec(render('/').head)[1] }
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.filter(p => p.endsWith('/')).map(p => `  <url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`)
fs.rmSync(path.join(dist, '.vite'), { recursive: true }); fs.rmSync('dist-ssr', { recursive: true })
console.log(`prerendered ${paths.length} pages`)
