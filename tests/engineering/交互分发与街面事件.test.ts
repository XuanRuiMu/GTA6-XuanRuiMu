import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as 意图 from '../../client/input/意图.js';
import { 世界交互按键 } from '../../client/world/js/按键配置.js';
import { 按键显示名 } from '../../client/input/绑定.js';
import { 文本 as 中文 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文 } from '../../client/locales/en-US.js';

const 读 = (相对: string) => readFileSync(new URL(相对, import.meta.url), 'utf8').split('\r\n').join('\n');

const HUD文件 = 读('../../client/ui/游戏HUD.ts');
const 交通文件 = 读('../../client/world/js/交通.js');
const 设置文件 = 读('../../client/ui/设置与引导.ts');
const 协议文件 = 读('../../shared/protocol/消息协议.ts');
const 服务文件 = 读('../../server/网络/世界服务.ts');
const 房间文件 = 读('../../server/world/世界房间.ts');

test('交互候选门控_有提示时只让交互键让位', () => {
  意图.重置();
  意图.设交互候选(false);
  assert.equal(意图.有交互候选(), false);
  assert.equal(意图.键位视角累加(0.12, 0), true, '无候选时按键转向必须生效');
  意图.取视角增量();
  意图.设交互候选(true);
  assert.equal(意图.有交互候选(), true);
  assert.equal(意图.键位视角累加(0.12, 0), true, '左转键不受交互候选影响');
  意图.取视角增量();
  assert.equal(意图.键位视角累加(-0.12, 0, true), false, '交互键 E 在有候选时让位给交互');
  assert.equal(意图.取视角增量().偏航, 0);
  意图.设交互候选(false);
  assert.equal(意图.键位视角累加(-0.12, 0, true), true);
  意图.重置();
});

test('交互提示键_读按键配置而不是字面量', () => {
  assert.equal(世界交互按键.交互, 'KeyE');
  assert.equal(按键显示名(世界交互按键.交互), 'E');
  assert.ok(HUD文件.includes("import { 世界交互按键 } from '../world/js/按键配置.js';"));
  assert.ok(HUD文件.includes('按键: 世界交互按键.交互'), '提示按键必须下发物理码，显示名由 HUD 统一翻译');
  assert.ok(!HUD文件.includes('按键: 按键显示名('), '提示按键不得下发显示名');
  assert.ok(!HUD文件.includes("按键: 'E'"), '提示键不得写字面量 E');
  assert.ok(HUD文件.includes('this.世界提示按键.textContent = 最佳.按键 ? 按键显示名(最佳.按键) : \'\';'), '世界提示键要按物理码翻译成显示名');
});

test('交互候选_每帧由提示表写入而不是只读', () => {
  const 渲染段 = HUD文件.slice(HUD文件.indexOf('private 渲染世界提示(): void {'), HUD文件.indexOf('private 设置清单折叠('));
  assert.ok(渲染段.includes('意图.设交互候选(Boolean(最佳 && 最佳.按键 === 世界交互按键.交互))'), '提示表必须把交互键是否被占用写进意图层');
  const 刷新段 = HUD文件.slice(HUD文件.indexOf('private 刷新本地候选('), HUD文件.indexOf('private 发布提示('));
  assert.ok(刷新段.includes('本地交互提示(状态, 状态模式)'), '每帧候选必须由纯函数按当前状态现算');
  const 候选段 = HUD文件.slice(HUD文件.indexOf('export function 本地交互提示('), HUD文件.indexOf('private 渲染发现清单('));
  assert.ok(候选段.includes("'交互.离开载具'"));
  assert.ok(候选段.includes("'交互.进入载具'"));
  assert.ok(候选段.includes('状态.可登车'));
  assert.ok(候选段.includes("'交互.靠近玩家'"));
  assert.ok(候选段.includes("按键: ''"), '靠近玩家只提示不占交互键');
});

test('载具候选_服务端快照距离决定是否发布上下车提示', () => {
  const 客户端文件 = 读('../../client/gameplay/世界客户端.ts');
  assert.ok(客户端文件.includes('private 服务端登车候选(): 登车候选[]'));
  assert.ok(客户端文件.includes('private 街面登车候选(): 登车候选[]'), '街车接管候选必须与快照候选同构');
  assert.ok(客户端文件.includes('const 点 = { x: 数字(位置.x), z: 数字(位置.z) };'), '候选点必须只算一次');
  assert.ok(客户端文件.includes('选最近登车候选(点, this.服务端登车候选()) ?? 选最近登车候选(点, this.街面登车候选())'), '服务端快照候选必须优先于街车候选');
  assert.ok(客户端文件.includes('private 载具交互候选(): 登车交互结论 | null'), '上下车提示与登车动作必须共用同一个候选注册表');
  assert.ok(客户端文件.includes("最近玩家: this.最近玩家 || '', 可登车, 可抢车, 速度:"));
  assert.ok(客户端文件.includes("window.addEventListener('leonida:world-action', this.处理任务动作)"));
  assert.ok(客户端文件.includes('private 刷新任务提示()'));
  assert.ok(客户端文件.includes('按键: 世界交互按键.交互, 优先级: 45'));
  assert.ok(客户端文件.includes('在任务交互提示范围内(位置, 目标)'), '任务提示必须按到目标的距离门控');
  assert.ok(客户端文件.includes('const 位置 = this.快照?.self?.position as { x?: unknown; z?: unknown } | undefined;'));
  assert.ok(客户端文件.includes('目标列表.find(目标 => 目标?.任务id === 任务.id)'), '任务提示必须取该任务自己的目标坐标');
});

