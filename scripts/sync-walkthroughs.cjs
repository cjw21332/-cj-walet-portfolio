// Reads public/shots/<project>/manifest.json, makes web copies and 320px thumbnails (ffmpeg) and writes src/data/walkthroughs.json.
// Run after adding or changing captures: node scripts/sync-walkthroughs.cjs
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const shots = path.join(__dirname, '../public/shots')
const out = {}
for (const slug of fs.readdirSync(shots)) {
  const manifest = path.join(shots, slug, 'manifest.json')
  if (!fs.existsSync(manifest)) continue
  const steps = JSON.parse(fs.readFileSync(manifest, 'utf8'))
  fs.mkdirSync(path.join(shots, slug, 'thumbs'), { recursive: true })
  for (const s of steps) {
    const src = path.join(shots, slug, s.file)
    if (!fs.existsSync(src)) throw new Error(`${slug}: missing ${s.file}`)
    if (!s.title || !s.caption || !s.w || !s.h) throw new Error(`${slug}/${s.file}: needs title, caption, w, h`)
    const web = src.replace(/\.\w+$/, '.webp') // what the pages load; the .jpg stays as the source
    if (!fs.existsSync(web) || fs.statSync(web).mtimeMs < fs.statSync(src).mtimeMs)
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', src, '-c:v', 'libwebp', '-quality', '82', web])
    const thumb = path.join(shots, slug, 'thumbs', s.file.replace(/\.\w+$/, '.jpg'))
    if (!fs.existsSync(thumb) || fs.statSync(thumb).mtimeMs < fs.statSync(src).mtimeMs)
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', src, '-vf', 'scale=320:-2', '-q:v', '5', thumb])
  }
  out[slug] = steps.map(({ file, title, caption, w, h }) => ({ file, title, caption, w, h }))
  console.log(`${slug}: ${steps.length} steps`)
}
fs.writeFileSync(path.join(__dirname, '../src/data/walkthroughs.json'), JSON.stringify(out, null, 2))
