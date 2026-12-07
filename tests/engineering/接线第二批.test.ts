import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { 创建水面系统 } from '../../client/world/js/水面.js';
import { 创建行人系统 } from '../../client/world/js/行人系统.js';
import { 取载具LOD几何体 } from '../../client/world/js/载具资源.js';
import { 车身规格表 } from '../../client/world/js/汽车.js';
import { 取载具LOD档, 载具LOD距离阈值米, 自动开灯 as 按天气自动开灯, 计算车灯状态 } from '../../shared/domain/载具零件表.js';
import { 程序化动作定义 } from '../../client/world/js/程序化动作.js';
import { 状态表 } from '../../shared/domain/动画过渡.js';
import { 取动画更新频率 } from '../../shared/domain/动画过渡.js';
import { 角色资源实例 } from '../../client/gameplay/角色资源实例.js';
import { 任务演出, 过场降载开关 } from '../../client/world/js/任务演出.js';
import { 拆分片段表, 分层播放器 } from '../../client/world/js/动作分层.js';

const 读 = (相对: string) => readFileSync(new URL(`../../${相对}`, import.meta.url), 'utf8');

const 主入口文件 = 读('client/world/js/主入口.js');
const 交通文件 = 读('client/world/js/交通.js');
const 行人系统文件 = 读('client/world/js/行人系统.js');
const 控制器文件 = 读('client/world/js/控制器.js');
const 多人角色文件 = 读('client/gameplay/多人角色.ts');
const 任务演出文件 = 读('client/world/js/任务演出.js');
const 世界客户端文件 = 读('client/gameplay/世界客户端.ts');

function 建水面系统() {
  const 场景 = new THREE.Scene();
  return { 场景, 系统: 创建水面系统({ 场景 }) };
}

test('水面_接口齐全且假对象下调用序列可观察', () => {
  const { 系统 } = 建水面系统();
  const 接口 = 系统 as unknown as Record<string, unknown>;
  for (const 名 of ['设置相机', '设置后处理', '设置航迹源', '记录入水', '设置天气源', '更新']) {
    assert.equal(typeof 接口[名], 'function', `水面系统缺 ${名}`);
  }
  const 相机 = new THREE.PerspectiveCamera();
  相机.position.set(0, -12, 0);
  系统.设置相机(相机);
  系统.更新(1 / 60);
  assert.ok(系统.统计().水下深度 > 0, '设置相机后水下深度必须按相机高度算出');

  const 入水前 = 系统.统计().水花数量;
  系统.记录入水(1, -2.2, 1, 1);
  系统.更新(1 / 60);
  assert.ok(系统.统计().水花数量 > 入水前, '记录入水后水花池必须增员');
});

test('水面_主入口按依赖顺序接线且挂到 __game', () => {
  const 相机序 = 主入口文件.indexOf('cityGrid.水面系统.设置相机(cameraSystem.camera)');
  const 建相机序 = 主入口文件.indexOf('const cameraSystem = new 摄像机系统');
  const 反射序 = 主入口文件.indexOf('const reflections = ssrPass.mul(reflectionMask)');
  const 快照序 = 主入口文件.indexOf('const 反射快照 = 创建场景颜色快照({ 渲染器: renderer, 源纹理: ssrPass.getTextureNode().value })');
  const 后处理序 = 主入口文件.indexOf('cityGrid.水面系统.设置后处理({ 场景颜色: scenePassColor, 反射: 反射快照.全屏节点() })');
  assert.ok(建相机序 > 0 && 相机序 > 建相机序, '设置相机必须在 cameraSystem 建好之后');
  assert.ok(反射序 > 0 && 快照序 > 反射序, '反射快照必须建在 SSR 反射节点就绪之后');
  assert.ok(后处理序 > 快照序, '设置后处理必须排在反射快照之后');
  assert.ok(主入口文件.includes('globalThis.__game.水面 = cityGrid.水面系统;'), '__game.水面 必须指向 cityGrid.水面系统');
  assert.ok(主入口文件.includes('cityGrid.水面系统.设置航迹源(取航迹列表);'), '必须挂航迹源');
  assert.ok(主入口文件.includes('cityGrid.水面系统.记录入水(位置.x, 水线 + 潮位, 位置.z, 航迹参数.入水强度);'), '必须记录入水事件');
  assert.ok(主入口文件.includes('cityGrid.水面系统.更新(dt);'), '每帧必须推进水面');
});

