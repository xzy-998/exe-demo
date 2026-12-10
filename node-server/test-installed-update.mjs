// One-off end-to-end timing driver for the isolated installed Windows app.
const port = Number(process.argv[2] || 19222)
const installRoot = process.argv[3] || 'C:/Users/xuzhiyong/exe-green-test/exe-dist'
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const targetVersion = process.argv[4] || '1.0.3'
let sequence = 0
const pending = new Map()

async function connect () {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const page = targets.find(target => target.type === 'page')
  if (!page) throw new Error('No app page available over CDP')
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
  ws.onmessage = event => {
    const message = JSON.parse(event.data)
    if (message.id && pending.has(message.id)) {
      pending.get(message.id).resolve(message.result)
      pending.delete(message.id)
    }
  }
  return ws
}

function call (ws, method, params = {}) {
  const id = ++sequence
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params }))
  })
}

async function evaluate (ws, expression, awaitPromise = true) {
  const result = await call(ws, 'Runtime.evaluate', { expression, awaitPromise, returnByValue: true })
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text)
  return result.result.value
}

async function readInstalledVersion () {
  try {
    const asar = require('../exe/node_modules/@electron/asar')
    const packageJson = asar.extractFile(`${installRoot}/resources/app.asar`, 'package.json')
    return JSON.parse(packageJson.toString()).version
  } catch { return null }
}

async function main () {
  const startedAt = Date.now()
  const ws = await connect()
  const initial = await evaluate(ws, 'window.electronApi.getUpdateStatus()')
  console.log(`initial: version=${initial.currentVersion}, phase=${initial.phase}, available=${initial.updateVersion}`)
  if (initial.currentVersion !== '1.0.2' || initial.updateVersion !== targetVersion) throw new Error('Unexpected current/target versions')

  const downloadStarted = Date.now()
  if (initial.phase === 'available') {
    await evaluate(ws, 'window.electronApi.requestUpdateDownload()', false)
  }
  let status
  for (let i = 0; i < 240; i++) {
    await sleep(1000)
    status = await evaluate(ws, 'window.electronApi.getUpdateStatus()')
    if (status.phase === 'downloaded') break
    if (status.phase === 'error') throw new Error(`download error: ${JSON.stringify(status.error)}`)
    if (i % 5 === 4) console.log(`download: phase=${status.phase}, progress=${status.progress?.percent ?? '-'}%, elapsed=${Math.round((Date.now()-downloadStarted)/1000)}s`)
  }
  if (status.phase !== 'downloaded') throw new Error(`download did not finish; final phase=${status.phase}`)
  console.log(`download complete: ${((Date.now()-downloadStarted)/1000).toFixed(1)}s`)

  const installStarted = Date.now()
  await evaluate(ws, 'window.electronApi.requestUpdateInstall()')
  ws.close()
  console.log('silent install requested')
  for (let i = 0; i < 180; i++) {
    await sleep(1000)
    const version = await readInstalledVersion()
    if (version === targetVersion) {
      console.log(`installed version=${version}; install phase ${((Date.now()-installStarted)/1000).toFixed(1)}s; total ${((Date.now()-startedAt)/1000).toFixed(1)}s`)
      return
    }
    if (i % 5 === 4) console.log(`install: current=${version ?? 'updating'}, elapsed=${Math.round((Date.now()-installStarted)/1000)}s`)
  }
  throw new Error(`${targetVersion} not present after 180s; current=${await readInstalledVersion()}`)
}

main().catch(error => { console.error(error.stack || error); process.exitCode = 1 })
