import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { 存档内容 } from '../../shared/domain/存档.js';
import type { 存档世界 } from '../../client/gameplay/存档.js';

const 本地 = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (键: string) => 本地.get(键) ?? null,
    setItem: (键: string, 值: string) => { 本地.set(键, String(值)); },
    removeItem: (键: string) => { 本地.delete(键); }
  }
});
const 监听 = new Map<string, Set<(事件: unknown) => void>>();
Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: {
    addEventListener(类型: string, 函数: (事件: unknown) => void) {
      if (!监听.has(类型)) 监听.set(类型, new Set());
      监听.get(类型)!.add(函数);
    },
    removeEventListener(类型: string, 函数: (事件: unknown) => void) { 监听.get(类型)?.delete(函数); },
    dispatchEvent(事件: unknown) {
      for (const 函数 of [...(监听.get(String((事件 as { type?: string })?.type)) ?? [])]) 函数(事件);
      return true;
    }
  }
});
Object.defineProperty(globalThis, 'document', {
  configurable: true,
  value: {
    hidden: false,
    head: { appendChild() {} },
    addEventListener() {},
    removeEventListener() {},
    getElementById: () => null,
    createElement: () => ({ style: {}, dataset: {}, classList: { add() {}, toggle() {} }, setAttribute() {}, appendChild() {}, append() {} })
  }
});

const {
  存档版本, 存档槽位数量, 槽位清单, 自动存档槽位, 是槽位,
  校验和, 序列化存档, 解析存档, 规范化内容, 摘要, 比较五项, 格式化时长, 格式化游戏时间, 错误文案键
} = await import('../../shared/domain/存档.js');
const {
  存档键, 临时键, 写档, 读档, 删档, 列出槽位, 建内存存储, 采集状态, 恢复状态, 安装自动存档,
  校验可恢复, 解析恢复事件, 回收拒原因键, 请求服务端恢复, 请求服务端保存, 记录原生任务存档, 取缓存原生任务存档
} = await import('../../client/gameplay/存档.js');
const { 主菜单项定义 } = await import('../../client/ui/暂停菜单.js');
const { 暂停页签定义, 下一个暂停页签 } = await import('../../shared/domain/暂停菜单结构.js');
const { 槽位显示, 存档界面 } = await import('../../client/ui/存档界面.js');
const { readFileSync } = await import('node:fs');
const { fileURLToPath } = await import('node:url');
const 项目根 = fileURLToPath(new URL('../../', import.meta.url));

function 样例内容(覆盖: Partial<存档内容> = {}): 存档内容 {
  return {
    角色: 'lucia',
    位置: { x: 120.5, y: 1.2, z: -340.25 },
    朝向: 1.57,
    现金: 48250,
    银行: 120000,
    武器: { pistol: { magazine: 12, reserve: 30 }, rifle: { magazine: 0, reserve: 90 } },
    当前武器: 'pistol',
    任务进度: [{ id: 'welcome-vice-city', 状态: '进行中', 步骤: 2 }],
    原生任务存档: { 版本: 1, 活动任务: 'welcome-vice-city', 任务: {}, 已错过: [] },
    物品栏: [{ 物品: 'pistol', 数量: 42 }, { 物品: 'rifle', 数量: 90 }],
    收藏: ['海螺-01', '海螺-02', '明信片-07'],
    载具: 'veh-88',
    游玩秒数: 11520,
    游戏时间分钟: 545,
    进度: 37,
    地名: '光明广场',
    ...覆盖
  };
}

type 假世界状态 = {
  现金: number;
  任务: unknown[];
  物品: unknown[];
  收藏: string[];
  载具: string;
  x: number;
  y: number;
  z: number;
  朝向: number;
};

