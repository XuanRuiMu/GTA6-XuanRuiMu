import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  建动作编排, 建抓取链, 动作编排执行器, 编排目录表, 编排当前阶段, 编排账本参数,
  推摔参数, 投掷参数, 方向单位向量, 推摔位移, 投掷位移,
  抓取链顺序, 抓取链投掷顺序,
  type 动作编排, type 编排动作名
} from '../../shared/domain/动作编排.js';
import { 状态表, 命中帧可复核, 取片段时长毫秒, 片段时长毫秒表 } from '../../shared/domain/动画过渡.js';
import { 程序化动作定义 } from '../../client/world/js/程序化动作.js';
import { 轻击段表, 重击定义, 近战基础表, 倒地参数, 体力输出系数, 体力输出参数 } from '../../shared/domain/近战领域.js';
import type { 动作编排阶段 } from '../../shared/protocol/消息协议.js';
import { 编排覆盖优先 } from '../../shared/domain/战斗姿态.js';
import { 结算情景, 情景反馈类别 } from '../../shared/domain/情景交互领域.js';

const 编排id = '编排-1';

function 建(动作: 编排动作名, 覆盖: Partial<Parameters<typeof 建动作编排>[0]> = {}): 动作编排 {
  const 结果 = 建动作编排({ 编排id, 动作, 发起者: '甲', 目标: '乙', ...覆盖 });
  assert.ok('编排' in 结果, '建编排失败 ' + JSON.stringify(结果));
  return 结果.编排;
}

test('编排目录_每个动作都有前摇命中帧收招三段或明确的无命中帧', () => {
  for (const 名 of Object.keys(编排目录表) as 编排动作名[]) {
    const 编排 = 建(名);
    assert.ok(编排.阶段.length >= 2, 名);
    assert.equal(编排.阶段[0]?.名, '前摇', 名);
    assert.ok(编排.总毫秒 > 0, 名);
    assert.ok(编排.输入锁毫秒 > 0, 名);
    assert.ok(编排.动画状态.length > 0, 名);
    assert.ok(状态表[编排.动画状态], 名 + ' 动画状态未登记');
    assert.equal(编排.前摇毫秒 + 编排.收招毫秒, 编排.总毫秒, 名 + ' 前摇与收招必须拼满总时长');
  }
});

test('编排阶段_轻击与重击都是前摇命中帧收招三段', () => {
  for (const 动作 of ['轻击', '重击'] as const) {
    const 编排 = 建(动作);
    assert.deepEqual(编排.阶段.map(项 => 项.名), ['前摇', '命中帧', '收招'], 动作);
    assert.equal(编排.命中帧毫秒, 编排.阶段[1]?.在偏移毫秒, 动作);
  }
  assert.deepEqual(建('格挡').阶段.map(项 => 项.名), ['前摇', '收招']);
  assert.equal(建('格挡').命中帧毫秒, null);
});

test('编排命中帧_全部由动画事件帧推导并可从事件帧反推复核', () => {
  for (const 名 of Object.keys(编排目录表) as 编排动作名[]) {
    const 编排 = 建(名);
    const 状态 = 状态表[编排.动画状态];
    const 比例 = 状态.事件帧.命中;
    if (比例 === null) {
      assert.equal(编排.命中帧毫秒, null, 名 + ' 无命中事件帧时不得编造命中帧');
      continue;
    }
    const 片段毫秒 = 取片段时长毫秒(状态.片段);
    assert.ok(片段毫秒 !== null, 名 + ' 片段时长缺失');
    assert.equal(编排.命中帧毫秒, Math.round(比例 * (片段毫秒 ?? 0)), 名 + ' 命中帧必须等于事件帧乘片段时长');
    assert.equal(命中帧可复核(编排.动画状态, 编排.命中帧毫秒 ?? 0), true, 名 + ' 命中帧必须能反推到动画事件帧');
    assert.equal(编排.前摇毫秒, 编排.命中帧毫秒, 名 + ' 前摇必须紧接命中帧');
  }
});

