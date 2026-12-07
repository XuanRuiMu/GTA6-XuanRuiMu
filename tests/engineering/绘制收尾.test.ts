import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import {
  主角合批参数,
  取主角部件,
  规划主角图集,
  转写图集坐标,
  规整主角几何,
  合并主角几何,
  主角部件分组,
  合批主角模型
} from '../../client/world/js/控制器.js';
import {
  人物实例化参数,
  近景人物批,
  取共享近景人物批,
  规范外部实例,
  写实例滚动,
  实例槽位
} from '../../client/world/js/人物实例化.js';
import { 随机事件呈现 } from '../../client/world/js/随机事件呈现.js';
import { 现场预算表 } from '../../client/world/js/随机事件呈现.js';

const 骨骼名 = ['Hips', 'Spine', 'Chest', 'Head', 'UpperArm_R', 'LowerArm_R', 'UpperLeg_R', 'LowerLeg_R'];

function 造骨架() {
  const 骨们 = 骨骼名.map((名) => {
    const 骨 = new THREE.Bone();
    骨.name = 名;
    return 骨;
  });
  骨们[0].add(骨们[1], 骨们[4]);
  骨们[1].add(骨们[2], 骨们[3]);
  骨们[4].add(骨们[5]);
  骨们[0].updateMatrixWorld(true);
  return new THREE.Skeleton(骨们);
}

function 造几何(偏移: number) {
  const 几何 = new THREE.BufferGeometry();
  const 位置 = new Float32Array([偏移, 0, 0, 偏移 + 1, 0, 0, 偏移, 1, 0]);
  const 法线 = new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]);
  const 骨索引 = new Float32Array([0, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0]);
  const 骨权重 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]);
  几何.setAttribute('position', new THREE.BufferAttribute(位置, 3));
  几何.setAttribute('normal', new THREE.BufferAttribute(法线, 3));
  几何.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1]), 2));
  几何.setAttribute('skinIndex', new THREE.BufferAttribute(骨索引, 4));
  几何.setAttribute('skinWeight', new THREE.BufferAttribute(骨权重, 4));
  几何.setIndex([0, 1, 2]);
  return 几何;
}

function 造贴图(宽: number, 高: number) {
  const 贴图 = new THREE.Texture();
  (贴图 as unknown as { image: { width: number; height: number } }).image = { width: 宽, height: 高 };
  贴图.colorSpace = THREE.SRGBColorSpace;
  return 贴图;
}

function 造主角模型(参数: { 网格数?: number; 材质数?: number } = {}) {
  const 根 = new THREE.Group();
  const 骨架 = 造骨架();
  根.add(骨架.bones[0]);
  const 网格数 = 参数.网格数 ?? 12;
  const 材质数 = 参数.材质数 ?? 4;
  const 贴图们 = Array.from({ length: 材质数 }, (_, 序) => 造贴图(序 % 2 === 0 ? 1024 : 512, 1024));
  const 材质们 = 贴图们.map((贴图, 序) => new THREE.MeshStandardMaterial({ name: `贴图材质${序}`, map: 贴图 }));
  const 纯色材质 = new THREE.MeshStandardMaterial({ name: '纯色材质', color: 0x000000 });
  for (let 序 = 0; 序 < 网格数; 序++) {
    const 用纯色 = 序 === 网格数 - 1;
    const 材质 = 用纯色 ? 纯色材质 : 材质们[序 % 材质们.length];
    const 网格 = new THREE.SkinnedMesh(造几何(序), 材质);
    网格.name = `主角部件${序}`;
    网格.bind(骨架, new THREE.Matrix4());
    根.add(网格);
  }
  const 武器材质 = new THREE.MeshStandardMaterial({ name: '7_-Weapon.01' });
  const 武器 = new THREE.SkinnedMesh(造几何(99), 武器材质);
  武器.name = 'weapon_mesh';
  武器.bind(骨架, new THREE.Matrix4());
  根.add(武器);
  return 根;
}

class 假画布 {
  width: number;
  height: number;
  constructor(宽: number, 高: number) {
    this.width = 宽;
    this.height = 高;
  }
  getContext() {
    return { drawImage() {}, imageSmoothingEnabled: true };
  }
}