function 造假世界(): 存档世界 & { 状态: 假世界状态 } {
  const 状态 = {
    现金: 0,
    任务: [] as unknown[],
    物品: [] as unknown[],
    收藏: [] as string[],
    载具: '',
    x: 0,
    z: 0,
    y: 0,
    朝向: 0
  };
  const 世界 = {
    状态,
    取角色: () => 'lucia',
    取位置: () => ({ x: 状态.x, y: 状态.y, z: 状态.z, 朝向: 状态.朝向 }),
    移动到: (位置: { x: number; y: number; z: number }, 朝向: number) => {
      状态.x = 位置.x; 状态.y = 位置.y; 状态.z = 位置.z; 状态.朝向 = 朝向;
      return true;
    },
    取现金: () => 状态.现金,
    设现金: (值: number) => { 状态.现金 = 值; return true; },
    取银行: () => 0,
    取武器: () => ({ pistol: { magazine: 1, reserve: 2 } }),
    取当前武器: () => 'pistol',
    取任务进度: () => 状态.任务 as 存档内容['任务进度'],
    设任务进度: (项: 存档内容['任务进度']) => { 状态.任务 = 项; return true; },
    取物品栏: () => 状态.物品 as 存档内容['物品栏'],
    设物品栏: (项: 存档内容['物品栏']) => { 状态.物品 = 项; return true; },
    取收藏: () => 状态.收藏,
    设收藏: (项: string[]) => { 状态.收藏 = 项; return true; },
    取载具: () => 状态.载具,
    设载具: (编号: string) => { 状态.载具 = 编号; return true; },
    取游玩秒数: () => 100,
    取游戏时间分钟: () => 600,
    取进度: () => 12,
    取地名: () => '塔楼大道'
  };
  return 世界 as unknown as 存档世界 & { 状态: typeof 状态 };
}

test('存档格式_序列化后解析拿到同一份内容', () => {
  const 内容 = 样例内容();
  const 文本 = 序列化存档(内容, 1_800_000_000_000);
  const 结果 = 解析存档(文本);
  assert.equal(结果.成功, true);
  if (!结果.成功) return;
  assert.equal(结果.存档.版本, 存档版本);
  assert.equal(结果.存档.保存时间, 1_800_000_000_000);
  assert.deepEqual(结果.存档.内容, 内容);
});

test('存档格式_校验和不覆盖内容后拒绝', () => {
  const 文本 = 序列化存档(样例内容());
  const 篡改 = 文本.replace('48250', '99999');
  const 结果 = 解析存档(篡改);
  assert.equal(结果.成功, false);
  if (结果.成功) return;
  assert.equal(结果.原因, '校验不符');
  assert.equal(错误文案键(结果.原因), '存档.错误.校验不符');
});

test('存档格式_缺版本与版本过新过旧分别拒绝', () => {
  const 内容 = 样例内容();
  const 无版本 = JSON.parse(序列化存档(内容));
  delete 无版本.版本;
  assert.equal(解析存档(JSON.stringify(无版本)).成功, false);
  const 缺 = 解析存档(JSON.stringify(无版本));
  if (!缺.成功) assert.equal(缺.原因, '缺版本');

  const 未来 = 解析存档(JSON.stringify({ 版本: 存档版本 + 1, 保存时间: 0, 校验: 校验和(JSON.stringify(内容)), 内容 }));
  if (!未来.成功) assert.equal(未来.原因, '版本过新');

  const 古老 = 解析存档(JSON.stringify({ 版本: 0, 保存时间: 0, 校验: 校验和(JSON.stringify(内容)), 内容 }));
  if (!古老.成功) assert.equal(古老.原因, '版本过旧');
  assert.equal(错误文案键('版本过新'), '存档.错误.版本过新');
});

test('存档格式_坏文本与缺字段分别拒绝', () => {
  const 坏 = 解析存档('{不是 json');
  if (!坏.成功) assert.equal(坏.原因, '格式');
  assert.equal(解析存档('').成功, false);
  const 缺位置 = 规范化内容({ 现金: 10 });
  assert.equal(缺位置, null);
  const 内嵌 = { 版本: 1, 保存时间: 0, 内容: { 现金: 1 } };
  const 结果 = 解析存档(JSON.stringify({ ...内嵌, 校验: 校验和(JSON.stringify(内嵌.内容)) }));
  if (!结果.成功) assert.equal(结果.原因, '字段缺失');
});

