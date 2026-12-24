<script setup lang="ts">
import { computed, onScopeDispose, reactive, ref, watch } from 'vue';
import ControlSelect from '../../控件/控件下拉.vue';
import ControlSwitch from '../../控件/控件开关.vue';
import { use文本 } from '../../控件/use文本.js';
import {
  画质输入,
  应用画质输入,
  应用画质档位,
  应用画质细项,
  分辨率缩放选项,
  画质细项文案键,
  画质选择列表,
  画质建议文案键,
  取画质建议文案,
  帧率选项
} from '../../画质设置.js';
import { 解析画质档位 } from '../../../../shared/domain/画质档.js';
import { 设置状态, 通知设置状态, 订阅设置状态, 取设置动作 } from './设置状态.js';

const 文本 = use文本();
const 取文本 = 文本;
const 版本 = ref(0);
const 取消订阅 = 订阅设置状态(() => { 版本.value += 1; });
onScopeDispose(取消订阅);

const 状态 = computed(() => {
  void 版本.value;
  return { ...设置状态, 画质: 画质输入() };
});

const 开关值 = reactive<Record<string, boolean>>({ ...画质输入().偏好开关 });

function 同步画质控件(): void {
  const 偏好开关 = 画质输入().偏好开关 as Record<string, boolean>;
  for (const 键 of Object.keys(开关值)) 开关值[键] = 偏好开关[键] !== false;
}

watch(版本, 同步画质控件);

const 建议可见 = computed(() => {
  const 建议档位 = 解析画质档位(状态.value.画质建议?.建议档位);
  return Boolean(建议档位) && !状态.value.画质.自适应;
});
const 建议文案 = computed(() => 取画质建议文案(状态.value.画质建议));
const 档位选项 = computed(() => 画质选择列表().map(项 => ({ 值: 项.值, 文案: 取文本(项.文案键) })));
const 帧率选项们 = computed(() => 帧率选项.map(值 => ({ 值: String(值), 文案: 值 === 0 ? 取文本('画质.不限制') : `${值} FPS` })));
const 缩放选项 = computed(() => 分辨率缩放选项.map(值 => ({ 值: String(值), 文案: `${Math.round(值 * 100)}%` })));

const 画质开关项 = [
  ['settings-shadows', '画质.阴影', '阴影'],
  ['settings-reflections', '画质.反射', '反射'],
  ['settings-ao', '画质.环境光遮蔽', '环境光遮蔽'],
  ['settings-bloom', '画质.光晕', '泛光'],
  ['settings-clouds', 画质细项文案键.云, '云'],
  ['settings-particles', 画质细项文案键.粒子, '粒子'],
  ['settings-vegetation', 画质细项文案键.植被, '植被'],
  ['settings-motion-blur', '画质.运动模糊', '运动模糊']
] as const;

function 读开关(键: string): boolean {
  return 开关值[键] === true;
}

function 提交画质(帧率值: number): void {
  应用画质输入({
    档位: 画质输入().选择,
    帧率: 帧率值,
    开关: {
      阴影: 读开关('阴影'),
      反射: 读开关('反射'),
      环境光遮蔽: 读开关('环境光遮蔽'),
      泛光: 读开关('泛光'),
      云: 读开关('云'),
      粒子: 读开关('粒子'),
      植被: 读开关('植被'),
      运动模糊: 读开关('运动模糊')
    },
    自适应: 画质输入().自适应,
    缩放比例: 画质输入().缩放比例
  });
  同步画质控件();
  通知设置状态();
}

function 切换档位(值: string): void {
  应用画质档位(值);
  同步画质控件();
  通知设置状态();
}

function 切换帧率(值: string): void {
  提交画质(Number(值));
}

function 切换自适应(值: boolean): void {
  应用画质细项({ 自适应: 值 });
  同步画质控件();
  通知设置状态();
}

function 切换缩放(值: string): void {
  应用画质细项({ 缩放比例: Number(值) });
  通知设置状态();
}

function 切换开关(属性: string, 值: boolean): void {
  开关值[属性] = 值;
  提交画质(画质输入().帧率);
}

function 一键(): void {
  应用画质档位(画质输入().档位);
  同步画质控件();
  通知设置状态();
}

function 采纳建议(): boolean {
  const 建议档位 = 解析画质档位(状态.value.画质建议?.建议档位);
  if (!建议档位) return false;
  应用画质档位(建议档位);
  取设置动作().采纳画质建议?.();
  同步画质控件();
  通知设置状态();
  return true;
}
</script>

<template>
  <div class="settings-page-content">
    <label class="settings-row" data-说明="画质.档次.说明" data-说明标题="画质.档次">
      <span>{{ 文本('画质.档次') }}</span>
      <ControlSelect
        id="settings-quality-preset"
        :模型值="状态.画质.选择"
        :选项="档位选项"
        :无障碍标签="文本('画质.档次')"
        @update:模型值="切换档位"
      />
    </label>
    <div id="settings-quality-suggest" class="settings-row settings-quality-suggest" :hidden="!建议可见">
      <span id="settings-quality-suggest-text">{{ 建议文案 }}</span>
      <button id="settings-quality-suggest-apply" type="button" class="控件-按钮 控件-按钮--主 控件-按钮--中" @click="采纳建议">{{ 文本(画质建议文案键.一键) }}</button>
    </div>
    <button id="settings-quality-apply" type="button" class="settings-focus-demo 控件-按钮 控件-按钮--次 控件-按钮--中" @click="一键">{{ 文本('画质.一键档位') }}</button>
    <label class="settings-row" data-说明="画质.帧率上限.说明" data-说明标题="画质.帧率上限">
      <span>{{ 文本('画质.帧率上限') }}</span>
      <ControlSelect
        id="settings-fps"
        :模型值="String(状态.画质.帧率)"
        :选项="帧率选项们"
        :无障碍标签="文本('画质.帧率上限')"
        @update:模型值="切换帧率"
      />
    </label>
    <label class="settings-row" data-说明="画质.自适应画质.说明" data-说明标题="画质.自适应画质">
      <span>{{ 文本('画质.自适应画质') }}</span>
      <ControlSwitch
        id="settings-adaptive"
        :模型值="状态.画质.自适应"
        :aria-label="文本('画质.自适应画质')"
        @update:模型值="切换自适应"
      />
    </label>
    <label class="settings-row" data-说明="画质.分辨率缩放.说明" data-说明标题="画质.分辨率缩放">
      <span>{{ 文本('画质.分辨率缩放') }}</span>
      <ControlSelect
        id="settings-render-scale"
        :模型值="String(状态.画质.缩放比例)"
        :选项="缩放选项"
        :无障碍标签="文本('画质.分辨率缩放')"
        @update:模型值="切换缩放"
      />
    </label>
    <label v-for="[id, 键名, 属性] in 画质开关项" :key="id" class="settings-row" :data-说明="`${键名}.说明`" :data-说明标题="键名">
      <span>{{ 文本(键名) }}</span>
      <ControlSwitch
        :id="id"
        :模型值="开关值[属性]"
        :aria-label="文本(键名)"
        @update:模型值="切换开关(属性, $event)"
      />
    </label>
  </div>
</template>
