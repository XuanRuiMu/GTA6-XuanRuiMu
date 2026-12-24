import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 原生任务表 } from '../../shared/domain/任务数据.js';
import { 玩法定义表 } from '../../shared/domain/玩法领域.js';
import { 驱动任务, 解析步骤序号, 归类卡住原因, 自动原型集合, 步骤锚点, 玩法场地, 匹配抢劫门店 } from '../../scripts/任务通关驱动器.js';

const 玩家编号 = '通关';

function 建房() {
  const 现在 = { 值: 4_000_000 };
  const 房间 = new 世界房间('驱动器测试房', () => 现在.值, () => 0.5, () => {});
  const 玩家 = 房间.加入(玩家编号, '测试者', { cash: 1_000_000, bank: 1_000_000, weapons: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 12, reserve: 240 } }, currentWeapon: 'pistol' });
  const 前置存档 = (排除: string) => {
    const 任务: Record<string, Record<string, unknown>> = {};
    for (const 定义 of 原生任务表) {
      if (定义.id === 排除) continue;
      任务[定义.id] = { 状态: '已完成', 步骤: 定义.步骤.length, 检查点: 定义.步骤.length, 步骤开始: 现在.值, 任务开始: 现在.值, 失败次数: 0, 死亡次数: 0, 失败原因: null, 已领奖: false, 跳过次数: 0 };
    }
    return { 版本: 1, 活动任务: null, 任务, 已错过: [] };
  };
  return { 现在, 房间, 玩家, 前置存档 };
}

function 卸枪(玩家: { weapons: Record<string, unknown>; weapon: string }) {
  delete 玩家.weapons.pistol;
  玩家.weapon = 'fists';
}

function 取任务(id: string) {
  return 原生任务表.find(定义 => 定义.id === id)!;
}

test('驱动器_解析步骤序号只认标准键', () => {
  assert.equal(解析步骤序号('任务.原生.prologue.步骤.3'), 3);
  assert.equal(解析步骤序号('任务.原生.prologue.步骤.12'), 12);
  assert.equal(解析步骤序号('任务.原生.prologue.选项.1.2'), null);
  assert.equal(解析步骤序号(''), null);
  assert.equal(解析步骤序号(null), null);
});

test('驱动器_归类卡住原因区分缺锚点与需人工', () => {
  assert.equal(归类卡住原因({ 有锚点: false, 原型: '到达', 动作拒绝: false, 有载具: true, 判定: '无变化' }), '缺锚点');
  assert.equal(归类卡住原因({ 有锚点: true, 原型: '进入载具', 动作拒绝: true, 有载具: false, 判定: '无变化' }), '缺载具');
  assert.equal(归类卡住原因({ 有锚点: true, 原型: '抢劫', 动作拒绝: false, 有载具: true, 判定: '未达成' }), '需人工');
  assert.equal(归类卡住原因({ 有锚点: true, 原型: '到达', 动作拒绝: true, 有载具: true, 判定: '未达成' }), '服务端拒绝');
  assert.equal(归类卡住原因({ 有锚点: true, 原型: '到达', 动作拒绝: false, 有载具: true, 判定: '未达成' }), '条件不满足');
});

test('驱动器_自动原型集合包含常见原型且不含抢劫', () => {
  assert.equal(自动原型集合.has('到达'), true);
  assert.equal(自动原型集合.has('清场'), true);
  assert.equal(自动原型集合.has('抢劫' as never), false);
  assert.equal(自动原型集合.has('抢劫'), false);
});

test('驱动器_步骤锚点对已绑定步骤给坐标', () => {
  const 锚点 = 步骤锚点('prologue', 1);
  assert.ok(锚点);
  assert.ok(Number.isFinite(锚点!.x) && Number.isFinite(锚点!.z));
  assert.equal(步骤锚点('不存在的任务', 1), null);
});

