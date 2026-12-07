import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 抢劫领域 } from '../../shared/domain/抢劫领域.js';
import { 商店表, 抢劫收益档 } from '../../shared/domain/商店实体.js';

const 便利店 = 商店表['BianLiDian'];
const 当铺 = 商店表['DangPu'];
const 门口 = { x: 便利店.x, z: 便利店.z };
const 收银口 = { x: 便利店.收银.x, z: 便利店.收银.z };

test('抢劫_开始需持械且在店门口且店铺营业', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  assert.equal(抢劫.开始('p1', '不存在的店', 门口, true, 1000).ok, false);
  assert.equal(抢劫.开始('p1', 'BianLiDian', 门口, false, 1000).ok, false);
  assert.equal(抢劫.开始('p1', 'BianLiDian', { x: 0, z: 0 }, true, 1000).ok, false);
  const 结果 = 抢劫.开始('p1', 'BianLiDian', 门口, true, 1000);
  assert.equal(结果.ok, true);
  assert.equal(抢劫.商店营业('BianLiDian'), '警报');
  assert.equal(抢劫.快照('p1', 1000)?.阶段, '收银');
  assert.equal(抢劫.开始('p1', 'BianLiDian', 门口, true, 1000).ok, false);
  assert.equal(抢劫.开始('p2', 'BianLiDian', 门口, true, 1000).ok, false);
});

test('抢劫_收银需倒计时结束且站在收银口', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  assert.ok(抢劫.开始('p1', 'BianLiDian', 门口, true, 1000).ok);
  assert.equal(抢劫.收银('p1', 收银口, 1000).ok, false);
  assert.equal(抢劫.收银('p1', 收银口, 1000 + 便利店.收银.收银毫秒).ok, true);
  const 第二次 = 抢劫.收银('p1', 收银口, 1000 + 便利店.收银.收银毫秒 + 1);
  assert.equal(第二次.ok, false);
});

test('抢劫_收银收入落在配置区间且阶段按配置推进', () => {
  const 抢劫 = new 抢劫领域(() => 0.999);
  assert.ok(抢劫.开始('p1', 'BianLiDian', 门口, true, 0).ok);
  const 结果 = 抢劫.收银('p1', 收银口, 便利店.收银.收银毫秒);
  assert.ok(结果.ok);
  if (结果.ok) {
    assert.ok(结果.收入 >= 便利店.收银.收入下限 && 结果.收入 <= 便利店.收银.收入上限);
    assert.equal(结果.阶段, '监控');
  }
  assert.equal(抢劫.里程碑查询('p1', 'BianLiDian', '收银'), 便利店.收银.收银毫秒);
});

test('抢劫_监控需逐个完成_未到时机拒绝', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  assert.ok(抢劫.开始('p1', 'BianLiDian', 门口, true, 0).ok);
  assert.ok(抢劫.收银('p1', 收银口, 便利店.收银.收银毫秒).ok);
  const 监控起点 = 便利店.收银.收银毫秒;
  assert.equal(抢劫.监控('p1', 门口, 监控起点 + 1).ok, false);
  const 完成 = 抢劫.监控('p1', 门口, 监控起点 + 便利店.监控毫秒);
  assert.ok(完成.ok);
  if (完成.ok) assert.equal(完成.阶段, '保险箱');
  assert.equal(抢劫.里程碑查询('p1', 'BianLiDian', '监控'), 监控起点 + 便利店.监控毫秒);
});

