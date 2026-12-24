<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onScopeDispose, ref } from 'vue';
import { MotionConfig } from 'motion-v';
import 引导面板 from './引导/引导面板.vue';
import PlayerStatus from './HUD/玩家状态.vue';
import WantedHud from './HUD/通缉HUD.vue';
import ObjectiveHud from './HUD/任务目标.vue';
import Minimap from './HUD/小地图.vue';
import Compass from './HUD/罗盘.vue';
import NavBanner from './HUD/导航横幅.vue';
import InteractionHints from './HUD/交互提示.vue';
import Crosshair from './HUD/字幕准星.vue';
import StoreStatus from './HUD/商店状态.vue';
import EconomyHint from './HUD/经济提示.vue';
import DeathScreen from './死亡/死亡界面.vue';
import MissionFailed from './死亡/任务失败.vue';
import SocialPanel from './社交/社交面板.vue';
import 暂停面板 from './暂停/暂停面板.vue';
import FullMap from './全图/全图.vue';
import PlayHud from './玩法/玩法HUD.vue';
import RobberyHud from './抢劫/抢劫HUD.vue';
import HeistGame from './抢劫/小游戏.vue';
import HeistCinematic from './抢劫/过场.vue';
import TouchControls from './触屏/触屏控制.vue';
import DivingHud from './潜水/潜水HUD.vue';
import BasketballHud from './篮球/篮球HUD.vue';
import { use减少动效 } from '../框架/动效桥.js';
import { use文本 } from '../控件/use文本.js';
import { 填充界面 } from '../../locales/index.js';
import { 设置标签定义, 设置状态, 订阅设置状态 } from './设置/设置状态.js';
import { 经济状态, 订阅经济状态 } from './经济/经济状态.js';
import '../控件/控件.css';

const 减少动效 = use减少动效();
const GuidePanel = 引导面板;
const PausePanel = 暂停面板;
const SettingsPanel = defineAsyncComponent(() => import('./设置/界面设置面板.vue'));
const EconomyPanel = defineAsyncComponent(() => import('./经济/界面经济面板.vue'));
const 文本 = use文本();

const 版本 = ref(0);
const 取消订阅 = 订阅设置状态(() => { 版本.value += 1; });
onScopeDispose(取消订阅);
const 取消经济订阅 = 订阅经济状态(() => { 版本.value += 1; });
onScopeDispose(取消经济订阅);

const 当前标签 = computed(() => {
  void 版本.value;
  return 设置状态.当前标签;
});
const 首次打开已挂载 = computed(() => {
  void 版本.value;
  return 设置状态.首次打开已挂载;
});
const 经济首次打开已挂载 = computed(() => {
  void 版本.value;
  return 经济状态.首次打开已挂载;
});
const 经济内层已挂载 = computed(() => {
  void 版本.value;
  return 经济状态.内层已挂载;
});
const 撤销可用 = computed(() => {
  void 版本.value;
  return 设置状态.撤销可用;
});
const 反馈未读 = computed(() => {
  void 版本.value;
  return 设置状态.反馈未读;
});
const 说明标题 = computed(() => {
  void 版本.value;
  return 文本(设置状态.说明标题键 ?? `设置.标签.${设置状态.当前标签}`);
});
const 说明正文 = computed(() => {
  void 版本.value;
  return 文本(设置状态.说明键 ?? `设置.说明.${设置状态.当前标签}`);
});
const 恢复提示 = computed(() => {
  void 版本.value;
  return 设置状态.恢复提示键 ? 文本(设置状态.恢复提示键) : '';
});

function 标签文字(定义: (typeof 设置标签定义)[number]): string {
  const 标题 = 文本(定义.标题键);
  return 定义.编号 === '反馈' && 反馈未读.value > 0 ? `${标题} · ${反馈未读.value}` : 标题;
}

function 标签aria(定义: (typeof 设置标签定义)[number]): string {
  const 标题 = 文本(定义.标题键);
  return 定义.编号 === '反馈' && 反馈未读.value > 0 ? `${标题} (${反馈未读.value})` : 标题;
}

onMounted(() => {
  填充界面();
});
</script>

