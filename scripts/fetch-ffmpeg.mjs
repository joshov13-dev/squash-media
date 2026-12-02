// Downloads ffmpeg + ffprobe into binaries/<platform>.
//
//   node scripts/fetch-ffmpeg.mjs          -> Windows x64 (for packaging)
//   node scripts/fetch-ffmpeg.mjs linux    -> Linux x64 (development and the Linux packages)
//   node scripts/fetch-ffmpeg.mjs mac-arm64 / mac-x64 -> macOS (Apple silicon / Intel)
//
// Windows uses the "shared" build: ffmpeg.exe and ffprobe.exe are tiny and
// load the same set of DLLs, so the pair is about 190 MB instead of the
// 330 MB two static executables would take.
//
// Every download is pinned to one exact build and checked against its SHA-256,
// so the binary we ship is always the one whose source we point to (GPL-3.0
// section 6). FFMPEG_MIRROR=<base url> adds a mirror holding the same files
// under the same names, tried after the original. FFMPEG_URL=<url> overrides
// the download entirely and skips the hash check (for local experiments only;
// never ship a build made that way).
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import { dirname, join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const target = process.argv[2] ?? 'win'
const GPL_TEXT = join(root, 'build', 'licenses', 'GPL-3.0.txt')

// BtbN keeps the last day of each month's build for good, while the daily
// builds in between are deleted after about two weeks, so pin a month-end tag.
// To bump: pick a newer "autobuild-YYYY-MM-<last day>" release, copy the file
// names and the sha256 digests GitHub shows for them, and re-run the tests.
const BTBN_TAG = 'autobuild-2026-10-31-12-59'
const BTBN = `https://github.com/BtbN/FFmpeg-Builds/releases/download/${BTBN_TAG}`
const BTBN_VERSION = 'n8.1.3-27-g8dca1586f4'
const BTBN_SOURCE = [
  `FFmpeg ${BTBN_VERSION}: https://github.com/FFmpeg/FFmpeg/commit/${BTBN_VERSION.split('-g').pop()}`,
  `Built by BtbN/FFmpeg-Builds at tag ${BTBN_TAG}: https://github.com/BtbN/FFmpeg-Builds/tree/${BTBN_TAG}`,
  'The build scripts at that tag name the exact source version of every library compiled into this build.',
].join('\n')

const SOURCES = {
  win: {
    dir: 'win',
    exe: '.exe',
    libraries: /\.dll$/i,
    files: [{ name: `ffmpeg-${BTBN_VERSION}-win64-gpl-shared-8.1.zip`, sha256: '3adc00b67118a8c4bdd6624a000e139df283b1eeb8b126fcec4849bd5b778dd4' }],
    origin: BTBN,
    sourceInfo: BTBN_SOURCE,
  },
  // Static on Linux: a shared build would need its lib folder kept alongside.
  linux: {
    dir: 'linux',
    exe: '',
    libraries: null,
    files: [{ name: `ffmpeg-${BTBN_VERSION}-linux64-gpl-8.1.tar.xz`, sha256: '41e9c565594c390622cf968d82fa4135d9e9a11d06c1515644288cbc844e3380' }],
    origin: BTBN,
    sourceInfo: BTBN_SOURCE,
  },
}

// Martin Riedl's static macOS builds come as one zip per program. Pinned to
// a specific release (8.1.2, the same line as the Windows/Linux build above)
// rather than his rolling "latest" redirect: the newer 9.0.x builds this
// site currently serves as "latest" have a real bug where a video's
// recording date (creation_time) never makes it into MP4 output, no matter
// how it's set on the FFmpeg command line. Check
// https://ffmpeg.martin-riedl.de/info/history/macos/<arch>/release before
// bumping this, and re-run tests/video.test.ts's real-encode tests first.
const RIEDL = 'https://ffmpeg.martin-riedl.de/download/macos'
const RIEDL_BUILDS = {
  'mac-arm64': {
    arch: 'arm64',
    build: '1783011502_8.1.2',
    sha256: {
      ffmpeg: 'ef1aa60006c7b77ce170c1608c08d8e4ba1c30c5746f2ac986ded932d0ac2c3c',
      ffprobe: 'c39787f4af7a3932502d2d48db6f6feaaa836b48a73ef78c32cc3285df61dfaf',
    },
  },
  'mac-x64': {
    arch: 'amd64',
    build: '1783018342_8.1.2',
    sha256: {
      ffmpeg: 'a52ef43883f44c219766d4b3bdde4e635b35465d0b704c01c3a0566b59775df9',
      ffprobe: '5408ca588c8c72b0dde3afe676d0a7acf25ef97e55ae6eba5c7bede1cda42695',
    },
  },
}
for (const [name, { arch, build, sha256 }] of Object.entries(RIEDL_BUILDS)) {
  SOURCES[name] = {
    dir: name,
    exe: '',
    libraries: null,
    origin: `${RIEDL}/${arch}/${build}`,
    // The two programs come as separate zips with the same names on every
    // architecture, so the mirror stores them under target-prefixed names.
    files: ['ffmpeg', 'ffprobe'].map((tool) => ({ name: `${tool}.zip`, mirrorName: `${name}-${tool}.zip`, tool, sha256: sha256[tool] })),
    sourceInfo: [
      `FFmpeg 8.1.2 static build for macOS (${arch}) by Martin Riedl, build ${build}.`,
      `Build details, including its configuration and the source of every library in it: https://ffmpeg.martin-riedl.de/info/detail/macos/${arch}/${build}`,
      'FFmpeg source for 8.1.2: https://ffmpeg.org/releases/ffmpeg-8.1.2.tar.xz',
    ].join('\n'),
  }
}

const source = SOURCES[target]
if (!source) {
  console.error(`Unknown target "${target}". Use win, linux, mac-arm64 or mac-x64.`)
  process.exit(1)
}

const outDir = join(root, 'binaries', source.dir)
const work = mkdtempSync(join(os.tmpdir(), 'squashmedia-ffmpeg-'))

function run(cmd, args) {
  execFileSync(cmd, args, { stdio: 'inherit' })
}

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

function download(url, dest) {
  // curl ships with Windows 10+, macOS and every CI image, and honours proxies.
  run('curl', ['-L', '--fail', '--retry', '3', '--silent', '--show-error', '-o', dest, url])
}

/** Fetch one pinned file from the original host, then the mirror, and check its hash. */
function fetchPinned(file) {
  const dest = join(work, file.mirrorName ?? file.name)
  if (process.env.FFMPEG_URL) {
    console.warn('FFMPEG_URL is set: downloading it without a hash check. Do not ship this build.')
    download(process.env.FFMPEG_URL, dest)
    return dest
  }
  const mirror = process.env.FFMPEG_MIRROR?.replace(/\/+$/, '')
  const urls = [`${source.origin}/${file.name}`, ...(mirror ? [`${mirror}/${file.mirrorName ?? file.name}`] : [])]
  for (const url of urls) {
    try {
      console.log(`Downloading ${url}`)
      download(url, dest)
    } catch {
      console.warn('  failed, trying the next source')
      continue
    }
    const actual = sha256(dest)
    if (actual === file.sha256) return dest
    console.warn(`  SHA-256 mismatch (expected ${file.sha256}, got ${actual}); ignoring this copy`)
    rmSync(dest, { force: true })
  }
  throw new Error(
    `Could not download a verified copy of ${file.name}. If the pinned build has been removed, set FFMPEG_MIRROR to a mirror holding the same file, or bump the pin in scripts/fetch-ffmpeg.mjs.`,
  )
}

function extract(archive, dest) {
  mkdirSync(dest, { recursive: true })
  if (archive.endsWith('.tar.xz')) return run('tar', ['-xJf', archive, '-C', dest])
  if (process.platform === 'win32') return run('tar', ['-xf', archive, '-C', dest])
  try {
    run('unzip', ['-q', archive, '-d', dest])
  } catch {
    run('python3', ['-m', 'zipfile', '-e', archive, dest])
  }
}

function find(dir, name) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry)
    if (statSync(p).isDirectory()) {
      const hit = find(p, name)
      if (hit) return hit
    } else if (entry === name) {
      return p
    }
  }
  return null
}

