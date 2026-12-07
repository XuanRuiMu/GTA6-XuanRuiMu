import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 台球状态条, 高尔夫状态条, 竞速状态条, 钓鱼状态条, 挑战状态条, 篮筐状态条 } from '../../client/ui/玩法状态条.js';
import { 取文本 } from '../../client/locales/index.js';
import { 文本 as zh文本 } from '../../client/locales/zh-CN.js';
import { 文本 as en文本 } from '../../client/locales/en-US.js';
import { 挑战注册表 } from '../../shared/domain/挑战领域.js';
import type { 台球快照 } from '../../shared/domain/台球领域.js';
import type { 高尔夫快照 } from '../../shared/domain/高尔夫领域.js';
import type { 竞速快照 } from '../../shared/domain/竞速领域.js';
import type { 篮筐进度 } from '../../shared/domain/篮筐点位.js';

const 源码 = readFileSync(new URL('../../client/ui/玩法状态条.ts', import.meta.url), 'utf8');
const 交互源码 = readFileSync(new URL('../../client/world/js/玩法交互.js', import.meta.url), 'utf8');

function 造台球(覆盖: Partial<台球快照> = {}): 台球快照 {
  return {
    球: [{ 号: 0, x: 0, z: 0 }],
    我方花色: '全色',
    对手花色: '花色',
    当前手: '我',
    自由球: false,
    可击球: true,
    开球: false,
    下次可击球毫秒: 0,
    我方犯规: 1,
    对手犯规: 2,
    我方进球: 3,
    对手进球: 2,
    杆数: 9,
    击球序号: 9,
    ...覆盖
  } as 台球快照;
}

function 造高尔夫(覆盖: Partial<高尔夫快照> = {}): 高尔夫快照 {
  return {
    球场id: '迷你-国王鳄',
    洞序号: 2,
    洞数: 18,
    标准杆: 3,
    总杆数: 7,
    本洞杆数: 2,
    剩余杆数: 4,
    球: { x: 3, z: 4 },
    洞位: { x: 0, z: 0 },
    球位: '沙坑',
    已进洞: false,
    已退出: false,
    轮到: true,
    对手: [],
    杆差: 0,
    状态: '进行中',
    胜负: '无',
    击球序号: 7,
    ...覆盖
  } as 高尔夫快照;
}

function 造竞速(覆盖: Partial<竞速快照> = {}): 竞速快照 {
  return {
    赛道id: '海滨环线',
    圈: 1,
    总圈: 3,
    完成圈数: 1,
    检查点: 4,
    检查点总数: 12,
    当前圈毫秒: 42_300,
    上次圈毫秒: 61_000,
    最佳圈毫秒: null,
    违规: false,
    抢跑: false,
    倒计时毫秒: 0,
    ...覆盖
  } as 竞速快照;
}

function 造篮筐(覆盖: Partial<篮筐进度> = {}): 篮筐进度 {
  return { 已进数: 41, 总数: 100, 达标数: 90, 是否达标: false, 未进篮筐: [], 重复上报: [], 未知编号: [], ...覆盖 };
}

function 取值(数据: { 行: Array<{ 标签: string; 值: string }> } | null, 标签键: string): string {
  assert.ok(数据, '状态条不应为空');
  const 标签 = 取文本(标签键);
  const 行 = 数据.行.find(项 => 项.标签 === 标签);
  assert.ok(行, `缺少行 ${标签键}`);
  return 行.值;
}

test('台球状态条_花色与剩余球来自快照', () => {
  const 数据 = 台球状态条(造台球());
  assert.equal(数据?.类型, '台球');
  assert.equal(取值(数据, '玩法状态.台球.花色'), `${取文本('玩法状态.花色.全色')} · ${取文本('玩法状态.花色.花色')}`);
  assert.equal(取值(数据, '玩法状态.台球.剩余球'), 取文本('玩法状态.台球.剩余球值').replace('{n}', '4'));
});

test('台球状态条_回合提示按当前手切换', () => {
  assert.equal(取值(台球状态条(造台球({ 当前手: '我' })), '玩法状态.台球.回合'), 取文本('玩法状态.我方'));
  assert.equal(取值(台球状态条(造台球({ 当前手: '对手' })), '玩法状态.台球.回合'), 取文本('玩法状态.对手'));
});

test('台球状态条_自由球与等待状态各不相同', () => {
  assert.equal(取值(台球状态条(造台球({ 自由球: true })), '玩法状态.台球.结果'), 取文本('玩法状态.台球.自由球'));
  assert.equal(取值(台球状态条(造台球({ 可击球: false })), '玩法状态.台球.结果'), 取文本('玩法状态.台球.等待'));
  assert.equal(取值(台球状态条(造台球()), '玩法状态.台球.结果'), 取文本('玩法状态.台球.可击球'));
});

