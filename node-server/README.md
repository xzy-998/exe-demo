# 1 目录结构
|-- node-server
    |-- .gitignore
    |-- app.js // 微服务
    |-- package.json
    |-- packages
        |-- win // 放置更新包
# 2 放置更新文件
- 需将与 node-server 文件平级文件 exe 文件的 npm run build 打包出来的 exe-dist 文件夹里面以下文件放置到 /packages/win内
```javascript
builder-debug.yml
builder-effective-config.yaml
exe-dist Setup 1.0.1.exe // 1.0.1 为版本号，由node-server 文件平级文件 exe 文件的 package.json 文件 version 属性控制
exe-dist Setup 1.0.1.exe.blockmap
latest.yml
```
# 3 服务启动命令
``` javascript
node .\app.js 
```
# 4 检查服务是否启动成功
- 打开浏览器，在网址栏输入 http://localhost:8091/packages/win/   看到以下页面就代表启动完毕

![f6b20d905381d0fb64eff2445320f29](D:\实验项目\exe-demo\node-server\f6b20d905381d0fb64eff2445320f29.png)