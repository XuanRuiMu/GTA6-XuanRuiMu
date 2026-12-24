<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { use文本 } from '../../控件/use文本.js';
import { 赌桌限额, type 赌场游戏 } from '../../../../shared/domain/赌场领域.js';
import { 筹码买入上限, 筹码兑换上限, 筹码买入判定, 筹码兑换判定, 赌桌判定, 买价文本 } from '../../经济界面.js';
import { 设置经济提示, type 赌场界面数据, type 赌场动作 } from './经济状态.js';

const props = defineProps<{ 数据: 赌场界面数据; 动作: 赌场动作 }>();

const 文本 = use文本();
const 取文本 = 文本;

const 赌桌顺序: ReadonlyArray<{ id: string; 键: string }> = [
  { id: 'blackjack', 键: '经济.二十一点' },
  { id: 'roulette', 键: '经济.轮盘' },
  { id: 'slots', 键: '经济.老虎机' },
  { id: 'wheel', 键: '经济.幸运转盘' }
];

const 买入上限 = computed(() => 筹码买入上限(props.数据.现金, props.数据.筹码));
const 兑换上限 = computed(() => 筹码兑换上限(props.数据.筹码));
const 现金文本 = computed(() => 买价文本(props.数据.现金));
const 筹码文本 = computed(() => Math.max(0, Math.floor(props.数据.筹码)).toLocaleString('en-US'));

const 买入金额 = ref('0');
const 兑换金额 = ref('0');
const 下注金额 = ref<Record<string, string>>({});

function 默认买入(): string {
  const 上限 = 买入上限.value;
  return String(上限 > 0 ? Math.min(100, 上限) : 0);
}
function 默认兑换(): string {
  const 上限 = 兑换上限.value;
  return String(上限 > 0 ? Math.min(100, 上限) : 0);
}
function 默认下注(id: string): string {
  const 限额 = 赌桌限额[id as 赌场游戏];
  return String(限额 ? Math.min(限额.maximum, Math.max(限额.minimum, 100)) : 0);
}
function 重置输入(): void {
  买入金额.value = 默认买入();
  兑换金额.value = 默认兑换();
  const 下注: Record<string, string> = {};
  for (const 项 of 赌桌顺序) 下注[项.id] = 默认下注(项.id);
  下注金额.value = 下注;
}
watch(() => props.数据, 重置输入, { immediate: true });

function 限额(id: string): { minimum: number; maximum: number } | null {
  return 赌桌限额[id as 赌场游戏] ?? null;
}
function 范围文本(id: string): string {
  const 项 = 限额(id);
  return 项 ? `${项.minimum.toLocaleString('en-US')}–${项.maximum.toLocaleString('en-US')}` : 取文本('经济.未开放');
}
function 买入筹码(): void {
  const 判定 = 筹码买入判定(买入金额.value, props.数据.现金, props.数据.筹码);
  if (!判定.可做) { 设置经济提示(取文本(判定.原因键)); return; }
  props.动作.买入筹码(Math.floor(Number(买入金额.value)));
}
function 兑换筹码(): void {
  const 判定 = 筹码兑换判定(兑换金额.value, props.数据.筹码);
  if (!判定.可做) { 设置经济提示(取文本(判定.原因键)); return; }
  props.动作.兑换筹码(Math.floor(Number(兑换金额.value)));
}
function 开局(id: string): void {
  const 判定 = 赌桌判定(id, 下注金额.value[id] ?? '', props.数据.筹码);
  if (!判定.可做) { 设置经济提示(取文本(判定.原因键)); return; }
  props.动作.开局(id, Math.floor(Number(下注金额.value[id])));
}
</script>

<template>
  <header class="economy-head">
    <div class="economy-title">
      <strong>{{ 文本('经济.赌场') }}</strong>
      <span class="economy-cash">{{ 现金文本 }}</span>
      <span class="economy-chips">{{ 文本('经济.筹码') }} {{ 筹码文本 }}</span>
    </div>
    <button class="economy-close" type="button" :aria-label="文本('经济.关闭')" @click="动作.关闭()">×</button>
  </header>
  <div class="economy-exchange">
    <span>{{ 文本('经济.买入筹码') }}</span>
    <input id="economy-chip-buy" v-model="买入金额" class="economy-amount" type="number" min="1" :max="Math.max(1, 买入上限)" step="1" />
    <button id="economy-chip-buy-action" class="economy-action" type="button" :disabled="买入上限 <= 0" @click="买入筹码">{{ 文本('经济.买入筹码') }}</button>
    <span>{{ 文本('经济.兑换筹码') }}</span>
    <input id="economy-chip-cashout" v-model="兑换金额" class="economy-amount" type="number" min="1" :max="Math.max(1, 兑换上限)" step="1" />
    <button id="economy-chip-cashout-action" class="economy-action" type="button" :disabled="兑换上限 <= 0" @click="兑换筹码">{{ 文本('经济.兑换筹码') }}</button>
  </div>
  <div class="economy-tables" role="list">
    <div v-for="项 in 赌桌顺序" :key="项.id" class="economy-row" role="listitem" :data-game="项.id">
      <span class="economy-name">{{ 文本(项.键) }}</span>
      <span class="economy-tag">{{ 范围文本(项.id) }}</span>
      <input v-model="下注金额[项.id]" class="economy-amount" type="number" :min="限额(项.id)?.minimum ?? 1" :max="限额(项.id)?.maximum ?? 1" step="1" :data-赌桌下注="项.id" />
      <button class="economy-action economy-play" type="button" :disabled="!限额(项.id)" @click="开局(项.id)">{{ 文本('经济.开始') }}</button>
    </div>
  </div>
  <p class="economy-note">{{ 文本('经济.赌场说明') }}</p>
</template>
