import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 分级日志, 解析日志开关, 脱敏字段, 日志实例, 设置全局日志, 允许记录, 级别权重 } from '../../shared/domain/日志.js';
import { 校验世界快照, 校验服务端消息 } from '../../shared/domain/快照校验.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 容错加载, 容错执行, 占位人物, 占位车辆, 命中故障, 读取故障开关, 设置故障开关, 启动自清故障开关, 清除故障开关 } from '../../client/world/js/资产容错.js';

function 静默日志(开关文本: string | null = null) {
  const 行们: string[] = [];
  const 实例 = new 分级日志({ 开关: 解析日志开关(开关文本), 输出: 文本 => 行们.push(文本), 容量: 8, 时钟: () => 1_700_000_000_000 });
  return { 实例, 行们 };
}

const 正常快照 = {
  tick: 12,
  serverTime: 1_700_000_000_000,
  self: { position: { x: 10, y: 0, z: -20 }, cash: 500, health: 100, displayName: '测试', 收藏: ['收藏卡-01'] },
  players: [{ id: 'p1', position: { x: 1, y: 0, z: 2 } }],
  entities: [{ id: 'e1' }],
  room: {},
  missions: []
};

test('日志开关_逗号分隔按模块开追踪', () => {
  const 开关 = 解析日志开关('玩法,经济:追踪');
  assert.equal(开关.模块.玩法, '追踪');
  assert.equal(开关.模块.经济, '追踪');
  assert.equal(开关.全局, '信息');
  assert.equal(允许记录(开关, '玩法', '追踪'), true);
  assert.equal(允许记录(开关, '任务', '追踪'), false);
  assert.equal(允许记录(开关, '任务', '信息'), true);
});

test('日志开关_全局级别与非法值回退', () => {
  const 全局追踪 = 解析日志开关('追踪');
  assert.equal(全局追踪.全局, '追踪');
  assert.equal(允许记录(全局追踪, '任意模块', '追踪'), true);
  const 非法 = 解析日志开关('乱写:x,警告');
  assert.equal(非法.模块.乱写, '追踪');
  assert.equal(非法.全局, '警告');
  assert.deepEqual(解析日志开关(null), { 全局: '信息', 模块: {} });
  assert.deepEqual(解析日志开关('  '), { 全局: '信息', 模块: {} });
});

test('分级日志_默认级别只放行到信息', () => {
  const { 实例 } = 静默日志();
  实例.错误('经济', '错误样例', {});
  实例.警告('经济', '警告样例', {});
  实例.信息('经济', '信息样例', {});
  实例.追踪('经济', '追踪样例', {});
  const 计数 = 实例.计数();
  assert.equal(计数.总计, 3);
  assert.equal(计数.分级.追踪, 0);
  assert.equal(实例.条目().filter(项 => 项.级别 === '追踪').length, 0);
});

test('分级日志_只对开着的模块放行追踪', () => {
  const { 实例 } = 静默日志('玩法');
  实例.追踪('玩法', '台球击球', { 力度: 0.5 });
  实例.追踪('经济', '奖励发放', { 奖励: 10 });
  const 条目 = 实例.条目();
  assert.equal(条目.length, 1);
  assert.equal(条目[0].模块, '玩法');
  assert.equal(级别权重[条目[0].级别], 3);
});

test('分级日志_按模块计数与缓冲容量', () => {
  const { 实例 } = 静默日志('追踪');
  for (let 序 = 0; 序 < 12; 序++) 实例.追踪('任务', '任务步骤', { 序 });
  const 计数 = 实例.计数();
  assert.equal(计数.按模块.任务, 12);
  assert.ok(实例.条目().length <= 8, '缓冲不得超过容量');
  assert.equal(实例.条目()[实例.条目().length - 1].字段.序, 11);
});

test('脱敏_令牌会话密码替换为占位', () => {
  const 脱敏 = 脱敏字段({ token: 'eyJhbGciOiJIUzI1NiJ9.xxx', 会话: 'abc123', password: 'p@ssw0rd', authorization: 'Bearer x', 玩家: 'u1', 数量: 3 });
  assert.equal(脱敏.token, '[已脱敏]');
  assert.equal(脱敏.会话, '[已脱敏]');
  assert.equal(脱敏.password, '[已脱敏]');
  assert.equal(脱敏.authorization, '[已脱敏]');
  assert.equal(脱敏.玩家, 'u1');
  assert.equal(脱敏.数量, 3);
});

