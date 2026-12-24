<template>
  <div id="hud-location" class="location hidden" aria-live="off"></div>
  <div id="nav-banner" class="nav-banner hidden">
    <span class="nav-icon" aria-hidden="true"><svg id="nav-arrow" viewBox="0 0 24 24"><path d="M12 20V5M12 5l-4.6 4.6M12 5l4.6 4.6" /></svg></span>
    <span class="nav-text"><strong id="nav-maneuver"></strong><span id="nav-distance"></span></span>
  </div>
  <span id="minimap-distance" class="radar-distance hidden"></span>
</template>
