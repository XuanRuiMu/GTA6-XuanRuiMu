<script setup lang="ts">
import { computed, onScopeDispose, ref } from 'vue';
import ControlSlider from '../../控件/控件滑杆.vue';
import { use文本 } from '../../控件/use文本.js';
import { 读取音频设置, 保存音频设置, type 音频设置 } from '../../设置数据.js';
import { 通知设置状态, 订阅设置状态 } from './设置状态.js';

const 文本 = use文本();
const 版本 = ref(0);
const 取消订阅 = 订阅设置状态(() => { 版本.value += 1; });
onScopeDispose(取消订阅);

const 状态 = computed(() => {
  void 版本.value;
  return { 音频: 读取音频设置() };
});

const 音量项 = [
  ['ambient', '设置.环境'],
  ['events', '设置.事件'],
  ['vehicles', '设置.车辆'],
  ['people', '设置.人物'],
  ['music', '设置.音乐']
] as const;

function 改音量(key: keyof 音频设置, 值: number): void {
  保存音频设置({ ...读取音频设置(), [key]: 值 });
  通知设置状态();
}
</script>

<template>
  <div class="settings-page-content">
    <label v-for="[key, 键名] in 音量项" :key="key" class="settings-row" :data-说明="`${键名}.说明`" :data-说明标题="键名">
      <span>{{ 文本(键名) }}</span>
      <span class="settings-slider">
        <ControlSlider
          :id="`settings-volume-${key}`"
          :模型值="状态.音频[key]"
          :最小="0"
          :最大="1"
          :步长="0.05"
          :aria-label="文本(键名)"
          @update:模型值="改音量(key, Number($event))"
        />
        <output class="settings-value">{{ Math.round(状态.音频[key] * 100) }}%</output>
      </span>
    </label>
  </div>
</template>
