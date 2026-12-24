import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  相机二阶差分, 相机晃动均方根, 步行平稳判据, 步行平稳阈值,
  抖动地板, 固定步长判据, 相对口径判据, 步行平稳双口径判定
} from '../../shared/domain/镜头语言.js';

const 实测基线二阶差分均方根 = 0.006341218;
const 近 = (甲: number, 乙: number, 误差 = 1e-9) => Math.abs(甲 - 乙) <= 误差;

test('二阶差分_恒速直线为零_匀加速等于二倍位移增量', () => {
  const 匀速 = [0, 1, 2, 3, 4, 5].map(值 => ({ x: 值, y: 0, z: 值 * 0.5 }));
  const 匀速差分 = 相机二阶差分(匀速);
  assert.equal(匀速差分.length, 4);
  for (const 点 of 匀速差分) {
    assert.ok(近(点.x, 0, 1e-12));
    assert.ok(近(点.y, 0, 1e-12));
    assert.ok(近(点.z, 0, 1e-12));
  }
  const 加速 = [0, 1, 4, 9, 16].map(值 => ({ x: 值, y: 0, z: 0 }));
  const 加速差分 = 相机二阶差分(加速);
  assert.equal(加速差分.length, 3);
  for (const 点 of 加速差分) assert.ok(近(点.x, 2, 1e-12));
});

test('二阶差分_少于三点没有差分值_非有限值回退为零', () => {
  assert.equal(相机二阶差分([]).length, 0);
  assert.equal(相机二阶差分([{ x: 0, y: 0, z: 0 }]).length, 0);
  assert.equal(相机二阶差分([{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }]).length, 0);
  const 差分 = 相机二阶差分([{ x: 0, y: 0, z: 0 }, { x: Number.NaN, y: 1, z: 0 }, { x: 2, y: 0, z: 0 }]);
  assert.equal(差分.length, 1);
  assert.equal(差分[0].x, 2);
  assert.equal(差分[0].y, -2);
});

test('均方根_单点抖动按三轴合并_空序列为零', () => {
  const 抖动 = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0.003, z: 0 },
    { x: 0, y: 0, z: 0 }
  ];
  assert.ok(近(相机晃动均方根(抖动), 0.006));
  const 三轴 = [
    { x: 0, y: 0, z: 0 },
    { x: 0.002, y: 0.002, z: 0.004 },
    { x: 0, y: 0, z: 0 }
  ];
  assert.ok(近(相机晃动均方根(三轴), 2 * Math.hypot(0.002, 0.002, 0.004)));
  assert.equal(相机晃动均方根([]), 0);
  assert.equal(相机晃动均方根([{ x: 1, y: 1, z: 1 }]), 0);
});

test('判据_上限取绝对上限与一点一五倍基线的较小者', () => {
  const 大基线 = 步行平稳判据(0.001, 0.01);
  assert.ok(近(大基线.上限, 步行平稳阈值.绝对上限));
  assert.equal(大基线.通过, true);
  const 小基线 = 步行平稳判据(0.001, 0.001);
  assert.ok(近(小基线.上限, 0.001 * 步行平稳阈值.基线倍数));
  assert.equal(小基线.通过, true);
  assert.equal(步行平稳判据(0.0012, 0.001).通过, false);
  assert.equal(步行平稳判据(0.004, 0.01).通过, true);
  assert.equal(步行平稳判据(0.0041, 0.01).通过, false);
});

test('判据_基线缺失非正或非有限时只认绝对上限', () => {
  for (const 基线 of [0, -1, Number.NaN, Infinity]) {
    const 判据 = 步行平稳判据(0.0039, 基线);
    assert.ok(近(判据.上限, 步行平稳阈值.绝对上限));
    assert.equal(判据.通过, true);
  }
  assert.ok(近(步行平稳判据(Number.NaN, 0.001).上限, 0.001 * 步行平稳阈值.基线倍数));
  assert.equal(步行平稳判据(Number.NaN, 0.001).通过, false);
});

test('判据_改造前的四米每秒基线取绝对上限作为验收线', () => {
  const 判据 = 步行平稳判据(实测基线二阶差分均方根, 实测基线二阶差分均方根);
  assert.equal(判据.上限, 步行平稳阈值.绝对上限);
  assert.ok(实测基线二阶差分均方根 > 步行平稳阈值.绝对上限);
});

test('判据_改造后的四米每秒均方根落到验收线内', () => {
  const 改造前 = 实测基线二阶差分均方根;
  const 改造后 = 相机晃动均方根(采步行轨迹(4));
  const 判据 = 步行平稳判据(改造后, 改造前);
  assert.equal(判据.通过, true, `改造后 ${改造后} 上限 ${判据.上限}`);
  assert.ok(改造后 <= 步行平稳阈值.绝对上限);
  assert.ok(改造后 < 改造前);
});

