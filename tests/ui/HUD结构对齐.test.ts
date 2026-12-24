import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 写文本, 写样式, 切类, 写属性, 护甲可见, 反馈层容器, 反馈层根id, 反馈层容器id, 游戏HUD } from '../../client/ui/游戏HUD.js';
import { 安装界面模拟, 假元素 } from '../engineering/测试用界面模拟.js';
import { 蓄力档位, 推断出招, 建挥招编排, 挥招阶段, 连段点, 窗口符号集, 蓄力档阈值毫秒, 连段点数, 近战指引容器id, 快照有效毫秒, 推进毫秒, 由快照取挥招, 由快照取连段窗口剩余 } from '../../client/ui/近战指引.js';
import { 近战快照, 新建近战状态, 连段窗口毫秒 } from '../../shared/domain/近战领域.js';
import { 读取近战快照, 近战快照字段集 } from '../../shared/protocol/消息协议.js';
import { 反馈定义表, 反馈类别清单, 可关闭通道清单, 通知通道清单, 投递反馈 } from '../../shared/domain/反馈编排.js';
import { 文本 as 中文 } from '../../client/locales/zh-CN.js';
import { 读界面源 } from '../helpers/界面源.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (相对: string): string => readFileSync(`${项目根}${相对}`, 'utf8');
const 页面 = 读('index.html');
const 玩家状态 = 读界面源('client/ui/界面/HUD/玩家状态.vue');
const 通缉HUD = 读界面源('client/ui/界面/HUD/通缉HUD.vue');
const 字幕准星 = 读界面源('client/ui/界面/HUD/字幕准星.vue');
const 潜水HUD = 读界面源('client/ui/界面/潜水/潜水HUD.vue');
const 交互提示 = 读界面源('client/ui/界面/HUD/交互提示.vue');
const 样式 = 读('client/ui/实机HUD.css');
const HUD源码 = 读('client/ui/游戏HUD.ts');
const 指引源码 = 读('client/ui/近战指引.ts');
const 双持源码 = 读('client/ui/双持HUD.ts');

type 计数节点 = {
  节点: {
    textContent: string;
    style: Record<string, unknown>;
    classList: { contains(名: string): boolean; toggle(名: string, 开?: boolean): unknown; add(名: string): unknown; remove(名: string): unknown };
    setAttribute(名: string, 值: string): unknown;
    getAttribute(名: string): string | null;
  };
  写次(): number;
};

function 造计数节点(): 计数节点 {
  let 文本 = '';
  let 写次 = 0;
  const 样式表: Record<string, unknown> = {};
  const 类表 = new Set<string>();
  const 属性表 = new Map<string, string>();
  const 节点 = {
    get textContent(): string { return 文本; },
    set textContent(值: string) { 文本 = 值; 写次 += 1; },
    style: new Proxy(样式表, {
      set(目标, 键, 值) { 目标[String(键)] = 值; 写次 += 1; return true; }
    }),
    classList: {
      contains: (名: string) => 类表.has(名),
      toggle: (名: string, 开?: boolean) => { 写次 += 1; if (开 === true) 类表.add(名); else if (开 === false) 类表.delete(名); else if (类表.has(名)) 类表.delete(名); else 类表.add(名); return 开 ?? true; },
      add: (名: string) => { 写次 += 1; 类表.add(名); },
      remove: (名: string) => { 写次 += 1; 类表.delete(名); }
    },
    setAttribute: (名: string, 值: string) => { 写次 += 1; 属性表.set(名, 值); },
    getAttribute: (名: string) => 属性表.get(名) ?? null
  };
  return { 节点, 写次: () => 写次 };
}

test('HUD脏写守卫_同值重复写不再触碰DOM', () => {
  const { 节点, 写次 } = 造计数节点();
  assert.equal(写文本(节点, '$1200'), true);
  assert.equal(写文本(节点, '$1200'), false);
  assert.equal(写文本(节点, '$1300'), true);
  assert.equal(写次(), 2);
  assert.equal(写样式(节点, 'transform', 'scaleX(0.5)'), true);
  assert.equal(写样式(节点, 'transform', 'scaleX(0.5)'), false);
  assert.equal(写次(), 3);
  assert.equal(切类(节点, 'hidden', true), true);
  assert.equal(切类(节点, 'hidden', true), false);
  assert.equal(写属性(节点, 'aria-label', '12 / 48'), true);
  assert.equal(写属性(节点, 'aria-label', '12 / 48'), false);
  assert.equal(写次(), 5);
});