test('水面_雨量唯一来源是天气域', () => {
  const { 系统 } = 建水面系统();
  系统.设置天气源(() => ({ 雨量: 0.7 }));
  系统.更新(1 / 60);
  assert.equal(系统.统计().雨量, 0.7, '天气源给多少雨量水面就用多少');
  assert.ok(主入口文件.includes('cityGrid.水面系统.设置天气源(() => lightingSystem.天气?.取参数?.() ?? 天气参数表.晴);'), '天气源必须直连天气域');
  assert.ok(!主入口文件.includes('cityGrid.水面系统.设置天气('), '主入口不许绕开天气域自己塞雨量');
});

test('交通_每帧设置环境且开灯判定走域函数', () => {
  const 帧循环 = 主入口文件.slice(主入口文件.indexOf('renderer.setAnimationLoop'));
  const 设环境 = 帧循环.indexOf('trafficSystem.setEnvironment(');
  const 更新交通 = 帧循环.indexOf('trafficSystem.update(');
  assert.ok(设环境 > 0 && 设环境 < 更新交通, 'setEnvironment 必须在 trafficSystem.update 之前每帧执行');
  assert.ok(帧循环.includes('{ 时段: 时段名, 区域: 行人区域, 档位: globalThis.__game?.quality?.档位 }'), '环境必须带时段/区域/画质档');
  assert.ok(交通文件.includes('环境.开灯 = 按天气自动开灯(环境.时段, 环境.雨量)'), '开灯必须由天气域函数判定');
  assert.ok(交通文件.includes('const 灯态 = 计算车辆灯光({ 夜间或雨天: 环境.开灯, 时刻秒: clock });'), '街车前照灯必须走车灯状态机');
  assert.ok(交通文件.includes('取车辆光晕(环境.档位)'), '光晕强度必须取画质档的域表值');
  assert.ok(!交通文件.includes('v.acc < -0.8'), '旧的手写刹车灯判定必须移除');
});

test('车灯_夜间与雨天必须亮', () => {
  assert.equal(按天气自动开灯('夜晚', 0), true);
  assert.equal(按天气自动开灯('白天', 0.4), true, '雨量过阈值白天也要开灯');
  assert.equal(按天气自动开灯('白天', 0), false);
  const 夜间 = 计算车灯状态({ 夜间或雨天: true, 时刻秒: 3 });
  assert.equal(夜间.近光, true);
  assert.ok(夜间.发光强度 > 0);
  const 白天 = 计算车灯状态({ 夜间或雨天: false, 时刻秒: 3 });
  assert.equal(白天.近光, false);
  assert.equal(白天.发光强度, 0);
  const 刹车 = 计算车灯状态({ 夜间或雨天: false, 时刻秒: 3, 减速度: 2 });
  assert.equal(刹车.刹车灯, true);
});

test('行人环境_每帧传入且雨天全员打伞', () => {
  const 更新块 = 交通文件.slice(交通文件.indexOf('gatherMovers(dt, playerEntity, activeMode);'));
  assert.ok(更新块.includes('pedestrianSystem.设置行人环境({ 区域: 环境.区域, 时段: 环境.时段, 雨量: 环境.雨量 });'), '交通 update 内必须把区域/时段/雨量交给行人系统');
  const 行人 = 创建行人系统({ nodes: [], edges: [] }, {
    player: { active: false, entity: { position: { x: 0, y: 0, z: 0 } } },
    nearEdges: [], nearSignals: [], mayCross: () => true, walkOn: () => true, visible: () => true, nearView: () => false, movers: []
  });
  行人.设置行人环境({ 区域: '公园', 时段: '夜晚', 雨量: 0.8 });
  assert.ok(行人.peds.length > 0);
  assert.ok(行人.peds.every((p) => p.打伞 === true), '雨天打伞比例必须是 1');
  assert.ok(行人.peds.every((p) => p.行为 === '打伞'), '雨天行为表必须切到打伞');
  行人.设置行人环境({ 区域: '公园', 时段: '白天', 雨量: 0 });
  assert.ok(行人.peds.every((p) => p.打伞 === false), '晴天不打伞');
});