test('街面命中_路人出血倒地与街车损伤都在客户端本地判定', () => {
  const 主入口文件 = 读('../../client/world/js/主入口.js');
  const 行人文件 = 读('../../client/world/js/行人系统.js');
  const 射击文件 = 读('../../client/world/js/射击反馈.js');
  assert.ok(交通文件.includes('function 街面射击(起点, 方向'));
  assert.ok(交通文件.includes('pedestrianSystem.射击命中(起点, 单位, 最远)'));
  assert.ok(交通文件.includes('pedestrianSystem.射击倒下(人命中.行人'));
  assert.ok(交通文件.includes('施加损伤(v.车况 ?? 空车况'));
  assert.ok(交通文件.includes('移除街车(v, true)'));
  assert.ok(交通文件.includes('街面射击,'), '街面射击必须挂到交通系统接口上');
  assert.ok(交通文件.includes('取可接管车辆'), '街车接管扫描必须挂到交通系统接口上');
  assert.ok(行人文件.includes('function 射击命中(起点, 方向, 最远'));
  assert.ok(行人文件.includes('function 射击倒下(p, 推力X, 推力Z)'));
  assert.ok(主入口文件.includes('trafficSystem.街面射击('), '开火事件必须做本地街面射线');
  assert.ok(主入口文件.includes('相机.getWorldDirection(街面射线)'));
  assert.ok(射击文件.includes("命中 === '行人'"), '路人命中必须走血液喷溅');
  assert.ok(射击文件.includes("命中 === '街车'"), '街车命中必须留弹孔');
});

test('血腥度常量_两侧共用同一真源', () => {
  const 射击文件 = 读('../../client/world/js/射击反馈.js');
  assert.ok(射击文件.includes("from '../../../shared/domain/血腥参数.js'"));
  assert.ok(设置文件.includes("from '../../shared/domain/血腥参数.js'"));
  assert.ok(!射击文件.includes("='leonida.goreLevel'") && !射击文件.includes("'leonida.goreLevel'"));
  assert.ok(!设置文件.includes("'leonida.gore'"), '存储键不得在设置页再写一份字面量');
  assert.ok(!设置文件.includes("'leonida.dismemberment'"));
});

test('街面事件_步行玩家被街车撞走由服务端裁定', () => {
  assert.ok(交通文件.includes("const 街面撞人上报键 = 'traffic:struck';"));
  assert.ok(交通文件.includes('globalThis.__leonidaWorld?.发送?.(街面撞人上报键'));
  assert.ok(交通文件.includes('const 街面撞人最低速度 = 2.2;'));
  assert.ok(交通文件.includes('const 街面撞人上报冷却 = 1.6;'));
  assert.ok(协议文件.includes("{ type: 'traffic:struck'; x: number; z: number; speed: number }"));
  assert.ok(协议文件.includes("if (data.type === 'traffic:struck')"));
  assert.ok(协议文件.includes('data.speed > 60'));
  assert.ok(服务文件.includes('room.街面撞击(state.id!, message.x, message.z, message.speed)'));
  assert.ok(房间文件.includes('街面撞击(id: string, x: unknown, z: unknown, speed: unknown): boolean'));
  assert.ok(房间文件.includes('static readonly 街面撞击冷却毫秒 = 2000;'));
  assert.ok(房间文件.includes('static readonly 街面撞击上报半径 = 6;'));
  assert.ok(房间文件.includes('static readonly 街面撞人最低车速 = 2.2;'));
  assert.ok(房间文件.includes('private 在道路区域(x: number, z: number): boolean'));
  assert.ok(房间文件.includes('this.街面位移速度.set(id'));
  const 撞人段 = 房间文件.slice(房间文件.indexOf('街面撞击(id: string'), 房间文件.indexOf('街面击杀(id: string'));
  assert.ok(撞人段.includes('this.造成伤害(player, player, 反应.伤害)'), '伤害必须走既有造成伤害');
  assert.ok(撞人段.includes('撞人后状态('), '必须写入既有撞击状态机');
  assert.ok(撞人段.includes("type: 'vehicle:hit'"), '必须广播既有被撞事件给客户端反馈');
  assert.ok(!撞人段.includes('通缉'), '被撞不是玩家犯罪，不得涨通缉');
});

