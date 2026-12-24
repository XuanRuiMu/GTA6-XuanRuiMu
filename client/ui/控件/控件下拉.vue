<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  SelectContent,
  SelectIcon,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport
} from '@animate-ui/vue/primitives/reka-ui/select';
import { 过渡 } from './动效配方.js';

type 下拉选项 = {
  值: string;
  文案: string;
  禁用?: boolean;
  分组?: string;
};

const props = withDefaults(defineProps<{
  id?: string;
  模型值?: string;
  选项: 下拉选项[];
  占位?: string;
  搜索?: boolean;
  搜索占位?: string;
  搜索标签?: string;
  自定义过滤?: (选项: 下拉选项, 查询: string) => boolean;
  无障碍标签?: string;
  禁用?: boolean;
}>(), {
  占位: '',
  搜索: false,
  搜索占位: '',
  搜索标签: '',
  禁用: false
});

const emit = defineEmits<{
  'update:模型值': [值: string];
}>();

const triggerClass = '控件-下拉触发器 自绘下拉-触发器';
const contentClass = '控件-下拉浮层 自绘下拉-浮层';
const viewportClass = '控件-下拉视口';
const itemClass = '控件-下拉选项 自绘下拉-选项';
const searchWrapClass = '控件-下拉搜索区';
const searchClass = '控件-下拉搜索 自绘下拉-搜索';
const iconClass = '控件-下拉图标';
const indicatorClass = '控件-下拉勾';
const enterTransition = 过渡.下拉进;
const exitTransition = 过渡.下拉退;

const query = ref('');
const 空值占位 = '__控件下拉_空值__';
const 内部值 = (值: string) => (值 === '' ? 空值占位 : 值);
const 外部值 = (值: string) => (值 === 空值占位 ? '' : 值);
const 含空值选项 = computed(() => props.选项.some(item => item.值 === ''));
const 内部模型 = computed(() => (含空值选项.value && (props.模型值 ?? '') === '' ? 空值占位 : props.模型值));
const modelValue = computed(() => 内部模型.value);
const placeholder = computed(() => props.占位);
const 当前文案 = computed(() => {
  const 命中 = props.选项.find(item => item.值 === props.模型值);
  return 命中?.文案 ?? placeholder.value;
});
const valueText = computed(() => 当前文案.value);
const searchable = computed(() => props.搜索);
const ariaLabel = computed(() => props.无障碍标签);
const triggerId = computed(() => props.id);
const isDisabled = computed(() => props.禁用);
const searchPlaceholder = computed(() => props.搜索占位);
const searchLabel = computed(() => props.搜索标签);
const options = computed(() => props.选项.map(item => ({
  value: 内部值(item.值),
  label: item.文案,
  disabled: item.禁用 ?? false,
  raw: item
})));
const visibleOptions = computed(() => {
  const keyword = query.value.trim().toLowerCase();
  if (!keyword) return options.value;
  if (props.自定义过滤) return options.value.filter(item => props.自定义过滤!(item.raw, query.value));
  return options.value.filter(item => item.label.toLowerCase().includes(keyword));
});

function onUpdate(value: unknown): void {
  emit('update:模型值', 外部值(value == null ? '' : String(value)));
}

function onSearchInput(event: Event): void {
  query.value = (event.target as HTMLInputElement).value;
}
</script>

<template>
  <SelectRoot :model-value="modelValue" :disabled="isDisabled" @update:model-value="onUpdate">
    <SelectTrigger :id="triggerId" :class="triggerClass" :aria-label="ariaLabel">
      <SelectValue :key="valueText" :placeholder="placeholder">{{ valueText }}</SelectValue>
      <SelectIcon :class="iconClass" aria-hidden="true">▾</SelectIcon>
    </SelectTrigger>
    <SelectPortal>
      <SelectContent
        :class="contentClass"
        position="popper"
        :side-offset="6"
        :transition="enterTransition"
        :exit-transition="exitTransition"
      >
        <div v-if="searchable" :class="searchWrapClass">
          <input :class="searchClass" :value="query" :placeholder="searchPlaceholder" :aria-label="searchLabel" @input="onSearchInput" />
        </div>
        <SelectViewport :class="viewportClass">
          <SelectItem
            v-for="item in visibleOptions"
            :key="`${item.value}-${item.label}`"
            :value="item.value"
            :disabled="item.disabled"
            :class="itemClass"
          >
            <SelectItemText>{{ item.label }}</SelectItemText>
            <SelectItemIndicator :class="indicatorClass">✓</SelectItemIndicator>
          </SelectItem>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>
