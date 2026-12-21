import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  挑衅动作表, 挑衅分档表, 行人三态表, 挑衅参数, 挑衅说明,
  是挑衅动作, 是行人三态, 挑衅规格, 挑衅分值, 挑衅半径米, 挑衅冷却秒, 挑衅需车内,
  挑衅受理, 记恨推进, 三态判定, 台词可出, 台词键, 动作提示键, 挑衅反应判定, 应升格, 三态保持秒, 挑衅半径上限米
} from '../../shared/domain/挑衅领域.js';
import { 文本 as zhCN } from '../../client/locales/zh-CN.js';
import { 文本 as enUS } from '../../client/locales/en-US.js';

test('挑衅领域_五个动作三档齐全且参数唯一', () => {
  assert.deepEqual([...挑衅动作表], ['鸣笛短', '鸣笛长', '嘴炮', '竖中指', '轻击']);
  assert.deepEqual([...挑衅分档表], ['轻', '中', '重']);
  assert.deepEqual([...行人三态表], ['正常', '警惕', '激怒']);
  const 档位 = Object.fromEntries(挑衅动作表.map(动作 => [动作, 挑衅规格(动作).分档]));
  assert.deepEqual(档位, { 鸣笛短: '轻', 鸣笛长: '中', 嘴炮: '中', 竖中指: '中', 轻击: '重' });
  for (const 动作 of 挑衅动作表) {
    const 规格 = 挑衅规格(动作);
    assert.ok(规格.半径米 > 0, `${动作} 必须有半径`);
    assert.ok(规格.冷却秒 > 0, `${动作} 必须有冷却`);
    assert.equal(规格.分值 >= 1 && 规格.分值 <= 3, true);
    if (规格.分档 === '轻') assert.equal(规格.分值, 1);
    if (规格.分档 === '中') assert.equal(规格.分值, 2);
    if (规格.分档 === '重') assert.equal(规格.分值, 3);
  }
  assert.equal(挑衅需车内('鸣笛短'), true, '鸣笛必须在车内');
  assert.equal(挑衅需车内('鸣笛长'), true);
  assert.equal(挑衅需车内('嘴炮'), false);
  assert.equal(挑衅需车内('竖中指'), false);
  assert.equal(挑衅需车内('轻击'), false);
  assert.equal(挑衅半径米('鸣笛长') > 挑衅半径米('轻击'), true, '车鸣笛比贴身推搡传得远');
  assert.ok(挑衅半径米('嘴炮') >= 6, `嘴炮要能覆盖到身边的行人（≥6m），实测 ${挑衅半径米('嘴炮')}`);
  assert.ok(挑衅半径米('竖中指') >= 挑衅半径米('轻击'), '竖中指在街上挥得比贴身推搡远');
  assert.equal(挑衅冷却秒('竖中指') > 挑衅冷却秒('鸣笛短'), true);
  assert.equal(挑衅半径上限米(), Math.max(...挑衅动作表.map(挑衅半径米)));
  assert.equal(是挑衅动作('嘴炮'), true);
  assert.equal(是挑衅动作('敬礼'), false);
  assert.equal(是行人三态('警惕'), true);
  assert.equal(是行人三态('恐慌'), false);
  assert.deepEqual(Object.keys(挑衅说明), ['轻', '中', '重']);
});

test('挑衅领域_退化输入归一且不抛错', () => {
  assert.equal(挑衅规格('不存在'), 挑衅参数.动作.鸣笛短);
  assert.equal(挑衅分值(undefined), 1);
  assert.equal(挑衅受理({ 动作: '不存在' }).ok, false);
  assert.equal(挑衅受理({ 动作: '不存在' }).原因, '未知动作');
  assert.equal(挑衅受理({ 动作: '鸣笛短', 在载具: false }).原因, '需在车内');
  assert.equal(挑衅受理({ 动作: '嘴炮', 存活: false }).原因, '未存活');
  assert.equal(挑衅受理({ 动作: '嘴炮', 冷却余秒: 0.4 }).原因, '冷却中');
  assert.equal(挑衅受理({ 动作: '嘴炮', 冷却余秒: 0 }).ok, true);
  assert.equal(三态判定(undefined, undefined), '正常');
  assert.equal(记恨推进(undefined, undefined, undefined), 1);
  assert.equal(台词可出(undefined, undefined), true);
  assert.equal(台词键('乱写', '乱写', 9).startsWith('挑衅.台词.轻.怯懦.'), true);
});

