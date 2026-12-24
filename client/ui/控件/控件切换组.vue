<script setup lang="ts">
import { computed } from 'vue';
import { ToggleGroupItem, ToggleGroupRoot } from '@animate-ui/vue/primitives/reka-ui/toggle-group';
import { 弹簧 } from './动效配方.js';

type 切换选项 = {
  值: string;
  文案: string;
  禁用?: boolean;
  图标?: string;
};

const props = withDefaults(defineProps<{
  模型值?: string | string[];
  选项: 切换选项[];
  允许空?: boolean;
  类型?: 'single' | 'multiple';
}>(), {
  允许空: false
});

const emit = defineEmits<{
  'update:模型值': [值: string | string[]];
}>();

const rootClass = '控件-切换组';
const itemClass = '控件-切换组项';
const itemTransition = 弹簧.选中;

const groupType = computed(() => props.类型 ?? (Array.isArray(props.模型值) ? 'multiple' : 'single'));
const model = computed(() => {
  if (groupType.value === 'multiple') return Array.isArray(props.模型值) ? props.模型值 : [];
  return typeof props.模型值 === 'string' ? props.模型值 : '';
});
const items = computed(() => props.选项.map(item => ({
  value: item.值,
  label: item.文案,
  disabled: item.禁用 ?? false,
  icon: item.图标 ?? ''
})));

function onUpdate(value: unknown): void {
  if (Array.isArray(value)) {
    emit('update:模型值', value.map(item => String(item)));
    return;
  }
  const text = value == null ? '' : String(value);
  if (groupType.value === 'single' && text === '' && !props.允许空) return;
  emit('update:模型值', text);
}
</script>

<template>
  <ToggleGroupRoot :model-value="model" :type="groupType" :class="rootClass" @update:model-value="onUpdate">
    <ToggleGroupItem
      v-for="item in items"
      :key="item.value"
      :value="item.value"
      :disabled="item.disabled"
      :class="itemClass"
      :transition="itemTransition"
    >
      <span v-if="item.icon" :class="item.icon" aria-hidden="true"></span>
      {{ item.label }}
    </ToggleGroupItem>
  </ToggleGroupRoot>
</template>