test('HUD脏写守卫_空节点不抛错也不计入写入', () => {
  assert.equal(写文本(null, 'x'), false);
  assert.equal(写样式(undefined, 'width', '1px'), false);
  assert.equal(切类(null, 'hidden', true), false);
  assert.equal(写属性(null, 'href', '#i-walk'), false);
  assert.equal(写属性({ textContent: '' }, 'href', '#i-walk'), false);
});

test('HUD结构_左上五条细条含护甲行且由服务端字段驱动', () => {
  for (const 键 of ['health', 'armor', 'stamina', 'focus']) {
    assert.ok(玩家状态.includes(`data-status="${键}"`), `状态行缺 ${键}`);
  }
  assert.ok(潜水HUD.includes('id="dive-oxygen-fill"'), '氧气细条');
  assert.ok(潜水HUD.includes('id="dive-oxygen-value"'), '氧气读数');
  assert.equal(页面.includes('id="dive-oxygen-fill"'), false, 'index.html 不得再保留已迁氧气细条');
  assert.ok(HUD源码.includes("private readonly 护甲行 = document.querySelector<HTMLElement>('.status-row[data-status=\"armor\"]')"));
  assert.ok(HUD源码.includes("this.设置状态条('armor', 护甲)"));
  assert.ok(HUD源码.includes('切类(this.护甲行, \'hidden\', !护甲可见(护甲))'));
  assert.ok(样式.includes("[data-status='armor'] .status-seg-fill"));
  assert.equal(护甲可见(0), false);
  assert.equal(护甲可见(12), true);
  assert.equal(护甲可见('8'), true);
  assert.equal(护甲可见(NaN), false);
});

test('HUD结构_资产行现金银行由同一容器生成', () => {
  assert.ok(通缉HUD.includes('id="hud-money"'), '现金行挂点');
  assert.ok(HUD源码.includes("容器.id = 'hud-assets'"));
  assert.ok(HUD源码.includes("['bank', 'HUD.资产.银行']"), '银行行');
  assert.ok(HUD源码.includes("['cash', 'HUD.资产.现金']"), '现金行');
  assert.ok(HUD源码.includes('行.dataset.asset = 种类'));
  assert.equal(中文['HUD.资产.银行']?.length > 0, true);
  assert.equal(中文['HUD.资产.现金']?.length > 0, true);
});

test('HUD结构_通缉0到6星灰星与证据图标同源', () => {
  assert.ok(通缉HUD.includes('id="wanted-stars"'), '星条挂点');
  assert.ok(HUD源码.includes('Math.max(0, Math.min(6, Math.floor(Number(状态.wantedLevel) || 0)))'), '0到6夹取');
  assert.ok(HUD源码.includes('通缉星列表按态(通缉, 星态)'), '灰星/空心/警告按领域态出星');
  assert.ok(HUD源码.includes("容器.id = 'wanted-heat'"), '证据图标容器');
  assert.ok(HUD源码.includes('识别图标(类别, 取文本(识别标题键[类别]))'));
  assert.ok(样式.includes('.wanted-star.wanted-star-grey {'));
});

test('HUD结构_抢车成功脉冲通缉星且通知视野随设置与可访问性刷新', () => {
  assert.ok(HUD源码.includes("window.addEventListener('leonida:notification-settings', this.通知设置监听)"), '通知设置变更必须刷新视野');
  assert.ok(HUD源码.includes("window.addEventListener('leonida:accessibility-change', this.可访问性监听)"), '可访问性变更必须刷新视野');
  assert.ok(HUD源码.includes('this.设置通知视野({ 偏好: 读取通知偏好(), 档位: 画质输入().档位, 减少动效: 减少 })'), '通知视野必须接偏好/画质/减少动效');
  assert.ok(HUD源码.includes('this.设置通知视野({ 偏好: 归一化通知偏好(详情)'), '通知设置监听必须走设置通知视野');
  assert.ok(HUD源码.includes('this.应用通知视野();'), '启动时必须应用通知视野');
  assert.ok(HUD源码.includes("if (类别 === '抢车成功' || 类别 === '通缉变化') this.待脉冲通缉星 = true;"), '抢车成功与通缉变化必须挂起通缉星脉冲');
  assert.ok(HUD源码.includes("星.classList.add('wanted-star-pulse')"), '脉冲类必须落到通缉星');
  assert.ok(HUD源码.includes("!星.classList.contains('wanted-star-empty')"), '脉冲只落到已点亮星');
  assert.ok(样式.includes('.wanted-star.wanted-star-pulse {'), '脉冲样式必须存在');
  assert.ok(样式.includes('@keyframes wanted-pulse'), '脉冲关键帧必须存在');
});

