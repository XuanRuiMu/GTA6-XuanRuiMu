import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import {
  建执行条目, 推进编排, 由快照反推, 司机姿态, 伤害飘字配色, 伤害飘字文本, 片段名,
  注册司机姿态通道, 反馈执行器, 动作姿态挂点, 司机姿态片段, 司机姿态默认毫秒
} from '../../client/world/js/反馈执行器.js';
import { 编排目录表, 编排当前阶段 } from '../../shared/domain/动作编排.js';
import { 飘字缩放, 锚定屏幕位置, 锚定最小缩放, 锚定最大缩放 } from '../../client/world/js/世界飘字.js';

const 轻击载荷 = (段 = 1, 编排id = '自己-编排-1') => ({ 编排id, 动作: '轻击', 段, 动画状态: '近战左勾', 前摇毫秒: 189, 命中帧毫秒: 189, 收招毫秒: 411, 总毫秒: 600, 触发毫秒: 189, 可取消: true });

function 造挂点() {
  return { 活动: false, 编排id: '', 动作: '', 状态: '', 片段: '', 占用层: '', 阶段: '', 进度: 0, 相位: 0, 结束毫秒: 0, 降级: '' };
}

function 造执行器(选项: Record<string, unknown> = {}) {
  const 飘字记录: Array<{ 文本: string; 选项: Record<string, unknown> }> = [];
  const 通道记录: Array<Record<string, unknown>> = [];
  const 注销 = 注册司机姿态通道((详情: unknown) => { 通道记录.push(详情 as Record<string, unknown>); });
  const 执行器 = new 反馈执行器({
    时钟: () => Number(选项.现在 ?? 1000),
    取自己id: () => '自己',
    取快照: () => 选项.快照 ?? null,
    飘字: (文本: string, 选项值: Record<string, unknown>) => { 飘字记录.push({ 文本, 选项: 选项值 }); return { 文本 }; },
    派发司机姿态: (姿态: Record<string, unknown>, 时刻: number) => { 通道记录.push({ ...姿态, 起手毫秒: 时刻 }); return 姿态; },
    姿态挂点: 造挂点()
  });
  执行器.安装({ addEventListener() { }, removeEventListener() { } } as unknown as typeof globalThis);
  return { 执行器, 飘字记录, 通道记录, 注销 };
}

test('执行器_条目时序全部来自事件载荷与领域表', () => {
  const 条目 = 建执行条目(轻击载荷(), 1000, { actorId: '自己' });
  assert.ok(条目);
  assert.equal(条目.片段, 'meleeLeft');
  assert.equal(条目.起手毫秒, 1000);
  assert.equal(条目.命中毫秒, 1189);
  assert.equal(条目.结束毫秒, 1600);
  assert.equal(条目.命中毫秒 - 条目.起手毫秒, 条目.编排.命中帧毫秒);
  assert.equal(条目.编排.命中帧毫秒, 189, '命中帧来自动画事件帧表而非出招常数');
  assert.equal(编排目录表.轻击.总预算毫秒, 条目.结束毫秒 - 条目.起手毫秒);
});

test('执行器_命中帧边界由事件起手时刻决定而不是本地计时', () => {
  const 条目 = 建执行条目(轻击载荷(), 5000, { actorId: '自己' });
  assert.ok(条目);
  const 前 = 推进编排(条目, 5188);
  assert.ok(前);
  assert.equal(前.阶段, '前摇');
  assert.equal(前.命中, false);
  const 命中 = 推进编排(条目, 5189);
  assert.ok(命中);
  assert.equal(命中.阶段, '命中帧');
  assert.equal(命中.命中, true);
  const 收招 = 推进编排(条目, 5300);
  assert.ok(收招);
  assert.equal(收招.阶段, '收招');
  assert.ok(Math.abs(收招.相位 - 300 / 600) < 1e-9);
  assert.equal(推进编排(条目, 5600)?.完成, true);
  assert.deepEqual(推进编排(条目, 189 + 5000), 推进编排({ ...条目, 起手毫秒: 0 }, 189));
  assert.deepEqual(编排当前阶段(条目.编排, 189).阶段, '命中帧');
});

