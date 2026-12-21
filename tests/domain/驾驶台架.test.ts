import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 组装车辆输入, 步进玩家车辆 } from '../../client/world/js/控制器.js';
import { 创建车辆手感, 取车辆极速, 取改装倍率 } from '../../client/world/js/车辆手感.js';
import { 推进朝向移动, 推进移动 } from '../../client/world/js/移动朝向.js';
import { 塑造车辆输入, 输入斜坡默认, 输入斜坡范围 } from '../../shared/domain/手感参数.js';
import {
  初始车辆状态, 步进车辆状态, 抓地限舵角, 取车辆参数按车型, 驱动常量, 默认调校倍率,
  type 车辆状态
} from '../../shared/domain/车辆驱动模型.js';
import { 辅助默认, 辅助关闭, 稳定常量, 稳定介入量, 稳定修正系数, 稳定适用度, 回正可介入 } from '../../shared/domain/驾驶辅助.js';

const 样本 = (值: Record<string, number | boolean>) => Object.freeze(值) as never;

const 读 = (相对: string) => readFileSync(new URL(`../../${相对}`, import.meta.url), 'utf8');

const 写集文件 = [
  'client/world/js/车辆手感.js',
  'client/world/js/车辆物理.js',
  'client/world/js/控制器.js',
  'client/world/js/车辆姿态.js',
  'client/world/js/移动朝向.js',
  'shared/domain/车辆驱动模型.ts',
  'shared/domain/手感参数.ts',
  'shared/domain/驾驶辅助.ts'
];

const 步长 = 1 / 60;
const 车型 = 'taxi';
const 参数 = 取车辆参数按车型(车型);

function 建台架(初速 = 0) {
  let 状态: 车辆状态 = Object.freeze({
    ...初始车辆状态(参数),
    纵向速度: 初速,
    前轮角速度: 初速 / 参数.车轮半径,
    后轮角速度: 初速 / 参数.车轮半径,
    挡位: 初速 > 0 ? 3 : 1
  });
  const 实体: {
    speed: number;
    车辆型号: string;
    heading: number;
    position: { x: number; y: number; z: number };
    heaveVel: number;
    驾驶输入: ReturnType<typeof 塑造车辆输入> | null;
    mesh: { rotation: { order: string; x: number; y: number; z: number } };
  } = {
    speed: 初速,
    车辆型号: 车型,
    heading: 0,
    position: { x: 0, y: 0, z: 0 },
    heaveVel: 0,
    驾驶输入: null,
    mesh: { rotation: { order: '', x: 0, y: 0, z: 0 } }
  };
  const 手感 = 创建车辆手感({ 控制: { 车辆过弯需求: () => 0 } });
  const 缓存 = { 油门: 0, 刹车: 0, 转向: 0, 手刹: false, 倒车: false };
  const 轨迹 = { 前轮角: [] as number[], 侧向: [] as number[], 纵向: [] as number[], 横滚: [] as number[], 稳定介入: [] as boolean[], 打滑: [] as number[] };
  function 跑(帧数: number, 按键: Record<string, number | boolean>, 记录 = true): 车辆状态 {
    for (let 帧 = 0; 帧 < 帧数; 帧 += 1) {
      const 目标 = 组装车辆输入(按键, 状态.纵向速度);
      const 输入 = 塑造车辆输入(实体.驾驶输入, 目标, 步长, 输入斜坡默认, 缓存);
      实体.驾驶输入 = 输入;
      const 结果 = 步进玩家车辆(状态, 输入, 车型, 步长, 辅助默认, 默认调校倍率);
      状态 = 结果.状态 as 车辆状态;
      实体.speed = 状态.纵向速度;
      实体.position.x = 状态.x;
      实体.position.z = 状态.z;
      const 输出 = 手感.步进(步长, 实体, 结果.遥测);
      if (输出.速度锁定 !== null) {
        状态 = Object.freeze({ ...状态, 纵向速度: 输出.速度锁定, 侧向速度: 0 });
        实体.speed = 状态.纵向速度;
      }
      手感.应用渲染姿态(实体);
      if (记录) {
        轨迹.前轮角.push(状态.前轮角);
        轨迹.侧向.push(结果.遥测.侧向加速度);
        轨迹.纵向.push(状态.纵向速度);
        轨迹.横滚.push(实体.mesh.rotation.z);
        轨迹.稳定介入.push(结果.遥测.稳定介入);
        轨迹.打滑.push(输出.打滑);
      }
    }
    return 状态;
  }
  return { 取状态: () => 状态, 实体, 手感, 跑, 轨迹 };
}