test('挑衅领域_服务端受理口径按动作区分车内与冷却', () => {
  assert.equal(挑衅受理({ 动作: '鸣笛长', 在载具: true, 冷却余秒: 0 }).ok, true);
  assert.deepEqual(挑衅受理({ 动作: '鸣笛长', 在载具: true }), { ok: true, 动作: '鸣笛长', 分档: '中', 分值: 2, 原因: '受理' });
  assert.equal(挑衅受理({ 动作: '轻击', 冷却余秒: 0, 存活: true }).分档, '重');
  assert.equal(挑衅受理({ 动作: '鸣笛短', 在载具: false, 冷却余秒: 0 }).ok, false);
});

test('挑衅领域_记恨分按时间衰减并按性格偏置判定三态', () => {
  assert.equal(记恨推进(0, '鸣笛短', 5), 1);
  assert.equal(记恨推进(1, '鸣笛短', 5), 2);
  assert.equal(记恨推进(4, '嘴炮', 5), 6);
  assert.equal(记恨推进(4, '嘴炮', 挑衅参数.行人.记恨衰减秒 + 0.1), 5, '过一个衰减窗掉一分');
  assert.equal(记恨推进(4, '嘴炮', 挑衅参数.行人.记恨衰减秒 * 3), 3, '三个衰减窗掉三分再叠一档');
  assert.equal(记恨推进(0, '轻击', 1), 3);
  assert.equal(记恨推进(99, '轻击', 1), 12, '累计有上限');
  assert.equal(三态判定(0, '怯懦'), '正常');
  assert.equal(三态判定(2, '公民'), '警惕');
  assert.equal(三态判定(1, '强硬'), '警惕', '强硬性格 +1 偏置');
  assert.equal(三态判定(2, '怯懦'), '正常', '怯懦 -1 偏置');
  assert.equal(三态判定(5, '强硬'), '激怒');
  assert.equal(三态判定(5, '怯懦'), '警惕');
  assert.equal(三态保持秒('激怒') > 三态保持秒('警惕'), true, '激怒比警惕记得久');
  assert.equal(三态保持秒('正常'), 0);
});

test('挑衅领域_台词有硬上限与冷却', () => {
  const { 台词上限, 台词冷却秒 } = 挑衅参数.行人;
  assert.ok(台词上限 >= 2 && 台词上限 <= 4, '上限必须是个小整数（原版：每个 NPC 只有有限条辱骂台词）');
  assert.equal(台词可出(0, 99), true);
  assert.equal(台词可出(台词上限 - 1, 99), true);
  assert.equal(台词可出(台词上限, 99), false, '到上限后不得再出台词');
  assert.ok(台词冷却秒 >= 3, `台词冷却必须是可感知的秒级间隔，实测 ${台词冷却秒}`);
  assert.equal(台词可出(1, 台词冷却秒 - 0.01), false, '冷却中不得连刷');
  assert.equal(台词可出(1, 4.99), false, '冷却至少覆盖到 5 秒整');
  assert.equal(台词可出(1, 台词冷却秒), true);
  assert.equal(台词键('轻', '强硬', 0), '挑衅.台词.轻.强硬.1');
  assert.equal(台词键('重', '公民', 1), '挑衅.台词.重.公民.2');
  assert.equal(动作提示键('竖中指'), '挑衅.动作.竖中指');
});

test('挑衅领域_台词与动作文案双语齐全非空', () => {
  const 中文 = zhCN as unknown as Record<string, string>;
  const 英文 = enUS as unknown as Record<string, string>;
  const 键们: string[] = [];
  for (const 动作 of 挑衅动作表) 键们.push(动作提示键(动作));
  for (const 档 of 挑衅分档表) for (const 性格 of ['怯懦', '强硬', '好奇', '公民']) for (let i = 0; i < 2; i += 1) 键们.push(台词键(档, 性格, i));
  for (const 键 of 键们) {
    assert.equal(typeof 中文[键], 'string', `zh-CN 缺 ${键}`);
    assert.equal(typeof 英文[键], 'string', `en-US 缺 ${键}`);
    assert.ok(中文[键].length > 0, `zh-CN ${键} 不能为空`);
    assert.ok(英文[键].length > 0, `en-US ${键} 不能为空`);
    assert.notEqual(中文[键], 英文[键], `${键} 英文未翻译`);
  }
  const 全部 = 键们.map(键 => 中文[键]);
  for (const 性格 of ['怯懦', '强硬', '好奇', '公民']) {
    const 轻 = 中文[台词键('轻', 性格, 0)];
    const 重 = 中文[台词键('重', 性格, 0)];
    assert.notEqual(轻, 重, `${性格} 的轻/重台词必须可区分`);
  }
  assert.ok(new Set(全部).size >= 键们.length - 2, '台词文案不应大量重复');
});

