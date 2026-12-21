import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const THREE = await import('three/webgpu');
const { float, vec3, texture, uv } = await import('three/tsl');
const { 创建后处理 } = await import('../../client/world/js/后处理.js');
const { 运动模糊采样数 } = await import('../../shared/domain/性能预算.js');

const 后处理源码 = () => readFileSync(new URL('../../client/world/js/后处理.js', import.meta.url), 'utf8');
const 守护源码 = () => readFileSync(new URL('../../client/world/js/材质守护.js', import.meta.url), 'utf8');

function 建后处理() {
  const 渲染器: Record<string, unknown> = {};
  return 创建后处理(渲染器, texture(new THREE.Texture(), uv()), vec3(0), float(1), null);
}

test('后处理_构建节点图不产生 TSL 栈错误', () => {
  const 错误: string[] = [];
  const 原error = console.error;
  console.error = (...参数: unknown[]) => { 错误.push(参数.map(值 => String(值)).join(' ')); };
  let 后处理: ReturnType<typeof 建后处理> | null = null;
  try {
    后处理 = 建后处理();
  } finally {
    console.error = 原error;
  }
  const 栈错误 = 错误.filter(文本 => /No stack defined for assign operation/.test(文本));
  assert.deepEqual(栈错误, [], 'Fn() 外的 assign 会抛 No stack defined，节点图构建期不得出现');
  assert.equal(错误.length, 0, `构建后处理不得有任何 console.error：${错误[0] ?? ''}`);
  assert.ok(后处理 && 后处理.outputNode, '后处理必须产出 outputNode');
});

test('后处理_运动模糊采样数随画质档降级并保留高档 6 次', () => {
  const 后处理 = 建后处理();
  assert.equal(后处理.取运动模糊状态().档位采样数, 4, '初始档位 medium 对应 4 次采样');
  后处理.设置运动模糊档('low');
  assert.ok(后处理.取运动模糊状态().档位采样数 <= 2, 'low 档采样数不得超过 2');
  后处理.设置运动模糊档('medium');
  assert.equal(后处理.取运动模糊状态().档位采样数, 4);
  后处理.设置运动模糊档('high');
  assert.equal(后处理.取运动模糊状态().档位采样数, 运动模糊采样数, 'high 档必须保留 shared 预算里的 6 次采样');
  后处理.设置运动模糊档('离谱');
  assert.equal(后处理.取运动模糊状态().档位采样数, 4, '未知档位回落到 medium');
});

