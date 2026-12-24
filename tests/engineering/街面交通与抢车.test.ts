import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 路面行人警戒, 街面行人警戒参数, 停止距离米 } from '../../shared/domain/街面行人警戒.js';
import { 抢车半径米, 登车半径米, 是否可抢车, 到候选距离, 选最近登车候选 } from '../../shared/domain/登车载具.js';
import { 世界房间 } from '../../server/world/世界房间.js';

const 读 = (相对: string) => readFileSync(new URL(相对, import.meta.url), 'utf8');
const 交通文件 = 读('../../client/world/js/交通.js');
const 客户端文件 = 读('../../client/gameplay/世界客户端.ts');
const 控制器文件 = 读('../../client/world/js/控制器.js');
const 房间文件 = 读('../../server/world/世界房间.ts');
const 服务文件 = 读('../../server/网络/世界服务.ts');
const 协议文件 = 读('../../shared/protocol/消息协议.ts');
const HUD文件 = 读('../../client/ui/游戏HUD.ts');
const 行人文件 = 读('../../client/world/js/行人.js');
const 程序化动作文件 = 读('../../client/world/js/程序化动作.js');
const 执行器文件 = 读('../../client/world/js/反馈执行器.js');

test('路面行人警戒_站车道正中刹停', () => {
  const 结论 = 路面行人警戒(12, 0.2, 0.86, 2.25, 0.32);
  assert.equal(结论.级别, '刹停');
  assert.equal(结论.鸣笛, true);
  assert.ok(结论.制动距离米 > 8 && 结论.制动距离米 < 10);
});

test('路面行人警戒_停止距离按最大减速度计算_超过抓不住就刹不住', () => {
  assert.equal(停止距离米(0), 0);
  assert.equal(停止距离米(12), 12);
  assert.equal(停止距离米(24), 48);
  assert.equal(停止距离米(-5), 0);
  assert.equal(停止距离米(Number.NaN), Number.POSITIVE_INFINITY);
  assert.equal(路面行人警戒(26, 0.2, 0.86, 2.25, 0.32, 12).级别, '刹停', '23.43m 够停');
  assert.equal(路面行人警戒(12, 0.2, 0.86, 2.25, 0.32, 12).级别, '刹不住', '9.43m 不够停 12m 的停止距离');
  assert.equal(路面行人警戒(12, 0.2, 0.86, 2.25, 0.32, 4).级别, '刹停', '低速 1.33m 停止距离足够');
  assert.equal(路面行人警戒(12, 0.2, 0.86, 2.25, 0.32, 30).级别, '刹不住');
  assert.equal(路面行人警戒(26, 1.7, 0.86, 2.25, 0.32, 12).级别, '放缓', '横向 1.7m 且离得远：放缓');
  assert.equal(路面行人警戒(9, 1.7, 0.86, 2.25, 0.32, 12).级别, '刹不住', '横向 1.7m 但只剩 6.4m，停不下来就不再减速');
});

test('交通_刹不住时不再对玩家跟车制动也不绕行', () => {
  const 加速段 = 交通文件.slice(交通文件.indexOf('function accelerate(v) {'), 交通文件.indexOf('function react(v, dt) {'));
  assert.ok(加速段.includes("const 刹不住 = 警戒.级别 === '刹不住'"));
  assert.ok(加速段.includes('const pg = 刹不住 || (v.panic && v.evadeSide) ? Infinity : playerGap(v, 0)'));
  const 反应段 = 交通文件.slice(交通文件.indexOf('function react(v, dt) {'), 交通文件.indexOf('function calm(v) {'));
  assert.ok(反应段.includes("警戒.级别 !== '刹不住' && d.time * Math.max(1, v.speed) > 停止距离米(v.speed)) dodge(v, d)"), '刹不住时既不跟车也不绕行');
});

test('路面行人警戒_站路中央黄线上也该被看见并鸣笛', () => {
  const 结论 = 路面行人警戒(15, 1.7, 0.86, 2.25, 0.32);
  assert.equal(结论.级别, '放缓', '两车道之间属于放缓而不是继续全速通过');
  assert.equal(结论.鸣笛, true);
});

