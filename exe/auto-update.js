const { app, dialog, ipcRenderer, ipcMain } = require('electron')
const path = require('path')
const { autoUpdater } = require('electron-updater')

async function sleep (ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      resolve(true);
      clearTimeout(timer);
    }, ms);
  });
}

let updateValue = null
let downloadProgress = null
const autoUpdateApp = async (mainWindow) => {
  // 等待 3 秒再检查更新，确保窗口准备完成，用户进入系统
  await sleep(3000);
  autoUpdater.disableWebInstaller = false;
  // 这个写成 false，写成 true 时，可能会报没权限更新
  autoUpdater.autoDownload = false;
  //退出时自动安装更新
  autoUpdater.autoInstallOnAppQuit = false
  // 开发环境测试自动更新使用
  // autoUpdater.updateConfigPath = path.join(__dirname, "./dev-update.yml")
  // 每次启动自动更新检查更新版本
  autoUpdater.checkForUpdates();

  autoUpdater.on("error", (error) => {
    console.log(["检查更新失败", error]);
  });
  // 当有可用更新的时候触发。 更新将自动下载。
  autoUpdater.on("update-available", (info) => {
    console.log("检查到有更新，开始下载新版本");
    const { version } = info;
    console.log(`最新版本为： ${version}`);
    updateValue = info
  });
  // 当没有可用更新的时候触发，其实就是啥也不用做
  autoUpdater.on("update-not-available", () => {
    updateValue = null
    console.log("没有可用更新");
  });
  // 下载更新包的进度，可以用于显示下载进度与前端交互等
  autoUpdater.on("download-progress", async (progress) => {
    console.log(progress, 'downloadPercent');
    // console.log(progress);
    // 计算下载百分比
    const downloadPercent = Math.round(progress.percent * 100) / 100;
    // 实时同步下载进度到渲染进程，以便于渲染进程显示下载进度
    downloadProgress = downloadPercent
  });
  // 在更新下载完成的时候触发。
  autoUpdater.on("update-downloaded", (res) => {
    console.log("下载完毕, 提示安装更新", res);
    dialog.showMessageBox({
      type: 'warning',
      title: '更新提示',
      message: '下载完成',
      buttons: ['更新', '取消'],
      cancelId: 1
    }).then(res => {
      if (res.response == 0) {
        // 下载完成之后，关闭所有窗口开始更新
        autoUpdater.quitAndInstall()
      }
    })
  });
}

// 给渲染进程消息进行反馈回调
ipcMain.handle('check-for-updates', async (event, arg) => {
  // 在这里处理检查更新的逻辑
  return updateValue; // 返回更新状态
});

// 反馈更新进度
ipcMain.handle('download-progress', async (event, arg) => {
  // 在这里处理检查更新的逻辑
  return downloadProgress; // 返回更新状态
});

// 检查更新
const checkForUpdates = () => {
  autoUpdater.checkForUpdates();
}

// 用户确定是否下载更新
const downloadUpdate = () => {
  autoUpdater.downloadUpdate();
}

module.exports = {
  autoUpdateApp,
  checkForUpdates,
  downloadUpdate,
};