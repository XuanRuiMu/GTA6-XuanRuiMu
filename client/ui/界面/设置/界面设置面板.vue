<script setup lang="ts">
import { computed, onScopeDispose, ref } from 'vue';
import 设置页显示 from './设置页-显示.vue';
import 设置页画面 from './设置页-画面.vue';
import 设置页音量 from './设置页-音量.vue';
import 设置页控制 from './设置页-控制.vue';
import 设置页游戏 from './设置页-游戏.vue';
import 设置页无障碍 from './设置页-无障碍.vue';
import 设置页账号 from './设置页-账号.vue';
import 设置页反馈 from './设置页-反馈.vue';
import 设置页关于 from './设置页-关于.vue';
import { 设置状态, 订阅设置状态 } from './设置状态.js';

const DisplayPage = 设置页显示;
const GraphicsPage = 设置页画面;
const AudioPage = 设置页音量;
const ControlsPage = 设置页控制;
const GamePage = 设置页游戏;
const AccessibilityPage = 设置页无障碍;
const AccountPage = 设置页账号;
const FeedbackPage = 设置页反馈;
const AboutPage = 设置页关于;

const 页面们 = [
  { 编号: '显示', 组件: DisplayPage },
  { 编号: '画面', 组件: GraphicsPage },
  { 编号: '音量', 组件: AudioPage },
  { 编号: '控制', 组件: ControlsPage },
  { 编号: '游戏', 组件: GamePage },
  { 编号: '无障碍', 组件: AccessibilityPage },
  { 编号: '账号', 组件: AccountPage },
  { 编号: '反馈', 组件: FeedbackPage },
  { 编号: '关于', 组件: AboutPage }
] as const;

const 版本 = ref(0);
const 取消订阅 = 订阅设置状态(() => { 版本.value += 1; });
onScopeDispose(取消订阅);

const 当前标签 = computed(() => {
  void 版本.value;
  return 设置状态.当前标签;
});
</script>

<template>
  <template v-for="页 in 页面们" :key="页.编号">
    <section
      :id="`设置页-${页.编号}`"
      class="settings-page"
      role="tabpanel"
      :aria-labelledby="`设置标签-${页.编号}`"
      tabindex="0"
      :hidden="当前标签 !== 页.编号"
    >
      <component :is="页.组件" />
    </section>
  </template>
</template>
