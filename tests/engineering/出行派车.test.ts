import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const 引入 = createRequire(import.meta.url);
const 领域 = 引入('../../shared/domain/预约车领域.js') as {
  预约到达米: number;
  预约超时秒: number;
  预约权重系数(车x: number, 车z: number, 出口x: number, 出口z: number, 目标x: number, 目标z: number): number;
  预约到位(车: { x: number; z: number }, 目标: { x: number; z: number }): boolean;
  预约超时(已过秒: number): boolean;
  清预约(车: { 预约?: unknown } | null | undefined): void;
  预约沿边投影(边: { x0: number; z0: number; dx: number; dz: number; len?: number }, x: number, z: number): number;
  预约点到边距离(边: { x0: number; z0: number; dx: number; dz: number; len?: number }, x: number, z: number): number;
  预约就近边<边 extends { x0: number; z0: number; dx: number; dz: number; len?: number }>(边们: readonly 边[], x: number, z: number): 边 | null;
  预约找路径<边>(起: 边, 终: 边, 后继: (边: 边) => readonly 边[]): 边[] | null;
};

const 根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (相对: string) => readFileSync(path.join(根, 相对), 'utf8');

test('出行派车_点到边距离按投影取近', () => {
  const 边 = { x0: 0, z0: 0, dx: 100, dz: 0 };
  assert.equal(领域.预约点到边距离(边, 50, 8), 8);
  assert.equal(领域.预约点到边距离(边, 150, 8), Math.hypot(50, 8));
  assert.equal(领域.预约点到边距离(边, -30, 8), Math.hypot(30, 8));
  assert.equal(领域.预约点到边距离(边, 50, 0), 0);
});

test('出行派车_单位方向边按真实长度投影（复现 2026-12-22 派车远离）', () => {
  const 边 = { x0: 466.5, z0: 1431.5, dx: 1, dz: 0, len: 132 };
  assert.ok(Math.abs(领域.预约沿边投影(边, 467.2, 1431.5) - 0.7) < 1e-9, '上车点在边起点 0.7 米处，投影必须是 0.7 而不是 0.7×len');
  assert.ok(Math.abs(领域.预约点到边距离(边, 467.2, 1431.5)) < 1e-9, '点在边上距离为 0');
  assert.equal(领域.预约沿边投影(边, 700, 1433), 132, '超出边长钳到末端');
  assert.ok(Math.abs(领域.预约点到边距离(边, 700, 1433) - Math.hypot(101.5, 1.5)) < 1e-9, '末端外距离按末端计');
  assert.equal(领域.预约沿边投影(边, 100, 1431.5), 0, '起点前方钳到 0');
  const 短边 = { x0: 0, z0: 0, dx: 0.6, dz: 0.8, len: 25 };
  assert.ok(Math.abs(领域.预约沿边投影(短边, 9, 12) - 15) < 1e-9, '斜向单位边投影按模长归一');
});

test('出行派车_就近边挑全图最近', () => {
  const 边们 = [
    { id: '远', x0: 1000, z0: 1000, dx: 10, dz: 0 },
    { id: '近', x0: 0, z0: 0, dx: 10, dz: 0 },
    { id: '中', x0: 40, z0: 30, dx: 0, dz: 100 }
  ];
  assert.equal(领域.预约就近边(边们, 2, 3)?.id, '近');
  assert.equal(领域.预约就近边(边们, 42, 33)?.id, '中');
  assert.equal(领域.预约就近边([], 1, 1), null);
});

test('出行派车_路径沿边图广度最短', () => {
  type 节点 = { id: string; 后: 节点[] };
  const 甲: 节点 = { id: '甲', 后: [] };
  const 乙: 节点 = { id: '乙', 后: [] };
  const 丙: 节点 = { id: '丙', 后: [] };
  const 丁: 节点 = { id: '丁', 后: [] };
  甲.后 = [乙, 丙];
  乙.后 = [丁];
  丙.后 = [丁];
  assert.deepEqual(领域.预约找路径(甲, 丁, (边) => 边.后)?.map(边 => 边.id), ['乙', '丁']);
  assert.deepEqual(领域.预约找路径(甲, 乙, (边) => 边.后)?.map(边 => 边.id), ['乙']);
  assert.deepEqual(领域.预约找路径(甲, 甲, (边) => 边.后), []);
  const 孤: 节点 = { id: '孤', 后: [] };
  assert.equal(领域.预约找路径(甲, 孤, (边) => 边.后), null);
});