test('脱敏_长文本截断与深层对象省略', () => {
  const 长 = 'x'.repeat(500);
  const 脱敏 = 脱敏字段({ 描述: 长, 嵌套: { 一层: { 二层: { 三层: '很深' } } }, 列表: [1, 2, 3] });
  assert.ok(String(脱敏.描述).length <= 201);
  assert.deepEqual(脱敏.列表, [1, 2, 3]);
  assert.equal((脱敏.嵌套 as Record<string, Record<string, unknown>>).一层.二层, '[省略]');
});

test('日志_全局实例可通过鸭子类型替换', () => {
  const { 实例 } = 静默日志('追踪');
  设置全局日志(实例);
  assert.equal(日志实例(), 实例);
  日志实例().信息('连接', '连接已建立', {});
  assert.equal(实例.计数().按模块.连接, 1);
  设置全局日志(null);
  assert.notEqual(日志实例(), 实例);
});

test('快照校验_正常快照通过', () => {
  assert.deepEqual(校验世界快照(正常快照), { ok: true });
  assert.equal(校验服务端消息({ type: 'snapshot', ...正常快照 }).ok, true);
  assert.equal(校验服务端消息({ type: 'welcome', playerId: 'p1', sessionToken: 'abc', snapshot: 正常快照 }).ok, true);
});

test('快照校验_非对象缺字段与列表类型错误被拒', () => {
  assert.equal(校验世界快照('字符串').原因, '不是对象');
  assert.equal(校验世界快照([]).原因, '不是对象');
  assert.equal(校验世界快照({ players: [], entities: [] }).原因, '缺少基础字段');
  assert.equal(校验世界快照({ tick: 1, players: {}, entities: [] }).原因, '玩家列表非法');
  assert.equal(校验世界快照({ ...正常快照, entities: '不是数组' }).原因, '实体列表非法');
  assert.equal(校验世界快照({ ...正常快照, missions: {} }).原因, '任务列表非法');
});

test('快照校验_坐标越界与非法数值被拒', () => {
  assert.equal(校验世界快照({ ...正常快照, self: { position: { x: Number.NaN, z: 0 } } }).原因, '自身数据非法');
  assert.equal(校验世界快照({ ...正常快照, self: { position: { x: 1e9, z: 0 } } }).原因, '数值越界');
  assert.equal(校验世界快照({ ...正常快照, self: { cash: '很多', position: { x: 0, z: 0 } } }).原因, '数值越界');
  assert.equal(校验世界快照({ ...正常快照, self: { health: 99999, position: { x: 0, z: 0 } } }).原因, '数值越界');
  assert.equal(校验世界快照({ ...正常快照, self: { 收藏: '不是数组', position: { x: 0, z: 0 } } }).原因, '自身数据非法');
});

test('快照校验_文本超长与实体超量被拒', () => {
  assert.equal(校验世界快照({ ...正常快照, self: { displayName: '名'.repeat(300), position: { x: 0, z: 0 } } }).原因, '文本超长');
  assert.equal(校验世界快照({ ...正常快照, players: [{ id: 'x'.repeat(300) }] }).原因, '玩家列表非法');
  assert.equal(校验世界快照({ ...正常快照, entities: new Array(9000).fill({}) }).原因, '实体列表非法');
  assert.equal(校验世界快照({ ...正常快照, players: new Array(200).fill({ id: 'a' }) }).原因, '玩家列表非法');
});

test('快照校验_welcome 缺玩家或快照被拒', () => {
  assert.equal(校验服务端消息({ type: 'welcome', sessionToken: 'a', snapshot: 正常快照 }).原因, '缺少基础字段');
  assert.equal(校验服务端消息({ type: 'welcome', playerId: 'p1', sessionToken: 'a', snapshot: { tick: 1 } }).ok, false);
  assert.equal(校验服务端消息({ type: 'event', payload: '不是对象' }).原因, '自身数据非法');
  assert.equal(校验服务端消息('不是消息').原因, '不是对象');
});

test('坏协议_超长与缺字段消息被服务端解析器拒收', () => {
  assert.equal(解析客户端消息('x'.repeat(9000)), null);
  assert.equal(解析客户端消息('不是 JSON'), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'input' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: '根本不存在' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'join' })), null);
});

