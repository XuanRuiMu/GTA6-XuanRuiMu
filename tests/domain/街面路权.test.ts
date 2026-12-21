import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  车道投影,
  推进路权秒,
  车身投影界米,
  路权评估,
  路权等级判定,
  路权建议,
  路权阶段表,
  路权阶段名,
  绕行决策,
  绕行横移,
  type 车道矩形,
  type 路权输入
} from '../../shared/domain/街面路权领域.js';
import { 街面叙事参数 } from '../../shared/domain/街面叙事参数.js';
import { 路面行人警戒 } from '../../shared/domain/街面行人警戒.js';

const 路权 = 街面叙事参数.路权;

const 车道: 车道矩形 = {
  中心x: 0,
  中心z: 0,
  方向x: 0,
  方向z: 1,
  半宽米: 路权.车道半宽米,
  半长米: 200
};

function 输入(改: Partial<路权输入> = {}): 路权输入 {
  return { 目标: { x: 0, z: 0, 速度米每秒: 0 }, 车道, 持续秒: 0, ...改 };
}

test('路权_不在车道内一律零级且无任何动作建议', () => {
  const 结论 = 路权评估(输入({ 目标: { x: 路权.车道半宽米 + 3, z: 0, 速度米每秒: 0 } }));
  assert.equal(结论.等级, 0);
  assert.equal(结论.在车道内, false);
  for (const 键 of ['减速', '停车排队', '轻鸣笛', '绕行', '司机下车理论', '报案'] as const) {
    assert.equal(结论.交通[键], false, `交通.${键} 不得在零级触发`);
  }
  for (const 键 of ['让行', '绕行', '侧目'] as const) {
    assert.equal(结论.行人[键], false, `行人.${键} 不得在零级触发`);
  }
});

test('路权_静止占道按阈值逐级升到二级停车排队', () => {
  const 减速级 = 路权评估(输入({ 持续秒: 路权.减速阈值秒 }));
  assert.equal(减速级.等级, 1);
  assert.equal(减速级.交通.减速, true);
  assert.equal(减速级.交通.停车排队, false);

  const 排队级 = 路权评估(输入({ 持续秒: 路权.停车阈值秒 }));
  assert.equal(排队级.等级, 2);
  assert.equal(排队级.交通.停车排队, true);
  assert.equal(排队级.交通.轻鸣笛, true);
  assert.equal(排队级.交通.绕行, true, '绕行必须落在队列阶段');
  assert.equal(排队级.行人.让行, true);

  const 低一级 = 路权评估(输入({ 持续秒: 路权.停车阈值秒 - 0.01 }));
  assert.equal(低一级.等级, 1, '未到阈值不得跳级');
});

test('路权_持续到理论阈值进三级司机下车理论与侧目', () => {
  const 结论 = 路权评估(输入({ 持续秒: 路权.理论阈值秒 }));
  assert.equal(结论.等级, 3);
  assert.equal(结论.交通.绕行, true);
  assert.equal(结论.交通.司机下车理论, true);
  assert.equal(结论.行人.侧目, true);
  assert.equal(结论.行人.绕行, true);
  assert.equal(结论.交通.报案, false, '三级不得直接报案');
});

test('路权_持续到报警阈值进四级报案', () => {
  const 结论 = 路权评估(输入({ 持续秒: 路权.报警阈值秒 }));
  assert.equal(结论.等级, 4);
  assert.equal(结论.交通.报案, true);
  assert.equal(结论.交通.司机下车理论, true);
  assert.equal(结论.行人.侧目, true);
});

test('路权_挑衅与碰撞直接进入三级以上', () => {
  const 挑衅 = 路权评估(输入({ 持续秒: 0, 挑衅: true }));
  assert.ok(挑衅.等级 >= 3, `挑衅必须立刻升级，实测 ${挑衅.等级}`);
  assert.equal(挑衅.交通.司机下车理论, true);
  assert.equal(挑衅.交通.报案, true, '挑衅必须直接触发报案');
  const 碰撞 = 路权评估(输入({ 持续秒: 0, 碰撞: true }));
  assert.ok(碰撞.等级 >= 3, `碰撞必须立刻升级，实测 ${碰撞.等级}`);
  assert.equal(碰撞.交通.绕行, true);
});

test('路权_挑衅与碰撞在车道外也直接报案', () => {
  const 人行道 = { x: 路权.车道半宽米 + 5, z: 0, 速度米每秒: 0 };
  const 挑衅 = 路权评估(输入({ 持续秒: 0, 挑衅: true, 目标: 人行道 }));
  assert.equal(挑衅.在车道内, false);
  assert.equal(挑衅.等级, 4, '走出车道指着司机也必须升级');
  assert.equal(挑衅.交通.报案, true);
  const 碰撞 = 路权评估(输入({ 持续秒: 0, 碰撞: true, 目标: 人行道 }));
  assert.equal(碰撞.等级, 4, '碰撞同样不受车道矩形约束');
  const 站人行道 = 路权评估(输入({ 持续秒: 99, 目标: 人行道 }));
  assert.equal(站人行道.等级, 0, '只是站在人行道不得升级');
});

