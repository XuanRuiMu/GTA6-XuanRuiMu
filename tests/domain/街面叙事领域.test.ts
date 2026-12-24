import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  推进拦路秒,
  应下车,
  推进行走,
  理论站位,
  离车位,
  上车位,
  可目击,
  报案时长毫秒,
  选择报案者,
  报案方式,
  type 下车判定输入
} from '../../shared/domain/街面叙事领域.js';
import { 概念车锚点 } from '../../shared/domain/载具锚点.js';
import { 街面叙事参数 } from '../../shared/domain/街面叙事参数.js';

const 基础: 下车判定输入 = {
  拦路秒: 街面叙事参数.下车秒,
  车速: 0,
  警戒级别: '刹停',
  玩家前方米: 6,
  已下车: false,
  距上次下车秒: 999,
  在场司机数: 0
};

test('街面叙事_满足拦路条件才下车', () => {
  assert.equal(应下车(基础), true);
  assert.equal(应下车({ ...基础, 拦路秒: 街面叙事参数.下车秒 - 0.01 }), false);
  assert.equal(应下车({ ...基础, 车速: 街面叙事参数.停车速度阈值 + 0.1 }), false);
  assert.equal(应下车({ ...基础, 警戒级别: '放缓' }), false, '只是放缓不许下车');
  assert.equal(应下车({ ...基础, 玩家前方米: 街面叙事参数.最远理论距离米 }), false, '太远不追过去理论');
  assert.equal(应下车({ ...基础, 玩家前方米: -1 }), false, '车尾不算拦路');
  assert.equal(应下车({ ...基础, 已下车: true }), false);
  assert.equal(应下车({ ...基础, 距上次下车秒: 街面叙事参数.再下车冷却秒 - 1 }), false);
  assert.equal(应下车({ ...基础, 在场司机数: 街面叙事参数.司机上限 }), false);
});

test('街面叙事_拦路秒累积与衰减都有下限', () => {
  assert.equal(推进拦路秒(0, true, 0.05), 0.05);
  assert.equal(推进拦路秒(1, false, 0.05), 0.9);
  assert.equal(推进拦路秒(0.02, false, 0.05), 0, '衰减不得为负');
  assert.equal(推进拦路秒(Number.NaN, true, 0.05), 0.05);
  assert.equal(推进拦路秒(1, true, 10), 1.1, '单帧步长必须夹住');
});

test('街面叙事_行走到达判定与站位几何', () => {
  const 一步 = 推进行走({ x: 0, z: 0 }, { x: 0, z: 5 }, 0.1);
  assert.ok(一步.z > 0 && 一步.z < 0.2);
  assert.equal(一步.到达, false);
  const 到 = 推进行走({ x: 0, z: 4.9 }, { x: 0, z: 5 }, 0.1);
  assert.equal(到.到达, true);
  const 站位 = 理论站位({ x: 0, z: 6 }, { x: 0, z: 0 });
  assert.ok(Math.abs(站位.z - (6 - 街面叙事参数.站位距玩家米)) < 1e-9, '必须停在玩家身前站位距离');
  const 车门 = 上车位({ x: 0, z: 0, yaw: 0 });
  assert.ok(Math.abs(车门.x - 概念车锚点.门外.侧移米) < 1e-9 && Math.abs(车门.z - 概念车锚点.门外.前后米) < 1e-9, '车门落点等于锚点门外');
  const 离开 = 离车位(车门, { yaw: 0 });
  assert.ok(离开.x > 车门.x, '被拽下车必须远离车身');
});

test('街面叙事_堵停满 2.6 秒后司机下车_躲开则不触发', () => {
  let 拦路秒 = 0;
  let 下车 = false;
  for (let 帧 = 0; 帧 < 400; 帧 += 1) {
    const dt = 1 / 60;
    const 车速 = Math.max(0, 8 - 帧 * 0.12);
    const 前方米 = Math.max(4.2, 14 - 帧 * 0.05);
    拦路秒 = 推进拦路秒(拦路秒, true, dt);
    if (应下车({ 拦路秒, 车速, 警戒级别: '刹停', 玩家前方米: 前方米, 已下车: false, 距上次下车秒: 999, 在场司机数: 0 })) { 下车 = true; break; }
  }
  assert.equal(下车, true, '堵停满 2.6 秒必须下车');

  let 躲开拦路秒 = 0;
  for (let 帧 = 0; 帧 < 400; 帧 += 1) {
    躲开拦路秒 = 推进拦路秒(躲开拦路秒, false, 1 / 60);
    assert.equal(应下车({ 拦路秒: 躲开拦路秒, 车速: 0, 警戒级别: '无', 玩家前方米: 8, 已下车: false, 距上次下车秒: 999, 在场司机数: 0 }), false);
  }
  assert.equal(躲开拦路秒, 0);
});

test('街面目击_距离视野与遮挡', () => {
  const 事件 = { x: 0, z: 0 };
  assert.equal(可目击({ 目击者: { x: 0, z: 10, 朝向: Math.PI }, 事件, 遮挡: false }), true, '正对事件且在半径内');
  assert.equal(可目击({ 目击者: { x: 0, z: 10, 朝向: 0 }, 事件, 遮挡: false }), false, '背对事件看不见');
  assert.equal(可目击({ 目击者: { x: 0, z: 街面叙事参数.目击半径米 + 1, 朝向: Math.PI }, 事件, 遮挡: false }), false, '超出目击半径');
  assert.equal(可目击({ 目击者: { x: 0, z: 10, 朝向: Math.PI }, 事件, 遮挡: true }), false, '被掩体挡住不算目击');
  assert.equal(可目击({ 目击者: { x: 0, z: 10, 朝向: Math.PI / 2 }, 事件, 遮挡: false, 视野半角弧度: 0.01 }), false, '视野半角可收紧');
});

test('街面报案_时长落在二到五秒', () => {
  for (const 值 of [0, 0.25, 0.5, 0.75, 0.999]) {
    const 毫秒 = 报案时长毫秒(() => 值);
    assert.ok(毫秒 >= 街面叙事参数.报案最短毫秒 && 毫秒 <= 街面叙事参数.报案最长毫秒, `实测 ${毫秒}`);
  }
  assert.equal(报案时长毫秒(() => Number.NaN), 街面叙事参数.报案最短毫秒);
});

test('街面报案_最多三名且按距离取近', () => {
  const 事件 = { x: 0, z: 0 };
  const 候选 = [5, 1, 3, 2, 4, 0.5].map((距离, 序) => ({ id: String(序), x: 0, z: 距离 }));
  const 选 = 选择报案者(事件, 候选);
  assert.equal(选.length, 街面叙事参数.同时报案上限);
  assert.deepEqual(选.map(项 => Number(项.z)).sort((甲, 乙) => 甲 - 乙), [0.5, 1, 2]);
  assert.equal(选择报案者(事件, 候选, 0).length, 0);
  assert.equal(选择报案者(事件, [], 3).length, 0);
});

test('街面报案_有警察走近否则打电话', () => {
  assert.equal(报案方式(null), '打电话');
  assert.equal(报案方式(街面叙事参数.报案求警半径米 + 1), '打电话');
  assert.equal(报案方式(街面叙事参数.报案求警半径米), '走向警察');
  assert.equal(报案方式(5), '走向警察');
});