<template>
  <MotionConfig :reduced-motion="减少动效 ? 'always' : 'never'">
    <div class="hud hud-bottom-left">
      <NavBanner />
    </div>
    <Crosshair />
    <Compass />
    <PlayerStatus />
    <div id="hud-top-stack" class="hud-top-stack" data-界面槽="HUD">
      <WantedHud />
      <ObjectiveHud />
      <Minimap />
    </div>
    <InteractionHints />
    <StoreStatus />
    <EconomyHint />
    <DeathScreen />
    <MissionFailed />
    <SocialPanel />
    <PausePanel />
    <GuidePanel data-界面槽="面板" />
    <section id="weapon-wheel" class="weapon-wheel hidden" role="dialog" aria-label="Weapon wheel" data-i18n-aria="战斗.轮盘"></section>
    <RobberyHud />
    <HeistGame />
    <HeistCinematic />
    <PlayHud />
    <DivingHud />
    <BasketballHud />
    <TouchControls />
    <FullMap />
    <section id="radio-bar" class="hidden" role="group" aria-label="Radio" data-i18n-aria="电台.界面.标题"></section>
    <section id="economy-panel" class="economy-panel hidden" role="dialog" aria-modal="true" :aria-label="文本('经济.面板')" data-i18n-aria="经济.面板" :aria-busy="经济首次打开已挂载 && !经济内层已挂载 ? 'true' : undefined">
      <div id="economy-card" class="economy-card">
        <EconomyPanel v-if="经济首次打开已挂载" />
        <div v-if="经济首次打开已挂载 && !经济内层已挂载" class="economy-skeleton" aria-hidden="true">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    </section>
    <section id="settings-panel" class="settings-panel hidden" role="dialog" aria-modal="true" :aria-label="文本('设置')">
      <div class="settings-header">
        <h2 id="settings-title">{{ 文本('设置') }}</h2>
        <div class="settings-actions" role="group" :aria-label="文本('设置.操作')">
          <button id="settings-back" type="button" class="settings-action">{{ 文本('设置.操作.返回') }}</button>
          <button id="settings-home" type="button" class="settings-action">{{ 文本('设置.操作.主页') }}</button>
          <button id="settings-undo" type="button" class="settings-action" :disabled="!撤销可用">{{ 文本('设置.操作.撤销') }}</button>
        </div>
        <button id="settings-close" type="button" :aria-label="文本('设置.关闭')">×</button>
      </div>
      <div class="settings-tabs" role="tablist" :aria-label="文本('设置')">
        <button
          v-for="定义 in 设置标签定义"
          :id="`设置标签-${定义.编号}`"
          :key="定义.编号"
          type="button"
          class="settings-tab"
          role="tab"
          :aria-controls="`设置页-${定义.编号}`"
          :data-设置标签="定义.编号"
          :aria-selected="当前标签 === 定义.编号 ? 'true' : 'false'"
          :tabindex="当前标签 === 定义.编号 ? 0 : -1"
          :aria-label="标签aria(定义)"
        >
          <svg class="icon settings-tab-icon" aria-hidden="true"><use :href="定义.图标" /></svg>
          <span>{{ 标签文字(定义) }}</span>
        </button>
      </div>
      <div class="settings-body">
        <div class="settings-pages">
          <SettingsPanel v-if="首次打开已挂载" />
        </div>
        <aside id="settings-detail" class="settings-detail" aria-live="polite">
          <h3 id="settings-detail-title">{{ 说明标题 }}</h3>
          <p id="settings-detail-text" class="settings-detail-text">{{ 说明正文 }}</p>
          <button id="settings-restore" type="button" class="settings-restore">{{ 文本('设置.恢复默认') }}</button>
          <p id="settings-restore-note" class="settings-note" role="status">{{ 恢复提示 }}</p>
        </aside>
      </div>
      <div class="settings-footer">
        <button id="settings-quit" type="button" class="settings-quit">
          <svg class="icon" aria-hidden="true"><use href="#i-exit" /></svg>
          <span data-退出文案=""></span>
        </button>
      </div>
    </section>
  </MotionConfig>
</template>
