<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { 取设置动作 } from './设置状态.js';

const 容器 = ref<HTMLElement | null>(null);

onMounted(() => {
  if (容器.value) 取设置动作().挂载反馈?.(容器.value);
});

onBeforeUnmount(() => {
  取设置动作().销毁反馈?.();
});
</script>

<template>
  <div ref="容器" class="意见反馈-挂载点"></div>
</template>
