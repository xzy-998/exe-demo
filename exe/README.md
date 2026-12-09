- 一切均已内置好，只想体验，直接去看第4步即可
- electron 相关代码已与 `langchain-next-demo` 仓库 `apps/electron/vue-userList/electron`（代码注入区域）同步：模块化的主进程、启动反馈页、桌面协议加载本地页面、窗口安全校验和全新自动更新。

# 0 文件目录
```javascript
|-- .gitignore
|-- main.js // 主进程：窗口/启动反馈页/托盘/桌面协议/绿色模式数据根
|-- preload.js // 预加载脚本 - 通过 contextBridge 暴露固定接口（window.versions / window.electronApi）
|-- auto-update.js // 自动更新模块：检查/下载/安装、进度推送、本地更新目录
|-- update-config.js // 更新地址解析：读取打包写入的 app-update.yml（JSON/YAML 兼容）
|-- update-channel.js // 更新通道与灰度发布（安装标识 + rollout 百分比）
|-- update-error.js // 更新错误统一转成用户可读的提示
|-- update-feed.js // 本地更新：目录探测、本地 HTTP 更新服务
|-- desktop-security.js // 窗口与 IPC 来源安全校验（可信页面、可信主框架）
|-- desktop-protocol.js // desktop:// 协议：本地静态页面 + /api 反向代理
|-- notification-identity.js // Windows 通知身份（AppUserModelID、通知名称、快捷方式）
|-- after-pack.js // 打包后钩子：写入 Electron Fuse、裁剪非目标平台文件
|-- windows-icon.js / mac-icon.js // ICO / ICNS 校验与多尺寸图标生成
|-- ensure-windows-icon.js / ensure-mac-icon.js // 打包前图标保障命令（npm run ensure:win-icon / ensure:mac-icon）
|-- pack-app.js // 构建入口：按平台调用 electron-builder 并分离输出目录
|-- dev-update.yml // 开发环境联调更新服务的参考配置
|-- electron-builder.json // 自定义安装方式，打包配置文件
|-- package.json / package-lock.json
|-- index.html / renderer.js / styles.css // electron-quick-start 模板原始文件（当前未使用，不进入安装包）
|-- LICENSE.md / README.md
|-- 微信多开.bat // 随安装包放入 resources，由页面"通知"旁按钮触发
|-- vue-userList // Vue2 页面源码（header.vue 与主进程通讯）
|-- vue-dist // 页面构建产物（npm run build2 输出）
|-- icon // icon.ico / icon.icns（缺失或损坏时可自动重新生成）/ icon.jpg / xxx.png
```

# 1 模板来源与启动命令
### 1.1 模板来源
``` javascript
git clone https://github.com/electron/electron-quick-start
```
### 1.2 启动命令
``` javascript
// 先把页面构建到 vue-dist（新窗口加载的就是 vue-dist，不再依赖 dev server）
cd vue-userList
npm run build2
// 回到本目录启动 electron
cd ..
npm run start
```
- 想边改页面边看效果时，仍可在 `vue-userList` 里 `npm run serve`（端口 8001），但 Electron 窗口固定加载 `vue-dist`，需重新 `build2` 后重启 `npm run start`。

