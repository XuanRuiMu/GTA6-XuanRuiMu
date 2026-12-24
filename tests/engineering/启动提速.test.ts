import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { 预编译预算, 取预编译优先级, 取每帧编译数 } from '../../shared/domain/性能预算.js';
import { 排序编译任务, 清单键, 读取预编译清单, 写入预编译清单, 创建预编译调度 } from '../../client/world/js/预编译调度.js';
import { 合成矩阵, 布放树位, 布放参数 } from '../../client/world/js/街面细节布放.js';
import { 加载阶段表, 阶段序号, 阶段进度, 阶段文案, 缺文案键 } from '../../client/ui/加载阶段.js';
import { 处理叶簇图集像素 } from '../../shared/domain/树冠图谱.js';

const 造存储 = () => {
  const 表 = new Map();
  return { getItem: (键: string) => 表.get(键) ?? null, setItem: (键: string, 值: string) => { 表.set(键, 值); }, removeItem: (键: string) => { 表.delete(键); } };
};

const 造相机 = () => {
  const 相机 = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
  相机.position.set(0, 2, 0);
  相机.lookAt(0, 2, -10);
  相机.updateMatrixWorld(true);
  return 相机;
};

const 造场景 = (距离表: number[]) => {
  const 场景 = new THREE.Scene();
  const 侧表 = [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide];
  距离表.forEach((距离, 序) => {
    const 材质 = new THREE.MeshBasicNodeMaterial();
    材质.side = 侧表[序 % 侧表.length];
    材质.wireframe = 序 >= 侧表.length;
    const 网格 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
    网格.name = `块${序}`;
    网格.position.set(0, 0, -距离);
    场景.add(网格);
  });
  场景.updateMatrixWorld(true);
  return 场景;
};

test('预编译优先级_动态与近距与远距分级', () => {
  assert.equal(取预编译优先级({ 动态: true, 可见: false, 距离米: 5000 }), 0);
  assert.equal(取预编译优先级({ 动态: false, 可见: false, 距离米: 120 }), 1);
  assert.equal(取预编译优先级({ 动态: false, 可见: true, 距离米: 900 }), 2);
  assert.equal(取预编译优先级({ 动态: false, 可见: false, 距离米: 900 }), 3);
  assert.equal(取预编译优先级({ 动态: false, 可见: false, 距离米: Number.NaN }), 3);
  assert.equal(取预编译优先级({ 动态: false, 可见: false, 距离米: Number.POSITIVE_INFINITY }), 3);
});

test('预编译排序_优先级优先同级按距离', () => {
  const 排序 = 排序编译任务([
    { 键: '远', 优先级: 2, 距离米: 900 },
    { 键: '近', 优先级: 2, 距离米: 100 },
    { 键: '动态', 优先级: 0, 距离米: 3000 },
    { 键: '预取', 优先级: 1, 距离米: 250 }
  ]);
  assert.deepEqual(排序.map((项) => 项.键), ['动态', '预取', '近', '远']);
});

test('预编译排序_不修改入参', () => {
  const 原 = [{ 键: '甲', 优先级: 2, 距离米: 10 }, { 键: '乙', 优先级: 0, 距离米: 20 }];
  排序编译任务(原);
  assert.deepEqual(原.map((项) => 项.键), ['甲', '乙']);
});

test('分帧预算_空闲才编译拥堵暂停', () => {
  const 目标 = 1000 / 42;
  assert.equal(取每帧编译数(目标 * 0.5, 目标), 预编译预算.后台每帧上限);
  assert.equal(取每帧编译数(目标 * 1.1, 目标), 预编译预算.后台每帧上限);
  assert.equal(取每帧编译数(目标 * 1.3, 目标), 0);
  assert.equal(取每帧编译数(目标 * 2, 目标), 0);
  assert.equal(取每帧编译数(Number.NaN, 目标), 预编译预算.后台每帧上限);
  assert.equal(取每帧编译数(0, 0), 预编译预算.后台每帧上限);
});

test('清单缓存_命中与版本签名失配', () => {
  const 存储 = 造存储();
  const 键 = 清单键('medium');
  assert.equal(读取预编译清单(存储, 键, '签名甲'), null);
  assert.equal(写入预编译清单(存储, 键, '签名甲', ['材质A|单体|楼'], 12), true);
  const 命中 = 读取预编译清单(存储, 键, '签名甲');
  assert.deepEqual(命中?.首屏键, ['材质A|单体|楼']);
  assert.equal(命中?.总数, 12);
  assert.equal(读取预编译清单(存储, 键, '签名乙'), null);
  存储.setItem(键, JSON.stringify({ 版本: 预编译预算.清单版本 + 1, 签名: '签名甲', 首屏键: [] }));
  assert.equal(读取预编译清单(存储, 键, '签名甲'), null);
  存储.setItem(键, '{坏的');
  assert.equal(读取预编译清单(存储, 键, '签名甲'), null);
});