test('抢劫_赃物到手后进入逃亡_离开店铺才脱身', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  assert.ok(抢劫.开始('p1', 'BianLiDian', 门口, true, 0).ok);
  assert.ok(抢劫.收银('p1', 收银口, 便利店.收银.收银毫秒).ok);
  const 监控完成时刻 = 便利店.收银.收银毫秒 + 便利店.监控毫秒;
  assert.ok(抢劫.监控('p1', 门口, 监控完成时刻).ok);
  const 出箱时刻 = 完成保险箱(抢劫, 便利店, 'p1', 监控完成时刻);
  const 赃物 = 抢劫.赃物('p1', 门口, 出箱时刻 + 1);
  assert.ok(赃物.ok);
  if (赃物.ok) {
    assert.ok(赃物.收入 >= 便利店.赃物下限 && 赃物.收入 <= 便利店.赃物上限);
    assert.equal(赃物.阶段, '逃亡');
  }
  assert.equal(抢劫.逃亡('p1', 门口, 出箱时刻 + 2).ok, false);
  assert.equal(抢劫.逃亡('p1', { x: 便利店.x + 便利店.radius + 6, z: 便利店.z }, 出箱时刻 + 3).ok, false);
  const 脱身 = 抢劫.逃亡('p1', { x: 便利店.x + 便利店.radius + 7, z: 便利店.z }, 出箱时刻 + 4);
  assert.equal(脱身.ok, true);
  assert.equal(抢劫.快照('p1', 出箱时刻 + 4), null);
  assert.equal(抢劫.商店营业('BianLiDian'), '关门补货');
});

test('抢劫_放弃导致短封锁_到期恢复营业', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  assert.ok(抢劫.开始('p1', 'BianLiDian', 门口, true, 0).ok);
  assert.equal(抢劫.放弃('p1', 100), true);
  assert.equal(抢劫.商店营业('BianLiDian'), '关门补货');
  assert.deepEqual(抢劫.推进(100 + 59999), []);
  assert.deepEqual(抢劫.推进(100 + 60000), ['BianLiDian']);
  assert.equal(抢劫.商店营业('BianLiDian'), '营业');
  assert.ok(抢劫.开始('p1', 'BianLiDian', 门口, true, 100 + 60000).ok);
});

test('抢劫_阶段跳步与无会话动作被拒绝', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  assert.equal(抢劫.收银('p1', 收银口, 9999).ok, false);
  assert.equal(抢劫.监控('p1', 门口, 9999).ok, false);
  assert.equal(抢劫.保险箱('p1', 门口, 9999).ok, false);
  assert.equal(抢劫.赃物('p1', 门口, 9999).ok, false);
  assert.equal(抢劫.逃亡('p1', 门口, 9999).ok, false);
  assert.equal(抢劫.放弃('p1', 9999), false);
});

test('抢劫_当铺保险箱按节奏分阶段且收益在区间内', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  const 保险箱点 = { x: 当铺.保险箱!.x, z: 当铺.保险箱!.z };
  assert.ok(抢劫.开始('p1', 'DangPu', { x: 当铺.x, z: 当铺.z }, true, 0).ok);
  assert.ok(抢劫.收银('p1', { x: 当铺.收银.x, z: 当铺.收银.z }, 当铺.收银.收银毫秒).ok);
  const 监控时刻 = 当铺.收银.收银毫秒 + 当铺.监控毫秒;
  assert.ok(抢劫.监控('p1', { x: 当铺.x, z: 当铺.z }, 监控时刻).ok);
  const 入箱 = 抢劫.快照('p1', 监控时刻);
  assert.equal(入箱?.阶段, '保险箱');
  assert.equal(入箱?.保险箱阶段, 0);
  assert.equal(入箱?.保险箱阶段数, 2);
  assert.ok((入箱?.保险箱剩余毫秒 ?? 0) > 0);
  assert.equal(抢劫.保险箱('p1', { x: 当铺.x, z: 当铺.z }, 监控时刻 + 1000, 0.5).ok, false);
  assert.equal(抢劫.保险箱('p1', 保险箱点, 监控时刻 + 1, 0.5).ok, false);
  const 第一下 = 抢劫.保险箱('p1', 保险箱点, 监控时刻 + 1000, 0.5);
  assert.ok(第一下.ok);
  if (第一下.ok) {
    assert.equal(第一下.事件, '保险箱一阶');
    assert.equal(第一下.阶段, '保险箱');
  }
  const 第二下 = 抢劫.保险箱('p1', 保险箱点, 监控时刻 + 2000, 0.5);
  assert.ok(第二下.ok);
  if (第二下.ok) {
    assert.equal(第二下.事件, '保险箱完成');
    assert.equal(第二下.阶段, '赃物');
    assert.ok(第二下.收入 >= 当铺.保险箱!.收入下限 && 第二下.收入 <= 当铺.保险箱!.收入上限);
  }
  assert.equal(抢劫.里程碑查询('p1', 'DangPu', '保险箱'), 监控时刻 + 2000);
});

