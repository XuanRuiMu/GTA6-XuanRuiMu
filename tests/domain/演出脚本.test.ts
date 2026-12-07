import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  演出脚本表, 演出脚本数量, 取演出脚本, 通用演出脚本, 校验全部脚本, 校验演出脚本,
  字幕键集合, 字幕时长, 字幕分行, 规划字幕, 字幕优先级权重, 字幕规则, 文本字数,
  演出通用键, 脚本镜头总秒, 演出默认值
} from '../../shared/domain/演出脚本.js';
import type { 排期 } from '../../shared/domain/演出脚本.js';
import { 原生任务表 } from '../../shared/domain/任务数据.js';
import { 镜头类型表 } from '../../shared/domain/镜头语言.js';

test('演出脚本_至少二十条主要任务且全部通过完整性校验', () => {
  assert.ok(演出脚本数量 >= 20, String(演出脚本数量));
  assert.equal(Object.keys(演出脚本表).length, 演出脚本数量);
  const 问题表 = 校验全部脚本();
  assert.deepEqual([...问题表.entries()], []);
});

test('演出脚本_每条脚本的镜头类型都在镜头语言域内', () => {
  for (const 脚本 of Object.values(演出脚本表)) {
    for (const 镜头 of [...脚本.简报镜头, ...脚本.成功镜头, ...脚本.失败镜头]) {
      assert.ok(镜头类型表.includes(镜头.类型), `${脚本.任务id}:${镜头.类型}`);
      assert.ok(镜头.秒 > 0, 脚本.任务id);
    }
  }
});

test('演出脚本_字幕键与说话人键全部在声明集合中', () => {
  for (const 脚本 of Object.values(演出脚本表)) {
    for (const 条 of 脚本.简报字幕) {
      assert.ok(字幕键集合.has(条.键), 条.键);
      assert.ok(字幕键集合.has(条.说话人), 条.说话人);
    }
    assert.ok(字幕键集合.has(脚本.目标卡), 脚本.目标卡);
  }
  for (const 键 of Object.values(演出通用键)) assert.ok(字幕键集合.has(键), 键);
});

test('演出脚本_总秒等于各阶段镜头与固定环节之和', () => {
  for (const 脚本 of Object.values(演出脚本表)) {
    assert.ok(Math.abs(脚本.总秒 - 脚本镜头总秒(脚本)) < 0.001, 脚本.任务id);
    assert.ok(脚本.总秒 > 脚本.黑场秒);
  }
});

test('演出脚本_未列脚本的任务使用通用模板且结构完整', () => {
  const 未列 = 原生任务表.find((任务) => !演出脚本表[任务.id]);
  assert.ok(未列);
  const 脚本 = 通用演出脚本(未列!.id);
  assert.deepEqual(校验演出脚本(脚本), []);
  assert.equal(脚本.任务id, 未列!.id);
  assert.equal(脚本.简报镜头.length, 3);
});

test('演出脚本_校验能识别未声明字幕键与未知镜头', () => {
  const 脚本 = 取演出脚本('prologue');
  const 坏 = { ...脚本, 简报字幕: [{ 键: '不存在的键', 说话人: 演出通用键.联络人, 优先级: '普通' as const }] };
  const 问题 = 校验演出脚本(坏);
  assert.ok(问题.some((项) => 项.includes('字幕键未声明')));
  const 坏镜头 = { ...脚本, 简报镜头: [{ 类型: '透视' as never, 切换: '硬切' as const, 秒: 1, 目标: '场景' as const }] };
  assert.ok(校验演出脚本(坏镜头).some((项) => 项.includes('未知镜头')));
});

test('字幕时长_字数增加时长单调不减', () => {
  const 短 = 字幕时长('走吧');
  const 中 = 字幕时长('跟紧我，前面路口右转，别停车');
  const 长 = 字幕时长('两年前的雨夜，你第一次听见露西娅的声音。别急着开口，先把这口气憋住。');
  assert.ok(短 <= 中 && 中 <= 长);
  assert.ok(短 >= 字幕规则.最短秒);
  assert.ok(长 <= 字幕规则.最长秒);
});

test('字幕时长_边界夹取与音频长度覆盖', () => {
  assert.equal(字幕时长(''), 字幕规则.最短秒);
  assert.equal(字幕时长('字'.repeat(400)), 字幕规则.最长秒);
  assert.equal(字幕时长('随便一句', 3.2), 3.2);
  assert.equal(字幕时长('随便一句', 0.1), 字幕规则.最短秒);
  assert.equal(字幕时长('随便一句', 30), 字幕规则.最长秒);
});

