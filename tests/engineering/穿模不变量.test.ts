import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { 动作姿态, 坐姿腿角, 程序化动作定义 } from '../../client/world/js/程序化动作.js';
import { 概念车锚点, 默认站立髋高米, 街车驾驶座表, 门外净距米, 取街车驾驶座, 取座位锚点, 座位清单 } from '../../shared/domain/载具锚点.js';
import { 上下车进度, 上下车越槛抬升米, 上下车端点 } from '../../shared/domain/动画过渡.js';
import { 行人骨架, 行人骨骼表, 被拽骨盆高, 行人鞋底最低, 登记司机姿态, 清空司机姿态, 司机姿态挂点 } from '../../client/world/js/行人.js';

type 姿态项 = readonly [string, string, number];
const 取 = (姿态: readonly 姿态项[], 骨: string, 轴: string): number =>
  姿态.find(项 => 项[0] === 骨 && 项[1] === 轴)?.[2] ?? 0;
const 根 = process.cwd();
const 读源 = (相对: string) => fs.readFileSync(path.join(根, 相对), 'utf8');

test('不变量1_门禁以近景 CarConcept 真源量测锚点并校验回退壳', () => {
  const 门禁 = 读源('scripts/穿模门禁.mjs');
  assert.equal(门禁.includes("public/models/CarConcept.glb"), true, '门禁必须加载近景 CarConcept.glb');
  assert.equal(门禁.includes("require('draco3d')"), true, '门禁必须用 draco3d 解码近景 Draco 压缩');
  assert.equal(门禁.includes('KHR_draco_mesh_compression'), true, '门禁必须处理 Draco 压缩扩展');
  assert.equal(门禁.includes('InteriorCage'), true, '门禁必须量测近景顶内');
  assert.equal(门禁.includes('InteriorFloormats'), true, '门禁必须量测近景地板');
  assert.equal(门禁.includes('InteriorDashMid'), true, '门禁必须量测近景仪表台');
  assert.equal(门禁.includes('BodyDoorLColor1'), true, '门禁必须量测近景车门内沿与开口');
  assert.equal(门禁.includes('InteriorSteeringWheel0'), true, '门禁必须量测近景方向盘');
  assert.equal(门禁.includes('InteriorPedalAccel'), true, '门禁必须量测近景踏板');
  assert.equal(门禁.includes('InteriorSeatsColor1'), true, '门禁必须量测近景坐垫与靠背');
  assert.equal(门禁.includes("public/models/CarConcept-回退.glb"), true, '门禁必须保留回退壳校验');
  assert.equal(门禁.includes('前座靠背'), true, '门禁必须校验前座靠背剖面');
  assert.equal(门禁.includes('后座靠背'), true, '门禁必须校验后座靠背剖面');
  assert.equal(门禁.includes('臀最低'), true, '门禁必须校验骨盆贴坐垫');
  assert.equal(门禁.includes('手距轮心'), true, '门禁必须校验手到方向盘');
  assert.equal(门禁.includes('脚z最大'), true, '门禁必须校验脚到踏板/仪表台');
  assert.equal(门禁.includes('越车门内沿'), true, '门禁必须校验非驾驶座不越车门内沿');
  assert.equal(门禁.includes("'left'"), true, '门禁必须扫描左座坐姿');
  assert.equal(门禁.includes("'rear'"), true, '门禁必须扫描后排中座坐姿');
  assert.equal(门禁.includes('后排靠背'), true, '门禁必须量测后排靠背剖面');
  assert.equal(门禁.includes('车内头顶'), true, '门禁必须校验上下车头顶');
  assert.equal(门禁.includes('门外脚底'), true, '门禁必须校验门外脚底');
});

