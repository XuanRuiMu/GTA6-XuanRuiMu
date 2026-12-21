import test from 'node:test';
import assert from 'node:assert/strict';
import { 结算情景, 生成选项, type 情景目标 } from '../../shared/domain/情景交互领域.js';

class 假节点 {
  readonly 标签: string;
  readonly children: 假节点[] = [];
  readonly dataset: Record<string, string> = {};
  readonly style: Record<string, string> = {};
  readonly 属性: Record<string, string> = {};
  className = '';
  id = '';
  hidden = false;
  textContent = '';
  readonly classList: { contains: (名: string) => boolean; toggle: (名: string, 开?: boolean) => void };
  移除 = false;

  constructor(标签 = 'div') {
    this.标签 = 标签;
    this.classList = {
      contains: (名: string) => this.className.split(' ').includes(名),
      toggle: (名: string, 开?: boolean) => {
        const 有 = 开 === undefined ? !this.className.split(' ').includes(名) : 开;
        this.className = 有
          ? [...this.className.split(' ').filter(项 => 项 && 项 !== 名), 名].join(' ')
          : this.className.split(' ').filter(项 => 项 && 项 !== 名).join(' ');
      }
    };
  }
  append(...节点们: 假节点[]): void { this.children.push(...节点们); }
  appendChild(节点: 假节点): 假节点 { this.children.push(节点); return 节点; }
  setAttribute(键: string, 值: string): void { this.属性[键] = String(值); }
  remove(): void { this.移除 = true; }
  animate(): { finished: Promise<void>; cancel: () => void } { return { finished: Promise.resolve(), cancel: () => {} }; }
  addEventListener(): void {}
  removeEventListener(): void {}
}

function 建文档() {
  const 表 = new Map<string, 假节点>();
  const 文档 = {
    body: new 假节点('body'),
    head: new 假节点('head'),
    createElement: (标签: string) => new 假节点(标签),
    getElementById: (编号: string) => 表.get(编号) ?? null
  };
  return 文档;
}

type 观察 = { 事件: Array<{ detail?: unknown }>; 飘字: string[]; 帧: ((现在: number) => void) | null };

async function 建环境(世界: Record<string, unknown> = {}) {
  const 文档 = 建文档();
  const 定时器: Array<{ 回调: () => void; 毫秒: number }> = [];
  const 观察: 观察 = { 事件: [], 飘字: [], 帧: null };
  const 窗口 = {
    addEventListener(_类型: string, _处理: unknown) {},
    removeEventListener() {},
    requestAnimationFrame(回调: (现在: number) => void) { 观察.帧 = 回调; return 1; },
    cancelAnimationFrame() {},
    setTimeout(回调: () => void, 毫秒: number) { 定时器.push({ 回调, 毫秒 }); return 定时器.length; },
    clearTimeout() {},
    dispatchEvent(事件: { detail?: unknown }) { 观察.事件.push(事件); return true; }
  };
  const 全局 = globalThis as unknown as Record<string, unknown>;
  全局.window = 窗口;
  全局.document = 文档;
  const 原导航 = Object.getOwnPropertyDescriptor(全局, 'navigator');
  Object.defineProperty(全局, 'navigator', { value: { getGamepads: () => [] }, configurable: true });
  const 原游戏 = 全局.__game;
  全局.__game = { trafficSystem: { peds: [], cars: [] } };
  (窗口 as unknown as Record<string, unknown>).__game = 全局.__game;
  (窗口 as unknown as Record<string, unknown>).__leonidaLatestPlayers = [];
  全局.__leonidaWorld = 世界;
  (窗口 as unknown as Record<string, unknown>).__leonidaWorld = 世界;
  const 模块 = await import('../../client/world/js/情景交互.js') as { 情景交互: new (控制器: unknown) => { 施加(结算: unknown, 目标: unknown): void; 销毁(): void } };
  const 系统 = new 模块.情景交互({ getActiveEntity: () => ({ position: { x: 0, y: 0, z: 0 }, heading: Math.PI }), activeMode: 'person' });
  const 还原 = () => {
    系统.销毁();
    全局.__game = 原游戏;
    delete 全局.__leonidaWorld;
    delete 全局.window;
    delete 全局.document;
    if (原导航) Object.defineProperty(全局, 'navigator', 原导航);
    else delete 全局.navigator;
  };
  return { 系统, 文档, 观察, 定时器, 还原 };
}

function 造行人(数 = 6) {
  return Array.from({ length: 数 }, (_, 序号) => ({ index: 序号, placed: true, fall: null, x: 1 + 序号 * 0.4, z: 1, 恐慌事件: 0, 恐慌起始: 0, 恐慌结束: 0, 恐慌激活: 0, 恐慌X: 0, 恐慌Z: 0, 恐慌跳: 0, 恐慌传播到: 0, 恐慌折返At: 0, restTime: 0, socialTime: 0 }));
}

