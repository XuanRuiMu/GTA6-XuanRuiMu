<script setup lang="ts">
import 角色档案 from './角色档案.vue';
import 存档槽 from './存档槽.vue';
import 任务日志 from './任务日志.vue';
import 任务简报 from './任务简报.vue';

const RoleProfile = 角色档案;
const SaveSlots = 存档槽;
const MissionLog = 任务日志;
const MissionBrief = 任务简报;

function 关闭(): void {
  window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
}
</script>

<template>
  <aside id="pause-panel" class="pause-panel hidden" aria-label="Game menu" data-i18n-aria="界面.游戏菜单" role="dialog" aria-modal="true">
    <header class="pause-header">
      <div class="pause-brand">
        <strong data-i18n="标题">GRAND THEFT AUTO VI</strong>
        <span data-i18n="暂停.标志">LEONIDA</span>
      </div>
      <div class="pause-profile">
        <div class="pause-profile-text">
          <span id="pause-character">LUCIA</span>
          <span id="pause-clock">--:--</span>
          <strong id="pause-cash">$0</strong>
        </div>
        <span class="pause-avatar" aria-hidden="true"><svg class="icon"><use href="#i-walk" /></svg></span>
        <button id="pause-close" class="pause-close" type="button" aria-label="Close menu" data-i18n-aria="暂停.关闭" @click="关闭"><svg class="icon" aria-hidden="true"><use href="#i-close" /></svg></button>
      </div>
    </header>
    <div id="pause-tabs" class="pause-tabs" role="tablist" aria-label="Game menu" data-i18n-aria="界面.游戏菜单">
      <button id="pause-tab-map" class="pause-tab" type="button" role="tab" aria-selected="true" :aria-controls="'pause-page-地图'" data-暂停标签="地图" aria-label="MAP" data-i18n-aria="暂停.地图"><svg class="icon pause-tab-icon" aria-hidden="true"><use href="#i-map" /></svg><span class="pause-tab-label" data-i18n="暂停.地图">MAP</span></button>
      <button id="pause-tab-game" class="pause-tab" type="button" role="tab" aria-selected="false" :aria-controls="'pause-page-游戏'" data-暂停标签="游戏" aria-label="GAME" data-i18n-aria="暂停.游戏"><svg class="icon pause-tab-icon" aria-hidden="true"><use href="#i-flag" /></svg><span class="pause-tab-label" data-i18n="暂停.游戏">GAME</span></button>
      <button id="pause-tab-store" class="pause-tab" type="button" role="tab" aria-selected="false" :aria-controls="'pause-page-商店'" data-暂停标签="商店" aria-label="STORE" data-i18n-aria="暂停.商店"><svg class="icon pause-tab-icon" aria-hidden="true"><use href="#i-bag" /></svg><span class="pause-tab-label" data-i18n="暂停.商店">STORE</span></button>
      <button id="pause-tab-help" class="pause-tab" type="button" role="tab" aria-selected="false" :aria-controls="'pause-page-帮助'" data-暂停标签="帮助" aria-label="HELP" data-i18n-aria="暂停.帮助"><svg class="icon pause-tab-icon" aria-hidden="true"><use href="#i-chat" /></svg><span class="pause-tab-label" data-i18n="暂停.帮助">HELP</span></button>
      <button id="pause-tab-photo" class="pause-tab" type="button" role="tab" aria-selected="false" :aria-controls="'pause-page-摄影棚'" data-暂停标签="摄影棚" aria-label="PHOTO STUDIO" data-i18n-aria="暂停.摄影棚"><svg class="icon pause-tab-icon" aria-hidden="true"><use href="#i-camera" /></svg><span class="pause-tab-label" data-i18n="暂停.摄影棚">PHOTO STUDIO</span></button>
      <button id="pause-tab-settings" class="pause-tab" type="button" role="tab" aria-selected="false" :aria-controls="'pause-page-设置'" data-暂停标签="设置" aria-label="SETTINGS" data-i18n-aria="暂停.设置"><svg class="icon pause-tab-icon" aria-hidden="true"><use href="#i-gear" /></svg><span class="pause-tab-label" data-i18n="暂停.设置">SETTINGS</span></button>
    </div>
    <div class="pause-body">
      <section id="pause-page-地图" class="pause-page pause-page-map" role="tabpanel" aria-labelledby="pause-tab-map" tabindex="0">
        <div class="pause-map-main">
          <h3 data-i18n="暂停.地图">MAP</h3>
          <p id="pause-waypoint" class="pause-note"></p>
          <p class="pause-note" data-i18n="暂停.地图说明">Press M or use the button below to open the state map; click the map to set a waypoint.</p>
          <button id="pause-open-map" class="pause-primary" type="button" data-i18n="暂停.打开大地图">Open the map</button>
        </div>
        <aside class="pause-side">
          <h3 data-i18n="暂停.档案">PROFILE</h3>
          <RoleProfile />
          <h3 id="pause-crime-heading" data-i18n="暂停.犯罪档案">Criminal Profile</h3>
          <div id="pause-crime-list" class="pause-crime-list"></div>
          <h3 data-i18n="暂停.进度">PROGRESS</h3>
          <div id="pause-stats-grid" class="pause-stats"></div>
          <h3 data-i18n="任务.日志.标题">Mission log</h3>
          <MissionLog />
        </aside>
      </section>
      <section id="pause-page-游戏" class="pause-page" role="tabpanel" aria-labelledby="pause-tab-game" tabindex="0" hidden>
        <SaveSlots />
        <div id="pause-mission-block" class="pause-block" hidden>
          <h3 data-i18n="暂停.当前任务">CURRENT MISSION</h3>
          <p id="pause-mission-title" class="pause-mission-title"></p>
          <div class="pause-mission-actions">
            <button id="pause-retry-checkpoint" type="button" data-任务项="重试检查点" data-i18n="暂停.重试检查点">RETRY CHECKPOINT</button>
            <button id="pause-restart-mission" type="button" data-任务项="重启任务" data-i18n="暂停.重启任务">RESTART MISSION</button>
            <button id="pause-quit-mission" type="button" data-任务项="放弃任务" data-i18n="暂停.放弃任务">QUIT MISSION</button>
          </div>
        </div>
        <div class="pause-block">
          <h3 data-i18n="暂停.系统">SYSTEM</h3>
          <div class="pause-system">
            <button id="pause-resume" class="pause-primary" type="button" data-i18n="暂停.返回游戏">RESUME</button>
            <button id="pause-restart" type="button" data-i18n="暂停.重启世界">Restart world connection</button>
            <button id="pause-logout" type="button" data-i18n="设置.退出登录">Sign out</button>
            <button id="pause-exit" class="pause-system-quit" type="button" data-i18n-aria="退出.退出游戏"><svg class="icon" aria-hidden="true"><use href="#i-exit" /></svg><span data-退出文案 data-i18n="退出.退出游戏">Quit Game</span></button>
          </div>
        </div>
      </section>
      <section id="pause-page-商店" class="pause-page" role="tabpanel" aria-labelledby="pause-tab-store" tabindex="0" hidden>
        <div class="pause-block">
          <h3 data-i18n="暂停.商店">STORE</h3>
          <p class="pause-note" data-i18n="暂停.商店说明">Buy supplies, weapons and clothes; the server account is authoritative.</p>
          <button id="pause-store-open" class="pause-primary" type="button" data-i18n="暂停.打开商店">OPEN STORE</button>
        </div>
      </section>
      <section id="pause-page-帮助" class="pause-page" role="tabpanel" aria-labelledby="pause-tab-help" tabindex="0" hidden>
        <MissionBrief />
        <div class="pause-block">
          <h3 data-i18n="暂停.帮助">HELP</h3>
          <p class="pause-note" data-i18n="暂停.帮助说明">Stuck? Read the mission brief first, or replay the tutorial.</p>
          <div class="pause-system">
            <button id="pause-guide" type="button" data-i18n="暂停.重新引导">Replay tutorial</button>
            <button id="pause-friends" type="button" data-i18n="暂停.打开好友面板">Open friends &amp; missions</button>
          </div>
        </div>
      </section>
      <section id="pause-page-摄影棚" class="pause-page" role="tabpanel" aria-labelledby="pause-tab-photo" tabindex="0" hidden>
        <div class="pause-block">
          <h3 data-i18n="暂停.摄影棚">PHOTO STUDIO</h3>
          <p class="pause-note" data-i18n="暂停.摄影棚说明">Enter photo mode and press the shutter to save a shot.</p>
          <button id="pause-photo-open" class="pause-primary" type="button" data-i18n="暂停.进入摄影棚">ENTER PHOTO STUDIO</button>
        </div>
      </section>
      <section id="pause-page-设置" class="pause-page" role="tabpanel" aria-labelledby="pause-tab-settings" tabindex="0" hidden>
        <div class="pause-block">
          <h3 data-i18n="暂停.设置">SETTINGS</h3>
          <p class="pause-note" data-i18n="暂停.设置说明">Controls, display, audio and accessibility live in settings.</p>
          <button id="pause-settings-open" class="pause-primary" type="button" data-i18n="暂停.打开设置">OPEN SETTINGS</button>
        </div>
      </section>
    </div>
  </aside>
</template>