test('坏协议_hello 需要合法版本号与令牌', () => {
  assert.equal(解析客户端消息(JSON.stringify({ type: 'hello', token: 'a', 协议版本: 9 }))?.type, 'hello');
  assert.equal(解析客户端消息(JSON.stringify({ type: 'hello', token: 'a' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'hello', 协议版本: 9 })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'hello', token: 'x'.repeat(5000), 协议版本: 9 })), null);
});

test('坏模型_加载失败改用占位人物并记警告', async () => {
  const { 实例 } = 静默日志();
  设置全局日志(实例);
  const 结果 = await 容错加载({ 名称: '/models/Lucia.glb', 加载: async () => { throw new Error('404'); }, 造占位: () => ({ scene: 占位人物('lucia'), animations: [] }) });
  assert.equal(结果.占位, true);
  assert.equal(结果.ok, false);
  assert.equal(结果.值.scene.name, '占位人物:lucia');
  assert.equal(结果.原因, '404');
  const 警告条 = 实例.条目({ 模块: '资产', 级别: '警告' });
  assert.equal(警告条.length, 1);
  assert.equal(警告条[0].字段.资产, '/models/Lucia.glb');
  设置全局日志(null);
});

test('坏模型_加载成功时不使用占位', async () => {
  const 结果 = await 容错加载({ 名称: '好模型', 加载: async () => ({ scene: 占位人物('jason') }), 造占位: () => { throw new Error('不该走占位'); } });
  assert.equal(结果.ok, true);
  assert.equal(结果.占位, false);
  assert.equal(结果.值.scene.name, '占位人物:jason');
});

test('坏模型_占位人物与占位车辆结构完整', () => {
  const 人 = 占位人物('jason');
  const 名称 = 人.children.map(项 => 项.name);
  assert.ok(名称.includes('占位躯干'));
  assert.ok(名称.includes('占位头'));
  assert.equal(名称.filter(项 => 项 === '占位腿').length, 2);
  assert.equal(名称.filter(项 => 项 === '占位臂').length, 2);
  const 车 = 占位车辆();
  assert.equal(车.容器.name, '占位车辆');
  assert.equal(车.轮组.length, 4);
  assert.deepEqual(车.轮组.map(项 => 项.节点.name).sort(), ['WheelFrontL', 'WheelFrontR', 'WheelRearL', 'WheelRearR']);
  assert.equal(车.轮组.filter(项 => 项.前轮).length, 2);
});

test('坏音频_单条音源失败只跳过它', () => {
  const { 实例, 行们 } = 静默日志();
  设置全局日志(实例);
  const 坏 = 容错执行({ 名称: 'gunshot', 执行: () => { throw new Error('解码失败'); } });
  const 好 = 容错执行({ 名称: 'footstep', 执行: () => 'ok' });
  assert.equal(坏, null);
  assert.equal(好, 'ok');
  const 警告条 = 实例.条目({ 模块: '音频', 级别: '警告' });
  assert.equal(警告条.length, 1);
  assert.equal(警告条[0].字段.音源, 'gunshot');
  assert.ok(行们.some(行 => 行.includes('单项播放失败已跳过')));
  设置全局日志(null);
});

let 根节点: 假节点类 | null = null;

class 假节点类 {
  tagName: string;
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  textContent = '';
  children: 假节点类[] = [];
  parent: 假节点类 | null = null;
  constructor(标签: string) {
    this.tagName = 标签;
  }
  appendChild<T extends 假节点类>(子: T): T {
    子.parent = this;
    this.children.push(子);
    return 子;
  }
  append(...子们: 假节点类[]) {
    for (const 子 of 子们) this.appendChild(子);
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter(项 => 项 !== this);
    this.parent = null;
  }
  get isConnected(): boolean {
    if (!this.parent) return this === 根节点;
    let 游 = this.parent;
    while (游.parent) 游 = 游.parent;
    return 游 === 根节点;
  }
}

function 造假文档() {
  const 体 = new 假节点类('body');
  根节点 = 体;
  globalThis.document = {
    body: 体,
    createElement: (标签: string) => new 假节点类(标签),
    readyState: 'complete',
    addEventListener() {}
  } as unknown as Document;
  return 体;
}

function 造存储() {
  const 表 = new Map<string, string>();
  return {
    表,
    接口: {
      getItem: (键: string) => (表.has(键) ? 表.get(键) as string : null),
      setItem: (键: string, 值: string) => { 表.set(键, String(值)); },
      removeItem: (键: string) => { 表.delete(键); }
    } as unknown as Storage
  };
}

