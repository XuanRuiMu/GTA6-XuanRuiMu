import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 从存档创建玩家, 导出玩家存档, 初始玩家存档, 切换主角, 采集主角档案, type 玩家存档, type 玩家输入 } from '../../shared/domain/玩家状态.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 对齐输入主角, 解析外观切换 } from '../../shared/domain/主角切换领域.js';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 世界客户端 } from '../../client/gameplay/世界客户端.js';
import { 取文本 } from '../../client/locales/index.js';
import { 主角名称键, type 主角代号 } from '../../shared/domain/主角切换领域.js';

function 持枪存档(): 玩家存档 {
  return {
    ...初始玩家存档(),
    cash: 1000,
    health: 88,
    weapons: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 12, reserve: 48 }, rifle: { magazine: 30, reserve: 90 } },
    currentWeapon: 'pistol',
    携行: { 手枪: ['pistol'], 长枪: ['rifle'] }
  };
}

test('隔离_切到B再切回A五字段逐一相等', () => {
  const 玩家 = 从存档创建玩家('p1', '甲', 持枪存档());
  Object.assign(玩家, { position: { x: 12.5, y: 0.25, z: -33.75 }, health: 61, cash: 4321, wantedLevel: 0, wantedHeat: 0 });
  const A前 = 采集主角档案(玩家);
  assert.equal(切换主角(玩家, 'jason'), true);
  assert.equal(玩家.character, 'jason');
  Object.assign(玩家, { position: { x: -200, y: 1.5, z: 640 }, health: 20, cash: 77, wantedLevel: 3, wantedHeat: 40 });
  assert.equal(切换主角(玩家, 'lucia'), true);
  assert.equal(玩家.character, 'lucia');
  const A后 = 采集主角档案(玩家);
  assert.deepEqual(A后, A前, '切回后五字段必须与切换前逐一相等');
  assert.deepEqual(玩家.position, { x: 12.5, y: 0.25, z: -33.75 });
  assert.equal(玩家.health, 61);
  assert.equal(玩家.cash, 4321);
  assert.equal(玩家.wantedLevel, 0);
  assert.equal(玩家.wantedHeat, 0);
  assert.deepEqual(玩家.携行, A前.携行);
  assert.deepEqual(玩家.主角存档表.lucia, A前);
});

test('隔离_A切到B后B拿到B自己的存档而不是A的', () => {
  const 玩家 = 从存档创建玩家('p2', '乙', 持枪存档());
  const B前 = 采集主角档案(玩家);
  Object.assign(玩家, { position: { x: 300, y: 2, z: -400 }, health: 10, cash: 5, wantedLevel: 0, wantedHeat: 0 });
  const A前 = 采集主角档案(玩家);
  assert.notDeepEqual(A前, B前);
  assert.equal(切换主角(玩家, 'jason'), true);
  assert.deepEqual(采集主角档案(玩家), B前, 'B 必须加载 B 自己的位置生命通缉携行现金');
  assert.equal(玩家.health, B前.生命);
  assert.equal(玩家.cash, B前.现金);
  assert.deepEqual(玩家.position, B前.位置);
  assert.deepEqual(玩家.主角存档表.lucia, A前, 'A 的现场必须写进 A 槽');
  assert.equal(切换主角(玩家, 'lucia'), true);
  assert.deepEqual(采集主角档案(玩家), A前);
});