# 2 打包
 ### 2.1 一键构建 Windows 安装包（NSIS）
 ``` javascript
 npm run build:win
 // 流程：构建页面 -> 保障 icon.ico -> electron-builder 输出到 exe-dist
 ```
 ### 2.2 构建 macOS DMG（需在 macOS 上执行）
 ``` javascript
 npm run build:mac
 // 流程：构建页面 -> 保障 icon.icns -> electron-builder 输出到 exe-dist-mac
 // 没有 Mac 时：仓库自带 .github/workflows/build-mac.yml，镜像到 GitHub 后手动触发或推 v* 标签，用免费 macOS 节点构建
 ```
 ### 2.3 免安装目录版（绿色目录）
 ``` javascript
 npm run package
 // electron-packager 输出 out-dist，解压即用；配合下方"绿色模式"，整个目录拷走数据也跟着走
 ```
 ##### 注意：每次打包前，把原本的打包文件 `exe-dist` / `exe-dist-mac` 删除再打包，切记！！！
 ### 2.4 打包默认标题栏颜色（可选）
 - **在 exe 的 `package.json` 中配置 `"headerColor": "#409EFF"`（支持 hex / rgb 字面量），打包时 `build:prepare` 会把它注入页面作为标题栏默认底色，构建完成自动还原源码；留空或不合法时使用默认粉色**
 - **应用内的选择只影响当前用户（localStorage 持久化），打包配置影响的是新装用户看到的默认颜色**
 # 3 主目录文件介绍 - 只讲主要文件
  ### 1. electron 有关文件

  ``` javascript
  vue-dist // 渲染程序打包文件（窗口通过 desktop:// 协议加载它）
  exe-dist // Windows NSIS 安装包输出目录
  exe-dist-mac / exe-dist-linux // mac / linux 构建独立输出目录
  main.js // 主进程入口（窗口、启动反馈页、托盘、绿色模式数据根）
  preload.js // 通过 contextBridge 暴露 window.versions 与 window.electronApi
  auto-update.js + update-*.js // 自动更新全家桶（检查/下载/安装/本地更新服务）
  desktop-security.js / desktop-protocol.js // 页面加载安全校验与本地页面协议
  electron-builder.json // 打包配置文件
  pack-app.js / after-pack.js // 构建入口与打包后处理
  ```

  ### 2. Vue 文件 vue-userList

  ``` javascript
  /src/header.vue // 与主进程通讯：窗口控制、消息提醒、更新弹窗（进度条/版本对比/立即安装）
  /src/App.vue // 页面内容就绪后调用 window.versions.notifyRendererReady() 切换启动反馈页
  ```
  # 4 如何把自己的项目加入此框架，并转换成exe ?（牵涉Vue皆可参考vue-userList）
  ### 4.1 将自己Vue项目的 `package.json` 文件中的`scripts`加入自定义打包代码

  ##### 4.1.1 修改打包配置
  ``` javascript
  "build2": "node --openssl-legacy-provider ./node_modules/@vue/cli-service/bin/vue-cli-service.js build --dest ../vue-dist"
  // 新版 Node(17+) 运行旧版 webpack 必须带 --openssl-legacy-provider，指定打包文件生成位置
  ```
  ### 4.2 添加与主进程建立通信文件
  - 1 取出`vue-userList/src/header.vue` 文件
  - 2 在`App.vue`文件引入，并在 mounted 里调用 `window.versions.notifyRendererReady()`（参考现有 App.vue），用于启动反馈页切换
  ### 4.3 替换渲染进程文件，修改主进程文件
  ##### 1 将vue-userList 删除，换成自己的Vue文件
  ##### 2 修改主进程`package.json`文件
 ``` javascript
 "apiOrigin": "http://localhost:8089"
 // 桌面协议会把页面里的 /api 请求反向代理到该地址；留空则不代理
 ```
  # 5 自动更新功能
   ## 5.1 启动自动更新微服务
   - **启动与 exe (本文件) 平级目录的 node-server 文件， node-server 文件内有专门的使用文档，请按文档说明进行配置**
   ## 5.2 打包版的更新地址
   - **electron-builder.json 的 `publish` 会写入安装包内的 `resources/app-update.yml`，应用启动后按该地址检查 `latest.yml` 并下载更新**
   - **也可用环境变量 `ELECTRON_UPDATE_FEED_URL` 临时覆盖更新地址**
   - **版本由 package.json 中的 version 属性控制，只有高于当前版本才提示更新**
   ## 5.3 通过配置，使开发环境支持自动更新
   - **开发环境原则上是不支持自动更新的，可通过以下配置使其支持：**
```javascript
// 1. 把 dev-update.yml 的内容另存为 exe 根目录下的 app-update.yml（启动时优径读取应用内该文件）
provider: generic
updaterCacheDirName: dev-updater // 下载的安装包存放路径
url: "http://localhost:8091/packages/win/" // 自动更新文件存放地址 - 具体请看 node-server 文件文档
```
```javascript
// main.js 解开这段代码的注释，让开发环境伪装成已打包
  if (!app.isPackaged) {
    Object.defineProperty(app, 'isPackaged', {
      get: () => true,
    });
  }
```
- **此时如果本地版本小于自动更新服务存放的版本就会触发自动更新**

  # 6 数据存储位置（双模式 / 绿色软件）
