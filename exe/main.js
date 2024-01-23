// Modules to control application life and create native browser window
const { app, Menu, BrowserWindow, shell, session, contextBridge, ipcRenderer, Tray } = require('electron')
const path = require('path')
const os = require('os');
const { ipcMain } = require('electron/main')
const { template, docxConfig } = require('./menuConfig');
const { Module } = require('module');
const { execFile } = require('child_process');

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
      preload: path.join(__dirname, 'preload.js')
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
  let tray = null;
  // 设置最小化到系统托盘后的图标
  tray = new Tray(path.join(__dirname, './icon/icon.jpg'));
  // 设置最小化到系统托盘后的小菜单
  const contextMenu = Menu.buildFromTemplate([
    {
      label: '打开应用', click: () => {
        mainWindow.show();
      }
    },
    {
      label: '项目地址', click: () => {
        shell.openExternal('https://gitee.com/kuxiao-smile/exe-demo');
      }
    },
    { type: 'separator' },
    {
      label: '退出', click: () => {
        app.quit();
      }
    }
  ]);
  // 设置最小化到系统托盘后的悬浮名
  tray.setToolTip('我的应用');
  // 将设置的小菜单 加入菜单模板
  tray.setContextMenu(contextMenu);
  createWindow()
  // 系统托盘小图标点击事件
  tray.on('click', () => {
    mainWindow.show(); // 点击系统托盘图标时打开应用程序
  });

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

  // 执行外部脚本处理文件  -- 无需要 - 可注释
  // execFile(path.join(__dirname, '/微信多开.bat').replace(/\\/g, '\\\\'), (error, stdout, stderr) => {
  //   if (error) {
  //     console.error(`执行批处理文件时出错：${error.message}`);
  //     return;
  //   }
  //   console.log('批处理文件执行成功');
  //   console.log('标准输出：', stdout);
  //   console.error('错误输出：', stderr);
  // });
})

// 窗口全部关闭的事件
app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit()
})

// 以下事件来源 preload.js

// 最小化窗口
ipcMain.on('minimize', (ev, val) => {
  // true 最小化 false 最小化到系统托盘
  if (val) {
    mainWindow.minimize();
  } else {
    mainWindow.hide();
  }
})

// 窗口最大化/还原窗口
ipcMain.on('windowStatus', (ev, val) => {
  // 判断当前窗口状态   true 最大化
  if (mainWindow.isMaximized()) {
    mainWindow.restore(); // 还原窗口大小
  } else {
    mainWindow.maximize(); // 最大化窗口
  }
})

// 关闭当前窗口
ipcMain.on('closeWin', (ev, val) => {
  mainWindow.close();
})

// 监听渲染进程发送的拖拽窗口事件
ipcMain.on('drag-window', (event, { offsetX, offsetY }) => {
  // 获取当前焦点的窗口对象
  const currentWindow = BrowserWindow.getFocusedWindow()
  // 获取当前窗口的位置
  const currentPosition = currentWindow.getPosition()
  const newX = currentPosition[0] + offsetX
  const newY = currentPosition[1] + offsetY
  // 设置窗口的新位置，将窗口移动到新的坐标位置
  currentWindow.setPosition(newX, newY)
})