test('字幕分行_最多两行且超长省略', () => {
  assert.deepEqual(字幕分行(''), []);
  assert.deepEqual(字幕分行('短句'), ['短句']);
  const 两行 = 字幕分行('字'.repeat(30));
  assert.equal(两行.length, 2);
  assert.equal(文本字数(两行.join('')), 30);
  const 超长 = 字幕分行('字'.repeat(80));
  assert.equal(超长.length, 2);
  assert.ok(超长[1].endsWith('…'));
});

test('字幕队列_同优先级顺序排布不重叠', () => {
  const 甲 = 规划字幕([], { 键: '甲', 说话人: 'n', 优先级: '普通', 文本: '第一句台词' }, 0);
  assert.equal(甲.队列[0].开始秒, 0);
  const 乙 = 规划字幕(甲.队列, { 键: '乙', 说话人: 'n', 优先级: '普通', 文本: '第二句台词' }, 0.4);
  assert.equal(乙.队列.length, 2);
  assert.ok(乙.队列[1].开始秒 >= 甲.队列[0].结束秒);
});

test('字幕队列_高优先级顶掉正在显示的低优先级', () => {
  const 甲 = 规划字幕([], { 键: '低', 说话人: 'n', 优先级: '低', 文本: '慢慢说一句' }, 0);
  const 乙 = 规划字幕(甲.队列, { 键: '急', 说话人: 'n', 优先级: '紧急', 文本: '让开！' }, 0.5);
  assert.equal(乙.顶掉.length, 1);
  assert.equal(乙.顶掉[0].键, '低');
  assert.equal(乙.队列.length, 1);
  assert.equal(乙.队列[0].键, '急');
  assert.equal(乙.队列[0].开始秒, 0.5);
});

test('字幕队列_低优先级不能挤掉高优先级', () => {
  const 甲 = 规划字幕([], { 键: '急', 说话人: 'n', 优先级: '紧急', 文本: '立刻撤退' }, 0);
  const 乙 = 规划字幕(甲.队列, { 键: '低', 说话人: 'n', 优先级: '低', 文本: '顺便说一句' }, 0.4);
  assert.equal(乙.顶掉.length, 0);
  assert.equal(乙.队列.length, 2);
  assert.ok(乙.队列[1].开始秒 >= 乙.队列[0].结束秒);
});

test('字幕队列_超过最大并列时挤掉最低优先级', () => {
  let 队列: readonly 排期[] = [];
  队列 = 规划字幕(队列, { 键: '一', 说话人: 'n', 优先级: '普通', 文本: '一条' }, 0).队列;
  let 时钟 = 0.1;
  for (const [键, 优先] of [['二', '普通'], ['三', '普通'], ['四', '普通']] as const) {
    const 结果 = 规划字幕(队列, { 键, 说话人: 'n', 优先级: 优先, 文本: '排队台词' }, 时钟);
    队列 = 结果.队列;
    时钟 += 0.05;
  }
  assert.ok(队列.length <= 字幕规则.最大并列);
  const 紧急 = 规划字幕(队列, { 键: '冲', 说话人: 'n', 优先级: '紧急', 文本: '打断全部' }, 0.2);
  assert.ok(紧急.队列.length <= 字幕规则.最大并列);
});

test('字幕优先级_权重严格递增', () => {
  assert.ok(字幕优先级权重.低 < 字幕优先级权重.普通);
  assert.ok(字幕优先级权重.普通 < 字幕优先级权重.高);
  assert.ok(字幕优先级权重.高 < 字幕优先级权重.紧急);
});

test('演出脚本_默认值自洽且收尾镜头可用', () => {
  assert.ok(演出默认值.黑场秒 > 0);
  assert.ok(演出默认值.标题卡秒 > 0);
  assert.ok(演出默认值.目标卡秒 > 0);
  for (const 脚本 of Object.values(演出脚本表)) {
    assert.ok(脚本.成功镜头.length >= 1);
    assert.ok(脚本.失败镜头.length >= 1);
    assert.ok(脚本.角色调度.length >= 1);
    assert.ok(脚本.角色调度.every((项) => 镜头类型表.includes(项.入场)));
  }
});
