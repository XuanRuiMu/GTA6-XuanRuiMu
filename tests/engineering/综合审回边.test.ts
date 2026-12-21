import '../测试引导.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WebSocket } from 'ws';
import { 安装近战键鼠输入, 安装键鼠战斗输入, 创建战斗输入总线, 近战键位, 是近战键, 近战动作列表, type 近战派发事件 } from '../../client/ui/战斗输入.js';
import { 模态面板编号, 有模态面板, 取已打开面板, 面板已打开 } from '../../client/ui/模态面板.js';
import { 双持视图 } from '../../client/ui/双持HUD.js';
import { 默认键鼠绑定, 默认方案, 检测方案冲突, 可改键动作列表, 取动作元数据 } from '../../shared/domain/输入方案.js';
import { 衣柜按键列表 } from '../../client/ui/衣柜界面.js';
import { 设置当前绑定, 取当前绑定, 恢复默认绑定, 动作键 } from '../../client/input/绑定.js';
import { 解析客户端消息, 协议版本, 兼容协议版本, 协议兼容 } from '../../shared/protocol/消息协议.js';
import { 武器表 } from '../../shared/domain/武器定义.js';
import { 武器领域 } from '../../shared/domain/武器领域.js';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 车库点位表 } from '../../shared/domain/车库领域.js';
import { 创建应用 } from '../../server/网络/世界服务.js';
import type { 账号验证结果 } from '../../server/persistence/账号桥接.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';

const 读 = (相对: string) => readFileSync(new URL(`../../${相对}`, import.meta.url), 'utf8');

type 伪节点 = { hidden?: boolean; classList: { contains: (名: string) => boolean } };

function 建伪环境(打开面板: readonly string[] = []) {
  const 监听表: Array<{ 目标: string; type: string; fn: (事件: unknown) => void }> = [];
  const 挂 = (目标: string) => (type: string, fn: (事件: unknown) => void) => { 监听表.push({ 目标, type, fn }); };
  const 节点表 = new Map<string, 伪节点>(打开面板.map(id => [id, { hidden: false, classList: { contains: () => false } }]));
  const 文档 = {
    body: { classList: { contains: () => false } },
    getElementById: (id: string) => 节点表.get(id) ?? null,
    addEventListener: 挂('文档'),
    removeEventListener: () => {},
    pointerLockElement: null
  };
  const 窗口 = { addEventListener: 挂('窗口'), removeEventListener: () => {} };
  const 派发 = (目标: string, type: string, 事件: Record<string, unknown>) => {
    for (const 项 of 监听表) if (项.目标 === 目标 && 项.type === type) 项.fn({ type, preventDefault() {}, stopPropagation() {}, ...事件 });
  };
  return { 文档, 窗口, 派发 };
}

function 建近战(打开面板: readonly string[] = [], 追加: { 取被擒?: () => boolean; 取武器?: () => string } = {}) {
  const 事件表: 近战派发事件[] = [];
  const { 文档, 窗口, 派发 } = 建伪环境(打开面板);
  安装近战键鼠输入({
    派发: (事件) => 事件表.push(事件),
    文档: 文档 as never,
    窗口: 窗口 as never,
    取武器: 追加.取武器 ?? (() => 'fists'),
    取被擒: 追加.取被擒 ?? (() => false),
    取按键: () => ({})
  });
  return { 事件表, 派发 };
}

test('近战键位_四动作全部取自输入方案且方案零冲突', () => {
  assert.deepEqual([...近战动作列表].sort(), ['格挡', '闪避', '擒拿', '挣脱'].sort());
  for (const 动作 of 近战动作列表) {
    assert.deepEqual([...近战键位(动作)], [...默认键鼠绑定[动作]], `${动作} 必须与输入方案默认键一致`);
  }
  const 冲突 = 检测方案冲突(默认方案());
  assert.deepEqual(冲突, [], `默认方案不得有冲突：${JSON.stringify(冲突)}`);
});

