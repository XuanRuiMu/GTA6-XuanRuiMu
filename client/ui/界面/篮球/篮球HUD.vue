<template>
  <section id="basketball-hud" class="basketball-hud hidden" aria-label="Basketball score" data-i18n-aria="篮球.计分">
    <div class="basketball-score-panel"><span class="basketball-label" data-i18n="篮球.得分">Score</span><strong id="basketball-score">0</strong><span id="basketball-score-total" class="basketball-score-total">/ 5</span></div>
    <time id="basketball-time">00:21.301</time>
    <div id="shot-meter" class="shot-meter hidden" role="meter" aria-label="Shot power" data-i18n-aria="篮球.蓄力" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
      <div id="shot-target" class="shot-target"></div>
      <div id="shot-charge" class="shot-charge"></div>
    </div>
  </section>
</template>
