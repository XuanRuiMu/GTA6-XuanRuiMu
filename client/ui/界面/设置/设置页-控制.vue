<script setup lang="ts">
import { computed, onScopeDispose, ref } from 'vue';
import ControlSlider from '../../控件/控件滑杆.vue';
import ControlSwitch from '../../控件/控件开关.vue';
import ControlSelect from '../../控件/控件下拉.vue';
import { use文本 } from '../../控件/use文本.js';
import { 键位提示, 手柄提示, 触屏提示, 当前键显示 } from '../../../world/js/按键配置.js';
import { 读取失焦释放, 保存失焦释放 } from '../../../world/js/输入设置.js';
import { 读取手柄参数, 保存手柄参数, 手柄参数范围, type 手柄参数 } from '../../手柄参数.js';
import {
  读取手柄映射,
  保存手柄映射,
  恢复默认映射,
  尝试绑定,
  按键名,
  手柄动作列表,
  手柄按键名,
  手柄动作名称键,
  type 手柄动作
} from '../../手柄映射.js';
import { 读取震动设置, 保存震动设置 } from '../../手柄震动.js';
import 输入设置面板 from './输入设置面板.vue';
import 键位设置面板 from './键位设置面板.vue';
import { 设置状态, 通知设置状态, 订阅设置状态 } from './设置状态.js';

const InputSettingsPanel = 输入设置面板;
const KeybindPanel = 键位设置面板;

const 文本 = use文本();
const 取文本 = 文本;
const 版本 = ref(0);
const 取消订阅 = 订阅设置状态(() => { 版本.value += 1; });
onScopeDispose(取消订阅);

const 映射提示 = ref('');

const 状态 = computed(() => {
  void 版本.value;
  return {
    ...设置状态,
    手柄参数: 读取手柄参数(),
    震动: 读取震动设置(),
    映射: 读取手柄映射(),
    失焦释放: 读取失焦释放()
  };
});

const 情境键位说明 = computed(() => {
  void 版本.value;
  const 键帽 = (动作: string): string => {
    const 键 = 当前键显示(动作);
    return 键.length > 0 ? 键.join(' / ') : '—';
  };
  return 取文本('情境.设置.键位')
    .replace('{锁定}', 键帽('情境锁定'))
    .replace('{平静}', 键帽('情境平静'))
    .replace('{敌对}', 键帽('情境敌对'))
    .replace('{额外}', 键帽('情境额外'));
});

const 手柄参数项 = [
  ['摇杆死区', '设置.手柄.摇杆死区', 2],
  ['扳机死区', '设置.手柄.扳机死区', 2],
  ['视角灵敏度', '设置.手柄.视角灵敏度', 2],
  ['瞄准灵敏度', '设置.手柄.瞄准灵敏度', 2],
  ['响应指数', '设置.手柄.响应曲线', 1]
] as const;

const 手柄按键选项 = computed(() => Object.keys(手柄按键名).map(Number).sort((甲, 乙) => 甲 - 乙).map(键 => ({ 值: String(键), 文案: 按键名(键) })));

function 改手柄参数(键: keyof 手柄参数, 值: number): void {
  保存手柄参数({ ...读取手柄参数(), [键]: 值 });
  通知设置状态();
}

function 改震动(部分: { 启用?: boolean; 强度倍率?: number }): void {
  保存震动设置({ ...读取震动设置(), ...部分 });
  通知设置状态();
}

function 改手柄映射(动作: 手柄动作, 键: number): void {
  const 结果 = 尝试绑定(读取手柄映射(), 动作, 键);
  if (!结果.成功) {
    映射提示.value = 取文本('设置.手柄.映射冲突').replace('{动作}', 取文本(手柄动作名称键[结果.冲突动作 ?? 动作]));
    return;
  }
  保存手柄映射(结果.映射);
  映射提示.value = 取文本('设置.手柄.已绑定').replace('{动作}', 取文本(手柄动作名称键[动作])).replace('{键}', 按键名(键));
  通知设置状态();
}

function 恢复手柄默认(): void {
  保存手柄映射(恢复默认映射());
  映射提示.value = 取文本('设置.手柄.已恢复');
  通知设置状态();
}

function 改失焦释放(值: boolean): void {
  保存失焦释放(值);
  通知设置状态();
}
</script>