test('老存档_没有主角存档表时两槽都可用且不丢原状态', () => {
  const 旧档 = { ...初始玩家存档(), cash: 2600, health: 73, 位置: { x: 40, y: 0.4, z: 55 } };
  assert.equal(Object.hasOwn(旧档, '主角存档表'), false);
  const 玩家 = 从存档创建玩家('p3', '丙', 旧档);
  const 导入 = 采集主角档案(玩家);
  assert.ok(玩家.主角存档表.lucia, '旧档导入后当前槽必须可用');
  assert.ok(玩家.主角存档表.jason, '旧档导入后另一槽必须可用');
  assert.deepEqual(玩家.主角存档表.lucia, 导入);
  assert.deepEqual(玩家.主角存档表.jason, 导入);
  assert.equal(玩家.cash, 2600);
  assert.equal(玩家.health, 73);
  assert.deepEqual(玩家.position, 导入.位置);
  assert.equal(切换主角(玩家, 'jason'), true);
  assert.deepEqual(采集主角档案(玩家), 导入, '旧档另一个槽按当前状态初始化，不许丢档');
  assert.equal(切换主角(玩家, 'lucia'), true);
  assert.deepEqual(采集主角档案(玩家), 导入);

  玩家.cash = 999;
  const 导出 = 导出玩家存档(玩家) as unknown as { 主角存档表: Record<string, { 现金: number }> };
  assert.equal(导出.主角存档表.lucia.现金, 999, '导出必须刷新当前主角槽');
  const 再 = 从存档创建玩家('p3', '丙', 导出);
  assert.deepEqual(采集主角档案(再), { ...导入, 现金: 999 });
  assert.deepEqual(再.主角存档表.jason, 玩家.主角存档表.jason);
});

test('服务端_character缺失或非法时回落当前主角并记日志不崩', () => {
  const 现在 = 1_700_000_000_000;
  const 日志: Array<{ 级别: string; 事件: string; 细节?: Record<string, unknown> }> = [];
  const 房间 = new 世界房间('主角房', () => 现在, () => 0.5, (级别, 事件, 细节) => { 日志.push({ 级别, 事件, 细节 }); });
  const 甲 = 房间.加入('a', '甲', 持枪存档());
  const 帧 = (sequence: number, 改: Record<string, unknown> = {}): 玩家输入 => ({ sequence, clientTime: 现在, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], ...改 } as unknown as 玩家输入);
  assert.equal(房间.提交输入('a', 帧(1)), true);
  assert.equal(甲.character, 'lucia');
  assert.equal(房间.提交输入('a', 帧(2, { character: 'michael' })), true);
  assert.equal(甲.character, 'lucia', '非法字段必须回落当前主角');
  assert.equal(日志.filter(项 => 项.事件 === '输入主角字段非法').length, 1);
  assert.equal(房间.提交输入('a', 帧(3, { characterInvalid: true })), true);
  assert.equal(甲.character, 'lucia');
  assert.equal(日志.filter(项 => 项.事件 === '输入主角字段非法').length, 1, '同一玩家只记一次，不刷日志');
  assert.equal(房间.提交输入('a', 帧(4, { character: 'jason' })), true);
  assert.equal(甲.character, 'jason');
  assert.equal(日志.filter(项 => 项.事件 === '服务端切换主角').length, 1);
  assert.equal(房间.提交输入('a', 帧(5, { character: 'jason' })), true);
  assert.equal(日志.filter(项 => 项.事件 === '服务端切换主角').length, 1, '同一主角重复上报不得反复切');

  甲.本地模式 = 'swim';
  assert.equal(房间.提交输入('a', 帧(6, { character: 'lucia', vehicleMode: 'swim' })), true);
  assert.equal(甲.character, 'lucia');
  assert.equal(甲.本地模式, 'person', '切到陆地坐标后不得遗留游泳模式');
});

