import test from 'node:test';
import assert from 'node:assert/strict';
import {
  归类绘制, 几何三角数, 建空统计, 累加绘制, 安装绘制计数器
} from '../../client/world/js/绘制计数器.js';

type 假绘制 = {
  object: { geometry?: { index?: { count: number } | null; attributes?: { position?: { count: number } } }; isInstancedMesh?: boolean; count?: number };
};

function 造假渲染器() {
  const 调用序列: unknown[][] = [];
  const 渲染器 = {
    _currentRenderTarget: null as null | { texture?: { isDepthTexture?: boolean } },
    backend: {
      draw(对象: unknown, 信息?: unknown) {
        调用序列.push([对象, 信息]);
        return '已绘制';
      }
    },
    render(目标: unknown) { 调用序列.push(['render', 目标]); return '渲染完成'; },
    renderAsync: async (目标: unknown) => { 调用序列.push(['renderAsync', 目标]); return '异步完成'; }
  };
  return { 渲染器, 调用序列 };
}

function 造帧驱动() {
  const 队列: Array<() => void> = [];
  return {
    环境: {
      requestAnimationFrame(函数: () => void) { 队列.push(函数); return 队列.length; },
      cancelAnimationFrame() {}
    },
    推进一步() { const 下 = 队列.shift(); 下?.(); }
  };
}

const 方块: 假绘制 = { object: { geometry: { index: { count: 36 } } } };
const 实例车: 假绘制 = { object: { geometry: { index: { count: 300 } }, isInstancedMesh: true, count: 40 } };
const 无索引: 假绘制 = { object: { geometry: { attributes: { position: { count: 9 } } } } };

test('绘制计数器_归类_场景阴影后期互不混淆', () => {
  assert.equal(归类绘制('场景', true), '阴影');
  assert.equal(归类绘制('场景', false), '场景');
  assert.equal(归类绘制('后期', true), '后期');
  assert.equal(归类绘制('后期', false), '后期');
});

test('绘制计数器_几何三角数_索引与顶点两种来源', () => {
  assert.equal(几何三角数({ index: { count: 36 } }), 12);
  assert.equal(几何三角数({ attributes: { position: { count: 9 } } }), 3);
  assert.equal(几何三角数(null), 0);
  assert.equal(几何三角数({ index: { count: 7 } }), Math.floor(7 / 3));
});

test('绘制计数器_累加按组分账', () => {
  const 统计 = 建空统计();
  累加绘制(统计, '场景', 12, 1);
  累加绘制(统计, '阴影', 100, 40);
  累加绘制(统计, '后期', 2, 1);
  assert.equal(统计.绘制, 3);
  assert.equal(统计.三角形, 114);
  assert.equal(统计.实例, 42);
  assert.deepEqual(统计.分组.阴影, { 绘制: 1, 三角形: 100, 实例: 40 });
  assert.equal(统计.分组.后期.绘制, 1);
});

test('绘制计数器_包装后原参数与返回值不变', () => {
  const { 渲染器, 调用序列 } = 造假渲染器();
  const 驱动 = 造帧驱动();
  const 计数器 = 安装绘制计数器(渲染器, { 环境: 驱动.环境 });
  assert.ok(计数器);
  渲染器.render({ isScene: true });
  const 结果 = (渲染器.backend.draw as (对象: unknown, 信息?: unknown) => unknown)(方块, '信息');
  assert.equal(结果, '已绘制');
  assert.equal(调用序列.length, 2);
  assert.deepEqual(调用序列[1], [方块, '信息']);
  assert.equal(计数器!.取当前帧().绘制, 1);
  计数器!.停止();
});

test('绘制计数器_实例网格按实例数记三角形', () => {
  const { 渲染器 } = 造假渲染器();
  const 驱动 = 造帧驱动();
  const 计数器 = 安装绘制计数器(渲染器, { 环境: 驱动.环境 });
  渲染器.render({ isScene: true });
  渲染器.backend.draw(实例车);
  渲染器.backend.draw(无索引);
  const 帧 = 计数器!.取当前帧();
  assert.equal(帧.绘制, 2);
  assert.equal(帧.实例, 41);
  assert.equal(帧.三角形, 100 * 40 + 3);
  计数器!.停止();
});

test('绘制计数器_阴影渲染目标单独分组', () => {
  const { 渲染器 } = 造假渲染器();
  const 驱动 = 造帧驱动();
  const 计数器 = 安装绘制计数器(渲染器, { 环境: 驱动.环境 });
  渲染器.render({ isScene: true });
  渲染器._currentRenderTarget = { texture: { isDepthTexture: true } };
  渲染器.backend.draw(方块);
  渲染器._currentRenderTarget = null;
  渲染器.backend.draw(方块);
  const 帧 = 计数器!.取当前帧();
  assert.equal(帧.分组.阴影.绘制, 1);
  assert.equal(帧.分组.场景.绘制, 1);
  assert.equal(帧.分组.后期.绘制, 0);
  计数器!.停止();
});

test('绘制计数器_后期渲染归入后期组', () => {
  const { 渲染器 } = 造假渲染器();
  const 驱动 = 造帧驱动();
  const 计数器 = 安装绘制计数器(渲染器, { 环境: 驱动.环境 });
  渲染器.renderAsync({ type: 'QuadMesh' });
  assert.equal(计数器!.取当前帧().绘制, 0);
  渲染器.backend.draw({ object: { geometry: { index: { count: 6 } } } });
  assert.equal(计数器!.取当前帧().分组.后期.绘制, 1);
  assert.equal(计数器!.取当前帧().分组.场景.绘制, 0);
  计数器!.停止();
});

test('绘制计数器_每帧回调后归零并累计', () => {
  const { 渲染器 } = 造假渲染器();
  const 驱动 = 造帧驱动();
  const 帧快照: number[] = [];
  const 计数器 = 安装绘制计数器(渲染器, { 环境: 驱动.环境, 每帧: (统计) => 帧快照.push(统计.绘制) });
  渲染器.render({ isScene: true });
  渲染器.backend.draw(方块);
  渲染器.backend.draw(方块);
  驱动.推进一步();
  渲染器.backend.draw(方块);
  驱动.推进一步();
  assert.deepEqual(帧快照, [2, 1]);
  assert.equal(计数器!.取累计().绘制, 3);
  assert.equal(计数器!.取累计().帧数, 2);
  计数器!.停止();
});

test('绘制计数器_停止后不再产生新帧', () => {
  const { 渲染器 } = 造假渲染器();
  const 驱动 = 造帧驱动();
  const 帧快照: number[] = [];
  const 计数器 = 安装绘制计数器(渲染器, { 环境: 驱动.环境, 每帧: (统计) => 帧快照.push(统计.绘制) });
  渲染器.backend.draw(方块);
  计数器!.停止();
  驱动.推进一步();
  assert.deepEqual(帧快照, []);
  计数器!.重新开始();
  assert.equal(计数器!.取累计().绘制, 0);
});

test('绘制计数器_没有 backend.draw 时返回 null 而不是抛错', () => {
  assert.equal(安装绘制计数器(null), null);
  assert.equal(安装绘制计数器({}), null);
  assert.equal(安装绘制计数器({ backend: {} }), null);
});