test('单一权威_写集内没有任何第二套 rAF 推进车辆', () => {
  for (const 文件 of 写集文件) {
    const 源 = 读(文件);
    assert.ok(!源.includes('requestAnimationFrame'), `${文件} 不得自带 rAF 推进车辆`);
    assert.ok(!源.includes('setAnimationLoop'), `${文件} 不得自带渲染循环`);
  }
});

test('单一权威_车辆物理只剩碰撞几何且导入无副作用', () => {
  const 源 = 读('client/world/js/车辆物理.js');
  assert.ok(!源.includes('安装车辆手感'), '车辆物理不得在导入时安装车辆手感');
  assert.ok(!源.includes('步进载具驱动'), '车辆物理不得留存第二套驱动步进');
  assert.ok(!源.includes('步进车辆状态'), '车辆物理不得直接积分车辆');
  assert.ok(!源.includes('WeakMap'), '第二套驱动状态表必须删除');
  for (const 名 of ['车辆接触', '解算车辆接触', '扫掠车辆接触', '载具冲击速度']) {
    assert.ok(源.includes(名), `碰撞几何 ${名} 必须保留`);
  }
});

test('单一权威_玩家车只有一个积分调用点且手感不写物理量', () => {
  const 控制器源 = 读('client/world/js/控制器.js');
  const 调用点 = 控制器源.split('步进玩家车辆(').length - 1;
  assert.equal(调用点, 2, `步进玩家车辆 只允许「定义 + 一处调用」，实际出现 ${调用点} 次`);
  assert.ok(控制器源.includes('this.车辆手感()'), '车辆手感必须由控制器驱动');
  assert.ok(控制器源.includes('手感.步进(dt, c, 遥测)'), '手感每个固定步由控制器推进一次');
  const 手感源 = 读('client/world/js/车辆手感.js');
  assert.ok(!手感源.includes('.position.x +='), '车辆手感不得改写位置');
  assert.ok(!手感源.includes('.position.z +='), '车辆手感不得改写位置');
  assert.ok(!手感源.includes('实体.speed ='), '车辆手感不得直接改写速度，只能回报速度锁定');
  assert.ok(手感源.includes('输出.速度锁定'), '速度锁定必须经由输出回报');
});

test('单一权威_子步按模型上限推导且姿态只落地一次', () => {
  const 源 = 读('client/world/js/控制器.js');
  assert.ok(源.includes('Math.ceil(dt / 车辆驱动常量.最大子步秒)'), '子步数必须按模型子步上限推导');
  assert.ok(!源.includes('Math.ceil(dt * 120)'), '不许再按 120Hz 猜子步');
  assert.ok(!源.includes('this.poseCharacters(dt'), '控制器内不得重复推进动画（主入口每步已调一次）');
  const 派生 = 源.indexOf('标记瞬移(ent);');
  const 落地 = 源.lastIndexOf('ent.mesh.position.copy(ent.position);');
  assert.ok(派生 > 0 && 落地 > 派生, '传送必须先打瞬移标记再写网格');
});

test('输入连续化_组装车辆输入保留布尔兼容同时接受模拟量', () => {
  const 全开 = 组装车辆输入({ forward: true }, 0);
  assert.equal(全开.油门, 1);
  const 半开 = 组装车辆输入({ forward: 0.5 }, 0);
  assert.ok(Math.abs(半开.油门 - 0.5) < 1e-9, `模拟油门必须原样透传，实际 ${半开.油门}`);
  const 半舵 = 组装车辆输入({ left: 0.4, right: 0.1 }, 0);
  assert.ok(Math.abs(半舵.转向 - 0.3) < 1e-9, `转向必须按量相减，实际 ${半舵.转向}`);
  const 刹车 = 组装车辆输入({ backward: true }, 30);
  assert.equal(刹车.刹车, 1);
  assert.equal(刹车.油门, 0);
});