test('驱动器_玩法场地按锚点选最近的一个', () => {
  const 对赌 = 玩法定义表.台球.场地.find((场地) => 场地.id === '台球-对赌-2')!;
  const 单人 = 玩法定义表.台球.场地.find((场地) => 场地.id === '台球-单人-1')!;
  const 近 = 玩法场地('台球', { x: 对赌.x, z: 对赌.z });
  const 远 = 玩法场地('台球', { x: 单人.x, z: 单人.z });
  assert.ok(近 && 远);
  assert.equal(近!.id, '台球-对赌-2');
  assert.equal(近!.距离, 0);
  assert.equal(远!.id, '台球-单人-1');
  assert.equal(远!.距离, 0);
  assert.equal(玩法场地('不存在的玩法', null), null);
});

test('驱动器_过场与到达能自动推进到下一步', () => {
  const { 房间, 玩家, 现在, 前置存档 } = 建房();
  
  const 任务 = 取任务('sunset');
  玩家.原生任务存档 = 前置存档(任务.id);
  const 记录 = 驱动任务(房间, 任务, { 现在, 每步尝试次数: 1 });
  assert.ok(记录.完成步骤 >= 1, `一条都没推过：${记录.明细}`);
  assert.equal(记录.步骤[0]?.达成, true);
});

test('驱动器_卡住时停在具体步骤并给出原因', () => {
  const { 房间, 玩家, 现在, 前置存档 } = 建房();
  卸枪(玩家);
  const 任务 = 取任务('ambulanceChaser');
  玩家.原生任务存档 = 前置存档(任务.id);
  const 记录 = 驱动任务(房间, 任务, { 现在, 每步推进秒: 1.0, 每步尝试次数: 1 });
  assert.equal(记录.状态, '卡住');
  assert.equal(记录.卡在原型, '追击');
  assert.ok(记录.原因);
  assert.equal(记录.步骤.at(-1)?.达成, false);
});

test('驱动器_放弃后任务状态干净且能重新接取', () => {
  const { 房间, 玩家, 现在, 前置存档 } = 建房();
  卸枪(玩家);
  const 任务 = 取任务('ambulanceChaser');
  玩家.原生任务存档 = 前置存档(任务.id);
  驱动任务(房间, 任务, { 现在, 每步尝试次数: 1 });
  assert.equal(房间.快照(玩家编号).objectives?.length ?? 0, 0);
  assert.equal(Number(玩家.missionProgress[任务.id] ?? 0), 0);
  assert.equal(房间.动作(玩家编号, 'mission:accept', 任务.id), true);
});

test('驱动器_完成后奖励只发一次', () => {
  const { 房间, 玩家, 现在, 前置存档 } = 建房();
  
  const 任务 = 取任务('prologue');
  玩家.原生任务存档 = 前置存档(任务.id);
  const 现金前 = 玩家.cash;
  驱动任务(房间, 任务, { 现在, 每步尝试次数: 2 });
  const 现金后 = 玩家.cash;
  房间.动作(玩家编号, 'mission:accept', 任务.id);
  驱动任务(房间, 任务, { 现在, 每步尝试次数: 2 });
  assert.equal(玩家.cash, 现金后, `现金从 ${现金前} 变成 ${现金后} 后又变了`);
  assert.equal(玩家.missionProgress[任务.id], 2);
});

test('驱动器_清场步骤要么打完要么给出原因', () => {
  const { 房间, 玩家, 现在, 前置存档 } = 建房();
  
  const 任务 = 取任务('swamped');
  玩家.原生任务存档 = 前置存档(任务.id);
  const 记录 = 驱动任务(房间, 任务, { 现在, 每步尝试次数: 1 });
  assert.ok(记录.状态 === '通关' || Boolean(记录.原因), '卡住必须给原因');
});

test('驱动器_送达步骤在物品到手后能完成', () => {
  const { 房间, 玩家, 现在, 前置存档 } = 建房();
  
  const 任务 = 取任务('heavyLifting');
  玩家.原生任务存档 = 前置存档(任务.id);
  const 记录 = 驱动任务(房间, 任务, { 现在, 每步尝试次数: 2 });
  const 送达步骤 = 记录.步骤.find(步 => 步.原型 === '送达');
  assert.ok(送达步骤, '没走到送达步骤');
  assert.equal(送达步骤!.达成, true, `送达没达成：${送达步骤!.明细}`);
});

