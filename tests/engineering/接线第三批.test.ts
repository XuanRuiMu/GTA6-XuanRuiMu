import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 组装车辆输入, 步进玩家车辆, 取驾驶辅助设置, 取实体改装倍率 } from '../../client/world/js/控制器.js';
import { 取改装倍率 } from '../../client/world/js/车辆手感.js';
import { 取载具改装, 同步载具改装 } from '../../client/world/js/载具.js';
import {
  初始车辆状态, 取车辆参数, 步进车辆状态, 估算极速, 默认调校倍率, 模拟加速到速度,
  type 车辆状态
} from '../../shared/domain/车辆驱动模型.js';
import { 辅助项清单, 辅助设置键, 辅助默认, 辅助关闭, type 辅助设置 } from '../../shared/domain/驾驶辅助.js';
import { 任务领域, 自拟任务定义表 } from '../../shared/domain/任务领域.js';
import { 读取敌人战术快照 } from '../../shared/protocol/消息协议.js';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 文本 as 中文表 } from '../../client/locales/zh-CN.js';

const 读 = (相对: string) => readFileSync(new URL(`../../${相对}`, import.meta.url), 'utf8');

const 控制器文件 = 读('client/world/js/控制器.js');
const 设置文件 = 读('client/ui/设置与引导.ts');
const 主入口文件 = 读('client/world/js/主入口.js');
const 世界客户端文件 = 读('client/gameplay/世界客户端.ts');
const 世界房间文件 = 读('server/world/世界房间.ts');
const 载具文件 = 读('client/world/js/载具.js');
const 音响文件 = 读('client/audio/音响引擎.ts');

const 轿车参数 = 取车辆参数('轿车');

function 初速状态(速度: number): 车辆状态 {
  return Object.freeze({
    ...初始车辆状态(轿车参数),
    纵向速度: 速度,
    前轮角速度: 速度 / 轿车参数.车轮半径,
    后轮角速度: 速度 / 轿车参数.车轮半径,
    挡位: 1
  });
}

function 刹车距离(辅助: 辅助设置): number {
  let 状态 = 初速状态(30);
  let 距离 = 0;
  for (let 帧 = 0; 帧 < 900 && 状态.纵向速度 > 0.2; 帧 += 1) {
    const 输入 = 组装车辆输入({ backward: true }, 状态.纵向速度);
    const 结果 = 步进玩家车辆(状态, 输入, '轿车', 1 / 60, 辅助, 默认调校倍率);
    距离 += Math.hypot(结果.状态.x - 状态.x, 结果.状态.z - 状态.z);
    状态 = 结果.状态;
  }
  return 距离;
}

type 任务目标点 = { 原型?: string; x?: number; z?: number };

function 取当前目标(房间: 世界房间, 玩家id: string): 任务目标点 | undefined {
  return (房间.快照(玩家id).objectives ?? []).find(项 => 项) as 任务目标点 | undefined;
}

function 建清场房间() {
  const 钟 = { 现在: 1_700_000_000_000 };
  const 房间 = new 世界房间('leonida-1', () => 钟.现在);
  const 玩家 = 房间.加入('a', '甲', null);
  玩家.missionProgress['gearUp'] = 2;
  assert.equal(房间.动作('a', 'mission:accept', 'labFees'), true);
  let 目标 = 取当前目标(房间, 'a');
  for (let 轮次 = 0; 轮次 < 12; 轮次 += 1) {
    if (!目标 || 目标.原型 === '清场') break;
    if (Number.isFinite(Number(目标.x))) 玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
    房间.动作('a', 'mission:interact');
    钟.现在 += 500;
    房间.推进(0.5);
    目标 = 取当前目标(房间, 'a');
  }
  return { 房间, 钟, 玩家, 目标 };
}