test('存档规范化_负现金归零_进度夹到一百_非法项过滤', () => {
  const 结果 = 规范化内容({
    位置: { x: 1, y: 0, z: 2 },
    现金: -50,
    进度: 250,
    任务进度: [{ id: '', 状态: '进行中' }, { id: 'm1', 状态: '已完成', 步骤: 3.9 }],
    物品栏: [{ 物品: '', 数量: 3 }, { 物品: 'pistol', 数量: 2.2 }],
    收藏: ['', 'a', 7]
  });
  assert.ok(结果);
  if (!结果) return;
  assert.equal(结果.现金, 0);
  assert.equal(结果.进度, 100);
  assert.deepEqual(结果.任务进度, [{ id: 'm1', 状态: '已完成', 步骤: 3 }]);
  assert.deepEqual(结果.物品栏, [{ 物品: 'pistol', 数量: 2 }]);
  assert.deepEqual(结果.收藏, ['a']);
});

test('存档摘要_时长与游戏时间格式', () => {
  assert.equal(格式化时长(11520), '3:12');
  assert.equal(格式化时长(95), '1:35');
  assert.equal(格式化游戏时间(545), '09:05');
  assert.equal(格式化游戏时间(1500), '01:00');
  const 摘要值 = 摘要(样例内容());
  assert.equal(摘要值.角色, 'LUCIA');
  assert.equal(摘要值.游玩时长, '3:12');
  assert.equal(摘要值.进度, '37%');
  assert.equal(摘要值.地名, '光明广场');
});

test('存档比较_五项一致时无差异', () => {
  const 甲 = 样例内容();
  const 乙 = 样例内容();
  const 结果 = 比较五项(甲, 乙);
  assert.equal(结果.一致, true);
  assert.deepEqual(结果.差异, []);
});

test('存档比较_现金或物品或收藏变化都能被点名', () => {
  const 期望 = 样例内容();
  assert.deepEqual(比较五项(期望, 样例内容({ 现金: 1 })).差异.map(项 => 项.字段), ['现金']);
  assert.deepEqual(比较五项(期望, 样例内容({ 物品栏: [{ 物品: 'pistol', 数量: 1 }] })).差异.map(项 => 项.字段), ['物品栏']);
  assert.deepEqual(比较五项(期望, 样例内容({ 收藏: [] })).差异.map(项 => 项.字段), ['收藏']);
  assert.deepEqual(比较五项(期望, 样例内容({ 任务进度: [] })).差异.map(项 => 项.字段), ['任务进度']);
  assert.deepEqual(比较五项(期望, 样例内容({ 位置: { x: 0, y: 0, z: 0 } })).差异.map(项 => 项.字段), ['位置']);
});

test('存档键_三种手动位与自动位都在白名单内', () => {
  assert.equal(存档槽位数量, 3);
  assert.deepEqual([...槽位清单], ['1', '2', '3', 自动存档槽位]);
  assert.equal(是槽位('1'), true);
  assert.equal(是槽位(自动存档槽位), true);
  assert.equal(是槽位('4'), false);
  assert.equal(存档键('2'), `leonida.save.v${存档版本}.2`);
  assert.equal(临时键('2'), `leonida.save.v${存档版本}.2.tmp`);
});

test('写读档_往返成功后五项完全一致', () => {
  const 存储 = 建内存存储();
  const 内容 = 样例内容();
  const 写 = 写档(存储, '1', 内容);
  assert.deepEqual(写, { 成功: true });
  const 读 = 读档(存储, '1');
  assert.equal(读.成功, true);
  if (!读.成功) return;
  assert.deepEqual(读.存档.内容, 内容);
  assert.equal(读.来自临时, false);
  assert.equal(存储.读取(临时键('1')), null);
});

test('写档_占用槽位需覆盖确认_确认后覆盖', () => {
  const 存储 = 建内存存储();
  写档(存储, '1', 样例内容());
  const 拒绝 = 写档(存储, '1', 样例内容({ 现金: 1 }));
  assert.equal(拒绝.成功, false);
  if (!拒绝.成功) assert.equal(拒绝.原因, '需覆盖确认');
  assert.deepEqual(写档(存储, '1', 样例内容({ 现金: 1 }), { 允许覆盖: true }), { 成功: true });
  const 读 = 读档(存储, '1');
  if (读.成功) assert.equal(读.存档.内容.现金, 1);
});