test('近战输入_既有 Q/F/B 不再触发近战而方案键生效', () => {
  const { 事件表, 派发 } = 建近战();
  派发('窗口', 'keydown', { code: 'KeyQ' });
  派发('窗口', 'keydown', { code: 'KeyF' });
  派发('窗口', 'keydown', { code: 'KeyB' });
  assert.deepEqual(事件表, [], 'Q=视角左转、F=上车、B=喇叭 不得再被近战吞掉');
  派发('文档', 'pointerdown', { button: 5 });
  assert.deepEqual(事件表, [{ 类型: '格挡', 按住: true }], '侧键3（Mouse5）应触发格挡');
  派发('窗口', 'keydown', { code: 'KeyL' });
  assert.deepEqual(事件表.at(-1), { 类型: '擒拿' });
  派发('文档', 'pointerdown', { button: 1 });
  assert.deepEqual(事件表.at(-1), { 类型: '闪避', 方向: '后' });
  派发('文档', 'pointerup', { button: 5 });
  assert.deepEqual(事件表.at(-1), { 类型: '格挡', 按住: false });
});

test('近战键位_旧存档方案无键盘键时补默认键盘键', () => {
  const 旧方案 = { 擒拿: ['Mouse1'], 格挡: ['Mouse3'], 闪避: ['Mouse4'], 挣脱: ['KeyR'] };
  const 读旧 = (动作: string) => 旧方案[动作 as keyof typeof 旧方案] ?? [];
  assert.deepEqual([...近战键位('擒拿', 读旧)], ['Mouse1', 'KeyL'], '旧存档没有键盘拳时必须补 KeyL');
  assert.deepEqual([...近战键位('格挡', 读旧)], ['Mouse3'], '本来就没键盘键的动作不额外加键');
  const 改键后 = { 擒拿: ['KeyK'] };
  assert.deepEqual([...近战键位('擒拿', (动作: string) => 改键后[动作 as keyof typeof 改键后] ?? [])], ['KeyK'], '玩家自己改成的键盘键不被默认键顶掉');
});

test('近战键盘键_KeyL 只触发擒拿而非衣柜', () => {
  assert.ok(是近战键('擒拿', 'KeyL'), 'L 必须是擒拿的键盘键');
  assert.equal(动作键('衣柜').includes('KeyL'), false, '衣柜不得再占用 L');
  const { 事件表, 派发 } = 建近战();
  派发('窗口', 'keydown', { code: 'KeyL' });
  assert.deepEqual(事件表, [{ 类型: '擒拿' }], '按 L 只应产出擒拿');
  const 可处决 = 建近战([], {});
  const 处决环境 = 建伪环境();
  const 处决事件: 近战派发事件[] = [];
  安装近战键鼠输入({ 派发: (事件) => 处决事件.push(事件), 文档: 处决环境.文档 as never, 窗口: 处决环境.窗口 as never, 取武器: () => 'fists', 取可处决: () => true, 取按键: () => ({}) });
  处决环境.派发('窗口', 'keydown', { code: 'KeyL' });
  assert.deepEqual(处决事件, [{ 类型: '处决' }], '同一键在可处决目标前升级为处决');
  assert.ok(可处决);
});

test('衣柜按键_已收进输入方案且可改绑', () => {
  assert.ok(可改键动作列表.includes('衣柜'));
  const 定义 = 取动作元数据('衣柜');
  assert.ok(定义);
  assert.equal(定义.名称键, '设置.动作.衣柜');
  assert.equal(定义.类别, '边沿');
  assert.deepEqual([...默认键鼠绑定.衣柜], ['Digit0']);
  assert.equal(衣柜按键列表().includes('Digit0'), true);
  const 原绑定 = 取当前绑定();
  try {
    设置当前绑定({ ...恢复默认绑定(), 衣柜: ['Digit9'] });
    assert.deepEqual([...衣柜按键列表()], ['Digit9'], '改绑必须生效');
  } finally {
    设置当前绑定(原绑定);
  }
  assert.equal(读('client/ui/衣柜界面.ts').includes("'KeyL'"), false, '衣柜界面不得再硬编码按键');
});

