import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 手机应用注册表, 手机页面栈, 手机焦点, 手机手柄, 铃声设置, 银行资产状态, 资讯条目, 图文条目, 计算任务进度, 计算银行档位金额, 银行档位可用, 银行金额档位, 任务类型键 } from '../../client/gameplay/手机应用.js';
import { 规范化任务快照 } from '../../client/gameplay/世界客户端.js';
import { 任务定义表 } from '../../shared/domain/任务领域.js';
import { 存取参数 } from '../../shared/domain/经济领域.js';
import { 文本 as 中文 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文 } from '../../client/locales/en-US.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 中文表: Record<string, string> = 中文;
const 英文表: Record<string, string> = 英文;

test('手机应用注册表_包含全部页面且拒绝未知编号', () => {
  const 注册表 = new 手机应用注册表();
  assert.deepEqual(注册表.列表().map(应用 => 应用.编号), ['photos', 'friends', 'missions', 'travel', 'camera', 'news', 'ringtones', 'bank', 'stats', 'shorts', 'music', 'map', 'messages', 'mail']);
  assert.equal(注册表.获取('news')?.标题键, '手机.新闻');
  assert.equal(注册表.获取('missing'), undefined);
});

test('手机页面栈_正文返回列表再返回首页且保留滚动位置', () => {
  const 页面栈 = new 手机页面栈();
  页面栈.打开('news');
  页面栈.打开('news', 'article-1');
  assert.deepEqual(页面栈.当前(), { 应用: 'news', 参数: 'article-1' });
  assert.equal(页面栈.历史().length, 3);
  assert.equal(页面栈.返回(), true);
  assert.deepEqual(页面栈.当前(), { 应用: 'news', 参数: undefined });
  assert.equal(页面栈.历史().length, 2);
  assert.equal(页面栈.返回(), true);
  assert.deepEqual(页面栈.当前(), { 应用: 'home' });
  assert.equal(页面栈.返回(), false);
});

test('手机页面栈_打开相同应用新正文不无限堆叠且重置不会越界', () => {
  const 页面栈 = new 手机页面栈();
  页面栈.打开('news', 'article-1');
  页面栈.打开('news', 'article-2');
  assert.equal(页面栈.历史().length, 3);
  页面栈.打开('photos');
  assert.equal(页面栈.历史().length, 4);
  页面栈.重置();
  assert.deepEqual(页面栈.当前(), { 应用: 'home' });
  assert.equal(页面栈.历史().length, 1);
});

test('手机页面栈_反复打开正文不超过三十二层', () => {
  const 页面栈 = new 手机页面栈();
  for (let index = 0; index < 1000; index++) 页面栈.打开(index % 2 ? 'news' : 'bank', index % 2 ? `article-${index % 3}` : undefined);
  assert.ok(页面栈.历史().length <= 32);
});

test('手机焦点_上下循环确认当前项并处理空列表', () => {
  const 已确认: number[] = [];
  const 焦点 = new 手机焦点(3, 序号 => 已确认.push(序号));
  assert.equal(焦点.当前(), 0);
  焦点.下();
  assert.equal(焦点.当前(), 1);
  焦点.下();
  焦点.下();
  assert.equal(焦点.当前(), 0);
  焦点.上();
  assert.equal(焦点.当前(), 2);
  焦点.确认();
  assert.deepEqual(已确认, [2]);
  焦点.设置数量(0);
  焦点.下();
  焦点.确认();
  assert.equal(焦点.当前(), 0);
  assert.deepEqual(已确认, [2]);
});

test('铃声设置_单选持久化并能从存储恢复', () => {
  const 数据 = new Map<string, string>();
  const 存储 = { 读取: (键: string) => 数据.get(键) ?? null, 保存: (键: string, 值: string) => { 数据.set(键, 值); } };
  const 设置 = new 铃声设置(存储);
  assert.equal(设置.当前(), 'dawn');
  设置.设置('pulse');
  assert.equal(new 铃声设置(存储).当前(), 'pulse');
  设置.设置('missing');
  assert.equal(设置.当前(), 'pulse');
  数据.set('leonida.phone.ringtone', 'broken');
  assert.equal(new 铃声设置(存储).当前(), 'dawn');
});

test('银行资产状态_只接受服务端非负整数现金且离线隐藏金额', () => {
  const 状态 = new 银行资产状态();
  assert.equal(状态.可见金额(), null);
  状态.更新({ cash: 1234, bank: 5000 });
  assert.equal(状态.可见金额(), 1234);
  assert.equal(状态.可见存款(), 5000);
  状态.更新({ cash: -1, bank: 1 });
  assert.equal(状态.状态(), 'error');
  assert.equal(状态.可见金额(), null);
  状态.更新({ cash: 88, bank: 22 });
  状态.离线();
  assert.equal(状态.状态(), 'offline');
  assert.equal(状态.可见金额(), null);
  状态.更新({ cash: Number.NaN, bank: 0 });
  assert.equal(状态.状态(), 'error');
});