const 监听表 = new Map<string, number>();

globalThis.window = {
  innerWidth: 1920,
  innerHeight: 1080,
  addEventListener(类型: string) {
    监听表.set(类型, (监听表.get(类型) ?? 0) + 1);
  },
  removeEventListener() {}
} as unknown as Window & typeof globalThis;

globalThis.document = {
  body: { classList: { toggle() {}, add() {}, remove() {} } },
  hidden: false,
  pointerLockElement: null,
  addEventListener() {},
  removeEventListener() {}
} as unknown as Document;

const { 摄像机系统 } = await import('../../client/world/js/摄像机.js');
const THREE = await import('three/webgpu');

function 造步行相机(速度: number) {
  const 实体 = {
    type: 'person',
    position: new THREE.Vector3(0, 0, 0),
    heading: 0,
    speed: 速度,
    cameraTargetOffset: new THREE.Vector3(0, 1.55, 0),
    chaseDistance: 4.3,
    chaseHeight: 1.95
  };
  const 控制 = {
    activeMode: 'person',
    getActiveEntity: () => 实体,
    nearColliders: () => [],
    getGroundHeight: () => 0,
    reportCollision: () => {},
    setCollisionListener: () => {}
  };
  const 画布 = {
    style: {}, addEventListener() {}, removeEventListener() {},
    requestPointerLock() {}, hasPointerCapture: () => false, releasePointerCapture() {}, setPointerCapture() {}
  };
  const 相机 = new 摄像机系统(画布, 控制, { 取瞄准: () => false });
  return { 相机, 实体 };
}

type 时钟口径 = '固定步长' | '真机抖动';

const 真机帧间隔中位秒 = 0.006;
const 真机帧间隔差均方根秒 = 0.001588;

function 采步行轨迹(速度: number, 帧数 = 3600, 预热帧 = 120, 时钟: 时钟口径 = '固定步长') {
  const { 相机, 实体 } = 造步行相机(速度);
  const 采样: { x: number; y: number; z: number }[] = [];
  let 种子 = 0x9e3779b9;
  const 随机 = () => {
    种子 = (种子 * 1664525 + 1013904223) >>> 0;
    return 种子 / 0x100000000;
  };
  const 抖动 = (均方根: number) => {
    const 和 = 随机() + 随机() + 随机() + 随机() - 2;
    return 和 * 均方根;
  };
  let 帧时间 = 0;
  for (let 帧 = 0; 帧 < 帧数 + 预热帧; 帧 += 1) {
    const dt = 时钟 === '固定步长' ? 1 / 60 : Math.max(1 / 240, 真机帧间隔中位秒 + 抖动(真机帧间隔差均方根秒));
    帧时间 += dt;
    实体.position.z += 速度 * dt;
    相机.update(dt, 帧时间);
    if (帧 >= 预热帧) 采样.push({ x: 相机.camera.position.x, y: 相机.camera.position.y, z: 相机.camera.position.z });
  }
  return 采样;
}

test('步行平稳_静止站立六十秒的相机二阶差分均方根在判据内', () => {
  const 均方根 = 相机晃动均方根(采步行轨迹(0));
  const 判据 = 步行平稳判据(均方根, 实测基线二阶差分均方根);
  assert.ok(均方根 <= 判据.上限, `静止均方根 ${均方根} 上限 ${判据.上限}`);
});

test('步行平稳_四米每秒直行六十秒的相机二阶差分均方根在判据内', () => {
  const 均方根 = 相机晃动均方根(采步行轨迹(4));
  const 判据 = 步行平稳判据(均方根, 实测基线二阶差分均方根);
  assert.ok(判据.通过, `直行均方根 ${均方根} 上限 ${判据.上限}`);
});

test('步行平稳_匀速步行六十秒的相机二阶差分均方根在判据内', () => {
  const 均方根 = 相机晃动均方根(采步行轨迹(2.2));
  const 判据 = 步行平稳判据(均方根, 实测基线二阶差分均方根);
  assert.ok(判据.通过, `步行均方根 ${均方根} 上限 ${判据.上限}`);
});

test('步行平稳_三种速度下相机二阶差分都远低于绝对上限', () => {
  for (const 速度 of [0, 2.2, 4]) {
    const 均方根 = 相机晃动均方根(采步行轨迹(速度));
    assert.ok(均方根 < 步行平稳阈值.绝对上限, `速度 ${速度} 均方根 ${均方根}`);
  }
});


