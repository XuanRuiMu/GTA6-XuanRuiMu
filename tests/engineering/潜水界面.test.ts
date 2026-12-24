import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 发现注册表, 潜水参数, 最低潜水高度, 水面高度 } from '../../shared/domain/潜水领域.js';
import { 是水域坐标, 约束水域坐标, 约束潜水坐标 } from '../../shared/domain/罪恶都市世界.js';
import { 文本 as zh文本 } from '../../client/locales/zh-CN.js';
import { 文本 as en文本 } from '../../client/locales/en-US.js';
import { 发现清单条目列表 } from '../../client/ui/游戏HUD.js';
import { 读界面源 } from '../helpers/界面源.js';

const 静态页面 = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const 页面 = 读界面源();
const 字幕准星 = 读界面源('client/ui/界面/HUD/字幕准星.vue');
const 客户端 = readFileSync(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
const 控制器 = readFileSync(new URL('../../client/world/js/控制器.js', import.meta.url), 'utf8');
const 界面 = readFileSync(new URL('../../client/ui/游戏HUD.ts', import.meta.url), 'utf8');
const 样式 = readFileSync(new URL('../../client/ui/潜水HUD.css', import.meta.url), 'utf8');
const 生态 = readFileSync(new URL('../../client/world/js/水下生态.js', import.meta.url), 'utf8');

test('发现点_33项全部落在可游泳水域且约束不改写坐标', () => {
  assert.equal(发现注册表.length, 33);
  const 编号 = new Set<string>();
  for (const 点 of 发现注册表) {
    assert.equal(编号.has(点.id), false, '重复编号:' + 点.id);
    编号.add(点.id);
    assert.ok(点.y <= 水面高度 && 点.y >= 最低潜水高度, 点.id + ':高度越界');
    assert.equal(是水域坐标({ ...点 }), true, 点.id + ':不在水域');
    const 约束 = 约束水域坐标(点);
    assert.equal(约束.x, 点.x, 点.id + ':X被改写');
    assert.equal(约束.z, 点.z, 点.id + ':Z被改写');
    assert.deepEqual(约束潜水坐标(点), { x: 点.x, y: 点.y, z: 点.z }, 点.id + ':潜水约束改写');
  }
  assert.equal(潜水参数.发现半径 > 0, true);
});

test('潜水界面_页面包含矩形小地图氧气条按键提示和水下滤镜', () => {
  const 潜水HUD = 读界面源('client/ui/界面/潜水/潜水HUD.vue');
  for (const 标记 of ['id="diving-hud"', 'id="dive-dots"', 'id="dive-oxygen-fill"', 'id="dive-oxygen-value"', 'id="dive-discoveries"', 'id="dive-discovery-count"', 'id="dive-discovery-list"', 'data-i18n="潜水.发现清单"', 'data-i18n="潜水.下潜"', 'data-i18n="潜水.上浮"']) {
    assert.equal(潜水HUD.includes(标记), true, 标记);
    assert.equal(静态页面.includes(标记), false, `index.html 不得再保留已迁 ${标记}`);
  }
  assert.equal(页面.includes('id="underwater-filter"'), true, 'underwater-filter 仍由字幕准星.vue 托管');
  assert.match(静态页面, /<link rel="stylesheet" href="\.\/client\/ui\/潜水HUD\.css" \/>/);
  assert.equal(字幕准星.includes('id="underwater-filter"'), true, 'underwater-filter 必须在字幕准星.vue');
  assert.match(样式, /body\[data-game-state="diving"\] #minimap-card/);
  assert.match(样式, /\.dive-dot\s*\{/);
  assert.match(样式, /#underwater-filter/);
  assert.match(样式, /data-game-state="diving"\] #underwater-filter/);
  assert.match(样式, /\.dive-discoveries\s*\{/);
  assert.match(样式, /\.dive-discovery-in-range/);
  assert.match(样式, /\.dive-discoveries-collapsed/);
  assert.match(样式, /max-width: 900px/);
});

test('发现清单_按水平距离升序并标记已发现与当前可发现', () => {
  const 原点 = 发现注册表[0];
  const 清单 = 发现清单条目列表({ x: 原点.x, z: 原点.z }, new Set());
  assert.equal(清单.length, 8);
  assert.equal(清单[0].编号, 原点.id);
  assert.equal(清单[0].距离, 0);
  assert.equal(清单[0].状态键, '潜水.当前可发现');
  for (let 序号 = 1; 序号 < 清单.length; 序号++) assert.ok(清单[序号 - 1].距离 <= 清单[序号].距离, '距离未升序');
  const 已发现清单 = 发现清单条目列表({ x: 原点.x, z: 原点.z }, new Set([原点.id]));
  assert.equal(已发现清单[0].状态键, '潜水.已发现');
  const 远处清单 = 发现清单条目列表({ x: 0, z: 0 }, new Set());
  assert.equal(远处清单[0].状态键, '潜水.未发现');
  assert.equal(发现清单条目列表({ x: 0, z: 0 }, new Set(), 3).length, 3);
  assert.equal(发现清单条目列表({ x: 0, z: 0 }, new Set(), 0).length, 0);
});

test('发现清单_文案走翻译且折叠状态持久化', () => {
  assert.equal(界面.includes("取文本('潜水.清单项')"), true);
  assert.equal(界面.includes("取文本('潜水.发现点')"), true);
  assert.equal(界面.includes("取文本('潜水.已发现')"), true);
  assert.equal(界面.includes("取文本(条目.状态键)"), true);
  assert.equal(界面.includes('localStorage'), true);
  assert.equal(界面.includes('dive-discoveries-collapsed'), true);
});

test('多人潜水_远端快照公开模式且本地控制器可进入潜水', () => {
  assert.match(控制器, /设置服务器潜水\(潜水\)/);
  assert.match(控制器, /同步服务器高度\(y\)/);
  assert.match(控制器, /this\.serverDiving/);
  assert.match(界面, /潜水区域/);
  assert.match(界面, /氧气条/);
  assert.match(界面, /发现注册表/);
});

test('潜水输入_客户端发送diving模式垂直键和服务端发现请求', () => {
  assert.equal(客户端.includes("'diving'"), true);
  assert.equal(客户端.includes('dive:enter'), true);
  assert.equal(客户端.includes('dive:exit'), true);
  assert.equal(客户端.includes('dive:discover'), true);
  assert.equal(客户端.includes('keys.diveUp'), true);
  assert.equal(客户端.includes('keys.diveDown'), true);
  assert.equal(客户端.includes('设置服务器潜水'), true);
  assert.equal(控制器.includes('diveUp'), true);
  assert.equal(控制器.includes('diveDown'), true);
});

test('水下生态_存在鱼群珊瑚光柱颗粒且只在潜水模式显示', () => {
  for (const 词 of ['鱼群', '珊瑚', '光柱', '颗粒', '水膜']) assert.equal(生态.includes(词), true, 词);
  assert.match(生态, /dataset\.gameState === 'diving'/);
});

test('潜水文案_中英文键位一致且不是键名回显', () => {
  for (const 键 of ['潜水.标题', '潜水.氧气', '潜水.下潜', '潜水.上浮', '潜水.发现']) {
    assert.equal(typeof zh文本[键 as keyof typeof zh文本], 'string', 键);
    assert.equal(typeof en文本[键 as keyof typeof en文本], 'string', 键);
    assert.notEqual(zh文本[键 as keyof typeof zh文本], 键);
    assert.notEqual(en文本[键 as keyof typeof en文本], 键);
    assert.notEqual(zh文本[键 as keyof typeof zh文本], '');
    assert.notEqual(en文本[键 as keyof typeof en文本], '');
  }
});
