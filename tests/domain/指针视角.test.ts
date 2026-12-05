import test from 'node:test';
import assert from 'node:assert/strict';
import { 安装指针锁定, 转视角角, 指针灵敏度, 俯仰上限, 俯仰下限 } from '../../client/world/js/指针视角.js';

type 事件表 = Map<string, Array<(事件?: unknown) => void>>;

function 假画布() {
  const 表: 事件表 = new Map();
  const 画布 = {
    请求次数: 0,
    requestPointerLock() { this.请求次数 += 1; },
    addEventListener(类型: string, 函数: (事件?: unknown) => void) {
      const 列表 = 表.get(类型) ?? [];
      列表.push(函数);
      表.set(类型, 列表);
    },
    removeEventListener(类型: string, 函数: (事件?: unknown) => void) {
      const 列表 = 表.get(类型) ?? [];
      表.set(类型, 列表.filter(项 => 项 !== 函数));
    },
    派发(类型: string, 事件?: unknown) {
      for (const 函数 of 表.get(类型) ?? []) 函数(事件);
    }
  };
  return 画布;
}

function 假文档(画布: ReturnType<typeof 假画布>) {
  const 表: 事件表 = new Map();
  const 文档 = {
    pointerLockElement: null as unknown,
    addEventListener(类型: string, 函数: (事件?: unknown) => void) {
      const 列表 = 表.get(类型) ?? [];
      列表.push(函数);
      表.set(类型, 列表);
    },
    removeEventListener(类型: string, 函数: (事件?: unknown) => void) {
      const 列表 = 表.get(类型) ?? [];
      表.set(类型, 列表.filter(项 => 项 !== 函数));
    },
    派发(类型: string, 事件?: unknown) {
      for (const 函数 of 表.get(类型) ?? []) 函数(事件);
    },
    锁定() { 文档.pointerLockElement = 画布; 文档.派发('pointerlockchange'); },
    解锁() { 文档.pointerLockElement = null; 文档.派发('pointerlockchange'); }
  };
  return 文档;
}

function 装好() {
  const 画布 = 假画布();
  const 文档 = 假文档(画布);
  const 角 = { 偏航: 0, 俯仰: 0.09 };
  const 锁定记录: boolean[] = [];
  const 控制器 = 安装指针锁定({
    画布,
    文档: 文档 as unknown as Document,
    取角: () => ({ ...角 }),
    设角: (偏航: number, 俯仰: number) => { 角.偏航 = 偏航; 角.俯仰 = 俯仰; },
    设锁定: (锁定: boolean) => { 锁定记录.push(锁定); }
  });
  return { 画布, 文档, 角, 锁定记录, 控制器 };
}

test('指针视角_锁定后移动鼠标即转视角', () => {
  const { 文档, 角, 控制器 } = 装好();
  文档.锁定();
  assert.equal(控制器.已锁定(), true);
  const 原偏航 = 角.偏航;
  const 原俯仰 = 角.俯仰;
  文档.派发('mousemove', { movementX: 120, movementY: 40 });
  assert.notEqual(角.偏航, 原偏航);
  assert.ok(Math.abs(角.偏航 - (原偏航 - 120 * 指针灵敏度)) < 1e-9);
  assert.ok(角.俯仰 > 原俯仰);
});

test('指针视角_未锁定时移动鼠标不许转视角', () => {
  const { 文档, 角 } = 装好();
  const 原偏航 = 角.偏航;
  const 原俯仰 = 角.俯仰;
  文档.派发('mousemove', { movementX: 200, movementY: -80 });
  assert.equal(角.偏航, 原偏航);
  assert.equal(角.俯仰, 原俯仰);
});

test('指针视角_点击画布请求锁定且触摸不请求', () => {
  const { 画布, 文档, 角 } = 装好();
  画布.派发('pointerdown', { pointerType: 'touch', button: 0 });
  assert.equal(画布.请求次数, 0);
  画布.派发('pointerdown', { pointerType: 'mouse', button: 0 });
  assert.equal(画布.请求次数, 1);
  文档.锁定();
  画布.派发('pointerdown', { pointerType: 'mouse', button: 0 });
  assert.equal(画布.请求次数, 1);
  assert.equal(角.偏航, 0);
});

