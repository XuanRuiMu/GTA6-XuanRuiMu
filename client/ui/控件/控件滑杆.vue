<script setup lang="ts">
import { computed } from 'vue';
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from '@animate-ui/vue/primitives/reka-ui/slider';
import { 弹簧 } from './动效配方.js';

const props = withDefaults(defineProps<{
  模型值?: number | number[];
  最小?: number;
  最大?: number;
  步长?: number;
  禁用?: boolean;
  显示值?: boolean;
}>(), {
  最小: 0,
  最大: 100,
  步长: 1,
  禁用: false,
  显示值: false
});

const emit = defineEmits<{
  'update:模型值': [值: number | number[]];
}>();

const wrapClass = '控件-滑杆外层';
const rootClass = '控件-滑杆';
const trackClass = '控件-滑杆轨';
const rangeClass = '控件-滑杆填';
const thumbClass = '控件-滑杆钮';
const valueClass = '控件-滑杆值';
const rangeTransition = 弹簧.滑杆;
const thumbTransition = 弹簧.滑杆;

const model = computed(() => props.模型值 ?? props.最小);
const modelArray = computed(() => (Array.isArray(model.value) ? model.value : [model.value]));
const min = computed(() => props.最小);
const max = computed(() => props.最大);
const step = computed(() => props.步长);
const isDisabled = computed(() => props.禁用);
const showValue = computed(() => props.显示值);
const displayValue = computed(() => {
  const value = model.value;
  return Array.isArray(value) ? value.join(' – ') : String(value);
});

function onUpdate(value: number[] | undefined): void {
  const next = value ?? [];
  if (Array.isArray(props.模型值)) emit('update:模型值', next);
  else emit('update:模型值', next[0] ?? props.最小);
}
</script>

<template>
  <div :class="wrapClass">
    <SliderRoot
      :model-value="modelArray"
      :min="min"
      :max="max"
      :step="step"
      :disabled="isDisabled"
      :class="rootClass"
      @update:model-value="onUpdate"
    >
      <SliderTrack :class="trackClass">
        <SliderRange :class="rangeClass" :transition="rangeTransition" />
      </SliderTrack>
      <SliderThumb
        v-for="(item, index) in modelArray"
        :key="`${item}-${index}`"
        :class="thumbClass"
        :transition="thumbTransition"
      />
    </SliderRoot>
    <output v-if="showValue" :class="valueClass">{{ displayValue }}</output>
  </div>
</template>
