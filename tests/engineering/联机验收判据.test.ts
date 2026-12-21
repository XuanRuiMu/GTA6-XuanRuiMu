import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 判音乐页状态, 判音乐曲目状态 } from '../../shared/domain/取证判据.js';

const 期望 = { 电台数: 5, 每台曲目数: { '0': 2, '1': 2, '2': 2, '3': 2, '4': 2 } };
const 正常页 = { 就绪: true, 电台行数: 5, 曲目数: 10, 曲目缺轨数: 0, 曲目禁用数: 0, 状态行: 'Radio off', 每台曲目数: { '0': 2, '1': 2, '2': 2, '3': 2, '4': 2 } };
const 正常曲目 = { 按下数: 1, 开启: 'true', 状态行: 'WAiNK · Empty Streets · Synthwave' };

test('联机判据_音乐页三条不变量：电台行数、曲目总数、每台曲目数', () => {
  const 好 = 判音乐页状态(正常页, 期望);
  assert.equal(好.通过, true, `正常事实应绿，缺=${好.缺}`);
  assert.equal(好.电台行数, 5);
  assert.equal(好.曲目数, 10);
  assert.equal(好.应电台数, 5);
  assert.equal(好.应曲目总数, 10);

  const 少曲目 = 判音乐页状态({ ...正常页, 曲目数: 9, 每台曲目数: { '0': 2, '1': 2, '2': 2, '3': 1, '4': 2 } }, 期望);
  assert.equal(少曲目.通过, false, '少渲染一个曲目按钮必须红');
  assert.ok(少曲目.缺.includes('曲目按钮 9 个、应为 10 个'), `实测 ${少曲目.缺}`);
  assert.ok(少曲目.缺.includes('第 3 台曲目按钮 1 个、应为 2 个'), `要按台指名，实测 ${少曲目.缺}`);

  const 多电台 = 判音乐页状态({ ...正常页, 电台行数: 6 }, 期望);
  assert.equal(多电台.通过, false, '多渲染一个电台行必须红');
  assert.ok(多电台.缺.includes('电台行 6 个、应为 5 个'), `实测 ${多电台.缺}`);

  const 多台 = 判音乐页状态({ ...正常页, 电台行数: 6, 曲目数: 12, 每台曲目数: { ...正常页.每台曲目数, '5': 2 } }, 期望);
  assert.equal(多台.通过, false);
  assert.ok(多台.缺.includes('多出一个不在电台表里的台 5'), `实测 ${多台.缺}`);

  const 选台被误当曲目 = 判音乐页状态({ ...正常页, 曲目数: 15, 每台曲目数: { '0': 3, '1': 3, '2': 3, '3': 3, '4': 3 } }, 期望);
  assert.equal(选台被误当曲目.通过, false, '把选台按钮数进曲目数（15 个 data-radio-station）必须红');
});

test('联机判据_音乐页选择器全缺、缺钩子、被禁、状态行空都要红并指名', () => {
  const 空集 = 判音乐页状态({ 就绪: false, 电台行数: 0, 曲目数: 0, 曲目缺轨数: 0, 曲目禁用数: 0, 状态行: '', 每台曲目数: {} }, 期望);
  assert.equal(空集.通过, false, '选择器全不存在必须红，不许空集恒真');
  assert.ok(空集.缺.includes('电台行 0 个、应为 5 个'), `实测 ${空集.缺}`);
  assert.ok(空集.缺.includes('音乐页没有标 ready'));

  const 空事实 = 判音乐页状态(null, 期望);
  assert.equal(空事实.通过, false, '读到 null 必须红');
  const 无期望 = 判音乐页状态(正常页, null);
  assert.equal(无期望.通过, false, '没有期望侧必须红');
  assert.ok(无期望.缺.includes('期望侧没给出电台数'), `实测 ${无期望.缺}`);

  const 缺轨 = 判音乐页状态({ ...正常页, 曲目缺轨数: 3 }, 期望);
  assert.equal(缺轨.通过, false);
  assert.ok(缺轨.缺.includes('3 个曲目按钮没有 data-radio-track'), `实测 ${缺轨.缺}`);

  const 禁用 = 判音乐页状态({ ...正常页, 曲目禁用数: 2 }, 期望);
  assert.equal(禁用.通过, false, '曲目被禁用必须红（产品口径是全部可播）');
  assert.ok(禁用.缺.includes('2 个曲目按钮被禁用'), `实测 ${禁用.缺}`);

  const 空状态行 = 判音乐页状态({ ...正常页, 状态行: '  ' }, 期望);
  assert.equal(空状态行.通过, false);
  assert.ok(空状态行.缺.includes('状态行是空的'), `实测 ${空状态行.缺}`);
});

test('联机判据_音乐曲目按下态正常绿、接线断了必红', () => {
  const 好 = 判音乐曲目状态(正常曲目);
  assert.equal(好.通过, true, `正常事实应绿，缺=${好.缺}`);
  const 没按下 = 判音乐曲目状态({ ...正常曲目, 按下数: 0 });
  assert.equal(没按下.通过, false, '点曲目后没有 pressed 态必须红（aria-pressed 接线被删就是这个症状）');
  assert.ok(没按下.缺.includes('同时按下的曲目有 0 个'), `实测 ${没按下.缺}`);
  const 多按下 = 判音乐曲目状态({ ...正常曲目, 按下数: 2 });
  assert.equal(多按下.通过, false, '同时按下多个曲目必须红');
  const 没开台 = 判音乐曲目状态({ ...正常曲目, 开启: 'false' });
  assert.equal(没开台.通过, false);
  assert.ok(没开台.缺.includes('radioOn 应为 true'), `实测 ${没开台.缺}`);
  const 空状态行 = 判音乐曲目状态({ ...正常曲目, 状态行: '' });
  assert.equal(空状态行.通过, false);
});