test('抢劫_会话超时自动关门且不再计数', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  assert.ok(抢劫.开始('p1', 'DangPu', { x: 当铺.x, z: 当铺.z }, true, 0).ok);
  抢劫.推进(16 * 60 * 1000);
  assert.equal(抢劫.快照('p1', 16 * 60 * 1000), null);
  assert.equal(抢劫.商店营业('DangPu'), '关门补货');
});

test('抢劫_商店快照与营业状态对外可见', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  assert.equal(抢劫.商店营业('ZhuBaoDian'), '营业');
  assert.ok(抢劫.开始('p1', 'ZhuBaoDian', { x: 商店表['ZhuBaoDian'].x, z: 商店表['ZhuBaoDian'].z }, true, 5000).ok);
  const 快照 = 抢劫.商店快照();
  assert.equal(快照['ZhuBaoDian']?.状态, '警报');
  assert.equal(typeof 快照['ZhuBaoDian']?.恢复毫秒, 'number');
});

const 珠宝店 = 商店表['ZhuBaoDian'];

function 完成保险箱(抢劫: 抢劫领域, 商店: (typeof 商店表)[string], 玩家id: string, 入箱时刻: number): number {
  const 点 = { x: 商店.保险箱!.x, z: 商店.保险箱!.z };
  let 时刻 = 入箱时刻;
  for (let 阶 = 0; 阶 < 8; 阶 += 1) {
    const 快照 = 抢劫.快照(玩家id, 时刻);
    if (!快照 || 快照.阶段 !== '保险箱') break;
    时刻 += 1000;
    const 结果 = 抢劫.保险箱(玩家id, 点, 时刻, 0.5);
    assert.ok(结果.ok, `保险箱第 ${阶 + 1} 阶段应按 0.5 命中`);
  }
  return 时刻;
}

function 进当铺保险箱(抢劫: 抢劫领域): number {
  assert.ok(抢劫.开始('p1', 'DangPu', { x: 当铺.x, z: 当铺.z }, true, 0).ok);
  assert.ok(抢劫.收银('p1', { x: 当铺.收银.x, z: 当铺.收银.z }, 当铺.收银.收银毫秒).ok);
  const 监控时刻 = 当铺.收银.收银毫秒 + 当铺.监控毫秒;
  assert.ok(抢劫.监控('p1', { x: 当铺.x, z: 当铺.z }, 监控时刻).ok);
  return 监控时刻;
}

