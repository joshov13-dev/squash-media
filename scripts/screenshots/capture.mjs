// Screenshots of the real app, taken with no window on screen and no sound
// (SQUASHMEDIA_HEADLESS=1), over the DevTools protocol. Never touches the
// screen, so it is safe to run while someone is using the computer.
//
//   npm run dist:dir
//   node scripts/screenshots/make-samples.mjs <samples>
//   node scripts/screenshots/capture.mjs <SquashMedia.exe> <samples> <out folder> [light|dark ...]
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const [exe, samples, outDir, ...themeArgs] = process.argv.slice(2)
const themes = themeArgs.length ? themeArgs : ['light', 'dark']
const out = resolve(outDir ?? 'shots')
mkdirSync(out, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let port = 9400

async function launch({ args = [], accepted = true }) {
  const data = mkdtempSync(join(tmpdir(), 'sqm-shot-'))
  if (accepted) writeFileSync(join(data, 'terms.json'), JSON.stringify({ version: 1, acceptedAt: Date.now() }))
  const p = ++port
  const child = spawn(exe, [`--remote-debugging-port=${p}`, `--user-data-dir=${data}`, ...args], {
    env: { ...process.env, SQUASHMEDIA_HEADLESS: '1', SQUASHMEDIA_USER_DATA: data },
    stdio: 'ignore',
  })
  let target
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(500)
    try {
      target = (await (await fetch(`http://127.0.0.1:${p}/json/list`)).json()).find((t) => t.type === 'page')
    } catch {}
  }
  if (!target) throw new Error('the app did not start')
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((r) => (ws.onopen = r))
  let id = 0
  const waiting = new Map()
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data)
    waiting.get(msg.id)?.(msg)
  }
  // Every call gives up after 30 s, so a stuck step can never hang the run.
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const n = ++id
      const timer = setTimeout(() => rej(new Error(`timed out: ${method}`)), 30_000)
      waiting.set(n, (msg) => {
        clearTimeout(timer)
        res(msg)
      })
      ws.send(JSON.stringify({ id: n, method, params }))
    })
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value
  const close = () => {
    ws.close()
    child.kill()
    setTimeout(() => rmSync(data, { recursive: true, force: true }), 2000)
  }
  return { send, evaluate, close }
}

async function prepare(app, theme) {
  await app.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
  await app.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] })
  await sleep(1500)
}

async function shot(app, name) {
  await sleep(400)
  let r
  for (let tries = 0; tries < 3 && !r?.result?.data; tries++) r = await app.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }).catch(() => undefined)
  if (!r?.result?.data) throw new Error(`no screenshot for ${name}: ${JSON.stringify(r?.error ?? r)}`)
  writeFileSync(join(out, `${name}.png`), Buffer.from(r.result.data, 'base64'))
  console.log(`  ${name}.png`)
}

const click = (app, text, selector = 'button') =>
  app.evaluate(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find((b) => b.textContent.trim().startsWith(${JSON.stringify(text)})); el?.click(); return !!el })()`)

async function waitFor(app, expression, ms = 60_000) {
  const end = Date.now() + ms
  while (Date.now() < end) {
    if (await app.evaluate(expression)) return true
    await sleep(500)
  }
  return false
}

for (const theme of themes) {
  console.log(theme)
  let app = await launch({ accepted: false })
  await prepare(app, theme)
  await shot(app, `${theme}-welcome`)
  app.close()

  app = await launch({})
  await prepare(app, theme)
  await shot(app, `${theme}-empty`)
  app.close()

  app = await launch({ args: [samples] })
  await prepare(app, theme)
  await waitFor(app, `document.querySelectorAll('[role=listitem]').length >= 8 || (document.querySelectorAll('[role=listitem]').length >= 7 && !document.body.innerText.includes('reading more'))`)
  await sleep(1500)
  await shot(app, `${theme}-ready`)
  await app.evaluate(`document.querySelectorAll('[role=listitem]')[3]?.click()`)
  await sleep(2500)
  await shot(app, `${theme}-compare`)
  await click(app, 'Fine-tune')
  await sleep(600)
  await shot(app, `${theme}-finetune`)
  await app.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await sleep(400)
  await click(app, 'Compress')
  await sleep(600)
  await sleep(300)
  await shot(app, `${theme}-compressing`)
  await waitFor(app, `!!document.querySelector('[role=status]')`, 120_000)
  await sleep(800)
  await shot(app, `${theme}-done`)
  await click(app, 'Failed')
  await sleep(500)
  await shot(app, `${theme}-error`)
  await app.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await click(app, 'Settings')
  await sleep(700)
  await shot(app, `${theme}-settings`)
  app.close()

  // A size-limited goal, so the tag shows whether each file fits.
  app = await launch({ args: [samples] })
  await prepare(app, theme)
  await waitFor(app, `document.querySelectorAll('[role=listitem]').length >= 7 && !document.body.innerText.includes('reading more')`)
  await app.evaluate(`document.querySelector('[aria-label^="Discord"]')?.click()`)
  await sleep(500)
  await click(app, 'Compress')
  await waitFor(app, `!!document.querySelector('[role=status]')`, 180_000)
  await sleep(800)
  await shot(app, `${theme}-discord`)
  app.close()
}
process.exit(0)
