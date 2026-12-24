<script setup lang="ts">
import { computed, onScopeDispose, ref } from 'vue';
import ControlSlider from '../../控件/控件滑杆.vue';
import ControlSwitch from '../../控件/控件开关.vue';
import { use文本 } from '../../控件/use文本.js';
import {
  读取无障碍设置,
  保存无障碍项,
  无障碍项清单,
  无障碍设置键,
  文字缩放档位,
  文字缩放索引
} from '../../设置数据.js';
import { 设置状态, 通知设置状态, 订阅设置状态, 取设置动作 } from './设置状态.js';

const 文本 = use文本();
const 版本 = ref(0);
const 取消订阅 = 订阅设置状态(() => { 版本.value += 1; });
onScopeDispose(取消订阅);

const 状态 = computed(() => {
  void 版本.value;
  return { ...设置状态, 无障碍: 读取无障碍设置() };
});

function 切换辅助(项: (typeof 无障碍项清单)[number], 值: boolean): void {
  保存无障碍项(项, 值);
  通知设置状态();
}
</script>

<template>
  <div class="settings-page-content">
    <label class="settings-row" data-说明="设置.文字缩放.说明" data-说明标题="设置.文字缩放">
      <span>{{ 文本('设置.文字缩放') }}</span>
      <span class="settings-slider">
        <ControlSlider
          id="a11y-ui-scale"
          :模型值="文字缩放索引(状态.文字缩放)"
          :最小="0"
          :最大="文字缩放档位.length - 1"
          :步长="1"
          :aria-label="文本('设置.文字缩放')"
          @update:模型值="取设置动作().设置文字缩放?.(文字缩放档位[Number($event)])"
        />
        <output class="settings-value">{{ Math.round(状态.文字缩放 * 100) }}%</output>
      </span>
    </label>
    <label class="settings-row" data-说明="设置.对比度.说明" data-说明标题="设置.对比度">
      <span>{{ 文本('设置.对比度') }}</span>
      <ControlSwitch
        id="a11y-contrast"
        :模型值="状态.对比度"
        :aria-label="文本('设置.对比度')"
        @update:模型值="取设置动作().设置对比度?.($event)"
      />
    </label>
    <label class="settings-row" data-说明="设置.读屏.说明" data-说明标题="设置.读屏">
      <span>{{ 文本('设置.读屏') }}</span>
      <ControlSwitch
        id="settings-screenreader"
        :模型值="状态.读屏"
        :aria-label="文本('设置.读屏')"
        @update:模型值="取设置动作().设置读屏?.($event)"
      />
    </label>

    <h3 class="settings-section-title">{{ 文本('设置.无障碍.辅助标题') }}</h3>
    <label
      v-for="(项, 序) in 无障碍项清单"
      :key="项"
      class="settings-row"
      :data-说明="`设置.无障碍.${项}.说明`"
      :data-说明标题="`设置.无障碍.${项}`"
      :data-设置键="无障碍设置键[项]"
    >
      <span>{{ 文本(`设置.无障碍.${项}`) }}</span>
      <ControlSwitch
        :id="`settings-a11y-${序}`"
        :模型值="状态.无障碍[项]"
        :aria-label="文本(`设置.无障碍.${项}`)"
        @update:模型值="切换辅助(项, $event)"
      />
    </label>
  </div>
</template>
