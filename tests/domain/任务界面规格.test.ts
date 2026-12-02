import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 目标HUD内容, 奖励飘字 } from '../../client/ui/任务目标HUD.js';
import { 失败选项表, 环绕索引, 失败方向偏移, 失败原因键 } from '../../client/ui/任务失败界面.js';
import { 拆分任务描述, 头像字, 步骤文本列表 } from '../../client/ui/任务日志界面.js';
import { 规范字幕设置, 字幕可见, 字幕字号表, 字幕背景表, 字幕默认设置 } from '../../client/ui/设置数据.js';
import type { 任务界面项 } from '../../client/ui/任务界面.js';

function 造任务(补丁: Partial<任务界面项> = {}): 任务界面项 {
  return {
    id: 'welcome-vice-city',
    名称: '欢迎来到罪恶都市',
    英文原名: 'Welcome to Vice City',
    章节: 1,
    章内顺序: 1,
    状态: '进行中',
    status: 'active',
    已完成步骤: 1,
    总步骤: 3,
    当前步骤: 2,
    原型: '到达',
    步骤描述: '开车到 Ocean Drive',
    剩余秒: null,
    奖励现金: 500,
    奖励其他: [],
    前置: [],
    前置满足: true,
    可接: false,
    原生: true,
    steps: ['任务.原生.welcome.步骤.1', '任务.原生.welcome.步骤.2', '任务.原生.welcome.步骤.3'],
    step: 1,
    选项: [],
    titleKey: '任务.原生.welcome',
    descriptionKey: '任务.原生.welcome.描述',
    类型: '主线',
    reward: 500,
    ...补丁
  };
}

test('目标HUD_进行中任务给出名称与当前目标', () => {
  const 内容 = 目标HUD内容(造任务());
  assert.ok(内容);
  assert.equal(内容.任务名, '欢迎来到罪恶都市');
  assert.equal(内容.目标, '开车到 Ocean Drive');
});

test('目标HUD_多步任务给出进度文案_单步任务不显示进度', () => {
  assert.match(目标HUD内容(造任务())!.进度, /1\/3/);
  const 单步 = 目标HUD内容(造任务({ 总步骤: 1, 已完成步骤: 0 }));
  assert.equal(单步!.进度, '');
});

test('目标HUD_无任务或非进行中任务返回空', () => {
  assert.equal(目标HUD内容(null), null);
  assert.equal(目标HUD内容(造任务({ 状态: '已完成', status: 'completed' })), null);
  assert.equal(目标HUD内容(造任务({ 状态: '可接', status: 'available' })), null);
});

test('目标HUD_奖励飘字只在有金额时出现', () => {
  assert.equal(奖励飘字(0), '');
  assert.equal(奖励飘字(undefined), '');
  assert.match(奖励飘字(1234), /1,234/);
  assert.match(奖励飘字(1234), /\+/);
});

test('失败界面_选项含重试与跳过检查点与退出', () => {
  assert.equal(失败选项表.length, 3);
  assert.deepEqual(失败选项表.map(项 => 项.编号), ['重试任务', '跳过检查点', '退出任务']);
  for (const 项 of 失败选项表) assert.ok(项.文本键.startsWith('失败.'));
});

test('失败界面_上下方向键在选项间环绕', () => {
  assert.equal(环绕索引(0, 1, 2), 1);
  assert.equal(环绕索引(1, 1, 2), 0);
  assert.equal(环绕索引(0, -1, 2), 1);
  assert.equal(环绕索引(0, 1, 1), 0);
  assert.equal(环绕索引(5, 0, 2), 1);
  assert.equal(环绕索引(Number.NaN, 1, 2), 1);
});

test('失败界面_方向键映射只认四个方向键', () => {
  assert.equal(失败方向偏移('ArrowDown'), 1);
  assert.equal(失败方向偏移('ArrowRight'), 1);
  assert.equal(失败方向偏移('ArrowUp'), -1);
  assert.equal(失败方向偏移('ArrowLeft'), -1);
  assert.equal(失败方向偏移('KeyW'), 0);
  assert.equal(失败方向偏移(undefined), 0);
});

