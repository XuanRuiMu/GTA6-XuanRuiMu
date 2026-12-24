import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 手机应用注册表, 手机页面栈, 手机焦点, 手机手柄, 铃声设置, 银行资产状态, 资讯条目, 计算任务进度, 计算银行档位金额, 银行档位可用, 银行金额档位, 任务类型键 } from '../../client/gameplay/手机应用.js';
import { 规范化任务快照 } from '../../client/gameplay/世界客户端.js';
import { 任务定义表 } from '../../shared/domain/任务领域.js';
import { 存取参数 } from '../../shared/domain/经济领域.js';
import { 取文本 } from '../../client/locales/index.js';
import {
  生成新闻, 生成短视频, 筛选新闻, 估算行程, 出行参数, 出行方式表, 短信线程表, 线程消息列表, 线程未读数, 当前线程选项, 推进线程, 规范化线程存档,
  信件表, 铃声表, 播放合成铃声, 规整流水, 追加流水, 推断流水种类, 流水上限, 规整自定义标记, 新增标记, 删除标记, 自定义标记上限,
  相册分组, 建好友行, 规整应用顺序, 移动应用, 移动应用到, 分页应用, 搜索应用, 聚合通知, 未读通知数, 最近地点,
  规整镜头设置, 滤镜样式, 镜头滤镜表, 默认镜头设置, 电台视图列表, 默认应用顺序, 应用品牌表
} from '../../client/gameplay/手机数据.js';
import { 切换集合, 未读信件数, 可见信件, 规整邮件状态 } from '../../client/gameplay/手机消息.js';
import { 触控下限 } from '../../client/gameplay/手机前端.js';
import { 文本 as 中文 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文 } from '../../client/locales/en-US.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 中文表: Record<string, string> = 中文;
const 英文表: Record<string, string> = 英文;
const 手机文案键 = Object.keys(中文表).filter((键) => 键.startsWith('手机.') || 键.startsWith('银行.'));
const 占位符名 = (文本: string): string[] => [...文本.matchAll(/\{[^}]+\}/g)].map((结果) => 结果[0]).sort();