test('写档_非法槽位被拒绝', () => {
  const 存储 = 建内存存储();
  const 结果 = 写档(存储, '9', 样例内容());
  assert.equal(结果.成功, false);
  if (!结果.成功) assert.equal(结果.原因, '槽位不存在');
});

test('写档_存储写入抛错时失败且不留半成品', () => {
  const 存储 = 建内存存储();
  const 坏存储 = {
    读取: 存储.读取,
    写入: () => { throw new Error('配额已满'); },
    删除: 存储.删除
  };
  const 结果 = 写档(坏存储, '1', 样例内容());
  assert.equal(结果.成功, false);
  if (!结果.成功) assert.equal(结果.原因, '存储不可用');
  assert.equal(存储.读取(存档键('1')), null);
  assert.equal(存储.读取(临时键('1')), null);
});

test('写档_正式键提交失败时不覆盖旧档', () => {
  const 存储 = 建内存存储();
  写档(存储, '1', 样例内容({ 现金: 100 }));
  let 写次数 = 0;
  const 半坏 = {
    读取: 存储.读取,
    写入(键: string, 值: string) {
      写次数 += 1;
      if (写次数 >= 2) throw new Error('磁盘满');
      存储.写入(键, 值);
    },
    删除: 存储.删除
  };
  const 结果 = 写档(半坏, '1', 样例内容({ 现金: 200 }), { 允许覆盖: true });
  assert.equal(结果.成功, false);
  const 读 = 读档(存储, '1');
  if (读.成功) assert.equal(读.存档.内容.现金, 100);
});

test('读档_正式键写坏时用残留临时档恢复并提升', () => {
  const 存储 = 建内存存储();
  写档(存储, '1', 样例内容());
  const 完整 = 存储.读取(存档键('1')) as string;
  存储.写入(存档键('1'), 完整.slice(0, 20));
  存储.写入(临时键('1'), 完整);
  const 读 = 读档(存储, '1');
  assert.equal(读.成功, true);
  if (!读.成功) return;
  assert.equal(读.来自临时, true);
  assert.equal(存储.读取(存档键('1')), 完整);
  assert.equal(存储.读取(临时键('1')), null);
});

test('读档_空位与损坏各有明确原因', () => {
  const 存储 = 建内存存储();
  const 空 = 读档(存储, '2');
  assert.equal(空.成功, false);
  if (!空.成功) assert.equal(空.原因, '空位');
  const 坏档 = JSON.parse(序列化存档(样例内容()));
  坏档.校验 = 'deadbeef';
  存储.写入(存档键('3'), JSON.stringify(坏档));
  const 坏 = 读档(存储, '3');
  assert.equal(坏.成功, false);
  if (!坏.成功) assert.equal(坏.原因, '校验不符');
  const 列表 = 列出槽位(存储);
  assert.equal(列表.length, 4);
  assert.equal(列表[0].空位, true);
  assert.equal(列表[2].损坏原因, '校验不符');
});

test('删档_删除后回到空位', () => {
  const 存储 = 建内存存储();
  写档(存储, '1', 样例内容());
  assert.equal(删档(存储, '1'), true);
  const 读 = 读档(存储, '1');
  if (!读.成功) assert.equal(读.原因, '空位');
  assert.equal(删档(存储, '1'), false);
});

test('采集_从世界读出位置与五项', () => {
  const 世界 = 造假世界();
  世界.状态.现金 = 777;
  世界.状态.任务 = [{ id: 'm1', 状态: '进行中', 步骤: 1 }];
  世界.状态.物品 = [{ 物品: 'pistol', 数量: 5 }];
  世界.状态.收藏 = ['a', 'b'];
  世界.状态.载具 = 'veh-1';
  世界.状态.x = 10;
  世界.状态.z = -20;
  const 内容 = 采集状态(世界, 480);
  assert.ok(内容);
  if (!内容) return;
  assert.deepEqual(内容.位置, { x: 10, y: 0, z: -20 });
  assert.equal(内容.现金, 777);
  assert.equal(内容.游戏时间分钟, 480);
  assert.equal(内容.载具, 'veh-1');
});