test('驾驶_控制器步进与驱动模型逐帧一致', () => {
  const 输入 = 组装车辆输入({ forward: true }, 0);
  let 控制 = 初始车辆状态(轿车参数);
  let 模型 = 初始车辆状态(轿车参数);
  for (let 帧 = 0; 帧 < 240; 帧 += 1) {
    控制 = 步进玩家车辆(控制, 输入, '轿车', 1 / 60).状态;
    模型 = 步进车辆状态(模型, { 油门: 1, 刹车: 0, 转向: 0 }, 轿车参数, 辅助默认, 1 / 60).状态;
  }
  assert.ok(控制.纵向速度 > 10, `4 秒后应加速到 10 m/s 以上，实际 ${控制.纵向速度}`);
  assert.equal(控制.纵向速度, 模型.纵向速度);
  assert.equal(控制.朝向, 模型.朝向);
  assert.ok(Math.abs(控制.x - 模型.x) < 1e-9 && Math.abs(控制.z - 模型.z) < 1e-9, '位置演化必须与模型一致');
});

test('驾驶_极速真源来自驱动模型而非旧常量', () => {
  assert.equal(控制器文件.includes('speed: 36'), false, '控制器不得再写死 36 m/s');
  assert.ok(控制器文件.includes('估算极速(玩家车辆参数)'), 'CAR_DRIVE.speed 必须由估算极速派生');
  assert.ok(控制器文件.includes('模拟加速到速度(玩家车辆参数, 10)'), '俯仰参考加速度必须由模型仿真派生');
  assert.ok(Math.abs(估算极速(轿车参数) - 36.1) < 0.2, '轿车极速应与模型报表一致');
});

test('驾驶_倒车输入改走负挡位', () => {
  const 输入 = 组装车辆输入({ backward: true }, 0);
  assert.equal(输入.倒车, true);
  let 状态 = 初始车辆状态(轿车参数);
  for (let 帧 = 0; 帧 < 120; 帧 += 1) 状态 = 步进玩家车辆(状态, 输入, '轿车', 1 / 60).状态;
  assert.ok(状态.纵向速度 < -0.5, `倒车应产生负速度，实际 ${状态.纵向速度}`);
  assert.equal(状态.挡位, -1);
  const 刹车输入 = 组装车辆输入({ backward: true }, 30);
  assert.equal(刹车输入.油门, 0);
  assert.equal(刹车输入.刹车, 1);
});

test('驾驶_改装等级透传给车辆手感倍率', () => {
  const 改装 = { 引擎: 5, 变速箱: 4 };
  const 新字段 = 取实体改装倍率({ 改装 });
  const 旧字段 = 取实体改装倍率({ 改装等级: 改装 });
  assert.deepEqual(新字段, 取改装倍率(改装));
  assert.deepEqual(旧字段, 新字段);
  assert.ok(新字段.加速度 > 1.2, `满级引擎加速度倍率应明显大于 1，实际 ${新字段.加速度}`);
  assert.deepEqual(取载具改装({}), {});
  const 实体: Record<string, unknown> = {};
  同步载具改装(实体, 改装);
  assert.deepEqual(实体.改装, 取载具改装({ 改装 }));
  assert.deepEqual(实体.改装等级, 实体.改装);
  assert.ok(载具文件.includes('取载具改装(实体)'));
});

test('驾驶_改装引擎真的更快', () => {
  const 原厂 = 模拟加速到速度(轿车参数, 20);
  const 满改 = 模拟加速到速度(轿车参数, 20, 取改装倍率({ 引擎: 5, 变速箱: 4 }));
  assert.equal(原厂.到达, true);
  assert.equal(满改.到达, true);
  assert.ok(满改.秒 < 原厂.秒, `满改到 20 m/s 用时应更短，原厂 ${原厂.秒} 满改 ${满改.秒}`);
  assert.ok(估算极速(轿车参数, 取改装倍率({ 引擎: 5 })) > 估算极速(轿车参数));
});

test('驾驶_ABS 关闭制动距离更长', () => {
  const 开启 = 刹车距离(辅助默认);
  const 关闭 = 刹车距离(辅助关闭);
  assert.ok(开启 > 0 && 关闭 > 开启 * 1.2, `ABS 关应明显更长：开 ${开启.toFixed(1)} m，关 ${关闭.toFixed(1)} m`);
});