test('LOD_档位与几何来自共享常量', () => {
  assert.equal(取载具LOD档(载具LOD距离阈值米.近景), '近景');
  assert.equal(取载具LOD档(载具LOD距离阈值米.近景 + 1), '中景');
  assert.equal(取载具LOD档(载具LOD距离阈值米.中景 + 1), '远景');
  const 近 = 取载具LOD几何体(车身规格表.sedan, 载具LOD距离阈值米.近景);
  const 中 = 取载具LOD几何体(车身规格表.sedan, 载具LOD距离阈值米.中景);
  const 远 = 取载具LOD几何体(车身规格表.sedan, 载具LOD距离阈值米.中景 + 1);
  assert.ok(近.attributes.position.count > 中.attributes.position.count, '近景顶点必须多于中景');
  assert.ok(中.attributes.position.count > 远.attributes.position.count, '中景顶点必须多于远景');
  assert.ok(交通文件.includes('取载具LOD几何体(spec, 载具LOD距离阈值米.近景)'), '交通必须按共享阈值建近景');
  assert.ok(交通文件.includes('const bodyInst = bodies[c.bodyType][取载具LOD档(距焦)];'), '每车档位必须由共享判定函数给出');
  assert.ok(!交通文件.includes('CAR_PROXY_DISTANCE'), '旧的硬编码远近切换必须移除');
});

test('分层_更新收到速度与战斗姿态且相位可按速度选步态', () => {
  assert.ok(控制器文件.includes('速度: Math.abs(p.speed),'), '分层上下文必须带速度');
  assert.ok(控制器文件.includes('运动状态: 动作名转状态(分层动作),'), '分层上下文必须带运动状态');
  assert.ok(控制器文件.includes('战斗姿态: 取战斗姿态({ 快照: globalThis.__leonidaWorld?.快照, 开枪中: 战斗状态?.射击 === true })'), '分层上下文必须带战斗姿态');
  assert.ok(控制器文件.includes('p.真实人物.分层.更新(dt, p.真实人物.分层.时钟 + dt, 分层上下文);'), '更新参数顺序必须是 (dt, 时钟+dt, 上下文)');
  const 片段 = new Map(['idle', 'walk', 'run', 'sprint', 'aim'].map((名) => [名, { name: 名, duration: 1, tracks: [{ name: 'Hips.quaternion' }] }]));
  const 分层 = 拆分片段表(片段);
  const 动作表 = new Map<string, unknown>();
  const 混合器 = {
    clipAction(片段定义: { name: string; duration: number }) {
      const 键 = 片段定义.name;
      if (!动作表.has(键)) {
        动作表.set(键, {
          time: 0, reset() { return this; }, setLoop() { return this; }, setEffectiveWeight() { return this; },
          setEffectiveTimeScale() { return this; }, play() { return this; }, fadeIn() { return this; },
          fadeOut() { return this; }, stop() { return this; }, getClip() { return { duration: 片段定义.duration }; }
        });
      }
      return 动作表.get(键);
    },
    stopAllAction() { return 0; },
    update() { return 0; }
  };
  const 播放器 = new 分层播放器(混合器 as never, 分层.上半身 as never, 分层.下半身 as never) as unknown as { 更新(dt: number, 现在: number, 上下文: { 速度: number }): unknown; 当前状态(): { 状态: string } };
  播放器.更新(0.016, 0.016, { 速度: 5 });
  assert.equal(播放器.当前状态().状态, '跑', '速度 5 m/s 必须选跑步态');
  播放器.更新(0.016, 0.032, { 速度: 0.2 });
  assert.equal(播放器.当前状态().状态, '走', '速度 0.2 m/s 必须回落走路');
});

test('多人角色_更新前先报相机距离实现降频', () => {
  assert.ok(多人角色文件.includes('role.资源.设置距离(role.target.distanceTo(this.相机位置));'), '远端角色必须把相机距离交给资源实例');
  assert.equal(取动画更新频率(10), 60);
  assert.equal(取动画更新频率(40), 10);
  assert.equal(取动画更新频率(120), 5);
  const 实例 = Object.create(角色资源实例.prototype) as 角色资源实例;
  实例.设置距离(40);
  assert.equal(实例.更新频率, 取动画更新频率(40));
});