test('预编译调度_只编译首屏并保留其余为待办', async () => {
  const 场景 = 造场景([30, 60, 400, 900]);
  const 相机 = 造相机();
  const 调用: string[][] = [];
  const 渲染器 = {
    render: () => {
      const 网格表: string[] = [];
      场景.traverse((子) => { if (子.visible && (子 as THREE.Mesh).isMesh) 网格表.push(子.name); });
      调用.push(网格表);
    }
  };
  const 动态根表 = [场景.getObjectByName('块0') as THREE.Object3D];
  const 调度 = 创建预编译调度({ 渲染器: 渲染器 as never, 场景, 相机, 档位: 'medium', 存储: 造存储() as never, 签名: '测试', 动态根表 });
  调度.收集();
  assert.equal(调度.统计.总数, 4);
  await 调度.编译首屏();
  assert.equal(调用.length, 1);
  assert.equal(调用[0].includes('块0'), true);
  assert.equal(调用[0].includes('块3'), false);
  assert.equal(调度.剩余().every((项) => 项.优先级 > 0), true);
  assert.equal(调度.剩余().length, 3);
  assert.equal(调度.统计.首屏, 1);
  assert.equal(场景.getObjectByName('块0')?.frustumCulled, true);
});

test('预编译调度_后台仅编译预取半径内且限流', async () => {
  const 场景 = 造场景([120, 300, 900]);
  const 相机 = 造相机();
  let 次数 = 0;
  const 渲染器 = { render: () => { 次数++; } };
  const 调度 = 创建预编译调度({ 渲染器: 渲染器 as never, 场景, 相机, 档位: 'medium', 存储: 造存储() as never, 签名: '测试' });
  const 原时刻 = performance.now;
  let 虚拟 = 0;
  (performance as unknown as { now: () => number }).now = () => 虚拟;
  try {
    调度.收集();
    调度.每帧(5, 20);
    assert.equal(次数, 0);
    虚拟 += 预编译预算.启动宽限毫秒 + 10;
    调度.每帧(5, 20);
    await new Promise((解决) => setTimeout(解决, 0));
    assert.equal(次数, 1);
    调度.每帧(5, 20);
    await new Promise((解决) => setTimeout(解决, 0));
    assert.equal(次数, 1);
    虚拟 += 预编译预算.后台间隔毫秒 + 1;
    调度.每帧(5, 20);
    await new Promise((解决) => setTimeout(解决, 0));
    assert.equal(次数, 2);
    虚拟 += 预编译预算.后台间隔毫秒 + 1;
    调度.每帧(60, 20);
    await new Promise((解决) => setTimeout(解决, 0));
    assert.equal(次数, 2);
    虚拟 += 预编译预算.拥堵暂缓毫秒 + 1;
    调度.每帧(5, 20);
    await new Promise((解决) => setTimeout(解决, 0));
    assert.equal(次数, 2);
  } finally {
    (performance as unknown as { now: () => number }).now = 原时刻;
  }
});

test('预编译调度_预热渲染在准备与恢复之间同步完成不跨await', async () => {
  const 场景 = 造场景([30, 60]);
  const 相机 = 造相机();
  const 事件: string[] = [];
  const 渲染器 = {
    compileAsync: async () => { 事件.push('异步编译'); },
    render: () => { 事件.push('渲染'); }
  };
  const 调度 = 创建预编译调度({
    渲染器: 渲染器 as never,
    场景,
    相机,
    档位: 'medium',
    存储: 造存储() as never,
    签名: '测试',
    动态根表: [场景.getObjectByName('块0') as THREE.Object3D],
    准备: () => { 事件.push('准备'); },
    恢复: () => { 事件.push('恢复'); }
  });
  调度.收集();
  await 调度.编译首屏();
  assert.deepEqual(事件, ['准备', '渲染', '恢复']);
  assert.equal(事件.includes('异步编译'), false);
  事件.length = 0;
  const 原时刻 = performance.now;
  let 虚拟 = 100000;
  (performance as unknown as { now: () => number }).now = () => 虚拟;
  try {
    虚拟 += 预编译预算.启动宽限毫秒 + 1;
    for (let 次 = 0; 次 < 6 && 事件.length === 0; 次++) {
      调度.每帧(5, 20);
      虚拟 += 预编译预算.后台间隔毫秒 + 1;
    }
  } finally {
    (performance as unknown as { now: () => number }).now = 原时刻;
  }
  assert.deepEqual(事件, ['准备', '渲染', '恢复']);
});