test('出行派车_交通系统按路径导航_停稳即到达', () => {
  const 交通 = 读('client/world/js/交通.js');
  assert.ok(交通.includes('预约找路径, 预约就近边'), '交通系统引入路径纯函数');
  assert.ok(交通.includes("const 目标边 = 预约就近边(edges, v.预约.目标.x, v.预约.目标.z);"), '预约落地时算目标边');
  assert.ok(交通.includes("预约找路径(v.edge, 目标边, (e) => e.moves.map((m) => m.to))"), '沿边图广度找路');
  assert.ok(交通.includes('!v.预约.路线 && v.edge'), '路线惰性计算，缺了再补');
  assert.ok(交通.includes('v.预约.建立毫秒 = Date.now()') && 交通.includes('> 90000) { 清预约(v); continue; }'), '预约带时限，泄漏车自动解约');
  assert.ok(交通.includes('派车落位(v);'), '接单即调度到上车点同边上游（设计口径：把一辆 taxi 放到玩家附近车道）');
  assert.ok(交通.includes('function 派车落位(v) {'), '调度落位走交通系统自己的 place 通道');
  assert.ok(交通.includes('const 投影s = 预约沿边投影({ x0: 目标边.sx, z0: 目标边.sz'), '落位投影按可行驶段起点 sx 锚定并走领域纯函数');
  assert.ok(!/const 投影s = t \* 目标边\.len/.test(交通), '不许再把单位方向向量当全长 delta（曾致投影放大 len 倍、车被放到上车点对面）');
  assert.ok(交通.includes('!目标边.occ[车道位] || !laneClear(目标边.occ[车道位], s, v.half + 8)'), '落位先查车道占用');
  assert.ok(交通.includes("v.预约 = { ...记, 阶段: '前往', 调度毫秒: Date.now() };"), '落位清预约后按原目标恢复，且一次调度不重复');
  assert.ok(交通.includes('const 沿路 = e.moves.find((m) => m.to === 预约.路线[0]);'), '选边优先沿路线走');
  assert.ok(交通.includes('if (沿路 && 沿路.out[v.lane] >= 0) return 沿路;'), '当前车道出口不通就回落加权，不许带 -1 车道进连接段');
  assert.ok(交通.includes('if (!沿路) 预约.路线 = null;'), '路线走不通作废重算');
  assert.ok(交通.includes("v.预约.路线[0] === v.edge) v.预约.路线.shift();"), '进入下一条边即推进路线');
  assert.ok(交通.includes('const 剩 = Math.hypot(v.x - v.预约.目标.x, v.z - v.预约.目标.z);'), '临近上车点读实距');
  assert.ok(交通.includes('stopAt(v, Math.max(0, 剩 - 5))'), '40 米内限停到上车点旁，不许冲过');
  assert.ok(交通.includes('v.edge && !v.预约 && v.slot >= Math.floor(vehicles.length * trafficDensity)'), '被预约的车不进密度裁剪');
});

test('出行派车_接单即调度与目标跟人', () => {
  const 手机 = 读('client/gameplay/手机系统.ts');
  assert.ok(手机.includes('const 现目标 = 预约态预 && typeof 预约态预.目标 === \'object\''), '推进叫车读预约目标');
  assert.ok(手机.includes('Math.hypot(Number(现目标.x) - this.位置.x, Number(现目标.z) - this.位置.z) > 15'), '玩家挪过 15 米才改目标，不抖动');
  assert.ok(手机.includes('预约态预.路线 = null;') && 手机.includes('预约态预.调度毫秒 = null;'), '目标更新后作废旧路线并允许重新调度');
  assert.ok(手机.includes('会话.上车点 = { x: this.位置.x, z: this.位置.z };'), '上车点跟人走，监护不误杀');
});

test('出行派车_手机端到站握手与终态', () => {
  const 手机 = 读('client/gameplay/手机系统.ts');
  assert.ok(手机.includes('剩余毫秒: 90000'), '叫车总预算 90 秒（盖过 30 秒红灯周期）');
  assert.ok(手机.includes('会话.缩短毫秒 > 45000'), '在途 45 秒无进展才转失败（信号停等不计入）');
  assert.ok(手机.includes("(预约态?.阶段 === '停车' && Number(车.speed) < 1 && 会话.距离米 <= 30)"), '预约车停稳 30 米内即算到达，不赌 12 米阈值');
  assert.ok(手机.includes("会话.状态 = '无车'"), '无车给可见终态与重派按钮（不静默取消会话）');
  assert.ok(手机.includes("this.取消会话('手机.出行.派车失败');"), '预算耗尽给可见终态');
  const 派车失败次数 = 手机.split("this.取消会话('手机.出行.派车失败')").length - 1;
  assert.ok(派车失败次数 >= 1, `超时收口至少一处，实测 ${派车失败次数} 处`);
  const zh = 读('client/locales/zh-CN.ts');
  const en = 读('client/locales/en-US.ts');
  assert.ok(zh.includes("'手机.出行.派车失败'"), '中文键齐平');
  assert.ok(en.includes("'手机.出行.派车失败'"), '英文键齐平');
});
