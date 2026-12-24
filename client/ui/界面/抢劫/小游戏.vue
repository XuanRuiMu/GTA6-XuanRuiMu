<template>
  <section id="heist-panel" class="heist-panel hidden" aria-label="Heist actions" data-i18n-aria="抢劫.小游戏">
    <div class="heist-control">
      <button id="heist-control" class="heist-control-button" type="button"><kbd data-提示动作="控场"></kbd><span id="heist-control-text"></span></button>
      <span id="heist-control-state" class="heist-control-state" role="status"></span>
    </div>
    <div id="heist-hack" class="heist-hack hidden" aria-label="Cameras" data-i18n-aria="抢劫.监控">
      <div id="heist-cams" class="heist-cams" aria-hidden="true"></div>
      <div id="heist-rhythm" class="heist-rhythm" aria-hidden="true"><span id="heist-rhythm-fill"></span></div>
      <p id="heist-hack-text" class="heist-line"></p>
      <p id="heist-hack-miss" class="heist-miss"></p>
    </div>
    <div id="heist-box" class="heist-box hidden" aria-label="Safe" data-i18n-aria="抢劫.保险箱">
      <div id="heist-dial" class="heist-dial" aria-hidden="true"><span id="heist-dial-target" class="heist-dial-target"></span><i id="heist-dial-needle" class="heist-dial-needle"></i></div>
      <p id="heist-box-text" class="heist-line"></p>
      <div id="heist-box-stages" class="heist-box-stages" aria-hidden="true"></div>
      <p id="heist-box-miss" class="heist-miss"></p>
    </div>
  </section>
</template>
