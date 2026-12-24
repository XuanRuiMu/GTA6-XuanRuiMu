import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 世界交互按键, 当前交互键 } from '../../client/world/js/按键配置.js';
import { 按键显示名 } from '../../client/input/绑定.js';
import { 文本 as 中文 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文 } from '../../client/locales/en-US.js';

const 读 = (相对: string) => readFileSync(new URL(相对, import.meta.url), 'utf8').split('\r\n').join('\n');

const HUD文件 = 读('../../client/ui/游戏HUD.ts');
const 交通文件 = 读('../../client/world/js/交通.js');
const 设置文件 = 读('../../client/ui/设置与引导.ts');
const 设置页显示 = 读('../../client/ui/界面/设置/设置页-显示.vue');
const 协议文件 = 读('../../shared/protocol/消息协议.ts');
const 服务文件 = 读('../../server/网络/世界服务.ts');
const 房间文件 = 读('../../server/world/世界房间.ts');

test('交互提示键_物理码来自绑定且右键走指针通道', () => {
  const 客户端文件 = 读('../../client/gameplay/世界客户端.ts');
  assert.equal(世界交互按键.交互, 'Mouse2');
  assert.equal(按键显示名(世界交互按键.交互), '右键');
  assert.ok(HUD文件.includes("window.addEventListener('keydown', this.世界交互键, true);"));
  assert.ok(HUD文件.includes("window.addEventListener('pointerdown', this.世界交互键 as EventListener, true);"), '交互键改鼠标右键后必须同时挂指针通道');
  assert.ok(HUD文件.includes("window.addEventListener('leonida:触屏长按', this.触屏长按交互);"), '触屏长按必须由 HUD 分发成 world-action');
  assert.ok(HUD文件.includes("import { 世界交互按键, 当前交互键 } from '../world/js/按键配置.js';"), '提示表与触屏门控必须共用同一按键真源');
  assert.ok(客户端文件.includes('按键: 世界交互按键.交互'), '提示按键必须下发物理码，显示名由 HUD 统一翻译');
  assert.ok(!HUD文件.includes('按键: 按键显示名('), '提示按键不得下发显示名');
  assert.ok(!HUD文件.includes("按键: 'E'"), '提示键不得写字面量 E');
  assert.ok(HUD文件.includes('const 键文 = 最佳.按键 ? this.提示键文案(最佳.按键) : \'\';'), '世界提示键要按物理码翻译成显示名');
  assert.ok(HUD文件.includes("动作键显示('交互', 取当前绑定() as Record<string, string[]>, '触屏') || 按键显示名(码);"), '触屏设备上交互提示必须换成手势表述');
  assert.ok(HUD文件.includes('const 交战码 = 码 === 世界交互按键.交互 && 上下文.has(\'战斗\') ? 当前交互键(上下文) : \'\';'), '持枪时交互提示必须换成战斗交互键');
  assert.equal(当前交互键(new Set(['世界'])), 世界交互按键.交互, '未持枪时交互键仍是世界基线动作的键');
  assert.equal(当前交互键(new Set(['世界', '战斗'])), 世界交互按键.战斗交互, '战斗上下文里交互键换成战斗交互键');
  assert.notEqual(当前交互键(new Set(['世界', '战斗'])), 世界交互按键.交互, '两条键必须真的不同，否则持枪时提示会骗人');
  assert.ok(HUD文件.includes('const 签名 = `${码}|${取绑定版本()}|${触屏}|${交战码}`;'), '提示键文案必须按绑定版本、设备态与战斗上下文缓存，三态不变不重解析');
  assert.ok(HUD文件.includes('if (this.提示键缓存?.签名 === 签名) return this.提示键缓存.文案;'), '缓存命中必须直接返回已解析文案');
});

