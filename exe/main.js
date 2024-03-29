// Modules to control application life and create native browser window
const { app, Menu, BrowserWindow } = require('electron')
const path = require('path')
const os = require('os');
const { template } = require('./menuConfig');
const { autoUpdateApp } = require('./auto-update')

// 外置窗口配置模块 --
let mainWindow
function createWindow () {
  // 创建窗口
  mainWindow = new BrowserWindow({
    width: 1200, // 窗口宽度
    height: 600, // 窗口高度
    // minWidth: 800, // 窗口的最小宽度。
    // minHeight:600, // 窗口的最小高度。
    // maxWidth:800, // 窗口的最大宽度。
    // maxHeight:600, // 窗口的最大高度。
    // x: 0, // 窗口的横坐标（以像素为单位），默认为屏幕的中心。
    // y: 0, // 窗口的纵坐标（以像素为单位），默认为屏幕的中心。
    frame: false, // 指定是否显示窗口的默认菜单项。设置为 true 表示显示，默认为 true。
    transparent: false, // 指定窗口是否透明，默认为 false。
    // backgroundColor: 'pink', // 窗口的背景颜色，可以使用颜色名称、HEX 值或 RGB 值进行设置。
    title: "exe", // 窗口的标题，优先级低于加载文件。
    icon: "./icon/icon.jpg", // 窗口的图标路径。
    show: true, // 指定窗口创建后是否立即显示，默认为 true。
    resizable: true, // 指定窗口是否可以调整大小
    center: true, // 指定窗口是否在屏幕中居中，默认为 true。
    movable: true, // 指定窗口是否可以移动，默认为 true。
    minimizable: true, // 指定窗口是否可以最小化，默认为 true。
    maximizable: true, // 指定窗口是否可以最大化，默认为 true。
    closable: true,//指定窗口是否可以关闭，默认为 true。
    fullscreenable: true, // 指定窗口是否可以进入全屏模式，默认为 true。
    alwaysOnTop: false, // 指定窗口是否始终在其他窗口之上，默认为 false。
    fullscreen: false, // 指定窗口是否可以进入全屏模式，默认为 true -- 会导致最小化/半屏/关闭按钮隐藏。
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    }
  })

  // 创建菜单对象
  const menu = Menu.buildFromTemplate(template);

  // 设置应用程序菜单
  Menu.setApplicationMenu(menu);

  // 加载应用程序
  if (!app.isPackaged) {
    // 读取文件url地址 - 开发用   生产环境 返回true ，否则返回false 
    mainWindow.loadURL('http://localhost:8001')
  } else {
    // 读取本地文件地址 - 打包用
    global.__static = path.join(__dirname, '/vue-dist').replace(/\\/g, '\\\\')
    mainWindow.loadURL(`${global.__static}/index.html`)
  }
}

//此方法将在Electron完成后调用
//初始化，并准备创建浏览器窗口。
//某些API只能在此事件发生后使用。
app.whenReady().then(async () => {
  // 创建窗口
  createWindow()

  // 开发环境测试自动更新使用
  //   if (!app.isPackaged) { 
  //     Object.defineProperty(app, 'isPackaged', { 
  //         get: () => true, 
  //     }); 
  // }

  // 自动更新
  autoUpdateApp(mainWindow)
  // 导出窗口事件
  module.exports = {
    mainWindow
  }
  // 引入事件配置文件
  require('./eventConfig.js');
  app.on('activate', () => {
    //在macOS上，当
    //dock图标被单击，并且没有其他窗口打开。
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })


  // 判断是否生产环境
  // 读取本地浏览器扩展，并添加到控制台  -- 非必要不要使用，会导致浏览器本来装的扩展文件损坏
  // if (!app.isPackaged) { // 开发环境启用 vue-devtools 扩展  /nhdogjmejiglipccpnnnanhbledajbpd/6.5.0_0  / 扩展ID/版本号自行修改
  //   const vueDevToolsPath = path.join(
  //     os.homedir(),
  //     '/AppData/Local/Google/Chrome/User Data/Default/Extensions/nhdogjmejiglipccpnnnanhbledajbpd/6.5.0_0'
  //   )
  //   await session.defaultSession.loadExtension(vueDevToolsPath)
  // }
})

// 窗口全部关闭的事件
app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit()
})