test('绝对口径_固定步长六十赫兹四米每秒的二阶差分均方根不高于一乘十的负四次方', () => {
  for (const 速度 of [0, 2.2, 4]) {
    const 均方根 = 相机晃动均方根(采步行轨迹(速度, 3600, 120, '固定步长'));
    const 判据 = 固定步长判据(均方根);
    assert.ok(判据.通过, `速度 ${速度} 定步长均方根 ${均方根} 上限 ${判据.上限}`);
  }
});

test('抖动地板_按实测帧间隔统计算出真机绝对口径为何不可用', () => {
  const 地板 = 抖动地板(真机帧间隔中位秒, 真机帧间隔差均方根秒, 4);
  assert.ok(Math.abs(地板 - 0.006352) < 1e-5, `地板 ${地板}`);
  assert.ok(地板 > 步行平稳阈值.固定步长上限 * 10, '真机抖动地板必须远高于定步长上限');
  const 真机实测 = 相机晃动均方根(采步行轨迹(4, 3600, 120, '真机抖动'));
  assert.ok(真机实测 > 步行平稳阈值.固定步长上限 * 10, `真机口径实测 ${真机实测} 应被抖动主导`);
  assert.ok(真机实测 > 地板 * 0.5 && 真机实测 < 地板 * 1.5, `真机口径实测 ${真机实测} 应落在地板 ${地板} 附近`);
});

test('相对口径_真机 rAF 复测不劣于改前基线', (t) => {
  const 基线路径 = resolve('开发文档/第三次进一步开发/XHGC-三轮整改/artifacts/C3/基线B.json');
  const 复测路径 = resolve('开发文档/第三次进一步开发/XHGC-三轮整改/artifacts/C3/步行平稳-复测.json');
  if (!existsSync(基线路径) || !existsSync(复测路径)) {
    t.skip('真机取证产物不在，跳过相对口径');
    return;
  }
  const 基线 = JSON.parse(readFileSync(基线路径, 'utf8')) as { 基线B: number };
  const 复测 = JSON.parse(readFileSync(复测路径, 'utf8')) as { 复测: { 基线B: number } };
  const 判据 = 相对口径判据(复测.复测.基线B, 基线.基线B);
  assert.ok(判据.通过, `真机复测 ${判据.实测} 上限 ${判据.上限}（改前基线 ${基线.基线B}）`);
});

test('双口径_两条都过才算过且任一不达标即失败', () => {
  const 过 = 步行平稳双口径判定(2.3e-7, 0.0061571, 0.006341218);
  assert.equal(过.通过, true);
  assert.equal(过.固定步长.通过, true);
  assert.equal(过.相对.通过, true);
  const 定步长超标 = 步行平稳双口径判定(2e-4, 0.0061571, 0.006341218);
  assert.equal(定步长超标.通过, false);
  assert.equal(定步长超标.相对.通过, true);
  const 真机劣化 = 步行平稳双口径判定(2.3e-7, 0.0064, 0.006341218);
  assert.equal(真机劣化.通过, false);
  assert.equal(真机劣化.固定步长.通过, true);
  const 无基线 = 步行平稳双口径判定(2.3e-7, 0.0001, 0);
  assert.equal(无基线.相对.通过, false, '没有基线不能自动放行');
});

test('步行平稳_相机跟随插值网格位置且滞后均值小于零点一米', () => {
  const { 相机, 实体 } = 造步行相机(2.2);
  const 网格位置 = new THREE.Vector3(0, 0, 0);
  (实体 as unknown as Record<string, unknown>).mesh = { position: 网格位置, rotation: { x: 0, y: 0, z: 0, order: 'YXZ' } };
  const 步 = 1 / 60;
  const 帧 = 1 / 165;
  let 模拟z = 0;
  let 前z = 0;
  let 累加 = 0;
  let 滞后和 = 0;
  let 次数 = 0;
  let 最大滞后 = 0;
  for (let i = 0; i < 165 * 12; i += 1) {
    累加 += 帧;
    while (累加 >= 步) {
      前z = 模拟z;
      模拟z += 2.2 * 步;
      累加 -= 步;
    }
    实体.position.z = 模拟z;
    网格位置.z = 前z + (模拟z - 前z) * (累加 / 步);
    相机.update(帧, i * 帧);
    if (i > 165 * 3) {
      const 滞后 = Math.abs(相机.currentPos.z - (网格位置.z - 4.3));
      滞后和 += 滞后;
      最大滞后 = Math.max(最大滞后, 滞后);
      次数 += 1;
    }
  }
  const 均值 = 滞后和 / 次数;
  assert.ok(均值 < 0.1, `相机相对网格滞后均值 ${均值} 最大 ${最大滞后}`);
});
