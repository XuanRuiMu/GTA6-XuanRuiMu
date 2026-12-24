import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 商店表 } from '../../shared/domain/商店实体.js';
import { 收藏注册表 } from '../../shared/domain/收藏领域.js';
import { 玩法定义表 } from '../../shared/domain/玩法领域.js';
import { 查找最近商店, 查找最近收藏, 商店状态文案, 抢劫倒计时, 抢劫动作可用, 构建抢劫面板 } from '../../client/world/js/抢劫交互.js';
import { 保险箱指针, 构建抢劫小游戏, 过场状态 } from '../../client/world/js/抢劫交互.js';
import { 文本 as zh文本 } from '../../client/locales/zh-CN.js';
import { 文本 as en文本 } from '../../client/locales/en-US.js';
import { 查找最近玩法场地, 玩法回合文本, 玩法剩余时间, 构建玩法面板, 提取登车候选, 可登车优先 } from '../../client/world/js/玩法交互.js';
import { 登车半径米 } from '../../shared/domain/登车载具.js';
import { 规范化抢劫快照, 规范化玩法快照, 规范化商店快照, 规范化完成度 } from '../../client/gameplay/世界客户端.js';
import { 取当前绑定, 当前按键占位符 } from '../../client/input/绑定.js';
import { 插值占位符 } from '../../client/input/按键文案.js';
import { 墨镜位姿, 墨镜戴高位姿, 墨镜推头顶姿 } from '../../shared/domain/可步入楼栋.js';
import { 世界交互按键 as 世界交互按键 } from '../../client/world/js/按键配置.js';
import { 读界面源 } from '../helpers/界面源.js';

