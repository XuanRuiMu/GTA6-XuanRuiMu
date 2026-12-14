import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 双持HUD, 双持视图, 双持可用, 主动手反馈, 双持HUD容器id } from '../../client/ui/双持HUD.js';
import { 车斗储物, 车斗提示文本, 建皮卡, 安装载具储物, 储物参数, 初始货物 } from '../../client/world/js/载具储物.js';
import { 派发每帧, 清空每帧回调 } from '../../client/world/js/帧回调.js';

class 假节点 {
  tagName: string;
  style: Record<string, unknown> = {};
  dataset: Record<string, string> = {};
  className = '';
  id = '';
  textContent = '';
  children: 假节点[] = [];
  parent: 假节点 | null = null;
  constructor(标签: string) {
    this.tagName = 标签;
  }
  appendChild<T extends 假节点>(子: T): T {
    子.parent = this;
    this.children.push(子);
    return 子;
  }
  append(...子们: 假节点[]) {
    for (const 子 of 子们) this.appendChild(子);
  }
  replaceChildren(...子们: 假节点[]) {
    for (const 子 of this.children) 子.parent = null;
    this.children = [];
    this.append(...子们);
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter(项 => 项 !== this);
    this.parent = null;
  }
  get isConnected(): boolean {
    let 游: 假节点 | null = this.parent;
    while (游 && 游.parent) 游 = 游.parent;
    return (游 ?? this) === 文档体;
  }
}

let 文档体: 假节点;
const 节点表 = new Map<string, 假节点>();

function 装假环境() {
  节点表.clear();
  文档体 = new 假节点('body');
  const 头 = new 假节点('head');
  头.parent = 文档体;
  const 文档 = {
    body: 文档体,
    head: 头,
    readyState: 'complete',
    createElement: (标签: string) => new 假节点(标签),
    getElementById: (id: string) => 节点表.get(id) ?? null,
    addEventListener() {}
  };
  const 监听: Array<{ 类型: string; 回调: (事件: unknown) => void }> = [];
  const 窗口 = {
    addEventListener(类型: string, 回调: (事件: unknown) => void) { 监听.push({ 类型, 回调 }); },
    removeEventListener(类型: string, 回调: (事件: unknown) => void) {
      const 位置 = 监听.findIndex(项 => 项.类型 === 类型 && 项.回调 === 回调);
      if (位置 >= 0) 监听.splice(位置, 1);
    },
    setTimeout: () => 0,
    clearTimeout: () => {}
  };
  globalThis.document = 文档 as unknown as Document;
  globalThis.window = 窗口 as unknown as Window & typeof globalThis;
  return { 文档体, 监听, 窗口 };
}

function 卸假环境() {
  Reflect.deleteProperty(globalThis, 'document');
  Reflect.deleteProperty(globalThis, 'window');
}

function 按id找(id: string): 假节点 | null {
  return 全找(文档体, 子 => 子.id === id)[0] ?? null;
}

function 全找(节点: 假节点, 判据: (子: 假节点) => boolean): 假节点[] {
  const 结果: 假节点[] = [];
  for (const 子 of 节点.children) {
    if (判据(子)) 结果.push(子);
    结果.push(...全找(子, 判据));
  }
  return 结果;
}

test('双持视图_两把同型号各出一块弹药且以服务端副手为真源', () => {
  const 关 = 双持视图({ weapon: 'pistol', weapons: { pistol: { magazine: 12, reserve: 48 } }, 副手: null });
  assert.equal(关.显示, false, '服务端没有副手时不出双持面板');
  const 开 = 双持视图({ weapon: 'pistol', weapons: { pistol: { magazine: 12, reserve: 48 } }, 主动手: '左', 副手: { 武器id: 'pistol', magazine: 12, reserve: 48 } });
  assert.equal(开.显示, true);
  assert.equal(开.块.length, 2, '左右手各一块弹药，不能挤成一个');
  assert.deepEqual(开.块.map(块 => 块.弹匣), [12, 12]);
  assert.deepEqual(开.块.map(块 => 块.备弹), [48, 48]);
  assert.deepEqual(开.块.map(块 => 块.剪影), ['pistol', 'pistol']);
  assert.ok(开.块.every(块 => !块.共用弹池), '服务端有独立副手时不得标共用弹池');
  assert.equal(开.服务端副手, true);
  assert.equal(开.块.find(块 => 块.活动)?.手, '左');
  const 配错 = 双持视图({ weapon: 'pistol', weapons: { pistol: { magazine: 12, reserve: 48 } }, 副手: { 武器id: 'smg', magazine: 5, reserve: 7 } });
  assert.equal(配错.显示, false, '副手不是当前武器时不得出双持面板');
  assert.ok(配错.块.every(块 => 块.共用弹池));
  assert.equal(双持可用('pistol'), true);
  assert.equal(双持可用('smg'), true);
  assert.equal(双持可用('rifle'), false, '步枪不参与双持');
  assert.equal(双持视图({ weapon: 'rifle', weapons: { rifle: { magazine: 30, reserve: 90 } } }).显示, false);
});

