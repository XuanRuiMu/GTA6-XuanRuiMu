<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import ControlToggleGroup from '../../控件/控件切换组.vue';
import ControlSelect from '../../控件/控件下拉.vue';
import ControlSlider from '../../控件/控件滑杆.vue';
import { use文本 } from '../../控件/use文本.js';
import { 输入设备页签, type 输入方案页签 } from '../../键位设置.js';
import { 按键显示名, 事件键码, 读取绑定, 保存绑定, 恢复默认绑定, 检测冲突 as 检测当前绑定冲突 } from '../../../input/绑定.js';
import {
  可改键动作列表,
  取动作元数据,
  尝试改绑,
  追加绑定,
  解除绑定,
  导出方案,
  导入方案,
  是保留键
} from '../../../../shared/domain/输入方案.js';
import {
  手柄动作列表,
  手柄动作名称键,
  读取手柄映射,
  保存手柄映射,
  尝试绑定 as 尝试手柄绑定,
  恢复默认映射,
  按键名,
  type 手柄动作
} from '../../手柄映射.js';
import {
  读取可访问性偏好,
  保存可访问性偏好,
  触屏按钮大小范围,
  触屏透明度范围,
  界面缩放范围,
  震动强度范围,
  色盲模式列表,
  字号档列表,
  字幕背景列表,
  减少动效模式列表,
  持握方式列表,
  type 可访问性偏好
} from '../../../../shared/domain/可访问性偏好.js';
import { 应用可访问性偏好 } from '../../主题.js';
import { 通知设置状态, 订阅设置状态 } from './设置状态.js';

const 文本 = use文本();
const 取文本 = 文本;
const 版本 = ref(0);
const 取消订阅 = 订阅设置状态(() => { 版本.value += 1; });
onBeforeUnmount(取消订阅);

const 当前页签 = ref<输入方案页签>('键鼠');
const 提示 = ref('');
const 导入文本 = ref('');
const 捕获中 = ref<{ 动作: string; 追加: boolean } | null>(null);
const 手柄捕获中 = ref<{ 动作: 手柄动作 } | null>(null);

const 页签选项 = computed(() => 输入设备页签.map(页签 => ({ 值: 页签, 文案: 取文本(`设置.键位.页签.${页签}`) })));
const 绑定 = computed(() => {
  void 版本.value;
  return 读取绑定() as Record<string, string[]>;
});
const 冲突集 = computed(() => {
  const 集 = new Set<string>();
  for (const 项 of 检测当前绑定冲突(绑定.value)) {
    集.add(项.动作);
    集.add(项.冲突动作);
  }
  return 集;
});
const 映射 = computed(() => {
  void 版本.value;
  return 读取手柄映射();
});
const 偏好 = computed(() => {
  void 版本.value;
  return 读取可访问性偏好();
});
const 持握选项 = computed(() => 持握方式列表.map(方式 => ({ 值: 方式, 文案: 取文本(`设置.键位.持握.${方式}`) })));
const 色盲选项 = computed(() => 色盲模式列表.map(值 => ({ 值, 文案: 取文本(`设置.无障碍.色盲.${值}`) })));
const 动效选项 = computed(() => 减少动效模式列表.map(值 => ({ 值, 文案: 取文本(`设置.无障碍.减少动效.${值}`) })));
const 字号选项 = computed(() => 字号档列表.map(值 => ({ 值, 文案: 取文本(`设置.无障碍.字幕字号.${值}`) })));
const 背景选项 = computed(() => 字幕背景列表.map(值 => ({ 值, 文案: 取文本(`设置.无障碍.字幕背景.${值}`) })));

function 切换页签(值: string | string[]): void {
  if (typeof 值 === 'string' && 输入设备页签.includes(值 as 输入方案页签)) 当前页签.value = 值 as 输入方案页签;
}

function 绑定按钮文案(键组: readonly string[]): string {
  return 键组.length > 0 ? 键组.map(按键显示名).join(' / ') : 取文本('设置.键位.未绑定');
}

function 改键按钮文案(动作: string, 追加: boolean): string {
  if (捕获中.value && 捕获中.value.动作 === 动作 && 捕获中.value.追加 === 追加) return 取文本('设置.键位.按下新键');
  return 追加 ? 取文本('设置.键位.添加绑定') : 绑定按钮文案(绑定.value[动作] ?? []);
}