test('恢复_五项逐字段真的回到存档值', () => {
  const 存储 = 建内存存储();
  const 原世界 = 造假世界();
  原世界.状态.现金 = 48250;
  原世界.状态.任务 = [{ id: 'welcome-vice-city', 状态: '进行中', 步骤: 2 }];
  原世界.状态.物品 = [{ 物品: 'pistol', 数量: 42 }, { 物品: 'rifle', 数量: 90 }];
  原世界.状态.收藏 = ['海螺-01', '海螺-02', '明信片-07'];
  原世界.状态.载具 = 'veh-88';
  原世界.状态.x = 120.5;
  原世界.状态.z = -340.25;
  原世界.状态.朝向 = 1.57;
  const 存档内容 = 采集状态(原世界, 545);
  assert.ok(存档内容);
  if (!存档内容) return;
  写档(存储, '1', 存档内容);

  const 新世界 = 造假世界();
  新世界.状态.现金 = 10;
  新世界.状态.任务 = [];
  新世界.状态.物品 = [];
  新世界.状态.收藏 = [];
  新世界.状态.x = 0;
  新世界.状态.z = 0;

  const 读 = 读档(存储, '1');
  assert.equal(读.成功, true);
  if (!读.成功) return;
  const 报告 = 恢复状态(读.存档.内容, 新世界);
  assert.equal(报告.成功, true);
  assert.deepEqual(报告.已恢复, ['位置', '现金', '任务进度', '物品栏', '收藏', '载具']);

  const 回读 = 采集状态(新世界, 545);
  assert.ok(回读);
  if (!回读) return;
  const 比较 = 比较五项(读.存档.内容, 回读);
  assert.equal(比较.一致, true);
  assert.equal(回读.现金, 48250);
  assert.equal(回读.任务进度.length, 1);
  assert.equal((回读.物品栏 as Array<{ 数量: number }>).reduce((和, 项) => 和 + 项.数量, 0), 132);
  assert.equal(回读.收藏.length, 3);
  assert.ok(Math.abs(回读.位置.x - 120.5) < 1e-6);
});

test('恢复_服务端权威字段回不来时明确列出而不是假装成功', () => {
  const 世界 = 造假世界();
  const 只读世界: 存档世界 = {
    ...世界,
    设现金: () => false,
    设任务进度: () => false,
    设物品栏: () => false,
    设收藏: () => false,
    设载具: () => false
  };
  const 报告 = 恢复状态(样例内容(), 只读世界);
  assert.equal(报告.成功, false);
  assert.deepEqual(报告.已恢复, ['位置']);
  assert.deepEqual(报告.未恢复.map(项 => 项.字段), ['现金', '任务进度', '物品栏', '收藏', '载具']);
  assert.ok(报告.未恢复.every(项 => 项.原因.includes('服务端')));
});

test('恢复_写入抛错的字段记为恢复出错不影响其他字段', () => {
  const 世界 = 造假世界();
  const 抛错世界: 存档世界 = {
    ...世界,
    设现金: () => { throw new Error('权威拒绝'); },
    设收藏: () => { throw new Error('权威拒绝'); }
  };
  const 报告 = 恢复状态(样例内容(), 抛错世界);
  assert.deepEqual(报告.未恢复.map(项 => 项.字段), ['现金', '收藏']);
  assert.ok(报告.已恢复.includes('位置'));
  assert.ok(报告.未恢复.every(项 => 项.原因 === '恢复出错'));
});

test('自动存档_任务事件按间隔节流_任务完成强制写入', () => {
  const 存储 = 建内存存储();
  const 世界 = 造假世界();
  世界.状态.x = 5;
  世界.状态.z = 5;
  let 现在 = 1_000_000;
  const 句柄 = 安装自动存档({ 存储, 世界, 最小间隔毫秒: 8000, 现在: () => 现在, 目标: { addEventListener() {}, removeEventListener() {} } });
  assert.deepEqual(句柄.触发('任务'), { 成功: true });
  assert.equal(句柄.触发('任务').成功, false);
  现在 += 9000;
  assert.deepEqual(句柄.触发('任务'), { 成功: true });
  现在 += 10;
  assert.deepEqual(句柄.触发('任务完成'), { 成功: true });
  assert.equal(句柄.最近原因(), '任务完成');
  const 读 = 读档(存储, 自动存档槽位);
  assert.equal(读.成功, true);
});