test('近战输入_改键后新键生效旧键失效', () => {
  const 原绑定 = 取当前绑定();
  try {
    设置当前绑定({ ...恢复默认绑定(), 格挡: ['KeyX'], 闪避: ['KeyV'] });
    const { 事件表, 派发 } = 建近战();
    派发('窗口', 'keydown', { code: 'KeyX' });
    assert.deepEqual(事件表, [{ 类型: '格挡', 按住: true }], '改键后的格挡键必须生效');
    派发('窗口', 'keyup', { code: 'KeyX' });
    assert.deepEqual(事件表.at(-1), { 类型: '格挡', 按住: false });
    派发('文档', 'pointerdown', { button: 3 });
    assert.equal(事件表.length, 2, '侧键原先的格挡键必须随改键失效');
    派发('窗口', 'keydown', { code: 'KeyV' });
    assert.deepEqual(事件表.at(-1), { 类型: '闪避', 方向: '后' });
  } finally {
    设置当前绑定(原绑定);
  }
});

test('近战输入_空手按 R 只挣脱不装填', () => {
  const 空手玩家 = { weapon: 'fists', weapons: { fists: { magazine: 0, reserve: 0 } }, reloadUntil: 0, 切换完毕At: 0 } as never;
  assert.equal(武器表.fists.id, 'fists');
  assert.equal(new 武器领域().装填(空手玩家, 1000, []), false, '空手装填服务端必然拒绝');
  const { 事件表, 派发 } = 建近战([], { 取被擒: () => true });
  派发('窗口', 'keydown', { code: 'KeyR' });
  assert.deepEqual(事件表, [{ 类型: '挣脱' }]);
  const 自由 = 建近战();
  自由.派发('窗口', 'keydown', { code: 'KeyR' });
  assert.deepEqual(自由.事件表, [{ 类型: '释放' }], '未持枪时 R 只走释放，不会同时装填');
});

test('模态面板_注册表是唯一真源且门控方全部改查它', () => {
  for (const 编号 of ['inventory-panel', 'atm-panel', 'economy-panel', 'heist-panel', 'wardrobe-panel', 'entry-screen', 'auth-screen', 'weapon-wheel']) {
    assert.ok(模态面板编号.includes(编号), `注册表缺 ${编号}`);
  }
  for (const 文件 of ['client/input/意图.js', 'client/ui/战斗输入.ts', 'client/world/js/手柄控制.js', 'client/world/js/触屏控制.js', 'client/world/js/情景交互.js', 'client/入口.ts']) {
    const 源码 = 读(文件);
    assert.ok(源码.includes('有模态面板'), `${文件} 必须改查注册表`);
    for (const 片段 of ["'settings-panel', 'tutorial-panel'", "'phone-system', 'fullmap-modal'", "'entry-screen', 'auth-screen',", "'weapon-wheel', 'death-screen'"]) {
      assert.equal(源码.includes(片段), false, `${文件} 仍自带面板清单片段 ${片段}`);
    }
  }
  const 注册表 = 读('client/ui/模态面板.ts');
  for (const 编号 of 模态面板编号) assert.ok(注册表.includes(`'${编号}'`), `注册表缺 ${编号}`);
});

