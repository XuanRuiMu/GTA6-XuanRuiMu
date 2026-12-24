import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 安装指针锁定, 面板打开需释放锁定 } from '../../client/world/js/指针视角.js';
import { 创建诊断 } from '../../client/world/js/诊断.js';
import { 白模放行, 白模白名单 } from '../../shared/domain/材质校验.js';

type 监听集合 = Set<(事件: unknown) => void>;
type 假文档 = {
  pointerLockElement: unknown;
  退出次数: number;
  监听: Map<string, 监听集合>;
  addEventListener(类型: string, 处理: (事件: unknown) => void): void;
  removeEventListener(类型: string, 处理: (事件: unknown) => void): void;
  exitPointerLock(): void;
};
type 假画布 = {
  请求次数: number;
  监听: 监听集合;
  requestPointerLock(): Promise<void>;
  addEventListener(类型: string, 处理: (事件: unknown) => void): void;
  removeEventListener(类型: string, 处理: (事件: unknown) => void): void;
};

function 建画布与文档() {
  const 文档: 假文档 = {
    pointerLockElement: null,
    退出次数: 0,
    监听: new Map<string, 监听集合>(),
    addEventListener(类型: string, 处理: (事件: unknown) => void) {
      if (!this.监听.has(类型)) this.监听.set(类型, new Set());
      this.监听.get(类型)!.add(处理);
    },
    removeEventListener(类型: string, 处理: (事件: unknown) => void) {
      this.监听.get(类型)?.delete(处理);
    },
    exitPointerLock() {
      this.退出次数 += 1;
      this.pointerLockElement = null;
    }
  };
  const 画布: 假画布 = {
    请求次数: 0,
    监听: new Set<(事件: unknown) => void>(),
    requestPointerLock() {
      this.请求次数 += 1;
      文档.pointerLockElement = 画布;
      return Promise.resolve();
    },
    addEventListener(_类型: string, 处理: (事件: unknown) => void) {
      this.监听.add(处理);
    },
    removeEventListener(_类型: string, 处理: (事件: unknown) => void) {
      this.监听.delete(处理);
    }
  };
  return { 画布, 文档 };
}

function 建控制器(画布: unknown, 文档: unknown, 面板打开: () => boolean) {
  return 安装指针锁定({
    画布: 画布 as never,
    文档: 文档 as never,
    取角: () => ({ 偏航: 0, 俯仰: 0 }),
    设角: () => {},
    阻止请求: 面板打开 as never
  });
}

test('面板打开时指针锁定不得持有', () => {
  assert.equal(面板打开需释放锁定(true, {}), true);
  assert.equal(面板打开需释放锁定(true, null), false);
  assert.equal(面板打开需释放锁定(false, {}), false);
});

test('面板打开期间请求锁定被拦截，关闭后恢复请求', () => {
  const { 画布, 文档 } = 建画布与文档();
  let 打开 = true;
  const 控制器 = 建控制器(画布, 文档, () => 打开);
  assert.equal(控制器.请求锁定({ button: 0 }), false);
  assert.equal(画布.请求次数, 0, '面板打开时不允许发起指针锁定');
  assert.equal(文档.pointerLockElement, null);
  打开 = false;
  assert.equal(控制器.请求锁定({ button: 0 }), true);
  assert.equal(画布.请求次数, 1);
  控制器.释放();
  assert.equal(文档.退出次数, 1);
  assert.equal(文档.pointerLockElement, null);
});

test('锁定要素存在时面板打开必须释放', () => {
  const { 画布, 文档 } = 建画布与文档();
  文档.pointerLockElement = 画布;
  assert.equal(面板打开需释放锁定(true, 文档.pointerLockElement), true);
});

test('诊断输出包含画质、fps、帧时间、绘制、堆与白模明细', () => {
  const 渲染器 = {
    info: { render: { calls: 5718, frameCalls: 4, drawCalls: 386, triangles: 64000, points: 3, lines: 9 } },
    domElement: { width: 1600, height: 900 },
    getSize: () => ({ x: 1600, y: 900 }),
    getPixelRatio: () => 1
  };
  const 守护 = {
    状态: () => ({
      白模数: 1,
      白模明细: [{ 对象: '测试对象', 材质: '测试材质', 颜色: '#ffffff', 有贴图: false, 有节点: false }]
    })
  };
  const 诊断 = 创建诊断({ 渲染器: 渲染器 as never, 取材质守护: () => 守护 as never, 记录: { log: () => {} } as unknown as Console });
  try {
    for (let i = 0; i < 8; i++) 诊断.记录帧(16 + i);
    诊断.记录渲染();
    const 行 = 诊断.采集();
    assert.equal(typeof 行.画质档, 'string');
    assert.ok(Number.isFinite(行.fps));
    assert.ok(行.帧时间.p50 >= 16 && 行.帧时间.p95 >= 行.帧时间.p50);
    assert.equal(行.绘制.drawCalls, 386, '必须读每帧 render.drawCalls 而不是累计 render.calls');
    assert.equal(行.绘制.三角面, 64000);
    assert.equal(行.渲染尺寸.宽, 1600);
    assert.equal(行.白模数, 1);
    assert.equal(行.白模[0].对象, '测试对象');
    assert.equal(行.白模[0].有贴图, false);
    assert.equal(typeof 行.内存.js堆MB, 'number');
    assert.ok(诊断.导出().includes('"绘制"'));
    assert.equal(诊断.导出对象().length, 1);
  } finally {
    诊断.停止();
  }
});

test('诊断绘制读数只认每帧drawCalls不回落累计calls', () => {
  for (const 渲染 of [{ calls: 5718, drawCalls: 0 }, { calls: 5718 }]) {
    const 渲染器 = {
      info: { render: 渲染 },
      domElement: { width: 1600, height: 900 },
      getPixelRatio: () => 1
    };
    const 诊断 = 创建诊断({ 渲染器: 渲染器 as never, 取材质守护: () => undefined, 记录: { log: () => {} } as unknown as Console });
    try {
      诊断.记录渲染();
      const 行 = 诊断.采集();
      assert.equal(行.绘制.drawCalls, 0, '累计 render.calls 不得冒充每帧 drawCall');
    } finally {
      诊断.停止();
    }
  }
});

test('白模白名单只放行登记过的材质并给原因', () => {
  assert.equal(白模放行('不存在的材质'), null);
  for (const [名, 原因] of Object.entries(白模白名单)) assert.ok(原因.length > 0, 名 + ' 必须写清放行原因');
});