test('不变量2_锚点与近景真源数值一致且座位落在坐垫内', () => {
  const 锚 = 概念车锚点;
  assert.equal(锚.车体半宽米, 1.403);
  assert.equal(锚.车顶内饰高米, 1.315);
  assert.equal(锚.车顶外沿高米, 1.351);
  assert.equal(锚.地板高米, 0.297);
  assert.equal(锚.门槛高米, 0.38);
  assert.equal(锚.仪表台z, 1.076);
  assert.equal(锚.车门内沿x, 0.82);
  assert.equal(锚.车长半米, 2.25);
  assert.ok(锚.座位.前后米 >= 0.25 && 锚.座位.前后米 <= 0.50, '座位必须落在近景前座坐垫 z 0.25..0.50 内');
  assert.ok(锚.座位.骨盆高米 - 锚.座位.坐垫高米 >= 0.08 && 锚.座位.骨盆高米 - 锚.座位.坐垫高米 <= 0.12, '骨盆与坐垫间距 8..12cm');
  assert.ok(锚.副驾.侧移米 >= 0.30 && 锚.副驾.侧移米 <= 0.81, '副驾必须落在近景后座 x 0.30..0.81 内');
  assert.ok(锚.副驾.侧移米 + 0.283 < 锚.车门内沿x, '副驾脚宽不得越车门内沿');
  assert.ok(锚.副驾.前后米 >= -0.50 && 锚.副驾.前后米 <= -0.35, '副驾必须落在近景后座坐垫 z -0.50..-0.35 内');
  assert.ok(锚.方向盘.y > 锚.座位.骨盆高米 && 锚.方向盘.y < 锚.车顶内饰高米, '方向盘高度落在骨盆与顶内之间');
  assert.ok(锚.踏板.油门[1] > 锚.地板高米 && 锚.踏板.油门[1] < 锚.座位.骨盆高米, '踏板落在地板与骨盆之间');
  assert.ok(锚.踏板.油门[2] > 锚.方向盘.z, '踏板比方向盘更靠前');
});

test('不变量3_坐姿骨盆贴坐垫且头顶留出顶内余量', () => {
  const 锚 = 概念车锚点;
  for (const [动作, 座] of [['vehicleDrive', 锚.座位], ['vehiclePassenger', 锚.副驾]] as const) {
    for (const 相位 of [0, 0.25, 0.5, 0.75]) {
      const 姿态 = 动作姿态(动作, 相位) as 姿态项[];
      const 髋偏移 = 取(姿态, 'Hips', '高度');
      const 骨盆高 = 默认站立髋高米 + 髋偏移;
      assert.ok(Math.abs(骨盆高 - 座.骨盆高米) < 0.02, `${动作}/${相位} 骨盆 ${骨盆高.toFixed(3)} 应落到座位锚点 ${座.骨盆高米}`);
      const 头顶估算 = 骨盆高 + 0.55;
      assert.ok(头顶估算 <= 锚.车顶内饰高米 - 0.05, `${动作}/${相位} 头顶估算 ${头顶估算.toFixed(3)} 超过顶内-0.05`);
    }
  }
  const 驾驶 = 动作姿态('vehicleDrive', 0) as 姿态项[];
  const 后仰 = -(取(驾驶, 'Spine', '前后') + 取(驾驶, 'Chest', '前后')) * Math.PI / 180;
  const 低头 = (取(驾驶, 'Neck', '前后') + 取(驾驶, 'Head', '前后')) * Math.PI / 180;
  assert.ok(Math.abs(后仰 - 锚.座位.靠背后仰弧度) < 0.01, `坐姿后仰 ${后仰}`);
  assert.ok(Math.abs(低头 - 锚.座位.颈部前倾弧度) < 0.01, `坐姿低头 ${低头}`);
});