test('输入连续化_斜坡按时间积分且有升快降慢的不对称', () => {
  const 空 = { 油门: 0, 刹车: 0, 转向: 0, 手刹: false, 倒车: false };
  const 满 = { 油门: 1, 刹车: 0, 转向: 1, 手刹: false, 倒车: false };
  let 步进 = 空;
  let 到达帧 = -1;
  for (let 帧 = 0; 帧 < 120; 帧 += 1) {
    步进 = 塑造车辆输入(步进, 满, 步长);
    if (到达帧 < 0 && 步进.油门 >= 1) 到达帧 = 帧;
  }
  assert.ok(到达帧 > 0, '油门不许一帧打满');
  const 期望帧 = Math.ceil(1 / 输入斜坡默认.油门升起 / 步长);
  assert.ok(Math.abs(到达帧 + 1 - 期望帧) <= 1, `油门升起应约 ${期望帧} 帧，实际 ${到达帧 + 1}`);
  const 释放帧 = Math.ceil(1 / 输入斜坡默认.油门释放 / 步长);
  assert.ok(释放帧 < 期望帧, '松油门必须比踩油门快');
  assert.equal(输入斜坡范围.油门升起.最小 > 0, true);
});

test('输入连续化_斜坡不分配新对象且非法间隔保持原值', () => {
  const 缓存 = { 油门: 0, 刹车: 0, 转向: 0, 手刹: false, 倒车: false };
  const 首 = 塑造车辆输入(null, { 油门: 1 }, 步长, 输入斜坡默认, 缓存);
  assert.equal(首, 缓存, '传入输出对象时必须原地复用');
  const 保持 = 塑造车辆输入(首, { 油门: 0 }, Number.NaN, 输入斜坡默认, 缓存);
  assert.equal(保持.油门, 首.油门, '非法间隔不得推进斜坡');
  const 反向 = 塑造车辆输入({ ...缓存, 转向: 1 }, { 转向: -1 }, 步长, 输入斜坡默认, 缓存);
  assert.ok(反向.转向 < 1, '反向打舵必须经过中位而不是跳变');
});

test('输入连续化_台架首帧不出现二值跳变', () => {
  const 台 = 建台架(0);
  const 首帧前 = 台.取状态().纵向速度;
  台.跑(1, { forward: 1 });
  const 一帧 = 台.取状态().纵向速度 - 首帧前;
  const 满油 = 建台架(0);
  满油.跑(30, { forward: 1 });
  const 三十帧 = (满油.取状态().纵向速度 - 首帧前) / 30;
  assert.ok(一帧 < 三十帧 * 3, `首帧加速 ${一帧.toFixed(3)} 不得远超巡航期均值 ${三十帧.toFixed(3)}`);
  assert.ok(一帧 > 0, '首帧仍必须有响应');
});

test('转向限幅_满舵角随速度下降且低速退化为机械最大舵角', () => {
  const 低速 = 抓地限舵角(参数, 1);
  assert.ok(Math.abs(低速 - 参数.最大舵角) < 1e-9, '低速必须给到机械最大舵角');
  let 前值 = Infinity;
  for (const 速 of [4, 8, 12, 20, 30, 40, 50]) {
    const 限 = 抓地限舵角(参数, 速);
    assert.ok(限 <= 前值 + 1e-9, `${速} m/s 的限舵角不得反弹`);
    前值 = 限;
  }
  const 三十 = 抓地限舵角(参数, 30);
  const 机械 = 参数.最大舵角 / (1 + 参数.速度敏感转向 * 30);
  assert.ok(机械 / 三十 > 5, `30 m/s 机械限 ${机械.toFixed(4)} 与抓地限 ${三十.toFixed(4)} 必须差出数倍`);
});

test('转向限幅_满舵台架全程不越过抓地上限也不失速', () => {
  for (const 初速 of [10, 20, 30, 40]) {
    const 台 = 建台架(初速);
    台.跑(360, { forward: 0.5, left: 1 });
    const 最大舵 = Math.max(...台.轨迹.前轮角.map(Math.abs));
    const 最大侧 = Math.max(...台.轨迹.侧向.map(Math.abs));
    const 最小纵 = Math.min(...台.轨迹.纵向);
    const 限 = 抓地限舵角(参数, 初速);
    assert.ok(最大舵 <= 限 * 1.35, `${初速} m/s 前轮角 ${最大舵.toFixed(4)} 越过限舵 ${限.toFixed(4)} 太多`);
    assert.ok(最大侧 <= 参数.轮胎前.侧向峰值 * 驱动常量.重力 * 1.35, `${初速} m/s 侧向 ${最大侧.toFixed(2)} 超出抓地量级`);
    assert.ok(最小纵 > 初速 * 0.7, `${初速} m/s 满舵六秒不该掉到 ${最小纵.toFixed(2)}`);
    assert.ok(台.轨迹.横滚.every(角 => Math.abs(角) < 1.2), '满舵侧倾不得越过翻覆阈值');
  }
});

