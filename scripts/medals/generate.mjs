// Draws the medals (medal.tsx) into public/medals: a small one for lists, a large one for the
// pop-up, and a PNG for share cards, which can't use WebP. Pictures, because phones are slow to draw this much lighting live.
// Needs Google Chrome, and the internet for the numbers' font. Run after changing a medal: node scripts/medals/generate.mjs
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..')
const tmp = mkdtempSync(path.join(tmpdir(), 'medals-'))
const out = path.join(root, 'public/medals')
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const entry = `import { renderToStaticMarkup as r } from 'react-dom/server'
import { Medal } from './scripts/medals/medal'
import { MEDALS } from './lib/medals'
console.log(JSON.stringify(MEDALS.map((m) => [m.id, r(<Medal id={m.id} />)])))`
execFileSync(path.join(root, 'node_modules/.bin/esbuild'), ['--bundle', '--platform=node', '--jsx=automatic', '--loader=tsx', '--log-level=warning', `--outfile=${tmp}/draw.cjs`], { cwd: root, input: entry, stdio: ['pipe', 'inherit', 'inherit'] })
const medals = JSON.parse(execFileSync('node', [`${tmp}/draw.cjs`], { encoding: 'utf8' }))
writeFileSync(`${tmp}/page.html`, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@700"><style>:root{--font-display:'Instrument Sans'}body{margin:0;background:transparent}svg{display:block;width:100vw;height:100vh;padding:2.5vw;box-sizing:border-box}</style><body style="font-family:'Instrument Sans';font-weight:700">0`)

const port = 9400 + (process.pid % 500)
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${tmp}/profile`, '--allow-file-access-from-files', '--no-first-run', 'about:blank'], { stdio: 'ignore' })
try {
  let info
  for (let i = 0; i < 100 && !info; i++) {
    info = await fetch(`http://127.0.0.1:${port}/json/version`).then((r) => r.json()).catch(() => undefined)
    if (!info) await new Promise((r) => setTimeout(r, 100))
  }
  const ws = new WebSocket(info.webSocketDebuggerUrl)
  await new Promise((r) => (ws.onopen = r))
  const waiting = new Map()
  let n = 0
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (!waiting.has(m.id)) return
    const [ok, fail] = waiting.get(m.id)
    if (m.error) fail(new Error(m.error.message))
    else ok(m.result)
  }
  const call = (method, params = {}, sessionId) => new Promise((ok, fail) => (waiting.set(++n, [ok, fail]), ws.send(JSON.stringify({ id: n, method, params, sessionId }))))
  const { targetId } = await call('Target.createTarget', { url: pathToFileURL(`${tmp}/page.html`).href })
  const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true })
  const run = (expression) => call('Runtime.evaluate', { expression, awaitPromise: true }, sessionId)
  await call('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } }, sessionId)
  await new Promise((r) => setTimeout(r, 500))
  const { result } = await run(`document.fonts.load('700 60px "Instrument Sans"').then((f) => f.length)`)
  if (!result.value) throw new Error('Instrument Sans did not load, so the numbers would be wrong. Are you online?')
  mkdirSync(out, { recursive: true })
  for (const [size, format, name] of [[216, 'webp', (id) => `${id}.webp`], [640, 'webp', (id) => `${id}-large.webp`], [520, 'png', (id) => `${id}-share.png`]]) {
    await call('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false }, sessionId)
    for (const [id, svg] of medals) {
      await run(`document.body.innerHTML=${JSON.stringify(svg)};new Promise((r)=>requestAnimationFrame(()=>requestAnimationFrame(r)))`)
      const { data } = await call('Page.captureScreenshot', { format, ...(format === 'webp' && { quality: 90 }) }, sessionId)
      writeFileSync(path.join(out, name(id)), Buffer.from(data, 'base64'))
    }
  }
  ws.close()
  console.log(`Drew ${medals.length} medals`)
} finally {
  const gone = new Promise((r) => chrome.on('exit', r))
  chrome.kill()
  await gone
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5 })
}