test('台球状态条_犯规与杆数来自快照', () => {
  const 数据 = 台球状态条(造台球({ 我方犯规: 0, 对手犯规: 3, 杆数: 14 }));
  assert.equal(取值(数据, '玩法状态.台球.犯规'), '0 / 3');
  assert.equal(取值(数据, '玩法状态.杆数'), '14');
});

test('台球状态条_空快照返回空', () => {
  assert.equal(台球状态条(null), null);
});

test('高尔夫状态条_球洞与标准杆', () => {
  const 数据 = 高尔夫状态条(造高尔夫());
  assert.equal(数据?.类型, '高尔夫');
  assert.equal(取值(数据, '玩法状态.高尔夫.洞'), 取文本('玩法状态.高尔夫.洞值').replace('{洞}', '3').replace('{总数}', '18').replace('{杆}', '3'));
});

test('高尔夫状态条_杆数与剩余杆', () => {
  const 数据 = 高尔夫状态条(造高尔夫({ 本洞杆数: 4, 总杆数: 11, 剩余杆数: 2 }));
  assert.equal(取值(数据, '玩法状态.杆数'), 取文本('玩法状态.高尔夫.杆数值').replace('{本洞}', '4').replace('{总}', '11'));
  assert.equal(取值(数据, '玩法状态.高尔夫.剩余杆'), '2');
});

test('高尔夫状态条_地形按球位取本地化键', () => {
  for (const 球位 of ['发球台', '球道', '长草', '沙坑', '果岭', '水域', '界外'] as const) {
    assert.equal(取值(高尔夫状态条(造高尔夫({ 球位 })), '玩法状态.高尔夫.地形'), 取文本(`高尔夫.球位.${球位}`));
  }
});

test('高尔夫状态条_距洞距离由服务端坐标算出', () => {
  const 数据 = 高尔夫状态条(造高尔夫({ 球: { x: 3, z: 4 }, 洞位: { x: 0, z: 0 } }));
  assert.equal(取值(数据, '玩法状态.高尔夫.距离'), 取文本('玩法状态.米').replace('{n}', '5.0'));
});

test('高尔夫状态条_风数据缺失时如实标注且进洞收尾成功', () => {
  const 数据 = 高尔夫状态条(造高尔夫({ 已进洞: true }));
  assert.equal(取值(数据, '玩法状态.高尔夫.风'), 取文本('玩法状态.不可得'));
  assert.equal(数据?.收尾, '成功');
});

test('高尔夫状态条_退出未进洞记为失败收尾', () => {
  assert.equal(高尔夫状态条(造高尔夫({ 已退出: true }))?.收尾, '失败');
});

test('竞速状态条_圈数与检查点', () => {
  const 数据 = 竞速状态条(造竞速());
  assert.equal(数据?.类型, '竞速');
  assert.equal(取值(数据, '玩法状态.竞速.圈'), 取文本('玩法状态.竞速.圈值').replace('{圈}', '2').replace('{总数}', '3'));
  assert.equal(取值(数据, '玩法状态.竞速.检查点'), '4 / 12');
});

test('竞速状态条_倒计时只在发车前出现', () => {
  const 有 = 竞速状态条(造竞速({ 倒计时毫秒: 2500 }));
  assert.equal(取值(有, '玩法状态.竞速.倒计时'), 取文本('玩法状态.竞速.倒计时值').replace('{n}', '3'));
  const 无 = 竞速状态条(造竞速({ 倒计时毫秒: 0 }));
  assert.equal(无?.行.some(项 => 项.标签 === 取文本('玩法状态.竞速.倒计时')), false);
});

test('竞速状态条_最佳圈为空时标注不可得', () => {
  const 数据 = 竞速状态条(造竞速({ 最佳圈毫秒: null, 上次圈毫秒: null }));
  assert.equal(取值(数据, '玩法状态.竞速.最佳圈'), 取文本('玩法状态.不可得'));
  assert.equal(取值(数据, '玩法状态.竞速.上次圈'), 取文本('玩法状态.不可得'));
});

test('竞速状态条_完成全部圈数给终点提示与成功收尾', () => {
  const 数据 = 竞速状态条(造竞速({ 完成圈数: 3, 总圈: 3 }));
  assert.equal(数据?.收尾, '成功');
  assert.equal(取值(数据, '玩法状态.竞速.终点'), 取文本('玩法状态.竞速.终点提示'));
});

test('竞速状态条_抢跑给出提示', () => {
  assert.equal(取值(竞速状态条(造竞速({ 抢跑: true })), '玩法状态.竞速.抢跑'), 取文本('玩法状态.竞速.抢跑提示'));
});