test('执行器_重击按事件段位取踢击片段且命中帧275', () => {
  const 条目 = 建执行条目({ 编排id: '自己-编排-2', 动作: '重击', 动画状态: '近战踢' }, 0, { actorId: '自己' });
  assert.ok(条目);
  assert.equal(条目.片段, 'meleeKick');
  assert.equal(条目.编排.命中帧毫秒, 275);
});

test('执行器_片段名映射覆盖上下车与受击', () => {
  assert.equal(片段名('上车'), 'enterVehicle');
  assert.equal(片段名('下车'), 'exitVehicle');
  assert.equal(片段名('受击重'), 'hit');
  assert.equal(片段名('不存在的状态'), '');
});

test('执行器_无事件时按快照反推并标记降级', () => {
  const 反推 = 由快照反推({ 阶段: '挥招', 连段: 2, 剩余毫秒: 60 }, 2000);
  assert.ok(反推);
  assert.equal(反推.降级, '快照反推');
  assert.equal(反推.动作, '轻击');
  assert.equal(反推.段, 2);
  assert.equal(反推.片段, 'meleeRight');
  assert.equal(反推.已过毫秒, 编排目录表.轻击.出招预算毫秒 - 60);
  assert.ok(['前摇', '命中帧', '收招'].includes(反推.阶段));
  assert.equal(由快照反推({ 阶段: '待机' }, 0), null);
  const 重 = 由快照反推({ 阶段: '挥招', 连段: 0, 剩余毫秒: 275 }, 0);
  assert.ok(重);
  assert.equal(重.动作, '重击');
  assert.equal(重.片段, 'meleeKick');
});

test('执行器_事件驱动姿态并发布到挂点', () => {
  const { 执行器, 注销 } = 造执行器({ 现在: 1000 });
  执行器.处理启动({ payload: 轻击载荷(), actorId: '自己', 到达毫秒: 1000 });
  const 挂点 = (执行器 as unknown as { 姿态挂点: Record<string, unknown> }).姿态挂点;
  assert.equal(挂点.活动, true);
  assert.equal(挂点.片段, 'meleeLeft');
  assert.equal(挂点.阶段, '前摇');
  assert.equal(挂点.编排id, '自己-编排-1');
  执行器.每帧(1189);
  assert.equal(挂点.阶段, '命中帧');
  assert.equal(挂点.进度, 1);
  执行器.每帧(1700);
  assert.equal(挂点.活动, false, '事件结束必须释放姿态');
  assert.equal((执行器 as unknown as { 条目: Map<string, unknown> }).条目.size, 0);
  注销();
});

test('执行器_无事件时同一条链上回退快照反推且标记降级', () => {
  const { 执行器, 注销 } = 造执行器({ 快照: { self: { 近战: { 阶段: '挥招', 连段: 1, 剩余毫秒: 120 } } }, 现在: 1000 });
  执行器.每帧(1000);
  const 挂点 = (执行器 as unknown as { 姿态挂点: Record<string, unknown> }).姿态挂点;
  assert.equal(挂点.活动, true);
  assert.equal(挂点.降级, '快照反推');
  assert.equal(挂点.片段, 'meleeLeft');
  assert.equal(挂点.阶段, '前摇');
  注销();
});

test('执行器_取消结算立即释放且不残留姿态', () => {
  const { 执行器, 注销 } = 造执行器({ 现在: 1000 });
  执行器.处理启动({ payload: 轻击载荷(), actorId: '自己', 到达毫秒: 1000 });
  const 挂点 = (执行器 as unknown as { 姿态挂点: Record<string, unknown> }).姿态挂点;
  assert.equal(挂点.活动, true);
  执行器.处理结算({ payload: { 编排id: '自己-编排-1', 动作: '轻击', 结果: '取消' }, actorId: '自己', 到达毫秒: 1030 });
  assert.equal(挂点.活动, false);
  assert.equal((执行器 as unknown as { 条目: Map<string, unknown> }).条目.size, 0);
  注销();
});