test('编排命中帧_轻击三段各自按自己片段的事件帧推导', () => {
  const 期望 = [[1, '近战左勾'], [2, '近战右勾'], [3, '近战踢']] as const;
  for (const [段, 状态名] of 期望) {
    const 编排 = 建('轻击', { 段 });
    const 状态 = 状态表[状态名];
    const 片段毫秒 = 取片段时长毫秒(状态.片段) ?? 0;
    assert.equal(编排.动画状态, 状态名);
    assert.equal(编排.命中帧毫秒, Math.round((状态.事件帧.命中 ?? 0) * 片段毫秒), 段 + ' 段命中帧');
    assert.equal(命中帧可复核(状态名, 编排.命中帧毫秒 ?? 0), true);
  }
  assert.equal(建('轻击', { 段: 1 }).命中帧毫秒, 189);
  assert.equal(建('轻击', { 段: 3 }).命中帧毫秒, 275);
  assert.equal(建('重击').命中帧毫秒, 275);
});

test('编排时序_命中帧不再等于出招毫秒_收招补足冷却总时长', () => {
  const 轻 = 建('轻击');
  assert.equal(轻.命中帧毫秒, 189);
  assert.notEqual(轻.命中帧毫秒, 近战基础表.轻击.出招毫秒, '命中帧必须来自动画事件帧而不是出招毫秒');
  assert.equal(轻.前摇毫秒, 轻.命中帧毫秒);
  assert.equal(轻.前摇毫秒 + 轻.收招毫秒, 近战基础表.轻击.冷却毫秒);
  assert.equal(轻.出招预算毫秒, 近战基础表.轻击.出招毫秒);
  const 重 = 建('重击');
  assert.equal(重.命中帧毫秒, 275);
  assert.notEqual(重.命中帧毫秒, 近战基础表.重击.出招毫秒);
  assert.equal(重.前摇毫秒 + 重.收招毫秒, 近战基础表.重击.冷却毫秒);
  assert.equal(重.出招预算毫秒, 近战基础表.重击.出招毫秒);
});

test('片段时长_领域表与程序化片段时长逐项一致', () => {
  const 程序化 = 程序化动作定义 as unknown as Record<string, { 时长: number } | undefined>;
  for (const [片段, 毫秒] of Object.entries(片段时长毫秒表)) {
    const 定义 = 程序化[片段];
    assert.ok(定义, 片段 + ' 程序化片段缺失');
    assert.equal(毫秒, Math.round((定义?.时长 ?? 0) * 1000), 片段 + ' 领域时长与程序化时长不一致');
  }
});

test('编排阶段名_与协议枚举逐字一致', () => {
  const 协议阶段: readonly 动作编排阶段[] = ['前摇', '命中帧', '收招'];
  for (const 编排 of [建('轻击'), 建('格挡')]) {
    for (const 阶段 of 编排.阶段) assert.ok(协议阶段.includes(阶段.名), 阶段.名);
  }
});

test('编排阶段_命中帧之前不得报收招完成_命中帧时刻必须报命中帧', () => {
  for (const 动作 of ['轻击', '重击', '推摔', '投掷', '追打'] as const) {
    const 编排 = 建(动作);
    const 命中 = 编排.命中帧毫秒 ?? 0;
    assert.ok(命中 > 0, 动作);
    for (let t = 0; t < 命中; t += 7) {
      const 当前 = 编排当前阶段(编排, t);
      assert.equal(当前.阶段, '前摇', 动作 + ' t=' + t);
      assert.ok(当前.进度 < 1, 动作 + ' t=' + t + ' 前摇不得报完成');
    }
    assert.equal(编排当前阶段(编排, 命中).阶段, '命中帧', 动作);
    assert.equal(编排当前阶段(编排, 命中 + 1).阶段, '收招', 动作);
    assert.equal(编排当前阶段(编排, 编排.总毫秒).进度, 1, 动作);
  }
});

test('编排阶段_无命中事件的动作在前摇后直接进收招', () => {
  const 编排 = 建('格挡');
  assert.equal(编排.命中帧毫秒, null);
  assert.equal(编排当前阶段(编排, 编排.前摇毫秒 - 1).阶段, '前摇');
  assert.equal(编排当前阶段(编排, 编排.前摇毫秒).阶段, '收招');
});