test('后处理_关闭运动模糊时采样数归零即完全短路', () => {
  const 后处理 = 建后处理();
  后处理.设置运动模糊档('high');
  后处理.设置运动模糊(false);
  assert.equal(后处理.取运动模糊状态().采样数, 0, '关掉运动模糊后循环上界必须是 0，一次额外纹理采样都不做');
  后处理.设置运动模糊(true);
  assert.equal(后处理.取运动模糊状态().采样数, 0, '刚打开时相机首次帧仍按静止处理');
  const 源码 = 后处理源码();
  assert.match(源码, /运动模糊采样\.value = 运动模糊强度\.value > 0 \? 运动模糊档采样数 : 0/, '采样数必须跟随强度阈值，速度低时短路到 0');
  assert.ok(!/select\(运动模糊强度/.test(源码), 'select 是值选择，两个分支都会求值，不得再用它接颜色图');
  assert.match(源码, /Loop\(\{ start: int\(0\), end: 采样数\.sub\(1\)/, '循环上界必须跟随当前采样数');
  assert.match(源码, /return 累加\.div\(float\(采样数\)\.add\(1\)\)/, '采样数为 0 时除数为 1，静止直通不得除零');
});

test('后处理_归一化除数等于实际采样数，常亮输入增益恒为 1', () => {
  const 源码 = 后处理源码();
  assert.match(源码, /return 累加\.div\(float\(采样数\)\.add\(1\)\)/, '除数必须写成 n+1：中心那 1 次采样也要算进分母');
  assert.ok(!/累加\.div\(max\(float\(采样数\)/.test(源码), '除数是 n 会让增益变成 (n+1)/n');
  const 循环次数 = (n: number) => Math.max(0, (n - 1) - 0 + 1);
  const 实际采样数 = (n: number) => 1 + 循环次数(n);
  const 新增益 = (n: number) => 实际采样数(n) / (n + 1);
  const 旧增益 = (n: number) => 实际采样数(n) / Math.max(n, 1);
  for (const n of [0, 2, 4, 6]) {
    assert.ok(Math.abs(新增益(n) - 1) < 1e-12, `n=${n} 时常亮输入必须原样输出，实际增益 ${新增益(n)}`);
  }
  assert.ok(Math.abs(旧增益(0) - 1) < 1e-12);
  assert.ok(Math.abs(旧增益(2) - 1.5) < 1e-12);
  assert.ok(Math.abs(旧增益(4) - 1.25) < 1e-12);
  assert.ok(Math.abs(旧增益(6) - 1.16667) < 1e-4);
});

test('材质守护_同一渲染期错误只打印一次并累计计数', async () => {
  const 原document = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement: () => ({ style: { cssText: '' }, appendChild() {}, remove() {}, textContent: '' }),
      body: { appendChild() {} }
    }
  });
  const 打印: string[] = [];
  const 原error = console.error;
  console.error = (...参数: unknown[]) => { 打印.push(参数.map(值 => String(值)).join(' ')); };
  const { 创建材质守护 } = await import('../../client/world/js/材质守护.js');
  const 守护 = 创建材质守护({ 场景: { traverse() {} }, 容器: null });
  try {
    const 报 = 'THREE.TSL: No stack defined for assign operation. Make sure the assign is inside a Fn(). "new StackTrace()" at "three.tsl.js:154"';
    console.error(报);
    console.error(报);
    console.error(报);
    console.error(报.replace('three.tsl.js:154', 'three.tsl.js:161'));
    const 原文打印 = 打印.filter(文本 => /No stack defined/.test(文本) && !/材质守护/.test(文本));
    assert.equal(原文打印.length, 1, `同一错误原文只允许打印一次，实际 ${原文打印.length} 次`);
    assert.equal(打印.length, 3, '四次同类错误只应产生三行输出（首次两行 + 一次重复提示）');
    assert.ok(打印.some(文本 => /渲染期 TSL 错误 1/.test(文本)), '首次出现必须带计数标记');
    assert.ok(打印.some(文本 => /渲染期 TSL 错误重复/.test(文本)), '第二次出现必须给一次「后续只计数」提示');
    assert.equal(守护.状态().渲染错误数, 4, '渲染错误数按真实次数累计，不因去重而丢计数');
    assert.equal(守护.状态().渲染错误分组.length, 1, '行号不同的同一错误应归到同一分组');
    assert.match(守护.状态().最后错误, /No stack defined/);
  } finally {
    守护.停止();
    console.error = 原error;
    if (原document) Object.defineProperty(globalThis, 'document', 原document);
    else delete (globalThis as Record<string, unknown>).document;
  }
});

test('材质守护_非 TSL 错误原样透传不被去重吞掉', async () => {
  const 原document = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement: () => ({ style: { cssText: '' }, appendChild() {}, remove() {}, textContent: '' }),
      body: { appendChild() {} }
    }
  });
  const 打印: string[] = [];
  const 原error = console.error;
  console.error = (...参数: unknown[]) => { 打印.push(参数.map(值 => String(值)).join(' ')); };
  const { 创建材质守护 } = await import('../../client/world/js/材质守护.js');
  const 守护 = 创建材质守护({ 场景: { traverse() {} }, 容器: null });
  try {
    console.error('业务错误：存档写入失败');
    console.error('业务错误：存档写入失败');
    assert.equal(打印.filter(文本 => /业务错误/.test(文本)).length, 2, '未命中 TSL 的错误必须逐条透传');
    assert.equal(守护.状态().渲染错误数, 0);
  } finally {
    守护.停止();
    console.error = 原error;
    if (原document) Object.defineProperty(globalThis, 'document', 原document);
    else delete (globalThis as Record<string, unknown>).document;
  }
});

test('材质守护_非 TSL 的 JS 错误逐条打印不被去重吞掉', async () => {
  const 原document = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement: () => ({ style: { cssText: '' }, appendChild() {}, remove() {}, textContent: '' }),
      body: { appendChild() {} }
    }
  });
  const 打印: string[] = [];
  const 原error = console.error;
  console.error = (...参数: unknown[]) => { 打印.push(参数.map(值 => String(值)).join(' ')); };
  const { 创建材质守护 } = await import('../../client/world/js/材质守护.js');
  const 守护 = 创建材质守护({ 场景: { traverse() {} }, 容器: null });
  try {
    const 报 = 'TypeError: 水面贴图 is not a function';
    console.error(报);
    console.error(报);
    const 原文 = 打印.filter(文本 => /is not a function/.test(文本) && !文本.startsWith('[材质守护]'));
    assert.equal(原文.length, 2, '「not a function」是真 JS 错误，原文必须逐条保留');
    assert.equal(守护.状态().渲染错误数, 2, '计数照旧');
    assert.equal(守护.状态().渲染错误分组.length, 0, '只有 THREE.TSL 才进去重分组');
  } finally {
    守护.停止();
    console.error = 原error;
    if (原document) Object.defineProperty(globalThis, 'document', 原document);
    else delete (globalThis as Record<string, unknown>).document;
  }
});

test('材质守护_渲染期错误去重不改变巡检与角标职责', () => {
  const 源码 = 守护源码();
  assert.match(源码, /渲染错误分组 = new Map\(\)/, '去重必须按归一化错误键分组');
  assert.match(源码, /刷新标记\(\)/, '首次错误仍需刷新角标');
  assert.match(源码, /状态\(\)[\s\S]*渲染错误分组/, '状态必须暴露分组明细供诊断');
});