function 装存储() {
  const 会话 = 造存储();
  const 本地 = 造存储();
  globalThis.sessionStorage = 会话.接口;
  globalThis.localStorage = 本地.接口;
  return {
    会话,
    本地,
    卸下() {
      Reflect.deleteProperty(globalThis, 'sessionStorage');
      Reflect.deleteProperty(globalThis, 'localStorage');
    }
  };
}

test('故障开关_只写会话级存储_本地存储不留痕', () => {
  const 源 = readFileSync(new URL('../../client/world/js/资产容错.js', import.meta.url), 'utf8');
  assert.ok(!/localStorage\?\.setItem/.test(源), '故障开关不许写进 localStorage，那里不会自己消失');
  const 存储 = 装存储();
  设置故障开关({ 模型: true, 音频: 'gunshot' });
  assert.ok(存储.会话.表.has('leonida.fault'), '开关必须落在 sessionStorage');
  assert.equal(存储.本地.表.has('leonida.fault'), false, 'localStorage 里一个字节都不许留');
  assert.equal(命中故障('模型'), true);
  assert.equal(命中故障('音频'), true);
  assert.equal(命中故障('快照'), false);
  清除故障开关();
  存储.卸下();
});

test('故障开关_旧的本地存储开关自动迁移到会话并删除原键', () => {
  const 存储 = 装存储();
  存储.本地.表.set('leonida.fault', JSON.stringify({ 模型: true }));
  assert.deepEqual(读取故障开关(), { 模型: true });
  assert.equal(存储.本地.表.has('leonida.fault'), false, '迁移后必须删掉持久化那份');
  assert.deepEqual(JSON.parse(存储.会话.表.get('leonida.fault') as string), { 模型: true });
  清除故障开关();
  存储.卸下();
});

test('故障开关_启动自清遗留开关并记一条告警', () => {
  const 存储 = 装存储();
  const { 实例, 行们 } = 静默日志();
  设置全局日志(实例);
  存储.本地.表.set('leonida.fault', JSON.stringify({ 快照: true }));
  启动自清故障开关();
  assert.equal(存储.本地.表.has('leonida.fault'), false);
  assert.ok(行们.some(行 => 行.includes('发现遗留故障开关')), '自清必须留一条可追溯的告警');
  设置全局日志(null);
  清除故障开关();
  存储.卸下();
});

test('故障开关_坏 JSON 不崩且不留下垃圾键', () => {
  const 存储 = 装存储();
  存储.本地.表.set('leonida.fault', '不是 JSON');
  assert.deepEqual(读取故障开关(), {});
  assert.equal(存储.本地.表.has('leonida.fault'), false);
  存储.卸下();
});

test('故障注入期间_屏幕角落常驻可见标识', () => {
  const 存储 = 装存储();
  const 体 = 造假文档();
  清除故障开关();
  assert.equal(体.children.length, 0);

  设置故障开关({ 模型: true, 音频: 'gunshot' });
  const 标识 = 体.children.find(节点 => 节点.dataset.faultBadge === '1');
  assert.ok(标识, '故障开启时必须常驻标识，否则没人能一眼看出画面被污染');
  const 标题 = 标识.children.find(子 => 子.dataset.faultTitle === '1');
  const 明细 = 标识.children.find(子 => 子.dataset.faultKinds === '1');
  assert.equal(标题?.textContent, '故障注入中');
  assert.ok(明细?.textContent.includes('已开启'));
  assert.ok(明细?.textContent.includes('模型'));
  assert.ok(明细?.textContent.includes('音频'));

  清除故障开关();
  assert.equal(体.children.length, 0, '关掉故障后标识必须消失');
  Reflect.deleteProperty(globalThis, 'document');
  存储.卸下();
});

test('故障开关_容错加载可被强制失败但接口一致', async () => {
  const { 实例 } = 静默日志();
  设置全局日志(实例);
  const 结果 = await 容错加载({ 名称: '注入', 强制失败: true, 加载: async () => ({ 不该: '到这里' }), 造占位: () => ({ 占位: true }) });
  assert.equal(结果.ok, false);
  assert.equal(结果.占位, true);
  assert.equal(结果.原因, '注入故障');
  设置全局日志(null);
});
