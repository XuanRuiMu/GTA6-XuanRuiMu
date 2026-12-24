<template>
  <div id="wanted-hud" class="wanted-hud" aria-label="Money, wanted level and weapon" data-i18n-aria="界面.金钱通缉武器">
    <div id="wanted-stars" class="wanted-stars hidden"></div>
    <div id="hud-money">$0</div>
    <div id="wanted-quick" class="quick-slots hidden" aria-hidden="true">
      <span class="quick-slot"><svg class="icon"><use href="#i-walk" /></svg></span>
      <span class="quick-slot"><svg class="icon"><use href="#i-chat" /></svg></span>
      <span class="quick-slot"><svg class="icon"><use href="#i-car" /></svg></span>
    </div>
    <div id="hud-ammo" class="hidden"><span id="hud-ammo-mag"></span><span id="hud-ammo-sep" aria-hidden="true"> / </span><span id="hud-ammo-reserve"></span></div>
    <svg id="weapon-silhouette" viewBox="0 0 120 44" aria-hidden="true" class="hidden"><path d="M8 16h58l12 5h28v8H78l-5 8H56l-4-10H42l-4 16H23l-3-3 4-17H8Z" /></svg>
    <div id="hud-weapon-name" class="hud-weapon-name hidden"></div>
    <div id="hud-throw" class="hud-throw hidden"><svg class="icon" aria-hidden="true"><use href="#i-grenade" /></svg><span id="hud-throw-text" data-提示动作="投掷"></span></div>
    <div id="hud-police" class="hud-police hidden"><svg class="icon" aria-hidden="true"><use href="#i-badge" /></svg><span id="hud-police-text"></span></div>
  </div>
</template>