test('不变量4_坐姿手脚落位与驾驶乘客手位区分', () => {
  const 锚 = 概念车锚点;
  const 驾驶 = 动作姿态('vehicleDrive', 0) as 姿态项[];
  const 乘客 = 动作姿态('vehiclePassenger', 0) as 姿态项[];
  assert.ok(取(驾驶, 'UpperArm_L', '前后') <= -40, '驾驶双手应前伸扶方向盘');
  assert.ok(Math.abs(取(乘客, 'UpperArm_L', '前后')) < Math.abs(取(驾驶, 'UpperArm_L', '前后')), '乘客手放膝上，不扶方向盘');
  assert.ok(取(驾驶, 'UpperLeg_L', '前后') <= -100, '坐姿大腿前屈到水平以上');
  const 小腿 = 取(驾驶, 'LowerLeg_L', '前后');
  assert.ok(小腿 >= 30 && 小腿 <= 80, `坐姿小腿应下屈到脚落地板附近，实测 ${小腿}`);
  assert.ok(取(驾驶, 'Foot_L', '前后') + 小腿 + 取(驾驶, 'UpperLeg_L', '前后') > -20 && 取(驾驶, 'Foot_L', '前后') + 小腿 + 取(驾驶, 'UpperLeg_L', '前后') < 20, '坐姿脚掌应接近水平落地');
  assert.ok(锚.方向盘.半径米 > 0.15 && 锚.方向盘.半径米 < 0.22, '方向盘半径应落在近景实测范围');
});

test('不变量5_上下车路径端点与越槛抬升', () => {
  const 锚 = 概念车锚点;
  assert.ok(上下车越槛抬升米 >= 0.15 && 上下车越槛抬升米 <= 0.25, `越槛抬升 ${上下车越槛抬升米}`);
  for (const 类型 of ['上车', '下车'] as const) {
    const 起 = 上下车进度(类型, 0);
    const 末 = 上下车进度(类型, 1200);
    assert.equal(末.完成, true);
    if (类型 === '上车') {
      assert.ok(Math.abs(起.侧移米 - 锚.门外.侧移米) < 1e-9 && Math.abs(起.前后米 - 锚.门外.前后米) < 1e-9);
      assert.ok(Math.abs(末.侧移米 - 锚.座位.侧移米) < 1e-9 && Math.abs(末.前后米 - 锚.座位.前后米) < 1e-9);
    } else {
      assert.ok(Math.abs(起.侧移米 - 锚.座位.侧移米) < 1e-9 && Math.abs(起.前后米 - 锚.座位.前后米) < 1e-9);
      assert.ok(Math.abs(末.侧移米 - 锚.门外.侧移米) < 1e-9 && Math.abs(末.前后米 - 锚.门外.前后米) < 1e-9);
    }
    for (let 毫秒 = 0; 毫秒 <= 1200; 毫秒 += 25) {
      const 进度 = 上下车进度(类型, 毫秒);
      assert.ok(进度.高度米 <= 上下车越槛抬升米 + 1e-9, `${类型}/${毫秒}ms 高度 ${进度.高度米} 超过越槛抬升`);
      assert.ok(进度.高度米 >= 上下车位置高度() - 1e-9, `${类型}/${毫秒}ms 高度 ${进度.高度米} 低于座位高度`);
    }
  }
});

function 上下车位置高度(): number {
  return 概念车锚点.座位.骨盆高米 - 默认站立髋高米;
}

test('不变量6_门外站位与NPC驾驶座锚点', () => {
  assert.ok(概念车锚点.门外.侧移米 >= 门外净距米(概念车锚点), '门外站位不足');
  assert.ok(概念车锚点.门外.侧移米 - 概念车锚点.车体半宽米 >= 0.23, '门外站位未离开车体半宽加人物半宽');
  for (const [车型, 座] of Object.entries(街车驾驶座表)) {
    const 取座 = 取街车驾驶座(车型);
    assert.ok(Math.abs(取座.x - 座.x) <= 0.05 && Math.abs(取座.z - 座.z) <= 0.05 && Math.abs(取座.pelvisY - 座.pelvisY) <= 0.05, `${车型} 驾驶座偏差`);
  }
  const 交通 = 读源('client/world/js/交通.js');
  assert.equal(交通.includes('const 座 = 驾驶座(车);'), true);
  assert.equal(交通.includes('车头x * 座.z + 侧x * 座.x'), true);
  assert.equal(交通.includes('车头z * 座.z + 侧z * 座.x'), true);
  assert.equal(交通.includes('驾驶座(司机.车).pelvisY'), true);
  const 汽车 = 读源('client/world/js/汽车.js');
  for (const 车型 of Object.keys(街车驾驶座表)) assert.equal(汽车.includes(`driverSeat: 街车驾驶座表.${车型}`), true, `汽车.js 缺 ${车型} driverSeat`);
});

