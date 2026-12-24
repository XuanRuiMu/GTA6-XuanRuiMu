<script setup lang="ts">
import { computed, onScopeDispose, ref } from 'vue';
import ControlSlider from '../../控件/控件滑杆.vue';
import ControlSwitch from '../../控件/控件开关.vue';
import ControlSelect from '../../控件/控件下拉.vue';
import { use文本 } from '../../控件/use文本.js';
import {
  输入参数范围,
  读取鼠标参数,
  读取触屏参数,
  保存鼠标参数,
  保存触屏参数,
  鼠标灵敏度刻度,
  灵敏度百分比
} from '../../../input/输入参数.js';
import { 通知设置状态, 订阅设置状态 } from './设置状态.js';

const 文本 = use文本();
const 取文本 = 文本;
const 版本 = ref(0);
const 取消订阅 = 订阅设置状态(() => { 版本.value += 1; });
onScopeDispose(取消订阅);

const 状态 = computed(() => {
  void 版本.value;
  return { 鼠标: 读取鼠标参数(), 触屏: 读取触屏参数() };
});

const 瞄准模式选项 = computed(() => [
  { 值: '按住', 文案: 取文本('设置.输入.瞄准模式.按住') },
  { 值: '切换', 文案: 取文本('设置.输入.瞄准模式.切换') }
]);
const 摇杆位置选项 = computed(() => [
  { 值: '左', 文案: 取文本('设置.输入.摇杆左手') },
  { 值: '右', 文案: 取文本('设置.输入.摇杆右手') }
]);
const 瞄准语义选项 = computed(() => [
  { 值: '点击切换', 文案: 取文本('设置.输入.瞄准按钮语义.点击切换') },
  { 值: '长按按住', 文案: 取文本('设置.输入.瞄准按钮语义.长按按住') },
  { 值: '混合', 文案: 取文本('设置.输入.瞄准按钮语义.混合') }
]);
const 灵敏度刻度 = computed(() => 鼠标灵敏度刻度.map((_, 序号) => 取文本(`设置.输入.档位${序号 + 1}`)));

function 保存鼠标(部分: Record<string, unknown>): void {
  保存鼠标参数({ ...读取鼠标参数(), ...部分 });
  window.dispatchEvent(new Event('leonida:输入参数变更'));
  通知设置状态();
}

function 保存触屏(部分: Record<string, unknown>): void {
  保存触屏参数({ ...读取触屏参数(), ...部分 });
  window.dispatchEvent(new Event('leonida:输入参数变更'));
  通知设置状态();
}
</script>