test('街面事件_车流鸣笛与绕行复用既有避让状态机', () => {
  const 反应段 = 交通文件.slice(交通文件.indexOf('function react(v, dt) {'), 交通文件.indexOf('function calm(v) {'));
  assert.ok(反应段.includes('街面鸣笛(v)'), '进入慌避后必须能鸣笛');
  assert.ok(反应段.includes('dodge(v, d)'), '既有绕行必须保留');
  assert.ok(交通文件.includes('音频.honk({ type: \'car\', id: \'街面车流\''));
  assert.ok(交通文件.includes('const 鸣笛间隔 = 2.4;'));
});

test('街面事件_街车损伤到阈值爆炸并移除残骸', () => {
  assert.ok(交通文件.includes("import { 施加损伤, 判定部位, 应爆炸, 空车况 } from './车辆损伤.js';"));
  assert.ok(交通文件.includes('function 街车损伤(v, nx, nz, speed) {'));
  assert.ok(交通文件.includes("window.dispatchEvent(new CustomEvent('leonida:traffic-explosion'"));
  assert.ok(交通文件.includes('function 移除街车(v, 爆炸) {'));
  assert.ok(交通文件.includes('v.edge = null;'));
  const 裂缝 = 交通文件.slice(交通文件.indexOf('function crunch(a, b, y, speed) {'), 交通文件.indexOf('function 街车损伤('));
  assert.ok(裂缝.includes('if (a === player.entity) 街车损伤(b, hit.nx, hit.nz, speed);'), '只有玩家参与的碰撞才记本地损伤');
  assert.ok(裂缝.includes('else if (b === player.entity) 街车损伤(a, hit.nx, hit.nz, speed);'));
});

test('座椅候选_长椅坐下站起冻结移动并在走远时自动起立', () => {
  const 街道 = 读('../../client/world/js/街道家具.js');
  assert.ok(街道.includes('const 座位半径 = 2.2;'));
  assert.ok(街道.includes('function 最近长椅(位置) {'));
  assert.ok(街道.includes("window.dispatchEvent(new CustomEvent('leonida:seat'"));
  assert.ok(街道.includes("取文本('交互.坐下')"));
  assert.ok(街道.includes("取文本('交互.站起')"));
  const 客户端文件 = 读('../../client/gameplay/世界客户端.ts');
  assert.ok(客户端文件.includes("window.addEventListener('leonida:seat', this.处理就座)"));
  assert.ok(客户端文件.includes('if (室内 || this.已就座) { 移动X = 0; 移动Y = 0; 速度 = 0; }'));
});

test('设置项_血腥度与断肢两个独立开关写入本地存储并广播', () => {
  assert.ok(设置文件.includes('private 创建血腥度行(): HTMLElement {'));
  assert.ok(设置文件.includes('private 创建断肢开关(): HTMLLabelElement {'));
  assert.ok(设置文件.includes("保存文本值(血腥度存储键, String(值))"));
  assert.ok(设置文件.includes('保存开关(出血设置存储键, 值 > 0)'));
  assert.ok(设置文件.includes("保存开关(断肢存储键, checked)"));
  assert.ok(设置文件.includes("window.dispatchEvent(new CustomEvent('leonida:gore', { detail: 读取血腥设置() }))"));
  assert.ok(设置文件.includes('this.创建血腥度行()'));
  assert.ok(设置文件.includes('this.创建断肢开关()'));
  assert.ok(!设置文件.includes('创建出血开关'), '血腥度与出血开关不得并存');
  assert.equal(中文['设置.出血'], '出血效果');
  assert.equal(英文['设置.出血'], 'Blood effects');
  assert.equal(中文['设置.血腥度'], '血腥度');
  assert.equal(英文['设置.断肢'], 'Dismemberment');
});

test('新交互文案_两套语言齐全', () => {
  for (const 键 of ['交互.坐下', '交互.站起', '交互.任务']) {
    assert.notEqual(中文[键 as keyof typeof 中文], undefined, 键);
    assert.notEqual(英文[键 as keyof typeof 英文], undefined, 键);
  }
  assert.ok(中文['交互.任务'].includes('{名称}'));
  assert.ok(英文['交互.任务'].includes('{name}'));
});

test('体力耗尽_客户端冲刺降级为步行且恢复后自动可用', () => {
  const 客户端文件 = 读('../../client/gameplay/世界客户端.ts');
  assert.ok(客户端文件.includes('const 冲刺 = Number(keys.sprint) > 0 && Number(this.快照?.self?.体力) > 0;'));
  assert.ok(客户端文件.includes("速度 = 长度 === 0 ? 0 : 潜行 ? 1.5 : 冲刺 ? 6 : 4;"));
});