function 开始捕获键盘(动作: string, 追加: boolean): void {
  捕获中.value = { 动作, 追加 };
}

function 捕获键盘(事件: Event): void {
  if (!捕获中.value) return;
  事件.preventDefault();
  事件.stopImmediatePropagation();
  const { 动作, 追加 } = 捕获中.value;
  const 码 = 事件键码(事件);
  捕获中.value = null;
  if (!码 || 码 === 'Escape') return;
  if (是保留键(码)) {
    提示.value = 取文本('设置.键位.保留键').replace('{键}', 按键显示名(码));
    return;
  }
  const 当前 = 读取绑定();
  const 结果 = 追加 ? 追加绑定(当前, 动作, 码) : 尝试改绑(当前, 动作, [码]);
  if (!结果.成功) {
    const 冲突名 = 结果.冲突动作 ? 取文本(取动作元数据(结果.冲突动作)?.名称键 ?? '') : '';
    提示.value = 结果.原因 === '重复' ? 取文本('设置.键位.重复') : 取文本('设置.键位.冲突').replace('{动作}', 冲突名);
    return;
  }
  保存绑定(结果.方案);
  提示.value = 追加
    ? 取文本('设置.键位.已追加').replace('{键}', 按键显示名(码))
    : 取文本('设置.键位.已绑定').replace('{动作}', 取文本(取动作元数据(动作)?.名称键 ?? '')).replace('{键}', 按键显示名(码));
  通知设置状态();
}

function 解除(动作: string, 码: string): void {
  const 结果 = 解除绑定(读取绑定(), 动作, 码);
  if (!结果.成功) return;
  保存绑定(结果.方案);
  提示.value = 取文本('设置.键位.已解除').replace('{键}', 按键显示名(码));
  通知设置状态();
}

function 恢复键鼠默认(): void {
  保存绑定(恢复默认绑定());
  提示.value = 取文本('设置.键位.已恢复');
  通知设置状态();
}

function 导出(): void {
  导入文本.value = 导出方案(读取绑定());
  提示.value = 取文本('设置.键位.已导出');
}

function 导入(): void {
  const 结果 = 导入方案(导入文本.value);
  if (!结果.成功) {
    提示.value = 取文本('设置.键位.导入失败');
    return;
  }
  保存绑定(结果.方案);
  提示.value = 取文本('设置.键位.已导入');
  通知设置状态();
}

let 手柄计时: number | null = null;
let 手柄超时: number | null = null;

function 停手柄捕获(): void {
  if (手柄计时 !== null) window.clearInterval(手柄计时);
  if (手柄超时 !== null) window.clearTimeout(手柄超时);
  手柄计时 = null;
  手柄超时 = null;
  手柄捕获中.value = null;
}

function 开始捕获手柄(动作: 手柄动作): void {
  停手柄捕获();
  手柄捕获中.value = { 动作 };
  手柄计时 = window.setInterval(() => {
    const pads = navigator.getGamepads?.() ?? [];
    for (const pad of pads) {
      if (!pad?.connected) continue;
      for (let 序 = 0; 序 < (pad.buttons?.length ?? 0); 序 += 1) {
        if (!pad.buttons[序]?.pressed) continue;
        停手柄捕获();
        const 结果 = 尝试手柄绑定(读取手柄映射(), 动作, 序);
        if (!结果.成功) {
          提示.value = 取文本('设置.键位.冲突').replace('{动作}', 取文本(手柄动作名称键[结果.冲突动作 ?? 动作]));
          return;
        }
        保存手柄映射(结果.映射);
        提示.value = 取文本('设置.键位.已绑定').replace('{动作}', 取文本(手柄动作名称键[动作])).replace('{键}', 按键名(序));
        通知设置状态();
        return;
      }
    }
  }, 40);
  手柄超时 = window.setTimeout(停手柄捕获, 2400);
}

function 恢复手柄默认(): void {
  保存手柄映射(恢复默认映射());
  提示.value = 取文本('设置.键位.已恢复');
  通知设置状态();
}

function 设持握(值: string): void { 保存并应用({ 持握: 值 as 可访问性偏好['持握'] }); }
function 设色盲(值: string): void { 保存并应用({ 色盲模式: 值 as 可访问性偏好['色盲模式'] }); }
function 设动效(值: string): void { 保存并应用({ 减少动效: 值 as 可访问性偏好['减少动效'] }); }
function 设字号(值: string): void { 保存并应用({ 字幕字号: 值 as 可访问性偏好['字幕字号'] }); }
function 设背景(值: string): void { 保存并应用({ 字幕背景: 值 as 可访问性偏好['字幕背景'] }); }