const 路人: 情景目标 = { id: 'ped:0', 类别: '路人', 名称键: '情境.名称.路人', 位置: { x: 1, z: 1 } };
const 店员: 情景目标 = { id: 'shop:BianLiDian', 类别: '店员', 名称键: '商店.便利店', 位置: { x: 1, z: 1 }, 店面id: 'BianLiDian' };
const 狗: 情景目标 = { id: 'animal:dog-1', 服务id: 'dog-1', 类别: '动物', 名称键: '经济.动物.狗', 位置: { x: 1, z: 1 }, 可抚摸: true };
const 玩家: 情景目标 = { id: 'player:p2', 服务id: 'p2', 类别: '同伴', 名称键: '情境.名称.同伴', 位置: { x: 1, z: 1 } };

test('情景交互效果_威胁注入恐慌且安抚把恐慌清零', async () => {
  const 环境 = await 建环境();
  const 行人 = 造行人();
  (globalThis as unknown as { __game: { trafficSystem: { peds: unknown[] } } }).__game.trafficSystem.peds = 行人;
  环境.系统.施加(结算情景('威胁', 路人), 路人);
  const 恐慌中 = 行人.filter(p => p.恐慌事件 > 0);
  assert.ok(恐慌中.length > 0, '威胁必须让半径内行人进入恐慌');
  for (const p of 恐慌中) {
    assert.equal(p.恐慌起始, 0);
    assert.ok(p.恐慌结束 > p.恐慌起始);
    assert.equal(p.恐慌激活, 0);
  }
  assert.ok(环境.定时器.some(项 => 项.毫秒 >= 600), '恐慌必须安排平息计时');
  环境.系统.施加(结算情景('安抚', 路人), 路人);
  assert.equal(行人.filter(p => p.恐慌事件 > 0 && p.恐慌结束 > 0).length, 0, '安抚后同类恐慌必须结束');
  环境.还原();
});

test('情景交互效果_挑衅走上行挑衅通道而不再本地恐慌', async () => {
  const 环境 = await 建环境();
  const 近 = 造行人(2);
  const 远 = [{ index: 90, placed: true, fall: null, x: 5.2, z: 1, 恐慌事件: 0, 恐慌起始: 0, 恐慌结束: 0, 恐慌激活: 0, 恐慌X: 0, 恐慌Z: 0, 恐慌跳: 0, 恐慌传播到: 0, 恐慌折返At: 0, restTime: 0, socialTime: 0 }];
  (globalThis as unknown as { __game: { trafficSystem: { peds: unknown[] } } }).__game.trafficSystem.peds = [...近, ...远];
  const 发送: string[] = [];
  (globalThis as unknown as { __leonida挑衅?: (动作: string) => void }).__leonida挑衅 = (动作: string) => { 发送.push(动作); };
  const 挑衅 = 结算情景('挑衅', 路人);
  环境.系统.施加(挑衅, { ...路人, 位置: { x: 1, z: 1 } });
  assert.deepEqual(发送, ['嘴炮'], '情景挑衅必须交给挑衅通道上行，由服务端认可');
  assert.equal(近[0].恐慌事件 > 0, false, '挑衅不再本地注入恐慌（恐慌是威胁/枪响的语义）');
  assert.equal(远[0].恐慌事件 > 0, false);
  delete (globalThis as unknown as { __leonida挑衅?: unknown }).__leonida挑衅;
  环境.还原();
});

test('情景交互效果_六类动作调用既有系统的权威接口', async () => {
  const 调用: unknown[][] = [];
  const 世界 = {
    玩家武器: () => 'pistol',
    队伍状态快照: () => 'none',
    开始抢劫: (商店id: string) => { 调用.push(['抢劫', 商店id]); return true; },
    动物互动: (动物id: string, 互动: string) => { 调用.push(['动物', 动物id, 互动]); return true; },
    发送动作: (类型: string, 载荷: unknown) => { 调用.push([类型, 载荷]); }
  };
  const 环境 = await 建环境(世界);
  环境.系统.施加(结算情景('抢劫', 店员), 店员);
  环境.系统.施加(结算情景('抚摸', 狗), 狗);
  环境.系统.施加(结算情景('同伴招募', 玩家), 玩家);
  环境.系统.施加(结算情景('同伴遣散', 玩家), 玩家);
  assert.deepEqual(调用[0], ['抢劫', 'BianLiDian']);
  assert.deepEqual(调用[1], ['动物', 'dog-1', 'pet']);
  assert.deepEqual(调用[2], ['player:interact', { targetId: 'p2', action: 'team:invite' }]);
  assert.equal(调用[3][0], 'room:leave');
  const 事件们 = 环境.观察.事件.map(事件 => 事件.detail as { 动作: string; 效果: string });
  assert.deepEqual(事件们.map(项 => 项.动作), ['抢劫', '抚摸', '同伴招募', '同伴遣散']);
  assert.deepEqual(事件们.map(项 => 项.效果), ['抢劫', '抚摸', '招募', '遣散']);
  环境.还原();
});

test('情景交互选项_抚摸与招募只在对应目标上可用', async () => {
  assert.equal(生成选项(狗, { 持械: false, 已组队: false })[0].动作, '抚摸');
  assert.equal(生成选项(玩家, { 持械: false, 已组队: false })[0].动作, '同伴招募');
  assert.equal(生成选项(店员, { 持械: true, 已组队: false })[2].动作, '抢劫');
});