test('驱动器_同一条任务的已拾取物品跨步骤保留', () => {
  const { 房间, 玩家, 现在, 前置存档 } = 建房();
  
  const 任务 = 取任务('heavyLifting');
  玩家.原生任务存档 = 前置存档(任务.id);
  const 记录 = 驱动任务(房间, 任务, { 现在, 每步尝试次数: 2 });
  assert.ok(记录.步骤.filter(步 => 步.达成).length >= 2);
});

test('驱动器_报告统计口径自洽', () => {
  const { 房间, 玩家, 现在, 前置存档 } = 建房();
  
  const 任务 = 取任务('prologue');
  玩家.原生任务存档 = 前置存档(任务.id);
  const 记录 = 驱动任务(房间, 任务, { 现在, 每步尝试次数: 2 });
  assert.equal(记录.步骤数, 任务.步骤.length);
  assert.ok(记录.完成步骤 <= 记录.步骤数);
  assert.equal(记录.步骤.every(步 => 步.达成) , 记录.状态 === '通关');
});

test('驱动器_追击摧毁靠打掉目标载具推进', () => {
  const { 房间, 玩家, 现在, 前置存档 } = 建房();
  const 任务 = 取任务('ambulanceChaser');
  玩家.原生任务存档 = 前置存档(任务.id);
  const 记录 = 驱动任务(房间, 任务, { 现在, 每步尝试次数: 2 });
  const 追击步骤 = 记录.步骤.find(步 => 步.原型 === '追击');
  assert.ok(追击步骤, '没走到追击步骤');
  assert.equal(追击步骤!.达成, true, `追击没达成：${追击步骤!.明细}`);
});

test('驱动器_车间里有摩托车可开', () => {
  const { 房间 } = 建房();
  const 载具表 = (房间 as unknown as { 车辆: Map<string, { variant: string }> }).车辆;
  assert.ok([...载具表.values()].some(载具 => 载具.variant === 'race'), '没有摩托车型');
});

test('驱动器_抢劫目标按锚点与文案落到真实门店', () => {
  const { 房间 } = 建房();
  assert.equal(房间.任务门店('theCartelHeist', 4), 'DaJinKu');
  assert.equal(房间.任务门店('breakfastRun', 3), 'CanTing01');
  assert.equal(房间.任务门店('breakfastRun', 4), 'JiuLeiDian01');
  assert.equal(房间.任务门店('breakfastRun', 5), 'ErShouDian01');
  assert.equal(房间.任务门店('breakfastRun', 6), 'JiaYouZhan01');
  assert.equal(房间.任务门店('cleanUpAfterDonnie', 1), null);
});

test('驱动器_门店文案匹配认得各种业态', () => {
  assert.equal(匹配抢劫门店("Sinfrontera National Bank 金库")?.id, 'DaJinKu');
  assert.equal(匹配抢劫门店('小银行柜台')?.id, 'XiaoYinHang');
  assert.equal(匹配抢劫门店("Hank's Waffles 餐厅")?.id, 'CanTing01');
  assert.equal(匹配抢劫门店('路口的酒类店')?.id, 'JiuLeiDian01');
  assert.equal(匹配抢劫门店('街区二手店')?.id, 'ErShouDian01');
  assert.equal(匹配抢劫门店('加油站的便利店')?.id, 'BianLiDian');
  assert.equal(匹配抢劫门店('加油站')?.id, 'JiaYouZhan01');
  assert.equal(匹配抢劫门店('海边的停车场'), null);
});

test('驱动器_金库抢劫要推完保险箱才记赃物里程碑', () => {
  const { 房间, 玩家, 现在, 前置存档 } = 建房();
  const 任务 = 取任务('theCartelHeist');
  玩家.原生任务存档 = 前置存档(任务.id);
  const 记录 = 驱动任务(房间, 任务, { 现在, 每步尝试次数: 2 });
  const 抢劫步骤 = 记录.步骤.find(步 => 步.原型 === '抢劫');
  assert.ok(抢劫步骤, '没走到抢劫步骤');
  assert.equal(抢劫步骤!.达成, true, `抢劫没达成：${抢劫步骤!.明细}`);
});
