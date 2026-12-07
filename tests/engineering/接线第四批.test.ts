import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 建每帧画质, 应用画质预算, 建树木风速源, 建画质控制器 } from '../../client/world/js/画质接线.js';
import { 规范化玩家设置 } from '../../shared/domain/存档.js';
import { 成就领域, 空成就状态, 取成就定义, 序列化成就 } from '../../shared/domain/成就领域.js';
import { 完成度领域, 空完成度输入 } from '../../shared/domain/完成度领域.js';
import { 室内场所表 } from '../../shared/domain/室内场所.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 成就面板 } from '../../client/ui/成就面板.js';
import { 发放成就奖励, 建成就发放接口 } from '../../client/gameplay/世界客户端.js';
import {
  采集状态, 恢复状态, 应用探索存档, 取探索表, 登记探索, 成就实例, 完成度实例,
  type 存档世界
} from '../../client/gameplay/存档.js';
import { 世界房间 } from '../../server/world/世界房间.js';
import type { 存档内容 } from '../../shared/domain/存档.js';

const 读 = (相对: string) => readFileSync(new URL(`../../${相对}`, import.meta.url), 'utf8');

function 假世界(状态 = { 现金: 0, 任务: [] as unknown[], 物品: [] as unknown[], 收藏: [] as string[], 载具: '', x: 0, y: 0, z: 0, 朝向: 0 }) {
  return {
    状态,
    取角色: () => 'lucia',
    取位置: () => ({ x: 状态.x, y: 状态.y, z: 状态.z, 朝向: 状态.朝向 }),
    移动到: (位置: { x: number; y: number; z: number }, 朝向: number) => { 状态.x = 位置.x; 状态.y = 位置.y; 状态.z = 位置.z; 状态.朝向 = 朝向; return true; },
    取现金: () => 状态.现金,
    设现金: (值: number) => { 状态.现金 = 值; return true; },
    取银行: () => 0,
    取武器: () => ({}),
    取当前武器: () => '',
    取任务进度: () => 状态.任务 as never,
    设任务进度: (项: unknown[]) => { 状态.任务 = 项; return true; },
    取物品栏: () => 状态.物品 as never,
    设物品栏: (项: unknown[]) => { 状态.物品 = 项; return true; },
    取收藏: () => 状态.收藏,
    设收藏: (项: string[]) => { 状态.收藏 = 项; return true; },
    取载具: () => 状态.载具,
    设载具: (编号: string) => { 状态.载具 = 编号; return true; },
    取游玩秒数: () => 10,
    取游戏时间分钟: () => 600,
    取进度: () => 5,
    取地名: () => '海滨'
  } as unknown as 存档世界 & { 状态: typeof 状态 };
}

const 旧档: 存档内容 = {
  角色: 'lucia', 位置: { x: 1, y: 0, z: 2 }, 朝向: 0, 现金: 100, 银行: 0,
  武器: {}, 当前武器: '', 任务进度: [], 原生任务存档: null, 物品栏: [], 收藏: [], 载具: '',
  游玩秒数: 1, 游戏时间分钟: 0, 进度: 0, 地名: ''
};

test('画质_每帧记录帧并写回渲染缩放', () => {
  const 计数 = { 记录: 0, 毫秒: [] as number[] };
  const 写入: number[] = [];
  const 控制器 = {
    记录帧(毫秒: number) { 计数.记录 += 1; 计数.毫秒.push(毫秒); },
    推进渲染缩放: () => 0.9
  };
  const 帧 = 建每帧画质(控制器, { 写渲染缩放: (值: number) => 写入.push(值) });
  const 缩放 = 帧.每帧(0.016, 16.7);
  assert.equal(计数.记录, 1);
  assert.deepEqual(计数.毫秒, [16.7]);
  assert.deepEqual(写入, [0.9]);
  assert.equal(缩放, 0.9);
});

