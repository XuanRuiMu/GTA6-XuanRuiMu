import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  行人骨架, 行人骨骼表, 采样程序化姿态, 被拽骨盆高, 程序化时长秒, 姿态槽位,
  登记司机姿态, 取司机姿态, 清除司机姿态, 司机姿态数, 清空司机姿态, 清理过期司机姿态, 司机姿态挂点
} from '../../client/world/js/行人.js';
import { 程序化动作定义 } from '../../client/world/js/程序化动作.js';
import { 街面叙事参数 } from '../../shared/domain/街面叙事参数.js';
import { 最近街车, 反推拽司机起点, 拽司机姿态请求 } from '../../client/world/js/交通.js';

const 弧度 = Math.PI / 180;
const 取槽 = (采样: Float32Array, 槽: number, 轴: number) => 采样[槽 * 3 + 轴];
type 骨架构型 = InstanceType<typeof 行人骨架>;
const 建骨架 = () => new 行人骨架({ seed: 5, female: false, scale: 1, girth: 1, hair: 0.2, armSwing: 1, stride: 1 });
const 零点 = () => 0;
const 摆姿 = (骨架: 骨架构型, 片段: string, 相位: number, 位置: unknown, 骨盆高 = 0): boolean =>
  (骨架 as unknown as { 摆姿(片段名: string, 相位值: number, 位置值: unknown, 高: number): boolean }).摆姿(片段, 相位, 位置, 骨盆高);
interface 姿态请求 {
  目标id: string; 片段: string; 起手毫秒: number; 时长毫秒: number;
  起点: { x: number; z: number }; 落点: { x: number; z: number };
}
const 请求姿态 = (详情: unknown, 选项?: unknown): 姿态请求 | null =>
  (拽司机姿态请求 as unknown as (载荷: unknown, 附加?: unknown) => 姿态请求 | null)(详情, 选项);
const 找街车 = (表: unknown, 点: unknown): { slot?: number } | null =>
  (最近街车 as unknown as (车辆表: unknown, 位置: unknown) => { slot?: number } | null)(表, 点);

const 更新骨架 = (骨架: 骨架构型, 帧秒: number, x: number, z: number, owner: unknown): void =>
  (骨架 as unknown as { update(dt: number, x: number, z: number, heading: number, ground: unknown, owner: unknown, air: number, pose: boolean): void }).update(帧秒, x, z, 0, 零点, owner, 0, true);
const 骨位 = (骨架: 骨架构型, 骨: number) => (骨架 as unknown as { 骨世界位置(骨号: number): { x: number; y: number; z: number } }).骨世界位置(骨);

function 姿态快照(骨架: 骨架构型): number[] {
  return Array.from((骨架 as unknown as { pose: Float32Array }).pose);
}

test('街面司机编排_采样取首末关键帧且胸由脊柱与胸合并', () => {
  const 首 = 采样程序化姿态('draggedOut', 0)!;
  assert.ok(首 instanceof Float32Array);
  assert.equal(首.length, 姿态槽位 * 3);
  assert.ok(Math.abs(取槽(首, 0, 0) - 8 * 弧度) < 1e-6, 'Hips 前后 8°');
  assert.ok(Math.abs(取槽(首, 1, 0) - (-16) * 弧度) < 1e-6, 'Spine -10 + Chest -6 合到胸骨');
  assert.ok(Math.abs(取槽(首, 2, 0) - (-14) * 弧度) < 1e-6, 'Head 前后 -14°');
  const 末 = 采样程序化姿态('draggedOut', 1)!;
  assert.ok(Math.abs(取槽(末, 0, 0) - 10 * 弧度) < 1e-6);
  assert.ok(Math.abs(取槽(末, 1, 0) - (-8) * 弧度) < 1e-6, 'Spine -6 + Chest -2');
  assert.ok(Math.abs(取槽(末, 3, 0) - 20 * 弧度) < 1e-6, '左臂 前后 20°');
  assert.ok(Math.abs(取槽(末, 3, 1) - (-18) * 弧度) < 1e-6, '左臂 侧向 -18°');
});