test('HUD运行时_抢车成功脉冲延后到更新重建之后且只点亮星', () => {
  const 界面 = 安装界面模拟();
  try {
    const 文档 = 界面.文档 as unknown as Record<string, unknown>;
    文档.documentElement = new 假元素('html');
    文档.head = new 假元素('head');
    文档.createElementNS = (_命名空间: string, 标签: string) => new 假元素(标签);
    const 元素表 = new Map<string, 假元素>();
    const 原取 = (文档.getElementById as (id: string) => 假元素 | null).bind(文档);
    文档.getElementById = (id: string) => 元素表.get(id) ?? 原取(id);
    const 建 = (id: string, 标签 = 'div'): 假元素 => { const 节点 = new 假元素(标签); 节点.id = id; 元素表.set(id, 节点); return 节点; };
    const 星容器 = 建('wanted-stars');
    (星容器 as unknown as { getBoundingClientRect: () => { width: number; height: number } }).getBoundingClientRect = () => ({ width: 0, height: 0 });
    建('wanted-quick');
    建('hud-micro-list');
    建('hud-help-card');
    建('hud-settlement-card');
    建('hud-phone-banner');
    建('minimap-pulse');
    建('game-toast');
    const 脉冲星 = (): 假元素[] => 星容器.children.filter(星 => 星.classList.contains('wanted-star-pulse'));
    const 点亮星 = (): 假元素[] => 星容器.children.filter(星 => !星.classList.contains('wanted-star-empty'));
    const hud = new 游戏HUD();
    hud.更新({ wantedLevel: 0, health: 100 }, 'explore');
    assert.equal(星容器.children.length, 6, '通缉 0 星时仍建 6 颗空星');
    assert.equal(脉冲星().length, 0);
    const 投递 = hud.显示分层('抢车成功', '抢车成功');
    assert.ok(投递, '抢车成功必须产出投递');
    assert.equal(脉冲星().length, 0, '显示分层时不得给旧星加脉冲（同一快照随后更新会重建星节点）');
    hud.更新({ wantedLevel: 1, health: 100 }, 'wanted');
    assert.equal(点亮星().length, 1, '通缉 1 星只点亮 1 颗');
    assert.equal(脉冲星().length, 1, '重建后脉冲必须落到新星节点');
    assert.equal(星容器.children[0].classList.contains('wanted-star-pulse'), true, '点亮星必须带脉冲类');
    for (const 空星 of 星容器.children.slice(1)) assert.equal(空星.classList.contains('wanted-star-pulse'), false, '空星不得带脉冲类');
    星容器.children[0].classList.remove('wanted-star-pulse');
    hud.更新({ wantedLevel: 1, health: 100 }, 'wanted');
    assert.equal(脉冲星().length, 0, '脉冲只发一次，后续更新不得重加');
    hud.显示分层('被拽下车', '被拽下车');
    hud.更新({ wantedLevel: 1, health: 100 }, 'wanted');
    assert.equal(脉冲星().length, 0, '非抢车成功不得触发脉冲');
    hud.显示分层('抢车成功', '抢车成功');
    hud.更新({ wantedLevel: 2, health: 100 }, 'wanted');
    assert.equal(点亮星().length, 2, '通缉 2 星点亮 2 颗');
    assert.equal(脉冲星().length, 2, '通缉 2 星时脉冲只落 2 颗点亮星');
    for (const 空星 of 星容器.children.slice(2)) assert.equal(空星.classList.contains('wanted-star-pulse'), false, '空星不得带脉冲类');
  } finally {
    界面.恢复();
  }
});

test('HUD结构_小地图动态淡出与准星状态节点', () => {
  assert.ok(HUD源码.includes("切类(this.小地图, 'radar-dynamic', !常显雷达)"));
  assert.ok(样式.includes('#minimap-card.panel.radar.radar-dynamic'));
  assert.ok(样式.includes("body[data-hud活跃='0'] #minimap-card.panel.radar.radar-dynamic"));
  assert.ok(字幕准星.includes('id="aim-reticle"'), '准星节点复用既有瞄准十字');
  assert.ok(字幕准星.includes('data-状态="隐藏"'));
  assert.ok(HUD源码.includes("this.准星.dataset.状态 = 形态"));
  for (const 态 of ['空手', '瞄准', '隐藏']) {
    assert.ok(样式.includes(`#aim-reticle[data-状态='${态}']`), `准星缺 ${态} 形态`);
  }
});

