<script setup lang="ts">
import { computed, onScopeDispose, ref } from 'vue';
import { use文本 } from '../../控件/use文本.js';
import { 商店目录, 收购目录 } from '../../../../shared/domain/经济领域.js';
import { 购买判定, 卖出判定, 物品名称, 买价文本 } from '../../经济界面.js';
import { 经济状态, 订阅经济状态, 设置经济商店标签, type 商店界面数据, type 商店动作, type 商店标签 } from './经济状态.js';

const props = defineProps<{ 数据: 商店界面数据; 动作: 商店动作 }>();

const 文本 = use文本();
const 取文本 = 文本;
const 版本 = ref(0);
const 取消订阅 = 订阅经济状态(() => { 版本.value += 1; });
onScopeDispose(取消订阅);

const 买入顺序: readonly string[] = Object.keys(商店目录);
const 卖出顺序: readonly string[] = Object.keys(收购目录);
const 标签们: readonly 商店标签[] = ['买入', '卖出'];

const 商店标签 = computed(() => {
  void 版本.value;
  return 经济状态.商店标签;
});
const 说明可见 = computed(() => {
  void 版本.value;
  return 经济状态.商店说明可见;
});
const 现金文本 = computed(() => 买价文本(props.数据.现金));
const 物品们 = computed(() => {
  const 标签 = 商店标签.value;
  const 货架 = 标签 === '买入' && props.数据.货架 && props.数据.货架.length > 0 ? props.数据.货架 : null;
  const 进度 = 标签 === '买入' ? (货架 ? 买入顺序.filter(物品id => 货架.some(项 => 项.id === 物品id)) : 买入顺序) : 卖出顺序;
  const 可卖持有 = props.数据.已持有.concat(props.数据.背包物品 ?? []);
  const 结果: Array<{ id: string; 名称: string; 标记: string; 价签: string; 禁用: boolean; 提示: string }> = [];
  for (const 物品id of 进度) {
    const 物品 = 标签 === '买入' ? 商店目录[物品id] : 收购目录[物品id];
    if (!物品) continue;
    const 价格 = 标签 === '买入' ? (商店目录[物品id]?.price ?? 0) : (收购目录[物品id]?.回收价 ?? 0);
    const 判定 = 标签 === '买入' ? 购买判定(props.数据.现金, 物品id, props.数据.已持有) : 卖出判定(props.数据.现金, 物品id, 可卖持有);
    const 货架项 = 货架?.find(项 => 项.id === 物品id) ?? null;
    const 售罄 = 货架项 !== null && 货架项.剩余 <= 0;
    const 达限 = 货架项 !== null && 货架项.限购 !== null && 货架项.已购 >= 货架项.限购;
    const 持有 = 标签 === '买入' ? props.数据.已持有.includes(物品id) : 可卖持有.includes(物品id);
    const 标记 = 售罄 ? 取文本('经济.售罄') : 达限 ? 取文本('经济.已达限购') : 持有 ? 取文本('经济.持有中') : 取文本('经济.未持有');
    const 提示 = 售罄 ? 取文本('经济.售罄') : 达限 ? 取文本('经济.已达限购') : (!判定.可做 && 判定.原因键 ? 取文本(判定.原因键) : '');
    结果.push({
      id: 物品id,
      名称: 物品名称(物品id),
      标记,
      价签: `${标签 === '买入' ? '' : '+'}${买价文本(价格)}`,
      禁用: !判定.可做 || 售罄 || 达限,
      提示
    });
  }
  return 结果;
});

function 切换标签(标签: 商店标签): void {
  设置经济商店标签(标签);
}

function 执行(物品id: string): void {
  if (商店标签.value === '买入') props.动作.买入(物品id);
  else props.动作.卖出(物品id);
}
</script>

<template>
  <header class="economy-head">
    <div class="economy-title">
      <strong>{{ 数据.店名 }}</strong>
      <span class="economy-cash">{{ 现金文本 }}</span>
    </div>
    <button class="economy-close" type="button" :aria-label="文本('经济.关闭')" @click="动作.关闭()">×</button>
  </header>
  <div class="economy-tabs" role="tablist">
    <button
      v-for="名称 in 标签们"
      :key="名称"
      class="economy-tab"
      :class="{ active: 商店标签 === 名称 }"
      type="button"
      role="tab"
      :aria-selected="商店标签 === 名称 ? 'true' : 'false'"
      @click="切换标签(名称)"
    >
      {{ 文本(`经济.${名称}`) }}
    </button>
  </div>
  <div class="economy-list" role="list">
    <div v-for="项 in 物品们" :key="项.id" class="economy-row" role="listitem">
      <span class="economy-name">{{ 项.名称 }}</span>
      <span class="economy-tag">{{ 项.标记 }}</span>
      <span class="economy-price">{{ 项.价签 }}</span>
      <button class="economy-action" type="button" :disabled="项.禁用" :title="项.提示 || undefined" @click="执行(项.id)">{{ 文本(`经济.${商店标签}`) }}</button>
    </div>
  </div>
  <p v-if="说明可见" class="economy-note">{{ 文本('经济.商店说明') }}</p>
</template>
