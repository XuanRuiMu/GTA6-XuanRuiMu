<script setup lang="ts">
import { computed, onScopeDispose, ref } from 'vue';
import { 引导状态, 执行引导下一步, 执行引导关闭, 订阅引导状态 } from './引导状态.js';
import { 引导步骤列表 } from '../../设置数据.js';
import { use文本 } from '../../控件/use文本.js';

const 文本 = use文本();
const 版本 = ref(0);
const 取消订阅 = 订阅引导状态(() => { 版本.value += 1; });
onScopeDispose(取消订阅);

const 可见 = computed(() => {
  void 版本.value;
  return 引导状态.可见;
});
const 当前步骤 = computed(() => {
  void 版本.value;
  const 步骤 = 引导步骤列表[引导状态.步骤];
  if (!步骤) return null;
  const 标题 = 文本(步骤.titleKey);
  const 正文 = 步骤.正文 ? 步骤.正文() : 文本(步骤.bodyKey);
  const 动作 = 文本(步骤.actionKey);
  return { 标题, 正文, 动作 };
});
const 标题 = computed(() => 当前步骤.value?.标题 ?? 文本('引导.探索标题'));
const 关闭标签 = computed(() => 文本('引导.关闭'));
const 跳过标签 = computed(() => 文本('引导.跳过'));

function 下一步(): void {
  执行引导下一步();
}

function 关闭(): void {
  执行引导关闭();
}
</script>

<template>
  <section
    id="tutorial-panel"
    class="tutorial-panel 控件-卡片 控件-卡片--面板"
    :class="{ hidden: !可见 }"
    data-i18n-aria="引导.探索标题"
    :aria-label="标题"
  >
    <button
      id="tutorial-close"
      type="button"
      class="tutorial-close 控件-按钮 控件-按钮--幽灵 控件-按钮--中"
      data-i18n-aria="引导.关闭"
      :aria-label="关闭标签"
      @click="关闭"
    >
      ×
    </button>
    <h2 id="tutorial-title">{{ 当前步骤?.标题 }}</h2>
    <p id="tutorial-body">{{ 当前步骤?.正文 }}</p>
    <button
      id="tutorial-next"
      type="button"
      class="控件-按钮 控件-按钮--主 控件-按钮--中"
      @click="下一步"
    >
      {{ 当前步骤?.动作 }}
    </button>
    <button
      id="tutorial-skip"
      type="button"
      class="控件-按钮 控件-按钮--次 控件-按钮--中"
      data-i18n-aria="引导.跳过"
      :aria-label="跳过标签"
      @click="关闭"
    >
      {{ 跳过标签 }}
    </button>
  </section>
</template>