test('HUD结构_上下文按钮提示按键独立成节点', () => {
  assert.ok(交互提示.includes('id="world-hint"'));
  assert.ok(交互提示.includes('id="world-hint-text"'));
  assert.ok(交互提示.includes('id="world-hint-key"'));
  assert.ok(HUD源码.includes('this.提示键文案(最佳.按键)'), '按键文案经解析器渲染');
});

test('反馈分层_三通道与系统错误各落独立容器', () => {
  assert.ok(页面.includes(`id="${反馈层根id}"`), '分层根容器');
  const 容器们 = new Set<string>();
  for (const 通道 of 通知通道清单) {
    assert.equal(容器们.has(反馈层容器id[通道]), false, `容器重复：${通道}`);
    容器们.add(反馈层容器id[通道]);
    assert.ok(页面.includes(`id="${反馈层容器(通道)}"`), `缺容器 ${通道}`);
  }
  assert.equal(反馈层容器('系统错误'), 'game-toast');
  for (const 通道 of 可关闭通道清单) assert.notEqual(反馈层容器(通道), 'game-toast', `${通道} 不得复用系统横幅`);
  for (const 类别 of 反馈类别清单) {
    const 定义 = 反馈定义表[类别];
    assert.ok(通知通道清单.includes(定义.通道), `${类别} 通道非法`);
    if (类别 !== '系统错误') assert.notEqual(定义.通道, '系统错误', `${类别} 不得走系统通道`);
  }
});

test('反馈分层_同类合并与系统错误只在系统槽', () => {
  const 轻击 = 投递反馈({ 类别: '轻击命中' });
  const 重击 = 投递反馈({ 类别: '重击命中' });
  const 系统 = 投递反馈({ 类别: '系统错误' });
  assert.equal(轻击?.通道, '弹出提示');
  assert.equal(重击?.通道, '弹出提示');
  assert.equal(轻击?.堆叠, '同类计数合并');
  assert.equal(系统?.通道, '系统错误');
  assert.equal(投递反馈({ 类别: '轻击命中', 偏好: { 帮助文本: true, 滚动播报: true, 弹出提示: false } }), null);
  assert.ok(HUD源码.includes('const 投递 = this.分层.显示(类别, 文本, 选项)'));
  assert.equal(HUD源码.includes("元素('game-toast')"), false, 'HUD 不得再直写横幅节点');
});

test('反馈分层_旧横幅样式已由分层槽取代', () => {
  assert.ok(样式.includes('#hud-layers {'), '分层根');
  assert.ok(样式.includes('#hud-help-card {'));
  assert.ok(样式.includes('#hud-micro-list {'));
  assert.ok(样式.includes('#hud-phone-banner {'));
  assert.ok(样式.includes('#hud-settlement-card {'));
  assert.ok(样式.includes('#game-toast.hidden { display: none; }'));
  assert.equal(样式.includes('top: 38vh;'), false, '旧右侧大字横幅规则应已删除');
  assert.equal(样式.includes('.hud-notice.hud-notice-平字'), false, '旧平字变体应已删除');
});

test('近战指引_蓄力环档位与服务端一致的重击阈值', () => {
  assert.equal(蓄力档阈值毫秒, 220);
  assert.deepEqual({ ...蓄力档位(0) }, { 档: 0, 比例: 0 });
  assert.deepEqual({ ...蓄力档位(110) }, { 档: 0, 比例: 0.5 });
  assert.deepEqual({ ...蓄力档位(219) }, { 档: 0, 比例: 219 / 220 });
  assert.deepEqual({ ...蓄力档位(220) }, { 档: 1, 比例: 1 });
  assert.deepEqual({ ...蓄力档位(900) }, { 档: 1, 比例: 1 });
  assert.deepEqual({ ...蓄力档位('bad') }, { 档: 0, 比例: 0 });
  assert.ok(指引源码.includes("import { 近战长按阈值毫秒"));
});