test('不变量7_相机遮挡最小距离与POV隐藏本地人物', () => {
  const 摄像机 = 读源('client/world/js/摄像机.js');
  const 最小 = Number(/const 遮挡最小距离 = ([\d.]+);/.exec(摄像机)?.[1]);
  assert.ok(Number.isFinite(最小) && 最小 >= 1.2, `遮挡最小距离 ${最小}`);
  assert.ok(最小 - 0.3 >= 0.25, '遮挡最小距离减人物半径不足 0.25m');
  assert.ok(/new THREE\.PerspectiveCamera\(\s*56,\s*window\.innerWidth \/ window\.innerHeight,\s*0\.5,\s*20000\s*\)/.test(摄像机), '相机 near/far 未收紧');
  assert.equal(摄像机.includes('附近载具遮挡'), true);
  assert.equal(摄像机.includes('附近人物遮挡'), true);
  assert.equal(摄像机.includes('遮挡进阈值'), true);
  assert.equal(摄像机.includes('遮挡退阈值'), true);
  const 控制器 = 读源('client/world/js/控制器.js');
  assert.equal(控制器.includes('&& !第一人称'), true);
  assert.equal(控制器.includes("activePresetId === 'pov'"), true);
});

test('不变量8_四座锚点间距互不重叠且多人角色按座位偏移', () => {
  const 半径 = 0.30;
  const 容差 = 0.02;
  const 座位键们 = ['driver', 'passenger', 'left', 'rear'] as const;
  for (let i = 0; i < 座位键们.length; i++) {
    for (let j = i + 1; j < 座位键们.length; j++) {
      const 甲 = 取座位锚点(概念车锚点, 座位键们[i]);
      const 乙 = 取座位锚点(概念车锚点, 座位键们[j]);
      const 间距 = Math.hypot(甲.侧移米 - 乙.侧移米, 甲.前后米 - 乙.前后米);
      assert.ok(间距 >= 半径 * 2 - 容差, `${座位键们[i]} 与 ${座位键们[j]} 间距 ${间距.toFixed(3)}`);
    }
  }
  const 多人 = 读源('client/gameplay/多人角色.ts');
  assert.equal(多人.includes('取座位锚点(概念车锚点'), true, '多人角色必须按座位锚点偏移');
  assert.equal(多人.includes('取座位锚点(概念车锚点, 座)'), false, '座位锚点必须按玩家座位取');
  assert.equal(多人.includes('取座位锚点(概念车锚点, player.vehicleSeat)'), true, '座位锚点必须按玩家座位取');
  assert.equal(多人.includes('座位键'), true, '多人角色必须把座位传给坐姿片段');
  for (const [车型, 座2] of Object.entries(街车驾驶座表)) {
    if (座2.x === 0) continue;
    assert.ok(Math.abs(座2.x) * 2 >= 半径 * 2 - 容差, `${车型} 驾驶座与乘客座间距 ${Math.abs(座2.x) * 2}`);
  }
  assert.equal(街车驾驶座表.van.x, 0);
  assert.ok(概念车锚点.门外.侧移米 - 概念车锚点.车体半宽米 >= 0.23, '门外站位与车体胶囊重叠');
});

