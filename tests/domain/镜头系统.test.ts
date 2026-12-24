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

const { 摄像机系统 } = await import('../../client/world/js/摄像机.js');
const 视角参数 = await import('../../shared/domain/视角参数.js');
const THREE = await import('three/webgpu');
const 意图 = await import('../../client/input/意图.js');
const 输入参数 = await import('../../client/input/输入参数.js');
const 移动朝向 = await import('../../client/world/js/移动朝向.js');
const { 取地标 } = await import('../../shared/domain/世界骨架.js');

type 墙 = { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number };

function 归一化角测试(角: number) {
  return Math.atan2(Math.sin(角), Math.cos(角));
}

function 造相机(选项: { 墙?: 墙 | null; 取瞄准?: () => boolean; 地面?: (x: number, z: number) => number; 回中启用?: boolean; 镜头设置?: Record<string, number>; 类型?: string; 位置?: [number, number, number]; 追尾高?: number; 目标高?: number } = {}) {
  const 实体 = {
    type: 选项.类型 ?? 'person',
    position: new THREE.Vector3(...(选项.位置 ?? [0, 0, 0])),
    heading: 0,
    speed: 0,
    cameraTargetOffset: new THREE.Vector3(0, 选项.目标高 ?? 1.55, 0),
    chaseDistance: 4.3,
    chaseHeight: 选项.追尾高 ?? 1.95,
    mesh: { rotation: { x: 0, y: 0, z: 0, order: 'YXZ' } },
    车辆遥测: null as Record<string, number> | null
  };
  const 状态 = { 墙: 选项.墙 ?? null, 瞄准: 选项.取瞄准 ?? (() => false) };
  const 控制 = {
    activeMode: 'person',
    getActiveEntity: () => 实体,
    nearColliders: () => (状态.墙 ? [状态.墙] : []),
    getGroundHeight: (x: number, z: number) => (选项.地面 ? 选项.地面(x, z) : 0),
    reportCollision: () => {},
    setCollisionListener: () => {}
  };
  const 画布 = { style: {}, addEventListener() {}, removeEventListener() {}, requestPointerLock() {}, hasPointerCapture: () => false, releasePointerCapture() {}, setPointerCapture() {} };
  const 相机 = new 摄像机系统(画布, 控制, { 取瞄准: () => 状态.瞄准(), 回中启用: 选项.回中启用, 镜头设置: 选项.镜头设置 });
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

test('集成_开启回中后静止一段时间视角缓慢回中', () => {
  const 甲 = 造相机({ 回中启用: true });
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

test('集成_按住右转键每帧均匀右转且左转键镜像', () => {
  const 甲 = 造相机();
  甲.跑(30);
  const 初 = 甲.相机.取视角偏航();
  const 初朝向 = 甲.实体.heading;
  意图.设(意图.输入源.键盘, '右转', 1);
  甲.跑(30);
  const 半 = 甲.相机.取视角偏航();
  const 半朝向 = 甲.实体.heading;
  甲.跑(30);
  const 满 = 甲.相机.取视角偏航();
  assert.ok(Math.abs((半 - 初) - 视角参数.视角键位偏航速率 * 0.5) < 0.05, `半秒转角 ${半 - 初}`);
  assert.ok(Math.abs((满 - 半) - 视角参数.视角键位偏航速率 * 0.5) < 0.05, `后一秒转角 ${满 - 半}`);
  assert.ok(Math.abs((半朝向 - 初朝向) - (半 - 初)) < 1e-9, `角色朝向必须与相机偏航同步右转，朝向 ${半朝向 - 初朝向} 偏航 ${半 - 初}`);
  assert.ok(Math.abs((甲.实体.heading - 半朝向) - (满 - 半)) < 1e-9, `后半秒朝向增量 ${甲.实体.heading - 半朝向} 不等于偏航增量 ${满 - 半}`);
  assert.ok(甲.实体.heading > 初朝向, '右转必须真的转动角色朝向');
  意图.清动作(意图.输入源.键盘, '右转');
  const 丙 = 造相机();
  丙.跑(30);
  const 右起 = 丙.相机.取视角偏航();
  const 右起朝向 = 丙.实体.heading;
  意图.设(意图.输入源.键盘, '左转', 1);
  丙.跑(30);
  assert.ok(Math.abs((丙.相机.取视角偏航() - 右起) + 视角参数.视角键位偏航速率 * 0.5) < 0.05, `左转半秒 ${丙.相机.取视角偏航() - 右起}`);
  assert.ok(Math.abs((丙.实体.heading - 右起朝向) - (丙.相机.取视角偏航() - 右起)) < 1e-9, `角色朝向必须与相机偏航同步左转，朝向 ${丙.实体.heading - 右起朝向} 偏航 ${丙.相机.取视角偏航() - 右起}`);
  assert.ok(丙.实体.heading < 右起朝向, '左转必须反向转动角色朝向');
  意图.重置();
});

test('集成_俯仰到底时追尾相机注视脚下', () => {
  const 甲 = 造相机();
  甲.跑(30);
  甲.相机.orbitPitchOffset = 1;
  甲.跑(180);
  const 眼 = 甲.相机.currentPos;
  const 看 = 甲.相机.currentLookAt;
  const 长 = Math.hypot(看.x - 眼.x, 看.y - 眼.y, 看.z - 眼.z);
  assert.ok(眼.y > 甲.实体.position.y + 3, `俯视时相机应抬高，实际 ${眼.y}`);
  assert.ok(看.y < 甲.实体.position.y, `俯视时注视点应落到地面，实际 ${看.y}`);
  assert.ok((看.y - 眼.y) / 长 < -0.8, '视线向下');
});

test('集成_动作预设同样吃偏航与俯仰', () => {
  const 甲 = 造相机();
  甲.相机.setCameraPreset('action', true);
  意图.设(意图.输入源.键盘, '右转', 1);
  甲.跑(60);
  意图.清动作(意图.输入源.键盘, '右转');
  甲.相机.orbitPitchOffset = 0.8;
  甲.跑(120);
  const 眼 = 甲.相机.currentPos;
  const 看 = 甲.相机.currentLookAt;
  const 长 = Math.hypot(看.x - 眼.x, 看.y - 眼.y, 看.z - 眼.z);
  assert.ok(Math.abs(甲.相机.取视角偏航() - 视角参数.视角键位偏航速率) < 0.05, `Q 一秒后偏航 ${甲.相机.取视角偏航()}`);
  const 视线方位 = Math.atan2(看.x - 甲.实体.position.x, 看.z - 甲.实体.position.z);
  const 期望 = 归一化角测试(甲.相机.取视角偏航());
  assert.ok(Math.abs(Math.atan2(Math.sin(视线方位 - 期望), Math.cos(视线方位 - 期望))) < 1e-6, `动作预设视线方位 ${视线方位} 期望 ${期望}`);
  assert.ok(眼.y > 甲.实体.position.y + 1.5, `俯仰抬高相机 ${眼.y}`);
  assert.ok((看.y - 眼.y) / 长 < -0.6, '动作预设视线向下');
});

test('集成_回中默认关闭时静止也不回中', () => {
  const 甲 = 造相机();
  assert.equal(甲.相机.回中启用, false);
  甲.相机.orbitYawOffset = 0.5;
  甲.相机.orbitPitchOffset = 0.45;
  甲.相机.userOrbitTimer = 0;
  甲.跑(600);
  assert.ok(Math.abs(甲.相机.orbitYawOffset - 0.5) < 1e-6, `默认不应回中，偏航 ${甲.相机.orbitYawOffset}`);
  assert.ok(Math.abs(甲.相机.orbitPitchOffset - 0.45) < 1e-6, `默认不应回中，俯仰 ${甲.相机.orbitPitchOffset}`);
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
  意图.设(意图.输入源.键盘, '前进', 1);
  assert.equal(甲.相机.跟随镜头可用(甲.实体), false, '载具由刚性跟随负责，不吃角色跟随镜头');
  意图.重置();
});

test('集成_无移动输入时人物朝向变化不带动相机偏航', () => {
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

function 按前进(开: boolean) {
  意图.设(意图.输入源.键盘, '前进', 开 ? 1 : 0);
}

test('集成_有移动输入时相机按参数速率跟到角色背后', () => {
  const 甲 = 造相机();
  按前进(true);
  甲.实体.speed = 4;
  甲.实体.heading = 0.2;
  甲.相机.相机偏航 = 0;
  甲.跑(1);
  const 步长 = 输入参数.跟随镜头参数默认.转向速率 / 60;
  const 一帧内 = Math.abs(移动朝向.归一化角(甲.相机.取视角偏航() - 0));
  assert.ok(Math.abs(一帧内 - 步长) < 1e-6, `单帧转角 ${一帧内} 应为 ${步长}`);
  甲.跑(30);
  assert.ok(甲.相机.取视角偏航() > 0.15, `半秒后偏航 ${甲.相机.取视角偏航()}`);
  甲.跑(120);
  assert.ok(Math.abs(移动朝向.归一化角(甲.相机.取视角偏航() - 甲.实体.heading)) < 0.02, `跟到背后后偏航 ${甲.相机.取视角偏航()}`);
  assert.ok(甲.相机.取水平朝向() - 甲.实体.heading < 0.02);
  按前进(false);
});

test('集成_静止拖动或刚动过鼠标时相机不跟随', () => {
  意图.重置();
  const 静止 = 造相机();
  静止.实体.heading = Math.PI / 2;
  静止.相机.相机偏航 = 0;
  静止.跑(120);
  assert.ok(Math.abs(静止.相机.取视角偏航()) < 1e-9, `静止时偏航 ${静止.相机.取视角偏航()}`);

  const 拖动 = 造相机();
  按前进(true);
  拖动.实体.speed = 4;
  拖动.实体.heading = Math.PI / 2;
  拖动.相机.相机偏航 = 0;
  拖动.实体.heading = 0.35;
  拖动.相机.鼠标.已拖拽 = () => true;
  拖动.跑(120);
  assert.ok(Math.abs(拖动.相机.取视角偏航()) < 1e-9, `拖动时偏航 ${拖动.相机.取视角偏航()}`);
  拖动.相机.鼠标.已拖拽 = () => false;

  意图.视角累加(意图.输入源.键盘, 0.15, 0);
  拖动.跑(1);
  const 刚动 = 拖动.相机.取视角偏航();
  assert.ok(Math.abs(刚动 - 0.15) < 1e-9, `鼠标转角立即生效 ${刚动}`);
  拖动.跑(Math.round(输入参数.跟随镜头参数默认.让路秒 * 60) - 2);
  assert.ok(Math.abs(拖动.相机.取视角偏航() - 刚动) < 1e-9, `让路秒内不跟随 ${拖动.相机.取视角偏航()}`);
  拖动.跑(30);
  assert.ok(拖动.相机.取视角偏航() > 刚动 + 0.15, `让路之后开始跟随 ${拖动.相机.取视角偏航()}`);
  按前进(false);
});

test('集成_反向跑与横移不吃跟随镜头', () => {
  意图.重置();
  意图.设(意图.输入源.键盘, '后退', 1);
  const 乙 = 造相机();
  乙.实体.speed = 4;
  乙.实体.heading = Math.PI;
  乙.相机.相机偏航 = 0;
  乙.跑(240);
  assert.ok(Math.abs(乙.相机.取视角偏航()) < 1e-9, `反向跑偏航被拖 ${乙.相机.取视角偏航()}`);
  意图.重置();
  意图.设(意图.输入源.键盘, '左移', 1);
  const 丙 = 造相机();
  丙.实体.speed = 4;
  丙.实体.heading = -Math.PI / 2;
  丙.相机.相机偏航 = 0;
  丙.跑(240);
  assert.ok(Math.abs(丙.相机.取视角偏航()) < 1e-9, `横移偏航被拖 ${丙.相机.取视角偏航()}`);
  意图.重置();
});

test('集成_第一人称与载具不吃跟随镜头', () => {
  const 甲 = 造相机();
  按前进(true);
  甲.实体.speed = 4;
  甲.实体.heading = Math.PI / 2;
  甲.相机.setCameraPreset('pov');
  甲.相机.相机偏航 = 0;
  甲.跑(120);
  assert.ok(Math.abs(甲.相机.取视角偏航()) < 1e-9, `第一人称偏航 ${甲.相机.取视角偏航()}`);
  甲.相机.setCameraPreset('chase');

  const 乙 = 造相机();
  乙.实体.type = 'car';
  乙.实体.speed = 20;
  乙.实体.heading = Math.PI / 2;
  乙.相机.相机偏航 = 0;
  乙.相机.userOrbitTimer = 99;
  乙.跑(1);
  const 车偏航 = Math.abs(移动朝向.归一化角(乙.相机.取视角偏航()));
  assert.ok(车偏航 < 1e-9, `载具一帧内被跟随镜头推动 ${车偏航}`);
  按前进(false);
});

test('集成_移动方向取自相机偏航再反喂相机时航向不持续旋转', () => {
  const 甲 = 造相机();
  按前进(true);
  const 帧长 = 1 / 60;
  let 状态 = { 朝向: 0, 速度x: 0, 速度z: 0 };
  甲.实体.speed = 4;
  甲.相机.相机偏航 = 0;
  const 转前: number[] = [];
  const 转后: number[] = [];
  const 步 = (帧: number) => {
    const 推进 = 移动朝向.推进移动({
      dt: 帧长,
      速度: { x: 状态.速度x, z: 状态.速度z },
      朝向: 状态.朝向,
      输入: { 前进: 1, 后退: 0, 左移: 0, 右移: 0 },
      相机偏航: 甲.相机.取水平朝向(状态.朝向),
      速度上限: 4,
      加速度: 40,
      摩擦: 40,
      转身速率: 2.6
    });
    状态 = { 朝向: 推进.朝向, 速度x: 推进.速度x, 速度z: 推进.速度z };
    甲.实体.heading = 推进.朝向;
    甲.实体.speed = 4;
    甲.相机.update(帧长, 帧 / 60);
  };
  for (let 帧 = 0; 帧 < 120; 帧++) { 步(帧); 转前.push(状态.朝向); }
  意图.视角累加(意图.输入源.键盘, Math.PI / 2, 0);
  for (let 帧 = 120; 帧 < 420; 帧++) { 步(帧); 转后.push(状态.朝向); }
  按前进(false);
  const 摆动 = (表: number[]) => (Math.max(...表) - Math.min(...表)) * 180 / Math.PI;
  assert.ok(摆动(转前) < 1, `转前航向摆动 ${摆动(转前)} 度`);
  assert.ok(摆动(转后.slice(60)) < 2, `转后航向摆动 ${摆动(转后.slice(60))} 度`);
  const 末 = 状态.朝向;
  const 回拖 = Math.abs(移动朝向.归一化角(末 - Math.PI / 2));
  assert.ok(回拖 < 0.12, `末航向 ${末} 被回拖 ${回拖} 弧度`);
  assert.ok(Math.abs(移动朝向.归一化角(甲.相机.取视角偏航() - 末)) < 0.02, `相机未贴齐角色：${甲.相机.取视角偏航()} vs ${末}`);
  assert.ok(甲.相机.取视角偏航() > 0, '相机不应被反向拖回');
});

test('集成_按住前进并把相机转九十度后移动基准立即跟随镜头', () => {
  const 甲 = 造相机();
  按前进(true);
  甲.实体.speed = 4;
  甲.跑(30);
  assert.ok(Math.abs(甲.相机.取水平朝向()) < 1e-9);
  意图.视角累加(意图.输入源.键盘, Math.PI / 2, 0);
  甲.跑(1);
  assert.ok(Math.abs(甲.相机.取水平朝向() - Math.PI / 2) < 1e-9, `转镜头后基准 ${甲.相机.取水平朝向()}`);
  甲.实体.heading = Math.PI / 2;
  甲.跑(1);
  assert.ok(Math.abs(甲.相机.取水平朝向() - Math.PI / 2) < 1e-9, `角色转向后基准 ${甲.相机.取水平朝向()}`);
  按前进(false);
});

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

function 造载具(选项: { 遥测?: Record<string, number> | null; 镜头设置?: Record<string, number> } = {}) {
  const 甲 = 造相机({ 镜头设置: 选项.镜头设置 });
  甲.实体.type = 'car';
  甲.实体.speed = 0;
  甲.实体.chaseDistance = 5.5;
  甲.实体.chaseHeight = 2.12;
  if (选项.遥测) 甲.实体.车辆遥测 = 选项.遥测;
  return 甲;
}

function 遥测(值: Record<string, number>) {
  return { 速度: 0, 纵向加速度: 0, 侧向加速度: 0, 横摆角速度: 0, 漂移: 0, 翻覆倾向: 0, ...值 };
}

test('设置_相机高度抬高追尾机位但不改水平距离', () => {
  const 基准 = 造相机();
  基准.跑(120);
  const 基准高 = 基准.相机.currentPos.y - 基准.实体.position.y;
  const 基准距 = 基准.水平距离();
  const 抬高 = 造相机({ 镜头设置: { 相机高度: 1.5 } });
  抬高.跑(120);
  const 抬高值 = 抬高.相机.currentPos.y - 抬高.实体.position.y;
  assert.ok(抬高值 > 基准高 + 0.4, `相机高度未抬高：${基准高} → ${抬高值}`);
  assert.ok(Math.abs(抬高.水平距离() - 基准距) < 0.05, `水平距离被牵动：${基准距} → ${抬高.水平距离()}`);
  const 压低 = 造相机({ 镜头设置: { 相机高度: 0.7 } });
  压低.跑(120);
  assert.ok(压低.相机.currentPos.y - 压低.实体.position.y < 基准高 - 0.3, '相机高度未压低');
});

test('设置_跟随速度越高肩位切换收敛越快', () => {
  const 位移 = (倍率: number) => {
    const 甲 = 造相机({ 镜头设置: { 跟随速度: 倍率 } });
    甲.跑(120);
    const 起 = 甲.相机.currentPos.x;
    甲.相机.切换肩位();
    甲.跑(3);
    return 起 - 甲.相机.currentPos.x;
  };
  const 慢 = 位移(0.5);
  const 标准 = 位移(1);
  const 快 = 位移(2);
  assert.ok(慢 > 0 && 标准 > 慢 && 快 > 标准, `跟随速度未生效：${慢} / ${标准} / ${快}`);
});

test('设置_跟随延迟让相机在行进方向落后且可关闭', () => {
  const 跑直道 = (延迟: number) => {
    const 甲 = 造相机({ 镜头设置: { 跟随延迟: 延迟 } });
    甲.实体.speed = 20;
    甲.实体.chaseDistance = 4.3;
    for (let 帧 = 0; 帧 < 180; 帧++) {
      甲.实体.position.z += 20 / 60;
      甲.相机.update(1 / 60, 帧 / 60);
    }
    return 甲.相机.currentPos.z - 甲.实体.position.z;
  };
  const 无延迟 = 跑直道(0);
  const 有延迟 = 跑直道(0.15);
  assert.ok(有延迟 < 无延迟 - 1.5, `延迟未产生落后：${无延迟} → ${有延迟}`);
  const 微延迟 = 跑直道(0.05);
  assert.ok(微延迟 < 无延迟 && 微延迟 > 有延迟, `延迟不可调：${微延迟}`);
});

test('设置_抖动倍率为零完全不抖且两倍比一倍更大', () => {
  const 关 = 造相机({ 镜头设置: { 抖动倍率: 0 } });
  关.跑(30);
  const 静止 = 关.相机.camera.position.clone();
  关.相机.震动分级('碰撞', 1);
  关.跑(2);
  assert.equal(关.相机.震动参数, null);
  assert.ok(关.相机.camera.position.distanceTo(静止) < 1e-9, '抖动倍率 0 仍有位移');
  const 一 = 造相机();
  一.跑(30);
  const 一静 = 一.相机.camera.position.clone();
  一.相机.震动分级('碰撞', 1);
  一.跑(1);
  const 一倍 = 一.相机.camera.position.distanceTo(一静);
  const 二 = 造相机({ 镜头设置: { 抖动倍率: 2 } });
  二.跑(30);
  const 二静 = 二.相机.camera.position.clone();
  二.相机.震动分级('碰撞', 1);
  二.跑(1);
  const 二倍 = 二.相机.camera.position.distanceTo(二静);
  assert.ok(二倍 > 一倍 * 1.8, `抖动倍率未生效：${一倍} → ${二倍}`);
});

test('遮挡_静止时降频采样且墙出现后仍能压近', () => {
  const 甲 = 造相机();
  甲.跑(60);
  assert.ok(甲.相机.遮挡采样次数 + 甲.相机.遮挡跳过次数 === 60);
  assert.ok(甲.相机.遮挡采样次数 <= 14, `静止采样未降频：${甲.相机.遮挡采样次数}`);
  assert.ok(甲.相机.遮挡跳过次数 >= 46, `跳过帧数 ${甲.相机.遮挡跳过次数}`);
  const 降频前 = 甲.相机.遮挡采样次数;
  甲.状态.墙 = 身后墙;
  甲.跑(30);
  assert.ok(甲.相机.遮挡 > 0.5, `遮挡未压近：${甲.相机.遮挡}`);
  assert.ok(甲.相机.遮挡采样次数 - 降频前 > 6, `突变后未加密采样：${甲.相机.遮挡采样次数 - 降频前}`);
});

test('遮挡_移动时采样间隔比静止更密', () => {
  const 静止 = 造相机();
  静止.跑(120);
  const 移动 = 造相机();
  移动.实体.speed = 12;
  移动.跑(120);
  assert.ok(移动.相机.遮挡采样次数 > 静止.相机.遮挡采样次数, `移动 ${移动.相机.遮挡采样次数} 静止 ${静止.相机.遮挡采样次数}`);
});

test('险情_翻覆后偏航不再被车头拖动', () => {
  const 甲 = 造载具({ 遥测: 遥测({ 速度: 18 }) });
  甲.实体.heading = 0;
  甲.跑(90);
  assert.ok(甲.相机.翻覆进度 < 0.01);
  const 平高 = 甲.相机.currentPos.y - 甲.实体.position.y;
  甲.实体.mesh.rotation.z = 1.3;
  甲.跑(60);
  assert.ok(甲.相机.翻覆进度 > 0.8, `翻覆进度 ${甲.相机.翻覆进度}`);
  const 锁定偏航 = 甲.相机.取视角偏航();
  甲.跑(60);
  const 翻覆高 = 甲.相机.currentPos.y - 甲.实体.position.y;
  assert.ok(翻覆高 > 平高 + 0.2, `翻覆后相机未抬高 ${平高} → ${翻覆高}`);
  for (let 帧 = 0; 帧 < 60; 帧++) {
    甲.实体.heading += 0.02;
    甲.相机.update(1 / 60, 帧 / 60);
  }
  assert.ok(Math.abs(归一化角测试(甲.相机.取视角偏航() - 锁定偏航)) < 1e-6, `翻覆后偏航被拖 ${甲.相机.取视角偏航() - 锁定偏航}`);
  甲.实体.mesh.rotation.z = 0;
  甲.跑(150);
  assert.ok(甲.相机.翻覆进度 < 0.01, `翻覆进度未回落 ${甲.相机.翻覆进度}`);
  const 复位偏航 = 甲.相机.取视角偏航();
  for (let 帧 = 0; 帧 < 60; 帧++) {
    甲.实体.heading += 0.02;
    甲.相机.update(1 / 60, 帧 / 60);
  }
  assert.ok(Math.abs(归一化角测试(甲.相机.取视角偏航() - 复位偏航)) > 0.5, '扶正后偏航未重新跟随车头');
});

test('险情_扶正后限时回正且起步瞬间偏航角速度不超过二十度每秒', () => {
  const 甲 = 造载具({ 遥测: 遥测({ 速度: 0 }) });
  甲.跑(60);
  甲.实体.mesh.rotation.z = 1.3;
  甲.跑(90);
  assert.ok(甲.相机.翻覆进度 > 0.9, `翻覆进度 ${甲.相机.翻覆进度}`);
  甲.实体.heading = 1.62;
  甲.跑(60);
  const 翻覆夹角 = Math.abs(归一化角测试(甲.相机.取视角偏航() - 甲.实体.heading));
  assert.ok(翻覆夹角 > 1.0, `翻覆期间偏航应锁在旧朝向：夹角 ${翻覆夹角}`);

  甲.实体.mesh.rotation.z = 0;
  let 上 = 甲.相机.取视角偏航();
  let 回正峰值 = 0;
  for (let 帧 = 0; 帧 < 90; 帧++) {
    甲.相机.update(1 / 60, 帧 / 60);
    const 今 = 甲.相机.取视角偏航();
    回正峰值 = Math.max(回正峰值, Math.abs(归一化角测试(今 - 上)) * 60);
    上 = 今;
  }
  const 残余 = Math.abs(归一化角测试(甲.相机.取视角偏航() - 甲.实体.heading));
  assert.ok(残余 <= 0.09, `扶正后 1.5 s 内夹角应收进 5°：残余 ${(残余 * 180) / Math.PI}°`);
  assert.ok(回正峰值 <= 240, `回正角速度应受上限约束：${回正峰值}°/s`);

  甲.实体.speed = 20;
  甲.实体.车辆遥测 = 遥测({ 速度: 20 });
  let 前 = 甲.相机.取视角偏航();
  let 起步峰值 = 0;
  for (let 帧 = 0; 帧 < 45; 帧++) {
    甲.实体.position.z += 20 / 60;
    甲.相机.update(1 / 60, 帧 / 60);
    const 今 = 甲.相机.取视角偏航();
    起步峰值 = Math.max(起步峰值, Math.abs(归一化角测试(今 - 前)) * 60);
    前 = 今;
  }
  assert.ok(起步峰值 <= 20, `起步瞬间偏航角速度应不超过 20°/s：${起步峰值}°/s`);
});

test('前瞻_速度越高注视越远且静止等于基础前瞻', () => {
  const 静止 = 造相机();
  静止.跑(90);
  assert.ok(Math.abs(静止.相机.前瞻偏移 - 视角参数.视角注视前瞻) < 0.05, `静止前瞻 ${静止.相机.前瞻偏移}`);
  const 快 = 造相机();
  快.实体.speed = 28;
  快.跑(150);
  assert.ok(快.相机.前瞻偏移 > 静止.相机.前瞻偏移 + 3, `高速前瞻 ${快.相机.前瞻偏移}`);
  assert.ok(快.相机.前瞻偏移 <= 12 + 1e-9);
  const 注视距离 = Math.hypot(快.相机.currentLookAt.x - 快.实体.position.x, 快.相机.currentLookAt.z - 快.实体.position.z);
  assert.ok(注视距离 > 5.2, `注视点未前移 ${注视距离}`);
});

test('前瞻_载具转弯时注视点向弯内横移且人物不吃转弯前瞻', () => {
  const 右转 = 造载具({ 遥测: 遥测({ 速度: 20, 横摆角速度: 1 }) });
  右转.跑(150);
  assert.ok(右转.相机.currentLookAt.x - 右转.实体.position.x > 0.3, `右转注视未右移 ${右转.相机.currentLookAt.x - 右转.实体.position.x}`);
  const 左转 = 造载具({ 遥测: 遥测({ 速度: 20, 横摆角速度: -1 }) });
  左转.跑(150);
  assert.ok(左转.相机.currentLookAt.x - 左转.实体.position.x < -0.3, '左转注视未左移');
  const 人物 = 造相机();
  人物.实体.speed = 20;
  人物.跑(150);
  assert.ok(Math.abs(人物.相机.currentLookAt.x - 人物.实体.position.x) < 1e-6, '人物不应当吃转弯前瞻');
});

test('速度感_视野取车辆遥测速度而不是实体标量速度', () => {
  const 甲 = 造载具({ 遥测: 遥测({ 速度: 26 }) });
  甲.实体.speed = 0;
  甲.跑(180);
  assert.ok(甲.相机.camera.fov > 60, `遥测速度未驱动视野：${甲.相机.camera.fov}`);
  const 乙 = 造载具({ 遥测: 遥测({ 速度: 0 }) });
  乙.实体.speed = 26;
  乙.跑(180);
  assert.ok(乙.相机.camera.fov < 57, `标量速度不该再驱动视野：${乙.相机.camera.fov}`);
});

test('视野_变化逐帧连续且稳定后不再重建投影', () => {
  const 甲 = 造相机();
  甲.跑(60);
  let 上一 = 甲.相机.camera.fov;
  let 最大跳变 = 0;
  for (let 帧 = 0; 帧 < 60; 帧++) {
    甲.实体.speed = Math.min(30, (帧 + 1) * 0.6);
    甲.相机.update(1 / 60, 帧 / 60);
    最大跳变 = Math.max(最大跳变, Math.abs(甲.相机.camera.fov - 上一));
    上一 = 甲.相机.camera.fov;
  }
  assert.ok(最大跳变 < 0.6, `单帧视野跳变 ${最大跳变}`);
  甲.实体.speed = 30;
  甲.跑(240);
  const 稳定前 = 甲.相机.视野重建次数;
  甲.跑(120);
  assert.equal(甲.相机.视野重建次数, 稳定前, `稳定后仍在重建投影：${甲.相机.视野重建次数 - 稳定前}`);
  assert.ok(Math.abs(甲.相机.camera.fov - 64) < 0.6, `高速视野 ${甲.相机.camera.fov}`);
});

test('集成_相机跟随插值后的网格位置而非模拟位置', () => {
  const { 相机, 实体, 跑 } = 造相机();
  const 网格位置 = new THREE.Vector3(0, 0, 0);
  (实体.mesh as unknown as { position: typeof 网格位置 }).position = 网格位置;
  跑(120);
  assert.equal(相机.取跟随位置(实体), 网格位置);
  实体.position.z = 2;
  网格位置.z = 0.5;
  跑(180);
  const 距网格 = Math.hypot(相机.currentPos.x - 网格位置.x, 相机.currentPos.z - 网格位置.z);
  const 距模拟 = Math.hypot(相机.currentPos.x - 实体.position.x, 相机.currentPos.z - 实体.position.z);
  assert.ok(距网格 < 距模拟, `相机应跟随网格位置：距网格 ${距网格} 距模拟 ${距模拟}`);
  assert.ok(Math.abs(距网格 - 4.3) < 0.35, `相机与网格水平距离应接近追尾距离：${距网格}`);
  const 无网格 = { ...实体, mesh: { rotation: 实体.mesh.rotation } };
  assert.equal(相机.取跟随位置(无网格), 无网格.position);
});

test('镜头_近远裁剪面收紧到 0.5 与 20000', () => {
  const { 相机 } = 造相机();
  assert.equal(相机.camera.near, 0.5);
  assert.equal(相机.camera.far, 20000);
});

test('镜头_POV车眼高取座位锚点', async () => {
  const { 概念车锚点 } = await import('../../shared/domain/载具锚点.js');
  const { 相机, 跑 } = 造相机({ 类型: 'car' });
  相机.setCameraPreset('pov');
  跑(2);
  const 眼 = 相机.camera.position;
  assert.ok(Math.abs(眼.x - 概念车锚点.座位.侧移米) < 0.02, `POV 侧移 ${眼.x}`);
  assert.ok(Math.abs(眼.y - (概念车锚点.座位.骨盆高米 + 0.62)) < 0.02, `POV 眼高 ${眼.y}`);
  assert.ok(Math.abs(眼.z - (概念车锚点.座位.前后米 + 0.08)) < 0.02, `POV 前后 ${眼.z}`);
});

test('镜头_身后车辆遮挡会拉近且离开后缓回', () => {
  const 全局 = globalThis as unknown as Record<string, unknown>;
  const 原世界 = 全局.__leonidaWorld;
  const 原玩家 = 全局.__leonidaLatestPlayers;
  const 原自己 = 全局.__leonidaSelfId;
  try {
    全局.__leonidaWorld = { 快照: { entities: [], self: { vehicleId: null } } };
    const 甲 = 造相机({ 追尾高: 1.2, 目标高: 1.0 });
    甲.跑(60);
    const 开阔 = 甲.水平距离();
    全局.__leonidaWorld = { 快照: { entities: [{ id: 'v1', kind: 'vehicle', position: { x: 0, y: 0, z: -2.6 }, heading: 0 }], self: { vehicleId: null } } };
    甲.跑(60);
    const 遮挡后 = 甲.水平距离();
    assert.ok(遮挡后 < 开阔 - 0.6, `车辆遮挡没有拉近：${遮挡后} vs ${开阔}`);
    assert.ok(遮挡后 >= 1.19, `遮挡拉近越过最小距离：${遮挡后}`);
    全局.__leonidaWorld = { 快照: { entities: [], self: { vehicleId: null } } };
    甲.跑(6);
    const 六帧后 = 甲.水平距离();
    assert.ok(六帧后 > 遮挡后, '离开车辆遮挡后应缓回');
    assert.ok(六帧后 < 遮挡后 + 4.3 * 0.5, '离开车辆遮挡后不得瞬间弹开');
  } finally {
    全局.__leonidaWorld = 原世界;
    全局.__leonidaLatestPlayers = 原玩家;
    全局.__leonidaSelfId = 原自己;
  }
});

test('镜头_自己车与附近角色遮挡纳入且排除自己', () => {
  const 全局 = globalThis as unknown as Record<string, unknown>;
  const 原世界 = 全局.__leonidaWorld;
  const 原玩家 = 全局.__leonidaLatestPlayers;
  const 原自己 = 全局.__leonidaSelfId;
  try {
    全局.__leonidaWorld = { 快照: { entities: [{ id: 'v1', kind: 'vehicle', position: { x: 0, y: 0, z: -2.6 }, heading: 0 }], self: { vehicleId: 'v1' } } };
    const 自己车 = 造相机({ 追尾高: 1.2, 目标高: 1.0 });
    自己车.跑(60);
    assert.ok(自己车.水平距离() > 4.0, `自己车不应遮挡自己：${自己车.水平距离()}`);
    全局.__leonidaWorld = { 快照: { entities: [], self: { vehicleId: null } } };
    全局.__leonidaSelfId = 'me';
    全局.__leonidaLatestPlayers = [{ id: 'other', position: { x: 0, y: 0, z: -2.6 } }];
    const 别人 = 造相机({ 追尾高: 1.2, 目标高: 1.0 });
    别人.跑(60);
    assert.ok(别人.水平距离() < 4.0 - 0.6, `附近角色应遮挡：${别人.水平距离()}`);
    全局.__leonidaLatestPlayers = [{ id: 'me', position: { x: 0, y: 0, z: -2.6 } }];
    const 自己 = 造相机({ 追尾高: 1.2, 目标高: 1.0 });
    自己.跑(60);
    assert.ok(自己.水平距离() > 4.0, `自己不应遮挡自己：${自己.水平距离()}`);
  } finally {
    全局.__leonidaWorld = 原世界;
    全局.__leonidaLatestPlayers = 原玩家;
    全局.__leonidaSelfId = 原自己;
  }
});

test('集成_演出预设落在新世界地标邻域而非旧纽约坐标', () => {
  const 场景: Array<[string, string]> = [['observatory', 'vice-marina'], ['beachPark', 'vice-beach'], ['waterfront', 'ocean-beach']];
  for (const [预设, 地标id] of 场景) {
    const 地标 = 取地标(地标id)!;
    const { 相机, 跑 } = 造相机();
    相机.setCameraPreset(预设, true);
    跑(30);
    const 距 = Math.hypot(相机.currentPos.x - 地标.x, 相机.currentPos.z - 地标.z);
    assert.ok(距 < 400, `${预设} 机位距 ${地标id} ${距.toFixed(1)}m 应 <400m`);
    assert.ok(相机.activePresetId === 预设);
  }
  const { 相机, 跑 } = 造相机();
  相机.setCameraPreset('beachPark', true);
  跑(10);
  assert.equal(相机.currentPos.x >= -260 && 相机.currentPos.x <= -150 && 相机.currentPos.z >= 40 && 相机.currentPos.z <= 120, false, '不得再落回旧纽约草坪兜底矩形');
});
