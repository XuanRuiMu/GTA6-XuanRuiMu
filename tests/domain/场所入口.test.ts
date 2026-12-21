import test from 'node:test';
import assert from 'node:assert/strict';
import { 可步入场所序列, 在一体内, 解算一体移动 } from '../../shared/domain/可步入楼栋.js';
import { 室内场所表, 房间中心, 出入口规则表 } from '../../shared/domain/室内场所.js';
import { 目的地注册表 } from '../../shared/domain/罪恶都市世界.js';
import { 场所入口离门米, 场所入口注册表, 场所入口坐标, 出行地点表, 解析场所入口, 解析出行地点 } from '../../shared/domain/场所入口.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';

test('场所入口_每个可步入场所都有唯一条目且标题键来自场所表', () => {
  assert.equal(场所入口注册表.length, 可步入场所序列.length);
  assert.equal(new Set(场所入口注册表.map(入口 => 入口.id)).size, 场所入口注册表.length);
  for (const 编号 of 可步入场所序列) {
    const 入口 = 解析场所入口(`场所入口:${编号}`);
    assert.ok(入口, `缺少入口：${编号}`);
    assert.equal(入口.场所id, 编号);
    assert.equal(入口.titleKey, 室内场所表[编号]!.名称键);
    assert.ok(Number.isFinite(入口.x) && Number.isFinite(入口.z) && Number.isFinite(入口.heading));
  }
});

test('场所入口_落点在门外街面且不在室内', () => {
  for (const 入口 of 场所入口注册表) {
    const 场所 = 室内场所表[入口.场所id]!;
    const 距离 = Math.hypot(入口.x - 场所.门.x, 入口.z - 场所.门.z);
    assert.ok(Math.abs(距离 - 场所入口离门米) < 1e-6, `${入口.id} 离门 ${距离}`);
    const 外向 = (入口.x - 场所.门.x) * Math.sin(场所.门.朝向) + (入口.z - 场所.门.z) * Math.cos(场所.门.朝向);
    assert.ok(外向 > 1, `${入口.id} 不在门外侧：${外向}`);
    assert.equal(在一体内(场所, 入口.x, 入口.z), false, `${入口.id} 落进了室内`);
    assert.ok(Math.abs(入口.heading - (场所.门.朝向 + Math.PI)) < 1e-9);
  }
});

test('场所入口_未知编号与非字符串都被拒绝', () => {
  assert.equal(解析场所入口('场所入口:不存在的场所'), null);
  assert.equal(解析场所入口('empire'), null);
  assert.equal(解析场所入口(undefined), null);
  assert.equal(解析场所入口('__proto__'), null);
  assert.equal(解析场所入口(42), null);
});

test('出行地点_覆盖既有目的地与全部场所入口', () => {
  assert.equal(出行地点表.length, 目的地注册表.length + 场所入口注册表.length);
  assert.equal(new Set(出行地点表.map(地点 => 地点.id)).size, 出行地点表.length);
  for (const 目的地 of 目的地注册表) assert.deepEqual(解析出行地点(目的地.id), { id: 目的地.id, x: 目的地.x, z: 目的地.z, titleKey: 目的地.titleKey });
  for (const 入口 of 场所入口注册表) assert.equal(解析出行地点(入口.id)?.x, 入口.x);
  assert.equal(解析出行地点('不存在的出行地点'), null);
});

test('场所入口_坐标函数与注册表一致', () => {
  for (const 入口 of 场所入口注册表) {
    const 位置 = 场所入口坐标(室内场所表[入口.场所id]!);
    assert.deepEqual({ x: 位置.x, z: 位置.z, heading: 位置.朝向 }, { x: 入口.x, z: 入口.z, heading: 入口.heading });
  }
});

test('协议层_场所入口传送消息不再被丢弃', () => {
  const 入口 = 场所入口注册表[0]!;
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'world:teleport', destination: 入口.id })), { type: 'world:teleport', destination: 入口.id });
  assert.equal(解析客户端消息(JSON.stringify({ type: 'world:teleport', destination: '场所入口:不存在的场所' })), null);
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'world:teleport', destination: 'haibin' })), { type: 'world:teleport', destination: 'haibin' });
});

test('场所入口_出入口规则集中定义且离门距离来自规则表', () => {
  assert.equal(场所入口离门米, 出入口规则表.正门.门外距离);
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 正门 = 场所.出入口.find((出) => 出.种类 === '正门');
    assert.ok(正门, `${编号} 缺少正门`);
    assert.equal(正门.可通行, 出入口规则表.正门.可通行);
    assert.equal(正门.门外距离, 出入口规则表.正门.门外距离);
    for (const 出 of 场所.出入口) {
      assert.equal(出.可通行, 出入口规则表[出.种类].可通行, `${编号} ${出.种类} 可通行口径不符`);
      assert.equal(出.门外距离, 出入口规则表[出.种类].门外距离, `${编号} ${出.种类} 门外距离口径不符`);
    }
  }
});

test('场所入口_沿门洞直走能进入室内且步子不被挡死', () => {
  for (const 入口 of 场所入口注册表) {
    const 场所 = 室内场所表[入口.场所id]!;
    const 中心 = 房间中心(场所);
    const 总长 = Math.hypot(中心.x - 入口.x, 中心.z - 入口.z);
    const 单位 = { x: (中心.x - 入口.x) / 总长, z: (中心.z - 入口.z) / 总长 };
    let 位置 = { x: 入口.x, z: 入口.z };
    let 进入 = false;
    let 空转 = 0;
    for (let 步 = 0; 步 < 120 && !进入; 步++) {
      const 下一点 = 解算一体移动(场所, 位置.x + 单位.x * 0.1, 位置.z + 单位.z * 0.1, 0.48);
      if (Math.hypot(下一点.x - 位置.x, 下一点.z - 位置.z) < 1e-6) 空转 += 1;
      位置 = 下一点;
      if (在一体内(场所, 位置.x, 位置.z)) 进入 = true;
    }
    assert.equal(进入, true, `${入口.id} 沿直线走不进室内`);
    assert.ok(空转 <= 2, `${入口.id} 走路被挡死 ${空转} 次`);
  }
});