test('挑战状态条_名称条件与进行中状态来自定义', () => {
  const 定义 = 挑战注册表[0];
  const 数据 = 挑战状态条(定义, false, null);
  assert.equal(数据?.标题, 定义.名称);
  assert.equal(取值(数据, '玩法状态.挑战.条件'), 定义.判定条件);
  assert.equal(取值(数据, '玩法状态.挑战.状态'), 取文本('玩法状态.进行中'));
  assert.equal(数据?.收尾, null);
});

test('挑战状态条_剩余时间与成功收尾', () => {
  const 定义 = 挑战注册表[1];
  const 数据 = 挑战状态条(定义, true, 95_000);
  assert.equal(取值(数据, '玩法状态.挑战.剩余时间'), '01:35.000');
  assert.equal(数据?.收尾, '成功');
});

test('挑战状态条_失败收尾与空定义', () => {
  assert.equal(挑战状态条(挑战注册表[0], false, null, true)?.收尾, '失败');
  assert.equal(挑战状态条(null, false, null), null);
});

test('篮筐状态条_累计与目标来自服务端进度', () => {
  const 数据 = 篮筐状态条(造篮筐({ 已进数: 41, 达标数: 90, 总数: 100 }));
  assert.equal(数据?.类型, '篮筐');
  assert.equal(取值(数据, '玩法状态.篮筐.累计'), 取文本('玩法状态.篮筐.累计值').replace('{已进}', '41').replace('{达标}', '90').replace('{总数}', '100'));
  assert.equal(取值(数据, '玩法状态.篮筐.序号'), 取文本('玩法状态.篮筐.序号值').replace('{n}', '42').replace('{总数}', '100'));
});

test('篮筐状态条_本次命中与未命中文案不同', () => {
  assert.equal(取值(篮筐状态条(造篮筐(), true), '玩法状态.篮筐.本次'), 取文本('玩法状态.篮筐.命中'));
  assert.equal(取值(篮筐状态条(造篮筐(), false), '玩法状态.篮筐.本次'), 取文本('玩法状态.篮筐.未中'));
  assert.equal(取值(篮筐状态条(造篮筐(), null), '玩法状态.篮筐.本次'), 取文本('玩法状态.不可得'));
});

test('篮筐状态条_达标给成功收尾且不附带派生说明', () => {
  const 数据 = 篮筐状态条(造篮筐({ 已进数: 90, 是否达标: true }), true, 5);
  assert.equal(数据?.收尾, '成功');
  assert.equal(数据 && '备注' in 数据, false);
  assert.equal(取值(数据, '玩法状态.篮筐.连续'), '5');
  assert.equal(篮筐状态条(null), null);
});

test('文案_状态条所有键中英齐全且不是键名本身', () => {
  const 键 = [...源码.matchAll(/'(玩法状态\.[^']+)'/g)].map(匹配 => 匹配[1]);
  assert.ok(键.length >= 40);
  const 中文 = zh文本 as Record<string, string>;
  const 英文 = enText(源码);
  for (const 键名 of new Set(键)) {
    assert.ok(中文[键名], `中文缺 ${键名}`);
    assert.ok(英文[键名], `英文缺 ${键名}`);
    assert.notEqual(中文[键名], 键名);
    assert.notEqual(英文[键名], 键名);
  }
});

function enText(_源: string): Record<string, string> {
  return en文本 as Record<string, string>;
}

test('样式_状态条自带样式注入且收尾块不小于44像素', () => {
  assert.ok(源码.includes('注入状态条样式'));
  assert.ok(源码.includes('playstatus-result'));
  assert.ok(/min-height:44px/.test(源码), '收尾块触控高度不足 44px');
  assert.ok(源码.includes('@media (max-width:720px)'), '缺少手机断点');
  assert.ok(源码.includes('pointer-events:none'), '状态条不应拦截触屏');
});

test('接线_玩法交互按快照类型渲染状态条', () => {
  assert.ok(交互源码.includes("from '../../ui/玩法状态条.js'"));
  assert.ok(交互源码.includes('更新状态条'));
  assert.ok(交互源码.includes('台球状态条(快照)'));
  assert.ok(交互源码.includes('高尔夫状态条(快照)'));
  assert.ok(交互源码.includes('竞速状态条(快照)'));
  assert.ok(交互源码.includes('射击靶状态条(快照)'));
  assert.ok(交互源码.includes('无人机状态条(快照)'));
  assert.ok(交互源码.includes('钓鱼状态条(快照)'));
  assert.ok(交互源码.includes('篮筐状态条'));
  assert.ok(交互源码.includes('挑战状态条'));
});