test('街面司机编排_采样在关键帧之间平滑插值', () => {
  const 中 = 采样程序化姿态('draggedOut', 0.14)!;
  const 甲 = 8 * 弧度;
  const 乙 = -12 * 弧度;
  assert.ok(取槽(中, 0, 0) > Math.min(甲, 乙) && 取槽(中, 0, 0) < Math.max(甲, 乙), `中点骨盆俯仰应在 8° 与 -12° 之间，实测 ${取槽(中, 0, 0)}`);
  assert.ok(Math.abs(取槽(中, 0, 0) - (甲 + 乙) / 2) < 0.02, '基线中点接近均值');
  const 越界 = 采样程序化姿态('draggedOut', -3)!;
  assert.ok(Math.abs(取槽(越界, 0, 0) - 甲) < 1e-6, '相位下越界夹到 0');
  const 上越界 = 采样程序化姿态('draggedOut', 9)!;
  assert.ok(Math.abs(取槽(上越界, 0, 0) - 10 * 弧度) < 1e-6, '相位上越界夹到 1');
});

test('街面司机编排_未知片段返回空且全部动作骨角有界', () => {
  assert.equal(采样程序化姿态('不存在的片段', 0.5), null);
  assert.equal(采样程序化姿态('', 0.5), null);
  for (const 片段 of Object.keys(程序化动作定义)) {
    for (const 相位 of [0, 0.25, 0.5, 0.75, 1]) {
      const 采样 = 采样程序化姿态(片段, 相位)!;
      assert.ok(采样, 片段);
      for (let i = 0; i < 采样.length; i++) {
        assert.ok(Number.isFinite(采样[i]), `${片段} ${相位} 第 ${i} 分量非数`);
        assert.ok(Math.abs(采样[i]) <= Math.PI, `${片段} ${相位} 第 ${i} 分量 ${采样[i]} 超过 180°`);
      }
    }
  }
});

test('街面司机编排_摆姿把上身后仰落到骨架上', () => {
  const 骨架 = 建骨架();
  骨架.reset(0, 0, 0, 零点, null);
  assert.equal(摆姿(骨架, 'draggedOut', 0.28, { x: 2, z: 3, 朝向: 0 }, 0.9), true);
  const 盆 = 骨位(骨架, 行人骨骼表.PELVIS);
  const 头 = 骨位(骨架, 行人骨骼表.HEAD);
  assert.ok(头.z - 盆.z < -0.05, `胸后仰必须让头落到骨盆后方，实测 Δz=${(头.z - 盆.z).toFixed(3)}`);
  assert.ok(头.y - 盆.y > 0.2, '头仍在骨盆上方');
  const 前臂左 = 骨位(骨架, 行人骨骼表.FOREARM_L);
  const 前臂右 = 骨位(骨架, 行人骨骼表.FOREARM_R);
  const 对照 = 建骨架();
  对照.reset(0, 0, 0, 零点, null);
  const 绑定左 = 骨位(对照, 行人骨骼表.FOREARM_L);
  const 绑定右 = 骨位(对照, 行人骨骼表.FOREARM_R);
  assert.ok(Math.hypot(前臂左.x - 绑定左.x, 前臂左.y - 绑定左.y, 前臂左.z - 绑定左.z) > 0.05, '左臂必须离开绑定位置');
  assert.ok(Math.hypot(前臂右.x - 绑定右.x, 前臂右.y - 绑定右.y, 前臂右.z - 绑定右.z) > 0.05, '右臂必须离开绑定位置');
});