test('手机应用注册表_包含全部页面且拒绝未知编号', () => {
  const 注册表 = new 手机应用注册表();
  assert.deepEqual(注册表.列表().map(应用 => 应用.编号), ['photos', 'friends', 'missions', 'travel', 'camera', 'news', 'ringtones', 'bank', 'shorts', 'music', 'map', 'messages', 'mail', 'weather', 'bulletin', 'magazine', 'waink']);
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

test('手机资讯_引用真实任务且两种语言齐全', () => {
  assert.equal(资讯条目.length, 3);
  for (const 条目 of 资讯条目) {
    assert.ok(任务定义表[条目.任务编号]);
    assert.notEqual(中文表[条目.标题键], undefined);
    assert.notEqual(英文表[条目.标题键], undefined);
    assert.notEqual(中文表[条目.正文键], undefined);
    assert.notEqual(英文表[条目.正文键], undefined);
  }
});

test('手机所有新增可见文案_两种语言键齐全且非英文键名', () => {
  const 源码 = readFileSync(`${项目根}client/gameplay/手机系统.ts`, 'utf8');
  const 数据源码 = readFileSync(`${项目根}client/gameplay/手机数据.ts`, 'utf8');
  const 已发布 = (键: string): boolean => 中文表[键] !== undefined;
  const 取中文 = (键: string): string | undefined => 中文表[键];
  const 取英文 = (键: string): string | undefined => 英文表[键];
  const 键 = [...源码.matchAll(/取文本\('([^']+)'\)/g)].map(结果 => 结果[1]);
  assert.ok(键.length >= 16);
  for (const 名 of 键) {
    assert.ok(已发布(名), `缺少翻译：${名}`);
    assert.notEqual(取中文(名), undefined, `缺少中文：${名}`);
    assert.notEqual(取英文(名), undefined, `缺少英文：${名}`);
    if (名.startsWith('手机.')) assert.notEqual(取中文(名), 名);
    assert.notEqual(取英文(名), 名);
  }
  const 数据键 = [...数据源码.matchAll(/'((?:手机|银行|地点|好友|统计|音乐)\.[\w一-龥.]+)'/g)].map(结果 => 结果[1]);
  for (const 名 of 数据键) {
    assert.ok(已发布(名), `数据表缺少翻译：${名}`);
    assert.notEqual(取英文(名), 名, `数据表缺少英文：${名}`);
  }
  for (const 名 of 手机文案键) {
    const 中文值 = 中文表[名];
    const 英文值 = 英文表[名];
    assert.notEqual(英文值, undefined, `缺少英文：${名}`);
    assert.notEqual(中文值, '', `文案为空：${名}`);
    assert.notEqual(英文值, '', `文案为空：${名}`);
    assert.notEqual(中文值, 名, `中文回退成键名：${名}`);
    assert.notEqual(英文值, 名, `英文回退成键名：${名}`);
    assert.equal(占位符名(英文值).length, 占位符名(中文值).length, `占位符数量不一致：${名}`);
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
  const 键 = ['取款机.标题', '取款机.关闭', '取款机.靠近', '取款机.距离', '取款机.每分钟上限', '取款机.金额', '取款机.全部', '取款机.确认', '取款机.就绪', '取款机.提交中', '取款机.成功', '取款机.失败', '取款机.金额无效', '取款机.单笔超限', '取款机.余额不足', '取款机.窗口超限', '取款机.服务端拒绝', '取款机.离开', '取款机.离线', '取款机.便利店', '取款机.小银行', '取款机.大金库', '手机.短视频.进度', '手机.短视频.暂停', '手机.短视频.继续', '手机.短视频.上一帧', '手机.短视频.下一帧', '手机.短视频.当前帧'];
  for (const 已删 of ['取款机.说明', '手机.短视频.本地派生', '手机.短视频.降级说明', '手机.短视频.素材']) assert.equal(中文表[已删], undefined, `实现细节不应出现：${已删}`);
  for (const 名称 of 键) {
    assert.notEqual(中文表[名称], undefined, `缺少中文：${名称}`);
    assert.notEqual(英文表[名称], undefined, `缺少英文：${名称}`);
    assert.notEqual(中文表[名称], 名称);
    assert.notEqual(英文表[名称], 名称);
  }
  assert.ok(中文表['取款机.靠近'].includes('{名称}'));
  assert.ok(英文表['取款机.靠近'].includes('{名称}'));
  assert.ok(中文表['取款机.成功'].includes('{金额}'));
  assert.ok(英文表['取款机.成功'].includes('{金额}'));
  assert.ok(中文表['手机.短视频.进度'].includes('{当前}') && 中文表['手机.短视频.进度'].includes('{总数}'));
  assert.ok(英文表['手机.短视频.进度'].includes('{当前}') && 英文表['手机.短视频.进度'].includes('{总数}'));
});

test('手机系统源码_取款机与短视频接线复用真实协议且无硬编码文案', () => {
  const 源码 = readFileSync(`${项目根}client/gameplay/手机系统.ts`, 'utf8');
  for (const 片段 of ['银行取款', '取款校验', '最近取款机', 'atm-hint', 'atm-panel', 'leonida:location', 'leonida:atm-open', 'leonida:atm-close', '短视频播放器', 'phone-shorts-track', 'phone-shorts-toggle', 'leonida:assets', 'leonida:action-rejected', 'leonida:offline', 'phone-shorts-comments', 'phone-shorts-send', '手机.短视频.评论', '手机.短视频.发送']) assert.ok(源码.includes(片段), `缺少接线：${片段}`);
  for (const 已删 of ['手机.短视频.本地派生', '手机.短视频.降级说明', '手机.短视频.素材']) assert.ok(!源码.includes(已删), `实现细节不应出现：${已删}`);
  assert.ok(!源码.includes('自动取款机'));
  assert.ok(!源码.includes('取款成功'));
  const 逻辑源码 = readFileSync(`${项目根}client/gameplay/手机应用.ts`, 'utf8');
  assert.ok(!逻辑源码.includes('当前街区块派生的可玩数据'));
  assert.ok(逻辑源码.includes('取款校验'));
  assert.ok(逻辑源码.includes('取款窗口合计'));
  assert.ok(逻辑源码.includes('存取参数.窗口金额上限'));
  const 页面 = readFileSync(`${项目根}index.html`, 'utf8');
  assert.ok(页面.includes('id="atm-panel"'));
  assert.ok(页面.includes('id="atm-hint"'));
  assert.ok(页面.includes('data-i18n-aria="界面.取款机"'));
});

test('新闻生成_同种子同事件输出一致且按时间倒序', () => {
  const 事件 = [
    { type: 'rob:escaped', 时间: 9000, 地点键: '地点.海滨' },
    { type: 'vehicle:hit', 时间: 8000, 地点键: '地点.市中心' },
    { type: 'wanted:statewide', 时间: 7000, 地点键: '地点.公园' },
    { type: 'random:scene', 时间: 6000, 地点键: '地点.码头' },
    { type: 'rob:started', 时间: 5000, 地点键: '地点.郊区' },
    { type: 'vehicle:exploded', 时间: 4000, 地点键: '地点.停机坪' },
    { type: 'police:arrest', 时间: 3000, 地点键: '地点.海滨' },
    { type: 'dive:discovered', 时间: 2000, 地点键: '地点.码头' }
  ];
  const 甲 = 生成新闻(42, 事件, 10000);
  const 乙 = 生成新闻(42, 事件, 999999);
  assert.equal(甲.length, 8);
  assert.deepEqual(甲, 乙);
  assert.equal(甲[0].时间, 9000);
  assert.ok(甲.every((项, 序号) => 序号 === 0 || 甲[序号 - 1].时间 >= 项.时间));
  const 丙 = 生成新闻(43, 事件, 10000);
  assert.notDeepEqual(丙.map(项 => 项.标题键), 甲.map(项 => 项.标题键));
  assert.equal(生成新闻(42, [{ type: '未知事件' }], 1).length, 0);
});

test('新闻筛选_类别与关键词同时生效', () => {
  const 事件 = [
    { type: 'rob:escaped', 时间: 900, 地点键: '地点.海滨' },
    { type: 'vehicle:hit', 时间: 800, 地点键: '地点.市中心' },
    { type: 'rob:failed', 时间: 700, 地点键: '地点.市中心' }
  ];
  const 全部 = 生成新闻(5, 事件, 1000);
  const 抢劫 = 筛选新闻(全部, '抢劫', '', 取文本, 键 => 取文本(键));
  assert.equal(抢劫.length, 2);
  assert.ok(抢劫.every(项 => 项.类别 === '抢劫'));
  const 关键词 = 筛选新闻(全部, '全部', '海滨', 取文本, 键 => 取文本(键));
  assert.equal(关键词.length, 1);
  assert.equal(关键词[0].地点键, '地点.海滨');
  assert.equal(筛选新闻(全部, '全部', '不存在的词', 取文本, 键 => 取文本(键)).length, 0);
});

test('出行车费_距离与方式加价都单调递增且按取整单位', () => {
  const 近 = 估算行程({ x: 0, z: 0 }, { x: 300, z: 0 });
  const 远 = 估算行程({ x: 0, z: 0 }, { x: 3000, z: 0 });
  assert.ok(远.车费 > 近.车费);
  assert.ok(远.分钟 >= 近.分钟);
  assert.ok(近.分钟 >= 出行参数.最短分钟);
  assert.equal(近.车费 % 出行参数.取整, 0);
  assert.equal(近.距离米, 300);
  const 网约 = 估算行程({ x: 0, z: 0 }, { x: 3000, z: 0 }, 出行方式表[1].加价);
  assert.ok(网约.车费 > 远.车费);
  assert.ok(估算行程({ x: 0, z: 0 }, { x: 0, z: 0 }).车费 >= 出行参数.起步价);
  assert.ok(估算行程({ x: Number.NaN, z: 0 }, { x: 10, z: 0 }).车费 >= 出行参数.起步价);
});

test('短信线程_十二条线程各有六步且回复推进未读归零', () => {
  assert.equal(短信线程表.length, 12);
  for (const 线程 of 短信线程表) {
    assert.equal(线程.步骤.length, 6, `线程步数：${线程.编号}`);
    for (const 步骤 of 线程.步骤) assert.ok(步骤.选项.length >= 2, `选项不足：${步骤.正文键}`);
    for (const 步骤 of 线程.步骤) assert.notEqual(中文表[步骤.正文键], undefined);
  }
  const 线程 = 短信线程表[0];
  let 存档 = 规范化线程存档({});
  assert.equal(线程未读数(线程, 存档), 1);
  assert.equal(当前线程选项(线程, 存档).length, 2);
  const 第一 = 推进线程(线程, 存档, 0, 1000);
  存档 = 第一.表;
  assert.equal(第一.追加.length, 1);
  assert.equal(第一.追加[0].来自, '我');
  assert.equal(线程未读数(线程, 存档), 0);
  const 未读态 = { ...存档, [线程.编号]: { ...存档[线程.编号], 已读阶段: 0 } };
  assert.equal(线程未读数(线程, 未读态), 2);
  assert.equal(线程消息列表(线程, 存档).length, 3);
  assert.deepEqual(当前线程选项(线程, 存档).length, 2);
  for (let 次 = 1; 次 <= 6; 次++) 存档 = 推进线程(线程, 存档, 0, 1000 + 次).表;
  assert.equal(线程消息列表(线程, 存档).length, 12);
  assert.equal(当前线程选项(线程, 存档).length, 0);
  const 末次 = 线程.步骤[5].选项[0].动作;
  assert.ok(末次 && 末次.种类 === '任务');
});

test('短信线程_存档规整拒绝越界并保留回复序号', () => {
  const 规整 = 规范化线程存档({ '线程-甲': { 阶段: 99, 已读阶段: 99, 已回复: [0, 1, 'x', 2] } });
  assert.equal(规整['线程-甲'].阶段, 5);
  assert.equal(规整['线程-甲'].已读阶段, 6);
  assert.deepEqual(规整['线程-甲'].已回复, [0, 1, 2]);
  assert.deepEqual(规范化线程存档(null), {});
});

test('邮件_十一封信覆盖三类且带附件', () => {
  assert.equal(信件表.length, 11);
  assert.deepEqual([...new Set(信件表.map(项 => 项.类别))].sort(), ['剧情', '广告', '通知'].sort());
  assert.equal(信件表.filter(项 => 项.附件?.种类 === '照片').length, 2);
  assert.ok(信件表.filter(项 => 项.附件?.种类 === '优惠券').length >= 2);
  for (const 项 of 信件表) {
    assert.notEqual(中文表[项.标题键], undefined, 项.标题键);
    assert.notEqual(英文表[项.标题键], undefined, 项.标题键);
  }
  const 编号 = 信件表.map(项 => 项.编号);
  let 状态 = 规整邮件状态({ 已读: [编号[0]], 归档: [], 已删: [] });
  assert.equal(未读信件数(编号, 状态), 10);
  状态 = { ...状态, 已删: [编号[1]] };
  assert.equal(未读信件数(编号, 状态), 9);
  assert.equal(可见信件(编号, 状态, false).length, 10);
  状态 = { ...状态, 归档: [编号[2]] };
  assert.deepEqual(可见信件(编号, 状态, true), [编号[2]]);
  assert.deepEqual(切换集合([编号[0]], 编号[0]), []);
});

test('铃声_八种合成参数合法且可按音符创建振荡器', () => {
  assert.equal(铃声表.length, 8);
  for (const 定义 of 铃声表) {
    assert.ok(定义.音符.length >= 4, 定义.编号);
    assert.ok(定义.每音毫秒 >= 50 && 定义.间隙毫秒 >= 0, 定义.编号);
    assert.ok(['sine', 'square', 'sawtooth', 'triangle'].includes(定义.波形), 定义.编号);
    assert.notEqual(中文表[定义.名称键], undefined, 定义.名称键);
  }
  let 创建数 = 0;
  const 上下文 = {
    currentTime: 0,
    destination: {},
    createOscillator: () => {
      创建数 += 1;
      return { type: '', frequency: { value: 0 }, connect: () => undefined, start: () => {}, stop: () => {}, disconnect: () => {}, onended: null };
    },
    createGain: () => ({ gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => undefined, disconnect: () => {} })
  };
  const 停止 = 播放合成铃声(上下文, 铃声表[3], 0.1);
  assert.equal(创建数, 铃声表[3].音符.length);
  停止();
  assert.equal(铃声表[3].编号, 'chime');
});

test('银行流水_种类推断与五十条上限', () => {
  assert.equal(推断流水种类(-100, 100), '存入');
  assert.equal(推断流水种类(100, -100), '取出');
  assert.equal(推断流水种类(50, 0), '收入');
  assert.equal(推断流水种类(-50, 0), '支出');
  assert.equal(推断流水种类(10, 20), '转账');
  assert.equal(推断流水种类(0, 0), null);
  let 列表 = 规整流水([]);
  for (let 序号 = 0; 序号 < 60; 序号++) 列表 = 追加流水(列表, { 时间: 序号 + 1, 种类: '存入', 金额: 100, 余额: 1000 });
  assert.equal(列表.length, 流水上限);
  assert.equal(列表[0].时间, 60);
  const 规整 = 规整流水([{ 时间: 1, 种类: '存入', 金额: 10, 余额: 20 }, { 时间: 2, 种类: '怪', 金额: 10, 余额: 20 }, null]);
  assert.equal(规整.length, 1);
  assert.equal(规整[0].种类, '存入');
});

test('地图标记_增删与规整并限制上限', () => {
  assert.equal(自定义标记上限, 40);
  let 列表 = 规整自定义标记([{ 编号: 'a', 名称: '甲', x: 1, z: 2, 时间: 3 }, { 编号: '', x: 0, z: 0 }]);
  assert.equal(列表.length, 1);
  assert.equal(列表[0].名称, '甲');
  列表 = 新增标记(列表, { 编号: 'b', 名称: '乙', x: 5, z: 6, 时间: 4 });
  assert.deepEqual(列表.map(项 => 项.编号), ['b', 'a']);
  assert.deepEqual(删除标记(列表, 'b').map(项 => 项.编号), ['a']);
  let 大表: ReturnType<typeof 规整自定义标记> = [];
  for (let 序号 = 0; 序号 < 60; 序号++) 大表 = 新增标记(大表, { 编号: `m${序号}`, 名称: '', x: 0, z: 0, 时间: 序号 });
  assert.equal(大表.length, 自定义标记上限);
});

test('相册分组_按地点聚合且组内时间倒序', () => {
  const 条目 = [
    { id: '1', image: '', createdAt: 100, title: '', 地点键: '地点.海滨' },
    { id: '2', image: '', createdAt: 300, title: '', 地点键: '地点.海滨' },
    { id: '3', image: '', createdAt: 200, title: '', 地点键: '地点.公园' }
  ];
  const 组 = 相册分组(条目);
  assert.equal(组.length, 2);
  assert.equal(组[0].地点键, '地点.海滨');
  assert.deepEqual(组[0].条目.map(项 => 项.id), ['2', '1']);
  assert.equal(相册分组([]).length, 0);
});

test('好友行_在线优先且带区域与距离', () => {
  const 行 = 建好友行(
    [{ id: 'a', 名称: 'A', 在线: false }, { id: 'b', 名称: 'B', 在线: true }],
    [{ id: 'b', x: 0, z: 0 }],
    { x: 0, z: 0 },
    ['a'],
    { b: 0 },
    0
  );
  assert.equal(行[0].id, 'b');
  assert.equal(行[0].在线, true);
  assert.equal(行[0].距离米, 0);
  assert.ok(行[0].区域键.startsWith('地点.'));
  assert.equal(行[1].已屏蔽, true);
  assert.equal(行[1].最近同玩分钟, null);
  assert.equal(最近地点(0, 0).键.startsWith('地点.'), true);
});

test('主屏顺序_规整补全并支持移动分页搜索', () => {
  const 全部 = ['a', 'b', 'c'];
  assert.deepEqual(规整应用顺序(['b', 'x'], 全部), ['b', 'a', 'c']);
  assert.deepEqual(规整应用顺序(null, 全部), ['a', 'b', 'c']);
  assert.deepEqual(移动应用(['a', 'b', 'c'], 'b', -1), ['b', 'a', 'c']);
  assert.deepEqual(移动应用(['a', 'b', 'c'], 'a', -1), ['a', 'b', 'c']);
  assert.deepEqual(移动应用到(['a', 'b', 'c'], 'a', 2), ['b', 'c', 'a']);
  assert.deepEqual(分页应用(['a', 'b', 'c', 'd', 'e'], 2), [['a', 'b'], ['c', 'd'], ['e']]);
  assert.deepEqual(分页应用([], 2), [[]]);
  const 注册表 = new 手机应用注册表();
  const 条目 = 注册表.列表().map(应用 => ({ 编号: 应用.编号, 标题: 取文本(应用.标题键), 摘要: 取文本(应用.摘要键) }));
  for (const 语言 of [中文表, 英文表]) {
    const 标题 = 注册表.列表().map(应用 => 语言[应用.标题键]);
    const 本地条目 = 条目.map((项, 序号) => ({ ...项, 标题: 标题[序号], 摘要: 标题[序号] }));
    for (const 词 of 标题) {
      const 命中 = 搜索应用(本地条目, 词);
      assert.ok(命中.length >= 1, `搜索未命中：${词}`);
      assert.ok(命中.some(项 => 项.标题 === 词), `搜索结果不含：${词}`);
    }
  }
  assert.equal(搜索应用(条目, '').length, 注册表.列表().length);
  assert.equal(搜索应用(条目, '绝对不存在').length, 0);
});

test('通知聚合_分类计数与已读过滤', () => {
  const 通知 = 聚合通知({
    短信: [{ 编号: 't1', 标题: '卡尔', 预览: '活儿' }],
    任务: [{ id: 'm1', 标题: '任务' }],
    好友: [{ id: 'f1', 名称: 'B' }],
    新闻: [{ 编号: 'n1', 标题: '新闻' }],
    已读: ['任务:m1']
  });
  assert.equal(通知.length, 4);
  assert.equal(未读通知数(通知), 3);
  assert.deepEqual(通知.map(项 => 项.类别), ['短信', '任务', '好友', '新闻']);
  assert.equal(通知.find(项 => 项.类别 === '短信')?.应用, 'messages');
  assert.equal(聚合通知({ 短信: [], 任务: [], 好友: [], 新闻: [], 已读: [] }).length, 0);
});


test('镜头设置_滤镜表唯一且设置规整回落默认', () => {
  assert.equal(镜头滤镜表.length, 17);
  assert.equal(new Set(镜头滤镜表.map(项 => 项.编号)).size, 17);
  assert.equal(new Set(镜头滤镜表.map(项 => JSON.stringify(项.参数))).size, 17);
  assert.deepEqual(规整镜头设置(null), 默认镜头设置);
  assert.deepEqual(规整镜头设置({ 滤镜: '不存在的', 网格: 'yes', 定时秒: 7, 前置: 1 }), 默认镜头设置);
  const 设置 = 规整镜头设置({ 滤镜: '霓虹', 网格: true, 定时秒: 10, 前置: true });
  assert.equal(设置.滤镜, '霓虹');
  assert.equal(设置.定时秒, 10);
  assert.ok(滤镜样式('霓虹').includes('hue-rotate'));
  assert.equal(滤镜样式('不存在'), 'none');
});

test('电台视图_五台且收藏标记生效', () => {
  const 视图 = 电台视图列表([1, 3]);
  assert.equal(视图.length, 5);
  assert.deepEqual(视图.map(项 => 项.收藏), [false, true, false, true, false]);
  for (const 项 of 视图) {
    assert.notEqual(中文表[项.台标键], undefined, 项.台标键);
    assert.notEqual(中文表[项.曲目键], undefined, 项.曲目键);
  }
});

test('短视频_由真实事件生成且时长与点赞基数合法', () => {
  const 事件 = [
    { type: 'rob:escaped', 时间: 5000, 地点键: '地点.海滨' },
    { type: 'vehicle:impact', 时间: 4000, 地点键: '地点.市中心' },
    { type: 'police:tier', 时间: 3000, 地点键: '地点.公园' }
  ];
  const 流 = 生成短视频(9, 事件, 6000);
  assert.equal(流.length, 3);
  for (const 项 of 流) {
    assert.ok(项.时长毫秒 >= 3000 && 项.时长毫秒 <= 10000, 项.编号);
    assert.ok(项.点赞基数 >= 0);
    assert.ok(项.编号.startsWith('short-'));
  }
  assert.deepEqual(生成短视频(9, 事件, 6000), 流);
  assert.deepEqual(生成短视频(9, [], 6000), []);
});

test('默认顺序_十七应用全覆盖且与品牌表一致', () => {
  assert.equal(默认应用顺序.length, 17);
  assert.deepEqual([...默认应用顺序], 应用品牌表.map(项 => 项.编号));
  assert.deepEqual(new Set(默认应用顺序), new Set(new 手机应用注册表().列表().map(项 => 项.编号)));
  assert.equal(new Set(默认应用顺序).size, 17);
});

test('文案文件_手机与银行至少两百条中英文且与既有键区分', () => {
  assert.ok(手机文案键.length >= 200, `手机与银行文案只有 ${手机文案键.length} 条`);
  for (const 键 of 手机文案键) {
    const 中文值 = 中文表[键];
    const 英文值 = 英文表[键];
    assert.notEqual(英文值, undefined, `缺少英文：${键}`);
    assert.notEqual(中文值, 键, `中文回退成键名：${键}`);
    assert.notEqual(英文值, 键, `英文回退成键名：${键}`);
    assert.equal(占位符名(英文值).length, 占位符名(中文值).length, `占位符数量不一致：${键}`);
  }
  assert.ok(手机文案键.filter(键 => 键.startsWith('手机.') || 键.startsWith('银行.')).length >= 150);
});

test('触控目标_手机新增控件最小高度不低于可访问下限', () => {
  assert.equal(触控下限, 44);
  const 样式 = readFileSync(`${项目根}client/ui/gameplay.css`, 'utf8');
  const 选择器 = ['.phone-search', '.phone-segment-item', '.phone-pager-step', '.phone-reorder', '.phone-notify', '.phone-notification', '.phone-photo-open', '.phone-friend-main', '.phone-friend-invite', '.phone-friend-block', '.phone-travel-row', '.phone-ride-order', '.phone-travel-mode', '.phone-lens-shutter', '.phone-lens-album', '.phone-lens-preset', '.phone-news-row', '.phone-ringtone-play', '.phone-call-test', '.phone-bank-goal', '.phone-bank-refresh', '.phone-transfer-row', '.phone-radio-pick', '.phone-radio-fav', '.phone-reply', '.phone-mail-archive', '.phone-mail-delete', '.phone-shorts-like', '.phone-shorts-share', '.phone-shorts-prev', '.phone-shorts-next', '.phone-capture', '.phone-map-add', '.phone-map-custom-focus', '.phone-map-custom-delete'];
  for (const 名 of 选择器) {
    const 段集 = 样式.split(名).slice(1);
    const 段 = 段集.map(部分 => 部分.slice(0, 部分.indexOf('}') >= 0 ? 部分.indexOf('}') : 0)).find(文本 => /min-height/.test(文本));
    assert.ok(段, `缺少最小高度：${名}`);
    const 高度 = /min-height:\s*(\d+(?:\.\d+)?)px/.exec(段 as string);
    assert.ok(高度, `缺少最小高度：${名}`);
    assert.ok(Number(高度[1]) >= 触控下限, `触控目标过小：${名}`);
  }
  assert.ok(样式.includes('.phone-hint'));
});

test('出行占位符_渲染后不留花括号', () => {
  for (const 键 of ['手机.出行.跳过行程', '手机.出行.支付车费'] as const) {
    for (const 表 of [中文表, 英文表]) {
      const 原文 = 表[键];
      assert.ok(原文.includes('{车费}'), `占位符缺失：${键}`);
      const 渲染 = 原文.split('{车费}').join('$35');
      assert.ok(!/[{}]/.test(渲染), `残留花括号：${键}`);
    }
  }
});

test('手机提示音_初始化失败走记录静默异常_不留空捕获', () => {
  const 数据源码 = readFileSync(`${项目根}client/gameplay/手机数据.ts`, 'utf8');
  assert.ok(数据源码.includes("记录静默异常('手机', '提示音初始化失败', 错误, { 频控: 200 });"), 'AudioContext/节点创建失败必须接记录静默异常');
  assert.ok(!/catch \{[\s\S]{0,40}?return \(\) => \{\};/.test(数据源码), '不许保留空 catch 静默降级');
});

test('手柄源码_手机动作接线到手机开关', () => {
  const 源码 = readFileSync(`${项目根}client/world/js/手柄控制.js`, 'utf8');
  assert.ok(源码.includes("动作边沿('手机')"), '手柄必须读取手机动作');
  assert.ok(源码.includes("new Event('leonida:phone')"), '手机动作必须派发 leonida:phone');
  assert.ok(源码.includes('有模态面板'));
  assert.equal(源码.includes("'phone-system', 'fullmap-modal'"), false);
});

test('第三方声明_iOSDemo与LiquidGlass已登记MIT', () => {
  const 声明 = readFileSync(`${项目根}THIRD_PARTY_NOTICES.md`, 'utf8');
  for (const 片段 of ['MechtaFork/iOSDemo', 'MechtaFork/LiquidGlass', 'Copyright (c) 2026 Alex', 'MIT']) {
    assert.ok(声明.includes(片段), `第三方声明缺少：${片段}`);
  }
});

test('壳文案_双语齐全且占位符一致', () => {
  const 壳键 = Object.keys(中文表).filter(键 => 键.startsWith('手机.壳.'));
  assert.ok(壳键.length >= 40, `壳文案过少：${壳键.length}`);
  for (const 键 of 壳键) {
    const 中文值 = 中文表[键];
    const 英文值 = 英文表[键];
    assert.ok(中文值 && 英文值, `缺少双语：${键}`);
    assert.notEqual(中文值, 键);
    assert.notEqual(英文值, 键);
    assert.equal(占位符名(英文值).length, 占位符名(中文值).length, `占位符数量不一致：${键}`);
  }
});

test('手机系统源码_外壳接入与壳逻辑调用', () => {
  const 系统 = readFileSync(`${项目根}client/gameplay/手机系统.ts`, 'utf8');
  for (const 片段 of ["from '../phone/外壳.js'", '手机外壳', '外壳.显示', '外壳.隐藏', '外壳.同步页面', '外壳.刷新状态', '外壳.刷新文案', '外壳.处理按键', '最近应用更新', '最近应用移除']) {
    assert.ok(系统.includes(片段), `手机系统缺少外壳接入：${片段}`);
  }
  const 外壳 = readFileSync(`${项目根}client/phone/外壳.ts`, 'utf8');
  for (const 片段 of ['判定玻璃模式', '判定手势', '判定灵动岛', '锁屏时间文本', '锁屏日期文本', '主题解析', '手机壳存储键']) {
    assert.ok(外壳.includes(片段), `外壳缺少逻辑调用：${片段}`);
  }
});

test('手机壳源码_无假开关且文案走本地化', () => {
  const 外壳 = readFileSync(`${项目根}client/phone/外壳.ts`, 'utf8');
  for (const 假开关 of ['飞行模式', '勿扰', 'airplane', '蓝牙', 'wifi']) {
    assert.equal(外壳.includes(假开关), false, `外壳不得出现假开关：${假开关}`);
  }
  assert.ok(外壳.includes('取文本('), '外壳文案必须走取文本');
});

test('壳文案_源码引用键双语齐全且无死键', () => {
  const 目录 = `${项目根}client/phone`;
  const 文件们 = readdirSync(目录).filter(名 => 名.endsWith('.ts'));
  const 源 = 文件们.map(名 => readFileSync(`${目录}/${名}`, 'utf8')).join('\n');
  const 引用 = new Set<string>();
  for (const 匹配 of 源.matchAll(/取文本\('([^']+)'/g)) 引用.add(匹配[1]);
  for (const 匹配 of 源.matchAll(/this\.文\('([^']+)'/g)) 引用.add(匹配[1]);
  for (const 匹配 of 源.matchAll(/this\.设文\([^,]+,\s*'[^']+',\s*'([^']+)'/g)) 引用.add(匹配[1]);
  assert.ok(引用.size >= 30, `壳层引用文案过少：${引用.size}`);
  for (const 键 of 引用) {
    const 中文值 = 中文表[键];
    const 英文值 = 英文表[键];
    assert.ok(中文值 && 英文值, `源码引用的文案键缺少双语：${键}`);
    assert.notEqual(中文值, 键);
    assert.notEqual(英文值, 键);
    assert.equal(占位符名(英文值).length, 占位符名(中文值).length, `占位符数量不一致：${键}`);
  }
  const 壳键 = Object.keys(中文表).filter(键 => 键.startsWith('手机.壳.'));
  for (const 键 of 壳键) assert.ok(源.includes(键), `壳文案键未被任何壳层源码引用：${键}`);
});

test('手机壳源码_图标构建去重且玻璃命名中文化', () => {
  const 系统 = readFileSync(`${项目根}client/gameplay/手机系统.ts`, 'utf8');
  const 图标 = readFileSync(`${项目根}client/phone/图标.ts`, 'utf8');
  const 外壳 = readFileSync(`${项目根}client/phone/外壳.ts`, 'utf8');
  const 玻璃 = readFileSync(`${项目根}client/phone/玻璃.ts`, 'utf8');
  assert.ok(系统.includes("from '../phone/图标.js'"));
  assert.equal(系统.includes('function 建应用图标('), false, '手机系统不得重复定义建应用图标');
  assert.equal(系统.includes('function 建图元('), false, '手机系统不得重复定义建图元');
  assert.ok(图标.includes('export function 建应用图标('));
  assert.ok(图标.includes('export function 建图元('));
  assert.ok(图标.includes('function 填充图标('));
  const 手电切换 = "this.锁手电.classList.toggle('phone-lock-circle-on', this.设置.手电筒);";
  assert.equal(外壳.split(手电切换).length - 1, 2, '手电筒类切换只应有同步与切换两处');
  assert.equal(外壳.includes(`${手电切换}
    ${手电切换}`), false, '手电筒类切换不得重复成对出现');
  const 禁用名 = ['D', 'H', 'T', 'A', 'cw', 'ch', 'bv', 'dpr', 'rad', 'lx', 'ly', 'lz', 'll', 'Lx', 'Ly', 'Lz', 'hh3', 'Hx', 'Hy', 'Hz', 'Fx', 'Fy', 'Fz', 'fh', 'Gx', 'Gy', 'Gz', 'dp', 'sp', 'sh', 'hi', 'lo', 'fres', 'ndh', 'ndl', 'ndg', 'ndf', 'cv', 'ctx'];
  for (const 名 of 禁用名) {
    assert.equal(new RegExp(`\\b${名}\\b`).test(玻璃), false, `玻璃源码仍含英文缩写命名：${名}`);
  }
});

test('手机壳源码_锁屏手柄与通知中心签名重建接线', () => {
  const 系统 = readFileSync(`${项目根}client/gameplay/手机系统.ts`, 'utf8');
  const 外壳 = readFileSync(`${项目根}client/phone/外壳.ts`, 'utf8');
  const 玻璃 = readFileSync(`${项目根}client/phone/玻璃.ts`, 'utf8');
  assert.ok(系统.includes('this.外壳.处理手柄(动作)'));
  assert.ok(外壳.includes('处理手柄(动作: 手机手柄动作)'));
  assert.ok(外壳.includes('通知签名值()'));
  assert.ok(外壳.includes('切换签名值()'));
  assert.ok(外壳.includes('清空玻璃列表('));
  assert.ok(外壳.includes('this.玻璃.注销('));
  assert.ok(玻璃.includes('注销(元素: HTMLElement | null | undefined)'));
  assert.ok(玻璃.includes('条目上限'));
  assert.ok(系统.includes('拖动长按毫秒'));
  assert.ok(系统.includes("addEventListener('pointerleave'"));
  assert.ok(系统.includes('搜索.tabIndex = -1'));
});