/** The full GPL text and where the exact source lives, shipped next to the binaries. */
function writeLicenceFiles() {
  copyFileSync(GPL_TEXT, join(outDir, 'FFMPEG-LICENSE.txt'))
  const hostMatches =
    (target === 'win' && process.platform === 'win32') ||
    (target === 'linux' && process.platform === 'linux') ||
    (target === `mac-${process.arch === 'arm64' ? 'arm64' : 'x64'}` && process.platform === 'darwin')
  let buildInfo = ''
  if (hostMatches) {
    buildInfo = execFileSync(join(outDir, 'ffmpeg' + source.exe), ['-hide_banner', '-version'])
      .toString()
      .trim()
    console.log(buildInfo.split('\n')[0])
  }
  const text = [
    'FFmpeg in SquashMedia',
    '=====================',
    '',
    'SquashMedia runs FFmpeg (https://ffmpeg.org) as a separate program to read and write videos and HEIC photos.',
    'This copy of FFmpeg is licensed under the GNU General Public License, version 3 (see FFMPEG-LICENSE.txt).',
    'It includes other GPL and LGPL libraries, listed in the configuration below where available.',
    'SquashMedia itself is MIT licensed and does not link to FFmpeg.',
    '',
    'Where to get the source code',
    '----------------------------',
    source.sourceInfo,
    '',
    'Written offer',
    '-------------',
    'For at least three years from the date you received this copy, anyone may ask for the complete',
    'corresponding source code of the FFmpeg build shipped with SquashMedia, including the libraries built',
    'into it, by opening an issue at https://github.com/joshov13-dev/squash-media/issues. It will be provided',
    'for no more than the cost of making it available.',
    ...(buildInfo ? ['', 'Build configuration', '-------------------', buildInfo] : []),
    '',
  ].join('\n')
  writeFileSync(join(outDir, 'FFMPEG-SOURCE.txt'), text)
}