test('编排目录_拽司机播被拽出且抢车坐入在编排结束提交', () => {
  const 拽 = 建('拽司机');
  assert.equal(拽.动画状态, '被拽出');
  assert.equal(拽.命中帧毫秒, null);
  assert.equal(拽.前摇毫秒, 300);
  assert.equal(拽.总毫秒, 500);
  assert.equal(拽.结算触发毫秒, 300);
  assert.equal(拽.前摇毫秒 + 拽.收招毫秒, 拽.总毫秒);
  const 抢 = 建('抢车');
  assert.equal(抢.动画状态, '上车');
  assert.equal(抢.前摇毫秒, 600);
  assert.equal(抢.总毫秒, 600);
  assert.equal(抢.结算触发毫秒, 600, '坐入必须在编排结束提交');
  assert.equal(抢.阶段.length, 2);
  assert.equal(抢.前摇毫秒 + 抢.收招毫秒, 抢.总毫秒);
  const 链总 = 拽.总毫秒 + 抢.总毫秒;
  assert.ok(链总 >= 900 && 链总 <= 1300, `抢车链总时长 ${链总}ms 必须落在 0.9–1.3s`);
});

test('编排id幂等_重复起手只出招一次', () => {
  const 执行器 = new 动作编排执行器(100);
  const 编排 = 建('重击');
  const 首 = 执行器.起手({ 编排, 现在: 1000 });
  assert.equal(首.接受, true);
  assert.equal(首.首次, true);
  const 次 = 执行器.起手({ 编排, 现在: 1000 });
  assert.equal(次.接受, true);
  assert.equal(次.首次, false, '同一编排id重复起手不得二次出招');
  assert.equal(执行器.账本规模().活跃条目数, 1);
});

test('编排id幂等_重复结算不二次扣体力不二次出伤害不产生第二次反馈', () => {
  const 执行器 = new 动作编排执行器(100);
  const 编排 = 建('重击');
  const 起手 = 执行器.起手({ 编排, 现在: 1000 });
  assert.equal(起手.接受, true);
  const 命中帧 = 1000 + 编排.结算触发毫秒;
  const 到点 = 执行器.推进(命中帧);
  assert.equal(到点.length, 1, '到命中帧必须推进出一条待结算编排');
  assert.equal(到点[0]?.编排id, 编排id);
  const 首 = 执行器.结算({ 编排id, 结果: '命中', 现在: 命中帧 });
  assert.equal(首.接受, true);
  assert.equal(首.首次, true);
  assert.ok((首.伤害 ?? 0) > 0, '首次结算必须出伤害');
  assert.equal(首.反馈, '重击命中');
  const 结算后体力 = 执行器.取体力();
  assert.equal(结算后体力, 100 - 编排.体力消耗);
  const 次 = 执行器.结算({ 编排id, 结果: '命中', 现在: 命中帧 + 1 });
  assert.equal(次.接受, true);
  assert.equal(次.首次, false, '重复结算必须标记为非首次');
  assert.equal(次.伤害, 0, '重复结算不得二次出伤害');
  assert.equal(次.反馈, null, '重复结算不得产生第二次反馈');
  assert.equal(执行器.取体力(), 结算后体力, '重复结算不得二次扣体力');
});

test('编排id幂等_命中帧前不得结算_取消后不结算', () => {
  const 执行器 = new 动作编排执行器(100);
  const 编排 = 建('重击');
  执行器.起手({ 编排, 现在: 1000 });
  const 早结算 = 执行器.结算({ 编排id, 结果: '命中', 现在: 1000 });
  assert.equal(早结算.接受, false);
  assert.equal(早结算.码, '未到命中帧');
  assert.equal(执行器.取体力(), 100);
  const 取消 = 执行器.取消(编排id, 1000);
  assert.equal(取消, true);
  const 取消后 = 执行器.结算({ 编排id, 结果: '命中', 现在: 1000 + 编排.总毫秒 });
  assert.equal(取消后.接受, false);
  assert.equal(取消后.码, '已取消');
  assert.equal(执行器.取体力(), 100, '取消不结算不得扣体力');
});

