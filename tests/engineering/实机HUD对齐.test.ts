import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { 状态条可见, 状态条段填充, 状态条段数, HUD静止淡出毫秒, 罗盘应显示, 弹药分段, 弹药应显示, 弹药文本, 武器显示条件, 本地交互提示, 游戏状态模式, 近战提示可用, 近战提示文本 } from '../../client/ui/游戏HUD.js';
import { 判定通缉星态, 空识别, 写入识别 } from '../../shared/domain/通缉领域.js';
import { 动作表 } from '../../client/input/动作.js';
import { 世界交互按键 } from '../../client/world/js/按键配置.js';
import { 文本 as 中文 } from '../../client/locales/zh-CN.js';
import { 读界面源 } from '../helpers/界面源.js';

test('交互提示_步行态只认当前帧的载具编号', () => {
  assert.equal(本地交互提示({ vehicleId: null, 可登车: true }).载具?.文本, 中文['交互.进入载具']);
  assert.equal(本地交互提示({ 可登车: true }).载具?.文本, 中文['交互.进入载具']);
  assert.equal(本地交互提示({ vehicleId: '', 可登车: true }).载具?.文本, 中文['交互.进入载具']);
  assert.deepEqual(本地交互提示({ 可登车: true }).载具, { 文本: 中文['交互.进入载具'], 按键: 世界交互按键.交互, 优先级: 33 });
  assert.equal(本地交互提示({ vehicleId: 'heli-1', 速度: 0 }).载具?.文本, 中文['交互.离开载具']);
  assert.equal(本地交互提示({ 可登车: false }).载具, null);
});

test('交互提示_旁边有玩家时载具与玩家提示并存且载具优先', () => {
  const 提示 = 本地交互提示({ vehicleId: 'heli-1', 速度: 0, 最近玩家: 'p-2' });
  assert.equal(提示.载具?.文本, 中文['交互.离开载具']);
  assert.equal(提示.玩家?.文本, 中文['交互.靠近玩家']);
  assert.ok((提示.载具?.优先级 ?? 0) > (提示.玩家?.优先级 ?? 0));
  const 上车 = 本地交互提示({ 可登车: true, 最近玩家: 'p-2' });
  assert.equal(上车.载具?.文本, 中文['交互.进入载具'], '车旁有玩家也必须给出上车提示');
  assert.equal(上车.玩家?.文本, 中文['交互.靠近玩家']);
});

test('交互提示_行驶中不再提示离开载具', () => {
  assert.equal(本地交互提示({ vehicleId: 'car-1', 速度: 8 }).载具, null);
  assert.equal(本地交互提示({ vehicleId: 'car-1', 速度: 1.2 }).载具?.文本, 中文['交互.离开载具']);
  assert.equal(本地交互提示({ vehicleId: 'car-1', 速度: -8 }).载具, null);
  assert.equal(本地交互提示({ vehicleId: 'car-1', 速度: Number.NaN }).载具?.文本, 中文['交互.离开载具']);
  assert.equal(本地交互提示({ vehicleId: 'car-1', 速度: 0 }, 'basketball').载具, null);
});