type 骨架构型 = InstanceType<typeof 行人骨架>;
const 建司机骨架 = () => new 行人骨架({ seed: 5, female: false, scale: 0.98, girth: 1.03, hair: 0.12, armSwing: 1, stride: 1 });
const 摆司机姿 = (骨架: 骨架构型, 片段: string, 相位: number, 位置: unknown, 骨盆高: number): boolean =>
  (骨架 as unknown as { 摆姿(片段名: string, 相位值: number, 位置值: unknown, 高: number): boolean }).摆姿(片段, 相位, 位置, 骨盆高);
const 应用司机姿态 = (骨架: 骨架构型, 属主: unknown): boolean =>
  (骨架 as unknown as { 应用司机姿态(owner: unknown): boolean }).应用司机姿态(属主);
const 司机骨位 = (骨架: 骨架构型, 骨: number) => (骨架 as unknown as { 骨世界位置(骨号: number): { x: number; y: number; z: number } }).骨世界位置(骨);
const 司机缩放 = (骨架: 骨架构型) => (骨架 as unknown as { s: number }).s;

test('不变量9_被拽末段脚底贴地且起身首帧与被拽末帧衔接', () => {
  const 骨 = 行人骨骼表;
  const 骨架 = 建司机骨架();
  let 骨底最低 = Infinity, 鞋底最低 = Infinity, 最低相位 = 0;
  for (let i = 0; i <= 48; i++) {
    const 相位 = i / 48;
    摆司机姿(骨架, 'draggedOut', 相位, { x: 0, z: 0, 朝向: 0 }, 被拽骨盆高(相位) * 司机缩放(骨架));
    const 骨底 = Math.min(...[骨.FOOT_L, 骨.FOOT_R, 骨.TOE_L, 骨.TOE_R].map(b => 司机骨位(骨架, b).y)) - 0.08 * 司机缩放(骨架);
    const 鞋底 = 行人鞋底最低(骨架);
    if (骨底 < 骨底最低) { 骨底最低 = 骨底; 最低相位 = 相位; }
    if (鞋底 < 鞋底最低) 鞋底最低 = 鞋底;
  }
  assert.ok(骨底最低 >= -0.02, `被拽骨架脚底 ${骨底最低.toFixed(3)} 低于 -0.02（相位 ${最低相位.toFixed(3)}）`);
  assert.ok(鞋底最低 >= -0.02, `被拽鞋底 ${鞋底最低.toFixed(3)} 低于 -0.02`);

  清空司机姿态();
  const 目标id = '街面行人-88';
  const 时长毫秒 = 600;
  const 取骨 = () => [骨.HEAD,骨.PELVIS,骨.FOOT_L,骨.FOOT_R,骨.TOE_L,骨.TOE_R].map(b => 司机骨位(骨架, b));
  const 取姿态帧 = (已过: number, 期望阶段: string) => {
    for (let 次 = 0; 次 < 5; 次++) {
      const 起手 = performance.now() - 已过;
      const 条目 = 登记司机姿态({ 目标id, 片段: 'draggedOut', 起手毫秒: 起手, 时长毫秒, 起点: { x: 0.36, z: -0.52 }, 落点: { x: 1.6, z: 0.9 } });
      if (!条目) continue;
      if (应用司机姿态(骨架, { 目标id }) && 司机姿态挂点.阶段 === 期望阶段) return 取骨();
    }
    return null;
  };
  const 末帧 = 取姿态帧(时长毫秒 - 1, '被拽出');
  assert.ok(末帧 !== null, '被拽末帧必须由姿态通道接管');
  const 首帧 = 取姿态帧(时长毫秒 + 1, '起身');
  assert.ok(首帧 !== null, '起身首帧必须由姿态通道接管');
  const 跳变 = Math.max(...末帧.map((p, i) => Math.hypot(p.x - 首帧[i].x, p.y - 首帧[i].y, p.z - 首帧[i].z)));
  assert.ok(跳变 <= 0.05, `起身首帧与被拽末帧跳变 ${跳变.toFixed(3)}m`);

  let 起身鞋底最低 = Infinity, 起身最低毫秒 = 0;
  for (let 毫秒 = 0; 毫秒 <= 2600; 毫秒 += 50) {
    const 帧 = 取姿态帧(时长毫秒 + 1 + 毫秒, '起身');
    assert.ok(帧 !== null, `起身 ${毫秒}ms 必须由姿态通道接管`);
    const 鞋底 = 行人鞋底最低(骨架);
    if (鞋底 < 起身鞋底最低) { 起身鞋底最低 = 鞋底; 起身最低毫秒 = 毫秒; }
  }
  assert.ok(起身鞋底最低 >= -0.02, `起身鞋底 ${起身鞋底最低.toFixed(3)} 低于 -0.02（${起身最低毫秒}ms）`);
  清空司机姿态();
});