test('接线_钓鱼走无面板分支并有限速拉线', () => {
  assert.ok(交互源码.includes('实时玩法类型'));
  assert.ok(交互源码.includes('钓鱼:'));
  assert.ok(交互源码.includes('拉线间隔毫秒'));
  assert.ok(交互源码.includes('this.拉线()'));
  assert.ok(交互源码.includes('玩法.钓鱼.提示'));
});

test('钓鱼状态条_阶段张力距离与鱼获都按档案显示', () => {
  const 条 = 钓鱼状态条({ 阶段: '咬钩窗口', 张力: 0.42, 距离: 6.5, 剩余毫秒: 240_000, 结果: null, 鱼种: null });
  assert.ok(条);
  assert.equal(条.类型, '钓鱼');
  assert.equal(条.标题, 取文本('玩法.钓鱼'));
  assert.equal(取值(条, '玩法状态.钓鱼.阶段'), 取文本('玩法状态.钓鱼.阶段.咬钩窗口'));
  assert.equal(取值(条, '玩法状态.钓鱼.张力'), 取文本('玩法状态.钓鱼.张力值').replace('{n}', '42'));
  assert.equal(取值(条, '玩法状态.钓鱼.距离'), 取文本('玩法状态.钓鱼.距离值').replace('{n}', '6.5'));
  assert.equal(条.行.some(项 => 项.标签 === 取文本('玩法状态.钓鱼.鱼种')), false);
  assert.equal(条.收尾, null);
  const 钓获 = 钓鱼状态条({ 阶段: '结束', 张力: 0.1, 距离: 0, 剩余毫秒: 0, 结果: '钓获', 鱼种: { 名称key: '鱼.旗鱼', 体重克: 18000 } });
  assert.equal(取值(钓获, '玩法状态.钓鱼.鱼种'), 取文本('鱼.旗鱼'));
  assert.equal(钓获?.收尾, '成功');
  const 断线 = 钓鱼状态条({ 阶段: '结束', 张力: 1.2, 距离: 5, 剩余毫秒: 0, 结果: '断线' });
  assert.equal(断线?.收尾, '失败');
  assert.equal(钓鱼状态条(null), null);
});
test('台球状态条_上一杆按逐杆明细显示进袋空杆与犯规', () => {
  const 明细 = { 击球序号: 9, 手: '我' as const, 进袋: [{ 号: 3, 球型: '全色' as const, 袋: '上中' as const }], 空杆: false, 犯规: [], 首碰: 3, 换手: false };
  assert.equal(
    取值(台球状态条(造台球({ 上一杆: 明细 })), '玩法状态.台球.上一杆'),
    取文本('玩法状态.台球.进袋').replace('{球}', '3')
  );
  const 空杆文本 = 取值(台球状态条(造台球({ 上一杆: { ...明细, 进袋: [], 空杆: true, 犯规: ['空杆' as const] } })), '玩法状态.台球.上一杆');
  assert.ok(空杆文本.includes(取文本('玩法状态.台球.空杆')));
  assert.ok(空杆文本.includes(取文本('玩法状态.台球.犯规项').replace('{原因}', '空杆')));
  assert.equal(
    取值(台球状态条(造台球({ 上一杆: null, 逐杆: [] })), '玩法状态.台球.上一杆'),
    取文本('玩法状态.不可得')
  );
});

test('高尔夫状态条_风按服务端风向风力显示', () => {
  const 北 = 高尔夫状态条(造高尔夫({ 风向弧度: 0, 风力: 2.5 }));
  assert.equal(
    取值(北, '玩法状态.高尔夫.风'),
    取文本('玩法状态.高尔夫.风值').replace('{向}', 取文本('玩法状态.风向.北')).replace('{力}', '2.5')
  );
  const 东 = 高尔夫状态条(造高尔夫({ 风向弧度: Math.PI / 2, 风力: 1 }));
  assert.equal(
    取值(东, '玩法状态.高尔夫.风'),
    取文本('玩法状态.高尔夫.风值').replace('{向}', 取文本('玩法状态.风向.东')).replace('{力}', '1.0')
  );
});

test('竞速状态条_名次与车距按服务端字段显示', () => {
  const 数据 = 竞速状态条(造竞速({ 名次: 2, 参赛人数: 6, 前车差距米: 12.4, 后车差距米: 3 }));
  assert.equal(
    取值(数据, '玩法状态.竞速.名次'),
    取文本('玩法状态.竞速.名次值').replace('{名}', '2').replace('{总}', '6')
  );
  assert.equal(
    取值(数据, '玩法状态.竞速.差距'),
    `${取文本('玩法状态.竞速.前车差').replace('{n}', '12.4')} · ${取文本('玩法状态.竞速.后车差').replace('{n}', '3.0')}`
  );
  assert.equal(取值(竞速状态条(造竞速()), '玩法状态.竞速.名次'), 取文本('玩法状态.不可得'));
});