test('交互通道_玩法交互与视图拖拽都走指针通道且不双发', () => {
  const 玩法文件 = 读('../../client/world/js/玩法交互.js');
  const 鼠标文件 = 读('../../client/input/设备/鼠标.js');
  const 触屏文件 = 读('../../client/world/js/触屏控制.js');
  assert.ok(玩法文件.includes("window.addEventListener('pointerdown', this.指针处理, true);"), '玩法交互必须挂指针按下通道，否则右键进不来');
  assert.ok(玩法文件.includes("window.addEventListener('pointerup', this.指针松开处理, true);"), '玩法交互必须挂指针抬起通道');
  assert.ok(玩法文件.includes("window.removeEventListener('pointerdown', this.指针处理, true);"), '销毁必须摘掉指针通道');
  assert.ok(玩法文件.includes('const 动作 = 意图.命中动作(event);'), '指针通道必须按绑定解析动作，不得写死按键码');
  assert.ok(玩法文件.includes('if (意图.是交互动作(动作) && this.触屏动作) return;'), '玩法自己的交互提示已由 HUD 长按/右键通道分发，不得双发');
  assert.ok(玩法文件.includes("if (typeof event.code !== 'string') return;"), '引擎界面只认键盘码，指针事件必须早退');
  assert.ok(鼠标文件.includes("window.dispatchEvent(new CustomEvent('leonida:视角拖拽'));"), '画布拖拽转视角必须派发事件给触屏长按取消链');
  assert.ok(触屏文件.includes("const 视角拖拽事件名 = 'leonida:视角拖拽';"));
  assert.ok(触屏文件.includes('window.addEventListener(视角拖拽事件名, () => this.取消长按判定());'));
  assert.ok(触屏文件.includes('参数.长按阈值毫秒'), '长按阈值必须来自输入参数，不得写死毫秒');
  assert.ok(触屏文件.includes('参数.长按位移像素'), '长按位移阈值必须来自输入参数');
  assert.ok(触屏文件.includes("this.updateButton(button, action, action === 'attack' ? this.长按 : null);"), '按下时就要把长按态交给攻击分流，否则长按期间会先打一拳');
  const 长按段 = 触屏文件.slice(触屏文件.indexOf('  开始长按判定(event) {'), 触屏文件.indexOf('  releaseButton(pointerId) {'));
  assert.ok(!长按段.includes('枪械'), '长按待定期间不得给枪械开后门');
});

function 触屏元素(额外: Record<string, unknown> = {}) {
  return {
    hidden: false,
    dataset: {},
    style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; } },
    classList: { contains: () => false, add() {}, remove() {}, toggle() {} },
    setAttribute() {},
    getAttribute: () => null,
    addEventListener() {},
    removeEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => [],
    hasPointerCapture: () => false,
    releasePointerCapture() {},
    setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
    ...额外
  };
}

const 触屏攻击键 = 触屏元素({ getAttribute: (名: string) => (名 === 'data-touch-action' ? 'attack' : null) });
const 触屏摇杆 = 触屏元素();
const 触屏旋钮 = 触屏元素();
const 触屏根 = 触屏元素({ querySelectorAll: (选择器: string) => (选择器.includes('[data-touch-action]') ? [触屏攻击键] : []) });

const 触屏全局 = globalThis as unknown as Record<string, unknown>;
触屏全局.document = {
  getElementById: (编号: string) => (编号 === 'touch-controls' ? 触屏根 : 编号 === 'touch-stick' ? 触屏摇杆 : 编号 === 'touch-stick-knob' ? 触屏旋钮 : null),
  querySelector: () => null,
  addEventListener() {},
  removeEventListener() {},
  createElement: () => 触屏元素(),
  body: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} }, dataset: {} },
  documentElement: 触屏元素(),
  hidden: false
};
触屏全局.window = globalThis;
触屏全局.addEventListener = () => {};
触屏全局.removeEventListener = () => {};
触屏全局.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
触屏全局.localStorage = { getItem: () => null, setItem() {} };
触屏全局.innerWidth = 1280;
触屏全局.innerHeight = 720;
触屏全局.dispatchEvent = () => true;

const { 触屏控制 } = await import('../../client/world/js/触屏控制.js');

type 触屏长按态 = { 已触发: boolean; 已取消: boolean };
type 触屏句柄 = {
  有世界交互: boolean;
  长按: 触屏长按态 | null;
  开始长按判定: (事件: { pointerId: number; clientX: number; clientY: number }) => void;
  检查长按位移: (事件: { pointerId: number; clientX: number; clientY: number }) => void;
  取消长按判定: () => void;
  releaseButton: (pointerId: number) => void;
  updateButton: (按钮: unknown, 动作: string, 长按?: 触屏长按态 | null) => void;
  设置战斗输入: (总线: unknown) => void;
  buttonPointers: Map<number, unknown>;
};

