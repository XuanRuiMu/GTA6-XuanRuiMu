<script setup lang="ts">
import { computed, onScopeDispose, ref } from 'vue';
import ControlSelect from '../../控件/控件下拉.vue';
import { use文本 } from '../../控件/use文本.js';
import { 读取雷达视角, 保存雷达视角, 派发显示设置, type 雷达视角 } from '../../游戏HUD.js';
import { 雷达视角编号 } from '../../设置与引导.js';
import { 通知设置状态, 订阅设置状态 } from './设置状态.js';

const 文本 = use文本();
const 取文本 = 文本;
const 版本 = ref(0);
const 取消订阅 = 订阅设置状态(() => { 版本.value += 1; });
onScopeDispose(取消订阅);

const 当前 = computed(() => {
  void 版本.value;
  return 读取雷达视角();
});
const 选项 = computed(() => (['3D', '2D', '罗盘'] as const).map(视角 => ({ 值: 视角, 文案: 取文本(`雷达.视角.${视角}`) })));

function 变更(值: string): void {
  保存雷达视角(值 as 雷达视角);
  派发显示设置();
  通知设置状态();
}
</script>

<template>
  <label class="settings-row" data-说明="设置.雷达说明" data-说明标题="设置.雷达视角">
    <span>{{ 文本('设置.雷达视角') }}</span>
    <ControlSelect :id="雷达视角编号" :模型值="当前" :选项="选项" :无障碍标签="文本('设置.雷达视角')" @update:模型值="变更" />
  </label>
</template>