test('路权_绕行上限按位移而不是绝对偏移', () => {
  const 决策 = 绕行决策({ 玩家横向米: 0, 需要横向米: 1.68, 当前偏移米: 6, 可用偏移米: [2.4], 最大偏移米: 路权.绕行最大偏移米 });
  assert.equal(决策.绕行, true, '被撞偏 6m 的车仍应算得出 3.6m 位移的邻道绕行');
  assert.equal(决策.目标偏移米, 2.4);
  const 超位移 = 绕行决策({ 玩家横向米: 0, 需要横向米: 1.68, 当前偏移米: 0, 可用偏移米: [路权.绕行最大偏移米 + 0.2], 最大偏移米: 路权.绕行最大偏移米 });
  assert.equal(超位移.绕行, false, '位移超过最大偏移不得绕行');
});

test('路权_阶段名是升级链的唯一文案源', () => {
  assert.deepEqual([...路权阶段表], ['通畅', '减速', '停车排队', '司机下车理论', '报警']);
  assert.equal(路权阶段名(0), '通畅');
  assert.equal(路权阶段名(2), '停车排队');
  assert.equal(路权阶段名(4), '报警');
  assert.equal(路权阶段名(99), '报警');
});

test('路权_车道投影给出横向与纵向偏移', () => {
  const 正中 = 车道投影(车道, 0, 0);
  assert.equal(正中.在内, true);
  assert.ok(Math.abs(正中.横向米) < 1e-9);
  assert.ok(Math.abs(正中.纵向米) < 1e-9);
  const 侧边 = 车道投影(车道, 路权.车道半宽米, 0);
  assert.equal(侧边.在内, true);
  assert.ok(Math.abs(Math.abs(侧边.横向米) - 路权.车道半宽米) < 1e-9);
  const 出行 = 车道投影(车道, 路权.车道半宽米 + 0.01, 0);
  assert.equal(出行.在内, false);
  const 远端 = 车道投影(车道, 0, 车道.半长米 + 1);
  assert.equal(远端.在内, false);
  assert.equal(车道投影(null, 0, 0).在内, false);
});

test('路权_持续秒累积与衰减不为负', () => {
  assert.equal(推进路权秒(0, true, 0.05), 0.05);
  assert.equal(推进路权秒(1, false, 0.05), 0.9);
  assert.equal(推进路权秒(0.02, false, 0.05), 0);
  assert.equal(推进路权秒(Number.NaN, true, 0.05), 0.05);
  assert.equal(推进路权秒(1, true, 10), 1.1, '单帧步长必须夹住');
});

test('路权_车身投影界按车身加目标加余量计算', () => {
  const 界 = 车身投影界米(0.86, 0.32);
  assert.ok(Math.abs(界 - (0.86 + 0.32 + 路权.横向安全余量米)) < 1e-9);
  assert.ok(界 > 0.86 + 0.32);
});

test('路权_等级判定与建议表一致', () => {
  assert.equal(路权等级判定(false, 999, false, false), 0, '不在车道内不得按占道时间升级');
  assert.equal(路权等级判定(false, 999, true, false), 4, '挑衅不受车道矩形约束');
  assert.equal(路权等级判定(false, 999, false, true), 4, '碰撞不受车道矩形约束');
  assert.equal(路权等级判定(true, 0, false, false), 1);
  assert.equal(路权等级判定(true, 路权.理论阈值秒, false, false), 3);
  assert.equal(路权等级判定(true, 路权.报警阈值秒, false, false), 4);
  for (const 等级 of [0, 1, 2, 3, 4] as const) {
    const 建议 = 路权建议(等级);
    assert.equal(建议.交通.报案, 等级 >= 4);
    assert.equal(建议.交通.司机下车理论, 等级 >= 3);
    assert.equal(建议.行人.侧目, 等级 >= 3);
    assert.equal(建议.交通.停车排队, 等级 >= 2);
    assert.equal(建议.交通.绕行, 等级 >= 2, '绕行必须落在队列阶段而不是三级');
    assert.equal(建议.行人.绕行, 等级 >= 2, '行人绕行同样落在队列阶段');
    assert.equal(建议.交通.减速, 等级 >= 1);
  }
});