test('街面司机编排_摆姿的骨盆高与朝向生效', () => {
  const 低 = 建骨架();
  低.reset(0, 0, 0, 零点, null);
  摆姿(低, 'draggedOut', 0.5, { x: 0, z: 0, 朝向: 0 }, 0.5);
  const 高 = 建骨架();
  高.reset(0, 0, 0, 零点, null);
  摆姿(高, 'draggedOut', 0.5, { x: 0, z: 0, 朝向: 0 }, 0.96);
  const Δ = 骨位(高, 行人骨骼表.PELVIS).y - 骨位(低, 行人骨骼表.PELVIS).y;
  assert.ok(Math.abs(Δ - 0.46) < 1e-3, `骨盆高差应等于 0.46m，实测 ${Δ.toFixed(3)}`);
  const 转 = 建骨架();
  转.reset(0, 0, 0, 零点, null);
  摆姿(转, 'draggedOut', 0.28, { x: 0, z: 0, 朝向: Math.PI / 2 }, 0.9);
  const 盆 = 骨位(转, 行人骨骼表.PELVIS);
  const 头 = 骨位(转, 行人骨骼表.HEAD);
  assert.ok(头.x - 盆.x < -0.05, '朝向 +X 时后仰的头应落在 -X 一侧');
});

test('街面司机编排_未知片段不回写骨架', () => {
  const 骨架 = 建骨架();
  骨架.reset(1, 2, 0.3, 零点, null);
  const 前 = 姿态快照(骨架);
  assert.equal(摆姿(骨架, '不存在的片段', 0.4, null), false);
  assert.deepEqual(姿态快照(骨架), 前);
});

test('街面司机编排_被拽骨盆高曲线首尾与座位/站姿一致', () => {
  assert.ok(Math.abs(被拽骨盆高(0) - 0.55) < 1e-6, '起点在驾驶座椅高度');
  assert.ok(被拽骨盆高(0.22) > 被拽骨盆高(0), '先被拽起');
  assert.ok(被拽骨盆高(0.78) < 0.5, '中段被拖低');
  assert.ok(被拽骨盆高(1) < 0.55 && 被拽骨盆高(1) > 0.45, '收尾仍偏低');
  assert.equal(被拽骨盆高(Number.NaN), 被拽骨盆高(0));
  assert.equal(被拽骨盆高(5), 被拽骨盆高(1));
});

test('街面司机编排_姿态表按司机上限回收最旧', () => {
  清空司机姿态();
  const 上限 = 街面叙事参数.司机上限;
  for (let i = 0; i <= 上限; i += 1) {
    登记司机姿态({ 目标id: `街面行人-${i}`, 落点: { x: i, z: 0 }, 起点: { x: 0, z: 0 }, 起手毫秒: 1000 + i, 时长毫秒: 1200 });
  }
  assert.equal(司机姿态数(), 上限, `被拽司机姿态条目必须有上限 ${上限}`);
  assert.equal(取司机姿态('街面行人-0'), null, '最旧的一条被回收');
  assert.ok(取司机姿态(`街面行人-${上限}`), '最新的一条保留');
  assert.equal(司机姿态挂点.数, 上限);
  清空司机姿态();
  assert.equal(司机姿态数(), 0);
});

test('街面司机编排_姿态表拒绝缺目标或缺点位并支持清除', () => {
  清空司机姿态();
  assert.equal(登记司机姿态({ 落点: { x: 0, z: 0 } }), null, '缺目标id 不登记');
  assert.equal(登记司机姿态({ 目标id: '街面行人-9' }), null, '缺落点不登记');
  assert.equal(登记司机姿态({ 目标id: '', 落点: { x: 0, z: 0 } }), null);
  const 条目 = 登记司机姿态({ 目标id: '街面行人-9', 落点: { x: 4, z: 5 }, 起手毫秒: 100, 时长毫秒: 900 })!;
  assert.equal(条目.起点X, 4, '缺起点时起点落点同一处');
  assert.equal(司机姿态数(), 1);
  assert.equal(清除司机姿态('街面行人-9'), true);
  assert.equal(清除司机姿态('街面行人-9'), false);
  assert.equal(司机姿态数(), 0);
});