- **安装版启动时自动判定，无需配置：**
  - **绿色模式**：安装目录可写（如用户自选的 `D:\Apps\...`）时，应用数据放在程序旁 `data\`（含更新缓存、页面存储、安装标识），删除文件夹即彻底卸载，整个安装目录拷贝/移动后数据照常使用。
  - **回退模式**：装在 `C:\Program Files\` 等只读位置时，数据自动退回系统用户数据目录 `%APPDATA%\exe-dist\`。
  - 切换到绿色模式后的首次启动会把旧位置数据整体搬迁到 `data\`；跨盘搬迁失败时本次沿用旧位置，不会把数据拆成两份。
  - 开发模式（未打包）不受影响，仍然使用系统用户数据目录。

  # 7 功能添加项

  - **启动反馈页：先显示本地启动页，页面内容就绪后无缝切换到业务页面**
  - **消息提醒：点击铃铛触发窗口闪烁 + 系统通知（Windows 通知显示自定义应用名）**
  - **自动更新全新 UI：header 更新图标红点提示、进度条、版本对比、下载完成后一键安装重启**
  - **微信多开：安装包把 `微信多开.bat` 放入 resources，页面按钮触发执行**
  - **如果想在 electron 主进程使用 localstorage 那么使用这个 npm 包即可 https://www.npmjs.com/package/electron-localstorage**

 # 8 注意事项
 ### 8.1 localStorage 存储 终端报错问题
 - **如果项目内使用了 localStorage 存储，终端看到以下报错，是因为运行 exe 时的存储源地址与开发时存储的源地址不同导致的 -- 不会影响功能（还是能正常访问到里面的值），这个报错只会在编辑器终端出现。如果觉得不舒服，那就每次切换开发/exe生成时清除掉存储的值即可。**
   "Request CacheStorage.requestCacheNames failed. {"code":-32602,"message":"Storage key corresponds to invalid origin"}", source: devtools://devtools/bundled/core/protocol_client/protocol_client.js (1)
 ### 8.2 mac 打包签名
 - **未配置 Apple 证书时，GitHub Actions 构建的 DMG 由 electron-builder 自动 ad-hoc 签名，安装时右键打开即可；正式分发需配置 CSC_LINK 等签名环境变量并自行公证**

 # 9 仓库约定
 ### 9.1 大文件与安装包不入库
 - **安装包载荷目录（Electron 运行时副本 `UnitySetupSkinNSIS-demo*/FilesToInstall/`）已在 `.gitignore` 中忽略：单文件超过 GitHub 100MB 硬性上限会被直接拒绝（electron.exe 155MB 曾导致推送失败，2026-12-09 已从全部历史清除）**
 - **GitHub 单文件建议小于 50MB；仓库内 `app.7z`（67MB）超出建议值会收到警告，但可正常推送；新增大体积二进制前先确认是否真的需要入库**
 ### 9.2 双远程同步（Gitee 主仓 + GitHub 镜像）
 ``` javascript
 git remote -v
 // origin  -> https://gitee.com/kuxiao-smile/exe-demo.git（主仓）
 // github -> https://github.com/xzy-998/exe-demo.git（镜像）
 ```
 - **在仓库根目录用脚本统一推送：`npm run push:all` 推全部分支，`npm run push:master_43.3.0` 等命令推指定分支（scripts/push-all.mjs，本地 master 映射为 GitHub 的 main）**
 - **国内网络推送 GitHub 缓慢或中断时，可走本地代理：`git -c http.proxy=http://127.0.0.1:7897 push github <分支>`**
 - **注意：GitHub 侧历史经过过大文件清理重写（提交 SHA 与旧历史不同），首次同步 Gitee 使用了强推对齐；此后正常推送即可，不要再混用旧 SHA**