test('挑衅领域_轻重三档的反应表现各自可观察', () => {
  const 轻 = 挑衅反应判定({ 动作: '鸣笛短', 性格: '强硬', 三态: '正常' });
  assert.equal(轻.表现, '侧目');
  assert.equal(轻.面向玩家, true, '轻档要抬头看过来');
  assert.equal(轻.速度倍率, 1, '轻档不改速度');
  assert.equal(轻.回敬手势, false);
  const 中怯 = 挑衅反应判定({ 动作: '嘴炮', 性格: '怯懦', 三态: '警惕' });
  assert.equal(中怯.表现, '走开', '怯懦中档转身走开');
  assert.ok(中怯.速度倍率 > 1, '走开必须加速');
  assert.equal(中怯.面向玩家, false, '走开是背离玩家');
  const 中廊 = 挑衅反应判定({ 动作: '竖中指', 性格: '公民', 三态: '警惕', 在走廊: true });
  assert.equal(中廊.表现, '绕行', '走廊内改绕行');
  const 中怒 = 挑衅反应判定({ 动作: '嘴炮', 性格: '强硬', 三态: '激怒' });
  assert.equal(中怒.表现, '回嘴', '已激怒的人中档直接回嘴');
  assert.equal(中怒.回敬手势, true);
  const 重 = 挑衅反应判定({ 动作: '轻击', 性格: '强硬', 三态: '激怒', 有同伴: true });
  assert.equal(重.表现, '叫同伴');
  assert.equal(重.报警, false, '叫来同伴的强硬分子不再报警');
  const 重独 = 挑衅反应判定({ 动作: '轻击', 性格: '强硬', 三态: '激怒' });
  assert.equal(重独.表现, '回嘴');
  assert.equal(重独.报警, true, '落单的强硬分子报警');
  const 重公民 = 挑衅反应判定({ 动作: '轻击', 性格: '公民', 三态: '激怒', 有同伴: false });
  assert.equal(重公民.报警, true, '公民被推搡后报警');
  assert.equal(重公民.表现, '回嘴');
  const 重怯 = 挑衅反应判定({ 动作: '轻击', 性格: '怯懦', 三态: '激怒', 有同伴: true });
  assert.equal(重怯.表现, '回嘴', '怯懦不叫同伴');
  assert.equal(重怯.报警, false);
});

test('挑衅领域_反复挑衅同一行人会升格', () => {
  assert.equal(应升格(0, 1), false);
  assert.equal(应升格(挑衅参数.行人.升格次数 - 2, 1), false);
  assert.equal(应升格(挑衅参数.行人.升格次数 - 1, 1), true, `第 ${挑衅参数.行人.升格次数} 次挑衅必须升格`);
  assert.equal(应升格(挑衅参数.行人.升格次数 - 1, 挑衅参数.行人.升格窗秒 + 5), false, '窗口外不升格');
});

test('挑衅领域_服务端与客户端共用同一参数表', () => {
  const 领域源 = readFileSync(new URL('../../shared/domain/挑衅领域.ts', import.meta.url), 'utf8');
  const 房间源 = readFileSync(new URL('../../server/world/世界房间.ts', import.meta.url), 'utf8');
  const 交通源 = readFileSync(new URL('../../client/world/js/交通.js', import.meta.url), 'utf8');
  const 行人源 = readFileSync(new URL('../../client/world/js/行人系统.js', import.meta.url), 'utf8');
  assert.ok(/挑衅参数\s*=\s*Object\.freeze/.test(领域源), '参数必须在领域里冻结为唯一真源');
  for (const 源 of [房间源, 交通源, 行人源]) {
    assert.ok(源.includes('挑衅领域.js'), '服务端与客户端都必须从挑衅领域取参数');
    assert.ok(!/挑衅上限|挑衅MAGIC/.test(源), '不得在消费方另立常数');
  }
  assert.ok(房间源.includes('street:provoked'), '服务端必须广播挑衅事件');
  assert.ok(交通源.includes("'street:provoke'"), '客户端必须上报挑衅');
  assert.ok(/类型 === 'street:provoked'\)\s*挑衅反应\(/.test(行人源), '行人系统必须只在收到服务端回包时驱动挑衅反应');
  assert.ok(!/玩家持武器\(\)/.test(交通源), '旧的「持武器即算挑衅」反推必须删除');
});