function 保存并应用(部分: Partial<可访问性偏好>): void {
  const 下一个 = 保存可访问性偏好({ ...读取可访问性偏好(), ...部分 });
  应用可访问性偏好(下一个);
  通知设置状态();
}

onMounted(() => {
  window.addEventListener('keydown', 捕获键盘, true);
  window.addEventListener('pointerdown', 捕获键盘, true);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', 捕获键盘, true);
  window.removeEventListener('pointerdown', 捕获键盘, true);
  停手柄捕获();
});
</script>

<template>
  <div class="键位设置区块">
    <ControlToggleGroup id="键位设置-页签" :模型值="当前页签" :选项="页签选项" @update:模型值="切换页签" />
    <p class="settings-note 键位设置提示" role="status">{{ 提示 || 文本('设置.键位.说明') }}</p>
    <div class="键位设置内容">
      <template v-if="当前页签 === '键鼠'">
        <h3>{{ 文本('设置.输入.改键') }}</h3>
        <p class="settings-note">{{ 文本('设置.输入.改键说明') }}</p>
        <table class="settings-table 键位设置表">
          <tbody>
            <tr v-for="动作 in 可改键动作列表" :key="动作" :data-动作="动作" :class="{ 'is-conflict': 冲突集.has(动作) }">
              <th scope="row">{{ 文本(取动作元数据(动作)?.名称键 ?? '') }}</th>
              <td class="键位设置键列">
                <button
                  v-for="码 in 绑定[动作] ?? []"
                  :key="码"
                  type="button"
                  class="键位设置键"
                  :data-绑定动作="动作"
                  :data-绑定键="码"
                  :title="文本('设置.键位.解除绑定')"
                  @click="解除(动作, 码)"
                >
                  {{ 按键显示名(码) }}
                </button>
                <button
                  :id="`键位设置-${动作}`"
                  type="button"
                  class="键位设置改键 输入改键键"
                  :class="{ 'is-capturing': 捕获中?.动作 === 动作 && 捕获中?.追加 === false }"
                  @click="开始捕获键盘(动作, false)"
                >
                  {{ 改键按钮文案(动作, false) }}
                </button>
                <button
                  type="button"
                  class="键位设置追加 输入改键键"
                  :class="{ 'is-capturing': 捕获中?.动作 === 动作 && 捕获中?.追加 === true }"
                  @click="开始捕获键盘(动作, true)"
                >
                  {{ 改键按钮文案(动作, true) }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <div class="键位设置操作">
          <button id="键位设置-恢复默认" type="button" class="控件-按钮 控件-按钮--次 控件-按钮--中" @click="恢复键鼠默认">{{ 文本('设置.键位.恢复默认') }}</button>
          <button type="button" class="控件-按钮 控件-按钮--次 控件-按钮--中" @click="导出">{{ 文本('设置.键位.导出') }}</button>
          <button type="button" class="控件-按钮 控件-按钮--次 控件-按钮--中" @click="导入">{{ 文本('设置.键位.导入') }}</button>
        </div>
        <textarea v-model="导入文本" class="键位设置导入文本" :aria-label="文本('设置.键位.导入导出')"></textarea>
        <p class="settings-note">{{ 文本('设置.键位.保留键说明') }}</p>
      </template>
      <template v-else-if="当前页签 === '手柄'">
        <table class="settings-table 键位设置表">
          <tbody>
            <tr v-for="动作 in 手柄动作列表" :key="动作">
              <th scope="row">{{ 文本(手柄动作名称键[动作]) }}</th>
              <td>
                <button
                  type="button"
                  class="键位设置键"
                  :data-绑定动作="动作"
                  :class="{ 'is-capturing': 手柄捕获中?.动作 === 动作 }"
                  @click="开始捕获手柄(动作)"
                >
                  {{ 手柄捕获中?.动作 === 动作 ? 文本('设置.键位.按下手柄键') : 按键名(映射[动作]) }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <div class="键位设置操作">
          <button type="button" class="控件-按钮 控件-按钮--次 控件-按钮--中" @click="恢复手柄默认">{{ 文本('设置.键位.恢复默认') }}</button>
        </div>
      </template>
      <template v-else>
        <p class="settings-note">{{ 文本('设置.键位.触屏说明') }}</p>
        <label class="settings-row">
          <span>{{ 文本('设置.键位.触屏按钮大小') }}</span>
          <span class="settings-slider">
            <ControlSlider
              id="键位设置-触屏大小"
              :模型值="偏好.触屏按钮大小"
              :最小="触屏按钮大小范围.最小"
              :最大="触屏按钮大小范围.最大"
              :步长="触屏按钮大小范围.步长"
              :aria-label="文本('设置.键位.触屏按钮大小')"
              @update:模型值="保存并应用({ 触屏按钮大小: Number($event) })"
            />
            <output class="settings-value">{{ 偏好.触屏按钮大小 }} px</output>
          </span>
        </label>
        <label class="settings-row">
          <span>{{ 文本('设置.键位.触屏透明度') }}</span>
          <span class="settings-slider">
            <ControlSlider
              id="键位设置-触屏透明度"
              :模型值="偏好.触屏按钮透明度"
              :最小="触屏透明度范围.最小"
              :最大="触屏透明度范围.最大"
              :步长="触屏透明度范围.步长"
              :aria-label="文本('设置.键位.触屏透明度')"
              @update:模型值="保存并应用({ 触屏按钮透明度: Number($event) })"
            />
            <output class="settings-value">{{ Number(偏好.触屏按钮透明度).toFixed(2) }}</output>
          </span>
        </label>
        <label class="settings-row">
          <span>{{ 文本('设置.键位.持握') }}</span>
          <ControlSelect
            id="键位设置-持握"
            :模型值="偏好.持握"
            :选项="持握选项"
            :无障碍标签="文本('设置.键位.持握')"
            @update:模型值="设持握"
          />
        </label>
        <label class="settings-row">
          <span>{{ 文本('设置.无障碍.界面缩放') }}</span>
          <span class="settings-slider">
            <ControlSlider
              id="键位设置-界面缩放"
              :模型值="偏好.界面缩放"
              :最小="界面缩放范围.最小"
              :最大="界面缩放范围.最大"
              :步长="界面缩放范围.步长"
              :aria-label="文本('设置.无障碍.界面缩放')"
              @update:模型值="保存并应用({ 界面缩放: Number($event) })"
            />
            <output class="settings-value">{{ Math.round(偏好.界面缩放 * 100) }}%</output>
          </span>
        </label>
        <label class="settings-row">
          <span>{{ 文本('设置.无障碍.震动强度') }}</span>
          <span class="settings-slider">
            <ControlSlider
              id="键位设置-震动强度"
              :模型值="偏好.震动强度"
              :最小="震动强度范围.最小"
              :最大="震动强度范围.最大"
              :步长="震动强度范围.步长"
              :aria-label="文本('设置.无障碍.震动强度')"
              @update:模型值="保存并应用({ 震动强度: Number($event) })"
            />
            <output class="settings-value">{{ Math.round(偏好.震动强度 * 100) }}%</output>
          </span>
        </label>
        <label class="settings-row">
          <span>{{ 文本('设置.无障碍.色盲') }}</span>
          <ControlSelect
            id="键位设置-色盲"
            :模型值="偏好.色盲模式"
            :选项="色盲选项"
            :无障碍标签="文本('设置.无障碍.色盲')"
            @update:模型值="设色盲"
          />
        </label>
        <label class="settings-row">
          <span>{{ 文本('设置.无障碍.减少动效') }}</span>
          <ControlSelect
            id="键位设置-减少动效"
            :模型值="偏好.减少动效"
            :选项="动效选项"
            :无障碍标签="文本('设置.无障碍.减少动效')"
            @update:模型值="设动效"
          />
        </label>
        <label class="settings-row">
          <span>{{ 文本('设置.无障碍.字幕字号') }}</span>
          <ControlSelect
            id="键位设置-字幕字号"
            :模型值="偏好.字幕字号"
            :选项="字号选项"
            :无障碍标签="文本('设置.无障碍.字幕字号')"
            @update:模型值="设字号"
          />
        </label>
        <label class="settings-row">
          <span>{{ 文本('设置.无障碍.字幕背景') }}</span>
          <ControlSelect
            id="键位设置-字幕背景"
            :模型值="偏好.字幕背景"
            :选项="背景选项"
            :无障碍标签="文本('设置.无障碍.字幕背景')"
            @update:模型值="设背景"
          />
        </label>
      </template>
    </div>
  </div>
</template>
