// 全链路更新测试驱动：通过 CDP 连接打包应用的渲染进程，驱动 检查更新→下载→安装。
// 用法: node update-chain-driver.mjs <remoteDebuggingPort> <expectVersion>
const port = process.argv[2] || '19222'
const expectVersion = process.argv[3] || ''

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// 从 CDP HTTP 端点拿到页面 target 并建立 WebSocket 会话。
async function attach () {
  const deadline = Date.now() + 30000
  while (Date.now() < deadline) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
      const page = list.find((t) => t.type === 'page')
      if (page) {
        const ws = new WebSocket(page.webSocketDebuggerUrl)
        await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
        return ws
      }
    } catch {}
    await sleep(1000)
  }
  throw new Error('CDP 连接超时：应用未开启远程调试或页面未就绪')
}

let seq = 0
const pending = new Map()
function call (ws, method, params = {}) {
  const id = ++seq
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params }))
  })
}

// 在页面上下文执行表达式，自动等待 Promise 结果。
async function evaluate (ws, expression) {
  const result = await call(ws, 'Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true
  })
  if (result.exceptionDetails) throw new Error('页面执行出错: ' + JSON.stringify(result.exceptionDetails.exception?.description || result.exceptionDetails.text))
  return result.result.value
}

async function main () {
  const ws = await attach()
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data)
    if (message.id && pending.has(message.id)) {
      pending.get(message.id).resolve(message.result)
      pending.delete(message.id)
    }
  }

  // 等业务页面真正可用（electronApi 已暴露）。
  for (let i = 0; i < 20; i++) {
    const ready = await evaluate(ws, `!!window.electronApi`)
    if (ready) break
    await sleep(1000)
  }

  const current = await evaluate(ws, `window.electronApi.getUpdateStatus()`)
  console.log(`当前版本: ${current.currentVersion}, 阶段: ${current.phase}`)

  // 1. 手动检查更新
  await evaluate(ws, `window.electronApi.requestUpdateCheck()`)
  let status = null
  for (let i = 0; i < 30; i++) {
    await sleep(1000)
    status = await evaluate(ws, `window.electronApi.getUpdateStatus()`)
    if (status.phase === 'available' || status.phase === 'latest' || status.phase === 'error') break
  }
  console.log(`检查结果: 阶段=${status.phase}, 发现版本=${status.updateVersion}, 当前=${status.currentVersion}`)
  if (status.phase !== 'available') throw new Error(`未检测到新版本，阶段=${status.phase}${status.error ? ' 错误=' + JSON.stringify(status.error) : ''}`)
  if (expectVersion && status.updateVersion !== expectVersion) throw new Error(`版本不符: 期望 ${expectVersion}, 实际 ${status.updateVersion}`)

  // 2. 触发下载
  await evaluate(ws, `window.electronApi.requestUpdateDownload()`)
  let downloaded = null
  for (let i = 0; i < 120; i++) {
    await sleep(1000)
    downloaded = await evaluate(ws, `window.electronApi.getUpdateStatus()`)
    if (downloaded.phase === 'downloaded') break
    if (downloaded.phase === 'error') throw new Error('下载失败: ' + JSON.stringify(downloaded.error))
    if (i % 10 === 9) console.log(`下载中: ${downloaded.progress ? downloaded.progress.percent : '?'}%`)
  }
  if (downloaded.phase !== 'downloaded') throw new Error(`下载未完成, 阶段=${downloaded.phase}`)
  console.log(`下载完成: ${downloaded.progress ? downloaded.progress.percent : 100}%`)

  // 3. 触发安装（应用退出 → UAC 提权安装 → 自动重启 1.0.1）
  await evaluate(ws, `window.electronApi.requestUpdateInstall()`)
  console.log('已请求安装，应用将退出并由安装器接管（需要 UAC 授权）')
}

main().then(
  () => process.exit(0),
  (error) => { console.error('驱动失败:', error instanceof Error ? error.message : error); process.exit(1) }
)