test('画质_缩放写回去抖并按用户缩放叠加', () => {
  const 写入: number[] = [];
  let 当前 = 0.8;
  const 控制器 = { 记录帧() {}, 推进渲染缩放: () => 当前 };
  const 帧 = 建每帧画质(控制器, { 取用户缩放: () => 0.75, 写渲染缩放: (值: number) => 写入.push(值) });
  帧.每帧(0.016, 16);
  当前 = 0.801;
  帧.每帧(0.016, 16);
  assert.equal(写入.length, 1);
  assert.ok(Math.abs(写入[0] - 0.6) < 1e-9);
  当前 = 0.9;
  帧.每帧(0.016, 16);
  assert.equal(写入.length, 2);
  assert.ok(Math.abs(写入[1] - 0.675) < 1e-9);
  assert.ok(Math.abs((帧.已写缩放() as number) - 0.675) < 1e-9);
});

test('画质_剔除预算按档位下发', () => {
  const 预算: Array<{ 档位: string; 视距米: number }> = [];
  const 档位 = 应用画质预算({ 档位: 'low', 视距米: 620 }, { 设置剔除预算: (值: { 档位: string; 视距米: number }) => 预算.push(值) });
  assert.equal(档位, 'low');
  assert.deepEqual(预算, [{ 档位: 'low', 视距米: 620 }]);
});

test('画质_后处理预算与树阵画质按档位下发', () => {
  const 后处理: Array<[string, number]> = [];
  const 树阵: string[] = [];
  应用画质预算({ 档位: 'medium', 视距米: 820 }, {
    设置后处理预算: (档位: string, 级别: number) => 后处理.push([档位, 级别]),
    设置树阵画质: (档位: string) => 树阵.push(档位)
  });
  assert.deepEqual(后处理, [['medium', 0]]);
  assert.deepEqual(树阵, ['medium']);
});

test('画质_性能诊断字段完备且只读', () => {
  const { 诊断 } = 建画质控制器({ 初始档位: 'high' });
  assert.ok(诊断);
  const 目标 = (globalThis as { __GTA6性能诊断?: Record<string, unknown> }).__GTA6性能诊断;
  assert.ok(目标);
  for (const 字段 of ['平均帧时间', 'p95帧时间', '当前档位', '当前降载级别', '自适应触发次数', '渲染缩放', '当前渲染缩放', '帧预算', '子系统配额', '后处理', '降档阈值帧率', '升档阈值帧率']) {
    assert.ok(Object.hasOwn(目标 as object, 字段), 字段);
  }
  assert.equal((目标 as { 当前档位: string }).当前档位, 'high');
  assert.ok(Object.isFrozen(目标));
  assert.throws(() => { (目标 as Record<string, unknown>).当前档位 = 'low'; }, TypeError);
});

test('画质_树木风速源返回有限数', () => {
  assert.equal(建树木风速源(() => ({ 风速: 7.5 }))(), 7.5);
  const 回退 = 建树木风速源(() => ({}))();
  assert.ok(Number.isFinite(回退) && 回退 > 0);
  assert.ok(Number.isFinite(建树木风速源(undefined)()));
});

test('设置_画质三项开关进存档白名单', () => {
  const 设置 = 规范化玩家设置({ 画质: { 开关: { 阴影: true, 云: false, 粒子: false, 植被: false } } });
  assert.ok(设置?.画质?.开关);
  assert.equal(设置?.画质?.开关?.云, false);
  assert.equal(设置?.画质?.开关?.粒子, false);
  assert.equal(设置?.画质?.开关?.植被, false);
  const 归一 = 规范化玩家设置({ 画质: { 自适应: false, 缩放比例: 0.75 } });
  assert.equal(归一?.画质?.自适应, false);
  assert.equal(归一?.画质?.缩放比例, 0.75);
});

