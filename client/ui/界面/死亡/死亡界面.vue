<template>
  <section id="death-screen" class="death-screen hidden" role="dialog" aria-modal="true" data-i18n-aria="战斗.死亡">
    <div class="death-card">
      <p class="death-word" data-i18n="战斗.死亡标题">WASTED</p>
      <h2 data-i18n="战斗.死亡"></h2>
      <span id="death-reason"></span>
      <div id="death-actions" class="death-actions" role="group" data-i18n-aria="失败.选项">
        <button id="death-retry" class="death-option death-option-primary" type="button" data-死亡选项="重试任务" data-i18n="失败.重试检查点" hidden></button>
        <button id="death-skip" class="death-option" type="button" data-死亡选项="跳过检查点" data-i18n="失败.跳过检查点" hidden></button>
        <button id="respawn-button" class="death-option" type="button" data-i18n="战斗.复活"></button>
      </div>
      <p class="death-keys" data-i18n="失败.死亡按键提示"></p>
    </div>
  </section>
</template>
