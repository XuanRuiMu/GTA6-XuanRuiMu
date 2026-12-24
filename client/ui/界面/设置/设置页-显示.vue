<script setup lang="ts">
import { computed, onScopeDispose, ref } from 'vue';
import ControlSelect from '../../控件/控件下拉.vue';
import ControlSwitch from '../../控件/控件开关.vue';
import ControlSlider from '../../控件/控件滑杆.vue';
import { use文本 } from '../../控件/use文本.js';
import {
  读取字幕设置,
  保存字幕设置,
  读取通知偏好,
  保存通知偏好,
  通知项清单,
  读取导航体验,
  保存导航体验,
  导航体验列表,
  读取亮度,
  保存亮度,
  亮度范围,
  文字缩放档位,
  文字缩放索引,
  type 字幕时机,
  type 字幕大小,
  type 字幕背景
} from '../../设置数据.js';
import { 读取开关, 保存开关, 读取血腥度, 保存血腥度, 派发血腥设置, 断肢存储键 } from '../../设置与引导.js';
import { 读取雷达形状, 读取距离单位, 保存雷达形状, 保存距离单位, 派发显示设置 } from '../../游戏HUD.js';
import { 英雄动效表, 读取英雄动效, 保存英雄动效 } from '../../首页英雄.js';
import 外观下拉 from './外观下拉.vue';
import 雷达视角下拉 from './雷达视角下拉.vue';
import { 设置状态, 设置说明, 设置引导开启, 通知设置状态, 订阅设置状态, 取设置动作 } from './设置状态.js';

const AppearanceSelect = 外观下拉;
const RadarViewSelect = 雷达视角下拉;

const 文本 = use文本();
const 取文本 = 文本;
const 版本 = ref(0);
const 取消订阅 = 订阅设置状态(() => { 版本.value += 1; });
onScopeDispose(取消订阅);

const 状态 = computed(() => {
  void 版本.value;
  return {
    ...设置状态,
    字幕: 读取字幕设置(),
    通知: 读取通知偏好(),
    导航: 读取导航体验(),
    亮度: 读取亮度(),
    坐标: 读取开关('leonida.coordinates', false),
    血腥度: 读取血腥度(),
    断肢: 读取开关(断肢存储键, true),
    雷达形状: 读取雷达形状(),
    距离单位: 读取距离单位(),
    英雄动效: 读取英雄动效()
  };
});

const 窗口模式选项 = computed(() => 状态.value.窗口模式.可用.map(模式 => ({ 值: 模式, 文案: 取文本(`设置.窗口模式.${模式}`) })));
const 首页动效选项 = computed(() => 英雄动效表.map(项 => ({ 值: 项.值, 文案: 取文本(项.键) })));
const 导航选项 = computed(() => 导航体验列表.map(值 => ({ 值, 文案: 取文本(`设置.导航.${值}`) })));
const 血腥度选项 = computed(() => ([0, 1, 2, 3] as const).map(档位 => ({ 值: String(档位), 文案: 取文本(`设置.血腥度.${档位}`) })));
const 雷达形状选项 = computed(() => (['圆', '方'] as const).map(形状 => ({ 值: 形状, 文案: 取文本(`雷达.形状.${形状}`) })));
const 距离单位选项 = computed(() => (['米', '英尺'] as const).map(单位 => ({ 值: 单位, 文案: 取文本(`雷达.单位.${单位}`) })));
const 字幕时机选项 = computed(() => (['关闭', '仅任务', '全部'] as const).map(值 => ({ 值, 文案: 取文本(`设置.字幕.时机.${值}`) })));
const 字幕大小选项 = computed(() => (['小', '中', '大'] as const).map(值 => ({ 值, 文案: 取文本(`设置.字幕.大小.${值}`) })));
const 字幕背景选项 = computed(() => (['无', '半透明', '实心'] as const).map(值 => ({ 值, 文案: 取文本(`设置.字幕.背景.${值}`) })));

function 切换引导(值: boolean): void {
  保存开关('leonida.tutorial.enabled', 值);
  设置引导开启(值);
  if (!值) 取设置动作().关闭引导?.();
  通知设置状态();
}

function 切换通知(通道: (typeof 通知项清单)[number], 值: boolean): void {
  保存通知偏好({ [通道]: 值 });
  通知设置状态();
}

function 切换导航(值: string): void {
  保存导航体验(值);
  设置说明('设置.导航', `设置.导航.${值}.说明`);
  通知设置状态();
}

