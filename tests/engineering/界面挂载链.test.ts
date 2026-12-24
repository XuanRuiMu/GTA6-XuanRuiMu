import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { 读界面源 } from '../helpers/界面源.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (相对: string): string => readFileSync(join(项目根, 相对), 'utf8').replace(/\r\n/g, '\n');
const 有 = (相对: string): boolean => existsSync(join(项目根, 相对));

test('挂载链_框架完成先于世界启动且不等待游戏界面', async () => {
  const { 编排画面启动 } = await import('../../client/ui/框架/挂载链.js');
  const 事件: string[] = [];
  let 放行框架: () => void = () => {};
  let 放行界面: () => void = () => {};
  const 框架 = new Promise<void>((resolve) => { 放行框架 = resolve; });
  const 界面 = new Promise<void>((resolve) => { 放行界面 = resolve; });
  const 启动画面 = 编排画面启动({
    确保框架: () => { 事件.push('框架开始'); return 框架.then(() => { 事件.push('框架完成'); }); },
    确保游戏界面: () => { 事件.push('游戏界面'); return 界面; },
    启动世界: () => { 事件.push('世界'); return Promise.resolve(); },
    记录错误: () => { 事件.push('错误'); }
  });
  const 完成 = 启动画面();
  放行框架();
  await 完成;
  assert.deepEqual(事件, ['框架开始', '框架完成', '游戏界面', '世界']);
  放行界面();
});

test('挂载链_框架失败记录一次错误且仍启动游戏界面与世界', async () => {
  const { 编排画面启动 } = await import('../../client/ui/框架/挂载链.js');
  const 错误记录: Array<{ 标签: string; 错误: unknown }> = [];
  const 事件: string[] = [];
  const 故障 = new Error('chunk 加载失败');
  const 启动画面 = 编排画面启动({
    确保框架: () => { 事件.push('框架'); return Promise.reject(故障); },
    确保游戏界面: () => { 事件.push('游戏界面'); return Promise.resolve(); },
    启动世界: () => { 事件.push('世界'); return Promise.resolve(); },
    记录错误: (标签, 错误) => { 错误记录.push({ 标签, 错误 }); }
  });
  await 启动画面();
  assert.deepEqual(错误记录, [{ 标签: 'GAME_UI_FRAME_LOAD_FAILED', 错误: 故障 }]);
  assert.deepEqual(事件, ['框架', '游戏界面', '世界']);
});

test('挂载链_框架失败后再次调用会重试', async () => {
  const { 编排画面启动 } = await import('../../client/ui/框架/挂载链.js');
  let 次数 = 0;
  const 启动画面 = 编排画面启动({
    确保框架: () => { 次数 += 1; return 次数 === 1 ? Promise.reject(new Error('第一次失败')) : Promise.resolve(); },
    确保游戏界面: () => Promise.resolve(),
    启动世界: () => Promise.resolve(),
    记录错误: () => {}
  });
  await 启动画面();
  await 启动画面();
  assert.equal(次数, 2, '第二次调用必须重新尝试确保框架');
});