test('模态面板_背包或 ATM 打开时战斗与近战都不再接输入', () => {
  for (const 编号 of ['inventory-panel', 'atm-panel', 'economy-panel', 'death-screen', 'heist-panel', 'wardrobe-panel']) {
    assert.equal(面板已打开(编号, 建伪环境([编号]).文档 as never), true, `${编号} 应判为已打开`);
    assert.deepEqual(取已打开面板(建伪环境([编号]).文档 as never), [编号]);
    const 近战 = 建近战([编号]);
    近战.派发('文档', 'pointerdown', { button: 3 });
    近战.派发('窗口', 'keydown', { code: 'KeyR' });
    assert.deepEqual(近战.事件表, [], `${编号} 打开时近战不得派发`);
    const 总线 = 创建战斗输入总线({ 派发: () => {}, 取武器: () => 'pistol' });
    const { 文档, 窗口, 派发 } = 建伪环境([编号]);
    安装键鼠战斗输入({ 总线, 文档: 文档 as never, 窗口: 窗口 as never, 取指针降级: () => true });
    派发('文档', 'pointerdown', { button: 0, target: { tagName: 'CANVAS', closest: () => null } });
    assert.equal(总线.取状态().射击, false, `${编号} 打开时左键不得开火`);
  }
  assert.equal(有模态面板(建伪环境([]).文档 as never), false, '没有面板时不阻塞');
  assert.equal(有模态面板(建伪环境(['pause-panel']).文档 as never, ['pause-panel']), false, '排除项不参与判定');
});

test('双持_显示完全跟随服务端副手而不看本地开关', () => {
  const 槽 = { magazine: 12, reserve: 48 };
  const 无副手 = 双持视图({ weapon: 'pistol', weapons: { pistol: 槽 }, 主动手: '右' });
  assert.equal(无副手.显示, false, '服务端没有副手必须不显示');
  assert.equal(无副手.服务端副手, false);
  const 有副手 = 双持视图({ weapon: 'pistol', weapons: { pistol: 槽 }, 主动手: '右', 副手: { 武器id: 'pistol', magazine: 5, reserve: 7 } });
  assert.equal(有副手.显示, true);
  assert.equal(有副手.服务端副手, true);
  assert.deepEqual(有副手.块.map(块 => 块.弹匣), [5, 12]);
  const 不匹配 = 双持视图({ weapon: 'pistol', weapons: { pistol: 槽 }, 主动手: '右', 副手: { 武器id: 'smg', magazine: 5, reserve: 7 } });
  assert.equal(不匹配.显示, false);
  const 源码 = 读('client/gameplay/世界客户端.ts');
  assert.ok(源码.includes('this.双持开启 = false;'), '副手缺失时客户端必须回滚本地开关');
  assert.ok(源码.includes('副手确认超时毫秒'), '必须给服务端确认留出超时窗口');
});

test('协议_garage:register 已声明并解析', () => {
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'garage:register', vehicleId: 'car-1' })), { type: 'garage:register', vehicleId: 'car-1' });
  assert.equal(解析客户端消息(JSON.stringify({ type: 'garage:register' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'garage:register', vehicleId: 'x'.repeat(65) })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'garage:register', vehicleId: 7 })), null);
});

test('协议_七个新消息类型全部可解析', () => {
  const 样本: unknown[] = [
    { type: 'offhand:equip', weaponId: 'pistol' },
    { type: 'offhand:swap' },
    { type: 'offhand:drop' },
    { type: 'traffic:takeover', x: 1, z: 2, heading: 0, 型号: 'car-sedan', 槽: 0, 拽: true },
    { type: 'traffic:qte', 槽: 0, 键: 'W' },
    { type: 'combat:shoot', held: true },
    { type: 'weapon:swap', 旧武器: 'pistol', 新武器: 'rifle' }
  ];
  for (const 样本项 of 样本) {
    assert.deepEqual(解析客户端消息(JSON.stringify(样本项)), 样本项, `${(样本项 as { type: string }).type} 必须可解析`);
  }
});

test('协议_版本升档且同版本可连旧版被明确拒绝', () => {
  assert.equal(协议版本, 兼容协议版本.at(-1), '当前协议版本必须是兼容窗口的最高版本');
  assert.deepEqual([...兼容协议版本], Array.from({ length: 协议版本 - 8 }, (_, 序) => 9 + 序));
  assert.equal(协议兼容(协议版本), true);
  assert.equal(协议兼容(协议版本 + 1), false, '未来版本必须被服务端明确拒绝');
  assert.equal(协议兼容(8), false, '窗口下限之外必须拒绝');
  const 源码 = 读('client/gameplay/世界客户端.ts');
  assert.ok(源码.includes('this.协议不符 = true'), '版本不符必须终止重连，不能逐条 BAD_MESSAGE 刷屏');
  assert.ok(源码.includes('this.协议不符 ||'), '该标志必须参与连接前置判断');
});

