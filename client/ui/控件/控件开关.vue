<script setup lang="ts">
import { computed } from 'vue';
import { SwitchRoot, SwitchThumb } from '@animate-ui/vue/primitives/reka-ui/switch';
import { 弹簧 } from './动效配方.js';

const props = withDefaults(defineProps<{
  模型值?: boolean;
  禁用?: boolean;
  标签id?: string;
}>(), {
  模型值: false,
  禁用: false
});

const emit = defineEmits<{
  'update:模型值': [值: boolean];
}>();

const rootClass = '控件-开关';
const trackClass = '控件-开关轨';
const thumbClass = '控件-开关钮';
const thumbTransition = 弹簧.滑块;

const checked = computed(() => props.模型值);
const isDisabled = computed(() => props.禁用);
const labelId = computed(() => props.标签id);

function onUpdate(value: boolean): void {
  emit('update:模型值', value);
}
</script>

<template>
  <SwitchRoot
    :model-value="checked"
    :disabled="isDisabled"
    :aria-labelledby="labelId"
    :class="rootClass"
    @update:model-value="onUpdate"
  >
    <span :class="trackClass" aria-hidden="true"></span>
    <SwitchThumb :class="thumbClass" :transition="thumbTransition" />
  </SwitchRoot>
</template>
