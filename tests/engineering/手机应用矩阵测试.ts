import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { 安装界面模拟, type 假元素 } from './测试用界面模拟.js';
import { 设置语言 } from '../../client/locales/index.js';
import { 文本 as 中文 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文 } from '../../client/locales/en-US.js';
import { CAMERA_PRESETS } from '../../client/world/js/cameras.js';

const 界面 = 安装界面模拟();
const { 手机系统 } = await import('../../client/gameplay/手机系统.js');
const 手机 = new 手机系统();

const 中文表: Record<string, string> = 中文;
const 英文表: Record<string, string> = 英文;

const 应用清单 = [
  { 编号: 'photos', 标题键: '手机.木兰纪元' },
  { 编号: 'friends', 标题键: '好友' },
  { 编号: 'missions', 标题键: '手机.任务' },
  { 编号: 'travel', 标题键: '手机.出行' },
  { 编号: 'camera', 标题键: '手机.镜头' },
  { 编号: 'news', 标题键: '手机.新闻' },
  { 编号: 'ringtones', 标题键: '手机.铃声' },
  { 编号: 'bank', 标题键: '银行' },
  { 编号: 'stats', 标题键: '统计.标题' },
  { 编号: 'shorts', 标题键: '手机.短视频' },
  { 编号: 'music', 标题键: '手机.音乐' },
  { 编号: 'map', 标题键: '手机.地图' },
  { 编号: 'messages', 标题键: '手机.短信' },
  { 编号: 'mail', 标题键: '手机.邮件' }
] as const;

function 可见(): boolean { return !界面.元素('phone-system').classList.contains('hidden'); }
function 按键(code: string): void { 界面.按键(code, { target: 界面.元素('phone-content') }); }
function 上线(): void { 界面.派发({ type: 'leonida:assets', detail: { cash: 500, bank: 0 } }); }

function 回到首页(): void {
  for (let 次数 = 0; 次数 < 40; 次数++) 按键('Escape');
  if (!可见()) 界面.派发({ type: 'leonida:phone' });
  assert.equal(可见(), true, '手机应可见');
  assert.ok(首页按钮('bank'), '首页应渲染应用网格');
}

function 首页按钮(编号: string): 假元素 {
  const 命中 = 界面.元素('phone-content').querySelectorAll('button').find(按钮 => 按钮.dataset.phoneApp === 编号);
  assert.ok(命中, `首页缺少应用 ${编号}`);
  return 命中;
}

function 打开(编号: string): void {
  回到首页();
  首页按钮(编号).click();
}

function 内容(): 假元素 { return 界面.元素('phone-content'); }
function 标题(): string { return 界面.元素('phone-title').textContent; }

function 断言页面特征(编号: string): void {
  if (编号 === 'photos') assert.ok(内容().textContent.includes(中文表['手机.暂无照片']));
  if (编号 === 'friends') assert.ok(内容().textContent.includes(中文表['好友.暂无']));
  if (编号 === 'missions') assert.ok(内容().textContent.includes(中文表['任务.暂无任务']));
  if (编号 === 'travel') assert.equal(内容().dataset.phoneTravelCount, '5');
  if (编号 === 'camera') assert.equal(内容().dataset.phoneCameraCount, String(CAMERA_PRESETS.length));
  if (编号 === 'news') assert.ok(内容().textContent.includes(中文表['手机.新闻.海滨标题']));
  if (编号 === 'ringtones') assert.ok(内容().textContent.includes(中文表['手机.铃声.说明']));
  if (编号 === 'bank') assert.ok(内容().querySelector('.phone-bank'));
  if (编号 === 'stats') assert.ok(内容().querySelector('.phone-stats'));
  if (编号 === 'shorts') assert.ok(内容().querySelector('.phone-shorts'));
  if (编号 === 'music') assert.equal(内容().dataset.phoneMusic, 'ready');
  if (编号 === 'map') assert.ok(内容().querySelector('canvas'));
  if (编号 === 'messages') assert.ok(内容().querySelectorAll('.phone-msg-row').length >= 3);
  if (编号 === 'mail') assert.ok(内容().querySelectorAll('.phone-mail-row').length >= 4);
}

test('矩阵_打开_十五个页面均渲染标题与页面特征', () => {
  上线();
  for (const 应用 of 应用清单) {
    打开(应用.编号);
    assert.equal(标题(), 中文表[应用.标题键], `标题不符：${应用.编号}`);
    断言页面特征(应用.编号);
  }
});

test('矩阵_返回_正文返回列表再返回首页保持可操作', () => {
  打开('news');
  const 文章按钮 = 内容().querySelectorAll('button').find(按钮 => 按钮.textContent.includes(中文表['手机.新闻.海滨标题']));
  assert.ok(文章按钮);
  文章按钮.click();
  assert.ok(内容().textContent.includes(中文表['手机.新闻.海滨正文']));
  按键('KeyK');
  assert.ok(内容().textContent.includes(中文表['手机.新闻.速递标题']));
  按键('Escape');
  assert.equal(标题(), 中文表['手机.手机品牌']);
  assert.ok(首页按钮('photos'));
});

test('矩阵_切换_任意两应用之间往返不残留上一个页面', () => {
  上线();
  for (const [序号, 应用] of 应用清单.entries()) {
    const 下一个 = 应用清单[(序号 + 1) % 应用清单.length];
    打开(应用.编号);
    按键('Escape');
    assert.ok(首页按钮(下一个.编号));
    首页按钮(下一个.编号).click();
    assert.equal(标题(), 中文表[下一个.标题键]);
    断言页面特征(下一个.编号);
  }
});