test('协议_非法character保留输入帧并标记回落', () => {
  const 帧 = { type: 'input', sequence: 7, clientTime: 1, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], character: 'michael' };
  const 解析 = 解析客户端消息(JSON.stringify(帧));
  assert.ok(解析);
  assert.equal(解析.type, 'input');
  assert.equal(解析.type === 'input' ? 解析.character : 'x', undefined);
  assert.equal(解析.type === 'input' ? 解析.characterInvalid : undefined, true);
  assert.equal(解析.type === 'input' ? 解析.sequence : 0, 7);
  const 合法 = 解析客户端消息(JSON.stringify({ ...帧, character: 'jason' }));
  assert.equal(合法?.type === 'input' ? 合法.character : null, 'jason');
  assert.equal(合法?.type === 'input' ? 合法.characterInvalid : undefined, undefined);
  const 缺省 = 解析客户端消息(JSON.stringify({ type: 'input', sequence: 8, clientTime: 1, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [] }));
  assert.equal(缺省?.type === 'input' ? 缺省.character : 'x', undefined);
  assert.equal(缺省?.type === 'input' ? 缺省.characterInvalid : undefined, undefined);
});

test('对齐_缺失回落不告警非法告警合法切换', () => {
  assert.deepEqual(对齐输入主角('lucia', { sequence: 1 }), { 目标: null, 切换: false, 告警: false });
  assert.deepEqual(对齐输入主角('lucia', { characterInvalid: true }), { 目标: null, 切换: false, 告警: true });
  assert.deepEqual(对齐输入主角('lucia', { character: 'michael' }), { 目标: null, 切换: false, 告警: true });
  assert.deepEqual(对齐输入主角('lucia', { character: 'lucia' }), { 目标: 'lucia', 切换: false, 告警: false });
  assert.deepEqual(对齐输入主角('lucia', { character: 'jason' }), { 目标: 'jason', 切换: true, 告警: false });
  assert.deepEqual(对齐输入主角('jason', { character: 'lucia' }), { 目标: 'lucia', 切换: true, 告警: false });
  assert.deepEqual(对齐输入主角('lucia', null), { 目标: null, 切换: false, 告警: false });
});

test('外观_切换事件按当前模型决定是否重载', () => {
  assert.deepEqual(解析外观切换({ character: 'jason' }, 'jason'), { 类型: 'jason', 变化: false });
  assert.deepEqual(解析外观切换({ character: 'jason' }, 'lucia'), { 类型: 'jason', 变化: true });
  assert.deepEqual(解析外观切换({ character: 'lucia' }, 'jason'), { 类型: 'lucia', 变化: true });
  assert.equal(解析外观切换({ character: 'michael' }, 'lucia'), null);
  assert.equal(解析外观切换({}, 'lucia'), null);
  assert.equal(解析外观切换(undefined, 'lucia'), null);
  assert.equal(解析外观切换('jason', 'lucia'), null);
});