test('控场_人质数取店员与路人合计且有上限', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  assert.ok(抢劫.开始('p1', 'BianLiDian', 门口, true, 0).ok);
  const 结果 = 抢劫.控场('p1', 门口, 100);
  assert.ok(结果.ok);
  if (结果.ok) {
    assert.equal(结果.事件, '控场');
    assert.equal(结果.人质, 便利店.店员数 + 便利店.路人数);
    assert.equal(结果.剩余毫秒, 12000);
  }
  const 再来 = 抢劫.控场('p1', 门口, 200);
  assert.equal(再来.ok, false);
  if (!再来.ok) assert.equal(再来.原因, '已在控场');
  assert.equal(抢劫.控场生效('p1', 12099), true);
  const 检查 = 抢劫.控场检查('p1', 门口, 12099);
  assert.equal(检查.状态, '保持');
  assert.equal(检查.人质数, 便利店.店员数 + 便利店.路人数);
  const 快照 = 抢劫.快照('p1', 12099);
  assert.equal(快照?.控场人质数, 便利店.店员数 + 便利店.路人数);
  assert.equal(快照?.控场剩余毫秒, 1);
  const 珠宝抢劫 = new 抢劫领域(() => 0.5);
  assert.ok(珠宝抢劫.开始('p2', 'ZhuBaoDian', { x: 珠宝店.x, z: 珠宝店.z }, true, 0).ok);
  const 珠宝控场 = 珠宝抢劫.控场('p2', { x: 珠宝店.x, z: 珠宝店.z }, 0);
  assert.ok(珠宝控场.ok);
  if (珠宝控场.ok) assert.equal(珠宝控场.人质, Math.min(6, 珠宝店.店员数 + 珠宝店.路人数));
});

test('控场_超时失效进入冷却_冷却结束可再开', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  assert.ok(抢劫.开始('p1', 'DangPu', { x: 当铺.x, z: 当铺.z }, true, 0).ok);
  assert.ok(抢劫.控场('p1', { x: 当铺.x, z: 当铺.z }, 0).ok);
  const 超时 = 抢劫.控场检查('p1', { x: 当铺.x, z: 当铺.z }, 12000);
  assert.equal(超时.状态, '超时');
  assert.equal(超时.人质数, 当铺.店员数 + 当铺.路人数);
  assert.equal(抢劫.控场生效('p1', 12000), false);
  assert.equal(抢劫.快照('p1', 12000)?.控场剩余毫秒, 0);
  assert.equal(抢劫.快照('p1', 12000)?.控场冷却毫秒, 3000);
  const 冷却中 = 抢劫.控场('p1', { x: 当铺.x, z: 当铺.z }, 12001);
  assert.equal(冷却中.ok, false);
  if (!冷却中.ok) assert.equal(冷却中.原因, '冷却中');
  assert.ok(抢劫.控场('p1', { x: 当铺.x, z: 当铺.z }, 15000).ok);
});

test('控场_离开范围失效且逃亡阶段不可控场', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  assert.ok(抢劫.开始('p1', 'BianLiDian', 门口, true, 0).ok);
  assert.ok(抢劫.控场('p1', 门口, 0).ok);
  const 离开 = 抢劫.控场检查('p1', { x: 便利店.x + 便利店.radius + 8, z: 便利店.z }, 100);
  assert.equal(离开.状态, '离开');
  assert.equal(抢劫.控场生效('p1', 100), false);
  assert.equal(抢劫.控场('p1', 门口, 100).ok, false);
  const 逃亡抢劫 = new 抢劫领域(() => 0.5);
  assert.ok(逃亡抢劫.开始('p2', 'BianLiDian', 门口, true, 0).ok);
  assert.ok(逃亡抢劫.收银('p2', 收银口, 便利店.收银.收银毫秒).ok);
  const 监控完成 = 便利店.收银.收银毫秒 + 便利店.监控毫秒;
  assert.ok(逃亡抢劫.监控('p2', 门口, 监控完成).ok);
  const 出箱 = 完成保险箱(逃亡抢劫, 便利店, 'p2', 监控完成);
  assert.ok(逃亡抢劫.赃物('p2', 门口, 出箱 + 1).ok);
  const 逃亡控场 = 逃亡抢劫.控场('p2', 门口, 出箱 + 2);
  assert.equal(逃亡控场.ok, false);
  if (!逃亡控场.ok) assert.equal(逃亡控场.原因, '阶段不符');
});