function 装假画布<T>(执行: () => T): T {
  const 全局 = globalThis as unknown as { OffscreenCanvas?: unknown };
  const 原 = 全局.OffscreenCanvas;
  全局.OffscreenCanvas = 假画布;
  try {
    return 执行();
  } finally {
    全局.OffscreenCanvas = 原;
  }
}

function 数蒙皮(根: THREE.Object3D) {
  let 数 = 0;
  根.traverse((节点) => {
    if (!(节点 as THREE.SkinnedMesh).isSkinnedMesh) return;
    if (/weapon/i.test(节点.name)) return;
    数++;
  });
  return 数;
}

test('绘制收尾_主角部件剔除武器网格', () => {
  const 模型 = 造主角模型({ 网格数: 5, 材质数: 2 });
  const 件们 = 取主角部件(模型);
  assert.equal(件们.length, 5);
  assert.ok(件们.every((件) => !/weapon/i.test(件.网格.name)));
  assert.equal(取主角部件(null).length, 0);
  const { 贴图件, 纯色件 } = 主角部件分组(件们);
  assert.equal(贴图件.length, 4);
  assert.equal(纯色件.length, 1);
});

test('绘制收尾_主角图集按贴图数扩展且格位互不重叠', () => {
  const 项们 = [
    { 键: 'a', 宽: 1024, 高: 1024 },
    { 键: 'b', 宽: 512, 高: 1024 },
    { 键: 'a', 宽: 1024, 高: 1024 }
  ];
  const 规划 = 规划主角图集(项们);
  assert.equal(规划.格.size, 2);
  assert.equal(规划.列数, 2);
  assert.equal(规划.边长, 规划.格边 * 2);
  const 占位 = [...规划.格.values()].map((格) => `${格.x},${格.y},${格.宽},${格.高}`);
  assert.equal(new Set(占位).size, 占位.length);
  for (const 格 of 规划.格.values()) {
    assert.ok(格.x + 格.宽 <= 规划.边长);
    assert.ok(格.y + 格.高 <= 规划.边长);
    assert.ok(格.x >= 主角合批参数.图集留白 && 格.u0 > 0 && 格.v0 > 0);
  }
  const 大表 = 规划主角图集(Array.from({ length: 16 }, (_, 序) => ({ 键: `k${序}`, 宽: 1024, 高: 1024 })));
  assert.equal(大表.列数, 4);
  assert.ok(大表.边长 <= 8192);
});

test('绘制收尾_图集坐标把贴图矩形映射进格内', () => {
  const 规划 = 规划主角图集([{ 键: 'a', 宽: 512, 高: 256 }, { 键: 'b', 宽: 1024, 高: 1024 }]);
  const 格 = 规划.格.get('b');
  assert.ok(格);
  const uv = new THREE.BufferAttribute(new Float32Array([0, 0, 1, 1, 0.5, 0.5]), 2);
  const 结果 = 转写图集坐标(uv, 格);
  assert.ok(Math.abs(结果[0] - 格.u0) < 1e-9);
  assert.ok(Math.abs(结果[1] - 格.v0) < 1e-9);
  assert.ok(Math.abs(结果[2] - (格.u0 + 格.u宽)) < 1e-9);
  assert.ok(Math.abs(结果[3] - (格.v0 + 格.v高)) < 1e-9);
  assert.equal(转写图集坐标(null, 格).length, 0);
  assert.equal(转写图集坐标(uv, null).length, 6);
});

test('绘制收尾_图集化后主角合并为两批且骨骼可寻址', () => {
  const 模型 = 造主角模型({ 网格数: 18, 材质数: 6 });
  const 结果 = 装假画布(() => 合批主角模型(模型));
  assert.ok(结果);
  assert.ok(结果.批数 <= 2, `主角批数应不超过两批，实得 ${结果.批数}`);
  assert.equal(数蒙皮(模型), 结果.批数);
  assert.ok(结果.图集, '合并后必须使用图集贴图');
  assert.ok(结果.规划);
  assert.equal(结果.图集.image.width, 结果.规划.边长);
  for (const 名 of ['UpperArm_R', 'LowerArm_R', 'Hips']) {
    assert.ok(模型.getObjectByName(名), `合并后必须保留骨骼节点 ${名}`);
  }
  const 批网格 = 结果.网格们[0];
  assert.ok(批网格.skeleton.bones.some((骨) => 骨.name === 'UpperArm_R'));
  assert.equal(批网格.material.side, THREE.DoubleSide);
  assert.equal(批网格.material.metalness, 主角合批参数.默认金属度);
});