test('路面行人警戒_人行道与后方行人不受影响', () => {
  assert.equal(路面行人警戒(10, 6.5, 0.86, 2.25, 0.32).级别, '无', '人行道上的行人不得让车流减速');
  assert.equal(路面行人警戒(-8, 0.2, 0.86, 2.25, 0.32).级别, '无', '车尾方向的玩家不算挡路');
  assert.equal(路面行人警戒(街面行人警戒参数.留意前方米 + 5, 0.2, 0.86, 2.25, 0.32).级别, '无');
  assert.equal(路面行人警戒(Number.NaN, 0.2, 0.86, 2.25, 0.32).级别, '无');
});

test('交通_每帧不做行人乘车辆的检测', () => {
  const 加速段 = 交通文件.slice(交通文件.indexOf('function accelerate(v) {'), 交通文件.indexOf('function react(v, dt) {'));
  assert.ok(加速段.includes('路面警示(v)'), '车流减速必须走单点判定');
  const 警示段 = 交通文件.slice(交通文件.indexOf('function 路面警示(v) {'), 交通文件.indexOf('function react(v, dt) {'));
  assert.ok(!警示段.includes('pedestrianSystem'), '路面警示不得遍历行人');
  assert.ok(!警示段.includes('for ('), '路面警示必须 O(1)');
  assert.ok(交通文件.includes("from '../../../shared/domain/街面行人警戒.js'"));
});

test('交通_鸣笛不再依赖撞车预测', () => {
  const 反应段 = 交通文件.slice(交通文件.indexOf('function react(v, dt) {'), 交通文件.indexOf('function calm(v) {'));
  assert.ok(反应段.includes('警戒.级别 !== \'无\''), '站在车道上就该进入警戒，不必等撞车时间窗');
  assert.ok(反应段.includes('警戒.鸣笛'));
  assert.ok(反应段.includes('dodge(v, d)'), '既有绕行必须保留');
});

test('被撞_客户端按服务端撞击状态锁输入并播倒地动作', () => {
  assert.ok(客户端文件.includes("if (this.受撞中 && !this.快照?.self?.vehicleId) { 移动X = 0; 移动Y = 0; 速度 = 0; }"));
  assert.ok(客户端文件.includes("const 受撞状态 = 文本((self as Record<string, unknown>).撞击"));
  assert.ok(客户端文件.includes('this.受撞中 = 本帧受撞中;'));
  assert.ok(控制器文件.includes("受撞状态 === '硬直' ? '受击重'"));
  assert.ok(控制器文件.includes("受撞状态 === '倒地' ? '倒地'"));
  assert.ok(控制器文件.includes("受撞状态 === '恢复' ? '倒地'"));
  assert.ok(交通文件.includes("if (pe.type === 'person' && pe.受撞中 === true) {"), '倒地期间不再与服务端击退抢位置');
  const 受撞段 = 交通文件.slice(交通文件.indexOf("if (pe.type === 'person' && pe.受撞中 === true) {"), 交通文件.indexOf('const pShare = b.mass'));
  assert.ok(!受撞段.includes('reportCollision'), '倒地期间不得每帧重复上报，服务端已接管');
});