test('执行器_非自己发起的编排不驱动本地姿态', () => {
  const { 执行器, 注销 } = 造执行器({ 现在: 1000 });
  执行器.处理启动({ payload: 轻击载荷(1, '别人-编排-9'), actorId: '别人', 到达毫秒: 1000 });
  const 挂点 = (执行器 as unknown as { 姿态挂点: Record<string, unknown> }).姿态挂点;
  assert.equal(挂点.活动, false);
  assert.equal((执行器 as unknown as { 条目: Map<string, unknown> }).条目.size, 1);
  注销();
});

test('执行器_伤害飘字锚在世界点并按档位配色', () => {
  const { 执行器, 飘字记录, 注销 } = 造执行器();
  const 结果 = 执行器.处理伤害({ 世界点: { x: 12.5, y: 1.2, z: -8 }, 伤害: 17.4, 档位: '黄', 部位: '头' });
  assert.ok(结果);
  assert.deepEqual(飘字记录[0].选项.世界点, { x: 12.5, y: 1.2, z: -8 });
  assert.equal(飘字记录[0].文本, '17');
  assert.equal(飘字记录[0].选项.颜色, 伤害飘字配色('黄'));
  assert.equal(伤害飘字文本(0), '');
  assert.equal(伤害飘字文本(Number.NaN), '');
  assert.equal(执行器.处理伤害({ 世界点: { x: Number.NaN, y: 0, z: 0 }, 伤害: 5 }), null);
  assert.equal(执行器.处理伤害({ 世界点: { x: 1, y: 1, z: 1 }, 伤害: 0 }), null);
  注销();
});

test('执行器_锚定文本只在有效世界点落字', () => {
  const { 执行器, 飘字记录, 注销 } = 造执行器();
  assert.ok(执行器.处理锚定文本({ 文案: '完美格挡', 世界点: { x: 1, y: 2, z: 3 }, 配色: '白金', 强调: true }));
  assert.equal(飘字记录.length, 1);
  assert.deepEqual(飘字记录[0].选项.世界点, { x: 1, y: 2, z: 3 });
  assert.equal(飘字记录[0].选项.强调, true);
  assert.equal(执行器.处理锚定文本({ 文案: 'x', 世界点: { x: 0, y: Number.NaN, z: 0 } }), null);
  assert.equal(执行器.处理锚定文本({ 文案: '' }), null);
  注销();
});

test('执行器_拽司机把司机姿态派到通道并带世界点', () => {
  const { 执行器, 通道记录, 注销 } = 造执行器({ 现在: 4321 });
  const 姿态 = 司机姿态({ type: 'vehicle:carjacked', actorId: '自己', targetId: '司机-7', payload: { x: 30.2, z: -12.8, vehicleId: '车-3' } });
  assert.ok(姿态);
  assert.equal(姿态.动作状态, '被拽出');
  assert.equal(姿态.片段, 司机姿态片段);
  const 结果 = 执行器.处理世界事件({ type: 'vehicle:carjacked', actorId: '自己', targetId: '司机-7', payload: { x: 30.2, z: -12.8, vehicleId: '车-3' } });
  assert.ok(结果);
  assert.equal(通道记录.length, 1);
  assert.equal(通道记录[0].目标id, '司机-7');
  assert.equal(通道记录[0].动作状态, '被拽出');
  assert.equal(通道记录[0].起手毫秒, 4321);
  assert.deepEqual(通道记录[0].世界点, { x: 30.2, y: 1.05, z: -12.8 });
  注销();
});

test('执行器_拽司机姿态透传座位点且时长压到六百毫秒', () => {
  assert.equal(司机姿态默认毫秒, 600);
  const 姿态 = 司机姿态({ type: 'vehicle:carjacked', actorId: '自己', targetId: '司机-7', payload: { x: 30.2, z: -12.8, vehicleId: '车-3', 座位点: { x: 29.4, z: -12.1 } } });
  assert.ok(姿态);
  assert.equal(姿态.时长毫秒, 600);
  assert.deepEqual(姿态.座位点, { x: 29.4, z: -12.1 });
  assert.deepEqual(姿态.车辆点, undefined);
  const 无座 = 司机姿态({ type: 'vehicle:carjacked', actorId: '自己', targetId: '司机-7', payload: { x: 30.2, z: -12.8, vehicleId: '车-3' } });
  assert.equal(无座?.座位点, undefined);
});