test('绘制收尾_无画布时按材质分组仍能合批', () => {
  const 原 = (globalThis as unknown as { OffscreenCanvas?: unknown }).OffscreenCanvas;
  (globalThis as unknown as { OffscreenCanvas?: unknown }).OffscreenCanvas = undefined;
  try {
    const 模型 = 造主角模型({ 网格数: 10, 材质数: 3 });
    const 结果 = 合批主角模型(模型);
    assert.ok(结果);
    assert.equal(结果.批数, 4);
    assert.equal(数蒙皮(模型), 结果.批数);
    assert.equal(结果.图集, null);
  } finally {
    (globalThis as unknown as { OffscreenCanvas?: unknown }).OffscreenCanvas = 原;
  }
});

test('绘制收尾_合并几何保留蒙皮属性与索引', () => {
  const 甲 = 规整主角几何(造几何(0), {});
  const 乙 = 规整主角几何(造几何(5), {});
  assert.ok(甲 && 乙);
  assert.equal(甲.getAttribute('position').count, 3);
  assert.ok(甲.getAttribute('skinIndex'));
  assert.ok(甲.getAttribute('skinWeight'));
  assert.equal(甲.getIndex()?.count, 3);
  const 合并 = 合并主角几何([甲, 乙]);
  assert.ok(合并);
  assert.equal(合并.getAttribute('position').count, 6);
  assert.equal(合并.getIndex()?.count, 6);
  assert.equal(合并.getAttribute('skinWeight').itemSize, 4);
  assert.equal(合并主角几何([]), null);
  const 顶点色 = 规整主角几何(造几何(0), { 顶点色: new THREE.Color(0x102030) });
  const 颜色 = 顶点色?.getAttribute('color');
  assert.ok(颜色);
  assert.ok(Math.abs(颜色.getX(0) - new THREE.Color(0x102030).r) < 1e-6);
});

test('绘制收尾_换装切换图集格后UV落在新格内', () => {
  const 规划 = 规划主角图集([
    { 键: '旧装', 宽: 1024, 高: 1024 },
    { 键: '新装', 宽: 1024, 高: 1024 }
  ]);
  const uv = new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1]), 2);
  const 旧 = 转写图集坐标(uv, 规划.格.get('旧装'));
  const 新 = 转写图集坐标(uv, 规划.格.get('新装'));
  assert.notEqual(旧[0], 新[0]);
  for (let i = 0; i < 新.length; i += 2) {
    assert.ok(新[i] >= 0 && 新[i] <= 1);
    assert.ok(新[i + 1] >= 0 && 新[i + 1] <= 1);
  }
  assert.ok(Math.abs(新[0] - 规划.格.get('新装')!.u0) < 1e-9);
});

test('绘制收尾_外部静态实例登记与按前缀释放', () => {
  const 场景 = new THREE.Scene();
  const 批 = new 近景人物批(场景);
  assert.equal(取共享近景人物批(场景), 批, '同一场景必须复用同一个近景人物批');
  assert.equal(批.外部实例数(), 0);
  assert.equal(批.登记外部静态('随机-1#0', { x: 3, y: 0.2, z: -4, 偏航: 0.5, 女性: false, 身高: 1.7 }), true);
  assert.equal(批.登记外部静态('随机-1#1', { x: 4, y: 0.2, z: -4, 偏航: 0.5, 女性: true }), true);
  assert.equal(批.登记外部静态('随机-2#0', { x: 8, y: 0.2, z: -4 }), true);
  assert.equal(批.外部实例数(), 3);
  assert.equal(批.注销外部静态('随机-2#0'), true);
  assert.equal(批.注销外部静态('随机-2#0'), false);
  assert.equal(批.登记外部静态('随机-1#2', { x: 5, z: -4 }), true);
  assert.equal(批.注销外部前缀('随机-1#'), 3);
  assert.equal(批.外部实例数(), 0);
});