test('编排id幂等_未知编排id结算被拒', () => {
  const 执行器 = new 动作编排执行器(100);
  const 结果 = 执行器.结算({ 编排id: '不存在', 结果: '命中', 现在: 1000 });
  assert.equal(结果.接受, false);
  assert.equal(结果.码, '编排不存在');
});

test('编排id复用_结算后同id再起手必须给出已结算码', () => {
  const 执行器 = new 动作编排执行器(100);
  const 编排 = 建('重击');
  执行器.起手({ 编排, 现在: 0 });
  执行器.结算({ 编排id: 编排.编排id, 结果: '命中', 现在: 编排.结算触发毫秒 });
  const 再起手 = 执行器.起手({ 编排, 现在: 编排.结算触发毫秒 + 1 });
  assert.equal(再起手.接受, false, '已结算的编排id不得被静默当作重复起手');
  assert.equal(再起手.码, '编排已结算');
});

test('编排结算_非法结果被拒且不得吞掉该编排的伤害', () => {
  const 执行器 = new 动作编排执行器(100);
  const 编排 = 建('重击');
  执行器.起手({ 编排, 现在: 0 });
  const 非法 = 执行器.结算({ 编排id: 编排.编排id, 结果: '打偏' as never, 现在: 编排.结算触发毫秒 });
  assert.equal(非法.接受, false);
  assert.equal(非法.码, '结果非法');
  assert.equal(执行器.取体力(), 100, '非法结果不得扣体力');
  const 正常 = 执行器.结算({ 编排id: 编排.编排id, 结果: '命中', 现在: 编排.结算触发毫秒 });
  assert.equal(正常.接受, true, '被拒的非法结果不得把编排标记成已结算');
  assert.ok((正常.伤害 ?? 0) > 0, '被拒的非法结果不得吞掉伤害');
});

test('编排账本_大量编排结算后规模有界', () => {
  const 执行器 = new 动作编排执行器(体力输出参数.体力上限);
  for (let 序 = 0; 序 < 20000; 序++) {
    const 编排 = 建('轻击', { 编排id: '批量-' + 序 });
    const 起手 = 执行器.起手({ 编排, 现在: 序 * 1000 });
    assert.equal(起手.接受, true, '第 ' + 序 + ' 条应可起手');
    执行器.结算({ 编排id: 编排.编排id, 结果: '命中', 现在: 序 * 1000 + 编排.结算触发毫秒 });
  }
  const 规模 = 执行器.账本规模();
  assert.ok(规模.活跃条目数 <= 编排账本参数.活跃条目上限, JSON.stringify(规模));
  assert.ok(规模.完成摘要数 <= 编排账本参数.完成摘要上限, JSON.stringify(规模));
});

test('编排账本_活跃条目超限淘汰最旧且被淘汰项不再结算', () => {
  const 执行器 = new 动作编排执行器(体力输出参数.体力上限);
  const 编排们: 动作编排[] = [];
  for (let 序 = 0; 序 < 编排账本参数.活跃条目上限 + 10; 序++) {
    const 编排 = 建('轻击', { 编排id: '溢出-' + 序 });
    编排们.push(编排);
    执行器.起手({ 编排, 现在: 序 });
  }
  const 规模 = 执行器.账本规模();
  assert.ok(规模.活跃条目数 <= 编排账本参数.活跃条目上限, JSON.stringify(规模));
  const 最早 = 编排们[0];
  assert.ok(最早);
  const 结算 = 执行器.结算({ 编排id: 最早.编排id, 结果: '命中', 现在: 1000 });
  assert.equal(结算.接受, false);
  assert.equal(结算.码, '已取消');
});

test('编排账本_完成摘要过期后不再当作已结算', () => {
  const 执行器 = new 动作编排执行器(100);
  const 编排 = 建('重击');
  执行器.起手({ 编排, 现在: 0 });
  执行器.结算({ 编排id: 编排.编排id, 结果: '命中', 现在: 编排.结算触发毫秒 });
  const 过期 = 执行器.结算({
    编排id: 编排.编排id,
    结果: '命中',
    现在: 编排.结算触发毫秒 + 编排账本参数.完成摘要保留毫秒 + 1
  });
  assert.equal(过期.接受, false);
  assert.equal(过期.码, '编排不存在');
});

