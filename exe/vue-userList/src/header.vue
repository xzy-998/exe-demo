<template>
  <div class="header">
    <el-tooltip class="item" effect="dark" content="检查更新" placement="bottom">
      <span class="no-drag el-icon-refresh" @click="appUpdate()"></span>
    </el-tooltip>
    <el-tooltip class="item" effect="dark" content="最小化到系统托盘" placement="bottom">
      <span class="no-drag el-icon-circle-close" @click="addMinimize(false)"></span>
    </el-tooltip>
    <el-tooltip class="item" effect="dark" content="最小化" placement="bottom">
      <span class="no-drag el-icon-minus" @click="addMinimize(true)"></span>
    </el-tooltip>
    <el-tooltip class="item" effect="dark" :content="windowStatus ? '窗口化' : '全屏'" placement="bottom">
      <span class="no-drag" :class="windowStatus ? 'el-icon-copy-document' : 'el-icon-full-screen'" @click="addWindowStatus"></span>
    </el-tooltip>
    <el-tooltip class="item" effect="dark" content="关闭程序" placement="bottom">
      <span class="no-drag el-icon-close" @click="addCloseWin"></span>
    </el-tooltip>
  </div>
</template>
<script>
// 来源根目录  preload.js
const versions = window.versions; // electron 暴漏的主进程事件
const { ipcRenderer } = window.ipcRenderer
export default {
  data () {
    return {
      versions, // 主进程暴漏的事件集合  具体看根目录preload.js文件
      windowStatus: false, // 窗口化   true 全屏  false 窗口化
      updateAvailable: null,
      progressSetInterval: null
    };
  },
  mounted () {
    this.initIPCListener()

  },
  methods: {
    // ------------- 通过主进程预加载脚本暴漏方法方式 ---------------

    // 最小化 / 最小化到系统托盘
    addMinimize (stata) {
      // true 最小化 false 最小化到系统托盘
      versions.minimize(stata);
    },
    // 窗口最大化/还原
    addWindowStatus () {
      // 窗口状态切换后 -- 切换图标
      this.windowStatus = !this.windowStatus;
      versions.windowStatus();
    },
    addCloseWin () {
      versions.closeWin();
    },

    // ----------------- 以下采用向主进程发消息获得回调方式 ----------------

    // 向主进程更新程序发送信息获得更新包详情回调
    initIPCListener () {
      // 主进程检查更新存在 3 秒等待延迟
      setTimeout(() => {
        // 检查是否有新版本
        ipcRenderer.invoke('check-for-updates').then((status) => {
          if (status !== null) {
            this.updateConfirmation(status)
          } else {
            // this.$message.warning('已是最新版本')
          }
        }).catch((error) => {
          console.error(error);
        });
      }, 3000);
    },
    // 更新进度
    updateProgress () {
    //  this.progressSetInterval = setInterval(() => {
    //     ipcRenderer.invoke('download-progress').then((status) => {
    //       if(status == 100){
              // console.log('下载完成');            
    //       }
    //     })
    //   }, 100);
    },
    // 主动检查更新
    appUpdate () {
      // 由于
      ipcRenderer.send('checkForUpdates')
      // 再次向主进程发送消息获取更新信息回调
      this.initIPCListener()
    },
    // 更新确认提示
    updateConfirmation (updateAvailable) {
      this.$confirm(`最新版本为： ${updateAvailable.version}，是否进行升级?`, '更新', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        closeOnPressEscape: false,
        closeOnClickModal: false,
        type: 'warning'
      }).then(() => {
        this.$message({
          type: 'success',
          message: '开始下载!'
        });
        // 通知主进程下载更新包
        ipcRenderer.send('notifyUpdate')
        this.updateProgress()
      }).catch(() => { });
    },

  },
};
</script>
<style lang="less">
.header {
  background-color: pink;
  text-align: right;
  -webkit-app-region: drag;
  span {
    padding: 5px 0;
    font-size: 20px;
    margin-right: 20px;
    color: red;
  }
}
.no-drag {
  -webkit-app-region: no-drag;
}
</style>