test('执行器_别人抢车不驱动本机司机姿态且无关事件被忽略', () => {
  const { 执行器, 通道记录, 注销 } = 造执行器({ 现在: 10 });
  assert.equal(执行器.处理世界事件({ type: 'vehicle:carjacked', actorId: '别人', targetId: '司机-1', payload: { x: 1, z: 1 } }), null);
  assert.equal(执行器.处理世界事件({ type: 'player:wave', actorId: '自己', payload: {} }), null);
  assert.equal(司机姿态({ type: 'vehicle:carjacked', actorId: '自己', payload: { x: 1, z: 1 } }), null, '缺司机 id 不得产生姿态');
  assert.equal(通道记录.length, 0);
  注销();
});

test('世界飘字_世界点锚定缩放随距离衰减并夹在上下限', () => {
  assert.equal(飘字缩放(0), 锚定最大缩放);
  assert.ok(飘字缩放(30) < 飘字缩放(5));
  assert.equal(飘字缩放(1000), 锚定最小缩放);
  assert.equal(飘字缩放(Number.NaN), 锚定最大缩放);
  assert.ok(飘字缩放(-5) <= 锚定最大缩放);
});

test('世界飘字_世界锚定用相机投影_背后与视野外返回空', () => {
  const 相机 = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000);
  相机.position.set(0, 0, 10);
  相机.lookAt(0, 0, 0);
  相机.updateMatrixWorld(true);
  const 前 = 锚定屏幕位置({ x: 0, y: 0, z: 0 }, 相机, 800, 600);
  assert.ok(前 && Math.abs(前.x - 400) < 1);
  assert.equal(锚定屏幕位置({ x: 0, y: 0, z: 40 }, 相机, 800, 600), null);
  assert.equal(锚定屏幕位置({ x: Number.NaN, y: 0, z: 0 }, 相机, 800, 600), null);
});

test('世界飘字源码_锚定项跟随相机且不再固定 13%/15%', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/世界飘字.js', import.meta.url), 'utf8');
  assert.ok(源码.includes('锚定飘字类名'));
  assert.ok(源码.includes('投影到屏幕'));
  assert.ok(源码.includes('推进锚定项'));
  assert.ok(源码.includes('world-float-anchor'));
});

test('世界客户端源码_编排事件与伤害飘字已派发', () => {
  const 源码 = readFileSync(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
  assert.ok(源码.includes("'leonida:action-started'"));
  assert.ok(源码.includes("'leonida:action-resolved'"));
  assert.ok(源码.includes('payload: event.payload, actorId: event.actorId, targetId: event.targetId'));
  assert.ok(源码.includes("'leonida:damage-number'"));
  assert.ok(源码.includes("'leonida:melee-perfect'"));
  assert.ok(源码.includes("'leonida:melee-execute'"));
});

test('世界客户端源码_通知全部走分层_系统错误才回退横幅', () => {
  const 源码 = readFileSync(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
  assert.ok(!源码.includes('闪烁提示'), '一刀切横幅调用点必须清零');
  assert.ok(源码.includes('if (this.HUD?.显示分层) {'), '有 HUD 时一律走分层，不得回退横幅');
  assert.ok(源码.includes('this.HUD.显示分层(类别, value, 归一选项);'));
  assert.ok(源码.includes('private 分层提示(类别: 反馈类别, value: string, 选项:'));
  const 系统错误数 = 源码.split("分层提示('系统错误'").length - 1;
  assert.ok(系统错误数 >= 4, '错误类必须进系统通道');
  const 分层数 = 源码.split('分层提示(').length - 1;
  assert.ok(分层数 >= 30, `分层调用点 ${分层数} 偏少`);
});

test('主入口源码_挥拳不再直写 fire 片段', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/主入口.js', import.meta.url), 'utf8');
  const 拳段 = 源码.slice(源码.indexOf("window.addEventListener('leonida:punch'"), 源码.indexOf('const 近战意图协议表'));
  assert.ok(拳段.length > 0);
  assert.ok(!拳段.includes('播放上半身'), '挥拳不得再直写上半身片段');
  assert.ok(源码.includes('new 反馈执行器('));
  assert.ok(源码.includes('动作执行器.安装()'));
  assert.ok(源码.includes('注册每帧回调(() => 动作执行器.每帧())'));
});

test('主入口源码_近战材质音与收藏拾取已去重_反馈音效唯一owner', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/主入口.js', import.meta.url), 'utf8');
  assert.ok(!源码.includes('近战音效事件表'), '近战材质音监听表应移除');
  assert.ok(!源码.includes('audioSystem.子弹命中'), '近战材质音不得与反馈音效叠加');
  assert.ok(源码.includes("new CustomEvent('leonida:bullet-impact'"), '枪械命中表面事件仍应保留');
  assert.ok(!源码.includes("类型 === 'collection:found') audioSystem.拾取()"), '收藏发现不得与反馈 signal 双音');
  assert.ok(源码.includes("类型 === 'player:damaged') 射击反馈系统.受击()"), '受击红闪与震动仍由主入口负责');
});