function 造长按控件() {
  (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld = { 快照: { self: { weapon: 'pistol' } } };
  const 记录: Array<{ 射击?: boolean }> = [];
  const 控件 = new 触屏控制({}) as unknown as 触屏句柄;
  控件.设置战斗输入({ 设置键鼠: (部分: { 射击?: boolean }) => 记录.push(部分) });
  控件.有世界交互 = true;
  控件.buttonPointers.set(1, { button: 触屏攻击键, action: 'attack' });
  return { 控件, 记录 };
}

function 按下攻击(控件: 触屏句柄) {
  控件.开始长按判定({ pointerId: 1, clientX: 10, clientY: 10 });
  控件.updateButton(触屏攻击键, 'attack', 控件.长按);
}

test('触屏长按_待定期间不开火且抬手补一次短按攻击', () => {
  const { 控件, 记录 } = 造长按控件();
  按下攻击(控件);
  assert.deepEqual(记录, [], '长按待定期间按下不得开火');
  assert.equal(控件.长按?.已触发, false);
  控件.releaseButton(1);
  assert.deepEqual(记录, [{ 射击: true }, { 射击: false }], '真正短按抬手必须补一次攻击');
});

test('触屏长按_位移超阈值取消后抬手仍按短按攻击结算', () => {
  const { 控件, 记录 } = 造长按控件();
  按下攻击(控件);
  控件.检查长按位移({ pointerId: 1, clientX: 40, clientY: 10 });
  assert.equal(控件.长按?.已取消, true, '位移超过 12px 必须取消长按判定');
  assert.equal(控件.长按?.已触发, false);
  控件.releaseButton(1);
  assert.deepEqual(记录, [{ 射击: true }, { 射击: false }], '位移取消长按后抬手仍要按短按攻击结算（D61：时长/位移任一不满足即短按）');
});

test('触屏长按_摇杆或拖视角取消后抬手仍补攻击而长按成立才不补', () => {
  const 甲 = 造长按控件();
  按下攻击(甲.控件);
  甲.控件.取消长按判定();
  assert.equal(甲.控件.长按?.已取消, true, '摇杆介入/拖视角必须取消长按判定');
  甲.控件.releaseButton(1);
  assert.deepEqual(甲.记录, [{ 射击: true }, { 射击: false }], '摇杆或拖视角取消长按后抬手也要补短按攻击');
  const 乙 = 造长按控件();
  按下攻击(乙.控件);
  if (乙.控件.长按) 乙.控件.长按.已触发 = true;
  乙.控件.updateButton(触屏攻击键, 'attack', 乙.控件.长按);
  assert.deepEqual(乙.记录, [], '长按已判定成立后按住期间不得补攻击');
  乙.控件.releaseButton(1);
  assert.deepEqual(乙.记录, [{ 射击: false }], '长按已判定成立后抬手只松扳机，不得补攻击');
});

test('交互提示_每帧派发世界提示状态供触屏长按判定', () => {  const 渲染段 = HUD文件.slice(HUD文件.indexOf('private 渲染世界提示(): void {'), HUD文件.indexOf('private 设置清单折叠('));
  assert.ok(渲染段.includes("window.dispatchEvent(new CustomEvent('leonida:世界提示状态', { detail: { 有交互: Boolean(最佳 && 最佳.按键 && 最佳.按键 === 世界交互按键.交互) } }))"), '只有提示键就是交互键时触屏长按才成立');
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
  assert.ok(客户端文件.includes('if (this.已就座) { 移动X = 0; 移动Y = 0; 速度 = 0; }'));
});

test('设置项_血腥度与断肢两个独立开关写入本地存储并广播', () => {
  assert.ok(设置页显示.includes('id="settings-gore-level"'));
  assert.ok(设置页显示.includes('id="settings-dismemberment"'));
  assert.ok(设置文件.includes("保存文本值(血腥度存储键, String(值))"));
  assert.ok(设置文件.includes('保存开关(出血设置存储键, 值 > 0)'));
  assert.ok(设置页显示.includes('保存开关(断肢存储键, 值)'));
  assert.ok(设置文件.includes("window.dispatchEvent(new CustomEvent('leonida:gore', { detail: 读取血腥设置() }))"));
  assert.ok(设置页显示.includes('保存血腥度(Number(值))'));
  assert.ok(设置页显示.includes('保存开关(断肢存储键, 值)'));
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
  assert.ok(英文['交互.任务'].includes('{名称}'), 'en 必须与调用点同名（世界客户端.ts 只替 {名称}），写 {name} 会让英文玩家看到生占位符');
  assert.equal(英文['交互.任务'].includes('{name}'), false);
});

test('体力耗尽_客户端冲刺降级为步行且恢复后自动可用', () => {
  const 客户端文件 = 读('../../client/gameplay/世界客户端.ts');
  assert.ok(客户端文件.includes('const 冲刺 = 有限量(keys.sprint) > 0 && 有限量(this.快照?.self?.体力) > 0;'));
  assert.ok(客户端文件.includes("速度 = 长度 === 0 ? 0 : 潜行 ? 潜行速度 : 冲刺 ? 步行速度阈值.sprinting : 步行速度阈值.walking;"));
});

test('交互入口_上车拽司机进门三类提示都挂在同一个交互键上', async () => {
  const { 本地交互提示 } = await import('../../client/ui/游戏HUD.js');
  const 上车 = 本地交互提示({ 可登车: true }).载具;
  const 拽司机 = 本地交互提示({ 可抢车: true }).载具;
  const 门 = 本地交互提示({ 可登车: true, 可抢车: false }).载具;
  assert.equal(上车?.按键, 世界交互按键.交互, '上车提示必须挂在交互键上');
  assert.equal(拽司机?.按键, 世界交互按键.交互, '抢车拽司机提示必须挂在交互键上');
  assert.equal(门?.按键, 世界交互按键.交互);
  assert.equal(上车?.文本, 中文['交互.进入载具']);
  assert.equal(拽司机?.文本, 中文['交互.抢车']);
  const 室内文件 = 读('../../client/world/js/室内入口.js');
  assert.ok(室内文件.includes('按键: 世界交互按键.交互'), '进门提示必须挂在交互键上');
  assert.ok(室内文件.includes("取文本('室内.进入'"), '进屋提示走 室内.进入');
  assert.ok(HUD文件.includes("if (!意图.是按下(event, '交互') && !意图.是世界动词(意图.命中动作(event))) return;"), 'HUD 分发器必须同时接受交互、战斗交互与上车（世界动词）');
  assert.ok(HUD文件.includes('else if (交战码) 文案 = 按键显示名(交战码)'), '持枪时提示键必须换成战斗交互键');
});

test('触屏瞄准键_有独立标记并与交互键分域', () => {
  const 页面 = 读('../../client/ui/界面/触屏/触屏控制.vue');
  assert.ok(页面.includes('id="touch-aim"'), '触屏必须有一个独立的瞄准键');
  assert.ok(页面.includes('data-touch-action="aim"'), '瞄准键必须走统一触屏动作标记');
  const 触屏文件 = 读('../../client/world/js/触屏控制.js');
  assert.ok(触屏文件.includes('计算瞄准键几何'), '瞄准键位置必须由几何函数算出，不能写死坐标');
  assert.ok(触屏文件.includes('this.瞄准键可见()'), '瞄准键可见性必须按武器与设置判定');
  assert.ok(触屏文件.includes("if (action === 'aim') this.开始瞄准手势(event);"), '瞄准键按下必须进入瞄准手势，不进攻击长按判定');
  const 长按段 = 触屏文件.slice(触屏文件.indexOf('  开始长按判定(event) {'), 触屏文件.indexOf('  检查长按位移(event) {'));
  assert.ok(!长按段.includes('瞄准'), '瞄准手势不得混进开火键的长按判定');
  const 设置文件 = 读('../../client/ui/输入设置界面.ts');
  for (const 键 of ['设置.输入.显示瞄准按钮', '设置.输入.瞄准按钮语义', '设置.输入.一键开镜开火', '设置.输入.显示交互按钮', '设置.输入.瞄准模式']) {
    assert.ok(设置文件.includes(键), `设置页缺少 ${键}`);
  }
  assert.ok(HUD文件.includes('!读取触屏参数().显示交互按钮'), '交互键显隐必须走设置项');
});

test('瞄准交互文案_两套语言齐全且备用键有显示名', async () => {
  const { 按键显示名 } = await import('../../client/input/按键文案.js');
  const 键表 = [
    '设置.动作.战斗交互',
    '设置.输入.瞄准模式',
    '设置.输入.瞄准模式.按住',
    '设置.输入.瞄准模式.切换',
    '设置.输入.显示瞄准按钮',
    '设置.输入.瞄准按钮语义',
    '设置.输入.瞄准按钮语义.点击切换',
    '设置.输入.瞄准按钮语义.长按按住',
    '设置.输入.瞄准按钮语义.混合',
    '设置.输入.一键开镜开火',
    '设置.输入.显示交互按钮'
  ];
  const 中文表 = 中文 as Record<string, string>;
  const 英文表 = 英文 as Record<string, string>;
  for (const 键 of 键表) {
    assert.ok(中文表[键] && 中文表[键].length > 0, `中文缺少 ${键}`);
    assert.ok(英文表[键] && 英文表[键].length > 0, `英文缺少 ${键}`);
  }
  assert.equal(中文表['设置.动作.战斗交互'], '战斗交互');
  assert.notEqual(中文表['设置.输入.瞄准模式'], 英文表['设置.输入.瞄准模式']);
  assert.equal(按键显示名('Mouse5'), '侧键3', '鼠标码 0 基：Mouse3=侧键1、Mouse4=侧键2、Mouse5=侧键3');
  assert.equal(按键显示名('Mouse4'), '侧键2');
  assert.equal(按键显示名('Mouse3'), '侧键1');
  assert.equal(按键显示名('Mouse1'), '中键');
  assert.equal(按键显示名('Mouse2'), '右键');
});