test('路权_马路中央不再被旧刹停界漏掉', () => {
  const 旧界 = 0.86 + 0.32 + 0.4;
  const 横向 = 1.8;
  assert.ok(横向 > 旧界, '马路中央横向确实超出旧刹停界');
  const 警戒 = 路面行人警戒(12, 横向, 0.86, 2.25, 0.32);
  assert.ok(警戒.级别 !== '无', '路中央必须进入警戒');
  const 结论 = 路权评估(输入({ 持续秒: 路权.停车阈值秒, 目标: { x: 横向, z: 0, 速度米每秒: 0 } }));
  assert.equal(结论.等级, 2, '路中央持续到阈值必须停车排队');
});

test('路权_侧方有间隙则绕行无间隙则排队', () => {
  const 需要 = 1.68;
  const 有间隙 = 绕行决策({ 玩家横向米: 0, 需要横向米: 需要, 当前偏移米: 0, 可用偏移米: [需要, -需要], 最大偏移米: 路权.绕行最大偏移米 });
  assert.equal(有间隙.绕行, true, '侧方有间隙必须绕行');
  assert.ok(Math.abs(Math.abs(有间隙.目标偏移米) - 需要) < 1e-9, '绕行目标必须让开车身');
  const 无间隙 = 绕行决策({ 玩家横向米: 0, 需要横向米: 需要, 当前偏移米: 0, 可用偏移米: [], 最大偏移米: 路权.绕行最大偏移米 });
  assert.equal(无间隙.绕行, false, '没有间隙必须回到排队');
  assert.ok(无间隙.原因.includes('侧方无间隙'));
  const 太远 = 绕行决策({ 玩家横向米: 0, 需要横向米: 需要, 当前偏移米: 0, 可用偏移米: [路权.绕行最大偏移米 + 1], 最大偏移米: 路权.绕行最大偏移米 });
  assert.equal(太远.绕行, false, '超出最大偏移不得绕行');
  const 绕不开 = 绕行决策({ 玩家横向米: 0, 需要横向米: 需要, 当前偏移米: 0, 可用偏移米: [0.2], 最大偏移米: 路权.绕行最大偏移米 });
  assert.equal(绕不开.绕行, false, '绕不开玩家不得算绕行');
  const 邻道 = 绕行决策({ 玩家横向米: 1.8, 需要横向米: 需要, 当前偏移米: 0, 可用偏移米: [-3.6, 3.6], 最大偏移米: 路权.绕行最大偏移米 });
  assert.equal(邻道.绕行, true, '邻道可用时必须选邻道绕行');
  assert.equal(邻道.目标偏移米, -3.6, '两侧等价时必须绕到离玩家更远的一侧');
});

test('路权_行人绕行横移真的改变路径', () => {
  const 让行 = 路权.让行;
  let 横移 = 0;
  for (let 帧 = 0; 帧 < 60; 帧 += 1) {
    横移 = 绕行横移({ 玩家横向米: 0.8, 间隙米: 让行.绕行间隙米, 当前横移米: 横移, 步进米: 让行.横移步进米 }).横移米;
  }
  assert.ok(Math.abs(横移) > 0.5, `行人必须真的挪开，实测 ${横移}`);
  assert.ok(横移 < 0, '玩家在右侧时行人必须往左让');
  assert.ok(Math.abs(横移) <= 让行.绕行间隙米 + 1e-9, '横移不得越过让行间隙');
});

test('路权_阈值只在街面叙事参数里定义一次', () => {
  const 参数源 = readFileSync(new URL('../../shared/domain/街面叙事参数.ts', import.meta.url), 'utf8');
  const 反应源 = readFileSync(new URL('../../shared/domain/行人反应领域.ts', import.meta.url), 'utf8');
  const 警戒源 = readFileSync(new URL('../../shared/domain/街面行人警戒.ts', import.meta.url), 'utf8');
  assert.ok(参数源.includes('让行: Object.freeze'), '让行阈值必须落在街面叙事参数');
  assert.ok(!反应源.includes('让行参数 = Object.freeze'), '行人反应领域不得自带让行阈值表');
  for (const 键 of ['走廊米', '侧目米', '绕行间隙米', '压力门槛']) {
    assert.ok(参数源.includes(`${键}:`), `街面叙事参数缺少 ${键}`);
    assert.ok(!反应源.includes(`${键}:`), `行人反应领域不得重复定义 ${键}`);
  }
  assert.ok(警戒源.includes('鸣笛前方米:'), '鸣笛阈值留在街面行人警戒参数');
  assert.ok(!参数源.includes('鸣笛前方米:'), '街面叙事参数不得重复鸣笛前方阈值');
  assert.ok(!参数源.includes('鸣笛横向米:'), '街面叙事参数不得重复鸣笛横向阈值');
});