test('程序化动作_司机被拽出姿态已落库且不循环', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/程序化动作.js', import.meta.url), 'utf8');
  assert.ok(源码.includes('draggedOut: {'));
  const 定义 = 源码.slice(源码.indexOf('draggedOut: {'));
  assert.ok(定义.includes('循环: false'));
  assert.ok(定义.includes("'UpperArm_R', 侧向, 58"), '司机双臂必须外张');
});

test('控制器源码_编排姿态优先级高于服务端快照动作', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/控制器.js', import.meta.url), 'utf8');
  assert.ok(源码.includes('globalThis.__leonida动作姿态'));
  assert.ok(源码.includes('受撞动作 || 编排动作 ||'));
  assert.ok(源码.includes('编排动作 ? 编排姿态.相位 : null'));
  assert.ok(源码.includes('应用网络校正'), 'C6 校正语义必须仍在');
});

test('动作分层源码_播放可带起始相位_缺省不改变行为', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/动作分层.js', import.meta.url), 'utf8');
  assert.ok(源码.includes('播放(名称, 起始相位)'));
  assert.ok(源码.includes('取待相位(目标)'));
});

test('姿态挂点名与远端编排共用同一模块', () => {
  assert.equal(动作姿态挂点, '__leonida动作姿态');
  const 源码 = readFileSync(new URL('../../client/gameplay/多人角色.ts', import.meta.url), 'utf8');
  assert.ok(源码.includes("'leonida:action-started'"));
  assert.ok(源码.includes('建执行条目'));
});