test('成就_事件推进解锁且领取一次性', () => {
  const 领域 = new 成就领域();
  for (let 次数 = 0; 次数 < 10; 次数 += 1) 领域.推进({ type: 'combat:hit', payload: {} });
  const 快照 = 领域.快照();
  assert.ok(快照.已解锁.includes('战斗-初试身手'));
  const 首次 = 领域.领取('战斗-初试身手');
  assert.equal(首次.ok, true);
  assert.equal(首次.奖励?.现金, 取成就定义('战斗-初试身手')?.奖励.现金);
  const 二次 = 领域.领取('战斗-初试身手');
  assert.equal(二次.ok, false);
  assert.equal(二次.拒绝, '已领取');
});

test('完成度_存档往返', () => {
  const 领域 = new 完成度领域();
  领域.记录获得('室内探索', '完成度.室内探索', 1234);
  const 快照 = 领域.快照({ ...空完成度输入, 任务完成: 8, 挑战完成: 22, 收藏: 14, 随机事件: 15, 成就: 69, 室内: 57, 载具: 7, 地名: 7 });
  assert.equal(快照.百分比, 100);
  const 领取 = 领域.领取里程碑(快照.总比例, 25);
  assert.equal(领取.ok, true);
  const 存档 = 领域.存档();
  const 恢复后 = new 完成度领域();
  恢复后.恢复(存档);
  assert.deepEqual(恢复后.存档(), 存档);
});

test('成就面板_领取真发钱且只发一次', () => {
  const 窗口 = globalThis as unknown as { __leonidaSelfCash?: number };
  窗口.__leonidaSelfCash = 1000;
  const 状态 = 空成就状态();
  状态.已解锁.push('战斗-初试身手');
  const 发放记录: number[] = [];
  const 面板 = new 成就面板({ 领取处理: (_id: string, 奖励: { 现金: number }) => { 发放记录.push(奖励.现金); 发放成就奖励(奖励 as never, 建成就发放接口()); } });
  面板.设置(状态);
  assert.equal(面板.领取('战斗-初试身手'), true);
  assert.equal(窗口.__leonidaSelfCash, 1800);
  assert.equal(面板.领取('战斗-初试身手'), false);
  assert.equal(窗口.__leonidaSelfCash, 1800);
  assert.deepEqual(发放记录, [800]);
  窗口.__leonidaSelfCash = undefined;
});

test('存档_旧档缺新字段不崩', () => {
  const 世界 = 假世界();
  assert.doesNotThrow(() => 恢复状态(旧档, 世界));
  const 报告 = 恢复状态(旧档, 世界);
  assert.deepEqual(报告.未恢复.map(项 => 项.字段), []);
});

test('存档_成就与探索字段往返', () => {
  登记探索('地名', 'haibin');
  登记探索('载具', '跑车');
  登记探索('室内', Object.keys(室内场所表)[0]);
  成就实例.设置({ 进度: {}, 去重: {}, 已解锁: ['战斗-初试身手'], 已领取: [] });
  完成度实例.记录获得('收藏', '完成度.收藏', 99);
  const 世界 = 假世界();
  const 内容 = 采集状态(世界);
  assert.ok(内容);
  应用探索存档({ 室内探索: [], 载具收集: [], 地名探索: [] });
  成就实例.设置(空成就状态());
  完成度实例.恢复(null);
  assert.equal(取探索表().地名探索.length, 0);
  恢复状态(内容!, 世界);
  const 恢复后 = 取探索表();
  assert.deepEqual(恢复后.地名探索, ['haibin']);
  assert.deepEqual(恢复后.载具收集, ['跑车']);
  assert.equal(恢复后.室内探索.length, 1);
  assert.ok(成就实例.快照().已解锁.includes('战斗-初试身手'));
  assert.ok(完成度实例.存档().最近获得.length >= 1);
});