function 建房间() {
  let 现在 = 5_000_000;
  const 房间 = new 世界房间('综合审回边房', () => 现在, () => 0.5);
  return { 房间, 推进(毫秒: number) { 现在 += 毫秒; } };
}

test('车库_garage:register 在房间层登记成功且扣登记费', () => {
  const { 房间 } = 建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.cash = 20000;
  const 点 = 车库点位表[0];
  玩家.position = { x: 点.x, y: 0, z: 点.z };
  assert.equal(房间.动作('p1', 'garage:store', 'car-1'), true);
  const 车位 = 房间.车库快照('p1').车位[0];
  assert.equal(车位.已装追踪器, false);
  const 现金前 = 玩家.cash;
  assert.equal(房间.动作('p1', 'garage:register', 'car-1'), true, '登记必须成功');
  const 登记后 = 房间.车库快照('p1').车位[0];
  assert.equal(登记后.已装追踪器, true);
  assert.equal(玩家.cash, 现金前 - 登记后.登记费);
});

async function 起服务() {
  const 桥 = {
    async 验证(): Promise<账号验证结果> { return { ok: true, 用户: { id: '综合审甲', name: '甲' } }; },
    async 读取存档() { return { ...初始玩家存档() }; },
    async 保存存档() {},
    async 查资料() { return null; },
    async 查好友() { return []; },
    async 保存签名() {},
    async 是好友() { return false; },
    async 设置在线() {},
    关闭() {}
  };
  const 应用 = 创建应用({ 桥 });
  await new Promise<void>(resolve => 应用.server.listen(0, '127.0.0.1', () => resolve()));
  const 端口 = (应用.server.address() as { port: number }).port;
  return { 应用, 端口 };
}

async function 连上(端口: number, 版本 = 协议版本) {
  const 连接 = new WebSocket(`ws://127.0.0.1:${端口}/world`);
  const 消息: Array<Record<string, unknown>> = [];
  连接.on('message', 数据 => { try { 消息.push(JSON.parse(数据.toString())); } catch {} });
  await new Promise<void>((resolve, reject) => { 连接.once('open', () => resolve()); 连接.once('error', reject); });
  连接.send(JSON.stringify({ type: 'hello', token: '合法令牌', 协议版本: 版本 }));
  await new Promise<void>(resolve => setTimeout(resolve, 300));
  return { 连接, 消息 };
}

const 等 = (毫秒: number) => new Promise<void>(resolve => setTimeout(resolve, 毫秒));

test('世界服务_garage:register 走协议不再回 BAD_MESSAGE', async () => {
  const { 应用, 端口 } = await 起服务();
  try {
    const { 连接, 消息 } = await 连上(端口);
    assert.equal(消息[0]?.type, 'welcome');
    assert.equal(消息[0]?.协议版本, 协议版本);
    连接.send(JSON.stringify({ type: 'garage:register', vehicleId: '不存在-1' }));
    await 等(300);
    assert.equal(消息.some(项 => 项.code === 'BAD_MESSAGE'), false, '不得再回 BAD_MESSAGE');
    const 回绝 = 消息.filter(项 => 项.type === 'action:rejected');
    assert.ok(回绝.some(项 => String(项.action).includes('garage')), `必须落到车库处理：${JSON.stringify(消息.map(项 => 项.type))}`);
    assert.equal(连接.readyState, WebSocket.OPEN);
    连接.close();
  } finally {
    await 应用.关闭();
  }
});

