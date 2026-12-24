<template>
  <section id="fullmap-modal" class="fullmap-modal hidden" role="dialog" aria-modal="true" aria-label="Full Leonida Interactive Street Map" data-i18n-aria="界面.全图">
    <div id="fullmap-canvas-wrap" class="fullmap-canvas-wrap">
      <canvas id="fullmap-canvas"></canvas>
      <canvas id="fullmap-poi-layer" class="fullmap-poi-layer" aria-hidden="true"></canvas>
      <div id="fullmap-poi-tip" class="fullmap-poi-tip hidden" role="status"></div>
    </div>

    <div class="fullmap-header">
      <div class="fullmap-brand">GRAND THEFT AUTO VI</div>
      <label class="panel fullmap-search-wrap">
        <svg class="icon" aria-hidden="true"><use href="#i-search" /></svg>
        <input id="fullmap-search" class="fullmap-search" type="text" placeholder="Search Leonida streets and landmarks" data-i18n-ph="地图.搜索" aria-label="Search street or landmark" data-i18n-aria="界面.搜索地标" autocomplete="off" spellcheck="false" />
      </label>
      <div class="panel fullmap-player"><span id="fullmap-player-info">LUCIA</span></div>
      <button id="close-fullmap-btn" class="panel tool-btn fullmap-close" type="button" title="Close map [M / Esc]" data-i18n-title="地图.关闭提示">
        <svg class="icon" aria-hidden="true"><use href="#i-close" /></svg><kbd>Esc</kbd>
      </button>
    </div>

    <div class="map-controls">
      <div class="panel map-compass" title="True north · Vice City's coastal grid follows the causeway" data-i18n-title="地图.指北提示">
        <svg viewBox="0 0 44 44" aria-hidden="true">
          <g id="map-compass-needle">
            <path d="M22 9.5 25.6 22h-7.2z" fill="#f05a4f" />
            <path d="M22 34.5 25.6 22h-7.2z" fill="rgba(255,255,255,0.72)" />
            <text x="22" y="8" text-anchor="middle">N</text>
          </g>
        </svg>
      </div>
      <div class="panel map-zoom">
        <button id="map-zoom-in" class="icon-btn" type="button" title="Zoom in" data-i18n-title="地图.放大" aria-label="Zoom in" data-i18n-aria="地图.放大"><svg class="icon" aria-hidden="true"><use href="#i-plus" /></svg></button>
        <button id="map-zoom-out" class="icon-btn" type="button" title="Zoom out" data-i18n-title="地图.缩小" aria-label="Zoom out" data-i18n-aria="地图.缩小"><svg class="icon" aria-hidden="true"><use href="#i-minus" /></svg></button>
      </div>
      <div class="panel map-zoom">
        <button id="map-center-player" class="icon-btn" type="button" title="Street view around you" data-i18n-title="地图.回到玩家" aria-label="Center on player" data-i18n-aria="地图.回到玩家"><svg class="icon" aria-hidden="true"><use href="#i-locate" /></svg></button>
        <button id="map-view-all" class="icon-btn" type="button" title="All of Vice City" data-i18n-title="地图.全城视野" aria-label="Fit all of Vice City" data-i18n-aria="地图.全城视野"><svg class="icon" aria-hidden="true"><use href="#i-fit" /></svg></button>
      </div>
    </div>

    <div class="fullmap-filters panel" role="group" aria-label="Categories" data-i18n-aria="地图.筛选">
      <span class="fullmap-filters-title" data-i18n="地图.筛选">Categories</span>
      <div id="fullmap-filter-list" class="fullmap-filter-list"></div>
      <div class="fullmap-filter-actions">
        <button id="fullmap-filter-all" class="filter-action" type="button" data-i18n="地图.全部">All</button>
        <button id="fullmap-filter-none" class="filter-action" type="button" data-i18n="地图.清空">Clear</button>
      </div>
      <span class="fullmap-filter-hint" data-i18n="地图.筛选说明">Click an icon to set a waypoint</span>
    </div>

    <div class="fullmap-footer">
      <div class="panel fullmap-status">
        <span id="map-coordinates" class="map-coordinates">X 0.0 · Z 0.0</span>
        <span id="fullmap-hover-info" data-i18n="地图.桌面提示">Click anywhere to teleport &amp; set your GPS route · Drag to pan · Scroll to zoom</span>
      </div>
    </div>

    <div class="panel fullmap-legend">
      <span class="legend-item"><span class="legend-swatch player-swatch"></span><span data-i18n="地图.你">You</span></span>
      <span class="legend-item"><span class="legend-swatch landmark-swatch"></span><span data-i18n="地图.地标">Landmark</span></span>
      <span class="legend-item"><span class="legend-swatch gps-swatch"></span><span data-i18n="地图.导航线">GPS route</span></span>
      <span class="legend-item"><span class="legend-swatch bridge-swatch"></span><span data-i18n="地图.桥梁">Bridge / Hwy</span></span>
      <span class="legend-item" data-图例类别="商店"><span class="legend-swatch shop-swatch"></span><span data-i18n="地图.类别.商店">Shops</span></span>
      <span class="legend-item" data-图例类别="玩法"><span class="legend-swatch activity-swatch"></span><span data-i18n="地图.类别.玩法">Activities</span></span>
      <span class="legend-item" data-图例类别="收藏"><span class="legend-swatch collect-swatch"></span><span data-i18n="地图.类别.收藏">Collectibles</span></span>
      <span class="legend-item" data-图例类别="发现"><span class="legend-swatch discover-swatch"></span><span data-i18n="地图.类别.发现">Discoveries</span></span>
      <span class="legend-item" data-图例类别="任务"><span class="legend-swatch mission-swatch"></span><span data-i18n="地图.类别.任务">Missions</span></span>
    </div>
  </section>
</template>