function 切换坐标(值: boolean): void {
  保存开关('leonida.coordinates', 值);
  document.body.classList.toggle('show-coordinates', 值);
  通知设置状态();
}

function 切换血腥度(值: string): void {
  保存血腥度(Number(值));
  派发血腥设置();
  通知设置状态();
}

function 切换断肢(值: boolean): void {
  保存开关(断肢存储键, 值);
  派发血腥设置();
  通知设置状态();
}

function 切换雷达形状(值: string): void {
  保存雷达形状(值);
  派发显示设置();
  通知设置状态();
}

function 切换距离单位(值: string): void {
  保存距离单位(值);
  派发显示设置();
  通知设置状态();
}

function 设字幕时机(值: string): void { 切换字幕({ 时机: 值 as 字幕时机 }); }
function 设字幕大小(值: string): void { 切换字幕({ 大小: 值 as 字幕大小 }); }
function 设字幕背景(值: string): void { 切换字幕({ 背景: 值 as 字幕背景 }); }

function 切换字幕(补丁: Parameters<typeof 保存字幕设置>[0]): void {
  保存字幕设置(补丁);
  通知设置状态();
}
</script>

<template>
  <div class="settings-page-content">
    <AppearanceSelect id="display-theme" />
    <label v-if="状态.窗口模式.就绪" class="settings-row" data-说明="设置.窗口模式.说明" data-说明标题="设置.窗口模式">
      <span>{{ 文本('设置.窗口模式') }}</span>
      <ControlSelect
        id="settings-window-mode"
        :模型值="状态.窗口模式.当前"
        :选项="窗口模式选项"
        :禁用="状态.窗口模式.可用.length === 0"
        :无障碍标签="文本('设置.窗口模式')"
        @update:模型值="取设置动作().设置窗口模式?.($event)"
      />
    </label>
    <label class="settings-row" data-说明="设置.开启引导.说明" data-说明标题="设置.开启引导">
      <span>{{ 文本('设置.开启引导') }}</span>
      <ControlSwitch
        id="guide-enabled"
        :模型值="状态.引导开启"
        :aria-label="文本('设置.开启引导')"
        @update:模型值="切换引导"
      />
    </label>
    <label class="settings-row" data-说明="设置.首页动效.说明" data-说明标题="设置.首页动效">
      <span>{{ 文本('设置.首页动效') }}</span>
      <ControlSelect
        id="settings-hero-effect"
        :模型值="状态.英雄动效"
        :选项="首页动效选项"
        :无障碍标签="文本('设置.首页动效')"
        @update:模型值="保存英雄动效($event); 通知设置状态();"
      />
    </label>
    <label class="settings-row" data-说明="设置.导航.说明" data-说明标题="设置.导航">
      <span>{{ 文本('设置.导航') }}</span>
      <ControlSelect
        id="settings-navigation"
        :模型值="状态.导航"
        :选项="导航选项"
        :无障碍标签="文本('设置.导航')"
        @update:模型值="切换导航"
      />
    </label>
    <label class="settings-row" data-说明="设置.文字缩放.说明" data-说明标题="设置.文字缩放">
      <span>{{ 文本('设置.文字缩放') }}</span>
      <span class="settings-slider">
        <ControlSlider
          id="display-ui-scale"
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
    <label class="settings-row" data-说明="设置.亮度.说明" data-说明标题="设置.亮度">
      <span>{{ 文本('设置.亮度') }}</span>
      <span class="settings-slider">
        <ControlSlider
          id="settings-brightness"
          :模型值="状态.亮度"
          :最小="亮度范围.最小"
          :最大="亮度范围.最大"
          :步长="1"
          :aria-label="文本('设置.亮度')"
          @update:模型值="保存亮度(Number($event)); 通知设置状态();"
        />
        <output class="settings-value">{{ 状态.亮度 }}%</output>
      </span>
    </label>
    <label class="settings-row" data-说明="设置.对比度.说明" data-说明标题="设置.对比度">
      <span>{{ 文本('设置.对比度') }}</span>
      <ControlSwitch
        id="display-contrast"
        :模型值="状态.对比度"
        :aria-label="文本('设置.对比度')"
        @update:模型值="取设置动作().设置对比度?.($event)"
      />
    </label>
    <label class="settings-row" data-说明="设置.显示坐标.说明" data-说明标题="设置.显示坐标">
      <span>{{ 文本('设置.显示坐标') }}</span>
      <ControlSwitch
        id="settings-coordinates"
        :模型值="状态.坐标"
        :aria-label="文本('设置.显示坐标')"
        @update:模型值="切换坐标"
      />
    </label>
    <label class="settings-row" data-说明="设置.血腥度.说明" data-说明标题="设置.血腥度">
      <span>{{ 文本('设置.血腥度') }}</span>
      <ControlSelect
        id="settings-gore-level"
        :模型值="String(状态.血腥度)"
        :选项="血腥度选项"
        :无障碍标签="文本('设置.血腥度')"
        @update:模型值="切换血腥度"
      />
    </label>
    <label class="settings-row" data-说明="设置.断肢.说明" data-说明标题="设置.断肢">
      <span>{{ 文本('设置.断肢') }}</span>
      <ControlSwitch
        id="settings-dismemberment"
        :模型值="状态.断肢"
        :aria-label="文本('设置.断肢')"
        @update:模型值="切换断肢"
      />
    </label>
    <label class="settings-row" data-说明="设置.雷达说明" data-说明标题="设置.雷达形状">
      <span>{{ 文本('设置.雷达形状') }}</span>
      <ControlSelect
        id="settings-radar-shape"
        :模型值="状态.雷达形状"
        :选项="雷达形状选项"
        :无障碍标签="文本('设置.雷达形状')"
        @update:模型值="切换雷达形状"
      />
    </label>
    <RadarViewSelect />
    <label class="settings-row" data-说明="设置.距离单位.说明" data-说明标题="设置.距离单位">
      <span>{{ 文本('设置.距离单位') }}</span>
      <ControlSelect
        id="settings-distance-unit"
        :模型值="状态.距离单位"
        :选项="距离单位选项"
        :无障碍标签="文本('设置.距离单位')"
        @update:模型值="切换距离单位"
      />
    </label>
    <p class="settings-note">{{ 文本('设置.雷达说明') }}</p>

    <h3>{{ 文本('设置.通知') }}</h3>
    <p class="settings-note">{{ 文本('设置.通知.说明') }}</p>
    <label v-for="通道 in 通知项清单" :key="通道" class="settings-row" :data-说明="`设置.通知.${通道}.说明`" :data-说明标题="`设置.通知.${通道}`">
      <span>{{ 文本(`设置.通知.${通道}`) }}</span>
      <ControlSwitch
        :id="`settings-notify-${通道}`"
        :模型值="状态.通知[通道]"
        :aria-label="文本(`设置.通知.${通道}`)"
        @update:模型值="切换通知(通道, $event)"
      />
    </label>

    <h3>{{ 文本('设置.字幕') }}</h3>
    <p class="settings-note">{{ 文本('设置.字幕.说明') }}</p>
    <label class="settings-row" data-说明="设置.字幕.说明.时机" data-说明标题="设置.字幕.时机">
      <span>{{ 文本('设置.字幕.时机') }}</span>
      <ControlSelect
        id="settings-subtitle-timing"
        :模型值="状态.字幕.时机"
        :选项="字幕时机选项"
        :无障碍标签="文本('设置.字幕.时机')"
        @update:模型值="设字幕时机"
      />
    </label>
    <label class="settings-row" data-说明="设置.字幕.说明.大小" data-说明标题="设置.字幕.大小">
      <span>{{ 文本('设置.字幕.大小') }}</span>
      <ControlSelect
        id="settings-subtitle-size"
        :模型值="状态.字幕.大小"
        :选项="字幕大小选项"
        :无障碍标签="文本('设置.字幕.大小')"
        @update:模型值="设字幕大小"
      />
    </label>
    <label class="settings-row" data-说明="设置.字幕.说明.背景" data-说明标题="设置.字幕.背景">
      <span>{{ 文本('设置.字幕.背景') }}</span>
      <ControlSelect
        id="settings-subtitle-background"
        :模型值="状态.字幕.背景"
        :选项="字幕背景选项"
        :无障碍标签="文本('设置.字幕.背景')"
        @update:模型值="设字幕背景"
      />
    </label>
    <label class="settings-row" data-说明="设置.字幕.说明.说话人名" data-说明标题="设置.字幕.说话人名">
      <span>{{ 文本('设置.字幕.说话人名') }}</span>
      <ControlSwitch
        id="settings-subtitle-speaker"
        :模型值="状态.字幕.说话人名"
        :aria-label="文本('设置.字幕.说话人名')"
        @update:模型值="切换字幕({ 说话人名: $event })"
      />
    </label>
  </div>
</template>