test('监控_窗口内逐台切断_两台切完进入保险箱', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  const 点 = { x: 珠宝店.x, z: 珠宝店.z };
  assert.ok(抢劫.开始('p1', 'ZhuBaoDian', 点, true, 0).ok);
  assert.ok(抢劫.收银('p1', { x: 珠宝店.收银.x, z: 珠宝店.收银.z }, 珠宝店.收银.收银毫秒).ok);
  const 第一窗 = 珠宝店.收银.收银毫秒 + 珠宝店.监控毫秒;
  const 一 = 抢劫.监控('p1', 点, 第一窗);
  assert.ok(一.ok);
  if (一.ok) {
    assert.equal(一.事件, '监控一次');
    assert.equal(一.阶段, '监控');
  }
  const 快照 = 抢劫.快照('p1', 第一窗);
  assert.equal(快照?.监控台号, 1);
  assert.equal(快照?.监控剩余数, 珠宝店.监控数 - 1);
  const 二 = 抢劫.监控('p1', 点, 第一窗 + 珠宝店.监控毫秒);
  assert.ok(二.ok);
  if (二.ok) {
    assert.equal(二.事件, '监控完成');
    assert.equal(二.阶段, '保险箱');
  }
  assert.equal(抢劫.里程碑查询('p1', 'ZhuBaoDian', '监控'), 第一窗 + 珠宝店.监控毫秒);
});

test('监控_错过窗口计失误_三次失误失败收场', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  const 点 = { x: 珠宝店.x, z: 珠宝店.z };
  assert.ok(抢劫.开始('p1', 'ZhuBaoDian', 点, true, 0).ok);
  assert.ok(抢劫.收银('p1', { x: 珠宝店.收银.x, z: 珠宝店.收银.z }, 珠宝店.收银.收银毫秒).ok);
  const 首窗 = 珠宝店.收银.收银毫秒 + 珠宝店.监控毫秒;
  const 窗口长 = 1200;
  assert.equal(抢劫.监控('p1', 点, 首窗 - 1).ok, false);
  const 错一时刻 = 首窗 + 窗口长 + 1;
  const 错一 = 抢劫.监控('p1', 点, 错一时刻);
  assert.equal(错一.ok, false);
  if (!错一.ok) assert.equal(错一.原因, '错过窗口');
  assert.equal(抢劫.快照('p1', 错一时刻)?.监控失误, 1);
  const 错二时刻 = 错一时刻 + 珠宝店.监控毫秒 + 窗口长 + 1;
  const 错二 = 抢劫.监控('p1', 点, 错二时刻);
  assert.equal(错二.ok, false);
  assert.equal(抢劫.快照('p1', 错二时刻)?.监控失误, 2);
  const 错三时刻 = 错二时刻 + 珠宝店.监控毫秒 + 窗口长 + 1;
  const 错三 = 抢劫.监控('p1', 点, 错三时刻);
  assert.equal(错三.ok, false);
  if (!错三.ok) assert.equal(错三.原因, '失误过多');
  assert.equal(抢劫.快照('p1', 错三时刻), null);
  assert.equal(抢劫.商店营业('ZhuBaoDian'), '关门补货');
  assert.deepEqual(抢劫.取走失败('p1'), { 原因: '失误过多', 商店id: 'ZhuBaoDian' });
});

test('保险箱_站位越序参数与节奏校验逐一拒绝', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  assert.equal(抢劫.保险箱('p1', { x: 当铺.保险箱!.x, z: 当铺.保险箱!.z }, 100, 0.5).ok, false);
  const 入箱时刻 = 进当铺保险箱(抢劫);
  const 保险箱点 = { x: 当铺.保险箱!.x, z: 当铺.保险箱!.z };
  assert.equal(抢劫.保险箱('p1', { x: 当铺.x, z: 当铺.z }, 入箱时刻 + 1000, 0.5).ok, false);
  assert.equal(抢劫.保险箱('p1', 保险箱点, 入箱时刻 + 1000, Number.NaN).ok, false);
  assert.equal(抢劫.保险箱('p1', 保险箱点, 入箱时刻 + 1000, 0.9).ok, false);
  const 同刻 = 抢劫.保险箱('p1', 保险箱点, 入箱时刻 + 1000, 0.5);
  assert.equal(同刻.ok, false);
  if (!同刻.ok) assert.equal(同刻.原因, '超速提交');
  assert.equal(抢劫.快照('p1', 入箱时刻 + 1000)?.阶段, '保险箱');
  assert.ok(抢劫.保险箱('p1', 保险箱点, 入箱时刻 + 3000, 0.5).ok);
});