test('自动存档_写失败不抛异常且记录原因', () => {
  const 世界 = 造假世界();
  const 句柄 = 安装自动存档({
    存储: { 读取: () => null, 写入: () => { throw new Error('满'); }, 删除: () => {} },
    世界,
    现在: () => 1,
    目标: { addEventListener() {}, removeEventListener() {} }
  });
  const 结果 = 句柄.触发('进入室内');
  assert.equal(结果.成功, false);
  if (!结果.成功) assert.equal(结果.原因, '存储不可用');
  assert.deepEqual(句柄.最近结果(), 结果);
});

test('自动存档_没有有效位置时报告而不是写空档', () => {
  const 世界 = 造假世界();
  const 无位置: 存档世界 = { ...世界, 取位置: () => null };
  const 存储 = 建内存存储();
  const 句柄 = 安装自动存档({ 存储, 世界: 无位置, 现在: () => 1, 目标: { addEventListener() {}, removeEventListener() {} } });
  const 结果 = 句柄.触发('任务');
  assert.equal(结果.成功, false);
  if (!结果.成功) assert.equal(结果.原因, '无有效位置');
  assert.equal(存储.读取(存档键(自动存档槽位)), null);
});

test('暂停菜单_存档入口挂在主菜单游戏项而非页签', () => {
  const 编号表: string[] = 暂停页签定义.map(项 => 项.编号);
  assert.deepEqual(编号表, ['主角', '地图', '简报', '进度']);
  assert.equal(编号表.includes('存档'), false);
  assert.equal(下一个暂停页签('进度', 1), '主角');
  const 游戏 = 主菜单项定义.find(项 => 项.编号 === '游戏');
  assert.equal(游戏?.动作, '工具');
  assert.equal(游戏?.目标, '游戏');
  const 页面 = readFileSync(`${项目根}index.html`, 'utf8');
  const 游戏页 = 页面.slice(页面.indexOf('id="pause-page-游戏"'), 页面.indexOf('id="pause-page-联机"'));
  assert.ok(游戏页.includes('id="pause-save-slots"'), '存档槽位必须落在游戏页');
});

test('槽位显示_空位与损坏与正常三种呈现', () => {
  const 空 = 槽位显示({ 槽位: '1', 存档: null, 空位: true, 损坏原因: null });
  assert.equal(空.空, true);
  assert.equal(空.摘要文本, '空存档位');

  const 坏 = 槽位显示({ 槽位: '2', 存档: null, 空位: false, 损坏原因: '校验不符' });
  assert.equal(坏.损坏, true);
  assert.ok(坏.摘要文本.includes('存档已损坏'));
  assert.ok(坏.摘要文本.includes('存档校验不通过'));

  const 好 = 槽位显示({ 槽位: '3', 存档: { 版本: 存档版本, 保存时间: 0, 校验: 'x', 权威: '本地', 内容: 样例内容() }, 空位: false, 损坏原因: null });
  assert.equal(好.空, false);
  assert.ok(好.摘要文本.includes('LUCIA'));
  assert.ok(好.摘要文本.includes('3:12'));
  assert.ok(好.摘要文本.includes('37%'));
  assert.ok(好.摘要文本.includes('光明广场'));
});

test('暂停菜单_源码里接了存档面板、离开按钮与自动存档', () => {
  const 源码 = readFileSync(`${项目根}client/ui/暂停菜单.ts`, 'utf8');
  assert.ok(源码.includes("编号: '游戏'"));
  assert.ok(源码.includes('store-save') === false);
  assert.ok(源码.includes('确保存档页'));
  assert.ok(源码.includes('挂载存档界面'));
  assert.ok(源码.includes("document.getElementById('pause-save-slots')"));
  assert.ok(源码.includes('pause-exit'));
  assert.ok(源码.includes('安装自动存档'));
  assert.ok(源码.includes("订阅语言变更"));
  assert.ok(源码.includes("this.工具页 === '游戏' && this.存档页?.移动焦点"));
  assert.ok(源码.includes('min-height: 44px'));
  assert.ok(源码.includes('outline: 3px solid #62e6e2'));
});