test('挂载链_入口接入编排与失败回退且不静态引入Vue', () => {
  const 入口 = 读('client/入口.ts');
  assert.ok(入口.includes("import { 编排画面启动 } from './ui/框架/挂载链.js';"));
  assert.ok(入口.includes('function 确保界面框架(): Promise<void>'));
  assert.ok(入口.includes("import('./ui/框架/界面挂载.js')"));
  assert.ok(入口.includes('界面框架载入 = null;'));
  assert.ok(入口.includes('function 等待界面框架(): Promise<void>'));
  assert.ok(入口.includes('const 启动画面 = 编排画面启动({'));
  assert.ok(入口.includes('void 启动画面();'));
  assert.ok(入口.includes("空闲执行(() => { void 确保界面框架().then(() => 确保游戏界面()).catch((错误) => { 记录静默异常('界面', '界面框架预取失败', 错误, { 频控: 1 }); }); });"));
  assert.ok(入口.includes('等待界面框架().then(() => 确保游戏界面())'));
  assert.equal(/from\s+['"]vue['"]/.test(入口), false, '入口不得静态引入 vue');
  assert.equal(/from\s+['"]\.\/ui\/框架\/界面挂载/.test(入口), false, '入口不得静态引入界面挂载');
  assert.equal(/from\s+['"]\.\/ui\/框架\/界面根/.test(入口), false, '入口不得静态引入界面根');
});

test('挂载链_挂载模块与界面挂载转出', () => {
  const 挂载 = 读('client/ui/框架/挂载.ts');
  assert.ok(挂载.includes('export function 挂载界面框架(): Promise<void>'));
  assert.ok(挂载.includes("createApp(界面根).mount('#app')"));
  assert.ok(挂载.includes("import 界面根 from '../界面/界面根.vue';"));
  const 界面挂载 = 读('client/ui/框架/界面挂载.ts');
  assert.ok(界面挂载.includes("export { 挂载界面框架 } from './挂载.js';"));
  assert.equal(界面挂载.includes('defineComponent'), false, '界面挂载探针必须替换');
  assert.equal(界面挂载.includes('界面探针'), false, '界面挂载探针必须替换');
});

test('挂载链_界面根同步接入引导面板且不提前渲染静态壳id', () => {
  const 根 = 读('client/ui/界面/界面根.vue');
  const 引导 = 读('client/ui/界面/引导/引导面板.vue');
  assert.ok(根.includes("import 引导面板 from './引导/引导面板.vue';"), '界面根必须静态 import 引导面板');
  assert.ok(根.includes('MotionConfig'), '界面根必须使用 MotionConfig');
  assert.ok(根.includes('reduced-motion'), '界面根必须桥接 reduced-motion');
  assert.ok(根.includes('data-界面槽="HUD"'), '界面根必须有 HUD 槽');
  assert.ok(根.includes('data-界面槽="面板"'), '界面根必须有面板槽');
  for (const id of ['tutorial-panel', 'tutorial-close', 'tutorial-title', 'tutorial-body', 'tutorial-next', 'tutorial-skip']) {
    assert.ok(引导.includes(`id="${id}"`), `引导面板缺少 id="${id}"`);
  }
  const 已迁id = [
    'fullmap-modal', 'radio-bar', 'weapon-wheel',
    'play-hud', 'touch-controls', 'robbery-hud', 'heist-panel',
    'heist-cinematic', 'diving-hud', 'basketball-hud'
  ];
  for (const id of 已迁id) assert.equal(引导.includes(`id="${id}"`), false, `引导面板不得渲染 #${id}`);
  const 页面 = 读('index.html');
  assert.equal(页面.includes('id="subtitle-line"'), false, 'index.html 不得再保留已迁移的字幕静态节点 #subtitle-line');
  const 字幕 = 读('client/world/js/字幕.js');
  assert.ok(字幕.includes("export const 字幕层编号 = '演出字幕层'"), '字幕.js 必须导出 演出字幕层 编号');
  assert.ok(字幕.includes('层.id = 字幕层编号'), '字幕.js 必须动态创建 #演出字幕层');
  assert.ok(字幕.includes('文档.body.appendChild(层)'), '字幕.js 必须把 #演出字幕层 挂到 body');
  assert.ok(字幕.includes('演出字幕文本'), '字幕.js 必须渲染字幕文本节点');
  assert.ok(读('client/styles/字幕.css').includes('.演出字幕层'), '字幕.css 必须提供 .演出字幕层 样式');
});

test('挂载链_B3.1同步覆盖层包装层与子节点归属', () => {
  const 根 = 读('client/ui/界面/界面根.vue');
  const 玩家状态 = 读('client/ui/界面/HUD/玩家状态.vue');
  const 通缉 = 读('client/ui/界面/HUD/通缉HUD.vue');
  const 目标 = 读('client/ui/界面/HUD/任务目标.vue');
  const 小地图 = 读('client/ui/界面/HUD/小地图.vue');
  const 罗盘 = 读('client/ui/界面/HUD/罗盘.vue');
  const 导航 = 读('client/ui/界面/HUD/导航横幅.vue');
  const 交互 = 读('client/ui/界面/HUD/交互提示.vue');
  const 准星 = 读('client/ui/界面/HUD/字幕准星.vue');
  const 商店 = 读('client/ui/界面/HUD/商店状态.vue');
  const 经济 = 读('client/ui/界面/HUD/经济提示.vue');
  const 死亡 = 读('client/ui/界面/死亡/死亡界面.vue');
  const 失败 = 读('client/ui/界面/死亡/任务失败.vue');
  const 社交 = 读('client/ui/界面/社交/社交面板.vue');
  for (const [名, 源] of [
    ['玩家状态', 玩家状态], ['通缉HUD', 通缉], ['任务目标', 目标], ['小地图', 小地图], ['罗盘', 罗盘],
    ['导航横幅', 导航], ['交互提示', 交互], ['字幕准星', 准星], ['商店状态', 商店], ['经济提示', 经济],
    ['死亡界面', 死亡], ['任务失败', 失败], ['社交面板', 社交]
  ] as const) {
    assert.ok(源.includes('<template>'), `${名}.vue 缺少模板`);
    assert.equal(源.includes('<style'), false, `${名}.vue 不得带样式块`);
    assert.equal(源.includes('reka-ui'), false, `${名}.vue 不得引入 reka-ui`);
    assert.equal(源.includes('@animate-ui/vue'), false, `${名}.vue 不得引入 @animate-ui/vue`);
  }
  assert.ok(根.includes('onMounted'), '界面根必须在挂载后补齐文案');
  assert.ok(根.includes('填充界面'), '界面根必须调用填充界面');
  const 顶栈起 = 根.indexOf('id="hud-top-stack"');
  assert.ok(顶栈起 > 0, '界面根必须同步重建 #hud-top-stack');
  const 顶栈 = 根.slice(顶栈起, 根.indexOf('</div>', 顶栈起));
  assert.ok(顶栈.includes('<WantedHud />'), '#hud-top-stack 必须包住通缉HUD');
  assert.ok(顶栈.includes('<ObjectiveHud />'), '#hud-top-stack 必须包住任务目标');
  assert.ok(顶栈.includes('<Minimap />'), '#hud-top-stack 必须包住小地图');
  assert.ok(顶栈.indexOf('<WantedHud />') < 顶栈.indexOf('<ObjectiveHud />'), '通缉HUD 必须排在任务目标之前');
  assert.ok(顶栈.indexOf('<ObjectiveHud />') < 顶栈.indexOf('<Minimap />'), '任务目标必须排在小地图之前');
  const 左下起 = 根.indexOf('class="hud hud-bottom-left"');
  assert.ok(左下起 > 0, '界面根必须同步重建 .hud.hud-bottom-left');
  const 左下 = 根.slice(左下起, 根.indexOf('</div>', 左下起));
  assert.ok(左下.includes('<NavBanner />'), '.hud-bottom-left 必须包住导航横幅');
  assert.ok(根.includes('<Crosshair />'), '界面根必须同步接入字幕准星');
  assert.ok(根.includes('<Compass />'), '界面根必须同步接入罗盘');
  assert.ok(根.includes('<PlayerStatus />'), '界面根必须同步接入玩家状态');
  assert.ok(根.includes('<InteractionHints />'), '界面根必须同步接入交互提示');
  assert.ok(根.includes('<StoreStatus />'), '界面根必须同步接入商店状态');
  assert.ok(根.includes('<EconomyHint />'), '界面根必须同步接入经济提示');
  assert.ok(根.includes('<DeathScreen />'), '界面根必须同步接入死亡界面');
  assert.ok(根.includes('<MissionFailed />'), '界面根必须同步接入任务失败');
  assert.ok(根.includes('<SocialPanel />'), '界面根必须同步接入社交面板');
  for (const id of ['player-status', 'wanted-hud', 'objective-hud', 'minimap-card', 'compass-strip', 'hud-location', 'nav-banner', 'minimap-distance', 'interaction-hints', 'world-hint', 'store-status', 'economy-hint', 'death-screen', 'mission-failed', 'social-panel', 'underwater-filter', 'aim-reticle', 'damage-vignette', 'hud-carry', 'player-coordinates']) {
    assert.equal(根.includes(`id="${id}"`), false, `界面根不得直接渲染 #${id}，应由子组件托管`);
  }
  assert.ok(玩家状态.includes('id="player-status"'));
  assert.ok(玩家状态.includes('id="hud-carry"'));
  assert.ok(玩家状态.includes('id="player-coordinates"'));
  for (const 键 of ['health', 'armor', 'stamina', 'focus']) assert.ok(玩家状态.includes(`data-status="${键}"`), `玩家状态缺 ${键} 行`);
  assert.ok(通缉.includes('id="wanted-hud"'));
  assert.ok(通缉.includes('id="wanted-stars"'));
  assert.ok(通缉.includes('id="hud-money"'));
  assert.ok(通缉.indexOf('id="wanted-stars"') < 通缉.indexOf('id="hud-money"'), '通缉星行必须排在金钱行之上');
  assert.equal(玩家状态.includes('id="wanted-stars"'), false, '玩家状态不得含 wanted-stars');
  assert.equal(玩家状态.includes('id="hud-money"'), false, '玩家状态不得含 hud-money');
  assert.ok(目标.includes('id="objective-hud"'));
  assert.ok(目标.includes('id="objective-name"'));
  assert.ok(目标.includes('id="objective-line"'));
  assert.ok(目标.includes('id="objective-progress"'));
  assert.ok(目标.includes('id="objective-reward"'));
  assert.ok(小地图.includes('id="minimap-card"'));
  assert.ok(小地图.includes('class="panel radar radar-square"'));
  assert.equal(小地图.includes('hud-top-stack'), false, '小地图不得自带包装层');
  assert.ok(罗盘.includes('id="compass-strip"'));
  assert.ok(罗盘.includes('id="compass-letters"'));
  assert.ok(罗盘.includes('id="compass-waypoint"'));
  assert.ok(导航.includes('id="hud-location"'));
  assert.ok(导航.includes('id="nav-banner"'));
  assert.ok(导航.includes('id="nav-arrow"'));
  assert.ok(导航.includes('id="nav-maneuver"'));
  assert.ok(导航.includes('id="nav-distance"'));
  assert.ok(导航.includes('id="minimap-distance"'));
  assert.ok(交互.includes('id="interaction-hints"'));
  assert.ok(交互.includes('id="interaction-text"'));
  assert.ok(交互.includes('id="interaction-key"'));
  assert.ok(交互.includes('id="world-hint"'));
  assert.ok(交互.includes('id="world-hint-text"'));
  assert.ok(交互.includes('id="world-hint-key"'));
  assert.ok(准星.includes('class="hud hud-bottom-center"'));
  assert.ok(准星.includes('id="aim-reticle"'));
  assert.ok(准星.includes('id="damage-vignette"'));
  assert.ok(准星.includes('id="underwater-filter"'));
  const 底中 = 准星.slice(准星.indexOf('class="hud hud-bottom-center"'), 准星.indexOf('</div>', 准星.indexOf('id="aim-reticle"')));
  assert.ok(底中.includes('id="aim-reticle"'), '准星必须留在 .hud-bottom-center 内');
  assert.equal(底中.includes('underwater-filter'), false, '#underwater-filter 不得放进 .hud-bottom-center');
  assert.equal(底中.includes('damage-vignette'), false, '#damage-vignette 不得放进 .hud-bottom-center');
  assert.ok(商店.includes('id="store-status"'));
  assert.ok(经济.includes('id="economy-hint"'));
  assert.ok(死亡.includes('id="death-screen"'));
  assert.ok(死亡.includes('id="death-actions"'));
  assert.ok(死亡.includes('id="death-retry"'));
  assert.ok(死亡.includes('id="death-skip"'));
  assert.ok(死亡.includes('id="respawn-button"'));
  assert.ok(失败.includes('id="mission-failed"'));
  assert.ok(失败.includes('id="mission-failed-progress"'));
  assert.ok(失败.includes('id="mission-failed-actions"'));
  assert.ok(社交.includes('id="social-panel"'));
  assert.ok(社交.includes('id="social-close"'));
  assert.ok(社交.includes('id="friend-list"'));
  assert.ok(社交.includes('id="mission-list"'));
  const 全源 = 读界面源();
  const 唯一id = [
    'hud-top-stack', 'player-status', 'hud-carry', 'player-coordinates', 'wanted-hud', 'wanted-stars', 'hud-money',
    'objective-hud', 'minimap-card', 'compass-strip', 'hud-location', 'nav-banner', 'minimap-distance',
    'interaction-hints', 'world-hint', 'store-status', 'economy-hint', 'aim-reticle', 'damage-vignette',
    'underwater-filter', 'death-screen', 'mission-failed', 'social-panel'
  ];
  for (const id of 唯一id) {
    const 次数 = 全源.split(`id="${id}"`).length - 1;
    assert.equal(次数, 1, `#${id} 必须唯一，实际 ${次数}`);
  }
  const 应用样式 = 读('client/ui/app.css');
  const 应用块 = 应用样式.slice(应用样式.lastIndexOf('#app'), 应用样式.indexOf('}', 应用样式.lastIndexOf('#app')) + 1);
  assert.ok(应用块.includes('display: contents'), 'app.css 的 #app 必须 display: contents');
  assert.equal(读('client/ui/设置与引导.css').includes('#app'), false, '设置与引导.css 不得再写 #app');
  const HUD样式 = 读('client/ui/实机HUD.css');
  const zoom块 = HUD样式.slice(HUD样式.indexOf('#app .hud > *'), HUD样式.indexOf('}', HUD样式.indexOf('#app .hud > *')) + 1);
  assert.ok(zoom块.includes('#app #store-status'), 'zoom 规则必须包含 #app #store-status');
  assert.match(zoom块, /zoom:\s*var\(--ui-scale,\s*1\)/);
  assert.ok(HUD样式.includes(':where(#app) > .hud-bottom-left'), '实机HUD.css 必须用 :where(#app) > .hud-bottom-left 保持层叠权重');
  assert.ok(HUD样式.includes(':where(#app) > .hud-bottom-center'), '实机HUD.css 必须用 :where(#app) > .hud-bottom-center 保持层叠权重');
  assert.ok(HUD样式.includes('body:not(.touch-enabled) .hud-bottom-left { bottom:'), '桌面左下栈必须保留小地图上方偏移');
  assert.equal(HUD样式.includes('body > .hud-bottom-left'), false, '实机HUD.css 不得保留 body > .hud-bottom-left');
  assert.equal(HUD样式.includes('body > .hud-bottom-center'), false, '实机HUD.css 不得保留 body > .hud-bottom-center');
  assert.ok(HUD样式.includes('#app #death-screen'), '死亡界面必须恢复 pointer-events');
  assert.ok(HUD样式.includes('#app #mission-failed'), '任务失败必须恢复 pointer-events');
  assert.ok(HUD样式.includes('#app #social-panel'), '社交面板必须恢复 pointer-events');
  const 入口样式 = 读('client/ui/入口.css');
  assert.ok(入口样式.includes('#app > .hud-top-stack { padding-right:'), '入口.css 必须用 #app > .hud-top-stack');
  assert.ok(入口样式.includes('body.touch-enabled #app > .hud-top-stack { padding-right:'), '触屏顶栈规则必须用 #app >');
  assert.equal(入口样式.includes('body > .hud-top-right'), false, '入口.css 必须删除死规则 body > .hud-top-right');
});

test('挂载链_B3.2暂停面板同步接入且唯一', () => {
  const 根 = 读('client/ui/界面/界面根.vue');
  const 暂停面板 = 读('client/ui/界面/暂停/暂停面板.vue');
  const 角色档案 = 读('client/ui/界面/暂停/角色档案.vue');
  const 存档槽 = 读('client/ui/界面/暂停/存档槽.vue');
  const 任务日志 = 读('client/ui/界面/暂停/任务日志.vue');
  const 任务简报 = 读('client/ui/界面/暂停/任务简报.vue');
  for (const [名, 源] of [
    ['暂停面板', 暂停面板], ['角色档案', 角色档案], ['存档槽', 存档槽], ['任务日志', 任务日志], ['任务简报', 任务简报]
  ] as const) {
    assert.ok(源.includes('<template>'), `${名}.vue 缺少模板`);
    assert.equal(源.includes('<style'), false, `${名}.vue 不得带样式块`);
    assert.equal(源.includes('reka-ui'), false, `${名}.vue 不得引入 reka-ui`);
    assert.equal(源.includes('@animate-ui/vue'), false, `${名}.vue 不得引入 @animate-ui/vue`);
  }
  assert.ok(根.includes("import 暂停面板 from './暂停/暂停面板.vue';"), '界面根必须静态 import 暂停面板');
  assert.ok(根.includes('<PausePanel />'), '界面根必须同步接入暂停面板');
  assert.equal(根.includes('id="pause-panel"'), false, '界面根不得直接渲染 #pause-panel，应由暂停面板托管');
  assert.ok(暂停面板.includes('id="pause-panel"'));
  assert.ok(暂停面板.includes("import 角色档案 from './角色档案.vue';"));
  assert.ok(暂停面板.includes("import 存档槽 from './存档槽.vue';"));
  assert.ok(暂停面板.includes("import 任务日志 from './任务日志.vue';"));
  assert.ok(暂停面板.includes("import 任务简报 from './任务简报.vue';"));
  assert.ok(暂停面板.includes('<RoleProfile />'));
  assert.ok(暂停面板.includes('<SaveSlots />'));
  assert.ok(暂停面板.includes('<MissionLog />'));
  assert.ok(暂停面板.includes('<MissionBrief />'));
  for (const id of ['pause-tab-map', 'pause-tab-game', 'pause-tab-store', 'pause-tab-help', 'pause-tab-photo', 'pause-tab-settings']) {
    assert.ok(暂停面板.includes(`id="${id}"`), `暂停面板缺少页签 #${id}`);
  }
  for (const id of ['pause-page-地图', 'pause-page-游戏', 'pause-page-商店', 'pause-page-帮助', 'pause-page-摄影棚', 'pause-page-设置']) {
    assert.ok(暂停面板.includes(`id="${id}"`), `暂停面板缺少页面 #${id}`);
  }
  for (const id of ['pause-settings-open', 'pause-exit', 'pause-close', 'pause-resume', 'pause-open-map', 'pause-logout', 'pause-crime-list', 'pause-stats-grid', 'pause-friends']) {
    assert.ok(暂停面板.includes(`id="${id}"`), `暂停面板缺少 #${id}`);
  }
  for (const id of ['pause-save-slots', 'pause-save-gate', 'pause-save-game', 'pause-load-game', 'pause-new-game']) {
    assert.ok(存档槽.includes(`id="${id}"`), `存档槽缺少 #${id}`);
  }
  for (const id of ['pause-mission-log-list', 'pause-mission-log-detail']) {
    assert.ok(任务日志.includes(`id="${id}"`), `任务日志缺少 #${id}`);
  }
  assert.ok(任务简报.includes('id="pause-brief-sheet"'), '任务简报缺少 #pause-brief-sheet');
  assert.ok(角色档案.includes('data-主角="lucia"') && 角色档案.includes('data-主角="jason"'), '角色档案缺少双角色卡');
  const 页面 = 读('index.html');
  assert.equal(页面.includes('id="pause-panel"'), false, 'index.html 不得再保留已迁移的暂停面板 #pause-panel');
  const 全源 = 读界面源();
  for (const id of ['pause-panel', 'pause-save-slots', 'pause-mission-log-list', 'pause-brief-sheet', 'pause-crime-list', 'pause-stats-grid', 'pause-settings-open', 'pause-exit']) {
    const 次数 = 全源.split(`id="${id}"`).length - 1;
    assert.equal(次数, 1, `#${id} 必须唯一，实际 ${次数}`);
  }
  const HUD样式 = 读('client/ui/实机HUD.css');
  const 暂停块 = HUD样式.slice(HUD样式.indexOf('#pause-panel {'), HUD样式.indexOf('}', HUD样式.indexOf('#pause-panel {')) + 1);
  assert.ok(暂停块.includes('z-index: 62'), '#pause-panel 的 z-index 62 必须留在实机HUD.css');
  assert.ok(暂停块.includes('pointer-events: auto'), '#pause-panel 必须恢复 pointer-events');
});

function 解析导入(源: string): string[] {
  const 结果: string[] = [];
  for (const 匹 of 源.matchAll(/(?:from\s+|import\s+)['"]([^'"]+)['"]/g)) 结果.push(匹[1]);
  return 结果;
}

function 解析相对(当前: string, 说明: string): string | null {
  if (!说明.startsWith('.')) return null;
  const 基 = posix.normalize(posix.join(posix.dirname(当前), 说明));
  const 候选 = [基];
  if (基.endsWith('.js')) 候选.push(基.slice(0, -3) + '.ts', 基.slice(0, -3) + '.vue');
  if (基.endsWith('.ts')) 候选.push(基.slice(0, -3) + '.js');
  for (const 项 of 候选) if (有(项)) return 项;
  return null;
}

function 传递图(起点: string[]): { 文件: Set<string>; 外部: Set<string> } {
  const 文件 = new Set<string>();
  const 外部 = new Set<string>();
  const 栈 = [...起点];
  while (栈.length > 0) {
    const 当前 = 栈.pop()!;
    if (文件.has(当前)) continue;
    文件.add(当前);
    const 源 = 读(当前);
    for (const 说明 of 解析导入(源)) {
      if (说明.startsWith('.')) {
        const 目标 = 解析相对(当前, 说明);
        if (目标 && !文件.has(目标)) 栈.push(目标);
      } else {
        外部.add(说明);
      }
    }
  }
  return { 文件, 外部 };
}

test('挂载链_B3.3设置同步壳与异步内层门控', () => {
  const 根 = 读('client/ui/界面/界面根.vue');
  const 面板 = 读('client/ui/界面/设置/界面设置面板.vue');
  const 状态 = 读('client/ui/界面/设置/设置状态.ts');
  const 引导状态 = 读('client/ui/界面/引导/引导状态.ts');
  const 设置 = 读('client/ui/设置与引导.ts');
  assert.equal((根.match(/id="settings-panel"/g) ?? []).length, 1, '#settings-panel 必须唯一');
  assert.ok(根.includes("defineAsyncComponent(() => import('./设置/界面设置面板.vue'))"), '设置内层必须异步加载');
  assert.ok(根.includes('v-if="首次打开已挂载"'), '内层必须由首次打开门控');
  assert.equal(根.includes("from './设置/界面设置面板.vue'"), false, '界面根不得静态 import 设置内层');
  for (const id of ['settings-back', 'settings-home', 'settings-undo', 'settings-close', 'settings-detail', 'settings-restore', 'settings-quit']) {
    assert.equal((根.match(new RegExp(`id="${id}"`, 'g')) ?? []).length, 1, `#${id} 必须唯一`);
  }
  assert.ok(根.includes('role="tablist"'));
  assert.ok(根.includes(':aria-selected='));
  assert.ok(根.includes('id="settings-detail"'));
  assert.ok(根.includes('aria-live="polite"'));
  assert.ok(根.includes('id="settings-restore"'));
  const 构建段 = 设置.slice(设置.indexOf('private 构建设置(): void {'), 设置.indexOf('private 渲染说明('));
  assert.equal(构建段.includes('createElement'), false, '构建设置不得 createElement');
  assert.equal(构建段.includes('appendChild'), false, '构建设置不得 appendChild');
  assert.ok(设置.includes('标记首次打开已挂载()'));
  assert.equal(状态.includes('vue'), false, '设置状态不得 import vue');
  assert.ok(引导状态.includes("from '../../设置数据.js'"));
  assert.equal(引导状态.includes("titleKey: '引导.探索标题'"), false, '引导步骤不得双源');
  for (const 页 of ['显示', '画面', '音量', '控制', '游戏', '无障碍', '账号', '反馈', '关于']) assert.ok(面板.includes(`设置页-${页}`), `设置内层缺页 ${页}`);
});

test('挂载链_B3.4经济同步壳与异步内层门控', () => {
  const 根 = 读('client/ui/界面/界面根.vue');
  const 面板 = 读('client/ui/界面/经济/界面经济面板.vue');
  const 商店 = 读('client/ui/界面/经济/商店.vue');
  const 赌场 = 读('client/ui/界面/经济/赌场.vue');
  const 状态 = 读('client/ui/界面/经济/经济状态.ts');
  const 经济 = 读('client/ui/经济界面.ts');
  assert.equal((根.match(/id="economy-panel"/g) ?? []).length, 1, '#economy-panel 必须唯一');
  assert.equal((根.match(/id="economy-card"/g) ?? []).length, 1, '#economy-card 必须唯一');
  assert.ok(根.includes("defineAsyncComponent(() => import('./经济/界面经济面板.vue'))"), '经济内层必须异步加载');
  assert.ok(根.includes('v-if="经济首次打开已挂载"'), '经济内层必须由首次打开门控');
  assert.equal(根.includes("from './经济/界面经济面板.vue'"), false, '界面根不得静态 import 经济内层');
  assert.equal(状态.includes('vue'), false, '经济状态不得 import vue');
  for (const [名, 源] of [['界面经济面板', 面板], ['商店', 商店], ['赌场', 赌场]] as const) {
    assert.ok(源.includes('<template>'), `${名}.vue 缺少模板`);
    assert.equal(源.includes('<style'), false, `${名}.vue 不得带样式块`);
  }
  assert.ok(面板.includes("import 商店 from './商店.vue';"));
  assert.ok(面板.includes("import 赌场 from './赌场.vue';"));
  assert.ok(商店.includes('经济状态.商店标签'));
  assert.ok(商店.includes('经济状态.商店说明可见'));
  assert.ok(赌场.includes('设置经济提示'));
  const 关闭段 = 经济.slice(经济.indexOf('关闭(): void {'), 经济.indexOf('打开商店('));
  assert.equal(关闭段.includes('replaceChildren'), false, '关闭() 不得 replaceChildren');
  assert.equal(关闭段.includes('innerHTML'), false, '关闭() 不得 innerHTML');
  assert.ok(关闭段.includes('关闭经济状态()'), '关闭() 必须写 store');
  assert.ok(经济.includes("经济状态.模式 !== '商店'"), '刷新商店必须按 store 模式分流');
  assert.ok(经济.includes("经济状态.模式 !== '赌场'"), '刷新赌场必须按 store 模式分流');
  const 页面 = 读('index.html');
  assert.equal(页面.includes('id="economy-panel"'), false, 'index.html 不得再保留静态 #economy-panel');
  assert.equal(页面.includes('id="economy-card"'), false, 'index.html 不得再保留静态 #economy-card');
  assert.equal(页面.includes('界面经济面板'), false, 'index.html 不得预加载经济异步内层');
  const 入口 = 读('client/入口.ts');
  assert.equal(入口.includes('界面经济面板'), false, '入口不得引用经济异步内层');
  const 静态图 = 传递图(['client/ui/界面/界面根.vue']);
  assert.equal(静态图.文件.has('client/ui/界面/经济/界面经济面板.vue'), false, '界面根静态 import 图不得包含经济异步内层');
  assert.ok(根.includes('经济内层已挂载'), '界面根必须跟踪内层挂载态');
  assert.ok(根.includes(':aria-busy='), '首次打开加载中必须标 aria-busy');
  assert.ok(根.includes('class="economy-skeleton"'), '首次打开加载中必须显示骨架');
  assert.ok(面板.includes('onMounted'), '异步内层必须在挂载后回报');
  assert.ok(面板.includes('标记经济内层已挂载()'), '异步内层必须调用 标记经济内层已挂载');
  assert.ok(状态.includes('内层已挂载'), '经济状态必须记录内层挂载态');
  const 全源 = 读界面源();
  for (const id of ['economy-panel', 'economy-card']) {
    const 次数 = 全源.split(`id="${id}"`).length - 1;
    assert.equal(次数, 1, `#${id} 必须唯一，实际 ${次数}`);
  }
});

test('挂载链_界面根与同步子组件传递import图不含Reka与Animate', () => {
  const 图 = 传递图(['client/ui/界面/界面根.vue', 'client/ui/界面/引导/引导面板.vue']);
  assert.ok(图.文件.has('client/ui/界面/引导/引导面板.vue'), '传递图必须包含引导面板');
  assert.ok(图.文件.has('client/ui/界面/界面根.vue'), '传递图必须包含界面根');
  for (const 文件 of [
    'client/ui/界面/HUD/玩家状态.vue', 'client/ui/界面/HUD/通缉HUD.vue', 'client/ui/界面/HUD/任务目标.vue',
    'client/ui/界面/HUD/小地图.vue', 'client/ui/界面/HUD/罗盘.vue', 'client/ui/界面/HUD/导航横幅.vue',
    'client/ui/界面/HUD/交互提示.vue', 'client/ui/界面/HUD/字幕准星.vue', 'client/ui/界面/HUD/商店状态.vue',
    'client/ui/界面/HUD/经济提示.vue', 'client/ui/界面/死亡/死亡界面.vue', 'client/ui/界面/死亡/任务失败.vue',
    'client/ui/界面/社交/社交面板.vue', 'client/ui/界面/暂停/暂停面板.vue', 'client/ui/界面/暂停/角色档案.vue',
    'client/ui/界面/暂停/存档槽.vue', 'client/ui/界面/暂停/任务日志.vue', 'client/ui/界面/暂停/任务简报.vue'
  ]) {
    assert.ok(图.文件.has(文件), `传递图必须包含 ${文件}`);
  }
  const 违禁 = [...图.外部].filter(项 => 项 === 'reka-ui' || 项.startsWith('reka-ui/') || 项 === '@animate-ui/vue' || 项.startsWith('@animate-ui/vue/'));
  assert.deepEqual(违禁, [], `同步壳传递 import 图不得含 Reka/Animate：${违禁.join('、')}`);
  for (const 文件 of 图.文件) {
    const 源 = 读(文件);
    assert.equal(/from\s+['"]reka-ui/.test(源), false, `${文件} 静态引入 reka-ui`);
    assert.equal(/from\s+['"]@animate-ui\/vue/.test(源), false, `${文件} 静态引入 @animate-ui/vue`);
  }
});

test('挂载链_引导状态与引导面板委托契约', async () => {
  const 状态 = await import('../../client/ui/界面/引导/引导状态.js');
  assert.equal(typeof 状态.显示引导状态, 'function');
  assert.equal(typeof 状态.隐藏引导状态, 'function');
  assert.equal(typeof 状态.设置引导步骤, 'function');
  assert.equal(typeof 状态.注册引导动作, 'function');
  assert.equal(typeof 状态.执行引导下一步, 'function');
  assert.equal(typeof 状态.执行引导关闭, 'function');
  assert.equal(状态.引导状态.可见, false);
  assert.equal(状态.引导状态.步骤, 0);
  状态.显示引导状态();
  assert.equal(状态.引导状态.可见, true);
  状态.设置引导步骤(2);
  assert.equal(状态.引导状态.步骤, 2);
  状态.隐藏引导状态();
  assert.equal(状态.引导状态.可见, false);
  let 下一步次数 = 0;
  let 关闭次数 = 0;
  状态.注册引导动作({ 下一步: () => { 下一步次数 += 1; }, 关闭: () => { 关闭次数 += 1; } });
  状态.执行引导下一步();
  状态.执行引导关闭();
  assert.equal(下一步次数, 1);
  assert.equal(关闭次数, 1);
  状态.注册引导动作(null);
  状态.显示引导状态();
  状态.设置引导步骤(0);
  状态.执行引导下一步();
  assert.equal(状态.引导状态.步骤, 1, '未注册动作时下一步应推进步骤');
  状态.执行引导关闭();
  assert.equal(状态.引导状态.可见, false, '未注册动作时关闭应隐藏');
  状态.设置引导步骤(0);
  const 面板 = 读('client/ui/界面/引导/引导面板.vue');
  assert.ok(面板.includes("from './引导状态.js'"));
  assert.ok(面板.includes('执行引导下一步'));
  assert.ok(面板.includes('执行引导关闭'));
  assert.ok(面板.includes('use文本'));
  assert.ok(面板.includes('data-i18n-aria="引导.探索标题"'));
  assert.ok(面板.includes('data-i18n-aria="引导.关闭"'));
  assert.ok(面板.includes('data-i18n-aria="引导.跳过"'));
  assert.ok(面板.includes('引导状态.可见'));
});

test('挂载链_设置与引导引导部分改store委托且保留撤销与事件', () => {
  const 设置 = 读('client/ui/设置与引导.ts');
  assert.ok(设置.includes("from './界面/引导/引导状态.js'"));
  assert.ok(设置.includes('注册引导动作({ 下一步: () => this.下一步(), 关闭: () => this.关闭引导() })'));
  assert.ok(设置.includes("import { 创建点击节流 } from './框架/节流.js';"));
  assert.ok(设置.includes("export { 创建点击节流 } from './框架/节流.js';"));
  assert.ok(设置.includes('创建点击节流(300)'));
  const 引导段 = 设置.slice(设置.indexOf('private 显示引导(): void {'));
  assert.ok(引导段.includes("document.getElementById('tutorial-panel')"));
  assert.ok(引导段.includes('显示引导状态()'));
  assert.ok(引导段.includes('隐藏引导状态()'));
  assert.ok(引导段.includes('设置引导步骤('));
  assert.ok(引导段.includes("记录撤销('tutorial-panel')"));
  assert.ok(引导段.includes("new Event('leonida:map-open')"));
  assert.ok(引导段.includes("new Event('leonida:map-close')"));
  assert.equal(引导段.includes('createElement'), false, '显示引导不得再 createElement 根');
  const 样式 = 读('client/ui/设置与引导.css');
  const 块起 = 样式.indexOf('.tutorial-panel {');
  assert.ok(块起 >= 0, '设置与引导.css 必须保留 .tutorial-panel 块');
  const 块 = 样式.slice(块起, 样式.indexOf('}', 块起) + 1);
  assert.ok(块.includes('z-index: 66'));
  assert.ok(块.includes('pointer-events: auto'));
  assert.equal(样式.includes('.tutorial-panel button'), false, '教程按钮样式应迁到控件类别名');
  const 关闭起 = 样式.indexOf('#tutorial-close {');
  assert.ok(关闭起 >= 0);
  const 关闭块 = 样式.slice(关闭起, 样式.indexOf('}', 关闭起) + 1);
  assert.ok(关闭块.includes('min-height: 44px'), '教程关闭钮命中区必须 44px');
  assert.ok(样式.includes('var(--动效-控件过渡)'));
  assert.equal(/cubic-bezier\(/.test(样式), false);
});


test('挂载链_B3.5全图玩法抢劫触屏潜水篮球同步接入且构造期id唯一', () => {
  const 根 = 读('client/ui/界面/界面根.vue');
  const 全图 = 读('client/ui/界面/全图/全图.vue');
  const 玩法 = 读('client/ui/界面/玩法/玩法HUD.vue');
  const 抢劫 = 读('client/ui/界面/抢劫/抢劫HUD.vue');
  const 小游戏 = 读('client/ui/界面/抢劫/小游戏.vue');
  const 过场 = 读('client/ui/界面/抢劫/过场.vue');
  const 触屏 = 读('client/ui/界面/触屏/触屏控制.vue');
  const 潜水 = 读('client/ui/界面/潜水/潜水HUD.vue');
  const 篮球 = 读('client/ui/界面/篮球/篮球HUD.vue');
  for (const [名, 源] of [
    ['全图', 全图], ['玩法HUD', 玩法], ['抢劫HUD', 抢劫], ['小游戏', 小游戏], ['过场', 过场],
    ['触屏控制', 触屏], ['潜水HUD', 潜水], ['篮球HUD', 篮球]
  ] as const) {
    assert.ok(源.includes('<template>'), `${名}.vue 缺少模板`);
    assert.equal(源.includes('<style'), false, `${名}.vue 不得带样式块`);
    assert.equal(源.includes('<script'), false, `${名}.vue 必须是纯模板同步组件`);
    assert.equal(源.includes('reka-ui'), false, `${名}.vue 不得引入 reka-ui`);
    assert.equal(源.includes('@animate-ui/vue'), false, `${名}.vue 不得引入 @animate-ui/vue`);
    assert.equal(源.includes('motion-v'), false, `${名}.vue 不得引入 motion-v`);
    assert.equal(源.includes('defineAsyncComponent'), false, `${名}.vue 不得异步加载`);
  }
  for (const 导入 of [
    "import FullMap from './全图/全图.vue';",
    "import PlayHud from './玩法/玩法HUD.vue';",
    "import RobberyHud from './抢劫/抢劫HUD.vue';",
    "import HeistGame from './抢劫/小游戏.vue';",
    "import HeistCinematic from './抢劫/过场.vue';",
    "import TouchControls from './触屏/触屏控制.vue';",
    "import DivingHud from './潜水/潜水HUD.vue';",
    "import BasketballHud from './篮球/篮球HUD.vue';"
  ]) assert.ok(根.includes(导入), `界面根必须静态 import：${导入}`);
  for (const 标签 of ['<FullMap />', '<PlayHud />', '<RobberyHud />', '<HeistGame />', '<HeistCinematic />', '<TouchControls />', '<DivingHud />', '<BasketballHud />']) {
    assert.ok(根.includes(标签), `界面根必须同步渲染 ${标签}`);
  }
  assert.equal((根.match(/id="weapon-wheel"/g) ?? []).length, 1, '#weapon-wheel 空壳必须由界面根渲染且唯一');
  assert.equal((根.match(/id="radio-bar"/g) ?? []).length, 1, '#radio-bar 空壳必须由界面根渲染且唯一');
  assert.ok(根.includes('class="weapon-wheel hidden"'), '#weapon-wheel 空壳必须保留 weapon-wheel hidden 类');
  assert.equal(根.includes('id="fullmap-modal"'), false, '界面根不得直接渲染 #fullmap-modal，应由全图.vue 托管');
  const 动作段 = 触屏.slice(触屏.indexOf('class="touch-actions"'), 触屏.indexOf('class="touch-hotbar"'));
  assert.ok(动作段.includes('id="play-charge-touch"'), '#play-charge-touch 必须落在 #touch-controls .touch-actions 内');
  assert.ok(动作段.includes('id="world-action-touch"'), '#world-action-touch 必须落在 .touch-actions 内');
  assert.equal(玩法.includes('play-charge-touch'), false, '玩法HUD.vue 不得渲染 #play-charge-touch');
  assert.ok(玩法.includes('id="play-hud"'), '玩法HUD.vue 必须托管 #play-hud');
  for (const id of ['play-strike', 'play-finish', 'play-abort', 'play-meter', 'play-charge']) assert.ok(玩法.includes(`id="${id}"`), `玩法HUD 缺少 #${id}`);
  for (const id of ['fullmap-modal', 'fullmap-canvas', 'fullmap-canvas-wrap', 'fullmap-search', 'fullmap-hover-info', 'fullmap-player-info', 'fullmap-poi-tip', 'fullmap-poi-layer', 'map-compass-needle', 'close-fullmap-btn', 'map-zoom-in', 'map-zoom-out', 'map-center-player', 'map-view-all', 'fullmap-filter-list', 'fullmap-filter-all', 'fullmap-filter-none', 'map-coordinates']) {
    assert.ok(全图.includes(`id="${id}"`), `全图.vue 缺少构造期节点 #${id}`);
  }
  assert.ok(全图.includes('class="panel fullmap-status"'), '全图.vue 必须保留 .fullmap-status 面板');
  for (const id of ['robbery-hud', 'robbery-shop', 'robbery-phase', 'robbery-timer', 'robbery-help', 'robbery-action']) assert.ok(抢劫.includes(`id="${id}"`), `抢劫HUD 缺少 #${id}`);
  for (const id of ['heist-panel', 'heist-control', 'heist-control-text', 'heist-control-state', 'heist-hack', 'heist-cams', 'heist-rhythm', 'heist-rhythm-fill', 'heist-hack-text', 'heist-hack-miss', 'heist-box', 'heist-dial', 'heist-dial-target', 'heist-dial-needle', 'heist-box-text', 'heist-box-miss', 'heist-box-stages']) assert.ok(小游戏.includes(`id="${id}"`), `小游戏.vue 缺少 #${id}`);
  for (const id of ['heist-cinematic', 'heist-cinematic-title', 'heist-subtitle']) assert.ok(过场.includes(`id="${id}"`), `过场.vue 缺少 #${id}`);
  for (const id of ['touch-controls', 'touch-stick', 'touch-stick-knob', 'touch-hint-stack', 'touch-map', 'touch-pause', 'touch-crouch']) assert.ok(触屏.includes(`id="${id}"`), `触屏控制.vue 缺少 #${id}`);
  for (const id of ['diving-hud', 'dive-dots', 'dive-oxygen-fill', 'dive-oxygen-value', 'dive-discoveries', 'dive-discovery-count', 'dive-discovery-list']) assert.ok(潜水.includes(`id="${id}"`), `潜水HUD.vue 缺少 #${id}`);
  for (const id of ['basketball-hud', 'basketball-score', 'basketball-time', 'shot-meter', 'shot-target', 'shot-charge']) assert.ok(篮球.includes(`id="${id}"`), `篮球HUD.vue 缺少 #${id}`);
  const 页面 = 读('index.html');
  for (const id of [
    'fullmap-modal', 'weapon-wheel', 'robbery-hud', 'heist-panel', 'heist-cinematic',
    'play-hud', 'diving-hud', 'basketball-hud', 'touch-controls', 'touch-hint-stack', 'play-charge-touch', 'radio-bar'
  ]) assert.equal(页面.includes(`id="${id}"`), false, `index.html 不得再保留已迁 ${id}`);
  const 全源 = 读界面源();
  for (const id of [
    'fullmap-modal', 'fullmap-canvas', 'fullmap-search', 'fullmap-hover-info', 'fullmap-player-info', 'fullmap-poi-tip',
    'radio-bar', 'weapon-wheel', 'play-hud', 'play-strike', 'play-finish', 'play-abort', 'play-meter', 'play-charge',
    'play-charge-touch', 'world-action-touch', 'touch-controls', 'touch-stick', 'touch-hint-stack',
    'diving-hud', 'dive-discovery-list', 'robbery-hud', 'robbery-action', 'heist-panel', 'heist-cams',
    'heist-box-stages', 'heist-cinematic', 'heist-subtitle', 'basketball-hud', 'shot-meter'
  ]) {
    const 次数 = 全源.split(`id="${id}"`).length - 1;
    assert.equal(次数, 1, `#${id} 必须唯一，实际 ${次数}`);
  }
  assert.equal(全源.includes('id="photo-layer"'), false, '#photo-layer 仍由 游戏HUD.ts 拍照模式 在 body 建，不得由模板渲染');
  assert.ok(读('client/ui/游戏HUD.ts').includes("层.id = 'photo-layer'"), '拍照模式必须继续自建 #photo-layer');
  const 静态图 = 传递图(['client/ui/界面/界面根.vue']);
  for (const 文件 of [
    'client/ui/界面/全图/全图.vue', 'client/ui/界面/玩法/玩法HUD.vue', 'client/ui/界面/抢劫/抢劫HUD.vue',
    'client/ui/界面/抢劫/小游戏.vue', 'client/ui/界面/抢劫/过场.vue', 'client/ui/界面/触屏/触屏控制.vue',
    'client/ui/界面/潜水/潜水HUD.vue', 'client/ui/界面/篮球/篮球HUD.vue'
  ]) assert.ok(静态图.文件.has(文件), `同步 import 图必须包含 ${文件}`);
  const 违禁 = [...静态图.外部].filter(项 => 项 === 'reka-ui' || 项.startsWith('reka-ui/') || 项 === '@animate-ui/vue' || 项.startsWith('@animate-ui/vue/'));
  assert.deepEqual(违禁, [], `同步壳传递 import 图不得含 Reka/Animate：${违禁.join('、')}`);
  const HUD样式 = 读('client/ui/实机HUD.css');
  for (const 选择器 of ['#app #weapon-wheel', '#app #radio-bar', '#app #robbery-hud', '#app #heist-panel', '#app #play-hud', '#app #fullmap-modal']) {
    assert.ok(HUD样式.includes(选择器), `实机HUD.css 必须恢复 ${选择器} 的 pointer-events`);
  }
  const 尾部 = HUD样式.slice(HUD样式.lastIndexOf('.fullmap-modal {'));
  assert.ok(尾部.includes('min-height: 44px'), 'fullmap 筛选必须 44px 命中区');
  assert.ok(HUD样式.includes('.fullmap-search:focus-visible'), 'fullmap 必须补 :focus-visible 焦点环');
  assert.ok(尾部.includes('var(--外观-面-54)'), 'fullmap 底色必须令牌化');
  assert.equal(/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(尾部), false, 'fullmap 覆盖不得含裸色');
});