test('近战指引_由服务端近战快照推断出招段与命中帧', () => {
  assert.equal(推断出招(null), null);
  assert.equal(推断出招({ 阶段: '待机' }), null);
  const 段二 = 推断出招({ 阶段: '挥招', 连段: 2, 剩余毫秒: 120 });
  assert.equal(段二?.动作, '轻击');
  assert.equal(段二?.段, 2);
  assert.equal(段二?.起手偏移毫秒, 80);
  const 重击起手 = 推断出招({ 阶段: '挥招', 连段: 0, 剩余毫秒: 320 });
  assert.equal(重击起手?.动作, '重击');
  assert.equal(重击起手?.起手偏移毫秒, 0);
  const 重击中途 = 推断出招({ 阶段: '挥招', 连段: 0, 剩余毫秒: 100 });
  assert.equal(重击中途?.起手偏移毫秒, 220);
  const 编排 = 建挥招编排(段二);
  assert.equal(编排?.命中帧毫秒, 189, '轻击命中帧来自动作编排领域');
  assert.equal(挥招阶段(编排, 120)?.阶段, '前摇');
  assert.equal(挥招阶段(编排, 189)?.阶段, '命中帧');
  assert.equal(挥招阶段(编排, 400)?.阶段, '收招');
  assert.equal(挥招阶段(null, 0), null);
  const 重编排 = 建挥招编排(重击起手);
  assert.equal(重编排?.命中帧毫秒, 275, '重击命中帧来自动作编排领域');
  assert.equal(指引源码.includes('建动作编排('), true);
  assert.equal(指引源码.includes('编排当前阶段('), true);
  assert.equal(指引源码.includes('189'), false, '不得在指引层硬编码轻击命中帧');
  assert.equal(指引源码.includes('275'), false, '不得在指引层硬编码重击命中帧');
});

test('近战指引_连段点三格与下一段窗口按快照窗口剩余收口', () => {
  assert.equal(连段点数, 3);
  const 空 = 连段点(0, 0);
  assert.equal(空.已用, 0);
  assert.equal(空.窗口内, false);
  const 一段冷却中 = 连段点(1, 0);
  assert.equal(一段冷却中.已用, 1);
  assert.equal(一段冷却中.窗口内, false, '窗口剩余为 0 时不亮下一段');
  assert.equal(连段点(1, 连段窗口毫秒 + 200).窗口内, false, '冷却还没走完时窗口未开');
  assert.equal(连段点(1, 连段窗口毫秒 + 200).窗口比例, 0);
  const 一段可接 = 连段点(1, 连段窗口毫秒);
  assert.equal(一段可接.窗口内, true);
  assert.equal(一段可接.下一段, 2);
  assert.equal(一段可接.窗口比例, 1);
  const 窗口中段 = 连段点(2, 连段窗口毫秒 / 2);
  assert.equal(窗口中段.窗口内, true);
  assert.equal(窗口中段.窗口比例, 0.5);
  const 窗口将闭 = 连段点(2, 1);
  assert.equal(窗口将闭.窗口内, true);
  assert.ok(窗口将闭.窗口比例 < 0.01, '窗口快关时比例趋 0');
  const 三段满 = 连段点(3, 连段窗口毫秒);
  assert.equal(三段满.下一段, 1);
  assert.equal(三段满.窗口内, false);
  assert.equal(连段点(9, 连段窗口毫秒).已用, 3, '越界夹到三格');
});

test('连段窗口_服务端快照给出窗口剩余且随时刻收窄', () => {
  assert.ok((近战快照字段集 as readonly string[]).includes('连段窗口剩余'), '协议规格表必须登记该字段');
  const 状态 = 新建近战状态();
  const 起手 = 1_000;
  状态.阶段 = '待机';
  状态.连段段数 = 1;
  状态.出招冷却到 = 起手 + 600;
  状态.连段窗口到 = 起手 + 600 + 连段窗口毫秒;
  const 快照 = 近战快照(状态, 起手 + 600);
  const 读 = Number(快照.连段窗口剩余);
  assert.equal(读, 连段窗口毫秒);
  assert.equal(Number(近战快照(状态, 起手 + 600 + 200).连段窗口剩余), 连段窗口毫秒 - 200);
  assert.equal(Number(近战快照(状态, 起手 + 600 + 连段窗口毫秒).连段窗口剩余), 0);
  assert.equal(读取近战快照({ 连段窗口剩余: 210, 连段: 2 }).连段窗口剩余, 210);
  assert.equal(读取近战快照(null).连段窗口剩余, 0);
  assert.deepEqual({ ...读取近战快照({ 连段: 9, 阶段: 5 }) }, { 阶段: '待机', 连段: 3, 格挡: false, 无敌: false, 倒地: false, 被擒: false, 可反击: false, 剩余毫秒: 0, 连段窗口剩余: 0 });
  const 比例序列 = [连段窗口毫秒 + 500, 连段窗口毫秒, 353, 210, 90, 20, 1].map(值 => Number(连段点(1, 值).窗口比例.toFixed(2)));
  assert.deepEqual(比例序列, [0, 1, 0.84, 0.5, 0.21, 0.05, 0]);
  assert.equal(由快照取连段窗口剩余({ 阶段: '待机', 连段: 1, 连段窗口剩余: 400 }, 100), 300);
  assert.equal(由快照取连段窗口剩余({ 阶段: '待机', 连段: 1, 连段窗口剩余: 40 }, 100), 0);
});