test('街面布放_worker消息往返与主线程结果一致', () => {
  const 点位 = new Float32Array([0, 0, 12, -8, 40, 24, -40, 54, 90, -120, 160, 88, -260, 310, 420, -180]);
  const 杆位 = [{ x: 2, z: -6 }, { x: -30, z: 40 }, { x: 90, z: -110 }];
  const 主 = 布放树位({ 点位, 广场矩形: [], 杆位, 既有树位: [] });
  const 线 = JSON.parse(JSON.stringify({ 点位: [...点位], 杆位, 树位: 主 }));
  const 还原 = 布放树位({ 点位: new Float32Array(线.点位), 广场矩形: [], 杆位: 线.杆位, 既有树位: [] });
  assert.equal(主.length > 0, true);
  assert.equal(还原.length, 主.length);
  assert.deepEqual(还原.map((项) => [项.x, 项.z, 项.species, 项.tier, 项.pitS]), 主.map((项) => [项.x, 项.z, 项.species, 项.tier, 项.pitS]));
});

test('街面布放_矩阵组合与three一致', () => {
  const 样例 = [
    [0.3, 4.3, -12.5, 0, 0.7, 0, 0.12, 8.4, 0.12],
    [5, 6.1, 8, 0, Math.PI / 2, 0, 6.5, 0.11, 0.11],
    [-3, 1.5, 2, 0.2, -0.4, 0.6, 1, 1.4, 0.8]
  ];
  for (const [x, y, z, 旋x, 旋y, 旋z, 缩x, 缩y, 缩z] of 样例) {
    const 期望 = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(旋x, 旋y, 旋z, 'XYZ')),
      new THREE.Vector3(缩x, 缩y, 缩z)
    );
    const 实得 = 合成矩阵(x, y, z, 旋x, 旋y, 旋z, 缩x, 缩y, 缩z);
    期望.elements.forEach((值, 序) => assert.ok(Math.abs(值 - 实得[序]) < 1e-6, `第${序}项 ${值} vs ${实得[序]}`));
  }
});

test('加载阶段_文案键在双语言齐备且顺序唯一', () => {
  assert.deepEqual(缺文案键(), []);
  assert.equal(加载阶段表[0].键, 'renderer');
  assert.equal(加载阶段表[加载阶段表.length - 1].键, 'warmup');
  const 键集 = new Set(加载阶段表.map((阶段) => 阶段.键));
  assert.equal(键集.size, 加载阶段表.length);
  const 文键集 = new Set(加载阶段表.map((阶段) => 阶段.文案键));
  assert.equal(文键集.size, 加载阶段表.length);
});

test('加载阶段_进度随阶段单调且不超界', () => {
  let 上 = -1;
  for (const 阶段 of 加载阶段表) {
    const 进度 = 阶段进度(阶段.键, 0);
    assert.ok(进度 > 上);
    上 = 进度;
  }
  assert.equal(阶段进度('renderer', 0), 0);
  assert.equal(阶段进度('renderer', 5), 阶段进度('lighting', 0) - 阶段进度('renderer', 0) + 阶段进度('renderer', 0));
  assert.equal(阶段进度('不存在的阶段'), 0);
  assert.ok(Math.abs(阶段进度('warmup', 1) - 1) < 1e-9);
  assert.ok(阶段进度('warmup', 0) < 1);
});

test('加载阶段_文案不含假进度占位', () => {
  for (const 阶段 of 加载阶段表) {
    const 文 = 阶段文案(阶段.键);
    assert.ok(文.length > 0);
    assert.equal(文.includes('{'), false);
  }
  assert.equal(阶段序号('streetDetails') > 阶段序号('blocks'), true);
});

test('叶簇图集后处理_膨胀透明像素并回报覆盖率', () => {
  const 尺寸 = 64;
  const 像素 = new Uint8Array(尺寸 * 尺寸 * 4);
  const 位 = (32 * 尺寸 + 32) * 4;
  像素[位] = 30; 像素[位 + 1] = 90; 像素[位 + 2] = 20; 像素[位 + 3] = 255;
  const 结果 = 处理叶簇图集像素(像素, 尺寸, 2);
  assert.equal(结果.像素, 像素);
  assert.ok(结果.膨胀轮数 > 0);
  assert.equal(结果.空格子.length > 0, true);
  assert.equal(结果.覆盖率.length, 4);
  assert.equal(结果.暖色告警, false);
  const 邻近 = (32 * 尺寸 + 33) * 4;
  assert.equal(像素[邻近 + 3], 0);
  assert.equal(像素[邻近 + 1], 90);
});

test('布放参数_关口常量集中且冻结', () => {
  assert.equal(Object.isFrozen(布放参数), true);
  assert.ok(布放参数.杆净距米 > 0 && 布放参数.树干净距米 > 0);
  assert.ok(布放参数.广场树距米 < 布放参数.杆净距米);
  assert.equal(Object.isFrozen(预编译预算), true);
});