test('程序化近战_三个片段非空且时长合法', () => {
  for (const [名, 状态名] of [['meleeLeft', '近战左勾'], ['meleeRight', '近战右勾'], ['meleeKick', '近战踢']] as const) {
    const 定义 = (程序化动作定义 as Record<string, { 时长: number; 循环: boolean; 关键帧: Array<{ 时刻: number; 项: unknown[] }> }>)[名];
    assert.ok(定义, `${名} 必须存在`);
    assert.ok(定义.时长 > 0 && 定义.时长 <= 2, `${名} 时长非法`);
    assert.equal(定义.循环, false, `${名} 必须是一次性动作`);
    assert.ok(定义.关键帧.length >= 3, `${名} 关键帧太少`);
    assert.ok(定义.关键帧[0].项.length >= 6, `${名} 首帧必须给出真实骨骼关键帧`);
    assert.equal(状态表[状态名].片段, 名, `${状态名} 必须映射到 ${名}`);
  }
});

test('过场降载_接管中跳过剔除与远处 AI', () => {
  const 接管 = 过场降载开关(true);
  assert.equal(接管.更新场景剔除, false);
  assert.equal(接管.更新远处AI, false);
  const 空闲 = 过场降载开关(false);
  assert.equal(空闲.更新场景剔除, true);
  assert.equal(空闲.更新远处AI, true);
  assert.ok(主入口文件.includes('if (warmedUp && 任务演出系统.降载?.更新场景剔除 !== false) 更新场景剔除(cameraSystem.camera.position);'), '剔除必须受过场降载门控');
  assert.ok(主入口文件.includes('if (globalThis.__game?.任务演出?.降载?.更新远处AI === false) return;'), '远处 AI 必须受过场降载门控');
  assert.ok(任务演出文件.includes('this.降载 = 过场降载开关(this.过场接管中());'), '任务演出每帧必须刷新降载开关');
});

test('过场优先_旧 camera-set 在接管中被延后并在退出后恢复', () => {
  const 预设调用: string[] = [];
  const 任务 = new 任务演出({ 相机系统: { setCameraPreset(预设: string) { 预设调用.push(预设); } }, 音频: null, 后期: null });
  assert.equal(任务.请求相机预设('action'), false, '未接管时不该延迟');
  assert.equal(任务.延迟相机预设, null);
  任务.过场.接管标志 = true;
  assert.equal(任务.请求相机预设('action'), true, '接管中必须延后');
  assert.equal(任务.延迟相机预设, 'action');
  任务.过场.接管标志 = false;
  任务.每帧(0.016);
  assert.deepEqual(预设调用, ['action'], '过场退出后必须补上被延后的预设');
  assert.equal(任务.延迟相机预设, null);
  assert.ok(主入口文件.includes('if (任务演出系统.请求相机预设(预设)) return;'), '主入口必须先问过场能否接管预设');
});

test('追捕_世界客户端服务器优先_缺失时本地预测', () => {
  assert.ok(世界客户端文件.includes('追捕快照(): 追捕快照 | null'), '世界客户端必须暴露追捕快照');
  assert.ok(世界客户端文件.includes("数据来源: '服务器'"), '服务器数据来源必须标注');
  assert.ok(世界客户端文件.includes("数据来源: '本地预测'"), '预测数据来源必须标注');
  assert.ok(世界客户端文件.includes('预测追捕点位(星级, { x, z }, 朝向, 本地搜索半径(星级, 0))'), '缺服务器数据时必须用预测追捕点位');
  assert.ok(!世界客户端文件.includes('附近警察: 预测'), '不许把预测塞进服务器字段');
});

test('行人受击_走取受击反应与倒地时序', () => {
  assert.ok(行人系统文件.includes("import { 取受击反应, 倒地时序 } from '../../../shared/domain/动画过渡.js';"), '必须读动画过渡域');
  assert.ok(行人系统文件.includes('const 反应 = 取受击反应(部位, 力度);'), '受击反应必须来自域表');
  assert.ok(行人系统文件.includes('const 冲量 = 受击冲量(推力X, 推力Z, 部位, 力度);'), '击退必须走受击冲量');
  assert.ok(行人系统文件.includes('f.时序 = 反应.布娃娃 ? new 倒地时序(反应) : null;'), '重击必须挂倒地时序');
  assert.ok(行人系统文件.includes("if (结果.阶段 === '起身'"), '起身必须由倒地时序推进');
});