test('暂停菜单_页面里有继续地图离开三个入口且设置有官方主菜单项', () => {
  const 页面 = readFileSync(`${项目根}index.html`, 'utf8');
  assert.ok(页面.includes('pause-menu-settings'), '官方主菜单需保留设置入口');
  for (const id of ['pause-resume', 'pause-open-map', 'pause-logout', 'pause-progress']) {
    assert.ok(页面.includes(`id="${id}"`), `缺少入口 ${id}`);
  }
});

test('存档界面_所有操作按钮都带动作标记便于手柄确认', () => {
  const 源码 = readFileSync(`${项目根}client/ui/存档界面.ts`, 'utf8');
  for (const 动作 of ['存档', '读档', '删除', '确认删除', '取消删除']) {
    assert.ok(源码.includes(`'data-存档动作': '${动作}'`), `缺少动作 ${动作}`);
  }
  assert.ok(源码.includes('移动焦点'));
});

test('服务端恢复_合法存档发出 save:load 并带回执', () => {
  const 发出: Array<{ 动作: string; 参数?: Record<string, unknown> }> = [];
  (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld = {
    发送(动作: string, 参数?: Record<string, unknown>) { 发出.push({ 动作, 参数 }); }
  };
  assert.equal(请求服务端恢复('1'), true);
  assert.equal(发出.length, 1);
  assert.equal(发出[0].动作, 'save:load');
  assert.deepEqual(发出[0].参数, { 槽位: '1' });

  const 通知 = 解析恢复事件({ detail: { type: 'save:loaded', payload: { 恢复: ['位置', '现金', '武器', '收藏', '任务进度'], 降级: [], 越权: ['现金'], 现金: 48250 } } });
  assert.deepEqual(通知, { 种类: '成功', 回执: { 恢复: ['位置', '现金', '武器', '收藏', '任务进度'], 降级: [], 拒绝: ['现金'], 现金: 48250 } });
  delete (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld;
});

test('服务端恢复_降级要如实带出原因', () => {
  const 通知 = 解析恢复事件({ detail: { type: 'save:loaded', payload: { 恢复: ['位置', '现金'], 降级: ['载具不存在，退回步行'], 现金: 1 } } });
  assert.ok(通知 && 通知.种类 === '成功');
  if (通知?.种类 === '成功') assert.deepEqual(通知.回执.降级, ['载具不存在，退回步行']);
});

test('服务端恢复_被拒时给出具体原因文案', () => {
  const 通知 = 解析恢复事件({ detail: { code: 'SAVE_REJECTED', 原因: '现金越界' } });
  assert.deepEqual(通知, { 种类: '拒绝', 代码: '现金越界', 说明: '' });
  assert.equal(回收拒原因键('现金越界'), '存档.拒绝.现金越界');
  assert.equal(回收拒原因键('位置越界'), '存档.拒绝.位置越界');
  assert.equal(回收拒原因键('这个原因服务端没说'), '存档.拒绝.通用');
  assert.equal(解析恢复事件({ detail: { code: 'OTHER' } }), null);
  assert.equal(解析恢复事件(null), null);
});

test('服务端恢复_发送前先在本地挡住明显越界的存档', () => {
  assert.equal(校验可恢复(样例内容()), null);
  assert.equal(校验可恢复(样例内容({ 现金: -1 })), '现金越界');
  assert.equal(校验可恢复(样例内容({ 现金: 1_000_000_001 })), '现金越界');
  assert.equal(校验可恢复(样例内容({ 收藏: Array.from({ length: 501 }, (_, i) => `c${i}`) })), '收藏越界');
  assert.equal(校验可恢复(样例内容({ 物品栏: [{ 物品: 'pistol', 数量: 200_000 }] })), '物品数量越界');
  assert.equal(校验可恢复(样例内容({ 位置: { x: Number.NaN, y: 0, z: 0 } })), '缺少位置');
});

test('存档界面_三种回执都能翻成人话', () => {
  const 界面 = new 存档界面({ 存储: 建内存存储(), 世界: 造假世界(), 现在: () => 1 });
  const 成功 = 界面.回执文案({ 种类: '成功', 回执: { 恢复: ['位置', '现金'], 降级: [], 拒绝: [], 现金: 10 } }, '1');
  assert.ok(成功.includes('已恢复'));
  assert.ok(成功.includes('位置'));
  const 降级 = 界面.回执文案({ 种类: '成功', 回执: { 恢复: ['位置'], 降级: ['载具不存在，退回步行'], 拒绝: [], 现金: 10 } }, '1');
  assert.ok(降级.includes('降级'));
  assert.ok(降级.includes('载具不存在'));
  const 拒绝 = 界面.回执文案({ 种类: '拒绝', 代码: '现金越界' }, '1');
  assert.ok(拒绝.includes('现金超出允许范围'));
  const 未知 = 界面.回执文案({ 种类: '拒绝', 代码: 'SAVE_REJECTED' }, '1');
  assert.ok(未知.includes('服务端拒绝'));
});

test('原生任务存档_按快照缓存_缺失时保留上一份', () => {
  const 快照 = (self: unknown) => ({ detail: { type: 'world-snapshot', self } });
  记录原生任务存档({ 原生任务存档: { 版本: 1, 活动任务: 'a', 任务: {}, 已错过: [] } });
  assert.equal(取缓存原生任务存档()?.活动任务, 'a');
  记录原生任务存档({ position: { x: 1, z: 2 } });
  assert.equal(取缓存原生任务存档()?.活动任务, 'a', '没带字段的快照不应清空缓存');
  记录原生任务存档({ 原生任务存档: { 版本: 1, 活动任务: 'b', 任务: {}, 已错过: ['x'] } });
  assert.equal(取缓存原生任务存档()?.活动任务, 'b');
  assert.deepEqual((取缓存原生任务存档() as { 已错过: string[] }).已错过, ['x']);
  const 副本 = 取缓存原生任务存档() as { 活动任务: string };
  副本.活动任务 = '篡改';
  assert.equal(取缓存原生任务存档()?.活动任务, 'b', '取出的应是副本');
  void 快照;
});

test('存档内容_本地存档带本地权威标记_联机保存只送非经济字段', () => {
  记录原生任务存档({ 原生任务存档: { 版本: 1, 活动任务: 'welcome-vice-city', 任务: {}, 已错过: [] } });
  const 世界 = 造假世界();
  世界.状态.x = 3;
  世界.状态.z = 4;
  世界.状态.现金 = 999;
  世界.状态.任务 = [{ id: 'm1', 状态: '进行中', 步骤: 1 }];
  const 内容 = 采集状态(世界);
  assert.ok(内容);
  if (!内容) return;
  assert.equal((内容.原生任务存档 as { 活动任务: string }).活动任务, 'welcome-vice-city');
  const 存储 = 建内存存储();
  写档(存储, '1', 内容);
  const 读 = 读档(存储, '1');
  assert.equal(读.成功, true);
  if (!读.成功) return;
  assert.equal(读.存档.权威, '本地');
  const 发出: Array<{ 动作: string; 参数: Record<string, unknown> }> = [];
  (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld = { 发送(动作: string, 参数?: Record<string, unknown>) { 发出.push({ 动作, 参数: 参数 ?? {} }); } };
  assert.equal(请求服务端保存('1', 世界), true);
  assert.equal(发出[0].动作, 'save:save');
  assert.equal(发出[0].参数.槽位, '1');
  assert.equal(发出[0].参数.现金, undefined);
  assert.equal(发出[0].参数.银行, undefined);
  assert.equal(发出[0].参数.武器, undefined);
  assert.equal(发出[0].参数.物品栏, undefined);
  assert.equal(发出[0].参数.收藏, undefined);
  assert.deepEqual(发出[0].参数.任务进度, [{ id: 'm1', 状态: '进行中', 步骤: 1 }]);
  delete (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld;
});

test('拒绝回执_优先显示服务端给的整句说明', () => {
  const 通知 = 解析恢复事件({ detail: { code: 'SAVE_REJECTED', 原因: '现金越界', 说明: '存档现金超出允许范围' } });
  assert.ok(通知 && 通知.种类 === '拒绝');
  if (通知?.种类 === '拒绝') assert.equal(通知.说明, '存档现金超出允许范围');
});