test('近战指引_接线只看快照阶段且本地时间空跑不前进', () => {
  const 挥招快照 = { 阶段: '挥招', 连段: 1, 剩余毫秒: 160 };
  const 起手 = 由快照取挥招(挥招快照, 0);
  assert.equal(起手?.阶段, '前摇');
  assert.ok((起手?.进度 ?? 0) > 0 && (起手?.进度 ?? 0) < 0.3);
  const 中段 = 由快照取挥招({ 阶段: '挥招', 连段: 1, 剩余毫秒: 60 }, 0);
  assert.ok((中段?.进度 ?? 0) > (起手?.进度 ?? 0), '快照前进，进度必须跟着前进');
  assert.equal(由快照取挥招({ 阶段: '挥招', 连段: 1, 剩余毫秒: 20 }, 0)?.阶段, '前摇');
  assert.equal(由快照取挥招({ 阶段: '待机', 连段: 1, 剩余毫秒: 0 }, 0), null);
  assert.equal(推进毫秒(1_000, 1_060), 60);
  assert.equal(推进毫秒(1_000, 4_000), 快照有效毫秒, '本地钟走得再久也只推进一个快照有效期');
  assert.equal(推进毫秒(1_000, 900), 0, '时钟回退不推进');
  const 冻结 = 由快照取挥招(挥招快照, 推进毫秒(1_000, 9_000));
  assert.equal(冻结?.阶段, '前摇', '快照不动时指引不得走到命中帧/收招');
  assert.ok((冻结?.进度 ?? 0) < 1);
  assert.ok(指引源码.includes('return 由快照取挥招(快照.近战, 推进毫秒(快照.采样时刻, 时刻));'), '接线必须经快照采样推进');
  assert.ok(指引源码.includes('由快照取挥招(快照.近战'), '接线必须由快照取挥招');
  assert.ok(指引源码.includes('由快照取连段窗口剩余(快照.近战'), '连段窗口必须读服务端窗口剩余');
  assert.equal(指引源码.includes('-剩余 < 连段窗口毫秒'), false, '不得再用夹零后的剩余毫秒反推窗口');
});

test('近战指引_容器单实时刻与接管', () => {
  assert.ok(指引源码.includes('const 既有 = document.getElementById(近战指引容器id);'), '挂载必须查已有容器');
  assert.ok(指引源码.includes('this.接管(既有)'), '已有容器必须接管而不是再建一份');
  assert.ok(指引源码.includes('private 接管(容器: HTMLElement): void {'));
  assert.equal(HUD源码.includes('new 近战指引('), false, '游戏HUD 不得再挂第二份指引');
  assert.equal(HUD源码.includes('渲染近战指引'), false);
  assert.ok(双持源码.includes('this.指引.更新快照(视图.近战, 视图.可处决)'), '唯一所有者是近战状态HUD');
});

test('反馈分层_战斗类别接到分层且图形配色齐全', () => {
  for (const 监听 of ['leonida:melee-hit', 'leonida:melee-blocked', 'leonida:melee-perfect']) {
    assert.ok(HUD源码.includes(`'${监听}',`), `缺接线 ${监听}`);
  }
  assert.equal(HUD源码.includes('leonida:execute-finished'), false, '死事件监听必须删除');
  assert.ok(HUD源码.includes("const 重击 = String(详情.招式) === '重击';"));
  assert.ok(HUD源码.includes("const 类别 = 重击 ? '重击命中' : '轻击命中';"));
  assert.ok(HUD源码.includes("this.显示分层('击倒'"));
  assert.ok(HUD源码.includes("this.显示分层('完美格挡'"));
  assert.ok(HUD源码.includes("this.显示分层('被格挡'"));
  const 世界源码 = 读('client/gameplay/世界客户端.ts');
  assert.ok(世界源码.includes("this.分层提示('处决'"), '处决反馈由世界客户端直出');
  for (const 图形 of ['弧', '环', '爆裂', '盾裂', '闪', '箭头', '图标', '字']) {
    assert.ok(反馈类别清单.some(类别 => 反馈定义表[类别].图形 === 图形), `图形定义缺 ${图形}`);
  }
  for (const 配色 of ['白', '黄', '金', '红', '蓝', '白金', '橙', '中性']) {
    assert.ok(样式.includes(`.hud-micro-item[data-配色='${配色}']`), `配色样式缺 ${配色}`);
  }
});

