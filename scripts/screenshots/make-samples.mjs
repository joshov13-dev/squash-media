// Sample photos and videos for screenshots: synthetic scenes, safe to publish.
//   node scripts/screenshots/make-samples.mjs <folder>
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import sharp from 'sharp'

const out = resolve(process.argv[2] ?? 'samples')
mkdirSync(out, { recursive: true })
const ffmpeg = join(
  resolve(import.meta.dirname, '../..'),
  'binaries',
  process.platform === 'win32' ? 'win' : 'linux',
  process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg',
)

// Layered hills under a sky: big enough files that compression has something to do.
function landscape(w, h, sky, hills) {
  const layers = hills
    .map((c, i) => {
      const y = h * (0.45 + i * 0.12)
      const amp = h * (0.08 - i * 0.012)
      let d = `M0 ${h} L0 ${y}`
      for (let x = 0; x <= w; x += w / 24)
        d += ` Q${x + w / 48} ${y - amp * Math.sin((x / w) * Math.PI * (2 + i))} ${x + w / 24} ${y + amp * 0.3 * Math.cos(x / 97)}`
      return `<path d="${d} L${w} ${h} Z" fill="${c}"/>`
    })
    .join('')
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient><filter id="n"><feTurbulence baseFrequency="0.9" numOctaves="2"/><feColorMatrix values="0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0.06 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs><rect width="100%" height="100%" fill="url(#s)"/><circle cx="${w * 0.7}" cy="${h * 0.3}" r="${h * 0.08}" fill="#fff8e0" opacity="0.8"/>${layers}<rect width="100%" height="100%" filter="url(#n)"/></svg>`,
  )
}

const photos = [
  ['lake-at-dawn.jpg', 4000, 3000, ['#f6c9a0', '#fbe6cf'], ['#9a6f7d', '#6f4f63', '#4a3346'], 'jpeg'],
  ['ridge-walk.jpg', 4000, 3000, ['#a9cfe0', '#e6f1f2'], ['#7da38f', '#557c69', '#33574a'], 'jpeg'],
  ['harbour-evening.png', 2400, 1600, ['#6e7fb3', '#f2b38a'], ['#3f4d7a', '#2c375c', '#1c2340'], 'png'],
  ['valley-panorama.png', 3600, 1600, ['#cfe3c4', '#f4f6e8'], ['#97b98a', '#6e9563', '#4c6f44'], 'png'],
  ['old-scan.tif', 2400, 1600, ['#e9dcc0', '#f6efe0'], ['#bfa77f', '#9c845c', '#7a6340'], 'tiff'],
]
for (const [name, w, h, sky, hills, fmt] of photos) {
  let img = sharp(landscape(w, h, sky, hills))
  img = fmt === 'jpeg' ? img.jpeg({ quality: 97 }) : fmt === 'png' ? img.png({ compressionLevel: 1 }) : img.tiff({ compression: 'none' })
  await img.toFile(join(out, name))
}

for (const [name, src] of [
  ['drone-over-the-ridge.mp4', 'testsrc2=size=1920x1080:rate=30'],
  ['harbour-clip.mov', 'gradients=size=1280x720:rate=30:speed=0.02'],
]) {
  // Long enough that a screenshot can catch it mid-run.
  execFileSync(ffmpeg, [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'lavfi',
    '-i',
    `${src}:duration=40`,
    '-c:v',
    'libx264',
    '-crf',
    '12',
    '-pix_fmt',
    'yuv420p',
    join(out, name),
  ])
}

// A download cut short: it opens, then fails part-way, to show a failure.
const whole = readFileSync(join(out, 'lake-at-dawn.jpg'))
writeFileSync(join(out, 'broken-download.jpg'), whole.subarray(0, Math.floor(whole.length * 0.3)))
console.log(`samples in ${out}`)