test('体力不足_起手被拒且不给编排_不进入结算', () => {
  const 执行器 = new 动作编排执行器(重击定义.体力消耗 - 1);
  const 编排 = 建('重击');
  const 起手 = 执行器.起手({ 编排, 现在: 1000 });
  assert.equal(起手.接受, false);
  assert.equal(起手.码, '体力不足');
  assert.equal(执行器.账本规模().活跃条目数, 0);
  const 结算 = 执行器.结算({ 编排id, 结果: '命中', 现在: 9999 });
  assert.equal(结算.接受, false);
  assert.equal(结算.码, '编排不存在');
});

test('体力输出系数_满体力一_线性降到零点六_边界夹取_单调不增', () => {
  assert.equal(体力输出系数(体力输出参数.体力上限), 1);
  assert.equal(体力输出系数(体力输出参数.体力上限 + 50), 1, '超上限夹取为满系数');
  assert.equal(体力输出系数(0), 体力输出参数.最低系数);
  assert.equal(体力输出系数(-30), 体力输出参数.最低系数, '负值夹取到耗尽');
  assert.equal(体力输出系数(Number.NaN), 体力输出参数.最低系数);
  assert.equal(体力输出参数.体力上限, 100);
  assert.equal(体力输出参数.最低系数, 0.6);
  assert.ok(Math.abs(体力输出系数(50) - 0.8) < 1e-12, '半体力应为八成输出');
  let 上次 = Number.NEGATIVE_INFINITY;
  for (let 体力 = 0; 体力 <= 100; 体力 += 5) {
    const 系数 = 体力输出系数(体力);
    assert.ok(系数 >= 上次 - 1e-12, '体力上升时输出系数不得下降');
    assert.ok(系数 >= 体力输出参数.最低系数 - 1e-12 && 系数 <= 1 + 1e-12, '系数越界');
    上次 = 系数;
  }
  let 倒上次 = Number.POSITIVE_INFINITY;
  for (let 体力 = 100; 体力 >= 0; 体力 -= 5) {
    const 系数 = 体力输出系数(体力);
    assert.ok(系数 <= 倒上次 + 1e-12, '体力下降时输出系数不得上升');
    倒上次 = 系数;
  }
});

test('编排伤害_按发起者体力缩放_满体力不打折', () => {
  const 执行器 = new 动作编排执行器(100);
  const 编排 = 建('轻击', { 段: 3 });
  执行器.起手({ 编排, 现在: 0 });
  const 命中帧 = 编排.结算触发毫秒;
  const 满 = 执行器.结算({ 编排id, 结果: '命中', 现在: 命中帧 });
  assert.equal(满.接受, true);
  assert.equal(满.伤害, 编排.伤害基值);
  const 乏 = new 动作编排执行器(编排.体力消耗);
  乏.起手({ 编排: { ...编排, 编排id: '编排-2' }, 现在: 0 });
  const 低 = 乏.结算({ 编排id: '编排-2', 结果: '命中', 现在: 命中帧 });
  assert.equal(低.接受, true);
  assert.ok((低.伤害 ?? 0) < 编排.伤害基值, '体力不足必须降伤');
  assert.equal(低.伤害, Math.round(编排.伤害基值 * 体力输出系数(编排.体力消耗)));
});

test('编排动画_轻击三段映射左勾右勾踢_重击用踢', () => {
  assert.equal(建('轻击', { 段: 1 }).动画状态, '近战左勾');
  assert.equal(建('轻击', { 段: 2 }).动画状态, '近战右勾');
  assert.equal(建('轻击', { 段: 3 }).动画状态, '近战踢');
  assert.equal(建('重击').动画状态, '近战踢');
  assert.equal(建('轻击', { 段: 1 }).伤害基值, 轻击段表[0].伤害);
  assert.equal(建('轻击', { 段: 2 }).伤害基值, 轻击段表[1].伤害);
  assert.equal(建('轻击', { 段: 3 }).伤害基值, 轻击段表[2].伤害);
  assert.equal(建('轻击', { 段: 3 }).体力消耗, 轻击段表[2].体力消耗);
  assert.equal(建('重击').伤害基值, 重击定义.伤害);
  assert.equal(建('重击').体力消耗, 重击定义.体力消耗);
});