test('手机手柄_方向确认返回只在按下沿触发且松开重置', () => {
  const 手柄 = new 手机手柄();
  const 无按键: boolean[] = [];
  assert.equal(手柄.更新(无按键), null);
  const 下 = Array(17).fill(false);
  下[13] = true;
  assert.equal(手柄.更新(下), 'down');
  assert.equal(手柄.更新(下), null);
  assert.equal(手柄.更新(无按键), null);
  const 上 = Array(17).fill(false);
  上[12] = true;
  assert.equal(手柄.更新(上), 'up');
  手柄.重置();
  assert.equal(手柄.更新(上), 'up');
  无按键[0] = true;
  assert.equal(手柄.更新(无按键), 'confirm');
  无按键[0] = false;
  无按键[1] = true;
  手柄.重置();
  assert.equal(手柄.更新(无按键), 'back');
});

test('手机手柄_同时按下方向与确认各自独立触发', () => {
  const 手柄 = new 手机手柄();
  const 按键 = Array(17).fill(false);
  按键[12] = true;
  按键[0] = true;
  assert.equal(手柄.更新(按键), 'up');
  assert.equal(手柄.更新(按键), 'confirm');
  assert.equal(手柄.更新(按键), null);
  按键[12] = false;
  assert.equal(手柄.更新(按键), null);
});

test('手机资讯与图文流_引用真实任务和存在的本地媒体且无视频伪装', () => {
  assert.equal(资讯条目.length, 3);
  assert.equal(图文条目.length, 3);
  for (const 条目 of 资讯条目) {
    assert.ok(任务定义表[条目.任务编号]);
    assert.notEqual(中文表[条目.标题键], undefined);
    assert.notEqual(英文表[条目.标题键], undefined);
    assert.notEqual(中文表[条目.正文键], undefined);
    assert.notEqual(英文表[条目.正文键], undefined);
  }
  for (const 条目 of 图文条目) {
    assert.ok(existsSync(`${项目根}public/${条目.图片}`));
    assert.notEqual(中文表[条目.标题键], undefined);
    assert.notEqual(英文表[条目.标题键], undefined);
    assert.equal(条目.视频, null);
  }
});