test('失败界面_失败原因按服务端枚举翻译', () => {
  assert.equal(失败原因键('死亡'), '失败.原因.死亡');
  assert.equal(失败原因键('超时'), '失败.原因.超时');
  assert.equal(失败原因键('条件'), '失败.原因.条件');
  assert.equal(失败原因键('未知'), '失败.原因.条件');
  assert.equal(失败原因键(undefined), '失败.原因.条件');
});

test('任务描述_拆出发布者与接取地点', () => {
  const 信息 = 拆分任务描述('发布者：布莱恩（Brian） · 接取地点：武器店（Key Lento · Chuck\'s）');
  assert.equal(信息.发布者, '布莱恩（Brian）');
  assert.equal(信息.接取地点, '武器店（Key Lento · Chuck\'s）');
});

test('任务描述_缺字段或非字符串时返回空串', () => {
  assert.deepEqual(拆分任务描述(''), { 发布者: '', 接取地点: '' });
  assert.deepEqual(拆分任务描述(undefined), { 发布者: '', 接取地点: '' });
  assert.deepEqual(拆分任务描述('发布者：唐尼'), { 发布者: '唐尼', 接取地点: '' });
});

test('任务头像_取发布者首字并跳过括号与占位', () => {
  assert.equal(头像字('布莱恩（Brian）'), '布');
  assert.equal(头像字('无（开场剧情任务）'), '·');
  assert.equal(头像字(''), '·');
  assert.equal(头像字(undefined), '·');
});

test('任务步骤_原生任务直接取整键_自拟任务补前缀', () => {
  const 原生 = 步骤文本列表(造任务());
  assert.equal(原生.length, 3);
  const 自拟 = 步骤文本列表(造任务({ 原生: false, steps: ['到达仓库', '清场'] }));
  assert.equal(自拟.length, 2);
  assert.notEqual(自拟[0], '');
});

test('字幕设置_默认值来自规格_仅任务小字号无背景不显示说话人名', () => {
  const 设置 = 规范字幕设置(null);
  assert.deepEqual(设置, 字幕默认设置);
  assert.equal(设置.时机, '仅任务');
  assert.equal(设置.大小, '小');
  assert.equal(设置.背景, '无');
  assert.equal(设置.说话人名, false);
});

test('字幕设置_非法档位回落到默认值', () => {
  const 设置 = 规范字幕设置({ 时机: '有时候', 大小: '巨大', 背景: '彩虹', 说话人名: 'yes' } as never);
  assert.equal(设置.时机, '仅任务');
  assert.equal(设置.大小, '小');
  assert.equal(设置.背景, '无');
  assert.equal(设置.说话人名, false);
});

test('字幕设置_合法档位保留且字号逐档变大', () => {
  const 设置 = 规范字幕设置({ 时机: '全部', 大小: '大', 背景: '实心', 说话人名: true });
  assert.equal(设置.时机, '全部');
  assert.equal(设置.大小, '大');
  assert.equal(设置.背景, '实心');
  assert.equal(设置.说话人名, true);
  assert.ok(字幕字号表.大.length > 0);
  assert.notEqual(字幕字号表.大, 字幕字号表.小);
  assert.notEqual(字幕背景表.实心, 字幕背景表.无);
});

test('字幕可见_关闭时不显示_全部时任意来源显示_仅任务只放行任务来源', () => {
  assert.equal(字幕可见(字幕默认设置, '任务'), true);
  assert.equal(字幕可见(字幕默认设置, '环境'), false);
  assert.equal(字幕可见(规范字幕设置({ 时机: '关闭' }), '任务'), false);
  assert.equal(字幕可见(规范字幕设置({ 时机: '全部' }), '环境'), true);
});