test('抓取链_顺序为抓取追打推摔_有投掷物时改走投掷', () => {
  assert.deepEqual([...抓取链顺序], ['抓取', '追打', '推摔']);
  assert.deepEqual([...抓取链投掷顺序], ['抓取', '追打', '投掷']);
  const 链 = 建抓取链({ 链id: '链-1', 发起者: '甲', 目标: '乙' });
  assert.equal(链.length, 3);
  assert.deepEqual(链.map(项 => 项.动作), ['抓取', '追打', '推摔']);
  assert.deepEqual(链.map(项 => 项.编排id), ['链-1#1', '链-1#2', '链-1#3']);
  const 投 = 建抓取链({ 链id: '链-2', 发起者: '甲', 目标: '乙', 终结: '投掷' });
  assert.deepEqual(投.map(项 => 项.动作), ['抓取', '追打', '投掷']);
});

test('抓取链_追打伤害一点五倍且体力消耗六', () => {
  const 链 = 建抓取链({ 链id: '链-3', 发起者: '甲', 目标: '乙' });
  const 追打 = 链[1];
  assert.ok(追打);
  assert.equal(追打.体力消耗, 倒地参数.追击体力消耗);
  assert.equal(追打.体力消耗, 6);
  assert.equal(追打.伤害基值, Math.round(轻击段表[0].伤害 * 倒地参数.追击伤害倍率));
  assert.equal(倒地参数.追击伤害倍率, 1.5);
});

test('推摔投掷_位移方向为朝向单位向量_距离取参数表值', () => {
  assert.deepEqual(方向单位向量(0), { x: 0, z: 1 });
  assert.ok(Math.abs(方向单位向量(Math.PI / 2).x - 1) < 1e-12);
  assert.ok(Math.abs(方向单位向量(Math.PI / 2).z) < 1e-12);
  const 推 = 推摔位移(Math.PI / 2);
  assert.ok(Math.abs(推.x - 推摔参数.距离米) < 1e-12);
  assert.ok(Math.abs(推.z) < 1e-12);
  const 投 = 投掷位移(Math.PI);
  assert.ok(Math.abs(投.z + 投掷参数.距离米) < 1e-12);
  assert.ok(Math.abs(投.x) < 1e-12);
  assert.ok(推摔参数.距离米 > 0 && 投掷参数.距离米 > 推摔参数.距离米);
  assert.ok(推摔参数.体力消耗 > 0 && 投掷参数.体力消耗 > 0);
});

test('双主角同质_编排不含角色分支_目录对两个主角完全一致', () => {
  const 甲 = 建('轻击');
  const 乙 = 建('轻击');
  assert.equal('角色' in 甲, false);
  assert.deepEqual(Object.keys(甲).sort(), Object.keys(乙).sort());
  const 目录键 = Object.keys(编排目录表).sort();
  assert.equal(目录键.includes('lucia'), false);
  assert.equal(目录键.includes('jason'), false);
});

test('战斗姿态_编排覆盖优先于逐帧请求状态', () => {
  const 覆盖 = { 状态: '近战左勾', 占用层: '上半身覆盖' as const, 到: 2000 };
  assert.equal(编排覆盖优先({ 编排覆盖: 覆盖, 请求状态: '走', 现在: 1000 }), '近战左勾');
  assert.equal(编排覆盖优先({ 编排覆盖: 覆盖, 请求状态: '走', 现在: 2000 }), '走', '覆盖到期后交还请求状态');
  assert.equal(编排覆盖优先({ 请求状态: '跑', 现在: 1000 }), '跑');
});

test('情景交互_结算登记进反馈类别', () => {
  const 结算 = 结算情景('安抚', { id: 'n1', 类别: '路人', 名称键: '情境.身份.路人', 位置: { x: 0, z: 0 } });
  assert.equal(typeof 情景反馈类别(结算), 'string');
  assert.equal(情景反馈类别(结算), '上下文提示');
});