test('接线_控制器监听切换事件只换人物并派发已应用事件', () => {
  const 源 = readFileSync(new URL('../../client/world/js/控制器.js', import.meta.url), 'utf8');
  assert.match(源, /globalThis\.addEventListener\?\.\('leonida:character-switched', this\.绑定人物切换\)/);
  assert.match(源, /new CustomEvent\('leonida:character-applied'/);
  assert.match(源, /装载: \(人物类型\) => this\.切换本地人物\(人物类型\)/);
  assert.match(源, /for \(const 子节点 of 旧节点\) 人物容器\.remove\(子节点\)/);
  assert.match(源, /实体\.人物代次 !== 代次/);
  assert.doesNotMatch(源, /new 第三人称控制器管理/);
  assert.doesNotMatch(源, /location\.reload/);
});

class 假节点 {
  tagName: string;
  style: Record<string, unknown> = {};
  children: 假节点[] = [];
  parent: 假节点 | null = null;
  id = '';
  className = '';
  textContent = '';
  constructor(标签: string) {
    this.tagName = 标签;
  }
  append(...子们: 假节点[]) {
    for (const 子 of 子们) {
      子.parent = this;
      this.children.push(子);
    }
  }
  appendChild<T extends 假节点>(子: T): T {
    this.append(子);
    return 子;
  }
  setAttribute() {}
  get isConnected(): boolean {
    let 游: 假节点 | null = this.parent;
    while (游?.parent) 游 = 游.parent;
    return (游 ?? this) === 文档体;
  }
}

let 文档体: 假节点;

function 装假环境() {
  文档体 = new 假节点('body');
  const 文档 = {
    body: 文档体,
    readyState: 'complete',
    createElement: (标签: string) => new 假节点(标签),
    getElementById: () => null,
    addEventListener() {},
    removeEventListener() {}
  };
  const 事件: Array<{ 类型: string; 详情?: unknown }> = [];
  const 窗口 = {
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent(事件对象: unknown) {
      const 项 = 事件对象 as { type: string; detail?: unknown };
      事件.push({ 类型: 项.type, 详情: 项.detail });
      return true;
    },
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {}
  };
  globalThis.document = 文档 as unknown as Document;
  globalThis.window = 窗口 as unknown as Window & typeof globalThis;
  return { 事件, 文档体 };
}

function 卸假环境() {
  Reflect.deleteProperty(globalThis, 'document');
  Reflect.deleteProperty(globalThis, 'window');
}

function 假客户端(当前主角: 主角代号) {
  const 实例 = Object.create(世界客户端.prototype) as Record<string, unknown>;
  Object.assign(实例, {
    快照: null,
    当前主角,
    已应用主角: null,
    外观候选: null,
    外观候选次数: 0,
    主角名节点: null,
    已同步出生: false,
    已进室内: false,
    地面高度已注入: true,
    任务目录: [],
    任务签名: '',
    任务快照列表: [],
    近战HUD: { 更新() {} },
    轮盘: { 可见: () => false },
    附近可处决目标: () => null,
    应用改装手感() {},
    任务目标名称: () => ''
  });
  return 实例 as unknown as { 应用快照(快照: unknown): void; 记录外观已应用(详情: unknown): void; 当前主角: string };
}

function 服务端快照(character: string) {
  return { tick: 1, serverTime: 1, players: [], entities: [], self: { id: 'p1', displayName: '甲', position: { x: 0, y: 0, z: 0 }, heading: 0, health: 100, alive: true, character } };
}

test('快照_服务端主角变化时走同一条热换路径并同步名牌', () => {
  const { 事件, 文档体: 体 } = 装假环境();
  try {
    const 客户端 = 假客户端('lucia');
    客户端.应用快照(服务端快照('jason'));
    assert.equal(事件.filter(项 => 项.类型 === 'leonida:character-switched').length, 0, '单帧毛刺不算权威变化');
    客户端.应用快照(服务端快照('jason'));
    const 切换事件 = 事件.filter(项 => 项.类型 === 'leonida:character-switched');
    assert.equal(切换事件.length, 1);
    assert.deepEqual(切换事件[0].详情, { character: 'jason' });
    assert.equal(客户端.当前主角, 'jason');
    const 名牌 = 体.children.find(子 => 子.id === 'hud-protagonist');
    assert.ok(名牌, '必须画出名牌节点');
    assert.equal(名牌?.textContent, 取文本(主角名称键('jason')));

    客户端.应用快照(服务端快照('jason'));
    客户端.应用快照(服务端快照('jason'));
    assert.equal(事件.filter(项 => 项.类型 === 'leonida:character-switched').length, 1, '同一主角不重复要求热换');

    客户端.记录外观已应用({ character: 'jason', 成功: true });
    客户端.应用快照(服务端快照('jason'));
    assert.equal(事件.filter(项 => 项.类型 === 'leonida:character-switched').length, 1, '热换完成回执不得再触发一次');

    客户端.应用快照(服务端快照('lucia'));
    客户端.应用快照(服务端快照('lucia'));
    assert.equal(事件.filter(项 => 项.类型 === 'leonida:character-switched').length, 2, '服务端真换回时应当再要求一次');
    assert.deepEqual(事件.filter(项 => 项.类型 === 'leonida:character-switched')[1].详情, { character: 'lucia' });
  } finally {
    卸假环境();
  }
});
