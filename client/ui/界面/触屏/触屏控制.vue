<template>
  <section id="touch-controls" aria-label="Touch controls" data-i18n-aria="界面.触屏" hidden>
    <div class="touch-movement">
      <div id="touch-stick" role="group" aria-label="Movement joystick: drag up or down to move, left or right to turn" data-i18n-aria="界面.摇杆">
        <span class="touch-stick-axis" aria-hidden="true"></span>
        <span id="touch-stick-knob" aria-hidden="true"></span>
      </div>
      <span class="touch-caption" data-i18n="触控.移动转向">Move &amp; steer</span>
    </div>
    <div class="touch-actions" role="group" aria-label="Hold to perform an action" data-i18n-aria="界面.长按动作">
      <button id="touch-crouch" class="touch-action touch-crouch" type="button" aria-label="Sneak" data-i18n-aria="触控.潜行" aria-pressed="false">
        <span aria-hidden="true">⇩</span><span data-touch-label="crouch">Sneak</span>
      </button>
      <button class="touch-action" data-touch-action="attack" type="button" aria-label="Attack" data-i18n-aria="触控.攻击" aria-pressed="false">
        <span aria-hidden="true">✳</span><span data-touch-label="attack">Attack</span>
      </button>
      <button id="touch-aim" class="touch-action touch-aim" data-touch-action="aim" type="button" aria-label="Aim" data-i18n-aria="设置.动作.瞄准" aria-pressed="false" hidden>
        <span aria-hidden="true">◉</span><span data-touch-label="aim">Aim</span>
      </button>
      <button class="touch-action" data-touch-action="up" type="button" aria-label="Jump" data-i18n-aria="触控.跳跃" aria-pressed="false" hidden>
        <span aria-hidden="true">↑</span><span data-touch-label="up">Jump</span>
      </button>
      <button class="touch-action" data-touch-action="down" type="button" aria-label="Descend" data-i18n-aria="触控.下降" aria-pressed="false" hidden>
        <span aria-hidden="true">↓</span><span data-touch-label="down">Descend</span>
      </button>
      <button id="btn-phone" class="touch-action touch-phone" type="button" aria-label="Phone" data-i18n-aria="手机.手机品牌"><svg class="icon" aria-hidden="true"><use href="#i-chat" /></svg></button>
      <button id="world-action-touch" class="touch-action world-action-touch" type="button" hidden></button>
      <button id="play-charge-touch" class="touch-action play-charge-touch" type="button" hidden></button>
    </div>
    <div class="touch-hotbar" role="group" aria-label="Hotbar" data-i18n-aria="界面.快捷栏">
      <button class="touch-hotbar-slot" data-hotbar-slot="1" type="button" aria-pressed="true">1</button>
      <button class="touch-hotbar-slot" data-hotbar-slot="2" type="button" aria-pressed="false">2</button>
      <button class="touch-hotbar-slot" data-hotbar-slot="3" type="button" aria-pressed="false">3</button>
      <button class="touch-hotbar-slot" data-hotbar-slot="4" type="button" aria-pressed="false">4</button>
      <button class="touch-hotbar-slot" data-hotbar-slot="5" type="button" aria-pressed="false">5</button>
      <button class="touch-hotbar-slot" data-hotbar-slot="6" type="button" aria-pressed="false">6</button>
      <button class="touch-hotbar-slot" data-hotbar-slot="7" type="button" aria-pressed="false">7</button>
      <button class="touch-hotbar-slot" data-hotbar-slot="8" type="button" aria-pressed="false">8</button>
      <button class="touch-hotbar-slot" data-hotbar-slot="9" type="button" aria-pressed="false">9</button>
    </div>
    <div class="touch-corner" role="group" aria-label="Menu" data-i18n-aria="界面.菜单">
      <button id="touch-map" class="touch-corner-button" type="button" aria-label="Map" data-i18n-aria="触控.地图">M</button>
      <button id="touch-pause" class="touch-corner-button" type="button" aria-label="Pause" data-i18n-aria="触控.暂停">❚❚</button>
    </div>
  </section>

  <div id="touch-hint-stack" class="touch-hint-stack" hidden>
    <p class="touch-look-hint" data-i18n="触控.视角提示">Drag to look · Pinch to zoom</p>
  </div>
</template>