test('驾驶_辅助设置从存档读入控制器', () => {
  const 全局 = globalThis as { __game?: { 设置?: { 驾驶辅助?: unknown } } };
  const 原来 = 全局.__game;
  全局.__game = { 设置: { 驾驶辅助: { ABS: { 开关: false, 强度: 0.2 } } } };
  try {
    const 设置 = 取驾驶辅助设置();
    assert.equal(设置.ABS.开关, false);
    assert.equal(设置.ABS.强度, 0.2);
    assert.equal(设置.牵引力控制.开关, 辅助默认.牵引力控制.开关, '缺项回退默认');
  } finally {
    全局.__game = 原来;
  }
  assert.ok(控制器文件.includes('取驾驶辅助设置()'), 'updateCar 每帧必须读入辅助设置');
});

test('设置_十四项驾驶辅助键都在设置界面接线', () => {
  const 键们 = 辅助项清单.flatMap(项 => [辅助设置键[项].开关, 辅助设置键[项].强度]);
  assert.equal(键们.length, 14);
  assert.equal(new Set(键们).size, 14);
  assert.ok(设置文件.includes('辅助设置键[项].开关') && 设置文件.includes('辅助设置键[项].强度'), '读写必须走领域键表');
  assert.ok(设置文件.includes('创建驾驶辅助内容()'));
  assert.ok(设置文件.includes('settings-assist-${项}') && 设置文件.includes('settings-assist-${项}-强度'), '七项开关与强度滑杆都要渲染');
  assert.ok(设置文件.includes("this.绑定文案(标题, '设置.驾驶辅助.标题')"));
  assert.ok(设置文件.includes("this.绑定文案(强度行, '设置.驾驶辅助.强度')"));
  assert.ok(设置文件.includes('this.页面填充(pages, \'游戏\', [...this.创建游戏内容(), ...this.创建驾驶辅助内容()])'));
  assert.ok(主入口文件.includes('设置: { 驾驶辅助: 同步驾驶辅助到游戏() }'), '主入口必须把辅助设置挂到 __game');
});

test('船只_更新走船只驱动步进', () => {
  assert.ok(控制器文件.includes('船只驱动步进(状态'), 'updateBoat 必须调用船只驱动步进');
  assert.ok(控制器文件.includes('初始车辆状态(船只驱动参数'), '船只状态由驱动模型托管');
  assert.equal(控制器文件.includes('推进船只速度('), false, '控制器不再使用旧船只推进公式');
});

