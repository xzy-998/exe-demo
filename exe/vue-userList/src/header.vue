<template>
  <div class="header">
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
export default {
  data () {
    return {
      versions, // 主进程暴漏的事件集合  具体看根目录preload.js文件
      windowStatus: false, // 窗口化   true 全屏  false 窗口化
    };
  },
  mounted () { },
  methods: {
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
  },
};
</script>
<style lang="less">
.header {
  background-color: pink;
  text-align: right;
  // 鼠标拖拽
  -webkit-app-region: drag;
  span {
    padding: 5px 0;
    font-size: 20px;
    margin-right: 20px;
    color: red;
  }
}
.no-drag {
  // 禁止拖拽
  -webkit-app-region: no-drag;
}
</style>