test('街面司机编排_过期姿态被清扫', () => {
  清空司机姿态();
  登记司机姿态({ 目标id: '街面行人-1', 落点: { x: 0, z: 0 }, 起手毫秒: 0, 时长毫秒: 1000 });
  登记司机姿态({ 目标id: '街面行人-2', 落点: { x: 0, z: 0 }, 起手毫秒: 100000, 时长毫秒: 1000 });
  assert.equal(清理过期司机姿态(1200), 0, '未过期的保留');
  assert.equal(清理过期司机姿态(5000), 1, '过期的一条被清掉');
  assert.equal(司机姿态数(), 1);
  清空司机姿态();
});

test('街面司机编排_事件载荷到姿态请求的映射', () => {
  const 车 = { x: 4, z: 4, yaw: 0, bodyType: 'sedan', edge: {}, slot: 7 };
  const 请求 = 请求姿态(
    { 目标id: '街面行人-11', 动作状态: '被拽出', 片段: 'draggedOut', 世界点: { x: 5, y: 1.05, z: 4.4 }, 起手毫秒: 777, 时长毫秒: 1200 },
    { 车辆表: [车], 玩家: { x: 0, z: 0 } }
  )!;
  assert.equal(请求.目标id, '街面行人-11');
  assert.equal(请求.片段, 'draggedOut');
  assert.equal(请求.起手毫秒, 777);
  assert.equal(请求.时长毫秒, 1200);
  assert.ok(Math.abs(请求.起点.x - (4 + 0.36)) < 1e-6 && Math.abs(请求.起点.z - (4 - 0.52)) < 1e-6, `起点取就近街车驾驶座，实测 ${JSON.stringify(请求.起点)}`);
  assert.deepEqual(请求.落点, { x: 5, z: 4.4 });

  const 缺时长 = 请求姿态({ 目标id: '街面行人-12', 动作状态: '被拽出', 世界点: { x: 1, z: 1 } })!;
  assert.equal(缺时长.时长毫秒, 程序化时长秒('draggedOut') * 1000, '缺时长时取片段时长');
  assert.equal(缺时长.片段, 'draggedOut');

  const 载荷座位 = 请求姿态({ 目标id: '街面行人-13', 动作状态: '被拽出', 世界点: { x: 5, z: 4.4 }, 座位点: { x: 3.2, z: 3.1 } }, { 车辆表: [], 玩家: { x: 0, z: 0 } })!;
  assert.deepEqual(载荷座位.起点, { x: 3.2, z: 3.1 }, '无街车时优先取载荷座位点作起点');
  assert.equal(请求姿态({ 目标id: '街面行人-11', 动作状态: '受击重', 世界点: { x: 1, z: 1 } }), null, '只认被拽出');
  assert.equal(请求姿态({ 目标id: '街面行人-11', 动作状态: '被拽出' }), null, '缺世界点不接');
  assert.equal(请求姿态({ 动作状态: '被拽出', 世界点: { x: 1, z: 1 } }), null, '缺目标id不接');
});

test('街面司机编排_没有街车时按玩家反推起点', () => {
  const 落点 = { x: 10, z: 0 };
  const 起点 = 反推拽司机起点(落点, { x: 0, z: 0 });
  assert.ok(Math.abs(起点.x - 8.4) < 1e-6, `应回退 1.6m，实测 ${起点.x}`);
  assert.ok(Math.abs(起点.z) < 1e-9);
  const 无玩家 = 反推拽司机起点(落点, null);
  assert.deepEqual(无玩家, 落点);
  const 请求 = 请求姿态(
    { 目标id: '街面行人-3', 动作状态: '被拽出', 世界点: { x: 10, z: 0 }, 起手毫秒: 1, 时长毫秒: 1200 },
    { 车辆表: [], 玩家: { x: 0, z: 0 } }
  )!;
  assert.ok(Math.abs(请求.起点.x - 8.4) < 1e-6);
});

