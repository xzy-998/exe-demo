<template>
  <div id="app">
    <headers />
    <router-view></router-view>
  </div>
</template>

<script>
import devPixelRatio from "@/utils/devicePixelRatio.js";
import autofit from 'autofit.js'
import headers from "./header.vue";
export default {
  components: {
    headers,
  },
  created() {
    // new devPixelRatio().init(); // 初始化页面比例
  },
   mounted() {
	autofit.init({
        designHeight: 1080,
        designWidth: 1920,
        renderDom:"#app",
        resize: true
    },false) // 可关闭控制台运行提示输出
  },
};
</script>

<style lang="less" scoped>
</style>