test('世界房间_权威存档同步成就与探索且过滤非法编号', () => {
  const 房间 = new 世界房间('测试房', () => 1_700_000_000_000);
  房间.加入('a', '甲', null);
  const 状态 = 空成就状态();
  状态.已解锁.push('战斗-初试身手');
  const 室内编号 = Object.keys(室内场所表)[0];
  const 保存 = 房间.保存玩家进度('a', {
    槽位: '1',
    游玩秒数: 5,
    地名: '海滨',
    成就: 序列化成就(状态),
    室内探索: [室内编号, '不存在的室内'],
    载具收集: ['跑车', '飞机'],
    地名探索: ['haibin', '不存在的目的地']
  });
  assert.equal(保存.ok, true);
  const 存档 = 房间.存档('a') as unknown as Record<string, unknown>;
  assert.deepEqual(存档.室内探索, [室内编号]);
  assert.deepEqual(存档.载具收集, ['跑车']);
  assert.deepEqual(存档.地名探索, ['haibin']);
  assert.ok(存档.成就);
});

test('世界房间_成就领取发放现金且一次性', () => {
  const 房间 = new 世界房间('领取房', () => 1_700_000_000_000);
  房间.加入('a', '甲', null);
  const 状态 = 空成就状态();
  状态.已解锁.push('战斗-初试身手');
  状态.已领取.push('战斗-初试身手');
  房间.保存玩家进度('a', { 槽位: '1', 成就: 序列化成就({ ...状态, 已领取: [] }) });
  const 前 = Number((房间.存档('a') as unknown as Record<string, unknown>).cash);
  assert.equal(房间.动作('a', 'achievement:claim', '战斗-初试身手'), true);
  const 后 = Number((房间.存档('a') as unknown as Record<string, unknown>).cash);
  assert.equal(后, 前 + 800);
  assert.equal(房间.动作('a', 'achievement:claim', '战斗-初试身手'), false);
  assert.equal(Number((房间.存档('a') as unknown as Record<string, unknown>).cash), 后);
});

test('世界房间_旧权威存档缺字段按空处理', () => {
  const 房间 = new 世界房间('旧档房', () => 1_700_000_000_000);
  房间.加入('a', '甲', null);
  const 结果 = 房间.恢复权威存档('a', { 槽位: '1' }, 初始玩家存档());
  assert.equal(结果.ok, true);
  const 存档 = 房间.存档('a') as unknown as Record<string, unknown>;
  assert.equal(存档.成就, undefined);
  assert.equal(存档.室内探索, undefined);
});

test('世界房间_权威存档跨房间恢复成就', () => {
  const 源房 = new 世界房间('源房', () => 1_700_000_000_000);
  源房.加入('a', '甲', null);
  const 状态 = 空成就状态();
  状态.已解锁.push('战斗-初试身手');
  源房.保存玩家进度('a', { 槽位: '1', 成就: 序列化成就(状态), 地名探索: ['haibin'] });
  const 源档 = 源房.存档('a') as unknown as Record<string, unknown>;

  const 目标房 = new 世界房间('目标房', () => 1_700_000_000_000);
  目标房.加入('a', '甲', null);
  const 结果 = 目标房.恢复权威存档('a', { 槽位: '1' }, 源档 as never);
  assert.equal(结果.ok, true);
  const 存档 = 目标房.存档('a') as unknown as Record<string, unknown>;
  assert.ok(存档.成就);
  assert.deepEqual(存档.地名探索, ['haibin']);
});

test('接线_主入口与设置面板已接', () => {
  const 主入口 = 读('client/world/js/主入口.js');
  assert.ok(主入口.includes('画质帧?.每帧('));
  assert.ok(主入口.includes('建画质控制器('));
  assert.ok(主入口.includes('应用画质预算(预设, 画质预算依赖)'));
  assert.ok(主入口.includes('设置树木风速源(建树木风速源('));
  assert.ok(主入口.includes("登记探索('地名'"));
  const 设置 = 读('client/ui/设置与引导.ts');
  assert.ok(设置.includes('应用画质细项({ 自适应:'));
  assert.ok(设置.includes('分辨率缩放选项'));
  assert.ok(设置.includes('画质细项文案键.植被'));
  const 玩法 = 读('client/world/js/玩法交互.js');
  assert.ok(玩法.includes('new 成就面板('));
  assert.ok(玩法.includes('new 成就角标('));
});
