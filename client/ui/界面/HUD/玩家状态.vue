<template>
  <div id="player-status" class="player-status" aria-label="Player status" data-i18n-aria="界面.玩家状态">
    <div class="status-row" data-status="health">
      <span class="status-icon" aria-hidden="true"><svg class="icon"><use href="#i-heart" /></svg></span>
      <div class="status-track"></div>
    </div>
    <div class="status-row hidden" data-status="armor">
      <span class="status-icon" aria-hidden="true"><svg class="icon"><use href="#i-shield" /></svg></span>
      <div class="status-track"></div>
    </div>
    <div class="status-row hidden" data-status="stamina">
      <span class="status-icon" aria-hidden="true"><svg class="icon"><use href="#i-bolt" /></svg></span>
      <div class="status-track"></div>
    </div>
    <div class="status-row hidden" data-status="focus">
      <span class="status-icon" aria-hidden="true"><svg class="icon"><use href="#i-focus" /></svg></span>
      <div class="status-track"></div>
    </div>
  </div>
  <div id="hud-carry" class="hud-carry hidden"><svg class="icon" aria-hidden="true"><use href="#i-box" /></svg><span id="hud-carry-text"></span></div>
  <div id="player-coordinates" class="player-coordinates" aria-label="Player coordinates" data-i18n-aria="界面.坐标">X 0.0 · Y 0.0 · Z 0.0</div>
</template>
