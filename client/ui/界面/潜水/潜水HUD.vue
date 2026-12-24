<template>
  <section id="diving-hud" class="diving-hud hidden" aria-label="Diving" data-i18n-aria="潜水.标题">
    <section id="dive-discoveries" class="dive-discoveries" aria-label="Discoveries" data-i18n-aria="潜水.发现清单">
      <button id="dive-discovery-toggle" class="dive-discoveries-title" type="button" aria-expanded="true" aria-controls="dive-discovery-list">
        <span class="dive-discoveries-name" data-i18n="潜水.发现清单">Discoveries</span>
        <span id="dive-discovery-count" class="dive-discoveries-count">0/33</span>
      </button>
      <ol id="dive-discovery-list" class="dive-discoveries-list"></ol>
    </section>
    <div class="dive-map panel">
      <span class="dive-north">N</span>
      <div id="dive-dots" class="dive-dots"></div>
    </div>
    <div class="dive-oxygen"><span data-i18n="潜水.氧气">Oxygen</span><div class="dive-track"><span id="dive-oxygen-fill"></span></div><span id="dive-oxygen-value">60</span></div>
    <div class="dive-hints"><span><kbd data-提示动作="下潜" data-i18n="潜水.下潜键">R</kbd><span data-i18n="潜水.下潜">Descend</span></span><span><kbd data-提示动作="上浮" data-i18n="潜水.上浮键">X</kbd><span data-i18n="潜水.上浮">Ascend</span></span></div>
  </section>
</template>