test('保险箱_超时由推进判定失败且店铺短封锁', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  const 入箱时刻 = 进当铺保险箱(抢劫);
  const 截止 = 入箱时刻 + Math.round(当铺.保险箱!.开箱毫秒 * 1.5);
  抢劫.推进(截止 + 1);
  assert.equal(抢劫.快照('p1', 截止 + 1), null);
  assert.equal(抢劫.商店营业('DangPu'), '关门补货');
  assert.deepEqual(抢劫.取走失败('p1'), { 原因: '超时', 商店id: 'DangPu' });
  assert.equal(抢劫.取走失败('p1'), null);
});

test('快照_带出控场监控保险箱进度字段', () => {
  const 抢劫 = new 抢劫领域(() => 0.5);
  assert.ok(抢劫.开始('p1', 'DangPu', { x: 当铺.x, z: 当铺.z }, true, 0).ok);
  const 开局 = 抢劫.快照('p1', 0);
  assert.equal(开局?.控场剩余毫秒, 0);
  assert.equal(开局?.监控台数, 0);
  assert.equal(开局?.监控窗口毫秒, 1200);
  assert.ok(抢劫.收银('p1', { x: 当铺.收银.x, z: 当铺.收银.z }, 当铺.收银.收银毫秒).ok);
  const 监控快照 = 抢劫.快照('p1', 当铺.收银.收银毫秒);
  assert.equal(监控快照?.监控台数, 当铺.监控数);
  assert.equal(监控快照?.监控剩余数, 当铺.监控数);
  assert.equal(监控快照?.监控失误上限, 3);
  assert.equal(监控快照?.监控窗口剩余毫秒, 0);
  assert.equal(监控快照?.监控窗口开启毫秒, 当铺.监控毫秒);
  const 开窗快照 = 抢劫.快照('p1', 当铺.收银.收银毫秒 + 当铺.监控毫秒);
  assert.equal(开窗快照?.监控窗口开启毫秒, 0);
  assert.equal(开窗快照?.监控窗口剩余毫秒, 1200);
});

test('抢劫_收益档_小店保险箱落在2300到7000_大劫落在65000到205000', () => {
  const 小店类型 = new Set(['便利店', '当铺', '餐厅', '酒类店', '二手店', '加油站']);
  const 大劫类型 = new Set(['珠宝店', '小银行', '大金库']);
  const 小店保险箱 = 商店表['BianLiDian'].保险箱;
  assert.ok(小店保险箱, '便利店需要有保险箱');
  assert.ok(小店保险箱!.收入下限 >= 2300 && 小店保险箱!.收入上限 <= 7000, '便利店保险箱收益应落在 2300-7000');
  for (const 商店 of Object.values(商店表)) {
    if (!商店.保险箱) continue;
    if (小店类型.has(商店.type)) {
      assert.ok(商店.保险箱.收入下限 >= 2300 && 商店.保险箱.收入上限 <= 7000, `${商店.id} 小店保险箱应在 2300-7000`);
    } else if (大劫类型.has(商店.type)) {
      assert.ok(商店.保险箱.收入下限 >= 65000 && 商店.保险箱.收入上限 <= 205000, `${商店.id} 大劫保险箱应在 65000-205000`);
    }
  }
  assert.equal(抢劫收益档.小店.保险箱下限, 2300);
  assert.equal(抢劫收益档.小店.保险箱上限, 7000);
  assert.equal(抢劫收益档.大劫.保险箱下限, 65000);
  assert.equal(抢劫收益档.大劫.保险箱上限, 205000);
});
