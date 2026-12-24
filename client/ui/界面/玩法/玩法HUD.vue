<template>
  <section id="play-hud" class="play-hud hidden" aria-label="Minigame">
    <header class="play-head"><strong id="play-title"></strong><span id="play-venue"></span></header>
    <div class="play-stats">
      <span><span id="play-round-label"></span><b id="play-round"></b></span>
      <span><span id="play-score-label"></span><b id="play-score"></b></span>
      <time id="play-time"></time>
    </div>
    <div id="play-meter" class="play-meter hidden" role="meter" aria-label="Minigame aim" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
      <div id="play-target" class="play-target"></div>
      <div id="play-charge" class="play-charge"></div>
    </div>
    <div class="play-actions">
      <button id="play-strike" type="button"><kbd data-提示动作="玩法提交"></kbd><span id="play-strike-label"></span></button>
      <button id="play-finish" type="button"><kbd data-提示动作="玩法结算"></kbd><span id="play-finish-label"></span></button>
      <button id="play-abort" type="button"><kbd data-提示动作="玩法放弃"></kbd><span id="play-abort-label"></span></button>
    </div>
  </section>
</template>
