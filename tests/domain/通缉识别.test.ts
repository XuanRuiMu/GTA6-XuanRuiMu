import test from 'node:test';
import assert from 'node:assert/strict';
import { 识别跟踪器, 识别可见, 规范化识别, 空识别, 识别参数, 识别类别表, 通缉领域 } from '../../shared/domain/通缉领域.js';
import { 初始玩家存档, 从存档创建玩家, type 领域事件, type 玩家状态 } from '../../shared/domain/玩家状态.js';

function 新玩家(): 玩家状态 {
  return { ...初始玩家存档(), id: 'p1' } as unknown as 玩家状态;
}

function 推进秒(跟踪: 识别跟踪器, 秒: number, 同伙距离米?: number): void {
  for (let 累计 = 0; 累计 < 秒; 累计 += 0.05) 跟踪.推进(0.05, 同伙距离米);
}

test('识别_开一枪写入武器与外貌两类', () => {
  const 跟踪 = new 识别跟踪器();
  const 写入 = 跟踪.记犯罪('shot_fired', true);
  assert.deepEqual(写入.sort(), ['外貌', '武器'].sort());
  assert.deepEqual(跟踪.列表().sort(), ['外貌', '武器'].sort());
});

test('识别_持械抢劫写入云监控且永久不衰减', () => {
  const 跟踪 = new 识别跟踪器();
  跟踪.记犯罪('rob_store', true);
  assert.ok(跟踪.列表().includes('云监控'));
  assert.ok(跟踪.列表().includes('监控'));
  const 前 = 跟踪.描述.云监控;
  推进秒(跟踪, 400);
  assert.equal(跟踪.描述.云监控, 前);
  assert.equal(跟踪.描述.监控, 0);
  assert.equal(跟踪.描述.外貌, 0);
});

test('识别_无人目击时写入信息更少但仍记录车辆武器', () => {
  const 有目击 = new 识别跟踪器();
  有目击.记犯罪('carjack', true);
  const 无目击 = new 识别跟踪器();
  无目击.记犯罪('carjack', false);
  assert.ok(有目击.描述.外貌 > 0);
  assert.equal(无目击.描述.外貌, 0);
  assert.ok(无目击.描述.车辆 > 0);
});

test('识别_换装消除外貌换车消除车辆换枪消除武器', () => {
  const 跟踪 = new 识别跟踪器();
  跟踪.记犯罪('bank_robbery', true);
  assert.ok(跟踪.描述.外貌 > 0);
  assert.equal(跟踪.消除('换装'), '外貌');
  assert.equal(跟踪.描述.外貌, 0);
  assert.equal(跟踪.消除('换车'), '车辆');
  assert.equal(跟踪.描述.车辆, 0);
  assert.equal(跟踪.消除('换枪'), '武器');
  assert.equal(跟踪.描述.武器, 0);
  assert.equal(跟踪.消除('换装'), null);
});

test('识别_喷漆与换车同源，摧毁监控只清本地监控', () => {
  const 跟踪 = new 识别跟踪器();
  跟踪.记犯罪('jewelry_robbery', true);
  assert.equal(跟踪.消除('喷漆'), '车辆');
  assert.equal(跟踪.消除('摧毁监控'), '监控');
  assert.equal(跟踪.描述.监控, 0);
  assert.ok(跟踪.描述.云监控 > 0);
});

test('识别_同伙只有离开半径三秒后才消失', () => {
  const 跟踪 = new 识别跟踪器();
  跟踪.记同伙();
  assert.ok(跟踪.列表().includes('同伙'));
  推进秒(跟踪, 1, 40);
  assert.ok(跟踪.描述.同伙 > 0);
  推进秒(跟踪, 2.5, 40);
  assert.equal(跟踪.描述.同伙, 0);
  const 重新 = new 识别跟踪器();
  重新.记同伙();
  推进秒(重新, 6, 识别参数.同伙分开半径米 - 1);
  assert.ok(重新.描述.同伙 > 0);
});

test('识别_云监控没有任何消除入口', () => {
  const 跟踪 = new 识别跟踪器();
  跟踪.记监控(true);
  assert.ok(跟踪.列表().includes('云监控'));
  for (const 动作 of ['换装', '换车', '喷漆', '换枪', '同伙分开', '摧毁监控'] as const) {
    assert.notEqual(跟踪.消除(动作), '云监控');
  }
  assert.ok(跟踪.描述.云监控 > 0);
});

test('识别_冷却后星级归零时全部识别清空', () => {
  const 玩家 = 新玩家();
  const 通缉 = new 通缉领域(玩家);
  const 事件: 领域事件[] = [];
  通缉.犯罪('shot_fired', { x: 0, y: 0, z: 0 }, true, 事件);
  assert.ok(通缉.识别.列表().length > 0);
  通缉.清除('evaded', 事件);
  assert.deepEqual(通缉.识别.列表(), []);
});

test('识别_犯罪经通缉领域写入描述且快照可序列化', () => {
  const 玩家 = 新玩家();
  const 通缉 = new 通缉领域(玩家);
  const 事件: 领域事件[] = [];
  通缉.犯罪('rob_store', { x: 3, y: 0, z: 4 }, true, 事件);
  const 描述 = 通缉.识别.描述;
  assert.ok(描述.云监控 >= 识别参数.云监控写入);
  const 还原 = 规范化识别(JSON.parse(JSON.stringify(描述)));
  assert.deepEqual(还原, 描述);
});

test('识别_规范化丢弃未知类别与越界值', () => {
  const 结果 = 规范化识别({ 外貌: 999, 车辆: -4, 武器: '7', 未知: 10 });
  assert.equal(结果.外貌, 识别参数.强度上限);
  assert.equal(结果.车辆, 0);
  assert.equal(结果.武器, 0);
  assert.deepEqual(Object.keys(结果).sort(), [...识别类别表].sort());
});

test('识别_存档里的识别强度随加载保留并裁剪', () => {
  const 玩家 = 从存档创建玩家('p3', '测试', { cash: 0, bank: 0, health: 100, wantedLevel: 3, wantedHeat: 40, weapons: {}, currentWeapon: 'fists', missionProgress: {}, character: 'lucia', 通缉识别: { 外貌: 40, 车辆: 250, 云监控: 100 } });
  assert.equal(玩家.通缉识别.外貌, 40);
  assert.equal(玩家.通缉识别.车辆, 100);
  assert.equal(玩家.通缉识别.云监控, 100);
  assert.deepEqual(识别可见(玩家.通缉识别), ['外貌', '车辆', '云监控']);
  assert.deepEqual(识别可见(空识别()), []);
});