test('矩阵_长内容_四十条任务与四十个好友全部渲染', () => {
  上线();
  const 任务 = Array.from({ length: 40 }, (_项, 序号) => ({
    id: `mission-${序号}`,
    titleKey: '任务.自由探索',
    descriptionKey: '任务.欢迎来到罪恶都市.描述',
    reward: 100,
    status: 'available',
    steps: ['到达海滨'],
    step: 0,
    类型: '主线',
    章节: 1,
    前置: [],
    前置满足: true
  }));
  界面.世界客户端({ 任务列表: () => 任务, 发送动作: () => {}, 银行存款: () => true, 银行取款: () => true, 完成度: () => null });
  const 好友列表 = 界面.元素('friend-list');
  好友列表.replaceChildren();
  for (let 序号 = 0; 序号 < 40; 序号++) {
    const 行 = 界面.文档.createElement('div') as unknown as 假元素;
    行.className = 'friend-row';
    行.textContent = `好友 ${序号}`;
    好友列表.appendChild(行);
  }
  打开('missions');
  assert.equal(内容().querySelectorAll('.mission-entry').length, 40);
  打开('friends');
  assert.ok(内容().querySelectorAll('button').filter(按钮 => 按钮.textContent.startsWith('好友 ')).length === 40);
});

test('矩阵_空状态_无任务无好友无照片无统计时给出空文案', () => {
  界面.世界客户端({ 任务列表: () => [], 发送动作: () => {}, 银行存款: () => true, 银行取款: () => true, 完成度: () => null });
  界面.元素('friend-list').replaceChildren();
  界面.派发({ type: 'leonida:assets-offline' });
  打开('missions');
  assert.ok(内容().textContent.includes(中文表['手机.加载中']));
  assert.ok(内容().querySelector('.phone-skeleton'));
  上线();
  打开('missions');
  assert.ok(内容().textContent.includes(中文表['任务.暂无任务']));
  打开('friends');
  assert.ok(内容().textContent.includes(中文表['好友.暂无']));
  打开('photos');
  assert.ok(内容().textContent.includes(中文表['手机.暂无照片']));
  打开('stats');
  assert.ok(内容().textContent.includes(中文表['统计.暂无']));
  assert.equal(内容().querySelectorAll('.phone-stat-value').every(项 => 项.textContent === '0%'), true);
});

test('矩阵_断网_离线信号与余额隐藏联动', () => {
  界面.设置资产({ cash: 1234, bank: 5678 });
  界面.派发({ type: 'leonida:assets', detail: { cash: 1234, bank: 5678 } });
  打开('bank');
  assert.ok(内容().textContent.includes('$1,234'));
  assert.ok(内容().textContent.includes('$5,678'));
  界面.派发({ type: 'leonida:offline' });
  assert.equal(界面.元素('phone-signal').textContent, 中文表['手机.离线']);
  assert.ok(内容().textContent.includes(中文表['手机.银行.离线']));
  assert.ok(!内容().textContent.includes('$1,234'));
  界面.派发({ type: 'leonida:assets', detail: { cash: 50, bank: 60 } });
  assert.equal(界面.元素('phone-signal').textContent, 中文表['手机.在线']);
  assert.ok(内容().textContent.includes('$50'));
});

test('矩阵_语言切换_两套语言下应用标题与状态均更新', () => {
  设置语言('en-US');
  打开('bank');
  assert.equal(标题(), 英文表['银行']);
  assert.ok(内容().textContent.includes(英文表['银行.现金']));
  assert.ok(内容().textContent.includes(英文表['银行.余额']));
  打开('missions');
  assert.equal(标题(), 英文表['手机.任务']);
  打开('shorts');
  assert.equal(标题(), 英文表['手机.短视频']);
  assert.ok(内容().textContent.includes(英文表['手机.短视频.本地派生']));
  设置语言('zh-CN');
  assert.equal(标题(), 中文表['手机.短视频']);
  for (const 应用 of 应用清单) {
    打开(应用.编号);
    assert.equal(标题(), 中文表[应用.标题键]);
  }
});

test('矩阵_触屏_指针进入设置焦点并可直接点击打开', () => {
  回到首页();
  const 按钮 = 首页按钮('bank');
  按钮.派发({ type: 'pointerenter' });
  assert.equal(按钮.getAttribute('aria-current'), 'true');
  assert.equal(按钮.classList.contains('phone-focused'), true);
  按钮.click();
  assert.equal(标题(), 中文表['银行']);
});

test('矩阵_手柄_方向键移动焦点确认键打开应用返回键回到首页', () => {
  回到首页();
  const 按钮们 = 内容().querySelectorAll('button').filter(按钮 => Boolean(按钮.dataset.phoneApp));
  const 当前序号 = 按钮们.findIndex(按钮 => 按钮.getAttribute('aria-current') === 'true');
  assert.ok(当前序号 >= 0);
  const 目标 = 按钮们[(当前序号 + 1) % 按钮们.length];
  界面.手柄按键([13]);
  界面.帧();
  界面.手柄按键([]);
  界面.帧();
  assert.equal(目标.getAttribute('aria-current'), 'true');
  界面.手柄按键([0]);
  界面.帧();
  界面.手柄按键([]);
  界面.帧();
  const 应用 = 应用清单.find(候选 => 候选.编号 === 目标.dataset.phoneApp);
  assert.ok(应用);
  assert.equal(标题(), 中文表[应用.标题键]);
  界面.手柄按键([1]);
  界面.帧();
  界面.手柄按键([]);
  界面.帧();
  assert.equal(标题(), 中文表['手机.手机品牌']);
});

after(() => { 手机.销毁(); 界面.恢复(); });