<template>
  <div class="settings-page-content">
    <p class="settings-note" data-说明="设置.说明.控制" data-说明标题="设置.控制说明">{{ 文本('设置.控制说明') }}</p>
    <InputSettingsPanel />
    <h3 data-说明="设置.按键提示.说明" data-说明标题="设置.键位">{{ 文本('设置.键位') }}</h3>
    <KeybindPanel />
    <table class="settings-table">
      <tbody>
        <tr v-for="项 in 键位提示" :key="项.动作">
          <th scope="row">{{ 文本(项.动作键) }}</th>
          <td><span class="settings-keys"><kbd v-for="键 in 项.键位" :key="键">{{ 键 }}</kbd></span></td>
        </tr>
      </tbody>
    </table>
    <p class="settings-note">{{ 情境键位说明 }}</p>

    <div class="settings-section-head">
      <h3>{{ 文本('设置.手柄') }}</h3>
      <span class="settings-gamepad-state" :data-connected="String(状态.手柄状态.已连接)" :title="状态.手柄状态.名称 || undefined">{{ 文本(状态.手柄状态.已连接 ? '在线' : '离线') }}</span>
    </div>
    <table class="settings-table">
      <tbody>
        <tr v-for="项 in 手柄提示" :key="项.动作键">
          <th scope="row">{{ 文本(项.动作键) }}</th>
          <td><span class="settings-keys"><kbd v-for="键 in 项.键位" :key="键">{{ 键 }}</kbd></span></td>
        </tr>
      </tbody>
    </table>
    <h3>{{ 文本('设置.手柄.游玩参数') }}</h3>
    <label v-for="[键, 文案键, 小数位] in 手柄参数项" :key="键" class="settings-row" data-说明="设置.手柄.游玩参数.说明" :data-说明标题="文案键">
      <span>{{ 文本(文案键) }}</span>
      <span class="settings-slider">
        <ControlSlider
          :id="`settings-gamepad-${键}`"
          :模型值="状态.手柄参数[键]"
          :最小="手柄参数范围[键].最小"
          :最大="手柄参数范围[键].最大"
          :步长="手柄参数范围[键].步长"
          :aria-label="文本(文案键)"
          @update:模型值="改手柄参数(键, Number($event))"
        />
        <output class="settings-value">{{ Number(状态.手柄参数[键]).toFixed(小数位) }}</output>
      </span>
    </label>
    <label class="settings-row" data-说明="设置.手柄.震动.说明" data-说明标题="设置.手柄.震动">
      <span>{{ 文本('设置.手柄.震动') }}</span>
      <ControlSwitch
        id="settings-gamepad-rumble"
        :模型值="状态.震动.启用"
        :aria-label="文本('设置.手柄.震动')"
        @update:模型值="改震动({ 启用: $event })"
      />
    </label>
    <label class="settings-row" data-说明="设置.手柄.震动.说明" data-说明标题="设置.手柄.震动强度">
      <span>{{ 文本('设置.手柄.震动强度') }}</span>
      <span class="settings-slider">
        <ControlSlider
          id="settings-gamepad-rumble-scale"
          :模型值="状态.震动.强度倍率"
          :最小="0"
          :最大="2"
          :步长="0.1"
          :aria-label="文本('设置.手柄.震动强度')"
          @update:模型值="改震动({ 强度倍率: Number($event) })"
        />
        <output class="settings-value">{{ Number(状态.震动.强度倍率).toFixed(1) }}</output>
      </span>
    </label>

    <h3>{{ 文本('设置.手柄.映射') }}</h3>
    <p class="settings-note" role="status">{{ 映射提示 }}</p>
    <table class="settings-table settings-gamepad-map">
      <tbody>
        <tr v-for="动作 in 手柄动作列表" :key="动作">
          <th scope="row">{{ 文本(手柄动作名称键[动作]) }}</th>
          <td>
            <ControlSelect
              :id="`settings-gamepad-bind-${动作}`"
              :模型值="String(状态.映射[动作])"
              :选项="手柄按键选项"
              :无障碍标签="文本(手柄动作名称键[动作])"
              @update:模型值="改手柄映射(动作, Number($event))"
            />
          </td>
        </tr>
      </tbody>
    </table>
    <button id="settings-gamepad-reset" type="button" class="控件-按钮 控件-按钮--次 控件-按钮--中" @click="恢复手柄默认">{{ 文本('设置.手柄.恢复默认') }}</button>

    <h3>{{ 文本('设置.触屏') }}</h3>
    <table class="settings-table">
      <tbody>
        <tr v-for="项 in 触屏提示" :key="项.动作键">
          <th scope="row">{{ 文本(项.动作键) }}</th>
          <td><span class="settings-keys"><kbd v-for="键 in 项.键位" :key="键">{{ 键 }}</kbd></span></td>
        </tr>
      </tbody>
    </table>
    <label class="settings-row" data-说明="设置.失焦释放.说明" data-说明标题="设置.失焦释放">
      <span>{{ 文本('设置.失焦释放') }}</span>
      <ControlSwitch
        id="settings-release-blur"
        :模型值="状态.失焦释放"
        :aria-label="文本('设置.失焦释放')"
        @update:模型值="改失焦释放"
      />
    </label>
  </div>
</template>