test('双持HUD_DOM里两块弹药与两个剪影同屏', () => {
  装假环境();
  const HUD = new 双持HUD();
  HUD.更新(双持视图({ weapon: 'pistol', weapons: { pistol: { magazine: 9, reserve: 30 } }, 副手: { 武器id: 'pistol', magazine: 9, reserve: 30 } }));
  const 容器 = 按id找(双持HUD容器id);
  assert.ok(容器, '容器必须挂到 body');
  assert.equal(容器.dataset.visible, '1');
  const 手块们 = 全找(容器, 子 => 子.dataset.hand === '左' || 子.dataset.hand === '右');
  assert.equal(手块们.length, 2);
  const 剪影们 = 全找(容器, 子 => 子.className === 'dual-silhouette');
  assert.equal(剪影们.length, 2, '剪影也要两个');
  const 弹药们 = 全找(容器, 子 => typeof 子.dataset.dualAmmo === 'string');
  assert.equal(弹药们.length, 2, '弹药必须两项');
  const 左弹药 = 弹药们.find(项 => 项.dataset.dualAmmo === '左');
  const 左弹匣 = 全找(左弹药 ?? 剪影们[0], 子 => typeof 子.dataset.ammoMag === 'string')[0];
  const 左备弹 = 全找(左弹药 ?? 剪影们[0], 子 => typeof 子.dataset.ammoReserve === 'string')[0];
  assert.equal(左弹匣?.textContent, '9');
  assert.equal(左备弹?.textContent, '30');
});

test('双持HUD_主副切换有可见反馈', () => {
  装假环境();
  const HUD = new 双持HUD();
  HUD.更新(双持视图({ weapon: 'smg', weapons: { smg: { magazine: 30, reserve: 60 } }, 主动手: '右' }));
  const 容器 = 按id找(双持HUD容器id) as 假节点;
  const 右块 = 全找(容器, 子 => 子.dataset.hand === '右')[0];
  const 左块 = 全找(容器, 子 => 子.dataset.hand === '左')[0];
  assert.equal(右块.dataset.active, '1');
  assert.equal(左块.dataset.active, '0');
  HUD.更新(双持视图({ weapon: 'smg', weapons: { smg: { magazine: 30, reserve: 60 } }, 主动手: '左' }));
  assert.equal(左块.dataset.active, '1', '换手后左手必须高亮');
  assert.equal(左块.dataset.flash, '1', '换手必须有闪烁反馈');
  assert.ok(主动手反馈('左').includes('左手'));
  assert.ok(主动手反馈('右').includes('右手'));
  HUD.销毁();
  卸假环境();
});

test('车斗储物_件数上限与超限拒绝', () => {
  const 储物 = new 车斗储物();
  const 满 = 储物.存入('food', 储物参数.单格件数上限);
  assert.equal(满.ok, true);
  const 超 = 储物.存入('food', 1);
  assert.equal(超.ok, false);
  assert.equal(超.原因, '超出单格件数上限');
  const 储物二 = new 车斗储物();
  const 多格 = 储物二.存入('food', 储物参数.单格件数上限);
  assert.equal(多格.ok, true);
  const 超格 = 储物二.存入('armor', 1);
  assert.equal(超格.ok, true);
  const 未知 = 储物三().存入('核弹', 1);
  assert.equal(未知.ok, false);
  assert.equal(未知.原因, '未知物品');
  const 非法 = 储物三().存入('food', 0);
  assert.equal(非法.ok, false);
  assert.equal(非法.原因, '件数非法');
});

function 储物三() {
  return new 车斗储物();
}

test('车斗储物_取出与容量文本按件数格数统计', () => {
  const 储物 = new 车斗储物(初始货物);
  const 件数 = Object.values(初始货物).reduce((总, 数) => 总 + 数, 0);
  assert.equal(储物.总件数, 件数);
  assert.equal(储物.格数, Object.keys(初始货物).length);
  const 取 = 储物.取出('food', 2);
  assert.equal(取.ok, true);
  assert.equal(储物.件数('food'), 4);
  const 取多 = 储物.取出('food', 99);
  assert.equal(取多.ok, false);
  assert.equal(取多.原因, '数量不足');
  const 容量 = 储物.容量文本();
  assert.ok(容量.includes(String(储物参数.件数上限)));
  assert.ok(容量.includes(String(储物参数.格数上限)));
  assert.ok(储物.行文本().some(行 => 行.includes('手枪弹药')));
});