test('敌人战术_世界房间按 tick 推进敌兵战术', () => {
  assert.ok(世界房间文件.includes('推进敌兵战术(项.战术'), '每 tick 必须调推进敌兵战术');
  assert.ok(世界房间文件.includes('新建敌兵战术(规格.序号, 规格.行为参数.敌人类别)'), '敌人创建走新建敌兵战术');
  assert.ok(世界房间文件.includes('this.推进任务敌人(dt);'), '推进子步必须调任务敌人推进');
  const { 房间, 钟, 目标 } = 建清场房间();
  assert.ok(目标);
  钟.现在 += 100;
  房间.推进(0.1);
  const 敌人 = (房间.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy');
  assert.ok(敌人.length > 0);
  const 状态们 = 敌人.map(项 => (项 as { 战术状态?: string }).战术状态);
  assert.ok(状态们.every(态 => typeof 态 === 'string'), `敌人必须有战术状态，实际 ${状态们}`);
  assert.ok(状态们.some(态 => 态 === '交火' || 态 === '压制' || 态 === '掩体' || 态 === '冲锋'), `应进入交战状态，实际 ${状态们}`);
});

test('敌人战术_快照带战术字段且旧快照不报错', () => {
  assert.ok(世界房间文件.includes('战术状态: 状态 ?? undefined'));
  assert.ok(世界房间文件.includes('投降: 状态 === 任务敌人战术参数.投降标记'));
  const 旧 = 读取敌人战术快照({ id: '旧客户端' });
  assert.deepEqual(旧, { 压制值: 0, 投降: false });
  const 新 = 读取敌人战术快照({ 战术状态: '包夹', 压制值: 160, 投降: true });
  assert.equal(新.战术状态, '包夹');
  assert.equal(新.压制值, 100);
  assert.equal(新.投降, true);
  assert.ok(世界客户端文件.includes('读取敌人战术快照(项)'), '客户端必须按协议读取战术字段');
});

test('敌人战术_开火走枪战模型且能打伤玩家', () => {
  assert.ok(世界房间文件.includes('武器判定命中(武器, 距离米'), '开火判定必须走武器判定命中');
  assert.ok(世界房间文件.includes('结算命中({ 基础伤害: 武器.damage'), '伤害结算必须走枪战模型');
  assert.ok(世界房间文件.includes("瞄准: '敌人'"));
  assert.ok(世界房间文件.includes('解投掷(种类, 距离米'), '投雷必须走解投掷');
  assert.ok(世界房间文件.includes('剩余引信秒(种类, 投掷.飞行秒)'), '投雷必须按剩余引信排爆');
  assert.ok(世界房间文件.includes('增援批次(记录.波次, 记录.人数, 敌人.length)'), '增援必须封顶');
  assert.ok(世界房间文件.includes('士气值(连续死亡)') && 世界房间文件.includes('应投降({ 连续死亡数'), '士气与投降必须接线');
  const { 房间, 钟, 玩家, 目标 } = 建清场房间();
  assert.ok(目标);
  玩家.position = { x: Number(目标!.x), y: 0, z: Number(目标!.z) };
  房间.取出事件('a');
  for (let 轮次 = 0; 轮次 < 20; 轮次 += 1) {
    钟.现在 += 100;
    房间.推进(0.1);
  }
  const 事件 = 房间.取出事件('a');
  const 开火 = 事件.filter(项 => 项.type === 'combat:enemy_shot');
  assert.ok(开火.length > 0, '敌人应开火');
  assert.ok(开火.every(项 => typeof (项.payload as { 命中?: unknown }).命中 === 'boolean'), '开火回执带命中布尔');
  assert.ok(事件.some(项 => 项.type === 'player:damaged'), '命中后玩家必须受伤');
});

test('压制_玩家射击会累积并回灌敌人压制值', () => {
  const { 房间, 钟, 玩家 } = 建清场房间();
  玩家.weapons.rifle = { magazine: 30, reserve: 30 };
  玩家.weapon = 'rifle';
  房间.取出事件('a');
  let 压制值 = 0;
  for (let 轮次 = 0; 轮次 < 6 && 压制值 === 0; 轮次 += 1) {
    const 敌人 = (房间.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy' && 项.存活);
    if (敌人.length === 0) break;
    玩家.position = { x: Number(敌人[0].x) - 3, y: 0, z: Number(敌人[0].z) };
    玩家.heading = Math.atan2(Number(敌人[0].x) - 玩家.position.x, Number(敌人[0].z) - 玩家.position.z);
    钟.现在 += 300;
    房间.动作('a', 'mission:attack');
    房间.推进(0.05);
    const 事件 = 房间.取出事件('a').filter(项 => 项.type === 'combat:suppress');
    if (事件.length > 0) 压制值 = Number((事件[0].payload as { 压制值?: number }).压制值) || 0;
  }
  assert.ok(压制值 >= 25, `连续命中必须累积压制，实际 ${压制值}`);
});

test('任务复玩_已完成自拟任务重置为可接且步骤清零', () => {
  const 领域 = new 任务领域(自拟任务定义表, () => 1_700_000_000_000);
  assert.ok(领域.接取('甲', 'ocean-drive-run', 'solo:甲', 9));
  assert.equal(领域.推进('甲').completed, false);
  assert.equal(领域.推进('甲').completed, true);
  assert.equal(领域.状态查询('甲', 'ocean-drive-run'), 'completed');
  assert.equal(领域.复玩('甲', 'ocean-drive-run'), true);
  assert.equal(领域.状态查询('甲', 'ocean-drive-run'), 'aborted');
  const 实例 = 领域.接取('甲', 'ocean-drive-run', 'solo:甲', 9);
  assert.ok(实例, '复玩后必须能重新接取');
  assert.equal(实例!.step, 0);
  assert.equal(实例!.status, 'active');
  assert.equal(领域.复玩('甲', 'ocean-drive-run'), false, '进行中任务不能复玩');
});

test('任务复玩_队伍共享实例拒绝复玩并返回明确拒绝码', () => {
  const 房间 = new 世界房间('leonida-1', () => 1_700_000_000_000);
  const 甲 = 房间.加入('a', '甲', null);
  房间.加入('b', '乙', null);
  assert.equal(房间.动作('a', 'invite', 'b'), true);
  const 邀请们 = 房间.快照('b').room?.invites as Array<{ id: string; toId: string }> | undefined;
  const 编号 = 邀请们?.find(项 => 项.toId === 'b')?.id;
  assert.ok(编号);
  assert.equal(房间.动作('b', 'accept', 编号), true);
  assert.equal(房间.动作('a', 'mission:accept', 'welcome-vice-city'), true);
  甲.position = { x: -1858.3, y: 0, z: -2986.6 };
  const 乙 = 房间.玩家.get('b')!;
  乙.position = { ...甲.position };
  房间.推进(0.2);
  甲.position = { x: -1853, y: 0, z: -2991 };
  乙.position = { ...甲.position };
  房间.推进(0.2);
  assert.equal(甲.missionProgress['welcome-vice-city'], 2);
  assert.equal(房间.动作('a', 'mission:restart', 'welcome-vice-city'), false);
  assert.equal(房间.重开拒绝('a'), 'MISSION_RESTART_UNSUPPORTED');
  assert.equal(甲.missionProgress['welcome-vice-city'], 2, '拒绝时不得清掉完成进度');
});

test('任务复玩_八个自拟任务都能重开且未完成任务拒绝', () => {
  assert.equal(Object.keys(自拟任务定义表).length, 8);
  const 进度: Record<string, number> = {};
  for (const 编号 of Object.keys(自拟任务定义表)) 进度[编号] = 2;
  const 房间 = new 世界房间('leonida-1', () => 1_700_000_000_000);
  const 玩家 = 房间.加入('a', '甲', { version: 2, cash: 500, character: 'lucia', missionProgress: 进度 });
  assert.equal(房间.动作('a', 'mission:restart', 'welcome-vice-city'), true);
  assert.equal(玩家.missionProgress['welcome-vice-city'], 1);
  assert.equal(玩家.任务步骤['welcome-vice-city'], 0);
  assert.equal(房间.动作('a', 'mission:restart', 'ocean-drive-run'), false);
  assert.equal(房间.重开拒绝('a'), 'MISSION_RESTART_BUSY');
  const 空房间 = new 世界房间('leonida-1', () => 1_700_000_000_000);
  空房间.加入('b', '乙', null);
  assert.equal(空房间.动作('b', 'mission:restart', 'casino-opening'), false);
  assert.equal(空房间.重开拒绝('b'), 'MISSION_RESTART_NOT_COMPLETED');
  assert.equal(空房间.动作('b', 'mission:restart', '不存在的任务'), false);
  assert.equal(空房间.重开拒绝('b'), 'MISSION_RESTART_NOT_FOUND');
});

test('文案_音响引擎不再把标识符写成括号里的中文串', () => {
  const 正则 = /(?:取文本|取文本或|绑定文案|t)\(\s*'([^']+)'/g;
  const 键们: string[] = [];
  let 匹: RegExpExecArray | null;
  while ((匹 = 正则.exec(音响文件))) 键们.push(匹[1]);
  const 缺键 = 键们.filter(键 => /^[\u4e00-\u9fff]/.test(键) && !Object.hasOwn(中文表, 键));
  assert.deepEqual(缺键, []);
  assert.ok(音响文件.includes("const 载具声部键 = '载具:主动';"), '中文声部键必须先声明常量');
  assert.equal(音响文件.split("'载具:主动'").length - 1, 1, '字面量只允许出现在常量声明处');
});

test('表现_命中回执走命中模型且姿势由战术状态驱动', () => {
  assert.ok(世界客户端文件.includes('反馈.命中模型(伤害, 部位'), '命中回执必须走命中模型');
  assert.ok(世界客户端文件.includes('反馈.压制反馈(压制值)'), '压制事件必须回灌压制反馈');
  assert.ok(世界客户端文件.includes("event.type === 'combat:suppress'"));
  assert.ok(主入口文件.includes('任务敌人战术外观'), '敌人姿态必须由战术状态表驱动');
  assert.ok(主入口文件.includes('模型.网格.scale.y = 实体.投降 === true'), '投降姿态必须生效');
  assert.ok(世界客户端文件.includes('同步载具改装(实体, 改装)'), '改装等级必须落到实体上供手感读取');
});
