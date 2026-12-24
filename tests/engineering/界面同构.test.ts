import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (相对: string): string => readFileSync(join(项目根, 相对), 'utf8').replace(/\r\n/g, '\n');

function 收集(目录: string, 后缀: string, 结果: string[] = []): string[] {
  for (const 项 of readdirSync(目录)) {
    const 全 = join(目录, 项);
    if (statSync(全).isDirectory()) 收集(全, 后缀, 结果);
    else if (项.endsWith(后缀)) 结果.push(全.slice(项目根.length).split('\\').join('/'));
  }
  return 结果;
}

const 界面文件 = ['index.html', ...收集(join(项目根, 'client/ui'), '.vue').sort()];
const 界面源 = 界面文件.map(读).join('\n');
const 计数 = (id: string): number => (界面源.match(new RegExp(`id="${id}"`, 'g')) ?? []).length;

const 构造期id = [
  'economy-panel', 'economy-card', 'store-status', 'economy-hint',
  'fullmap-modal', 'fullmap-canvas', 'fullmap-canvas-wrap', 'fullmap-poi-layer', 'fullmap-poi-tip',
  'fullmap-search', 'fullmap-hover-info', 'fullmap-player-info',
  'fullmap-filter-list', 'radio-bar', 'weapon-wheel',
  'settings-panel', 'settings-close', 'settings-back', 'settings-home', 'settings-undo',
  'tutorial-panel', 'pause-panel', 'play-hud', 'play-strike', 'play-finish', 'play-abort',
  'touch-controls', 'touch-stick', 'play-charge-touch', 'world-action-touch',
  'robbery-hud', 'heist-panel', 'heist-cinematic', 'diving-hud', 'basketball-hud'
];

const 世界脚本id: Array<[string, string[]]> = [
  ['client/world/js/世界地图.js', ['fullmap']],
  ['client/world/js/触屏控制.js', []],
  ['client/world/js/玩法交互.js', []],
  ['client/world/js/抢劫交互.js', []]
];

const ts构建id: Array<[string, string]> = [
  ['inventory-panel', 'client/ui/背包界面.ts'],
  ['wardrobe-panel', 'client/ui/衣柜界面.ts'],
  ['achievement-panel', 'client/ui/成就面板.ts'],
  ['challenge-panel', 'client/ui/挑战面板.ts'],
  ['melee-guide', 'client/ui/近战指引.ts'],
  ['dual-wield-hud', 'client/ui/双持HUD.ts'],
  ['play-status', 'client/ui/玩法状态条.ts'],
  ['photo-layer', 'client/ui/游戏HUD.ts'],
  ['garage-panel', 'client/ui/经济界面.ts'],
  ['mod-panel', 'client/ui/经济界面.ts']
];

test('界面同构_同步壳与模板的构造期id各唯一', () => {
  for (const id of 构造期id) assert.equal(计数(id), 1, `#${id} 在 index.html 与全部 .vue 合计必须恰好出现 1 次`);
});

test('界面同构_世界脚本查询的id都能在同步模板里命中', () => {
  for (const [文件, 前缀们] of 世界脚本id) {
    const 源 = 读(文件);
    const id们 = [...new Set([...源.matchAll(/getElementById\(\s*['"]([^'"]+)['"]\s*\)/g)].map(匹配 => 匹配[1]))]
      .filter(id => 前缀们.length === 0 || 前缀们.some(前缀 => id.startsWith(前缀)));
    assert.ok(id们.length > 0, `${文件} 没有解析出任何 id`);
    for (const id of id们) assert.equal(计数(id), 1, `${文件} 查询的 #${id} 必须由同步模板恰好渲染一次`);
  }
});

test('界面同构_世界脚本的选择器节点在同步模板里存在', () => {
  for (const [文件] of 世界脚本id) {
    const 源 = 读(文件);
    const 选择器 = [...new Set([...源.matchAll(/querySelector(?:All)?\(\s*['"]#([A-Za-z0-9_-]+)/g)].map(匹配 => 匹配[1]))];
    for (const id of 选择器) assert.equal(计数(id), 1, `${文件} 查询的 #${id} 必须由同步模板恰好渲染一次`);
  }
});

test('界面同构_TS构建的id只在唯一构建器出现且不与同步模板重复', () => {
  for (const [id, 文件] of ts构建id) {
    assert.equal(计数(id), 0, `#${id} 由 ${文件} 运行时构建，不得再出现在 index.html 或 .vue`);
    const 源 = 读(文件);
    assert.ok(源.includes(`'${id}'`) || 源.includes(`"${id}"`), `${文件} 没有构建 #${id}`);
  }
});

test('界面同构_触屏蓄力键位于动作组内且快捷栏在其之后', () => {
  const 触屏 = 读('client/ui/界面/触屏/触屏控制.vue');
  const 动作组 = 触屏.indexOf('class="touch-actions"');
  const 蓄力 = 触屏.indexOf('id="play-charge-touch"');
  const 快捷栏 = 触屏.indexOf('class="touch-hotbar"');
  assert.ok(动作组 >= 0 && 蓄力 > 动作组, '#play-charge-touch 必须落在 #touch-controls .touch-actions 内');
  assert.ok(快捷栏 > 蓄力, '快捷栏应排在动作组之后');
  const 根 = 触屏.indexOf('id="touch-controls"');
  assert.ok(根 >= 0 && 根 < 动作组, '#touch-controls 必须是触屏模板的根');
});

test('界面同构_设置同步壳自带四个动作键且不重复渲染', () => {
  const 界面根 = 读('client/ui/界面/界面根.vue');
  for (const id of ['settings-close', 'settings-back', 'settings-home', 'settings-undo']) {
    assert.equal((界面根.match(new RegExp(`id="${id}"`, 'g')) ?? []).length, 1, `${id} 必须只在界面根.vue 出现一次`);
  }
  const 设置 = 读('client/ui/设置与引导.ts');
  assert.equal(/createElement\(['"]button['"]\)/.test(设置), false, '设置动作键不得在脚本里再建一遍');
});
