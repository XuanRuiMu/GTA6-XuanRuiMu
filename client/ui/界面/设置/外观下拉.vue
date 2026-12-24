<script setup lang="ts">
import { computed, onScopeDispose, ref } from 'vue';
import ControlSelect from '../../控件/控件下拉.vue';
import { use文本 } from '../../控件/use文本.js';
import { 外观模式列表, 读取外观模式 } from '../../主题.js';
import { 写回外观模式 } from '../../设置与引导.js';
import { 通知设置状态, 订阅设置状态 } from './设置状态.js';

const props = withDefaults(defineProps<{ id?: string }>(), { id: 'display-theme' });

const 文本 = use文本();
const 取文本 = 文本;
const 版本 = ref(0);
const 取消订阅 = 订阅设置状态(() => { 版本.value += 1; });
onScopeDispose(取消订阅);

const 当前 = computed(() => {
  void 版本.value;
  return 读取外观模式();
});
const 选项 = computed(() => 外观模式列表.map(模式 => ({ 值: 模式, 文案: 取文本(`设置.外观.${模式}`) })));

function 变更(值: string): void {
  写回外观模式({ 值, 文案: 值 });
  通知设置状态();
}
</script>

<template>
  <label class="settings-row" data-说明="设置.外观.说明" data-说明标题="设置.外观">
    <span>{{ 文本('设置.外观') }}</span>
    <ControlSelect :id="props.id" :模型值="当前" :选项="选项" :无障碍标签="文本('设置.外观')" @update:模型值="变更" />
  </label>
</template>