test('不变量10_近战支撑脚脚掌放平且门禁扫描近战与被拽起身', () => {
  for (const 名 of ['meleeLeft', 'meleeRight'] as const) {
    for (const 相位 of [0, 0.3, 0.62, 1]) {
      const 姿态 = 动作姿态(名, 相位) as 姿态项[];
      for (const 侧 of ['L', 'R']) {
        const 和 = 取(姿态, `UpperLeg_${侧}`, '前后') + 取(姿态, `LowerLeg_${侧}`, '前后') + 取(姿态, `Foot_${侧}`, '前后');
        assert.ok(Math.abs(和) <= 1, `${名}/${相位}/${侧} 脚掌未放平 ${和}`);
      }
    }
  }
  for (const 相位 of [0, 0.3, 0.62, 1]) {
    const 姿态 = 动作姿态('meleeKick', 相位) as 姿态项[];
    const 和 = 取(姿态, 'UpperLeg_L', '前后') + 取(姿态, 'LowerLeg_L', '前后') + 取(姿态, 'Foot_L', '前后');
    assert.ok(Math.abs(和) <= 1, `meleeKick/${相位} 支撑脚未放平 ${和}`);
  }
  const 门禁 = 读源('scripts/穿模门禁.mjs');
  for (const 名 of ['meleeLeft', 'meleeRight', 'meleeKick']) assert.equal(门禁.includes(`'${名}'`), true, `门禁 L2 必须扫描 ${名}`);
  assert.equal(门禁.includes('被拽骨盆高'), true, '门禁 L2 必须扫描被拽司机脚底');
  assert.equal(门禁.includes('起身首帧'), true, '门禁 L2 必须校验起身首帧衔接');
  assert.equal(门禁.includes('行人鞋底最低'), true, '门禁 L2 必须量测行人鞋底');
});

test('不变量_坐姿腿角随鞋底高标定且片段生成使用标定', () => {
  const 杰森 = 坐姿腿角(0.111);
  const 露西娅 = 坐姿腿角(0.077);
  assert.ok(Math.abs(杰森.小腿 - 41.3) < 0.2, `Jason 坐姿小腿 ${杰森.小腿}`);
  assert.ok(Math.abs(露西娅.小腿 - 54.4) < 0.2, `Lucia 坐姿小腿 ${露西娅.小腿}`);
  assert.ok(Math.abs(杰森.脚 - (116 - 杰森.小腿)) < 1e-9);
  assert.ok(Math.abs(露西娅.脚 - (116 - 露西娅.小腿)) < 1e-9);
  assert.ok(杰森.收腿小腿 < 杰森.小腿 && 露西娅.收腿小腿 < 露西娅.小腿);
  assert.ok(Math.abs(杰森.收腿脚 - (116 - 杰森.收腿小腿)) < 1e-9);
  const 源 = 读源('client/world/js/程序化动作.js');
  assert.equal(源.includes('动作姿态(动作名, 帧 / (帧数 - 1), 腿角, 选项?.座位)'), true);
  assert.equal(源.includes('const 腿角 = 坐姿腿动作.has(动作名)'), true);
  for (const 动作 of ['vehicleDrive', 'vehiclePassenger', 'enterVehicle', 'exitVehicle']) {
    assert.ok((程序化动作定义 as Record<string, unknown>)[动作], `缺动作 ${动作}`);
  }
});