test('路权_交通与行人客户端都消费路权领域', () => {
  const 交通源 = readFileSync(new URL('../../client/world/js/交通.js', import.meta.url), 'utf8');
  const 行人源 = readFileSync(new URL('../../client/world/js/行人系统.js', import.meta.url), 'utf8');
  assert.ok(交通源.includes("from '../../../shared/domain/街面路权领域.js'"), '交通链必须消费路权领域');
  assert.ok(交通源.includes('绕行决策('), '交通链必须消费绕行决策');
  assert.ok(交通源.includes('路权输入.挑衅 = 挑衅成立()'), '挑衅必须真的进入路权评估');
  assert.ok(交通源.includes('路权评估(路权输入)'), '路权评估必须吃到复用的路权输入对象');
  assert.ok(交通源.includes('绕行决策(绕行输入)'), '绕行决策必须吃到复用的入参对象');
  assert.ok(交通源.includes("'street:observe'"), '客户端必须上报街面观察');
  assert.ok(交通源.includes('v.路权绕行'), '绕行状态必须参与排队判定');
  assert.ok(行人源.includes('绕行横移('), '行人链必须消费绕行横移');
  assert.ok(行人源.includes('p.让行横移'), '行人横移必须进入位置计算');
});

interface 测试行人 {
  placed: boolean;
  x: number;
  z: number;
  t: number;
  len: number;
  ax: number;
  az: number;
  ux: number;
  uz: number;
  dir: number;
  pause: number;
  v: number;
  反应: unknown;
  反应冷却至: number;
  fall: unknown;
  index: number;
  让行: boolean;
  让行绕行: boolean;
  让行横移: number;
  rig: { placed: boolean };
}

interface 系统视图 {
  peds: 测试行人[];
  update: (...参数: unknown[]) => void;
}

const 画布桩 = {
  width: 0,
  height: 0,
  getContext: () => ({
    clearRect: () => {}, beginPath: () => {}, moveTo: () => {}, lineTo: () => {},
    quadraticCurveTo: () => {}, closePath: () => {}, fill: () => {}, fillRect: () => {}, arc: () => {},
    set fillStyle(_值: string) {}
  })
} as unknown as HTMLCanvasElement;

(globalThis as unknown as { document: unknown }).document = {
  createElement: (名: string) => (名 === 'canvas' ? 画布桩 : {})
};
(globalThis as unknown as { __game: unknown }).__game = { scene: { add: () => {} } };

async function 建行人系统() {
  const 玩家 = {
    active: true,
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    fx: 0,
    fz: 1,
    halfW: 0.42,
    halfL: 0.95,
    entity: { position: { y: 0 } }
  };
  const 模块 = await import('../../client/world/js/行人系统.js');
  const 系统 = 模块.创建行人系统({ nodes: [], edges: [], walkable: () => false, onSidewalk: () => false } as never, {
    player: 玩家,
    nearEdges: [],
    nearSignals: [],
    mayCross: () => false,
    walkOn: () => false,
    visible: () => true,
    nearView: () => false,
    movers: []
  });
  return { 系统: 系统 as unknown as 系统视图, 玩家 };
}

test('路权_行人绕行在客户端真的把行人挪开', async () => {
  const { 系统 } = await 建行人系统();
  系统.update(0, 0.001, 0, 0, false, false, 'person');
  const 行人 = 系统.peds[0]!;
  行人.placed = true;
  行人.x = -1.5;
  行人.z = 0.8;
  行人.ux = 1;
  行人.uz = 0;
  行人.dir = 1;
  行人.len = 16;
  行人.t = 8;
  行人.ax = 行人.x - 行人.ux * 行人.t;
  行人.az = 行人.z - 行人.uz * 行人.t;
  行人.fall = null;
  行人.pause = 0;
  行人.v = 0;
  行人.反应 = null;
  行人.反应冷却至 = 0;
  行人.rig.placed = true;
  const 起距 = Math.hypot(行人.x, 行人.z);
  let 时 = 0.001;
  for (let 帧 = 0; 帧 < 120; 帧 += 1) {
    时 += 0.05;
    系统.update(0.05, 时, 0, 0, false, false, 'person');
  }
  assert.equal(行人.让行, true, '玩家挡在行人前方必须进入让行');
  assert.equal(行人.让行绕行, true, '持续挡路必须进入绕行');
  const 末距 = Math.hypot(行人.x, 行人.z);
  assert.ok(末距 > 起距 + 0.3, `行人必须真的绕开玩家，起距 ${起距.toFixed(2)} 末距 ${末距.toFixed(2)}`);
  assert.ok(行人.z > 0.8 + 0.3, `行人必须往远离玩家的一侧挪，实测 z=${行人.z.toFixed(2)}`);
});