const 页面 = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const 主文件 = readFileSync(new URL('../../client/world/js/主入口.js', import.meta.url), 'utf8');
const 客户端 = readFileSync(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
const 抢劫文件 = readFileSync(new URL('../../client/world/js/抢劫交互.js', import.meta.url), 'utf8');
const 手机 = readFileSync(new URL('../../client/gameplay/手机系统.ts', import.meta.url), 'utf8');
const 样式 = readFileSync(new URL('../../client/ui/gameplay.css', import.meta.url), 'utf8');
const 按键 = readFileSync(new URL('../../client/world/js/按键配置.js', import.meta.url), 'utf8');
const 街道源码 = readFileSync(new URL('../../client/world/js/街道家具.js', import.meta.url), 'utf8');

const 便利店 = 商店表['BianLiDian'];
const 当铺 = 商店表['DangPu'];

test('世界交互_最近商店只认半径一点八倍内的营业状态', () => {
  const 最近 = 查找最近商店({ x: 便利店.x, z: 便利店.z }, {});
  assert.ok(最近);
  assert.equal(最近.商店.id, 'BianLiDian');
  assert.equal(最近.状态, '营业');
  const 关门 = 查找最近商店({ x: 便利店.x, z: 便利店.z }, { 'BianLiDian': { 状态: '关门补货', 恢复毫秒: 12500 } });
  assert.equal(关门?.状态, '关门补货');
  assert.match(商店状态文案({ 'BianLiDian': { 状态: '关门补货', 恢复毫秒: 12500 } }, 'BianLiDian', 0), /13s/);
  const 现在 = 1700000000000;
  assert.match(商店状态文案({ 'BianLiDian': { 状态: '关门补货', 恢复毫秒: 现在 + 12500 } }, 'BianLiDian', 现在), /13s/);
  assert.equal(查找最近商店({ x: 便利店.x + 100, z: 便利店.z }, {}), null);
});

test('世界交互_抢劫倒计时按阶段取毫秒并换算秒', () => {
  assert.match(抢劫倒计时({ 商店id: 'BianLiDian', 阶段: '收银', 收银剩余毫秒: 4200, 监控剩余数: 0, 监控剩余毫秒: 0, 保险箱剩余毫秒: 0 }), /5/);
  const 监控 = 抢劫倒计时({ 商店id: 'ZhuBaoDian', 阶段: '监控', 收银剩余毫秒: 0, 监控剩余数: 2, 监控剩余毫秒: 3900, 保险箱剩余毫秒: 0 });
  assert.match(监控, /2/);
  assert.match(监控, /4/);
  assert.match(抢劫倒计时({ 商店id: 'DangPu', 阶段: '保险箱', 收银剩余毫秒: 0, 监控剩余数: 0, 监控剩余毫秒: 0, 保险箱剩余毫秒: 7800 }), /8/);
});

test('世界交互_抢劫动作需要阶段计时与站位同时满足', () => {
  const 收银快照 = { 商店id: 'BianLiDian', 阶段: '收银' as const, 收银剩余毫秒: 0, 监控剩余数: 0, 监控剩余毫秒: 0, 保险箱剩余毫秒: 0 };
  assert.equal(抢劫动作可用(收银快照, 便利店, { x: 便利店.收银.x, z: 便利店.收银.z }), true);
  assert.equal(抢劫动作可用(收银快照, 便利店, { x: 便利店.收银.x + 20, z: 便利店.收银.z }), false);
  assert.equal(抢劫动作可用({ ...收银快照, 收银剩余毫秒: 1 }, 便利店, { x: 便利店.收银.x, z: 便利店.收银.z }), false);
  const 保险箱快照 = { 商店id: 'DangPu', 阶段: '保险箱' as const, 收银剩余毫秒: 0, 监控剩余数: 0, 监控剩余毫秒: 0, 保险箱剩余毫秒: 0 };
  assert.equal(抢劫动作可用(保险箱快照, 当铺, { x: 当铺.保险箱!.x, z: 当铺.保险箱!.z }), false);
  assert.equal(抢劫动作可用({ ...保险箱快照, 保险箱剩余毫秒: 5000 }, 当铺, { x: 当铺.保险箱!.x, z: 当铺.保险箱!.z }), true);
  assert.equal(抢劫动作可用({ ...保险箱快照, 保险箱剩余毫秒: 5000 }, 当铺, { x: 当铺.x, z: 当铺.z }), false);
  const 监控快照 = { 商店id: 'BianLiDian', 阶段: '监控' as const, 收银剩余毫秒: 0, 监控剩余数: 1, 监控剩余毫秒: 0, 监控窗口剩余毫秒: 800, 保险箱剩余毫秒: 0 };
  assert.equal(抢劫动作可用(监控快照, 便利店, { x: 便利店.x, z: 便利店.z }), true);
  assert.equal(抢劫动作可用({ ...监控快照, 监控窗口剩余毫秒: 0 }, 便利店, { x: 便利店.x, z: 便利店.z }), true);
  assert.equal(抢劫动作可用(监控快照, 便利店, { x: 便利店.x + 40, z: 便利店.z }), false);
});

test('世界交互_抢劫面板只显示当前阶段动作且逃亡不可执行', () => {
  const 面板 = 构建抢劫面板({ 商店id: 'BianLiDian', 阶段: '收银', 收银剩余毫秒: 0, 监控剩余数: 1, 监控剩余毫秒: 0, 保险箱剩余毫秒: 0 }, { x: 便利店.收银.x, z: 便利店.收银.z });
  assert.ok(面板);
  assert.equal(面板.可执行, true);
  assert.equal(面板.动作, '收银台');
  const 逃亡 = 构建抢劫面板({ 商店id: 'BianLiDian', 阶段: '逃亡', 收银剩余毫秒: 0, 监控剩余数: 0, 监控剩余毫秒: 0, 保险箱剩余毫秒: 0 }, { x: 便利店.x, z: 便利店.z });
  assert.ok(逃亡);
  assert.equal(逃亡.可执行, false);
  assert.equal(逃亡.动作, '');
  assert.notEqual(逃亡.提示, '');
});

test('世界交互_收藏只在四米内提示且跳过已收集', () => {
  const 条目 = 收藏注册表[0];
  const 最近 = 查找最近收藏({ x: 条目.x, z: 条目.z }, new Set());
  assert.ok(最近);
  assert.equal(最近.条目.id, 条目.id);
  assert.equal(查找最近收藏({ x: 条目.x, z: 条目.z }, new Set([条目.id])), null);
  assert.equal(查找最近收藏({ x: 条目.x + 10, z: 条目.z }, new Set()), null);
});

test('世界交互_最近玩法场地按八米半径选择最近场地', () => {
  const 场地 = 玩法定义表.台球.场地[0];
  const 最近 = 查找最近玩法场地({ x: 场地.x, z: 场地.z });
  assert.ok(最近);
  assert.equal(最近.场地.id, 场地.id);
  assert.equal(查找最近玩法场地({ x: 场地.x + 50, z: 场地.z }), null);
  assert.equal(玩法回合文本(0, 3), '1/3');
  assert.equal(玩法回合文本(2, 3), '3/3');
  assert.equal(玩法回合文本(3, 3), '3/3');
  assert.equal(玩法剩余时间(65000), '01:05');
});

test('世界交互_玩法面板显示回合得分与目标并可禁用提交', () => {
  const 场地 = 玩法定义表.台球.场地[0];
  const 面板 = 构建玩法面板({ 玩法id: '台球', 场地id: 场地.id, 回合: 0, 得分: 0, 目标: 0.42, 剩余毫秒: 65000 });
  assert.ok(面板);
  assert.equal(面板.可提交, true);
  assert.equal(面板.回合, '1/3');
  assert.equal(面板.时间, '01:05');
  assert.ok(Math.abs(面板.目标 - 0.42) < 0.0001);
  const 已满 = 构建玩法面板({ 玩法id: '台球', 场地id: 场地.id, 回合: 3, 得分: 2, 目标: 0.5, 剩余毫秒: 1000 });
  assert.equal(已满?.可提交, false);
});

test('世界交互_快照规范化拒绝非法阶段并裁剪完成度', () => {
  assert.equal(规范化抢劫快照(null), null);
  assert.equal(规范化抢劫快照({ 商店id: 'BianLiDian', 阶段: '不存在' }), null);
  const 抢劫 = 规范化抢劫快照({ 商店id: 'BianLiDian', 阶段: '收银', 收银剩余毫秒: -1, 监控剩余数: 2.9, 监控剩余毫秒: 'x', 保险箱剩余毫秒: 5 });
  assert.equal(抢劫?.收银剩余毫秒, 0);
  assert.equal(抢劫?.监控剩余数, 2);
  assert.equal(抢劫?.监控剩余毫秒, 0);
  assert.equal(规范化玩法快照({ 玩法id: '台球', 场地id: 玩法定义表.台球.场地[0].id, 回合: 1, 得分: 2, 目标: 2, 剩余毫秒: 10 })?.目标, 1);
  assert.equal(规范化玩法快照({ 玩法id: '台球', 场地id: 玩法定义表.台球.场地[0].id, 回合: 1, 得分: 2, 目标提示: 0.37, 剩余毫秒: 10 })?.目标, 0.37);
  const 抢劫快照 = {
    商店id: '商店-1', 阶段: '保险箱',
    收银剩余毫秒: 1200, 监控剩余数: 2, 监控剩余毫秒: 800, 监控台号: 1, 监控台数: 4,
    监控窗口毫秒: 2600, 监控窗口剩余毫秒: 900, 监控窗口开启毫秒: 0, 监控失误: 1, 监控失误上限: 3,
    保险箱剩余毫秒: 5400, 保险箱阶段: 2, 保险箱阶段数: 4, 保险箱目标提示: 0.62, 保险箱指针: 0.4,
    保险箱相位: 0.35, 保险箱周期毫秒: 2400, 保险箱失误: 2, 保险箱失误上限: 5,
    控场剩余毫秒: 7000, 控场人质数: 3, 控场冷却毫秒: 0
  };
  assert.deepEqual(规范化抢劫快照(抢劫快照), 抢劫快照);
  assert.equal(规范化抢劫快照({ ...抢劫快照, 保险箱指针: 9 })?.保险箱指针, 1);
  const 钓鱼场地 = 玩法定义表.钓鱼.场地[0].id;
  assert.equal(规范化玩法快照({ 玩法id: '钓鱼', 场地id: 钓鱼场地, 类型: '钓鱼', 阶段: '收线', 剩余毫秒: 10 })?.类型, '钓鱼');
  assert.equal(规范化玩法快照({ 玩法id: '台球', 场地id: 玩法定义表.台球.场地[0].id, 回合: 1, 得分: 2, 目标提示: 0.37, 剩余毫秒: 10 })?.类型, undefined);
  assert.deepEqual(规范化商店快照({ 'BianLiDian': { 状态: '警报', 恢复毫秒: 10 }, 'bad': { 状态: '营业' } }), { 'BianLiDian': { 状态: '警报', 恢复毫秒: 10 } });
  const 完成度 = 规范化完成度({ 主线: 1.4, 可选: -1, 收藏: 0.5, 发现: 0, 挑战: 0, 金牌: 0, 总: 0.25 });
  assert.equal(完成度?.主线, 1);
  assert.equal(完成度?.可选, 0);
  assert.equal(规范化完成度({ 主线: 1 }), null);
});


test('世界交互_页面样式挂载与发送封装齐全', () => {
  assert.equal(读界面源('client/ui/界面/HUD/交互提示.vue').includes('id="world-hint"'), true, 'world-hint 必须在交互提示.vue');
  assert.equal(读界面源('client/ui/界面/HUD/商店状态.vue').includes('id="store-status"'), true, 'store-status 必须在商店状态.vue');
  const 抢劫HUD = 读界面源('client/ui/界面/抢劫/抢劫HUD.vue');
  const 玩法HUD = 读界面源('client/ui/界面/玩法/玩法HUD.vue');
  const 触屏控制 = 读界面源('client/ui/界面/触屏/触屏控制.vue');
  for (const 标记 of ['id="robbery-hud"']) assert.equal(抢劫HUD.includes(标记), true, 标记);
  for (const 标记 of ['id="play-hud"', 'id="play-target"', 'id="play-charge"']) assert.equal(玩法HUD.includes(标记), true, 标记);
  for (const 标记 of ['id="world-action-touch"', 'id="play-charge-touch"']) assert.equal(触屏控制.includes(标记), true, 标记);
  for (const 标记 of ['id="robbery-hud"', 'id="play-hud"', 'id="world-action-touch"', 'id="play-charge-touch"', 'id="play-target"', 'id="play-charge"']) assert.equal(页面.includes(标记), false, `index.html 不得再保留已迁 ${标记}`);
  assert.equal(主文件.includes('new 抢劫交互'), true);
  assert.equal(主文件.includes('new 玩法交互'), true);
  for (const 片段 of ["'rob:start'", "'rob:phase'", "'play:start'", "'play:act'", "'play:finish'", "'play:abort'", "'collect:take'", '完成度()']) assert.equal(客户端.includes(片段), true, 片段);
  for (const 占位 of ['{sec}', '{count}']) assert.equal(抢劫文件.includes(占位), true, 占位);
  assert.equal(抢劫文件.includes('商店: 商店名'), true, '抢劫.开始 的 {商店} 必须走取文本参数而不是写死成字面量');
  assert.equal(客户端.includes('{amount}'), true);
  for (const 选择器 of ['.world-hint', '.robbery-hud', '.play-hud']) assert.equal(样式.includes(选择器), true, 选择器);
  for (const 动作 of ['交互', '玩法提交', '玩法结算', '玩法放弃']) assert.equal(按键.includes(`'${动作}'`), true, 动作);
  const 交互键 = 世界交互按键 as Record<string, string>;
  const 当前绑定 = 取当前绑定() as Record<string, string[]>;
  for (const 动作 of ['交互', '玩法提交', '玩法结算', '玩法放弃']) assert.equal(交互键[动作], 当前绑定[动作][0], 动作);
  assert.equal(/Key[A-Z]/.test(按键.replace(/\/\*[\s\S]*?\*\//g, '')), false, '按键配置.js 不应再出现键码字面量');
});

test('世界交互_保险箱指针按三角波来回扫动', () => {
  assert.equal(保险箱指针(0, 4000, 0), 0);
  assert.equal(保险箱指针(0, 4000, 1000), 0.5);
  assert.equal(保险箱指针(0, 4000, 2000), 1);
  assert.equal(保险箱指针(0, 4000, 3000), 0.5);
  assert.equal(保险箱指针(0, 4000, 4000), 0);
  assert.equal(保险箱指针(0.5, 4000, 0), 1);
  assert.ok(Math.abs(保险箱指针(0.25, 8000, 1000) - 0.75) < 1e-9);
  assert.equal(保险箱指针(0.2, 0, 100), 0);
  assert.equal(保险箱指针('x', 'y', 'z'), 0);
});

test('世界交互_抢劫小游戏面板给出控场监控可用状态', () => {
  const 监控快照 = { 商店id: 'DangPu', 阶段: '监控', 收银剩余毫秒: 0, 监控剩余数: 1, 监控剩余毫秒: 0, 保险箱剩余毫秒: 0, 控场剩余毫秒: 0, 控场冷却毫秒: 0, 控场人质数: 0, 监控台号: 0, 监控台数: 1, 监控窗口毫秒: 1200, 监控窗口剩余毫秒: 0, 监控窗口开启毫秒: 3000, 监控失误: 1, 监控失误上限: 3 };
  const 数据 = 构建抢劫小游戏(监控快照, 当铺, { x: 当铺.x, z: 当铺.z });
  assert.ok(数据);
  assert.equal(数据.控场.可用, true);
  assert.equal(数据.控场.生效, false);
  assert.ok(数据.控场.文案.length > 0);
  assert.ok(数据.监控);
  assert.equal(数据.监控.台号, 1);
  assert.equal(数据.监控.台数, 1);
  assert.equal(数据.监控.可切断, false);
  assert.equal(数据.监控.失误, 1);
  assert.equal(数据.监控.失误上限, 3);
  assert.ok(数据.监控.文案.includes('3'));
  assert.equal(数据.保险箱, null);
  const 控场中 = 构建抢劫小游戏({ ...监控快照, 控场剩余毫秒: 8000, 控场人质数: 6 }, 当铺, { x: 当铺.x, z: 当铺.z });
  assert.equal(控场中?.控场.生效, true);
  assert.equal(控场中?.控场.可用, false);
  assert.equal(控场中?.控场.人质数, 6);
  assert.equal(构建抢劫小游戏(null, 当铺, { x: 0, z: 0 }), null);
});

test('世界交互_保险箱小游戏带出阶段指针与容差目标', () => {
  const 快照 = { 商店id: 'DangPu', 阶段: '保险箱', 收银剩余毫秒: 0, 监控剩余数: 0, 监控剩余毫秒: 0, 保险箱剩余毫秒: 6000, 保险箱阶段: 1, 保险箱阶段数: 2, 保险箱目标提示: 0.44, 保险箱指针: 0.5, 保险箱相位: 0.25, 保险箱周期毫秒: 4000, 保险箱失误: 2, 保险箱失误上限: 3, 控场剩余毫秒: 0, 控场冷却毫秒: 0 };
  const 数据 = 构建抢劫小游戏(快照, 当铺, { x: 当铺.保险箱!.x, z: 当铺.保险箱!.z });
  assert.ok(数据?.保险箱);
  assert.equal(数据.保险箱.阶段, 2);
  assert.equal(数据.保险箱.阶段数, 2);
  assert.equal(数据.保险箱.目标, 0.44);
  assert.equal(数据.保险箱.指针, 0.5);
  assert.equal(数据.保险箱.失误, 2);
  assert.equal(数据.保险箱.可提交, true);
  assert.equal(数据.保险箱.周期毫秒, 4000);
  const 站远 = 构建抢劫小游戏(快照, 当铺, { x: 当铺.x, z: 当铺.z });
  assert.equal(站远?.保险箱?.可提交, false);
  const 超时 = 构建抢劫小游戏({ ...快照, 保险箱剩余毫秒: 0 }, 当铺, { x: 当铺.保险箱!.x, z: 当铺.保险箱!.z });
  assert.equal(超时?.保险箱?.可提交, false);
  assert.equal(超时?.保险箱?.剩余毫秒, 0);
  assert.equal(抢劫动作可用(快照, 当铺, { x: 当铺.保险箱!.x, z: 当铺.保险箱!.z }), true);
});

test('世界交互_过场状态按节点给出字幕键与机位', () => {
  assert.deepEqual(过场状态({ type: 'rob:cutscene', actorId: 'p1', payload: { 节点: '开始', shopId: 'DangPu' } }, 1000), { 节点: '开始', 字幕键: '过场.开始', 机位: 'action', 时长毫秒: 3200, 结束毫秒: 4200 });
  assert.equal(过场状态({ type: 'rob:cutscene', payload: { 节点: '完成' } }, 0)?.机位, 'drone');
  assert.equal(过场状态({ type: 'rob:cutscene', payload: { 节点: '完成' } }, 0)?.字幕键, '过场.完成');
  assert.equal(过场状态({ type: 'rob:cutscene', payload: { 节点: '保险箱' } }, 0)?.机位, 'pov');
  assert.equal(过场状态({ type: 'rob:cutscene', payload: { 节点: '逃亡' } }, 0)?.机位, 'action');
  assert.equal(过场状态({ type: 'rob:cutscene', payload: { 节点: '失败' } }, 0)?.机位, 'chase');
  assert.equal(过场状态({ type: 'rob:cutscene', payload: { 节点: '不存在' } }, 0), null);
  assert.equal(过场状态({ type: 'rob:progress' }, 0), null);
  assert.equal(过场状态(null, 0), null);
});

test('世界交互_抢劫小游戏与字幕层挂载齐全且文案齐全', () => {
  const 小游戏 = 读界面源('client/ui/界面/抢劫/小游戏.vue');
  const 过场 = 读界面源('client/ui/界面/抢劫/过场.vue');
  for (const 标记 of ['id="heist-panel"', 'id="heist-control"', 'id="heist-cams"', 'id="heist-rhythm-fill"', 'id="heist-dial-needle"', 'id="heist-dial-target"', 'id="heist-box-stages"']) {
    assert.equal(小游戏.includes(标记), true, 标记);
    assert.equal(页面.includes(标记), false, `index.html 不得再保留已迁 ${标记}`);
  }
  for (const 标记 of ['id="heist-cinematic"', 'id="heist-subtitle"']) {
    assert.equal(过场.includes(标记), true, 标记);
    assert.equal(页面.includes(标记), false, `index.html 不得再保留已迁 ${标记}`);
  }
  for (const 选择器 of ['.heist-panel', '.heist-cam', '.heist-rhythm', '.heist-dial', '.heist-cinematic-subtitle']) assert.equal(样式.includes(选择器), true, 选择器);
  for (const 片段 of ["'rob:cutscene'", "'control'", '发送动作', 'cameraSystem', 'box:']) assert.equal(抢劫文件.includes(片段), true, 片段);
  for (const 键 of ['抢劫.控场', '抢劫.控场生效', '抢劫.控场冷却', '抢劫.监控窗口', '抢劫.监控等待', '抢劫.监控提示', '抢劫.保险箱站位', '抢劫.保险箱超时', '抢劫.保险箱阶段', '抢劫.保险箱提示', '抢劫.保险箱进度', '抢劫.失误计数', '抢劫.小游戏', '过场.标题', '过场.开始', '过场.保险箱', '过场.逃亡', '过场.完成', '过场.失败']) {
    assert.notEqual(zh文本[键 as keyof typeof zh文本], undefined, 键);
    assert.notEqual(en文本[键 as keyof typeof en文本], undefined, 键);
  }
});

const 入口文件 = readFileSync(new URL('../../client/入口.ts', import.meta.url), 'utf8');
const 玩法文件 = readFileSync(new URL('../../client/world/js/玩法交互.js', import.meta.url), 'utf8');

test('世界交互_登车候选只保留有效载具坐标', () => {
  const 候选 = 提取登车候选([
    { id: 'heli-1', kind: 'vehicle', position: { x: -310.3, z: 477 } },
    { id: 'sy-2', kind: 'vehicle', position: { x: 4, z: 5 } },
    { id: 'player', kind: 'player', position: { x: 1, z: 2 } },
    { id: 'bad', kind: 'vehicle', position: { x: Number.NaN, z: 2 } },
    { id: 'no-pos', kind: 'vehicle' },
    null
  ]);
  assert.deepEqual(候选, [{ id: 'heli-1', x: -310.3, z: 477 }, { id: 'sy-2', x: 4, z: 5 }]);
  assert.deepEqual(提取登车候选(null), []);
});

test('世界交互_可登车优先只认步行态与四米内的载具', () => {
  const 位置 = { x: 0, z: 0 };
  const 实体们 = [{ id: 'heli-1', kind: 'vehicle', position: { x: 3.9, z: 0 } }];
  assert.equal(可登车优先({ 位置, 实体们, 模式: 'person' }), true);
  assert.equal(可登车优先({ 位置, 实体们: [{ id: 'heli-1', kind: 'vehicle', position: { x: 登车半径米, z: 0 } }], 模式: 'person' }), false);
  assert.equal(可登车优先({ 位置, 实体们: [], 模式: 'person' }), false);
  assert.equal(可登车优先({ 位置: null, 实体们, 模式: 'person' }), false);
  assert.equal(可登车优先({ 位置, 实体们, 模式: 'car' }), false);
  assert.equal(可登车优先({ 位置, 实体们, 模式: 'person', 载具: 'heli-1' }), false);
  assert.equal(可登车优先({ 位置, 实体们, 模式: 'person', 抢劫: { 商店id: 'BianLiDian' } }), false);
  assert.equal(可登车优先({ 位置, 实体们, 模式: 'person', 在室内: true }), false);
  assert.equal(可登车优先({ 位置, 实体们, 模式: 'person', 在室内: false }), true);
});

test('世界交互_室内暂停与面板打开时登车抢占让位', () => {
  const 抢占块 = 玩法文件.slice(玩法文件.indexOf('  可登车优先() {'), 玩法文件.indexOf('  室内中() {') + 200);
  assert.ok(抢占块.includes('界面可交互()'), '可登车优先必须先过界面可交互，暂停与面板才截得住');
  assert.ok(抢占块.includes('在室内: this.室内中()'));
  assert.ok(抢占块.includes('室内.在室内'));
});

test('世界交互_停机坪落点让位给登车而四米外让位给玩法', () => {
  const 场地 = 玩法定义表.无人机.场地[0];
  const 实体们 = [{ id: 'heli-1', kind: 'vehicle', position: { x: 场地.x, z: 场地.z } }];
  assert.equal(可登车优先({ 位置: { x: 场地.x, z: 场地.z }, 实体们, 模式: 'person' }), true);
  assert.ok(查找最近玩法场地({ x: 场地.x, z: 场地.z }));
  const 走开 = { x: 场地.x + 5.826, z: 场地.z + 2.321 };
  assert.equal(可登车优先({ 位置: 走开, 实体们, 模式: 'person' }), false);
  assert.ok(查找最近玩法场地(走开));
  assert.equal(可登车优先({ 位置: 走开, 实体们: [], 模式: 'person' }), false);
});

test('世界交互_交互键只在提示表分发器里消费而不许各系统自行劫持', () => {
  const HUD文件 = readFileSync(new URL('../../client/ui/游戏HUD.ts', import.meta.url), 'utf8');
  assert.ok(!入口文件.includes("意图.是按下(event, '交互')"), '入口不得再捕获期劫持交互键');
  assert.ok(!入口文件.includes("leonida:vehicle'"));
  const 分发器 = HUD文件.indexOf('private readonly 世界交互键 = (event: KeyboardEvent) => {');
  assert.ok(分发器 > 0);
  const 分发块 = HUD文件.slice(分发器, 分发器 + 900);
  assert.ok(分发块.includes("意图.是按下(event, '交互')"));
  assert.ok(分发块.includes('提示.按键 !== 世界交互按键.交互'), '提示键不是交互键时交互键不得越权触发，且不得吞键');
  assert.ok(分发块.includes('意图.有打开面板()'));
  assert.ok(分发块.includes('stopImmediatePropagation'));
  assert.ok(分发块.includes("new CustomEvent('leonida:world-action'"));
  assert.ok(分发块.includes('提示.来源'));
  const 消费者 = { 街道: readFileSync(new URL('../../client/world/js/街道家具.js', import.meta.url), 'utf8'), 室内: readFileSync(new URL('../../client/world/js/室内入口.js', import.meta.url), 'utf8'), 抢劫: 抢劫文件, 手机: 手机, 经济: readFileSync(new URL('../../client/gameplay/经济交互.ts', import.meta.url), 'utf8'), 客户端: 客户端 };
  for (const [名称, 源码] of Object.entries(消费者)) {
    assert.ok(!源码.includes("意图.是按下(event, '交互')"), `${名称}不得再自行消费交互键`);
    assert.ok(!源码.includes("意图.是(event, '交互')"), `${名称}不得再自行判定交互键`);
    assert.ok(源码.includes("leonida:world-action") || 源码.includes('leonida:seat'), `${名称}必须走 world-action 分发`);
  }
  assert.ok(街道源码.includes("window.addEventListener('leonida:world-action', 交互处理)"), '街道家具必须改成 world-action 消费者');
  assert.ok(玩法文件.includes('可登车优先()'));
});

test('世界交互_进室内墨镜推头顶出门戴回（P0-17）', () => {
  const 戴好 = 墨镜位姿(0);
  const 推上 = 墨镜位姿(1);
  assert.deepEqual(戴好, 墨镜戴高位姿);
  assert.deepEqual(推上, 墨镜推头顶姿);
  assert.ok(推上.y - 戴好.y > 0.04, '推到头顶必须上移');
  assert.ok(推上.z < 戴好.z, '推到头顶必须后收');
  assert.ok(推上.俯仰 < -0.3, '推到头顶必须后仰');
  const 半程 = 墨镜位姿(0.5);
  assert.ok(半程.y > 戴好.y && 半程.y < 推上.y, '过渡必须单调');
  const 入口 = readFileSync(new URL('../../client/world/js/室内入口.js', import.meta.url), 'utf8');
  assert.match(入口, /this\.墨镜目标 = 1;/, '进入一体必须把墨镜推到头顶');
  assert.match(入口, /this\.墨镜目标 = 0;/, '走出一体必须把墨镜戴回');
  assert.match(入口, /墨镜位姿\(this\.墨镜进度\)/, '墨镜位姿必须走单一真源');
  assert.match(入口, /'配饰\.墨镜'/, '只有戴着墨镜才推');
});

test('室内入口：门口提示渲染出真实按键，绝不能出现 [object Object]', () => {
  const 占位 = 当前按键占位符();
  assert.equal(typeof 占位, 'object', '占位符表是对象，必须整表交给 取文本/插值占位符');
  const 渲染 = 插值占位符(zh文本['室内.进入'], 占位);
  assert.ok(渲染.length > 0, '门口提示不得为空');
  assert.equal(渲染.includes('[object'), false, `门口提示渲染出了 ${渲染}`);
  assert.equal(渲染.includes('{交互键}'), false, `占位符没有被替换：${渲染}`);
  const 源码 = readFileSync(new URL('../../client/world/js/室内入口.js', import.meta.url), 'utf8');
  assert.equal(源码.includes("取文本('室内.进入').replace("), false, '占位符要走 取文本 参数，不许把占位符表对象塞进 String.replace');
  assert.ok(源码.includes("取文本('室内.进入', 当前按键占位符())"), '门口提示必须用 取文本 的占位符参数');
  for (const [键, 模板] of Object.entries(zh文本)) {
    if (!模板.includes('{交互键}')) continue;
    const 文 = 插值占位符(模板, 占位);
    assert.equal(文.includes('[object'), false, `${键} 渲染出了 ${文}`);
  }
});