test('转向限幅_手刹仍能把后轴甩出去', () => {
  const 台 = 建台架(20);
  台.跑(90, { forward: 0.2, left: 1, up: true });
  const 末 = 台.取状态();
  assert.ok(Math.abs(末.侧向速度) > 4, `手刹漂移侧向 ${末.侧向速度.toFixed(2)} 太小`);
});

test('辅助兜底_稳定只在死区外介入且回正让位于驾驶员', () => {
  assert.equal(稳定介入量(稳定常量.介入阈值 * 0.9, 辅助默认.车身稳定), 0, '死区内不得介入');
  assert.equal(稳定适用度(参数.轮胎后.峰值滑移角 * 0.6, 参数.轮胎后.峰值滑移角, 辅助默认.车身稳定), 0, '后轴未到峰值前不得介入');
  assert.equal(稳定适用度(参数.轮胎后.峰值滑移角 * 2, 参数.轮胎后.峰值滑移角, 辅助默认.车身稳定), 1, '后轴深滑必须满额介入');
  assert.equal(稳定介入量(0.4, 辅助关闭.车身稳定), 0, '关闭后不得介入');
  const 超 = 稳定介入量(稳定常量.介入阈值 + 0.2, 辅助默认.车身稳定);
  assert.ok(超 > 0, '死区外必须有介入量');
  assert.ok(Math.abs(稳定修正系数(超, 20, 辅助默认.车身稳定)) > 0);
  assert.equal(回正可介入(0.6, 辅助默认.自动回正), false, '驾驶员按住方向盘时自动回正必须让位');
  assert.equal(回正可介入(0, 辅助默认.自动回正), true, '松手后自动回正必须接手');
});

test('辅助兜底_抓地内定常过弯零介入而甩尾才介入', () => {
  const 定常 = 建台架(20);
  定常.跑(240, { forward: 0.35, left: 0.45 });
  const 介入帧 = 定常.轨迹.稳定介入.filter(Boolean).length;
  assert.equal(介入帧, 0, `抓地内定常过弯不该触发车身稳定，实际 ${介入帧} 帧`);
  const 甩尾 = 建台架(20);
  甩尾.跑(90, { forward: 0.2, left: 1, up: true });
  assert.ok(甩尾.轨迹.稳定介入.some(Boolean), '真正甩尾时车身稳定必须介入');
});

test('辅助兜底_按住方向盘时前轮角不被回正拉回', () => {
  const 按舵 = 建台架(15);
  按舵.跑(120, { forward: 0.3, left: 1 });
  const 按住舵角 = 按舵.取状态().前轮角;
  const 松手 = 建台架(15);
  松手.跑(60, { forward: 0.3, left: 1 });
  const 松手前 = 松手.取状态().前轮角;
  松手.跑(30, { forward: 0.3 });
  const 松手后 = 松手.取状态().前轮角;
  assert.ok(Math.abs(按住舵角) > 抓地限舵角(参数, 15) * 0.5, `按住方向盘必须保持舵角，实际 ${按住舵角.toFixed(4)}`);
  assert.ok(Math.abs(松手后) < Math.abs(松手前) * 0.9, `松手后舵角必须回落，${松手前.toFixed(4)} → ${松手后.toFixed(4)}`);
});

