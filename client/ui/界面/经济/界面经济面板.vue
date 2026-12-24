<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref } from 'vue';
import 商店 from './商店.vue';
import 赌场 from './赌场.vue';
import { 经济状态, 订阅经济状态, 标记经济内层已挂载 } from './经济状态.js';

const StorePanel = 商店;
const CasinoPanel = 赌场;

const 版本 = ref(0);
const 取消订阅 = 订阅经济状态(() => { 版本.value += 1; });
onScopeDispose(取消订阅);
onMounted(() => { 标记经济内层已挂载(); });

const 商店视图 = computed(() => {
  void 版本.value;
  return 经济状态.模式 === '商店' && 经济状态.商店数据 && 经济状态.商店动作
    ? { 数据: 经济状态.商店数据, 动作: 经济状态.商店动作 }
    : null;
});
const 赌场视图 = computed(() => {
  void 版本.value;
  return 经济状态.模式 === '赌场' && 经济状态.赌场数据 && 经济状态.赌场动作
    ? { 数据: 经济状态.赌场数据, 动作: 经济状态.赌场动作 }
    : null;
});
const 提示文字 = computed(() => {
  void 版本.value;
  return 经济状态.提示文字;
});
</script>

<template>
  <StorePanel v-if="商店视图" :数据="商店视图.数据" :动作="商店视图.动作" />
  <CasinoPanel v-else-if="赌场视图" :数据="赌场视图.数据" :动作="赌场视图.动作" />
  <p class="economy-message" :class="{ hidden: !提示文字 }">{{ 提示文字 }}</p>
</template>
