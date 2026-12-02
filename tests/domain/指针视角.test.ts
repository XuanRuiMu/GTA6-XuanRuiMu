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