test('车斗储物_总数上限会顶住并给明确原因', () => {
  const 储物 = new 车斗储物();
  const 物品们 = ['food', 'armor', 'pistolAmmo', 'pistol', 'shotgun', 'rifle'];
  for (const 物品id of 物品们) {
    assert.equal(储物.存入(物品id, 储物参数.单格件数上限).ok, true, 物品id);
  }
  assert.equal(储物.总件数, 储物参数.件数上限);
  const 再加 = 储物.存入('grenade', 1);
  assert.equal(再加.ok, false);
  assert.equal(再加.原因, '超出格数上限');
});

test('车斗提示_只在互动半径内出现且开合文案不同', () => {
  assert.equal(车斗提示文本(储物参数.互动半径 + 1, false), '');
  assert.equal(车斗提示文本(储物参数.互动半径 - 0.5, false), '按 K 打开后斗 · 皮卡');
  assert.equal(车斗提示文本(储物参数.互动半径 - 0.5, true), '按 K 收起后斗');
  assert.equal(车斗提示文本(Number.NaN, false), '');
});

test('皮卡几何_有可开合后斗盖与货箱且关着时不露货', () => {
  const { 组, 铰链, 货物, 储物 } = 建皮卡();
  assert.ok(组.getObjectByName('皮卡后斗盖'));
  assert.ok(组.getObjectByName('皮卡货斗底板'));
  assert.ok(组.getObjectByName('皮卡货箱'));
  assert.ok(组.getObjectByName('皮卡油桶'));
  let 轮数 = 0;
  组.traverse(对象 => { if (对象.name === '皮卡车轮') 轮数 += 1; });
  assert.equal(轮数, 4);
  assert.equal(货物.visible, false, '关着时看不到货');
  assert.equal(铰链.rotation.x, 0);
  assert.ok(储物.总件数 > 0);
});

test('载具储物面板_靠近出提示打开列货物按 K 收起', () => {
  const 环境 = 装假环境();
  const 场景 = { add() {}, remove() {} };
  let 玩家 = { x: 0, z: 0 };
  const 实例 = 安装载具储物({ 场景, 取玩家位置: () => 玩家 });
  const 提示 = 按id找('truck-bed-prompt') as 假节点;
  const 面板 = 按id找('truck-bed-panel') as 假节点;
  assert.ok(提示 && 面板);
  assert.equal(提示.style.display, 'none');
  派发每帧(0.016, 0);
  assert.equal(提示.style.display, 'none', '离得远不出提示');
  玩家 = { x: 实例.组.position.x + 1, z: 实例.组.position.z + 1 };
  派发每帧(0.016, 16);
  assert.equal(提示.style.display, 'block', '靠近必须出提示');
  assert.ok(String(提示.textContent).includes('打开后斗'));
  const 按键 = 环境.监听.filter(项 => 项.类型 === 'keydown').map(项 => 项.回调)[0];
  assert.ok(按键);
  按键({ type: 'keydown', code: 'KeyK', repeat: false });
  assert.equal(实例.打开, true);
  assert.equal(面板.style.display, 'block');
  const 行们 = 全找(面板, 子 => 子.dataset.truckRow === '1');
  assert.equal(行们.length, 实例.储物.列表().length);
  assert.ok(行们.some(行 => String(行.textContent).includes('×')));
  const 标题 = 全找(面板, 子 => 子.dataset.truckTitle === '1')[0];
  assert.equal(标题?.textContent, '皮卡后斗');
  const 说明 = 全找(面板, 子 => 子.dataset.truckNote === '1')[0];
  assert.ok(String(说明?.textContent).includes('服务端暂未下发'));
  for (let 帧 = 0; 帧 < 30; 帧 += 1) 派发每帧(0.016, 32 + 帧);
  let 盖角 = 0;
  实例.组.traverse(对象 => { if (对象.name === '皮卡后斗铰链') 盖角 = 对象.rotation.x; });
  assert.ok(Math.abs(盖角) > 0.5, '打开时后斗盖要真的掀起');
  按键({ type: 'keydown', code: 'KeyK', repeat: false });
  assert.equal(实例.打开, false);
  assert.equal(面板.style.display, 'none');
  玩家 = { x: 实例.组.position.x + 40, z: 实例.组.position.z };
  派发每帧(0.016, 200);
  assert.equal(提示.style.display, 'none', '走远后提示要消失');
  实例.销毁();
  清空每帧回调();
  卸假环境();
});
