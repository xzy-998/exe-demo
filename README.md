# exe-demo

Electron 桌面应用示例仓库：`exe/` 内含 Electron 可视化工作台、Vue 示例应用（vue-userList）、NSIS 美化安装包构建器与 Win7 打包流水线；`node-server/` 为自动更新所需的静态更新源微服务。

- 应用使用说明见 [exe/README.md](exe/README.md) 与 [exe/ELECTRON_GUIDE.md](exe/ELECTRON_GUIDE.md)
- NSIS 美化包构建见 [exe/NSIS美化包使用说明.md](exe/NSIS美化包使用说明.md)
- 双击根目录 `打开可视化界面.bat` 可直接启动 Electron 工作台

## 仓库约定

### 大文件与安装包不入库

- 安装包载荷目录（Electron 运行时副本 `exe/UnitySetupSkinNSIS-demo*/FilesToInstall/`）已在 `.gitignore` 中忽略：单文件超过 GitHub 100MB 硬性上限会被直接拒绝（electron.exe 155MB 曾导致推送失败，2026-12-09 已从全部历史清除）
- GitHub 单文件建议小于 50MB；仓库内 `app.7z`（67MB）超出建议值会收到警告，但可正常推送；新增大体积二进制前先确认是否真的需要入库

### 双远程同步（Gitee 主仓 + GitHub 镜像）

```
git remote -v
// origin  -> https://gitee.com/kuxiao-smile/exe-demo.git（主仓）
// github -> https://github.com/xzy-998/exe-demo.git（镜像）
```

- 在仓库根目录用脚本统一推送：`npm run push:all` 推全部分支，`npm run push:master_43.3.0` 等命令推指定分支（scripts/push-all.mjs，本地 master 映射为 GitHub 的 main）
- 国内网络推送 GitHub 缓慢或中断时，可走本地代理：`git -c http.proxy=http://127.0.0.1:7897 push github <分支>`
- 注意：GitHub 侧历史经过过大文件清理重写（提交 SHA 与旧历史不同），首次同步 Gitee 使用了强推对齐；此后正常推送即可，不要再混用旧 SHA

### 依赖安装

- 根目录 `npm run install:all` 依次安装 exe 主工程、vue3-frontend、vue-userList 的依赖，任一步失败即停止
- Electron 二进制走 npmmirror 镜像（exe/.npmrc 已配置），下载慢或失败时检查镜像配置