test('手机所有新增可见文案_两种语言键齐全且非英文键名', () => {
  const 源码 = readFileSync(`${项目根}client/gameplay/手机系统.ts`, 'utf8');
  const 键集 = new Set([...Object.keys(中文), ...Object.keys(英文)]);
  const 键 = [...源码.matchAll(/取文本\('([^']+)'\)/g)].map(结果 => 结果[1]);
  assert.ok(键.length >= 16);
  for (const 名 of 键) {
    assert.ok(键集.has(名), `缺少翻译：${名}`);
    assert.notEqual(中文表[名], undefined, `缺少中文：${名}`);
    assert.notEqual(英文表[名], undefined, `缺少英文：${名}`);
    if (名.startsWith('手机.')) assert.notEqual(中文表[名], 名);
    assert.notEqual(英文表[名], 名);
  }
});

test('任务进度_按状态换算当前步与总步数且拒绝非法数值', () => {
  assert.deepEqual(计算任务进度('available', 0, 3), { 当前: 0, 总数: 3 });
  assert.deepEqual(计算任务进度('active', 0, 3), { 当前: 1, 总数: 3 });
  assert.deepEqual(计算任务进度('active', 2, 3), { 当前: 3, 总数: 3 });
  assert.deepEqual(计算任务进度('completed', 0, 3), { 当前: 3, 总数: 3 });
  assert.deepEqual(计算任务进度('active', 99, 3), { 当前: 3, 总数: 3 });
  assert.deepEqual(计算任务进度('active', -5, 0), { 当前: 1, 总数: 1 });
  assert.deepEqual(计算任务进度('active', Number.NaN, Number.NaN), { 当前: 1, 总数: 1 });
  assert.deepEqual(计算任务进度('aborted', 0, 2), { 当前: 0, 总数: 2 });
});

test('银行档位_全部受单笔上限与可用余额约束', () => {
  assert.deepEqual(银行金额档位, [100, 1000, 10000, '全部']);
  assert.equal(计算银行档位金额(100, 5000, 存取参数.单笔上限), 100);
  assert.equal(计算银行档位金额(1000, 500, 存取参数.单笔上限), 1000);
  assert.equal(银行档位可用(1000, 500), false);
  assert.equal(银行档位可用(100, 500), true);
  assert.equal(银行档位可用(500, 500), true);
  assert.equal(银行档位可用(0, 500), false);
  assert.equal(计算银行档位金额(10000, 10000, 存取参数.单笔上限), 10000);
  assert.equal(计算银行档位金额('全部', 500, 存取参数.单笔上限), 500);
  assert.equal(计算银行档位金额('全部', 250000, 存取参数.单笔上限), 存取参数.单笔上限);
  assert.equal(计算银行档位金额('全部', 0, 存取参数.单笔上限), 0);
  assert.equal(计算银行档位金额('全部', Number.NaN, 存取参数.单笔上限), 0);
  assert.equal(计算银行档位金额(100, 500, 0), 0);
});

test('任务类型徽章_三种类型键齐全且未知类型回落主线', () => {
  assert.equal(任务类型键('主线'), '任务.类型.主线');
  assert.equal(任务类型键('陌生人'), '任务.类型.陌生人');
  assert.equal(任务类型键('抢劫'), '任务.类型.抢劫');
  assert.equal(任务类型键('未知'), '任务.类型.主线');
  for (const 键 of ['任务.类型.主线', '任务.类型.陌生人', '任务.类型.抢劫']) {
    assert.notEqual(中文表[键], undefined, `缺少中文：${键}`);
    assert.notEqual(英文表[键], undefined, `缺少英文：${键}`);
  }
});

test('任务快照_规范化类型章节前置与前置满足并夹紧步骤', () => {
  const 项 = 规范化任务快照({
    id: 'heist-pawn',
    titleKey: '任务.当铺夜话',
    descriptionKey: '任务.当铺夜话.描述',
    reward: 4000,
    status: 'available',
    steps: ['当铺抢收银台', '撬开当铺保险箱'],
    step: 0,
    类型: '抢劫',
    章节: 2,
    前置: ['heist-shop'],
    前置满足: false
  });
  assert.ok(项);
  assert.equal(项.类型, '抢劫');
  assert.equal(项.章节, 2);
  assert.deepEqual(项.前置, ['heist-shop']);
  assert.equal(项.前置满足, false);
  assert.equal(项.reward, 4000);
  assert.deepEqual(项.steps, ['当铺抢收银台', '撬开当铺保险箱']);

  const 夹紧 = 规范化任务快照({ id: 'welcome-vice-city', status: 'active', step: 99, steps: ['到达海滨', '与联系人见面'] });
  assert.ok(夹紧);
  assert.equal(夹紧.step, 2);
  assert.equal(夹紧.类型, '主线');
  assert.equal(夹紧.章节, 0);
  assert.deepEqual(夹紧.前置, []);
  assert.equal(夹紧.前置满足, true);

  const 回落 = 规范化任务快照({ id: 'heist-jewel', status: 'available', 类型: '未知', 章节: -3, 前置: ['heist-pawn'], 前置满足: false });
  assert.ok(回落);
  assert.equal(回落.类型, '抢劫');
  assert.equal(回落.章节, 3);
  assert.deepEqual(回落.前置, ['heist-pawn']);
  assert.equal(回落.前置满足, false);
  assert.equal(回落.titleKey, '任务.珠光银影');

  assert.equal(规范化任务快照(null), null);
  assert.equal(规范化任务快照({ id: '' }), null);
  assert.equal(规范化任务快照({ status: 'active' }), null);
});

test('手机系统源码_覆盖真实页面与资产接线且不伪造余额', () => {
  const 源码 = readFileSync(`${项目根}client/gameplay/手机系统.ts`, 'utf8');
  for (const 应用 of ['photos', 'friends', 'missions', 'travel', 'camera', 'news', 'ringtones', 'bank', 'shorts']) {
    assert.ok(源码.includes(`this.渲染${应用 === 'photos' ? '相册' : 应用 === 'friends' ? '好友' : 应用 === 'missions' ? '任务' : 应用 === 'travel' ? '出行' : 应用 === 'camera' ? '镜头' : 应用 === 'news' ? '新闻' : 应用 === 'ringtones' ? '铃声' : 应用 === 'bank' ? '银行' : '短视频'}(`), `缺少页面：${应用}`);
  }
  assert.ok(源码.includes('__leonidaSelfAssets'));
  assert.ok(源码.includes('this.银行在线'));
  assert.ok(源码.includes('可见存款'));
  assert.ok(!源码.includes('Math.random'));
  assert.ok(源码.includes('event.stopImmediatePropagation()'));
  assert.ok(源码.includes("'ArrowDown'"));
  assert.ok(源码.includes("'ArrowUp'"));
  assert.ok(源码.includes("意图.是(event, '确认')"));
  assert.ok(源码.includes("意图.是(event, '返回')"));
  assert.ok(!/event\.code === 'Key[A-Z]'/.test(源码));
  assert.ok(源码.includes('this.页面滚动'));
  assert.ok(源码.includes('任务列表()'));
  assert.ok(源码.includes('任务类型键'));
  assert.ok(源码.includes('计算任务进度'));
  assert.ok(源码.includes('任务.自动推进'));
  assert.ok(源码.includes('任务.前置未满足'));
  assert.ok(源码.includes('任务.无法重复完成'));
  assert.ok(源码.includes('银行存款'));
  assert.ok(源码.includes('银行取款'));
  assert.ok(源码.includes('计算银行档位金额'));
  assert.ok(源码.includes('银行.单笔上限提示'));
  assert.ok(源码.includes('银行.操作成功'));
  assert.ok(源码.includes('银行.操作失败'));
  assert.ok(源码.includes('leonida:action-rejected'));
  assert.ok(!源码.includes("取文本('手机.银行.现金余额')"));
  assert.ok(!源码.includes("取文本('手机.银行.银行存款')"));
  assert.ok(!源码.includes("'mission:complete'"));
  const 世界源码 = readFileSync(`${项目根}client/gameplay/世界客户端.ts`, 'utf8');
  assert.ok(世界源码.includes('bank:deposit'));
  assert.ok(世界源码.includes('bank:withdraw'));
  assert.ok(世界源码.includes('存取参数.单笔上限'));
  assert.ok(世界源码.includes('任务列表(): 任务快照项[]'));
  assert.ok(世界源码.includes('任务快照项'));
  assert.ok(世界源码.includes('leonida:missions'));
  assert.ok(世界源码.includes('leonida:action-rejected'));
  assert.ok(世界源码.includes('规范化任务快照'));
});

test('取款机与短视频文案_两套语言齐全且占位符一致', () => {
  const 键 = ['取款机.标题', '取款机.关闭', '取款机.靠近', '取款机.距离', '取款机.每分钟上限', '取款机.金额', '取款机.全部', '取款机.确认', '取款机.就绪', '取款机.提交中', '取款机.成功', '取款机.失败', '取款机.金额无效', '取款机.单笔超限', '取款机.余额不足', '取款机.窗口超限', '取款机.服务端拒绝', '取款机.离开', '取款机.离线', '取款机.便利店', '取款机.小银行', '取款机.大金库', '取款机.说明', '手机.短视频.本地派生', '手机.短视频.降级说明', '手机.短视频.进度', '手机.短视频.暂停', '手机.短视频.继续', '手机.短视频.上一帧', '手机.短视频.下一帧', '手机.短视频.素材', '手机.短视频.当前帧'];
  for (const 名称 of 键) {
    assert.notEqual(中文表[名称], undefined, `缺少中文：${名称}`);
    assert.notEqual(英文表[名称], undefined, `缺少英文：${名称}`);
    assert.notEqual(中文表[名称], 名称);
    assert.notEqual(英文表[名称], 名称);
  }
  assert.ok(中文表['取款机.靠近'].includes('{名称}'));
  assert.ok(英文表['取款机.靠近'].includes('{name}'));
  assert.ok(中文表['取款机.成功'].includes('{金额}'));
  assert.ok(英文表['取款机.成功'].includes('{amount}'));
  assert.ok(中文表['手机.短视频.进度'].includes('{当前}') && 中文表['手机.短视频.进度'].includes('{总数}'));
  assert.ok(英文表['手机.短视频.进度'].includes('{current}') && 英文表['手机.短视频.进度'].includes('{total}'));
});

test('手机系统源码_取款机与短视频接线复用真实协议且无硬编码文案', () => {
  const 源码 = readFileSync(`${项目根}client/gameplay/手机系统.ts`, 'utf8');
  for (const 片段 of ['银行取款', '取款校验', '最近取款机', 'atm-hint', 'atm-panel', 'leonida:location', 'leonida:atm-open', 'leonida:atm-close', '短视频播放器', 'phone-shorts-track', 'phone-shorts-toggle', '手机.短视频.本地派生', 'leonida:assets', 'leonida:action-rejected', 'leonida:offline']) assert.ok(源码.includes(片段), `缺少接线：${片段}`);
  assert.ok(!源码.includes('自动取款机'));
  assert.ok(!源码.includes('取款成功'));
  const 逻辑源码 = readFileSync(`${项目根}client/gameplay/手机应用.ts`, 'utf8');
  assert.ok(逻辑源码.includes('当前街区块派生的可玩数据'));
  assert.ok(逻辑源码.includes('取款窗口合计'));
  assert.ok(逻辑源码.includes('存取参数.窗口金额上限'));
  const 页面 = readFileSync(`${项目根}index.html`, 'utf8');
  assert.ok(页面.includes('id="atm-panel"'));
  assert.ok(页面.includes('id="atm-hint"'));
  assert.ok(页面.includes('data-i18n-aria="界面.取款机"'));
});
