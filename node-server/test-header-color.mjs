// One-off CDP verification for the header color picker feature.
const port = Number(process.argv[2] || 19231)
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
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
      const entry = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) entry.reject(new Error(message.error.message))
      else entry.resolve(message.result)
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

async function evaluate (ws, expression) {
  const result = await call(ws, 'Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.map(d => d.text).join('; '))
  return result.result.value
}

async function main () {
  const ws = await connect()
  const trigger = await evaluate(ws, `!!document.querySelector('.header-color-trigger')`)
  if (!trigger) throw new Error('color trigger button missing')
  console.log('trigger button: ok')

  const initial = await evaluate(ws, `document.querySelector('.header').style.backgroundColor`)
  console.log('initial inline bg:', JSON.stringify(initial))

  await evaluate(ws, `document.querySelector('.header').__vue__.changeHeaderColor('#409EFF')`)
  await sleep(300)
  const applied = await evaluate(ws, `({ bg: document.querySelector('.header').style.backgroundColor, saved: localStorage.getItem('exe-header-color'), state: document.querySelector('.header').__vue__.headerColor })`)
  console.log('after pick:', JSON.stringify(applied))
  if (applied.bg !== 'rgb(64, 158, 255)' || applied.saved !== '#409EFF') throw new Error('apply/persist failed')

  await call(ws, 'Page.enable')
  await call(ws, 'Page.reload')
  await sleep(4000)
  const restored = await evaluate(ws, `({ bg: document.querySelector('.header').style.backgroundColor, state: document.querySelector('.header').__vue__.headerColor })`)
  console.log('after reload:', JSON.stringify(restored))
  if (restored.bg !== 'rgb(64, 158, 255)' || restored.state !== '#409EFF') throw new Error('restore after reload failed')

  await evaluate(ws, `document.querySelector('.header').__vue__.changeHeaderColor('')`)
  await sleep(300)
  const reset = await evaluate(ws, `({ bg: document.querySelector('.header').style.backgroundColor, saved: localStorage.getItem('exe-header-color') })`)
  console.log('after reset:', JSON.stringify(reset))
  if (reset.bg !== '' || reset.saved !== null) throw new Error('reset failed')

  console.log('ALL CHECKS PASSED')
}

main().catch(error => { console.error(error.stack || error); process.exitCode = 1 })