test('绘制收尾_外部实例越界与非法输入被拒绝', () => {
  assert.equal(规范外部实例(null), null);
  assert.equal(规范外部实例({ x: 1 }), null);
  assert.equal(规范外部实例({ x: Number.NaN, z: 0 }), null);
  const 规范 = 规范外部实例({ x: 1, z: 2, 身高: 1.5, 滚动: 0.4 });
  assert.ok(规范);
  assert.equal(规范.缩放, 1.5 / 人物实例化参数.身高米);
  assert.equal(规范.偏航, 0);
  assert.equal(规范.滚动, 0.4);
  const 容量 = 2;
  const 步长 = 6;
  const 缓冲 = new Float32Array(容量 * 步长 * 4);
  assert.equal(写实例滚动(缓冲, 2, 容量, 步长, 0.5), false);
  assert.equal(写实例滚动(缓冲, -1, 容量, 步长, 0.5), false);
  assert.equal(写实例滚动(null, 0, 容量, 步长, 0.5), false);
  for (const 值 of 缓冲) assert.equal(值, 0);
  assert.equal(写实例滚动(缓冲, 1, 容量, 步长, Math.PI / 2), true);
  const 起 = 步长 * 4 + (步长 - 2) * 4;
  assert.ok(Math.abs(缓冲[起 + 6] - 1) < 1e-6);
  assert.ok(Math.abs(缓冲[起 + 7] - 1) < 1e-6);
  assert.equal(实例槽位(2, 容量), -1);
});

test('绘制收尾_事件场景每帧提交静态实例并在移除时释放', () => {
  const 场景 = new THREE.Scene();
  const 批 = new 近景人物批(场景);
  const 呈现 = new 随机事件呈现({ 场景, 取地面高度: () => 0.15 });
  const 项 = { id: '随机-追债', 类别: '街头抢劫', 城区: '市区', x: 40, z: 40, 生成时刻: 0, 到期时刻: 60000, 阶段: '进行中', 处置方式: null, 处置玩家: null };
  呈现.同步场景([项]);
  assert.equal(呈现.场景表.size, 1);
  const 组 = [...呈现.场景表.values()][0].组;
  assert.ok(Array.isArray(组.userData.人物位表));
  assert.ok(组.userData.人物位表.length >= 2);
  assert.equal(数蒙皮(组), 0, '事件人物不得再自带逐人网格');
  呈现.每帧(0.016, { x: 40, z: 40 });
  assert.ok(批.外部实例数() >= 2, '事件人物必须登记为外部静态实例');
  const 位 = 组.userData.人物位表[0];
  const 世界位 = 位.getWorldPosition(new THREE.Vector3());
  const 登记 = 批.男外?.get('随机-追债#0') ?? 批.女外?.get('随机-追债#0');
  assert.ok(登记);
  assert.ok(Math.abs(登记.x - 世界位.x) < 1e-6);
  assert.ok(Math.abs(登记.z - 世界位.z) < 1e-6);
  assert.ok(Math.abs(登记.y - 组.position.y) < 1e-6);
  呈现.同步场景([]);
  assert.equal(批.外部实例数(), 0);
  assert.equal(呈现.场景表.size, 0);
  呈现.销毁();
});

test('绘制收尾_绘制预算与静态实例容量覆盖事件现场', () => {
  assert.ok(主角合批参数.图集格边 > 0);
  assert.ok(主角合批参数.图集留白 > 0);
  assert.ok(主角合批参数.图集合并列数 >= 2);
  assert.ok(人物实例化参数.外部每角色容量 > 0);
  const 最大角色数 = Math.max(...Object.values(现场预算表).map((预算) => 预算.角色上限));
  assert.ok(人物实例化参数.外部每角色容量 >= 最大角色数 / 2, '外部容量必须覆盖事件现场男女两侧');
  assert.ok(主角合批参数.图集格边 * 主角合批参数.图集合并列数 <= 8192);
  const 模型 = 造主角模型({ 网格数: 18, 材质数: 6 });
  const 结果 = 装假画布(() => 合批主角模型(模型));
  assert.ok(结果);
  assert.ok(结果.批数 * 2 <= 6, '主角绘制预算（含阴影）不超过六次');
});