test('上车候选_距离与司机决定上车还是抢车', () => {
  const 位置 = { x: 0, z: 0 };
  const 候选 = [{ id: 'car-1', x: 1.2, z: 0 }, { id: 'car-2', x: 3.4, z: 0 }];
  assert.equal(选最近登车候选(位置, 候选)?.id, 'car-1');
  assert.equal(到候选距离(位置, 候选[0]!), 1.2);
  assert.equal(是否可抢车(1.2, true), true, '紧贴车门且有司机 → 抢车');
  assert.equal(是否可抢车(1.2, false), false, '空车不抢');
  assert.equal(是否可抢车(3.4, true), false, '隔着一辆车只算上车');
  assert.ok(抢车半径米 < 登车半径米);
  assert.ok(客户端文件.includes('private 载具交互候选(): 登车交互结论 | null'));
  assert.ok(客户端文件.includes("this.发送('vehicle:carjack', { vehicleId: 候选.id })"));
  assert.ok(客户端文件.includes("...(候选.有司机 ? {} : { seat: 'driver' as const })"), '有司机时交给服务端按空座优先分配');
  assert.ok(/处理上车 = \(\) => \{[\s\S]*?this\.发送\('vehicle:exit'\);/.test(客户端文件), '在车里按交互键必须直接下车，不能被换座吞掉');
  assert.ok(客户端文件.includes('private readonly 处理换座键'), '换座必须有独立按键入口');
  assert.ok(客户端文件.includes("意图.是按下(event, '上车')"), '换座键走既有上车键位');
  assert.ok(客户端文件.includes("this.发送('vehicle:seat', { seat: 换座 })"), '换座键发出 vehicle:seat');
  assert.ok(客户端文件.includes('按键: 世界交互按键.换座, 优先级: 30'), '换座提示用换座键且低于下车提示优先级');
  const 中文源 = 读('../../client/locales/zh-CN.ts');
  assert.ok(/处理换座键 = \(event: KeyboardEvent\) => \{[\s\S]*?意图\.有打开面板\(\)/.test(客户端文件), '换座键必须尊重已打开面板');
  assert.ok(客户端文件.includes('换座双击间隔毫秒'), '手柄/触屏用双击交互作为换座入口');
  assert.ok(客户端文件.includes("来源 !== '载具' || !this.快照?.self?.vehicleId"), '双击只对车内交互生效');
  assert.ok(客户端文件.includes("this.分层提示('上下文提示', 取文本('交互.换座入口提示'))"), '上车后提示换座入口');
  assert.ok(中文源.includes("'交互.换座入口提示'"), '换座入口提示文案必须走 locales');  const 中文 = 读('../../client/locales/zh-CN.ts');
  assert.ok(中文.includes("'交互.换到副驾': '换到副驾'"), '后排换副驾不能显示让出方向盘');
  assert.ok(中文.includes("'交互.离开载具': '下车'"), '下车提示文案存在');
  assert.ok(客户端文件.includes("const 可抢车 = 可登车 && 载具候选?.有司机 === true;"));
  assert.ok(HUD文件.includes("状态.可抢车 === true ? '交互.抢车'"));
  const 载具优先级 = Number((HUD文件.match(/const 载具提示优先级 = (\d+);/) ?? [])[1]);
  const 摊位优先级 = Number((读('../../client/world/js/街道家具.js').match(/const 提示优先级 = (\d+);/) ?? [])[1]);
  const 座位优先级 = Number((读('../../client/world/js/街道家具.js').match(/const 座位提示优先级 = (\d+);/) ?? [])[1]);
  assert.ok(载具优先级 > 摊位优先级 && 载具优先级 > 座位优先级, '车就在手边时上下车/抢车必须压过摊位与长椅提示，否则 E 被吞');
  assert.ok(客户端文件.includes("this.分层提示('抢车成功', 取文本('提示.抢车成功'))"), '抢车成功要有玩家可见反馈');
  assert.ok(客户端文件.includes("this.分层提示('被拽下车', 取文本('提示.被拽下车'))"), '被拽下车要有玩家可见反馈');
  assert.ok(!HUD文件.includes('把司机拽下来'), '玩家可见文案不得写进代码');
});

test('抢车_服务端权威裁定与通缉', () => {
  assert.ok(协议文件.includes("{ type: 'vehicle:carjack'; vehicleId: string }"));
  assert.ok(协议文件.includes("if (data.type === 'vehicle:carjack')"));
  assert.ok(服务文件.includes("if (message.type === 'vehicle:carjack') return void 执行动作('carjack', message.vehicleId);"));
  assert.ok(房间文件.includes("if (action === 'carjack' && typeof arg === 'string') return this.拉司机下车(player, arg);"));
  const 抢车段 = 房间文件.slice(房间文件.indexOf('抢车拒绝(id: string'), 房间文件.indexOf('private 上车('));
  assert.ok(抢车段.includes('player.vehicleId || player.本地模式 !== \'person\''), '已在车上的人不能再抢');
  assert.ok(抢车段.includes('距离(player.position, 载具.position) > 抢车半径米'), '服务端二次校验距离');
  assert.ok(抢车段.includes('抢车冷却毫秒'), '同一辆车抢车要有冷却');
  assert.ok(抢车段.includes("this.通缉.get(player.id)?.犯罪('carjack'"), '抢车记劫车通缉');
  assert.ok(抢车段.includes('司机.撞击 = 撞人后状态('), '被拽下的司机复用被撞倒地状态机');
  assert.ok(抢车段.includes("type: 'vehicle:carjacked'"));
});

test('抢车_真房间按服务端状态拒绝', () => {
  const 时钟 = { 现在: 1_700_000_000_000 };
  const room = new 世界房间('抢车房', () => 时钟.现在);
  const 房间内部 = room as unknown as { 车辆: Map<string, unknown> };
  房间内部.车辆.set('car-1', { id: 'car-1', kind: 'vehicle', position: { x: 0, y: 0, z: 0 }, heading: 0, variant: 'sedan', seats: 2 });
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0.4, y: 0, z: 0.2 };
  乙.position = { x: 0.3, y: 0, z: -0.3 };
  assert.equal(room.抢车拒绝('a', 'car-1'), 'NO_DRIVER', '空车抢不到');
  assert.equal(room.动作('b', 'enter', 'car-1', 0), true);
  assert.equal(乙.vehicleId, null, '上车编排期间延迟提交 vehicleId');
  for (let 帧 = 0; 帧 < 24; 帧 += 1) room.推进(0.05);
  assert.equal(乙.vehicleId, 'car-1', '上车编排结束提交 vehicleId');
  assert.equal(room.抢车拒绝('b', 'car-1'), 'CARJACK_REJECTED', '已经坐在驾驶位的人不能抢自己');
  assert.equal(room.拉司机下车(乙, 'car-1'), false, '自己不能抢自己');
  assert.equal(room.拉司机下车(甲, 'car-1'), true);
  let 拽下时状态 = '';
  for (let 帧 = 0; 帧 < 40 && 甲.vehicleId !== 'car-1'; 帧 += 1) {
    时钟.现在 += 100;
    room.推进(0.1);
    if (!拽下时状态 && 乙.vehicleId === null) 拽下时状态 = 乙.撞击.状态;
  }
  assert.equal(甲.vehicleId, 'car-1', '抢车是两段编排（拽司机→抢车），推进后必须坐进驾驶位');
  assert.equal(甲.vehicleSeat, 'driver');
  assert.equal(乙.vehicleId, null, '司机被拽下车');
  assert.equal(拽下时状态 === '硬直' || 拽下时状态 === '倒地', true, `被拽下的司机必须进入被撞状态机，实测 ${拽下时状态}`);
  assert.ok(甲.wantedLevel >= 1, '抢车必须涨通缉');
  const 事件表 = (room as unknown as { events: Array<{ type: string }> }).events;
  assert.ok(事件表.some(事件 => 事件.type === 'vehicle:carjacked'));
  assert.equal(room.抢车拒绝('a', 'car-1'), 'CARJACK_REJECTED', '抢完已经在车上了');
});


test('拽司机_姿态由服务端街面行人的骨架承载_不再多造一个本地司机', () => {
  const 接管段 = 交通文件.slice(交通文件.indexOf('function 处理接管事件(event) {'), 交通文件.indexOf('function 处理司机姿态(event) {'));
  assert.ok(!接管段.includes('司机下车('), '接管拽分支不得再造本地街面司机（服务端街面行人已是被拽司机）');
  assert.ok(接管段.includes('移除街车(v, false)'));
  assert.ok(交通文件.includes("window.addEventListener('leonida:npc-action', 处理司机姿态)"), 'D3 的司机姿态请求必须有人接');
  assert.ok(交通文件.includes("详情.动作状态 !== '被拽出'"), '只接被拽出');
  assert.ok(交通文件.includes('登记司机姿态(请求)'), '姿态要落到行人骨架通道');
  assert.ok(交通文件.includes('被拽司机: 司机姿态数()'), '街面状态要能读出被拽司机条目数');
  assert.ok(执行器文件.includes("'leonida:npc-action'"), '派发方仍在 D3 执行器');
});

test('拽司机_行人骨架接姿态通道且受司机上限约束', () => {
  assert.ok(行人文件.includes('if (updatePose && !this.应用司机姿态(owner)) this.solve();'), 'update 必须先问司机姿态通道');
  assert.ok(行人文件.includes('const 司机姿态上限 = 街面叙事参数.司机上限;'), '姿态条目上限沿用司机上限（有限司机）');
  assert.ok(行人文件.includes('if (!司机姿态表.has(目标id) && 司机姿态表.size >= 司机姿态上限)'), '超上限回收最旧');
  assert.ok(行人文件.includes('if (司机姿态表.size === 0) return false;'), '常空热路径直接短路');
  assert.ok(行人文件.includes('const 地面高 = 落点地面高(条目.落点X, 条目.落点Z);'), '起身地面高取落点地形');
  assert.ok(行人文件.includes('this.solveRise(秒, 地面高, 仰卧起身时序.poses, 仰卧起身时序.kneePole);'), '被拽出后接既有起身时序');
  assert.ok(行人文件.includes('this.placed = false;'), '姿态结束交还快照步态');
  assert.ok(行人文件.includes("import { 程序化动作定义 } from './程序化动作.js';"), '姿态数据只有程序化动作一处真源');
  assert.ok(程序化动作文件.includes('draggedOut: {') && 程序化动作文件.includes('enterVehicle: {'));
});

test('司机上车_回车到位播 enterVehicle 再落座', () => {
  const 推进段 = 交通文件.slice(交通文件.indexOf('function 推进司机们(dt) {'), 交通文件.indexOf('const 车道采样点'));
  assert.ok(推进段.includes("司机.骨架.摆姿('enterVehicle', 相位"), 'NPC 上车必须有动画');
  assert.ok(推进段.includes('驾驶上车秒'), '上车时长取片段时长');
  assert.ok(推进段.includes('司机.车.已下车 = false'), '播完才算回到车上');
  assert.ok(推进段.includes('街面计数.上车 += 1'));
  assert.ok(!推进段.includes("'离车'"), '被拽的本地司机旧阶段已删除');
  assert.ok(交通文件.includes("const 驾驶上车秒 = Math.max(0.4, 程序化时长秒('enterVehicle') || 1.2);"));
});

test('司机数量_本地司机与姿态条目都受司机上限约束', () => {
  assert.ok(交通文件.includes('司机们.length >= 街面叙事参数.司机上限'), '本地街面司机上限保留');
  assert.ok(交通文件.includes('new 行人群(Math.max(1, 街面叙事参数.司机上限)'), '行人群容量与上限一致');
  assert.ok(交通文件.includes('清理过期司机姿态();'), '过期姿态必须清扫');
  assert.ok(!交通文件.includes('离车位'), '被拽走的旧离车位支路已删除');
});

test('司机下车_从驾驶座播 exitVehicle 到车门且不再弹路怒药丸', () => {
  const 下车段 = 交通文件.slice(交通文件.indexOf('function 司机下车(车) {'), 交通文件.indexOf('function 开始上车(司机) {'));
  assert.ok(下车段.includes("司机.阶段 = '下车'"), '司机下车从下车阶段开始');
  assert.ok(下车段.includes('司机.座位 = 座位'), '起点取驾驶座');
  assert.ok(下车段.includes('司机.车位 = 车门'), '终点取车门');
  assert.ok(!下车段.includes('世界飘字'), '司机下车不得再弹路怒药丸');
  assert.ok(!交通文件.includes("取文本('交通.路怒')"), '路怒药丸调用已删除');
  const 推进段 = 交通文件.slice(交通文件.indexOf('function 推进司机们(dt) {'), 交通文件.indexOf('const 车道采样点'));
  assert.ok(推进段.includes("司机.骨架.摆姿('exitVehicle', 相位"), 'NPC 下车必须有 exitVehicle 动画');
  assert.ok(推进段.includes("上下车进度('下车', 司机.计时 * 1000"), '下车沿上下车进度路径');
  assert.ok(推进段.includes("上下车进度('上车', 司机.计时 * 1000"), '上车沿上下车进度路径');
  assert.ok(推进段.includes('进度.高度米 + 行人站姿骨盆高'), '骨盆高度随路径进度从座高到站姿');
  assert.ok(!推进段.includes('车外可见'), 'NPC 司机车内阶段也可见，不得按车外阈值隐藏');
  assert.ok(推进段.includes('司机群.add(司机.骨架, 0)'), '司机骨架每帧入群可见');
  assert.ok(推进段.includes("司机.阶段 = '在座'"), '入座后保留在座位直到车辆移除');
  assert.ok(交通文件.includes('驾驶座位置(') && 推进段.includes('驾驶座位置(司机.车)'), '座位取驾驶座偏移');
  assert.ok(交通文件.includes('司机.朝向 = 司机.车.yaw'), '入座朝向朝车头');
  assert.ok(交通文件.includes('驾驶座椅前后偏移米'), '座位含前后偏移');
});

test('抢车QTE_开始隐藏街车_成功等被拽司机登记后再移除', () => {
  const 段 = 交通文件.slice(交通文件.indexOf('function 处理抢车QTE事件(event) {'), 交通文件.indexOf("if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('leonida:world-event', 处理抢车QTE事件)"));
  assert.ok(段.includes('隐藏街车(v)'), 'QTE 开始隐藏街车避免与服务端车辆重影');
  assert.ok(段.includes('待移除抢车槽.add(槽)'), '成功不立刻移除街车');
  assert.ok(!段.includes("阶段 === '成功') { 移除街车"), '成功分支不得直接移除街车');
  const 姿态段 = 交通文件.slice(交通文件.indexOf('function 处理司机姿态(event) {'), 交通文件.indexOf('function 处理抢车QTE事件(event) {'));
  assert.ok(姿态段.includes('移除已登记抢车街车(请求)'), '被拽司机登记后再移除街车');
  assert.ok(交通文件.includes('详情.车辆点'), '最近街车失败时用载荷车辆坐标');
});

test('控制器_编排路径插值与车门开合音效接线', () => {
  assert.ok(控制器文件.includes('上下车进度('), '控制器必须接线上下车进度');
  assert.ok(控制器文件.includes('真实车辆?.车门'), '控制器必须驱动车门节点');
  assert.ok(控制器文件.includes('更新车门('), '车门开合按分段表驱动');
  assert.ok(控制器文件.includes('音频.单次(种类'), '设置服务器载具触发上下车音效');
  assert.ok(控制器文件.includes('取编排姿态()'), '编排姿态读取单点');
  assert.ok(控制器文件.includes('应用编排位移('), '编排期间沿路径插值位移');
});

test('控制器_抢车路径压缩到一千二百毫秒且编排音效只在起手播一次', () => {
  assert.ok(控制器文件.includes("编排姿态.动作 === '抢车' && Number.isFinite(Number(编排姿态.相位))"), '抢车段按相位压缩路径');
  assert.ok(控制器文件.includes('* 1200'), '抢车路径按 1200 毫秒压缩');
  assert.ok(控制器文件.includes("if (this.编排音效标识) this.编排音效标识 = '';"), '编排起手音效已播时设置服务器载具不再重复播');
  assert.ok(控制器文件.includes('播放编排音效(动作)'), '编排音效按动作分派');
  assert.ok(控制器文件.includes("动作 === '下车' ? 'exitVehicle' : 动作 === '上车' || 动作 === '抢车' ? 'enterVehicle' : ''"), '下车播 exitVehicle，上车与抢车播 enterVehicle');
  assert.ok(控制器文件.includes('this.编排音效标识 !== 姿态.编排id'), '同一编排只播一次音效');
  assert.ok(控制器文件.includes('车门开合目标(类型, 路径毫秒, 座位)'), '车门开合按压缩后的路径毫秒驱动');
  assert.ok(控制器文件.includes("姿态.动作 === '抢车' && 上下车进度(类型, 路径毫秒, { 座位 }).阶段 === '开门' ? 1 : 车门开合目标(类型, 路径毫秒, 座位)"), '抢车开门段保持车门开启不回落');
});

test('世界客户端_反馈冲击事件接到相机轻冲击', () => {
  assert.ok(客户端文件.includes("window.addEventListener('leonida:feedback', this.处理反馈冲击)"), '必须监听反馈事件');
  assert.ok(客户端文件.includes("import { 轻冲击适用, type 反馈类别 } from '../../shared/domain/反馈编排.js';"), '轻冲击类别判定必须取领域层单源');
  assert.ok(客户端文件.includes('if (!镜头 || !轻冲击适用(投递?.类别)) return;'), '轻冲击只对抢车成功与被拽下车生效');
  assert.ok(客户端文件.includes('相机.轻冲击(Number(镜头.震动) || 0, Number(镜头.缩放) || 0)'), '反馈镜头必须转成相机轻冲击');
  assert.ok(客户端文件.includes("this.分层提示('处决', 取文本('战斗.处决完成'), { 世界点:"), '处决反馈走分层世界锚定');
  assert.ok(客户端文件.includes("相机.震动分级(速 >= 14 ? '碰撞' : '擦碰'"), '载具撞击保持原震动分级');
  const 摄像机文件 = 读('../../client/world/js/摄像机.js');
  assert.ok(摄像机文件.includes('轻冲击(震动强度 = 0, 缩放 = 0)'), '相机必须提供轻冲击入口');
  assert.ok(摄像机文件.includes('this.缩放冲击 = { 幅度: Math.min(0.12, 缩放)'), '轻冲击必须带缩放冲击');
});