<template>
  <div class="输入设置区块">
    <p class="settings-note">{{ 文本('设置.输入.说明') }}</p>
    <h3>{{ 文本('设置.输入.视角') }}</h3>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.鼠标灵敏度">
      <span>{{ 文本('设置.输入.鼠标灵敏度') }}</span>
      <span class="settings-slider">
        <ControlSlider
          id="settings-input-mouse-sens"
          :模型值="状态.鼠标.鼠标灵敏度"
          :最小="输入参数范围.鼠标灵敏度.最小"
          :最大="输入参数范围.鼠标灵敏度.最大"
          :步长="输入参数范围.鼠标灵敏度.步长"
          :aria-label="文本('设置.输入.鼠标灵敏度')"
          @update:模型值="保存鼠标({ 鼠标灵敏度: Number($event) })"
        />
        <output class="settings-value">{{ 灵敏度百分比(状态.鼠标.鼠标灵敏度, '鼠标灵敏度') }} %</output>
      </span>
      <span class="输入刻度">
        <span v-for="文案 in 灵敏度刻度" :key="文案">{{ 文案 }}</span>
      </span>
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.反转Y">
      <span>{{ 文本('设置.输入.反转Y') }}</span>
      <ControlSwitch
        id="settings-input-invert-y"
        :模型值="状态.鼠标.反转Y"
        :aria-label="文本('设置.输入.反转Y')"
        @update:模型值="保存鼠标({ 反转Y: $event })"
      />
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.指针锁">
      <span>{{ 文本('设置.输入.指针锁') }}</span>
      <ControlSwitch
        id="settings-input-pointer-lock"
        :模型值="状态.鼠标.指针锁"
        :aria-label="文本('设置.输入.指针锁')"
        @update:模型值="保存鼠标({ 指针锁: $event })"
      />
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.瞄准模式">
      <span>{{ 文本('设置.输入.瞄准模式') }}</span>
      <ControlSelect
        id="settings-input-aim-mode"
        :模型值="状态.鼠标.瞄准模式"
        :选项="瞄准模式选项"
        :无障碍标签="文本('设置.输入.瞄准模式')"
        @update:模型值="保存鼠标({ 瞄准模式: $event })"
      />
    </label>

    <h3>{{ 文本('设置.输入.触屏') }}</h3>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.触屏灵敏度">
      <span>{{ 文本('设置.输入.触屏灵敏度') }}</span>
      <span class="settings-slider">
        <ControlSlider
          id="settings-input-touch-sens"
          :模型值="状态.触屏.触屏灵敏度"
          :最小="输入参数范围.触屏灵敏度.最小"
          :最大="输入参数范围.触屏灵敏度.最大"
          :步长="输入参数范围.触屏灵敏度.步长"
          :aria-label="文本('设置.输入.触屏灵敏度')"
          @update:模型值="保存触屏({ 触屏灵敏度: Number($event) })"
        />
        <output class="settings-value">{{ 灵敏度百分比(状态.触屏.触屏灵敏度, '触屏灵敏度') }} %</output>
      </span>
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.摇杆大小">
      <span>{{ 文本('设置.输入.摇杆大小') }}</span>
      <span class="settings-slider">
        <ControlSlider
          id="settings-input-stick-size"
          :模型值="状态.触屏.摇杆直径"
          :最小="输入参数范围.摇杆直径.最小"
          :最大="输入参数范围.摇杆直径.最大"
          :步长="输入参数范围.摇杆直径.步长"
          :aria-label="文本('设置.输入.摇杆大小')"
          @update:模型值="保存触屏({ 摇杆直径: Number($event) })"
        />
        <output class="settings-value">{{ Math.round(状态.触屏.摇杆直径) }} px</output>
      </span>
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.摇杆死区">
      <span>{{ 文本('设置.输入.摇杆死区') }}</span>
      <span class="settings-slider">
        <ControlSlider
          id="settings-input-stick-deadzone"
          :模型值="状态.触屏.摇杆死区"
          :最小="输入参数范围.摇杆死区.最小"
          :最大="输入参数范围.摇杆死区.最大"
          :步长="输入参数范围.摇杆死区.步长"
          :aria-label="文本('设置.输入.摇杆死区')"
          @update:模型值="保存触屏({ 摇杆死区: Number($event) })"
        />
        <output class="settings-value">{{ Number(状态.触屏.摇杆死区).toFixed(2) }}</output>
      </span>
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.长按阈值">
      <span>{{ 文本('设置.输入.长按阈值') }}</span>
      <span class="settings-slider">
        <ControlSlider
          id="settings-input-longpress-ms"
          :模型值="状态.触屏.长按阈值毫秒"
          :最小="输入参数范围.长按阈值毫秒.最小"
          :最大="输入参数范围.长按阈值毫秒.最大"
          :步长="输入参数范围.长按阈值毫秒.步长"
          :aria-label="文本('设置.输入.长按阈值')"
          @update:模型值="保存触屏({ 长按阈值毫秒: Number($event) })"
        />
        <output class="settings-value">{{ Math.round(状态.触屏.长按阈值毫秒) }} ms</output>
      </span>
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.长按位移">
      <span>{{ 文本('设置.输入.长按位移') }}</span>
      <span class="settings-slider">
        <ControlSlider
          id="settings-input-longpress-px"
          :模型值="状态.触屏.长按位移像素"
          :最小="输入参数范围.长按位移像素.最小"
          :最大="输入参数范围.长按位移像素.最大"
          :步长="输入参数范围.长按位移像素.步长"
          :aria-label="文本('设置.输入.长按位移')"
          @update:模型值="保存触屏({ 长按位移像素: Number($event) })"
        />
        <output class="settings-value">{{ Math.round(状态.触屏.长按位移像素) }} px</output>
      </span>
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.摇杆位置">
      <span>{{ 文本('设置.输入.摇杆位置') }}</span>
      <ControlSelect
        id="settings-input-stick-hand"
        :模型值="状态.触屏.摇杆左手 ? '左' : '右'"
        :选项="摇杆位置选项"
        :无障碍标签="文本('设置.输入.摇杆位置')"
        @update:模型值="保存触屏({ 摇杆左手: $event === '左' })"
      />
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.分屏控制">
      <span>{{ 文本('设置.输入.分屏控制') }}</span>
      <ControlSwitch
        id="settings-input-split"
        :模型值="状态.触屏.分屏控制"
        :aria-label="文本('设置.输入.分屏控制')"
        @update:模型值="保存触屏({ 分屏控制: $event })"
      />
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.双击冲刺">
      <span>{{ 文本('设置.输入.双击冲刺') }}</span>
      <ControlSwitch
        id="settings-input-double-tap"
        :模型值="状态.触屏.双击冲刺"
        :aria-label="文本('设置.输入.双击冲刺')"
        @update:模型值="保存触屏({ 双击冲刺: $event })"
      />
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.潜行切换">
      <span>{{ 文本('设置.输入.潜行切换') }}</span>
      <ControlSwitch
        id="settings-input-crouch-toggle"
        :模型值="状态.触屏.潜行切换"
        :aria-label="文本('设置.输入.潜行切换')"
        @update:模型值="保存触屏({ 潜行切换: $event })"
      />
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.显示瞄准按钮">
      <span>{{ 文本('设置.输入.显示瞄准按钮') }}</span>
      <ControlSwitch
        id="settings-input-aim-button"
        :模型值="状态.触屏.显示瞄准按钮"
        :aria-label="文本('设置.输入.显示瞄准按钮')"
        @update:模型值="保存触屏({ 显示瞄准按钮: $event })"
      />
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.瞄准按钮语义">
      <span>{{ 文本('设置.输入.瞄准按钮语义') }}</span>
      <ControlSelect
        id="settings-input-aim-semantics"
        :模型值="状态.触屏.瞄准按钮语义"
        :选项="瞄准语义选项"
        :无障碍标签="文本('设置.输入.瞄准按钮语义')"
        @update:模型值="保存触屏({ 瞄准按钮语义: $event })"
      />
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.一键开镜开火">
      <span>{{ 文本('设置.输入.一键开镜开火') }}</span>
      <ControlSwitch
        id="settings-input-ads-fire"
        :模型值="状态.触屏.一键开镜开火"
        :aria-label="文本('设置.输入.一键开镜开火')"
        @update:模型值="保存触屏({ 一键开镜开火: $event })"
      />
    </label>
    <label class="settings-row" data-说明="设置.输入.说明" data-说明标题="设置.输入.显示交互按钮">
      <span>{{ 文本('设置.输入.显示交互按钮') }}</span>
      <ControlSwitch
        id="settings-input-interact-button"
        :模型值="状态.触屏.显示交互按钮"
        :aria-label="文本('设置.输入.显示交互按钮')"
        @update:模型值="保存触屏({ 显示交互按钮: $event })"
      />
    </label>
  </div>
</template>
