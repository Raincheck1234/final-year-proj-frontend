<template>
  <router-view></router-view>
</template>

<style>
/* 保证最外层 html 和 body 撑满全屏且没有默认边距 */
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

#app {
  font-family: Arial, sans-serif;
  width: 100%;
  height: 100%;
}

/* 其他的保持不变 */
svg {
  max-width: 1em;
  max-height: 1em;
}

.el-icon--upload svg {
  max-width: 64px;
  max-height: 64px;
}

.el-scrollbar__view {
  display: block !important;
}
</style>