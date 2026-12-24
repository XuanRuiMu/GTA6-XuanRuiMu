<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { use文本 } from '../../控件/use文本.js';
import { 创建主屏安装内容 } from '../../主屏安装.js';
import { 版本号 } from './设置状态.js';

const 文本 = use文本();
const 主屏容器 = ref<HTMLElement | null>(null);

onMounted(() => {
  if (主屏容器.value) 主屏容器.value.replaceChildren(...创建主屏安装内容());
});
</script>

<template>
  <div class="settings-page-content">
    <div class="settings-account" data-说明="设置.说明.关于" data-说明标题="设置.关于版本">
      <span>{{ 文本('设置.关于版本') }}</span>
      <strong>{{ 版本号 }}</strong>
    </div>
    <div ref="主屏容器" class="settings-主屏安装区"></div>
  </div>
</template>