test('姿态遥测分离_姿态是独立状态且不吃服务端快照', () => {
  const 实体 = { speed: 20, 车辆型号: 车型, heading: 0, position: { x: 0, y: 0, z: 0 }, mesh: { rotation: { order: '', x: 0, y: 0, z: 0 } } };
  const 手感 = 创建车辆手感({ 控制: { 车辆过弯需求: () => 6 } });
  const 遥测 = 样本({ 速度: 20, 横摆角速度: 0.3, 纵向加速度: 0, 侧向加速度: 6, 后侧偏角: 0.02, 后滑移率: 0.01, 漂移: false, 稳定介入: false });
  const 输出 = 手感.步进(步长, 实体, 遥测);
  assert.notEqual(输出.姿态, 遥测, '渲染姿态与车辆遥测不得是同一份状态');
  assert.ok(Object.isFrozen(遥测), '遥测必须保持冻结，不被姿态写穿');
  const 首帧 = 输出.姿态;
  实体.position.x = 120;
  实体.position.z = -80;
  实体.heading = 2.4;
  手感.步进(步长, 实体, 遥测);
  assert.notEqual(手感.状态().姿态, 首帧, '姿态必须自行推进');
  const 静止 = 创建车辆手感({ 控制: { 车辆过弯需求: () => 0 } });
  const 空遥测 = 样本({ 速度: 0, 横摆角速度: 0, 纵向加速度: 0, 侧向加速度: 0, 后侧偏角: 0, 后滑移率: 0, 漂移: false, 稳定介入: false });
  静止.步进(步长, 实体, 空遥测);
  const 姿态前 = 静止.状态().姿态;
  实体.position.x = -300;
  静止.步进(步长, 实体, 空遥测);
  assert.deepEqual(静止.状态().姿态, 姿态前, '服务端快照移动位置不得推动渲染姿态');
});

test('姿态遥测分离_姿态由遥测驱动且落到位移之外的渲染节点', () => {
  const 实体 = { speed: 20, 车辆型号: 车型, heading: 0, position: { x: 0, y: 0, z: 0 }, mesh: { rotation: { order: '', x: 0, y: 0, z: 0 } } };
  const 手感 = 创建车辆手感({ 控制: { 车辆过弯需求: () => 0 } });
  const 低 = 样本({ 速度: 20, 横摆角速度: 0.2, 纵向加速度: 0, 侧向加速度: 2, 后侧偏角: 0, 后滑移率: 0, 漂移: false, 稳定介入: false });
  const 高 = 样本({ 速度: 20, 横摆角速度: 0.2, 纵向加速度: 4, 侧向加速度: 9, 后侧偏角: 0, 后滑移率: 0, 漂移: false, 稳定介入: false });
  for (let 帧 = 0; 帧 < 90; 帧 += 1) 手感.步进(步长, 实体, 低);
  const 低横滚 = Math.abs(手感.状态().姿态.横滚);
  for (let 帧 = 0; 帧 < 90; 帧 += 1) 手感.步进(步长, 实体, 高);
  const 高横滚 = Math.abs(手感.状态().姿态.横滚);
  assert.ok(高横滚 > 低横滚 + 0.05, `侧向加速度必须推动侧倾，${低横滚.toFixed(3)} → ${高横滚.toFixed(3)}`);
  手感.应用渲染姿态(实体);
  assert.equal(实体.mesh.rotation.order, 'YXZ');
  assert.ok(Math.abs(实体.mesh.rotation.z) > 0.01, '翻覆层写到网格自转，不与悬挂层争同一节点');
});

test('姿态遥测分离_翻覆只回报速度锁定由权威方执行', () => {
  const 实体 = { speed: 12, 车辆型号: 车型, heading: 0, position: { x: 0, y: 0, z: 0 }, heaveVel: 0, mesh: { rotation: { order: '', x: 0, y: 0, z: 0 } } };
  const 手感 = 创建车辆手感({ 控制: { 车辆过弯需求: () => 0 } });
  const 遥测 = 样本({ 速度: 12, 横摆角速度: 0, 纵向加速度: 0, 侧向加速度: 0, 后侧偏角: 0, 后滑移率: 0, 漂移: false, 稳定介入: false });
  手感.设置姿态(2.6, 0);
  const 输出 = 手感.步进(步长, 实体, 遥测);
  assert.equal(输出.朝天, true);
  assert.equal(输出.速度锁定, 0, '四轮朝天必须回报速度归零');
  assert.equal(实体.speed, 12, '手感不得自己改速度，必须由控制器执行');
});