test('近战指引_窗口符号只认服务端可反击与可处决', () => {
  assert.deepEqual(窗口符号集({ 阶段: '待机' }, false), []);
  const 反击 = 窗口符号集({ 阶段: '待机', 可反击: true }, false);
  assert.equal(反击.length, 1);
  assert.equal(反击[0].类别, '反击窗口');
  assert.equal(反击[0].文案, 中文['战斗.近战.反击窗口']);
  const 可处决 = 窗口符号集({ 阶段: '待机' }, true);
  assert.equal(可处决[0].类别, '处决');
  assert.ok(可处决[0].文案.includes('处决'));
  assert.equal(窗口符号集({ 阶段: '格挡' })[0].类别, '格挡');
  assert.equal(窗口符号集({ 阶段: '擒拿' })[0].类别, '擒拿');
  assert.equal(窗口符号集({ 阶段: '倒地', 倒地: true })[0].类别, '倒地');
  assert.equal(窗口符号集({ 阶段: '被擒', 被擒: true })[0].类别, '被擒');
  assert.equal(窗口符号集({ 阶段: '硬直' }).length, 0, '硬直不弹符号');
});

test('近战指引_文本标签旧实现已由视觉指引取代', () => {
  assert.equal(双持源码.includes('data-melee-label'), false, '旧文字标签 HUD 已删除');
  assert.equal(双持源码.includes('data-melee-prompt'), false, '旧提示 HUD 已删除');
  assert.ok(双持源码.includes('this.指引.更新快照(视图.近战, 视图.可处决)'));
  assert.equal(双持源码.includes('体力条') && 双持源码.includes('meleeStamina'), false, '旧体力条重复实现已删除');
  assert.ok(潜水HUD.includes('id="dive-oxygen-fill"'));
  assert.ok(指引源码.includes(`export const 近战指引容器id = '${近战指引容器id}'`));
  assert.ok(样式.includes(`#${近战指引容器id}[data-visible='1'] { display: block; }`));
});

test('HUD运行时_微列表按类别加内容合并_不同文本不吞', () => {
  const 界面 = 安装界面模拟();
  try {
    const 文档 = 界面.文档 as unknown as Record<string, unknown>;
    文档.documentElement = new 假元素('html');
    文档.head = new 假元素('head');
    文档.createElementNS = (_命名空间: string, 标签: string) => new 假元素(标签);
    const 元素表 = new Map<string, 假元素>();
    const 原取 = (文档.getElementById as (id: string) => 假元素 | null).bind(文档);
    文档.getElementById = (id: string) => 元素表.get(id) ?? 原取(id);
    const 建 = (id: string, 标签 = 'div'): 假元素 => { const 节点 = new 假元素(标签); 节点.id = id; 元素表.set(id, 节点); return 节点; };
    const 槽 = 建('hud-micro-list');
    建('hud-help-card');
    建('hud-settlement-card');
    建('hud-phone-banner');
    建('minimap-pulse');
    建('game-toast');
    const hud = new 游戏HUD();
    const 活跃 = () => 槽.children.filter(子 => 子.isConnected);
    hud.显示分层('拾取', '物品A');
    hud.显示分层('拾取', '物品B');
    assert.deepEqual(活跃().map(子 => 子.textContent), ['物品A ×1', '物品B ×1'], '不同物品名不得合并');
    hud.显示分层('拾取', '物品A');
    assert.deepEqual(活跃().map(子 => 子.textContent), ['物品A ×2', '物品B ×1'], '同文本才计数合并');
    hud.显示分层('拾取', '物品C');
    assert.equal(活跃().length, 3, '微列表上限 3 条');
    hud.显示分层('拾取', '物品D');
    assert.equal(活跃().length, 3, '超限淘汰最旧');
    assert.deepEqual(活跃().map(子 => 子.textContent), ['物品B ×1', '物品C ×1', '物品D ×1']);
  } finally {
    界面.恢复();
  }
});

