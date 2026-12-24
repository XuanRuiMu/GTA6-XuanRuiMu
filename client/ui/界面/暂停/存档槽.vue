<template>
  <div class="pause-block">
    <h3 data-i18n="暂停.存档">SAVE</h3>
    <div class="pause-save-items">
      <div class="pause-save-item">
        <button id="pause-save-game" class="pause-primary" type="button" data-存档项="保存游戏" data-i18n="暂停.保存游戏">SAVE GAME</button>
        <p class="pause-note" data-存档说明 data-i18n="暂停.保存游戏说明">Write your progress into the selected slot</p>
      </div>
      <div class="pause-save-item">
        <button id="pause-load-game" type="button" data-存档项="加载游戏" data-i18n="暂停.加载游戏">LOAD GAME</button>
        <p class="pause-note" data-存档说明 data-i18n="暂停.加载游戏说明">Inspect a slot; loading never moves your character</p>
      </div>
      <div class="pause-save-item">
        <button id="pause-new-game" type="button" data-存档项="新游戏" data-i18n="暂停.新游戏">NEW GAME</button>
        <p class="pause-note" data-存档说明 data-i18n="暂停.新游戏说明">Start this run over from the newest autosave</p>
      </div>
    </div>
    <p id="pause-save-gate" class="pause-gate" role="status"></p>
    <div id="pause-save-slots" class="pause-save-slots"></div>
  </div>
</template>