test('指针视角_Esc解锁后停止转视角，再次锁定恢复', () => {
  const { 文档, 角, 锁定记录, 控制器 } = 装好();
  文档.锁定();
  文档.派发('mousemove', { movementX: 100, movementY: 0 });
  const 锁定后偏航 = 角.偏航;
  assert.notEqual(锁定后偏航, 0);
  文档.解锁();
  assert.equal(控制器.已锁定(), false);
  文档.派发('mousemove', { movementX: 300, movementY: 0 });
  assert.equal(角.偏航, 锁定后偏航);
  assert.deepEqual(锁定记录, [true, false]);
  文档.锁定();
  文档.派发('mousemove', { movementX: 50, movementY: 0 });
  assert.notEqual(角.偏航, 锁定后偏航);
});

test('指针视角_俯仰被夹在上下限内', () => {
  const 上 = 转视角角(0, 0.6, 0, 5000);
  assert.equal(上.俯仰, 俯仰上限);
  const 下 = 转视角角(0, -0.2, 0, -5000);
  assert.equal(下.俯仰, 俯仰下限);
  const 容错 = 转视角角(Number.NaN, Number.NaN, Number.NaN, Number.NaN);
  assert.equal(容错.偏航, 0);
  assert.equal(容错.俯仰, 0);
});

test('指针视角_俯仰上下限与共享真源一致', async () => {
  const 共享 = await import('../../shared/domain/视角参数.js');
  assert.equal(俯仰下限, 共享.视角俯仰下限);
  assert.equal(俯仰上限, 共享.视角俯仰上限);
  assert.equal(俯仰下限, -1.2);
  assert.equal(俯仰上限, 1.2);
  assert.equal(共享.夹视角俯仰(-9), -1.2);
  assert.equal(共享.夹视角俯仰(9), 1.2);
  assert.equal(共享.夹视角俯仰(Number.NaN), 0);
});

test('指针视角_俯仰能到 −1.0 且被下限夹住', () => {
  const 走到 = 转视角角(0, 0, 0, -1 / 指针灵敏度);
  assert.ok(Math.abs(走到.俯仰 + 1) < 1e-9);
  const 深 = 转视角角(0, 0, 0, -8000);
  assert.equal(深.俯仰, 俯仰下限);
});

test('指针视角_相机俯仰与弹道方向共用同一夹取', async () => {
  const { 弹道方向 } = await import('../../shared/domain/武器领域.js');
  const { 取相机俯仰 } = await import('../../client/gameplay/世界客户端.js');
  assert.ok(弹道方向(0, 1).y > 0, '服务端弹道正俯仰向上');
  assert.ok(Math.abs(弹道方向(0, 9).y - Math.sin(俯仰上限)) < 1e-9);
  const 全局 = globalThis as { __game?: unknown };
  const 旧 = 全局.__game;
  const 设前向 = (y: number) => {
    const 元素 = new Array(16).fill(0);
    元素[8] = 0;
    元素[9] = -y;
    元素[10] = -Math.sqrt(Math.max(0, 1 - y * y));
    全局.__game = { camera: { matrixWorld: { elements: 元素 } } };
  };
  设前向(-0.841);
  assert.ok(Math.abs(取相机俯仰() + 0.999) < 0.01, '俯视时相机俯仰为负');
  设前向(0.5);
  assert.ok(取相机俯仰() > 0, '仰视时相机俯仰为正');
  设前向(-1);
  assert.equal(取相机俯仰(), 俯仰下限);
  设前向(1);
  assert.equal(取相机俯仰(), 俯仰上限);
  全局.__game = 旧;
});

test('指针视角_销毁后不再响应', () => {
  const { 文档, 画布, 角, 控制器 } = 装好();
  文档.锁定();
  控制器.销毁();
  const 原偏航 = 角.偏航;
  文档.派发('mousemove', { movementX: 90, movementY: 0 });
  assert.equal(角.偏航, 原偏航);
  画布.派发('pointerdown', { pointerType: 'mouse', button: 0 });
  assert.equal(画布.请求次数, 0);
});
