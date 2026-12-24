<script setup lang="ts">
function 关闭(): void {
  document.getElementById('social-panel')?.classList.add('hidden');
  window.dispatchEvent(new Event('leonida:map-close'));
}
</script>

<template>
  <aside id="social-panel" class="social-panel hidden" aria-label="Friends and missions" data-i18n-aria="界面.好友任务">
    <button id="social-close" type="button" aria-label="Close" data-i18n-aria="手机.关闭" @click="关闭">×</button>
    <h2 data-i18n="好友">FRIENDS</h2>
    <div id="friend-list"></div>
    <h2 data-i18n="游戏.任务">MISSIONS</h2>
    <div id="mission-list" data-i18n="任务.暂无任务">NO ACTIVE MISSIONS</div>
  </aside>
</template>