test('HUD运行时_跨区触发小地图脉冲且首次不触发', () => {
  const 界面 = 安装界面模拟();
  try {
    const 文档 = 界面.文档 as unknown as Record<string, unknown>;
    文档.documentElement = new 假元素('html');
    文档.head = new 假元素('head');
    文档.createElementNS = (_命名空间: string, 标签: string) => new 假元素(标签);
    const 元素表 = new Map<string, 假元素>();
    const 原取 = (文档.getElementById as (id: string) => 假元素 | null).bind(文档);
    文档.getElementById = (id: string) => 元素表.get(id) ?? 原取(id);
    const 建 = (id: string, 标签 = 'div'): 假元素 => { const 节点 = new 假元素(标签); 节点.id = id; 元素表.set(id, 节点); return 节点; };
    建('hud-micro-list');
    建('hud-help-card');
    建('hud-settlement-card');
    建('hud-phone-banner');
    const 脉冲 = 建('minimap-pulse');
    建('game-toast');
    建('hud-region');
    建('hud-region-name');
    const hud = new 游戏HUD();
    hud.更新({ positionX: 2000, positionZ: 0, health: 100 }, 'explore');
    assert.equal(脉冲.classList.contains('is-pulse'), false, '首次进入区域不触发脉冲');
    hud.更新({ positionX: -2000, positionZ: 3000, health: 100 }, 'explore');
    assert.equal(脉冲.classList.contains('is-pulse'), true, '跨区必须触发小地图脉冲');
  } finally {
    界面.恢复();
  }
});

test('HUD结构_近战命中派发伤害数字且现金差值样式齐全', () => {
  assert.ok(HUD源码.includes("window.dispatchEvent(new CustomEvent('leonida:damage-number'"));
  assert.ok(HUD源码.includes("档位: 重击 ? '黄' : '白'"));
  assert.ok(HUD源码.includes("部位: '躯干'"));
  assert.ok(HUD源码.includes("击杀: 详情.击倒 === true"));
  assert.ok(HUD源码.includes('private 显示现金差值(差值: number): void {'));
  assert.ok(HUD源码.includes("节点.className = `hud-cash-delta ${差值 > 0 ? 'is-plus' : 'is-minus'}`"));
  assert.ok(HUD源码.includes('}, 2000);'));
  assert.ok(样式.includes('.hud-cash-delta {'));
  assert.ok(样式.includes('.hud-cash-delta.is-plus { color: var(--HUD-现金绿待校准); }'));
  assert.ok(样式.includes('.hud-cash-delta.is-minus { color: var(--HUD-血条粉); }'));
  assert.ok(样式.includes('@keyframes hud-cash-delta'));
});

test('HUD结构_成就样式迁入首屏且减少动效与微列表避让', () => {
  assert.ok(样式.includes('.achievement-panel {'));
  assert.ok(样式.includes('.achievement-toast {'));
  assert.ok(样式.includes('@media (prefers-reduced-motion: reduce)'));
  assert.ok(样式.includes('.achievement-toast, .achievement-toast.is-in { transform: none; transition: none; }'));
  assert.ok(样式.includes('top: max(38%, calc(2.4vh + 270px));'));
  const 成就源码 = 读('client/ui/成就面板.ts');
  assert.equal(成就源码.includes('成就样式'), false, '成就样式不得再延迟加载');
  assert.equal(成就源码.includes('确保成就样式'), false);
});

test('HUD结构_彩蛋帮助卡逐条具体说明且保留默认回退', () => {
  const 源码 = 读('client/world/js/彩蛋呈现.js');
  assert.ok(源码.includes("export function 彩蛋帮助(文本, 说明 = '')"));
  assert.ok(源码.includes("说明: 说明 || 取文本('设置.通知.帮助文本.说明')"));
  const 具体说明 = 源码.match(/彩蛋帮助\(取文本\('[^']+'\), 取文本\('提示\.彩蛋\.说明\.[^']+'\)\)/g) ?? [];
  assert.equal(具体说明.length, 14, '14 处彩蛋帮助必须逐条传具体说明');
  assert.equal((源码.match(/彩蛋帮助\(取文本\(/g) ?? []).length, 14);
});
