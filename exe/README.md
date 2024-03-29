- 一切均已内置好，只想体验，直接去看第4步即可
# 0 文件目录
```javascript
|-- exe
|-- .gitignore
|-- auto-update.js // 自动更新配置
|-- dev-update.yml // 开发环境启用自动更新配置文件
|-- directoryList.md
|-- electron-builder.json // 自定义安装方式，打包配置文件
|-- eventConfig.js // electron 主进程与渲染进程，交互文件
|-- index.html
|-- LICENSE.md
|-- main.js 
|-- menuConfig.js // 自定义菜单 - 已弃用
|-- npminstall-debug.log
|-- package-lock.json
|-- package.json
|-- preload.js // 预加载脚本 - 暴漏主进程方法
|-- README.md
|-- renderer.js
|-- styles.css
|-- 微信多开.bat
|-- vue-userList
    |-- src
        |-- header.vue // 与主进程交互菜单
|-- icon
    |-- icon.ico
    |-- icon.jpg
    |-- xxx.png
```

# 1 模板来源与启动命令
### 1.1 模板来源
``` bash
git clone https://github.com/electron/electron-quick-start
```
### 1.2 启动命令
``` bash
npm run start
```
# 2 打包
 ### 2.1 先打包vue文件 - 必须先执行这一步 2.2/2.3看自己需要执行
 ``` bash
  cd vue-userList
  npm run build2
 ```

 ### 2.2 直接运行-无需安装版本
 ``` bash
 npm run package
 // 需注意main.js 需手动区分下走预览文件读取还是打包文件读取 - 有详细写
 // 加载应用程序
 // 读取文件url地址 - 开发用
 // mainWindow.loadURL('http://localhost:8001')
 // 读取本地文件地址 - 打包用
 global.__static = path.join(__dirname, '/vue-dist').replace(/\\/g, '\\\\')
  mainWindow.loadURL(`${global.__static}/index.html`)  
 ```

 ### 2.3 自定义安装位置版本
 ``` bash
 npm run build
 ```
 ##### 2.3.1 自定义安装解释
  注意：每次打包前，把原本的打包文件`exe-dist`删除再打包，切记！！！
  ###### 1. 下载配置包
 ``` bash
 npm install electron-builder --save-dev
 ```
  ###### 2. 在项目根目录创建 `electron-builder.json` 文件，写入以下代码:
  ``` bash
 {
  "appId": "exe-dome.example.myapp", //  指定应用程序的唯一标识符，通常使用逆域名表示，用于在不同平台上标识应用程序
  "productName": "exe-dist", // 指定生成的安装程序的名称。
  "directories": {
    "output": "exe-dist" // 指定输出目录，即生成的安装程序的存放位置。
  },
  "win": {
    "target": "nsis", // 指定打包的目标格式为 NSIS（Nullsoft Scriptable Install System）安装程序。
    "icon": "./icon/icon.jpg", // 指定应用程序的图标文件路径。
    "artifactName": "${productName} Setup ${version}.${ext}"
    // 指定生成的安装程序的文件名格式 ${productName} 会被替换为应用程序名称，${version} 会被替换为应用程序版本号，${ext} 会被替换为文件扩展名。
  },
  "nsis": {
    "oneClick": false, // 禁用一键安装模式，用户需要手动选择安装选项。
    "perMachine": true, // 将安装程序安装为所有用户，而不是当前用户。
    "allowToChangeInstallationDirectory": true // 允许用户选择安装目录。
  }
 }
  ```

  ###### 3. 在项目目录 `package.json` 文件 `"scripts"`，写入以下代码:
 ``` bash
 "build": "electron-builder"
 ```
  # 3 主目录文件介绍 - 只讲主要文件
  ### 1. electron 有关文件

  ``` bash
  vue-dist // 渲染程序打包文件
  exe-dist // 自定义安装exe安装包文件
  out-dist // 直接安装exe安装包文件
  main.js // 主配置文件
  menuConfig.js // 自定义菜单文件
  electron-builder.json // nsis自定义安装配置文件
  preload.js // 向渲染程序Vue暴漏主进程的方法，使其建立通讯
  eventConfig.js // 渲染进程跟主进程交互事件文件
  ```

  ### 2. Vue 文件 vue-userList

  ``` bash
  /src/header.vue // 接收主进程暴漏的方法，与其建立通讯
  ```
  # 4 如何把自己的项目加入此框架，并转换成exe ?（牵涉Vue皆可参考vue-userList）
  ### 4.1 将自己Vue项目的 `package.json` 文件中的`scripts`加入自定义打包代码

  ##### 4.1.1 修改打包配置
  ``` bash
  "build2": "vue-cli-service build --dest ../vue-dist" // 指定打包文件生成位置
  ```
  ### 4.2 添加与主进程建立通信文件
  - 1 取出`vue-userList/header.vue` 文件
  - 2 在`App.vue`文件引入，不引入也行，看自己想怎么用，引入只是为了展示`header.vue`文件而已
  ### 4.3 替换渲染进程文件，修改主进程文件
  ##### 1 将vue-userList 删除，换成自己的Vue文件
  ##### 2 修改主进程`main.js`文件
 ``` bash
 mainWindow.loadURL('http://localhost:8001')
 // 以上示例 将http://localhost:8001修改为自己项目的启动地址，以方便开发时使用
 ```

  # 5 功能添加项
  - **添加了消息提示闪栎功能，最小化状态下是闪栎，缩小到系统托盘中是图标舌头在动**
  - **如果想在 electron 主进程使用 localstorage 那么使用这个 npm 包即可 https://www.npmjs.com/package/electron-localstorage**

 # 6 注意事项
 ### 6.1 localStorage 存储 终端报错问题
 - **如果项目内使用了 localStorage 存储，终端看到以下报错，是因为运行 exe 时的存储源地址与开发时存储的源地址不同导致的 -- 不会影响功能（还是能正常访问到里面的值），这个报错只会在编辑器终端出现。如果觉得不舒服，那就每次切换开发/exe生成时清除掉存储的值即可。**
   "Request CacheStorage.requestCacheNames failed. {"code":-32602,"message":"Storage key corresponds to invalid origin"}", source: devtools://devtools/bundled/core/protocol_client/protocol_client.js (1)