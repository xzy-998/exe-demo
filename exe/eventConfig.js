const { Menu, BrowserWindow, Tray } = require('electron')
const { mainWindow } = require('./main')
const { ipcMain } = require('electron/main')
const path = require('path')
const { execFile } = require('child_process');

let winType = false; // true 最小化/ false 最小化到系统托盘
let tray = null; // 最小化到系统托盘
let iconInterval = null; // 图标闪动定时器
let iconSwitch = false // 控制图标闪动切换状态
// 以下事件来源 preload.js

// 最小化窗口
ipcMain.on('minimize', (ev, val) => {
  winType = val
  // true 最小化 false 最小化到系统托盘
  if (val) {
    mainWindow.minimize();
  } else {
    mainWindow.hide();
    // 缩小到系统托盘中
    // 设置最小化到系统托盘后的图标
    tray = new Tray(path.join(__dirname, './icon/icon.jpg'));

    // 设置最小化到系统托盘后的小菜单
    const contextMenu = Menu.buildFromTemplate([
      {
        label: '打开应用', click: () => {
          tray.setImage(path.join(__dirname, './icon/icon.jpg'));
          clearInterval(iconInterval)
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
    // 系统托盘小图标点击事件
    tray.on('click', () => {
      tray.setImage(path.join(__dirname, './icon/icon.jpg'));
      clearInterval(iconInterval)
      mainWindow.show(); // 点击系统托盘图标时打开应用程序
    });
    // 将设置的小菜单 加入菜单模板
    tray.setContextMenu(contextMenu);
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

// 关闭当前窗口
ipcMain.on('wxBat', (ev, val) => {
  // 执行外部脚本处理文件  -- 无需要 - 可注释
  execFile(path.join(__dirname, '/微信多开.bat').replace(/\\/g, '\\\\'), (error, stdout, stderr) => {
    if (error) {
      console.error(`执行批处理文件时出错：${error.message}`);
      return;
    }
    console.log('批处理文件执行成功');
    console.log('标准输出：', stdout);
    console.error('错误输出：', stderr);
  });
})

// 窗口闪烁/图标闪栎
ipcMain.on('reveiveMessage', (ev, val) => {
  if (winType !== null && winType) { // 最小化窗口闪栎
    mainWindow.flashFrame(true);
  } else if (winType !== null && !winType) { // 最小化到系统托盘闪栎
    iconInterval = setInterval(() => {
      if (iconSwitch) {
        tray.setImage(path.join(__dirname, './icon/icon.jpg'));
      } else {
        tray.setImage(path.join(__dirname, './icon/xxx.png'));
      }
      iconSwitch = !iconSwitch;
    }, 300);
  }
})