test('世界服务_同版本能连_窗口内旧版能连_未来版本被明确拒绝', async () => {
  const { 应用, 端口 } = await 起服务();
  try {
    const 同版 = await 连上(端口, 协议版本);
    assert.equal(同版.消息[0]?.type, 'welcome');
    assert.equal(同版.消息[0]?.协议版本, 协议版本);
    同版.连接.close();
    await 等(100);
    const 旧版 = await 连上(端口, 协议版本 - 3);
    assert.equal(旧版.消息[0]?.type, 'welcome', '旧版在窗口内被接受');
    assert.equal(旧版.消息[0]?.协议版本, 协议版本, '旧版客户端据此在握手期明确拒绝，而不是逐条 BAD_MESSAGE');
    旧版.连接.close();
    await 等(100);
    const 未来版 = await 连上(端口, 协议版本 + 1);
    assert.equal(未来版.消息[0]?.code, 'PROTOCOL_MISMATCH');
    await 等(80);
    assert.equal(未来版.连接.readyState, WebSocket.CLOSED);
  } finally {
    await 应用.关闭();
  }
});

(globalThis as unknown as { document: unknown }).document = {
  createElement: () => ({
    width: 0,
    height: 0,
    getContext: () => ({ clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, closePath() {}, fill() {}, fillRect() {}, arc() {}, set fillStyle(_值: string) {} })
  })
};
(globalThis as unknown as { __game: unknown }).__game = { scene: { add: () => {} } };

interface 系统视图 {
  peds: Array<Record<string, unknown>>;
  update: (...参数: unknown[]) => void;
  触发反应: (x: number, z: number, 事件: string, 半径?: number) => number;
  反应统计: () => { 活动: Record<string, number>; 累计: Record<string, number> };
}

async function 建行人系统(): Promise<系统视图> {
  const { 创建行人系统 } = await import('../../client/world/js/行人系统.js');
  const 系统 = 创建行人系统({ nodes: [], edges: [], walkable: () => false, onSidewalk: () => false } as never, {
    player: { active: true, x: 0, z: 0, vx: 0, vz: 0, fx: 0, fz: 1, halfW: 0.42, halfL: 0.95, entity: { position: { y: 0 } } },
    nearEdges: [], nearSignals: [], mayCross: () => false, walkOn: () => false, visible: () => true, nearView: () => false, movers: []
  }) as unknown as 系统视图;
  系统.update(0, 0.001, 0, 0, false, false, 'person');
  const 数 = 40;
  系统.peds.slice(0, 数).forEach((p, i) => {
    const 角 = (i / 数) * Math.PI * 2;
    const 距 = 16 * (0.55 + 0.45 * ((i % 7) / 7));
    p.placed = true;
    p.x = Math.cos(角) * 距;
    p.z = Math.sin(角) * 距;
    p.ux = 1;
    p.uz = 0;
    p.len = 16;
    p.t = 8;
    p.ax = (p.x as number) - 16;
    p.az = p.z;
    p.fall = null;
    p.pause = 0;
    p.v = 0;
    p.反应 = null;
    p.反应冷却至 = 0;
    (p.rig as { placed: boolean }).placed = true;
  });
  return 系统;
}

test('行人反应_5 星通缉与 0 星的分布不同', async () => {
  const 观测 = async (通缉星: number) => {
    const 系统 = await 建行人系统();
    (globalThis as unknown as { __leonidaWorld: unknown }).__leonidaWorld = { 快照: { self: { wantedLevel: 通缉星, wantedHeat: 通缉星 * 18 } } };
    const 数 = 系统.触发反应(0, 0, '斗殴', 16);
    assert.ok(数 > 0);
    return 系统.反应统计();
  };
  const 冷 = await 观测(0);
  const 热 = await 观测(5);
  assert.ok(冷.活动.报警 > 0 && 热.活动.报警 >= 0);
  assert.notDeepEqual(热.活动, 冷.活动, `5 星与 0 星分布必须不同：0 星 ${JSON.stringify(冷.活动)}，5 星 ${JSON.stringify(热.活动)}`);
  assert.ok(热.活动.报警 < 冷.活动.报警, `高星通缉下报警权重×0.55：0 星 ${冷.活动.报警}，5 星 ${热.活动.报警}`);
});
