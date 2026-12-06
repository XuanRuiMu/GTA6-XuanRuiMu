import { test } from 'node:test';
import assert from 'node:assert/strict';

const 存储 = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (键: string) => 存储.get(键) ?? null, setItem: (键: string, 值: string) => 存储.set(键, 值), clear: () => 存储.clear() } });
let 事件次数 = 0;
Object.defineProperty(globalThis, 'window', { configurable: true, value: { devicePixelRatio: 2, addEventListener() {}, dispatchEvent() { 事件次数++; } } });

const {
  画质输入,
  应用画质输入,
  应用画质档位,
  默认画质档位,
  计算画质设置,
  帧率间隔,
  帧率选项,
  画质档位列表,
  探测画质档位
} = await import('../../client/ui/画质设置.js');
const { 日志实例 } = await import('../../shared/domain/日志.js');

test('画质_默认档位按设备能力判定', () => {
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: true }) });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { hardwareConcurrency: 4, gpu: { requestAdapter: async () => null } } });
  assert.equal(默认画质档位(), 'medium');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { hardwareConcurrency: 2, gpu: { requestAdapter: async () => null } } });
  assert.equal(默认画质档位(), 'low');
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false }) });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { hardwareConcurrency: 8, gpu: { requestAdapter: async () => null } } });
  assert.equal(默认画质档位(), 'medium');
});

test('画质_网页环境不走高档，桌面客户端才走高档', async () => {
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false }) });
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { hardwareConcurrency: 12, gpu: { requestAdapter: async () => ({ info: { vendor: 'NVIDIA', device: 'RTX 3050 Ti' } }) } }
  });
  Object.defineProperty(globalThis, '__GTA6桌面', { configurable: true, writable: true, value: undefined });
  assert.equal(默认画质档位(), 'medium');
  assert.equal((await 探测画质档位()).档位, 'medium');
  assert.equal((await 探测画质档位()).依据.是否桌面客户端, false);
  Object.defineProperty(globalThis, '__GTA6桌面', { configurable: true, writable: true, value: { 版本: '1.0.0' } });
  assert.equal(默认画质档位(), 'high');
  const 探测 = await 探测画质档位();
  assert.equal(探测.档位, 'high');
  assert.equal(探测.依据.是否桌面客户端, true);
  Object.defineProperty(globalThis, '__GTA6桌面', { configurable: true, writable: true, value: undefined });
});

test('画质_三档预设来自共享档位表', () => {
  assert.deepEqual(画质档位列表().map((项) => 项.档位), ['low', 'medium', 'high']);
  const 低 = 计算画质设置('low', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true });
  const 中 = 计算画质设置('medium', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true });
  const 高 = 计算画质设置('high', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true });
  assert.equal(低.预设.渲染缩放, 0.65);
  assert.equal(中.预设.渲染缩放, 0.8);
  assert.equal(高.预设.渲染缩放, 1);
  assert.equal(低.预设.程序化贴图边长, 256);
  assert.equal(中.预设.程序化贴图边长, 512);
  assert.equal(高.预设.程序化贴图边长, 768);
  assert.ok(高.预设.后处理.反射分辨率 > 0 && 高.预设.后处理.反射分辨率 <= 1);
  assert.ok(高.预设.阴影贴图边长 <= 2048 && 高.预设.阴影范围米 <= 320);
  assert.ok(低.预设.行人上限 < 中.预设.行人上限 && 中.预设.行人上限 < 高.预设.行人上限);
  assert.ok(低.预设.车辆上限 < 中.预设.车辆上限 && 中.预设.车辆上限 < 高.预设.车辆上限);
  assert.ok(高.预设.视距米 > 中.预设.视距米 && 中.预设.视距米 > 低.预设.视距米);
  assert.equal(低.预设.后处理.环境光遮蔽, false);
  assert.ok(高.预设.后处理.抗锯齿采样 > 中.预设.后处理.抗锯齿采样);
});

test('画质_旧档位名迁移到三档', () => {
  assert.equal(计算画质设置('ultra', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true }).档位, 'high');
  assert.equal(计算画质设置('离谱', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true }).档位, 'medium');
});

test('画质_帧率间隔与非法值处理', () => {
  const 设置 = 计算画质设置('high', 30, { 阴影: false, 反射: false, 环境光遮蔽: false, 泛光: false });
  assert.equal(设置.帧间隔, 1000 / 30);
  assert.equal(设置.帧率上限, 30);
  assert.equal(计算画质设置('high', 77, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true }).帧率上限, 0);
  assert.equal(帧率间隔(0), 0);
  assert.equal(帧率间隔(240), 1000 / 240);
  assert.equal(帧率间隔(77), 0);
  assert.equal(帧率间隔(undefined), 0);
  assert.equal(计算画质设置('high', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true }).帧间隔, 0);
  assert.ok(Number.isFinite(计算画质设置('high', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true }).帧间隔));
  assert.deepEqual([...帧率选项], [0, 30, 60, 90, 120, 144, 165, 240]);
});

test('画质_应用输入写库派发事件与非法值拒绝', () => {
  事件次数 = 0;
  应用画质输入({ 档位: 'high', 帧率: 120, 开关: { 阴影: false, 反射: true, 环境光遮蔽: true, 泛光: false } });
  const 输入 = 画质输入();
  assert.equal(输入.档位, 'high');
  assert.equal(输入.帧率, 120);
  assert.equal(输入.开关.阴影, false);
  assert.equal(输入.开关.泛光, false);
  assert.equal(存储.get('leonida.quality'), 'high');
  assert.equal(存储.get('leonida.fps'), '120');
  assert.ok(事件次数 > 0);
  应用画质输入({ 档位: '离谱', 帧率: 77, 开关: { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true } });
  assert.equal(画质输入().档位, 'high');
  assert.equal(画质输入().帧率, 120);
});

test('画质_一键档位恢复该档默认细项', () => {
  应用画质输入({ 档位: 'high', 帧率: 0, 开关: { 阴影: false, 反射: false, 环境光遮蔽: false, 泛光: false } });
  应用画质档位('low');
  const 输入 = 画质输入();
  assert.equal(输入.档位, 'low');
  assert.equal(输入.开关.阴影, true);
  assert.equal(输入.开关.反射, false);
  assert.equal(输入.开关.环境光遮蔽, false);
  assert.equal(输入.开关.泛光, false);
  应用画质档位('高');
  assert.equal(画质输入().档位, 'high');
  assert.equal(画质输入().开关.反射, true);
  assert.equal(画质输入().开关.环境光遮蔽, true);
  assert.equal(画质输入().开关.泛光, true);
});

test('画质_运行时探测按 GPU 字符串判定并只写一次日志', async () => {
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false }) });
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      hardwareConcurrency: 16,
      gpu: { requestAdapter: async () => ({ info: { vendor: 'NVIDIA', architecture: 'Ada Lovelace', device: 'RTX 4070' } }) }
    }
  });
  const 结果 = await 探测画质档位();
  assert.equal(结果.档位, 'medium');
  assert.equal(结果.依据.是否WebGPU, true);
  assert.match(结果.依据.图形适配器, /RTX 4070/);
  const 条目 = 日志实例().条目({ 模块: '画质' });
  assert.ok(条目.length >= 1);
  assert.equal(条目[0].事件, '运行时档位探测');
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { hardwareConcurrency: 8, gpu: { requestAdapter: async () => ({ info: { vendor: 'Google', architecture: 'SwiftShader' } }) } }
  });
  assert.equal((await 探测画质档位()).档位, 'low');
});