test('步行_参照系换成角色朝向而不是镜头', () => {
  const 基础 = { dt: 1 / 60, 速度: { x: 0, z: 0 }, 输入: { 前进: 1, 后退: 0, 左移: 0, 右移: 0 }, 速度上限: 4 };
  const 朝向 = Math.PI / 2;
  let 累计 = { x: 0, z: 0 };
  for (let 帧 = 0; 帧 < 120; 帧 += 1) {
    const 推 = 推进朝向移动({ ...基础, 朝向, 速度: 累计 });
    累计 = { x: 推.速度x, z: 推.速度z };
  }
  assert.ok(Math.abs(累计.x - 4) < 0.2, `朝向 π/2 跑满必须贴 +x 上限，实际 ${累计.x.toFixed(3)}`);
  assert.ok(Math.abs(累计.z) < 0.2, `朝向 π/2 跑满不该有 z 速度，实际 ${累计.z.toFixed(3)}`);
  const 横移 = 推进朝向移动({ ...基础, 朝向, 速度: { x: 4, z: 0 }, 输入: { 前进: 0, 后退: 0, 左移: 0, 右移: 1 } });
  assert.ok(Math.abs(横移.速度z) > 0, 'Q/E 必须沿角色朝向的侧轴平移');
  const 镜头相对 = 推进移动({ ...基础, 朝向, 速度: { x: 0, z: 0 }, 相机偏航: 0 });
  assert.ok(Math.abs(推进朝向移动({ ...基础, 朝向 }).速度x - 镜头相对.速度x) > 0.3, '朝向相对与镜头相对必须真的不同');
  const 控制器源 = 读('client/world/js/控制器.js');
  assert.ok(控制器源.includes('推进朝向移动('), '控制器必须用朝向相对推进');
  assert.ok(!控制器源.includes('相机偏航,\n      dt,'), 'updatePerson 不得再传镜头偏航');
});

test('手感_极速与改装倍率仍从车辆手感导出', () => {
  assert.ok(取车辆极速(车型) > 30);
  const 改装 = { 引擎: 5, 变速箱: 4 };
  assert.ok(取改装倍率(改装).加速度 > 1.2);
  assert.ok(取车辆极速(车型, 改装) > 取车辆极速(车型));
});

test('手感_扶正只在按住到时长后生效且由固定步累计', () => {
  const 实体 = { speed: 0, 车辆型号: 车型, heading: 0, position: { x: 0, y: 0, z: 0 }, heaveVel: 0, mesh: { rotation: { order: '', x: 0, y: 0, z: 0 } } };
  const 手感 = 创建车辆手感({ 控制: { 车辆过弯需求: () => 0 } });
  const 遥测 = 样本({ 速度: 0, 横摆角速度: 0, 纵向加速度: 0, 侧向加速度: 0, 后侧偏角: 0, 后滑移率: 0, 漂移: false, 稳定介入: false });
  手感.设置姿态(1.3, 0);
  手感.设置扶正按住(true);
  const 需要帧 = Math.ceil((手感.扶正需要 / 1000) / 步长);
  for (let 帧 = 0; 帧 < 需要帧 - 4; 帧 += 1) 手感.步进(步长, 实体, 遥测);
  assert.equal(手感.状态().扶正中, false, '不到时长不得开始扶正');
  for (let 帧 = 0; 帧 < 8; 帧 += 1) 手感.步进(步长, 实体, 遥测);
  assert.equal(手感.状态().扶正中, true, '按住到时长必须开始扶正');
  for (let 帧 = 0; 帧 < 90; 帧 += 1) 手感.步进(步长, 实体, 遥测);
  assert.ok(Math.abs(手感.状态().姿态.横滚) < 0.02, '扶正结束必须回正');
});

test('步进车辆状态_抓地限舵角与输入死区口径一致', () => {
  const 初 = Object.freeze({ ...初始车辆状态(参数), 纵向速度: 30, 前轮角速度: 30 / 参数.车轮半径, 后轮角速度: 30 / 参数.车轮半径, 挡位: 4 });
  const 结果 = 步进车辆状态(初, { 油门: 1, 刹车: 0, 转向: 1 }, 参数, 辅助默认, 步长, 默认调校倍率);
  assert.ok(Math.abs(结果.状态.前轮角) <= 抓地限舵角(参数, 30) + 1e-6, '单步之后前轮角必须仍在限舵内');
  assert.ok(Math.abs(驱动常量.转向死区) > 0, '转向死区必须是显式常量');
});