try {
  // Start clean so files from an older build never mix with new ones.
  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(outDir, { recursive: true })

  if (source.files.length > 1 || source.files[0].tool) {
    for (const file of source.files) {
      const zip = fetchPinned(file)
      extract(zip, join(work, file.tool))
      const found = find(join(work, file.tool), file.tool)
      if (!found) throw new Error(`${file.tool} not found in ${file.name}`)
      copyFileSync(found, join(outDir, file.tool))
      chmodSync(join(outDir, file.tool), 0o755)
    }
  } else {
    const archive = fetchPinned(source.files[0])
    const unpacked = join(work, 'unpacked')
    extract(archive, unpacked)
    for (const tool of ['ffmpeg', 'ffprobe']) {
      const file = find(unpacked, tool + source.exe)
      if (!file) throw new Error(`${tool}${source.exe} not found in the archive`)
      const dest = join(outDir, tool + source.exe)
      copyFileSync(file, dest)
      if (!source.exe) chmodSync(dest, 0o755)
    }
    if (source.libraries) {
      const binDir = dirname(find(unpacked, 'ffmpeg' + source.exe))
      for (const entry of readdirSync(binDir)) {
        if (source.libraries.test(entry)) copyFileSync(join(binDir, entry), join(outDir, entry))
      }
    }
  }
  writeLicenceFiles()
  console.log(`ffmpeg and ffprobe are in ${outDir}`)
} finally {
  if (existsSync(work)) rmSync(work, { recursive: true, force: true })
}
