/**
 * The preload script runs before. It has access to web APIs
 * as well as Electron's renderer process modules and some
 * polyfilled Node.js functions.
 *
 * https://www.electronjs.org/docs/latest/tutorial/sandbox
 */
window.addEventListener('DOMContentLoaded', () => {
  const replaceText = (selector, text) => {
    const element = document.getElementById(selector)
    if (element) element.innerText = text
  }

  for (const type of ['chrome', 'node', 'electron']) {
    replaceText(`${type}-version`, process.versions[type])
  }
})

const { contextBridge, ipcRenderer } = require("electron")

//向渲染进程(vue)暴露一些属性和方法
contextBridge.exposeInMainWorld('versions', {
  // 最小化 / 最小化到系统托盘
  minimize (val) {
    ipcRenderer.send('minimize', val)
  },
  // 窗口最大化
  windowStatus () {
    ipcRenderer.send('windowStatus')
  },
  // 关闭当前窗口
  closeWin () {
    ipcRenderer.send('closeWin')
  },
  // 打开微信bat脚本文件 -- 如果不生效请检查bat脚本文件设置路径是否正确
  wxBat () {
    ipcRenderer.send('wxBat')
  },
  // 窗口闪烁效/图标闪栎
  reveiveMessage () {
    ipcRenderer.send('reveiveMessage')
  },
  // 消息已读
  reveiveMessaged () {
    ipcRenderer.send('reveiveMessaged')
  },
})

// 向渲染进程暴漏 ipcRenderer 方法 - 会导致渲染进程拥有完全访问主进程API的权限
contextBridge.exposeInMainWorld('ipcRenderer', {
  ipcRenderer: ipcRenderer
});