test('街面司机编排_没有街车时优先取事件载荷的车辆坐标作起点', () => {
  const 请求 = 请求姿态(
    { 目标id: '街面行人-21', 动作状态: '被拽出', 片段: 'draggedOut', 世界点: { x: 10, z: 0 }, 车辆点: { x: 7.2, z: 0.5, 朝向: 0 }, 起手毫秒: 1, 时长毫秒: 1000 },
    { 车辆表: [], 玩家: { x: 0, z: 0 } }
  )!;
  assert.ok(请求, '带车辆点的请求必须可映射');
  assert.ok(Math.abs(请求.起点.x - 7.2) < 1e-6, `起点应取载荷车辆坐标，实测 ${请求.起点.x}`);
  assert.ok(Math.abs(请求.起点.z - 0.5) < 1e-6);
  const 残缺 = 请求姿态(
    { 目标id: '街面行人-22', 动作状态: '被拽出', 片段: 'draggedOut', 世界点: { x: 10, z: 0 }, 车辆点: { x: Number.NaN, z: 0 }, 起手毫秒: 1, 时长毫秒: 1000 },
    { 车辆表: [], 玩家: { x: 0, z: 0 } }
  )!;
  assert.ok(Math.abs(残缺.起点.x - 8.4) < 1e-6, '非法车辆点回退反推');
});

test('街面司机编排_最近街车忽略已移除车辆与超半径', () => {
  const 表 = [
    { x: 0, z: 0, edge: null, slot: 1 },
    { x: 5, z: 0, edge: {}, slot: 2 },
    { x: 6.5, z: 0, edge: {}, slot: 3 }
  ];
  assert.equal((找街车(表, { x: 5.2, z: 0 }) as { slot: number }).slot, 2);
  assert.equal(找街车(表, { x: 60, z: 0 }), null, '超半径没有车');
  assert.equal(找街车([], { x: 0, z: 0 }), null);
  assert.equal(找街车(表, { x: Number.NaN, z: 0 }), null);
  assert.equal(找街车(null as never, { x: 0, z: 0 }), null);
});

test('街面司机编排_驾驶上车与拽司机片段时长来自程序化动作', () => {
  assert.equal(程序化时长秒('draggedOut'), 1);
  assert.equal(程序化时长秒('enterVehicle'), 1.2);
  assert.equal(程序化时长秒('不存在的片段'), 0);
});

test('街面司机编排_骨架按进度从座位走到落点并在起身后交还', async () => {
  清空司机姿态();
  const 骨架 = 建骨架();
  骨架.reset(0, 0, 0, 零点, null);
  const 现在 = performance.now();
  const 条目 = 登记司机姿态({ 目标id: '街面行人-77', 落点: { x: 2.4, z: 0 }, 起点: { x: 0, z: 0 }, 起手毫秒: 现在, 时长毫秒: 400 })!;
  assert.equal(条目.起点X, 0);
  const 位置: number[] = [];
  for (let 次 = 0; 次 < 6; 次 += 1) {
    更新骨架(骨架, 0.016, 2.4, 0, { 编号: '街面行人-77' });
    位置.push(骨架.x);
    await new Promise(完成 => setTimeout(完成, 60));
  }
  assert.ok(位置[0] < 位置[位置.length - 1], `被拽出必须从座位往落点移动，实测 ${位置.map(值 => 值.toFixed(2)).join(' → ')}`);
  assert.ok(位置[0] < 1.2 && 位置[位置.length - 1] > 1.6, '起点在座位、收尾贴近落点');
  assert.ok(骨架.姿态片段 === 'draggedOut', `骨架必须在播 draggedOut，实测 ${骨架.姿态片段}`);
  assert.ok(骨架.pelvisY > 0);
  assert.equal(司机姿态挂点.目标id, '街面行人-77');
  await new Promise(完成 => setTimeout(完成, 700));
  更新骨架(骨架, 0.016, 2.4, 0, { 编号: '街面行人-77' });
  assert.ok(骨架.姿态片段 === 'draggedOut' || 骨架.placed === false, '起身阶段仍归姿态通道管');
  清空司机姿态();
});
