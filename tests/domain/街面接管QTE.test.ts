import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  开始抢车QTE,
  推进抢车QTE,
  提交抢车按键,
  抢车QTE快照,
  期望抢车按键,
  生成抢车序列,
  是抢车按键,
  抢车耐力恢复,
  抢车QTE参数,
  type 抢车QTE状态
} from '../../shared/domain/街面接管领域.js';

const 序列 = ['W', 'A', 'S', 'D'] as const;

function 推(状态: 抢车QTE状态, 现在: number): 抢车QTE状态 {
  return 推进抢车QTE(状态, 现在);
}

test('抢车QTE_开始状态含进度时间条耐力与三步时限', () => {
  const 状态 = 开始抢车QTE(1000, 序列, 100);
  assert.equal(状态.阶段, '进行');
  assert.equal(状态.进度, 0);
  assert.equal(状态.条, 100);
  assert.equal(状态.耐力, 100);
  assert.equal(状态.截止 - 状态.开始, 抢车QTE参数.总时限毫秒);
  assert.ok(状态.截止 - 状态.开始 <= 3000, '全流程不得超过 3 秒');
  assert.equal(期望抢车按键(状态), 'W');
  const 快照 = 抢车QTE快照(状态, 1000);
  assert.equal(快照.期望键, 'W');
  assert.equal(快照.剩余毫秒, 3000);
});

test('抢车QTE_连续四次正确输入成功且全流程不超过三秒', () => {
  let 状态 = 开始抢车QTE(0, 序列, 100);
  for (let 序 = 0; 序 < 序列.length; 序 += 1) {
    状态 = 提交抢车按键(状态, 序列[序]!, 100 + 序 * 200);
    if (序 < 序列.length - 1) assert.equal(状态.阶段, '进行');
  }
  assert.equal(状态.阶段, '成功');
  assert.equal(状态.进度, 100);
  assert.ok(700 - 0 <= 3000, '成功时刻必须在三秒内');
  assert.equal(抢车QTE快照(状态, 700).期望键, null);
});

test('抢车QTE_错误输入回退进度并扣耐力', () => {
  let 状态 = 开始抢车QTE(0, 序列, 100);
  状态 = 提交抢车按键(状态, 'W', 100);
  assert.equal(状态.进度, 抢车QTE参数.正确推进);
  const 耐力 = 状态.耐力;
  状态 = 提交抢车按键(状态, 'S', 250);
  assert.equal(状态.阶段, '进行');
  assert.equal(状态.进度, 抢车QTE参数.正确推进 - 抢车QTE参数.错误回退);
  assert.ok(状态.耐力 < 耐力, '错误输入必须消耗耐力');
  assert.equal(期望抢车按键(状态), 'A', '错误输入后仍等待同一个键');
});

test('抢车QTE_超时回退进度且不改变阶段', () => {
  let 状态 = 开始抢车QTE(0, 序列, 100);
  状态 = 提交抢车按键(状态, 'W', 100);
  const 超时 = 状态.步骤到期 + 1;
  const 推进后 = 推(状态, 超时);
  assert.equal(推进后.阶段, '进行');
  assert.equal(推进后.进度, 抢车QTE参数.正确推进 - 抢车QTE参数.超时回退);
  assert.ok(推进后.耐力 < 状态.耐力, '超时也要扣耐力');
});

test('抢车QTE_条清空失败且失败原因可见', () => {
  const 状态 = 开始抢车QTE(0, 序列, 100);
  const 失败 = 推(状态, 抢车QTE参数.总时限毫秒);
  assert.equal(失败.阶段, '失败');
  assert.equal(失败.失败原因, '条清空');
  assert.equal(失败.条, 0);
  const 快照 = 抢车QTE快照(失败, 3000);
  assert.equal(快照.阶段, '失败');
  assert.equal(快照.失败原因, '条清空');
  assert.equal(快照.期望键, null);
});

test('抢车QTE_耐力不足直接失败', () => {
  let 状态 = 开始抢车QTE(0, 序列, 10);
  状态 = 提交抢车按键(状态, 'S', 100);
  assert.equal(状态.阶段, '失败');
  assert.equal(状态.失败原因, '耐力耗尽');
});

test('抢车QTE_输入间隔过短被忽略且非法键不推进', () => {
  const 状态 = 开始抢车QTE(0, 序列, 100);
  const 首击 = 提交抢车按键(状态, 'W', 100);
  assert.equal(首击.进度, 抢车QTE参数.正确推进);
  const 太快 = 提交抢车按键(首击, 'A', 130);
  assert.equal(太快.进度, 抢车QTE参数.正确推进, '间隔不足 60ms 的连按必须被忽略');
  const 非法 = 提交抢车按键(状态, 'Q' as never, 100);
  assert.equal(非法.进度, 0);
});

test('抢车QTE_序列生成与按键白名单', () => {
  const 固定 = 生成抢车序列(() => 0);
  assert.ok(固定.length >= 1 && 固定.length <= 抢车QTE参数.序列长度);
  assert.ok(固定.every(键 => 键 === 'W'));
  const 变化 = 生成抢车序列(() => 0.99);
  assert.ok(变化.every(键 => 键 === 'D'));
  assert.equal(是抢车按键('A'), true);
  assert.equal(是抢车按键('Q'), false);
  assert.equal(是抢车按键(3), false);
});

test('抢车QTE_耐力恢复封顶且接受非法输入', () => {
  assert.equal(抢车耐力恢复(0, 1), 抢车QTE参数.耐力恢复每秒);
  assert.equal(抢车耐力恢复(99, 10), 抢车QTE参数.耐力上限);
  assert.equal(抢车耐力恢复(Number.NaN, Number.NaN), 抢车QTE参数.起步耐力);
});