test('不变量11_四座坐姿骨盆贴座且头顶车顶不穿模', () => {
  const 锚 = 概念车锚点;
  for (const 座位 of 座位清单) {
    const 座 = 取座位锚点(锚, 座位);
    for (const 动作 of ['vehicleDrive', 'vehiclePassenger'] as const) {
      for (const 相位 of [0, 0.25, 0.5, 0.75]) {
        const 姿态 = 动作姿态(动作, 相位, null, 座位) as 姿态项[];
        const 骨盆高 = 默认站立髋高米 + 取(姿态, 'Hips', '高度');
        assert.ok(Math.abs(骨盆高 - 座.骨盆高米) < 0.02, `${座位}/${动作}/${相位} 骨盆 ${骨盆高.toFixed(3)} 应落到 ${座.骨盆高米}`);
        const 头顶估算 = 骨盆高 + 0.55;
        assert.ok(头顶估算 <= 锚.车顶内饰高米 - 0.05, `${座位}/${动作}/${相位} 头顶 ${头顶估算.toFixed(3)} 穿顶内`);
      }
    }
    const 驾驶 = 动作姿态('vehicleDrive', 0, null, 座位) as 姿态项[];
    const 后仰 = -(取(驾驶, 'Spine', '前后') + 取(驾驶, 'Chest', '前后')) * Math.PI / 180;
    assert.ok(Math.abs(后仰 - 座.靠背后仰弧度) < 0.01, `${座位} 坐姿后仰 ${后仰} 应等于 ${座.靠背后仰弧度}`);
  }
});

test('不变量12_四座上下车端点落在各自座椅且左座走左门', () => {
  const 锚 = 概念车锚点;
  for (const 座位 of 座位清单) {
    const 座 = 取座位锚点(锚, 座位);
    const 端点 = 上下车端点({ 座位 });
    assert.ok(Math.abs(端点.座位.侧移米 - 座.侧移米) < 1e-9, `${座位} 端点侧移`);
    assert.ok(Math.abs(端点.座位.前后米 - 座.前后米) < 1e-9, `${座位} 端点前后`);
    assert.ok(Math.abs(端点.座位.高度米 - (座.骨盆高米 - 默认站立髋高米)) < 1e-9, `${座位} 端点高度`);
    const 门侧 = 座.侧移米 < 0 ? -1 : 1;
    assert.ok(Math.abs(端点.门外.侧移米 - 锚.门外.侧移米 * 门侧) < 1e-9, `${座位} 门外应在${门侧 > 0 ? '右' : '左'}侧`);
    for (const 类型 of ['上车', '下车'] as const) {
      for (let 毫秒 = 0; 毫秒 <= 1200; 毫秒 += 25) {
        const 进度 = 上下车进度(类型, 毫秒, { 座位 });
        assert.ok(进度.高度米 <= 上下车越槛抬升米 + 1e-9, `${座位}/${类型}/${毫秒}ms 高度超越槛抬升`);
        assert.ok(进度.高度米 >= 座.骨盆高米 - 默认站立髋高米 - 1e-9, `${座位}/${类型}/${毫秒}ms 高度低于座位`);
      }
    }
  }
  assert.ok(上下车端点({ 座位: 'left' }).门外.侧移米 < 0, '左座必须从左门下车');
  assert.ok(上下车端点({ 座位: 'passenger' }).门外.侧移米 > 0, '右座必须从右门下车');
});