test('交互提示_上一帧的下车文案不会压过当前帧步行态', () => {
  const 上一帧 = { vehicleId: 'car-1', 速度: 0 };
  const 当前帧 = { ...上一帧, vehicleId: null, 可登车: true };
  assert.equal(本地交互提示(上一帧).载具?.文本, 中文['交互.离开载具']);
  assert.equal(本地交互提示(当前帧).载具?.文本, 中文['交互.进入载具']);
  const 世界文件 = readFileSync(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
  const 界面文件 = readFileSync(new URL('../../client/ui/游戏HUD.ts', import.meta.url), 'utf8');
  assert.ok(!/interaction:\s*this\.最近玩家/.test(世界文件), '世界客户端不应再把提示文案预先烘进状态');
  assert.ok(!/状态\.interaction/.test(界面文件), 'HUD 取文案必须按当前帧 vehicleId 现算');
});

test('游戏状态模式_篮球会话由服务端可达状态决定', () => {
  assert.equal(游戏状态模式({ 篮球进行中: true }, 'person'), 'basketball');
  assert.equal(游戏状态模式({ 篮球进行中: true, wantedLevel: 3 }, 'person'), 'basketball');
  assert.equal(游戏状态模式({ 篮球进行中: false }, 'person'), 'explore');
  assert.equal(游戏状态模式({ 篮球进行中: false, vehicleId: 'car-1' }, 'person'), 'driving');
  assert.equal(游戏状态模式({}, 'basketball'), 'basketball');
});

test('状态条_满血满体力满专注且瞄准时三条都在', () => {
  assert.deepEqual(状态条可见(false, 100, 100, 100, true), { 生命: true, 体力: true, 专注: true });
  assert.deepEqual(状态条可见(false, 100, 100, 100, false, true), { 生命: true, 体力: true, 专注: true });
});

test('状态条_空手走路即使满专注也不显示专注条', () => {
  assert.deepEqual(状态条可见(false, 100, 100, 100), { 生命: true, 体力: true, 专注: false });
});

test('状态条_战斗态未瞄准只留生命与体力两条', () => {
  assert.deepEqual(状态条可见(true, 100, 100, 100), { 生命: true, 体力: true, 专注: false });
  assert.deepEqual(状态条可见(true, 60, 0, 80), { 生命: true, 体力: false, 专注: false });
  assert.deepEqual(状态条可见(true, 100, 100, 100, true), { 生命: true, 体力: true, 专注: true });
});

test('状态条_无体力无专注且满血时整块状态区隐藏', () => {
  assert.deepEqual(状态条可见(false, 100, 0, 0), { 生命: false, 体力: false, 专注: false });
  assert.deepEqual(状态条可见(false, 99, 0, 0), { 生命: true, 体力: false, 专注: false });
});

test('状态条_越界数值按 0 到 100 夹住', () => {
  assert.deepEqual(状态条可见(false, -20, 300, Number.NaN), { 生命: true, 体力: true, 专注: false });
  assert.deepEqual(状态条可见(false, 0, 0, 0), { 生命: true, 体力: false, 专注: false });
});

test('状态条_单段连续条按值切分且每段只吃自己那截', () => {
  assert.equal(状态条段数, 1);
  assert.deepEqual(状态条段填充(50, 1), [0.5]);
  assert.deepEqual(状态条段填充(100, 1), [1]);
  assert.deepEqual(状态条段填充(0, 4), [0, 0, 0, 0]);
  assert.deepEqual(状态条段填充(100, 4), [1, 1, 1, 1]);
  assert.deepEqual(状态条段填充(50, 4), [1, 1, 0, 0]);
  assert.deepEqual(状态条段填充(37.5, 4), [1, 0.5, 0, 0]);
  assert.deepEqual(状态条段填充(120, 4), [1, 1, 1, 1]);
  assert.deepEqual(状态条段填充(-5, 4), [0, 0, 0, 0]);
  assert.deepEqual(状态条段填充(50, 0), []);
});

test('通缉星五态_亮灰空心警告全灭由领域判定', () => {
  const 空 = 空识别();
  const 有 = 空识别();
  写入识别(有, '外貌', 45);
  assert.equal(判定通缉星态('active', 4, 有), '亮');
  assert.equal(判定通缉星态('responding', 3, 有), '亮');
  assert.equal(判定通缉星态('searching', 3, 有), '灰');
  assert.equal(判定通缉星态('searching', 3, 空), '空心');
  assert.equal(判定通缉星态('searching', 3, null), '空心');
  assert.equal(判定通缉星态('responding', 1, 有), '警告');
  assert.equal(判定通缉星态('none', 0, 有), '全灭');
  assert.equal(判定通缉星态(undefined, 0), '全灭');
  const 全部 = new Set([
    判定通缉星态('active', 4, 有),
    判定通缉星态('searching', 3, 有),
    判定通缉星态('searching', 3, 空),
    判定通缉星态('responding', 1, 有),
    判定通缉星态('none', 0)
  ]);
  assert.deepEqual([...全部].sort(), ['亮', '全灭', '空心', '警告', '灰'].sort());
});

test('通缉星与状态条_样式钉住十六比九小地图与官方星几何', () => {
  const 样式 = readFileSync(new URL('../../client/ui/实机HUD.css', import.meta.url), 'utf8');
  const 令牌 = readFileSync(new URL('../../client/ui/主题令牌.css', import.meta.url), 'utf8');
  const 取块 = (源: string, 选择器: string): string => {
    const 起点 = 源.indexOf(选择器);
    assert.ok(起点 >= 0, `找不到选择器：${选择器}`);
    return 源.slice(起点, 源.indexOf('}', 起点));
  };
  const 取令牌 = (名: string): string => {
    const 匹配 = 令牌.match(new RegExp(`${名}:\s*([^;]+);`));
    assert.ok(匹配, `主题令牌缺 ${名}`);
    return 匹配[1].trim();
  };
  assert.match(取块(样式, '#minimap-card.panel.radar {'), /width: var\(--HUD-小地图宽\);/);
  assert.match(取块(样式, '#minimap-card.panel.radar {'), /aspect-ratio: var\(--HUD-小地图比\);/);
  assert.doesNotMatch(取块(样式, '#minimap-card.panel.radar {'), /height: clamp/);
  assert.equal(取令牌('--HUD-小地图宽'), 'max(230px, 15.73vw)');
  assert.equal(取令牌('--HUD-小地图比'), '16 / 9');
  assert.equal(取令牌('--HUD-小地图左'), 'max(16px, 1.61vw)');
  assert.equal(取令牌('--HUD-小地图下'), 'max(16px, 2.69vh)');
  assert.equal(取令牌('--HUD-星宽'), 'max(18px, 1.25vw)');
  assert.equal(取令牌('--HUD-星高'), 'max(16px, 2.04vh)');
  assert.equal(取令牌('--HUD-星距'), 'max(6px, 0.625vw)');
  assert.match(取块(样式, '.wanted-star.wanted-star-empty {'), /fill: transparent;/);
  assert.match(取块(样式, '.wanted-star.wanted-star-warning {'), /var\(--HUD-通缉星红待校准\)/);
  assert.match(取块(样式, '.wanted-star.wanted-star-grey {'), /opacity: \.45;/);
  assert.match(取块(样式, '.wanted-star.wanted-star-hollow {'), /fill: transparent;/);
  assert.equal(取令牌('--HUD-血条粉'), '#eda6bf');
  assert.equal(取令牌('--HUD-体力色'), '#6be2cc');
  assert.equal(取令牌('--HUD-专注色'), '#a384f8');
  assert.equal(取令牌('--HUD-状态条段隙'), '0px');
  const 星列 = 读界面源('client/ui/界面/HUD/通缉HUD.vue');
  assert.ok(星列.includes('id="wanted-hud"'), '通缉HUD 必须包含 #wanted-hud');
  assert.ok(星列.indexOf('id="wanted-stars"') < 星列.indexOf('id="hud-money"'), '通缉星行必须排在金钱行之上');
  const 玩家状态 = 读界面源('client/ui/界面/HUD/玩家状态.vue');
  assert.equal(玩家状态.includes('id="wanted-stars"'), false, '玩家状态不得含 wanted-stars');
  assert.equal(玩家状态.includes('id="hud-money"'), false, '玩家状态不得含 hud-money');
});

test('通缉星脉冲_抢车成功一次性缩放且减少动效禁用', () => {
  const 样式 = readFileSync(new URL('../../client/ui/实机HUD.css', import.meta.url), 'utf8');
  const 脉冲块 = 样式.slice(样式.indexOf('.wanted-star.wanted-star-pulse {'), 样式.indexOf('}', 样式.indexOf('.wanted-star.wanted-star-pulse {')));
  assert.match(脉冲块, /animation: wanted-pulse .6s ease-out 1;/);
  assert.match(脉冲块, /transform-box: fill-box;/);
  assert.ok(样式.includes('@keyframes wanted-pulse {'));
  assert.ok(样式.includes('35% { transform: scale(1.45); filter: brightness(1.8); }'));
  assert.ok(样式.includes('@media (prefers-reduced-motion: reduce)'));
  assert.ok(样式.includes('.wanted-star.wanted-star-pulse { animation: none; }'));
  assert.ok(样式.includes('[data-reduce-motion="reduce"] .wanted-star.wanted-star-pulse { animation: none; }'));
});

test('HUD淡出_静止八秒后整块变透明且与纯净视图共存', () => {
  assert.equal(HUD静止淡出毫秒, 8000);
  const 样式 = readFileSync(new URL('../../client/ui/实机HUD.css', import.meta.url), 'utf8');
  assert.match(样式, /body\[data-hud活跃='0'\] #minimap-card\.panel\.radar \{[^}]*opacity: 0;[^}]*transition: [^;]*opacity var\(--HUD-淡出时长\) ease-out/);
  assert.match(样式, /body\[data-hud活跃='1'\] #minimap-card\.panel\.radar \{[^}]*opacity: 1;[^}]*opacity var\(--HUD-淡入时长\) ease-in/);
  assert.match(样式, /body\.hud-minimized #minimap-card[^}]*display: none !important;/);
  const 源码 = readFileSync(new URL('../../client/ui/游戏HUD.ts', import.meta.url), 'utf8');
  assert.ok(源码.includes("document.body.dataset.hud活跃"), '淡出必须由 body 数据属性驱动');
  assert.ok(源码.includes("window.addEventListener('keydown', this.唤醒HUD, true)"));
  assert.ok(源码.includes("window.addEventListener('pointerdown', this.唤醒HUD, true)"));
});

test('动作表_面板交互已无消费方并已摘除', () => {
  assert.equal(动作表.some((项: { 动作: string }) => 项.动作 === '面板交互'), false);
  assert.equal(动作表.some((项: { 动作: string; 默认键?: readonly string[] }) => 项.动作 !== '事件介入' && (项.默认键 ?? []).includes('KeyY')), false, 'Y 只留给事件介入，面板交互不得复活');
});

test('罗盘应显示_驾驶飞行与通缉常驻步行不显示', () => {
  assert.equal(罗盘应显示('driving', 0), true);
  assert.equal(罗盘应显示('flying', 0), true);
  assert.equal(罗盘应显示('wanted', 2), true);
  assert.equal(罗盘应显示('explore', 0), false);
  assert.equal(罗盘应显示('diving', 0), false);
  assert.equal(罗盘应显示('basketball', 0), false);
});

test('弹药分段_弹匣与备弹分开给界面大小号', () => {
  assert.deepEqual(弹药分段({ magazine: 8, reserve: 83 }), { 弹匣: 8, 备弹: 83 });
  assert.deepEqual(弹药分段(undefined), { 弹匣: 0, 备弹: 0 });
  assert.deepEqual(弹药分段({ magazine: -3, reserve: 12.9 }), { 弹匣: 0, 备弹: 12 });
  const 视图 = 武器显示条件({ weapon: 'pistol', weapons: { pistol: { magazine: 8, reserve: 83 } } });
  assert.equal(视图.弹匣, 8);
  assert.equal(视图.备弹, 83);
  assert.equal(视图.弹药, 弹药文本({ magazine: 8, reserve: 83 }));
  const 空手 = 武器显示条件({ weapon: 'fists' });
  assert.equal(空手.弹匣, 0);
  assert.equal(空手.备弹, 0);
});

test('单槽弹药_双持开启隐藏收起恢复', () => {
  assert.equal(弹药应显示(true, false), true);
  assert.equal(弹药应显示(true, true), false);
  assert.equal(弹药应显示(false, false), false);
  assert.equal(弹药应显示(false, true), false);
});

test('近战提示_仅持拳步行态生效且按键不占交互候选', () => {
  assert.equal(近战提示可用({}, 'explore'), true);
  assert.equal(近战提示可用({ weapon: 'fists' }, 'explore'), true);
  assert.equal(近战提示可用({ weapon: 'fists' }, 'wanted'), true);
  assert.equal(近战提示可用({ weapon: 'pistol' }, 'explore'), false);
  assert.equal(近战提示可用({ vehicleId: 'car-1' }, 'driving'), false);
  assert.equal(近战提示可用({ 本地模式: 'swim' }, 'explore'), false);
  assert.equal(近战提示可用({}, 'basketball'), false);
  assert.equal(近战提示文本(false), '');
  const 文本 = 近战提示文本(true);
  assert.ok(文本.includes(中文['设置.近战轻击']));
  assert.ok(文本.includes(中文['设置.近战重击']));
  const 界面文件 = readFileSync(new URL('../../client/ui/游戏HUD.ts', import.meta.url), 'utf8');
  const 渲染段 = 界面文件.slice(界面文件.indexOf('private 渲染世界提示(): void {'), 界面文件.indexOf('private 设置清单折叠('));
  assert.ok(渲染段.includes("const 近战文案 = 最佳 ? '' : 近战提示文本(this.近战可用);"));
  assert.ok(渲染段.includes("最佳 = { 来源: 近战提示来源, 文本: 近战文案, 按键: '' }"));
  assert.ok(渲染段.indexOf('近战文案') > 渲染段.indexOf('for (const 提示 of this.世界提示表.values())'), '近战提示必须排在世界提示候选之后');
});
