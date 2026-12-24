<script setup lang="ts">
import { computed } from 'vue';
import { use文本 } from '../../控件/use文本.js';
import { 读取登录凭据 } from '../../账号数据.js';
import { 解析账号名称 } from '../../设置与引导.js';
import { 取设置动作 } from './设置状态.js';

const 文本 = use文本();
const 账号名称 = computed(() => 解析账号名称(读取登录凭据()?.token || '') || '—');

function 改密码(): void {
  取设置动作().关闭设置?.();
  window.dispatchEvent(new CustomEvent('leonida:auth-open', { detail: '找回' }));
}

function 退出登录(): void {
  取设置动作().退出登录?.();
}
</script>

<template>
  <div class="settings-page-content">
    <div class="settings-account" data-说明="设置.说明.账号" data-说明标题="设置.当前账号">
      <span>{{ 文本('设置.当前账号') }}</span>
      <strong>{{ 账号名称 }}</strong>
    </div>
    <button id="settings-change-password" type="button" class="控件-按钮 控件-按钮--次 控件-按钮--中" data-说明="设置.说明.账号" data-说明标题="设置.改密码" @click="改密码">{{ 文本('设置.改密码') }}</button>
    <button id="settings-logout" type="button" class="控件-按钮 控件-按钮--次 控件-按钮--中" data-说明="设置.说明.账号" data-说明标题="设置.退出登录" @click="退出登录">{{ 文本('设置.退出登录') }}</button>
  </div>
</template>
