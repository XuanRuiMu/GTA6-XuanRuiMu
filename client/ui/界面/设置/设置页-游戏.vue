<script setup lang="ts">
import { computed, onScopeDispose, ref } from 'vue';
import ControlSelect from '../../控件/控件下拉.vue';
import ControlSwitch from '../../控件/控件开关.vue';
import ControlSlider from '../../控件/控件滑杆.vue';
import { use文本 } from '../../控件/use文本.js';
import { 当前语言, 设置语言, 确保语言载入 } from '../../../locales/index.js';
import { 读取文本值, 保存文本值, 保存开关, 读取驾驶辅助, 保存驾驶辅助, 驾驶辅助强度步长, 驾驶辅助强度范围 } from '../../设置与引导.js';
import { 辅助项清单, 辅助设置键, type 辅助项, type 辅助档 } from '../../../../shared/domain/驾驶辅助.js';
import { 设置状态, 通知设置状态, 订阅设置状态, 取设置动作 } from './设置状态.js';

const 文本 = use文本();
const 取文本 = 文本;
const 版本 = ref(0);
const 取消订阅 = 订阅设置状态(() => { 版本.value += 1; });
onScopeDispose(取消订阅);

const 状态 = computed(() => {
  void 版本.value;
  return {
    ...设置状态,
    语言: 当前语言(),
    时间: 读取文本值('leonida.time', 'golden'),
    音效: 读取文本值('leonida.sound', '1') !== '0',
    驾驶辅助: 读取驾驶辅助()
  };
});

const 语言选项 = [
  { 值: 'zh-CN', 文案: '中文' },
  { 值: 'en-US', 文案: 'English' }
];
const 时间选项 = computed(() => ([['golden', '时间.黄金时刻'], ['midday', '时间.正午'], ['twilight', '时间.蓝调'], ['midnight', '时间.夜晚']] as const).map(([值, 键名]) => ({ 值, 文案: 取文本(键名) })));

function 预载英文(): void {
  void 确保语言载入('en-US');
}

function 切换语言(值: string): void {
  void 设置语言(值);
}

function 切换时间(值: string): void {
  保存文本值('leonida.time', 值);
  window.dispatchEvent(new CustomEvent('leonida:time-set', { detail: 值 }));
  通知设置状态();
}

function 切换音效(值: boolean): void {
  保存开关('leonida.sound', 值);
  window.dispatchEvent(new CustomEvent('leonida:sound-set', { detail: 值 }));
  通知设置状态();
}

function 重新引导(): void {
  取设置动作().关闭设置?.();
  取设置动作().显示引导?.();
}

function 改辅助(项: 辅助项, 部分: Partial<辅助档>): void {
  const 当前 = 读取驾驶辅助()[项];
  保存驾驶辅助(项, { 开关: 当前.开关, 强度: 当前.强度, ...部分 });
  通知设置状态();
}
</script>

<template>
  <div class="settings-page-content">
    <label class="settings-row" data-说明="设置.语言.说明" data-说明标题="设置.语言" @pointerenter="预载英文" @focusin="预载英文">
      <span>{{ 文本('设置.语言') }}</span>
      <ControlSelect
        id="settings-language"
        :模型值="状态.语言"
        :选项="语言选项"
        :无障碍标签="文本('设置.语言')"
        @update:模型值="切换语言"
      />
    </label>
    <label class="settings-row" data-说明="设置.时间.说明" data-说明标题="设置.时间">
      <span>{{ 文本('设置.时间') }}</span>
      <ControlSelect
        id="settings-time"
        :模型值="状态.时间"
        :选项="时间选项"
        :无障碍标签="文本('设置.时间')"
        @update:模型值="切换时间"
      />
    </label>
    <label class="settings-row" data-说明="设置.音效.说明" data-说明标题="设置.音效">
      <span>{{ 文本('设置.音效') }}</span>
      <ControlSwitch
        id="settings-sound"
        :模型值="状态.音效"
        :aria-label="文本('设置.音效')"
        @update:模型值="切换音效"
      />
    </label>
    <button id="guide-restart" type="button" class="控件-按钮 控件-按钮--次 控件-按钮--中" :disabled="!状态.引导开启" @click="重新引导">{{ 文本('设置.重新引导') }}</button>

    <h3 class="settings-section-title">{{ 文本('设置.驾驶辅助.标题') }}</h3>
    <template v-for="项 in 辅助项清单" :key="项">
      <label class="settings-row" data-说明="设置.驾驶辅助.标题.说明" :data-说明标题="`设置.驾驶辅助.${项}`" :data-设置键="辅助设置键[项].开关">
        <span>{{ 文本(`设置.驾驶辅助.${项}`) }}</span>
        <ControlSwitch
          :id="`settings-assist-${项}`"
          :模型值="状态.驾驶辅助[项].开关"
          :aria-label="文本(`设置.驾驶辅助.${项}`)"
          @update:模型值="改辅助(项, { 开关: $event })"
        />
      </label>
      <label class="settings-row" data-说明="设置.驾驶辅助.标题.说明" data-说明标题="设置.驾驶辅助.强度" :data-设置键="辅助设置键[项].强度">
        <span>{{ 文本('设置.驾驶辅助.强度') }}</span>
        <span class="settings-slider">
          <ControlSlider
            :id="`settings-assist-${项}-强度`"
            :模型值="状态.驾驶辅助[项].强度"
            :最小="驾驶辅助强度范围.最小"
            :最大="驾驶辅助强度范围.最大"
            :步长="驾驶辅助强度步长"
            :aria-label="文本('设置.驾驶辅助.强度')"
            @update:模型值="改辅助(项, { 强度: Number($event) })"
          />
          <output class="settings-value">{{ Math.round(状态.驾驶辅助[项].强度 * 100) }}%</output>
        </span>
      </label>
    </template>
  </div>
</template>
