<template>
  <aside id="minimap-card" class="panel radar radar-square" aria-label="Live Leonida street radar" data-i18n-aria="界面.雷达" title="Open the full Leonida map [M]" data-i18n-title="地图.打开全图">
    <canvas id="minimap-canvas"></canvas>
    <span id="minimap-pulse" class="minimap-pulse" aria-hidden="true"></span>
    <span id="hud-region" class="hud-region hidden" role="status" aria-live="polite"><span id="hud-region-name"></span></span>
    <span id="radar-focus-bar" class="radar-focus-bar hidden" aria-hidden="true"><i id="radar-focus-fill"></i></span>
    <span class="radar-north" aria-hidden="true">N</span>
    <span id="radar-mode" class="radar-mode" aria-hidden="true"><svg class="icon"><use href="#i-walk" /></svg><span id="radar-mode-text"></span></span>
    <div id="radar-altitude" class="radar-altitude hidden" aria-hidden="true">
      <span class="radar-alt-ticks"></span>
      <span class="radar-alt-read">▲ <span id="flight-altitude-value">0</span> <span id="flight-altitude-unit" data-i18n="仪表.高度单位"></span></span>
    </div>
  </aside>
</template>
