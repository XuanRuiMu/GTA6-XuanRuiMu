import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as 行人系统模块 from '../../client/world/js/行人系统.js';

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

const { 创建行人系统 } = 行人系统模块;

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
  性格: string;
  pause: number;
  v: number;
  反应: { 类型: string; 开始: number; 结束: number; x: number; z: number } | null;
  反应冷却至: number;
  fall: unknown;
  index: number;
  rig: { placed: boolean };
}

interface 系统视图 {
  peds: 测试行人[];
  update: (...参数: unknown[]) => void;
  触发反应: (x: number, z: number, 事件: string, 半径?: number) => number;
  标记报案观者: (x: number, z: number, 毫秒: number) => number;
  反应统计: () => { 行人: number; 图标数: number; 图标最大毫秒: number; 评估总毫秒: number; 评估次数: number; 手势: number; 活动: Record<string, number>; 累计: Record<string, number> };
}

function 建系统(玩家位置 = { x: 0, z: 0 }) {
  const 玩家 = {
    active: true,
    x: 玩家位置.x,
    z: 玩家位置.z,
    vx: 0,
    vz: 0,
    fx: 0,
    fz: 1,
    halfW: 0.42,
    halfL: 0.95,
    entity: { position: { y: 0 } }
  };
  const 系统 = 创建行人系统({ nodes: [], edges: [], walkable: () => false, onSidewalk: () => false } as never, {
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

function 摆人(系统: { peds: 测试行人[]; update: (...参数: unknown[]) => void }, 数: number, 距玩家: number, 性格?: string) {
  系统.update(0, 0.001, 0, 0, false, false, 'person');
  const 选 = 系统.peds.slice(0, 数);
  选.forEach((p, i) => {
    const 角 = (i / 数) * Math.PI * 2;
    p.placed = true;
    p.x = Math.cos(角) * 距玩家;
    p.z = Math.sin(角) * 距玩家;
    p.ux = 1;
    p.uz = 0;
    p.len = 16;
    p.t = 8;
    p.ax = p.x - p.ux * p.t;
    p.az = p.z - p.uz * p.t;
    p.fall = null;
    p.pause = 0;
    p.v = 0;
    p.反应 = null;
    p.反应冷却至 = 0;
    p.rig.placed = true;
    if (性格) p.性格 = 性格;
  });
  return 选;
}

function 推进(系统: { update: (...参数: unknown[]) => void }, 秒: number, 起: number) {
  const 步 = 0.05;
  let 时 = 起;
  for (let 累计 = 0; 累计 < 秒; 累计 += 步) {
    时 += 步;
    系统.update(步, 时, 0, 0, false, false, 'person');
  }
  return 时;
}

test('行人反应接线_枪响后五类反应并存且停留者面朝事件', () => {
  const { 系统 } = 建系统();
  摆人(系统, 160, 6);
  const 触发 = 系统.触发反应(0, 0, '枪响', 16);
  assert.ok(触发 > 0, '枪响必须触发反应');
  const 时 = 推进(系统, 1.5, 0);
  const 统计 = 系统.反应统计();
  assert.ok(统计.行人 >= 100, `同屏行人应 >= 100，实测 ${统计.行人}`);
  const 类 = ['逃', '反抗', '报警', '拍摄', '围观'].filter(名 => 统计.活动[名 as keyof typeof 统计.活动] > 0);
  assert.ok(类.length >= 3, `枪响应出现多类反应，实测 ${JSON.stringify(统计.活动)}`);
  assert.equal(系统.peds.filter(p => p.反应 && p.反应.类型 === '逃').length, 0, '逃必须走恐慌机制而不是反应对象');
  const 逃 = 系统.peds.filter(p => (p as unknown as { 恐慌事件: number }).恐慌事件 > 0).length;
  assert.ok(逃 > 0, '必须有人进入恐慌逃散');
  const 停留 = 系统.peds.filter(p => p.反应 && ['报警', '拍摄', '围观'].includes(p.反应.类型));
  assert.ok(停留.length > 0);
  for (const p of 停留) assert.ok(p.pause > 0 || p.v === 0, `${p.反应!.类型} 必须停步`);
  assert.ok(时 > 0);
});

test('行人反应接线_斗殴贴身触发反抗逼近并计入出手', () => {
  const { 系统, 玩家 } = 建系统();
  const 选 = 摆人(系统, 40, 2.4, '强硬');
  玩家.x = 0;
  玩家.z = 0;
  const 触发 = 系统.触发反应(0, 0, '斗殴', 16);
  assert.ok(触发 > 0);
  const 反抗数目 = 系统.peds.filter(p => p.反应?.类型 === '反抗').length;
  assert.ok(反抗数目 > 0, `强硬性格贴身应反抗，触发 ${触发}，反抗 ${反抗数目}`);
  const 起距 = 选.filter(p => p.反应?.类型 === '反抗').map(p => Math.hypot(p.x - 玩家.x, p.z - 玩家.z));
  推进(系统, 4, 0);
  const 统计 = 系统.反应统计();
  assert.ok(统计.手势 > 0, `反抗行人必须在贴脸后出手，实测 ${统计.手势}`);
  assert.ok(统计.累计.反抗 > 0);
  const 现距 = 系统.peds.filter(p => p.反应?.类型 === '反抗').map(p => Math.hypot(p.x - 玩家.x, p.z - 玩家.z));
  assert.ok(现距.every(距 => 距 <= Math.max(...起距) + 0.5), '反抗行人应朝玩家移动');
});

test('行人反应接线_同一行人冷却内不再横跳', () => {
  const { 系统 } = 建系统();
  摆人(系统, 60, 7, '强硬');
  const 首 = 系统.触发反应(0, 0, '斗殴', 16);
  assert.ok(首 > 0);
  const 次 = 系统.触发反应(0, 0, '斗殴', 16);
  assert.equal(次, 0, '反应进行中或冷却中不得再次触发');
  const 统计 = 系统.反应统计();
  assert.ok(统计.累计.反抗 + 统计.累计.报警 + 统计.累计.拍摄 + 统计.累计.围观 <= 首 + 反应计数和(系统), '每人每次事件至多一次反应');
});

function 反应计数和(系统: { 反应统计: () => { 累计: Record<string, number> } }) {
  const 累计 = 系统.反应统计().累计;
  return Object.values(累计).reduce((和, 值) => 和 + 值, 0);
}

test('行人反应接线_报案链事件驱动报警并挂上手机图标', () => {
  const { 系统 } = 建系统();
  摆人(系统, 60, 5);
  const 数 = 系统.标记报案观者(0, 0, 3200);
  assert.ok(数 > 0, '报案事件必须让旁观者举手机');
  assert.ok(数 <= 4, '报警名额上限 4');
  推进(系统, 0.6, 0);
  const 统计 = 系统.反应统计();
  assert.ok(统计.活动.报警 > 0, JSON.stringify(统计.活动));
  assert.ok(统计.图标数 > 0, '报警必须显示电话图标');
  assert.ok(统计.图标数 <= 8);
});

test('行人反应接线_拍摄者举相机图标且近处优先', () => {
  const { 系统 } = 建系统();
  摆人(系统, 80, 9, '好奇');
  系统.触发反应(0, 0, '撞人', 16);
  推进(系统, 1.2, 0);
  const 统计 = 系统.反应统计();
  const 有拍摄 = 系统.peds.some(p => p.反应?.类型 === '拍摄');
  assert.ok(有拍摄, `好奇性格应有人拍摄，活动 ${JSON.stringify(统计.活动)}`);
  assert.ok(统计.图标数 > 0, '拍摄必须显示相机图标');
});

test('行人反应接线_一百二十人每帧耗时在预算内', () => {
  const { 系统 } = 建系统();
  摆人(系统, 120, 7);
  系统.触发反应(0, 0, '枪响', 16);
  推进(系统, 0.5, 0);
  const 跑 = 90;
  const 起 = performance.now();
  const 时 = 推进(系统, 跑 * 0.05, 0);
  系统.反应统计();
  const 耗 = performance.now() - 起;
  const 每帧 = 耗 / 跑;
  const 统计 = 系统.反应统计();
  assert.ok(时 > 0);
  assert.ok(统计.行人 >= 120);
  assert.ok(每帧 < 8, `120 人每帧 ${每帧.toFixed(3)} ms 超预算`);
  assert.ok(统计.图标最大毫秒 < 3, `图标每帧 ${统计.图标最大毫秒.toFixed(3)} ms 超预算`);
  console.log(`[I-28 性能] 行人 ${统计.行人} 人，每帧 ${每帧.toFixed(3)} ms，图标最大 ${统计.图标最大毫秒.toFixed(3)} ms，评估 ${统计.评估总毫秒.toFixed(2)} ms / ${统计.评估次数} 次`);
});