test('彩蛋呈现源码_全部走帮助卡且无顶部飘字', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/彩蛋呈现.js', import.meta.url), 'utf8');
  assert.ok(源码.includes("export function 彩蛋帮助(文本, 说明 = '')"));
  assert.ok(源码.includes("界面.显示分层('彩蛋支线', 文案, { 说明: 说明 || 取文本('设置.通知.帮助文本.说明') })"));
  assert.equal(源码.includes('世界飘字'), false, '彩蛋不得再走顶部药丸');
  assert.equal((源码.match(/彩蛋帮助\(取文本\(/g) ?? []).length, 14);
  const 具体说明 = 源码.match(/彩蛋帮助\(取文本\('[^']+'\), 取文本\('提示\.彩蛋\.说明\.[^']+'\)\)/g) ?? [];
  assert.equal(具体说明.length, 14, '14 处彩蛋帮助必须逐条传具体说明');
  assert.equal(源码.includes("彩蛋帮助(取文本('提示.密码键盘.确认'))"), false, '不得再使用无说明的通用回退调用');
});

test('抢劫交互源码_收藏完成走卡片且不重复飘字', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/抢劫交互.js', import.meta.url), 'utf8');
  assert.ok(源码.includes("世界飘字(完整, { 位置: '上方', 强调: true, 副标题: 说明, 时长毫秒: 4200 })"));
  assert.equal((源码.match(/世界飘字\(/g) ?? []).length, 1, '收藏发现由世界客户端世界锚定，交互层不得再飘字');
  assert.ok(源码.includes("播放收藏完成(副标题 = '')"));
});

test('世界客户端源码_反馈监听清理与红闪伤害换座被擒挣脱说明', () => {
  const 源码 = readFileSync(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
  assert.ok(源码.includes("window.removeEventListener('leonida:feedback', this.处理反馈冲击)"));
  assert.ok(源码.includes('反馈?.红闪?.()'));
  assert.ok(源码.includes('伤害: 数字(event.payload?.伤害)'));
  assert.ok(源码.includes("this.HUD.显示字幕('', 取文本(this.换座文本键(规范化座位(event.payload?.座位), '提示')), 1200)"), '换座提示按座位 id 取本地化文案');
  assert.ok(源码.includes("this.分层提示('被擒', 取文本('战斗.近战.被擒')"));
  assert.ok(源码.includes("this.分层提示('挣脱', 取文本('战斗.近战.挣脱提示')"));
  assert.ok(源码.includes('说明: 进度'));
  assert.ok(源码.includes("说明: 取文本('设置.通知.帮助文本.说明')"));
  assert.ok(源码.includes('private 抢劫世界点()'));
  assert.ok(源码.includes('private 自身世界点()'));
});

test('游戏HUD源码_反馈监听只对非轻冲击非受击走震动分级', () => {
  const 源码 = readFileSync(new URL('../../client/ui/游戏HUD.ts', import.meta.url), 'utf8');
  assert.ok(源码.includes("if (轻冲击适用(投递.类别) || 投递.类别 === '受击') return;"));
  assert.ok(源码.includes("相机.震动分级('碰撞', Number(投递.镜头.震动) || 0)"));
  assert.equal(源码.includes('相机.轻冲击'), false, '轻冲击只由世界客户端单源触发');
});

test('世界飘字源码_锚定最短两百毫秒且静默异常记录', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/世界飘字.js', import.meta.url), 'utf8');
  assert.ok(源码.includes('Math.max(200, Math.min(4000, Number(选项.时长毫秒) || 1200))'));
  assert.ok(源码.includes("记录静默异常('界面', '读取画质档失败'"));
  assert.ok(源码.includes("记录静默异常('界面', '读取减少动效失败'"));
  assert.ok(源码.includes("记录静默异常('界面', '读取帮助文本开关失败'"));
  assert.equal(/catch\s*\{/.test(源码), false, 'catch 必须记录');
});

test('任务演出源码_任务开始音效与失败卡三点二秒且无死事件', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/任务演出.js', import.meta.url), 'utf8');
  assert.ok(源码.includes("this.音频?.单次?.('missionStart', null, { intensity: 0.9 })"));
  assert.ok(源码.includes("{ ...任务失败演出, 横幅秒: 3.2 }"));
  assert.equal(源码.includes('objective-changed'), false);
  assert.equal(源码.includes('提示目标变化'), false);
});

test('成就面板源码_角标三秒且静默异常记录', () => {
  const 源码 = readFileSync(new URL('../../client/ui/成就面板.ts', import.meta.url), 'utf8');
  assert.ok(源码.includes('export const 角标显示毫秒 = 3000;'));
  assert.ok(源码.includes("记录静默异常('界面', '成就音效失败'"));
  assert.equal(源码.includes('catch { void 0; }'), false);
  assert.equal(源码.includes('成就样式'), false);
});

test('射击反馈源码_红闪不带震动', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/射击反馈.js', import.meta.url), 'utf8');
  const 红闪 = 源码.slice(源码.indexOf('  红闪() {'), 源码.indexOf('  受击() {'));
  assert.ok(红闪.includes('this.红边起始 = this.时钟;'));
  assert.equal(红闪.includes('震动'), false, '红闪不得带相机震动');
  assert.match(源码, /受击\(\) \{\s+this\.红闪\(\);/);
});
