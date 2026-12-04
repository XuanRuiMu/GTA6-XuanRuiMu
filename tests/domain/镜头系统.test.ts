import test from 'node:test';
import assert from 'node:assert/strict';

const 监听表 = new Map<string, number>();

globalThis.window = {
  innerWidth: 1280,
  innerHeight: 720,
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

const { CameraSystem } = await import('../../client/world/js/摄像机.js');
const THREE = await import('three/webgpu');

type 墙 = { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number };

function 造相机(选项: { 墙?: 墙 | null; 取瞄准?: () => boolean; 地面?: (x: number, z: number) => number } = {}) {
  const 实体 = {
    type: 'person',
    position: new THREE.Vector3(0, 0, 0),
    heading: 0,
    speed: 0,
    cameraTargetOffset: new THREE.Vector3(0, 1.55, 0),
    chaseDistance: 4.3,
    chaseHeight: 1.95
  };
  const 状态 = { 墙: 选项.墙 ?? null, 瞄准: 选项.取瞄准 ?? (() => false) };
  const 控制 = {
    getActiveEntity: () => 实体,
    nearColliders: () => (状态.墙 ? [状态.墙] : []),
    getGroundHeight: (x: number, z: number) => (选项.地面 ? 选项.地面(x, z) : 0),
    reportCollision: () => {},
    setCollisionListener: () => {}
  };
  const 画布 = { style: {}, addEventListener() {}, removeEventListener() {}, requestPointerLock() {}, hasPointerCapture: () => false, releasePointerCapture() {}, setPointerCapture() {} };
  const 相机 = new CameraSystem(画布, 控制, { 取瞄准: () => 状态.瞄准() });
  const 跑 = (帧数: number, dt = 1 / 60) => {
    for (let i = 0; i < 帧数; i++) 相机.update(dt, i * dt);
  };
  const 距离 = () => Math.hypot(
    相机.currentPos.x - 实体.position.x,
    相机.currentPos.y - (实体.position.y + 实体.cameraTargetOffset.y),
    相机.currentPos.z - 实体.position.z
  );
  const 水平距离 = () => Math.hypot(相机.currentPos.x - 实体.position.x, 相机.currentPos.z - 实体.position.z);
  return { 相机, 实体, 控制, 状态, 跑, 距离, 水平距离 };
}

const 身后墙: 墙 = { minX: -6, maxX: 6, minZ: -1.6, maxZ: -1.1, minY: 0, maxY: 8 };

test('集成_无遮挡时相机保持在追尾距离', () => {
  const { 相机, 跑, 水平距离 } = 造相机();
  跑(60);
  assert.ok(Math.abs(水平距离() - 4.3 * Math.cos(相机.orbitPitchOffset)) < 0.2);
});

test('集成_身后有墙时相机拉近且单帧不瞬移', () => {
  const 甲 = 造相机();
  甲.跑(60);
  const 开阔 = 甲.水平距离();
  甲.状态.墙 = 身后墙;
  甲.跑(1);
  const 一帧后 = 甲.水平距离();
  assert.ok(开阔 - 一帧后 < 1.2, `单帧拉近过多：${开阔 - 一帧后}`);
  甲.跑(60);
  assert.ok(甲.水平距离() < 开阔 - 0.6, `遮挡没有拉近：${甲.水平距离()}`);
});

test('集成_离开遮挡后缓回而不是立刻弹开', () => {
  const 甲 = 造相机({ 墙: 身后墙 });
  甲.跑(90);
  const 遮挡距离 = 甲.水平距离();
  甲.状态.墙 = null;
  甲.跑(6);
  const 六帧后 = 甲.水平距离();
  assert.ok(六帧后 > 遮挡距离);
  assert.ok(六帧后 < 遮挡距离 + 4.3 * 0.5);
});

test('集成_左右肩位切换让侧向偏移变号', () => {
  const 甲 = 造相机();
  甲.跑(30);
  const 右肩 = 甲.相机.currentPos.x;
  甲.相机.切换肩位();
  甲.跑(30);
  const 左肩 = 甲.相机.currentPos.x;
  assert.ok(右肩 > 0);
  assert.ok(左肩 < 0);
  assert.ok(Math.abs(Math.abs(右肩) - Math.abs(左肩)) < 0.05);
});

test('集成_瞄准视野收窄且过渡跨多帧', () => {
  const 瞄准状态 = { 值: false };
  const 甲 = 造相机({ 取瞄准: () => 瞄准状态.值 });
  甲.跑(30);
  const 基准 = 甲.相机.camera.fov;
  assert.ok(Math.abs(基准 - 56) < 0.2);
  瞄准状态.值 = true;
  甲.跑(1);
  const 一帧 = 甲.相机.camera.fov;
  assert.ok(基准 - 一帧 < 3, `单帧收窄过多：${基准 - 一帧}`);
  assert.ok(一帧 < 基准);
  甲.跑(40);
  assert.ok(Math.abs(甲.相机.camera.fov - (基准 - 11)) < 0.6, `最终视野 ${甲.相机.camera.fov}`);
});

test('集成_退出瞄准视野缓回基准', () => {
  const 瞄准状态 = { 值: true };
  const 甲 = 造相机({ 取瞄准: () => 瞄准状态.值 });
  甲.跑(60);
  const 收窄 = 甲.相机.camera.fov;
  瞄准状态.值 = false;
  甲.跑(1);
  assert.ok(甲.相机.camera.fov > 收窄);
  assert.ok(甲.相机.camera.fov < 56 - 1);
  甲.跑(60);
  assert.ok(Math.abs(甲.相机.camera.fov - 56) < 0.6);
});

test('集成_速度越快视野越宽', () => {
  const 慢 = 造相机();
  慢.跑(90);
  const 慢视野 = 慢.相机.camera.fov;
  慢.实体.speed = 20;
  慢.跑(120);
  assert.ok(慢.相机.camera.fov > 慢视野 + 3);
  assert.ok(慢.相机.camera.fov <= 56 + 8);
});

test('集成_震动位移会衰减归零', () => {
  const 甲 = 造相机();
  甲.跑(30);
  const 静止位置 = 甲.相机.camera.position.clone();
  甲.相机.震动分级('碰撞', 1);
  甲.跑(2);
  const 抖动中 = 甲.相机.camera.position.distanceTo(静止位置);
  assert.ok(抖动中 > 0);
  甲.跑(60);
  assert.ok(甲.相机.camera.position.distanceTo(静止位置) < 0.001);
  assert.equal(甲.相机.震动参数, null);
});

test('集成_震动分级越高位移越大但都收敛', () => {
  const 甲 = 造相机();
  甲.跑(30);
  const 位置 = 甲.相机.camera.position.clone();
  甲.相机.震动分级('开枪', 1);
  甲.跑(1);
  const 轻 = 甲.相机.camera.position.distanceTo(位置);
  甲.相机.震动参数 = null;
  甲.跑(30);
  甲.相机.震动分级('爆炸', 1);
  甲.跑(1);
  const 重 = 甲.相机.camera.position.distanceTo(位置);
  assert.ok(重 > 轻);
  甲.跑(120);
  assert.equal(甲.相机.震动参数, null);
});

test('集成_静止一段时间后视角缓慢回中', () => {
  const 甲 = 造相机();
  甲.相机.orbitYawOffset = 0.5;
  甲.相机.orbitPitchOffset = 0.45;
  甲.相机.userOrbitTimer = 0;
  甲.跑(60);
  assert.ok(Math.abs(甲.相机.orbitYawOffset - 0.5) < 1e-9);
  甲.跑(240);
  assert.ok(Math.abs(甲.相机.orbitYawOffset) < 0.06, `5 秒后偏航 ${甲.相机.orbitYawOffset}`);
  assert.ok(Math.abs(甲.相机.orbitPitchOffset - 0.09) < 0.05, `5 秒后俯仰 ${甲.相机.orbitPitchOffset}`);
  甲.跑(300);
  assert.ok(Math.abs(甲.相机.orbitYawOffset) < 0.005);
  assert.ok(Math.abs(甲.相机.orbitPitchOffset - 0.09) < 0.005);
});

test('集成_瞄准或指针锁定时不回中', () => {
  const 甲 = 造相机({ 取瞄准: () => true });
  甲.相机.orbitYawOffset = 0.5;
  甲.相机.userOrbitTimer = 0;
  甲.跑(240);
  assert.ok(Math.abs(甲.相机.orbitYawOffset - 0.5) < 1e-6);

  const 乙 = 造相机();
  乙.相机.orbitYawOffset = 0.5;
  乙.相机.userOrbitTimer = 0;
  乙.相机.pointerLocked = true;
  乙.跑(240);
  assert.ok(Math.abs(乙.相机.orbitYawOffset - 0.5) < 1e-6);
});

test('集成_上坡时相机高度跟得上且不穿地', () => {
  const 坡高 = (_x: number, z: number) => (z < -2 ? 4 : 0);
  const 甲 = 造相机({ 地面: 坡高 });
  甲.实体.position.z = 6;
  甲.跑(40);
  const 平地 = 甲.相机.currentPos.y;
  assert.ok(平地 < 4, `平地相机高度 ${平地}`);
  甲.实体.position.z = -8;
  甲.实体.position.y = 4;
  甲.跑(20);
  const 上坡 = 甲.相机.currentPos.y;
  assert.ok(上坡 > 平地 + 2, `上坡高度 ${上坡} 平地 ${平地}`);
  assert.ok(上坡 >= 4.55 - 1e-6);
  甲.跑(120);
  assert.ok(甲.相机.currentPos.y >= 4.55 - 1e-6);
});

test('集成_持续急转时相机滞后于车头方向', () => {
  const 甲 = 造相机();
  甲.实体.type = 'car';
  甲.实体.speed = 24;
  甲.跑(90);
  for (let i = 0; i < 30; i++) {
    甲.实体.heading += 2.2 / 60;
    甲.相机.update(1 / 60, i / 60);
  }
  assert.ok(甲.相机.转向率 > 1.2, `转向率 ${甲.相机.转向率}`);
  const 车后方向 = 甲.实体.heading + Math.PI;
  const 相机方位 = Math.atan2(甲.相机.currentPos.x - 甲.实体.position.x, 甲.相机.currentPos.z - 甲.实体.position.z);
  const 夹角 = Math.abs(Math.atan2(Math.sin(相机方位 - 车后方向), Math.cos(相机方位 - 车后方向)));
  assert.ok(夹角 > 0.001, '相机完全没有滞后');
  assert.ok(夹角 < 0.6, `滞后过大：${夹角}`);
});

test('集成_走路时人物朝向变化不带动相机偏航', () => {
  const 甲 = 造相机();
  甲.实体.speed = 4;
  甲.跑(60);
  const 前 = 甲.相机.取视角偏航();
  for (let i = 0; i < 120; i++) {
    甲.实体.heading += 2.6 / 60;
    甲.相机.update(1 / 60, i / 60);
  }
  assert.ok(Math.abs(甲.相机.取视角偏航() - 前) < 1e-9, `偏航 ${甲.相机.取视角偏航()}`);
  assert.ok(Math.abs(甲.相机.取水平朝向() - 前) < 1e-9);
});

const 意图 = await import('../../client/input/意图.js');
const 输入参数 = await import('../../client/input/输入参数.js');

function 滚轮(档数: number) {
  const 方向 = 档数 > 0 ? -1 : 1;
  for (let 次 = 0; 次 < Math.abs(档数); 次 += 1) {
    意图.视角累加(意图.输入源.键盘, 0, 0, 方向 * 输入参数.滚轮缩放步长);
  }
}

test('滚轮_向上拉近、向下拉远，且单帧不一步到位', () => {
  const 近 = 造相机();
  意图.重置();
  近.跑(60);
  const 基准 = 近.水平距离();
  滚轮(5);
  近.跑(1);
  const 一帧 = 近.水平距离();
  assert.ok(一帧 < 基准, `单帧应开始拉近：${基准} → ${一帧}`);
  assert.ok(基准 - 一帧 < 基准 * 0.3, `单帧拉近过多：${基准} → ${一帧}`);
  近.跑(90);
  const 近距 = 近.水平距离();
  assert.ok(Math.abs(近.相机.zoomMultiplier - 0.6) < 0.01, `倍率 ${近.相机.zoomMultiplier}`);
  assert.ok(Math.abs(近距 - 基准 * 0.6) < 0.12, `拉近后距离 ${近距}，基准 ${基准}`);

  const 远 = 造相机();
  意图.重置();
  远.跑(60);
  const 远基准 = 远.水平距离();
  滚轮(-5);
  远.跑(90);
  const 远距 = 远.水平距离();
  assert.ok(Math.abs(远.相机.zoomMultiplier - 1.4) < 0.01, `倍率 ${远.相机.zoomMultiplier}`);
  assert.ok(远距 > 远基准 * 1.25, `拉远后距离 ${远距}，基准 ${远基准}`);
  assert.ok(远距 < 远基准 * 1.6);
  意图.重置();
});

test('滚轮_距离夹在最小与最大之间', () => {
  const 甲 = 造相机();
  意图.重置();
  甲.跑(30);
  滚轮(40);
  甲.跑(120);
  assert.ok(Math.abs(甲.相机.zoomMultiplier - 输入参数.镜头距离范围.最小) < 1e-6);
  assert.equal(甲.相机.目标镜距倍率, 输入参数.镜头距离范围.最小);
  滚轮(-80);
  甲.跑(120);
  assert.ok(Math.abs(甲.相机.zoomMultiplier - 输入参数.镜头距离范围.最大) < 1e-6);
  滚轮(400);
  甲.跑(120);
  assert.equal(甲.相机.目标镜距倍率, 输入参数.镜头距离范围.最小);
  意图.重置();
});

test('滚轮_贴墙时在期望距离上继续拉近，离墙回到滚轮距离', () => {
  const 甲 = 造相机();
  意图.重置();
  甲.跑(60);
  滚轮(-5);
  甲.跑(90);
  const 期望距离 = 甲.水平距离();
  assert.ok(Math.abs(甲.相机.zoomMultiplier - 1.4) < 0.01);
  甲.状态.墙 = { minX: -6, maxX: 6, minZ: -3.0, maxZ: -2.6, minY: 0, maxY: 8 };
  甲.跑(90);
  const 贴墙 = 甲.水平距离();
  assert.ok(贴墙 < 期望距离 - 0.8, `贴墙没有拉近：期望 ${期望距离}，实际 ${贴墙}`);
  assert.ok(甲.相机.zoomMultiplier > 1.35, `遮挡不该改期望倍率：${甲.相机.zoomMultiplier}`);
  甲.状态.墙 = null;
  甲.跑(180);
  assert.ok(Math.abs(甲.水平距离() - 期望距离) < 0.15, `离墙后没回到滚轮距离：${甲.水平距离()}`);
  意图.重置();
});

test('滚轮_第一人称不吃滚轮缩放', () => {
  const 甲 = 造相机();
  意图.重置();
  甲.相机.setCameraPreset('pov');
  甲.跑(30);
  滚轮(5);
  甲.跑(30);
  assert.equal(甲.相机.目标镜距倍率, 输入参数.镜头距离默认倍率);
  assert.equal(甲.相机.zoomMultiplier, 输入参数.镜头距离默认倍率);
  甲.相机.setCameraPreset('chase', true);
  甲.跑(30);
  滚轮(5);
  甲.跑(90);
  assert.ok(甲.相机.zoomMultiplier < 0.95, `切回第三人称应能吃滚轮：${甲.相机.zoomMultiplier}`);
  意图.重置();
});
