import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { 安装界面模拟, type 假元素 } from './测试用界面模拟.js';
import { 设置语言 } from '../../client/locales/index.js';
import { 文本 as 中文 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文 } from '../../client/locales/en-US.js';
import { 镜头预设 } from '../../client/world/js/摄像机.js';
import { 玻璃引擎 } from '../../client/phone/玻璃.js';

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
  if (壳().dataset.phoneState === 'lock') 按键('Enter');
  assert.equal(壳().dataset.phoneState, 'home', '回到首页应处于解锁主屏');
  assert.ok(首页按钮('bank'), '首页应渲染应用网格');
}

function 首页按钮(编号: string): 假元素 {
  for (let 次 = 0; 次 < 6; 次++) {
    const 上一页 = 界面.元素('phone-content').querySelectorAll('button').find(按钮 => 按钮.dataset.phonePager === 'prev' && !按钮.disabled);
    if (!上一页) break;
    上一页.click();
  }
  for (let 页 = 0; 页 < 6; 页++) {
    const 命中 = 界面.元素('phone-content').querySelectorAll('button').find(按钮 => 按钮.dataset.phoneApp === 编号);
    if (命中) return 命中;
    const 下一页 = 界面.元素('phone-content').querySelectorAll('button').find(按钮 => 按钮.dataset.phonePager === 'next' && !按钮.disabled);
    if (!下一页) break;
    下一页.click();
  }
  assert.ok(false, `首页缺少应用 ${编号}`);
  throw new Error(`首页缺少应用 ${编号}`);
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
  if (编号 === 'travel') assert.equal(内容().dataset.phoneTravelCount, '4');
  if (编号 === 'camera') assert.equal(内容().dataset.phoneCameraCount, String(镜头预设.length));
  if (编号 === 'news') assert.ok(内容().textContent.includes(中文表['手机.新闻.海滨标题']));
  if (编号 === 'ringtones') assert.ok(内容().textContent.includes(中文表['手机.铃声.说明']));
  if (编号 === 'bank') assert.ok(内容().querySelector('.phone-bank'));
  if (编号 === 'shorts') assert.ok(内容().querySelector('.phone-shorts'), '短视频应用要落在视频页而不是动态页');
  if (编号 === 'music') assert.equal(内容().dataset.phoneMusic, 'ready');
  if (编号 === 'map') assert.ok(内容().querySelector('canvas'));
  if (编号 === 'messages') assert.ok(内容().querySelectorAll('.phone-msg-row').length >= 3);
  if (编号 === 'mail') assert.ok(内容().querySelectorAll('.phone-mail-row').length >= 4);
  if (编号 === 'weather') assert.equal(内容().querySelector('.phone-weather')?.dataset.weatherState, '离线');
  if (编号 === 'bulletin') assert.ok(Number(内容().querySelector('.phone-bulletin-list')?.dataset.bulletinCount) >= 1);
  if (编号 === 'magazine') assert.ok(Number(内容().querySelector('.phone-magazine-covers')?.dataset.magazineCount) >= 1);
  if (编号 === 'waink') assert.ok(内容().querySelector('.phone-waink'));
}

test('矩阵_打开_十七应用页均渲染标题与页面特征', () => {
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

test('矩阵_空状态_无任务无好友无照片时给出空文案', () => {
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

test('矩阵_语言切换_两套语言下应用标题与状态均更新', async () => {
  await 设置语言('en-US');
  打开('bank');
  assert.equal(标题(), 英文表['银行']);
  assert.ok(内容().textContent.includes(英文表['银行.现金']));
  assert.ok(内容().textContent.includes(英文表['银行.余额']));
  打开('missions');
  assert.equal(标题(), 英文表['手机.任务']);
  打开('shorts');
  assert.equal(标题(), 英文表['手机.短视频']);
  assert.ok(内容().querySelector('.phone-shorts'));
  await 设置语言('zh-CN');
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

function 元素数(节点: 假元素): number {
  return 节点.children.reduce((合计, 子) => 合计 + (String(子.textContent || '').trim() ? 1 : 0) + 元素数(子), 0);
}

function 按钮(选择器: string): 假元素 | undefined {
  return 内容().querySelectorAll(选择器)[0];
}

function 任务快照(id: string, status: string, 前置满足 = true) {
  return { id, titleKey: '任务.自由探索', descriptionKey: '任务.欢迎来到罪恶都市.描述', reward: 1500, status, steps: ['到达海滨', '与联系人见面'], step: 0, 类型: '主线', 章节: 1, 前置: [], 前置满足 };
}

test('矩阵_元素_十三个应用各自渲染至少三个可见元素', () => {
  上线();
  for (const 应用 of 应用清单) {
    打开(应用.编号);
    assert.ok(元素数(内容()) >= 3, `${应用.编号} 可见元素不足`);
  }
});

test('矩阵_搜索_任意应用标题都能命中并打开', () => {
  界面.世界客户端({ 任务列表: () => [], 发送动作: () => {}, 银行存款: () => true, 银行取款: () => true, 完成度: () => null });
  上线();
  for (const 应用 of 应用清单) {
    回到首页();
    const 输入 = 内容().querySelector('input[type="search"]');
    assert.ok(输入);
    输入.value = 中文表[应用.标题键];
    输入.派发({ type: 'input' });
    const 命中 = 内容().querySelectorAll('button').find(候选 => 候选.dataset.phoneApp === 应用.编号);
    assert.ok(命中, `搜索未命中：${应用.编号}`);
    命中.click();
    assert.equal(标题(), 中文表[应用.标题键]);
  }
});

test('矩阵_通知中心_聚合任务并提供直达与全部已读', () => {
  界面.世界客户端({ 任务列表: () => [任务快照('mission-notify', 'available')], 发送动作: () => {}, 银行存款: () => true, 银行取款: () => true, 完成度: () => null });
  上线();
  回到首页();
  const 通知开关 = 按钮('[data-phone-notify]');
  assert.ok(通知开关);
  assert.ok(Number(通知开关.dataset.phoneNotify) >= 1, '通知角标应至少包含一个可接任务');
  通知开关.click();
  assert.ok(内容().querySelectorAll('.phone-notification').length >= 1);
  const 任务通知 = 内容().querySelectorAll('.phone-notification').find(项 => 项.dataset.notifyApp === 'missions');
  assert.ok(任务通知);
  任务通知.click();
  assert.equal(标题(), 中文表['手机.任务']);
  回到首页();
  按钮('[data-phone-notify]')?.click();
  按钮('.phone-notify-read')?.click();
  assert.equal(内容().querySelectorAll('.phone-notification-unread').length, 0);
});

test('矩阵_短信_打开线程回复推进并清除未读角标', () => {
  打开('messages');
  const 行 = 内容().querySelectorAll('.phone-msg-row');
  assert.ok(行.length >= 12, '应有十二条以上线程');
  const 编号 = 行[0].dataset.phoneThread;
  assert.ok(编号);
  assert.ok(行[0].querySelector('.phone-msg-unread'), '首条线程应带未读角标');
  行[0].click();
  assert.ok(内容().querySelector('.phone-chat'));
  const 回复 = 内容().querySelectorAll('.phone-reply');
  assert.ok(回复.length >= 1, '线程应给出回复选项');
  const 泡泡前 = 内容().querySelectorAll('.phone-bubble').length;
  回复[0].click();
  assert.equal(内容().querySelectorAll('.phone-bubble').length, 泡泡前 + 2);
  按键('Escape');
  const 回列表 = 内容().querySelectorAll('.phone-msg-row').find(项 => 项.dataset.phoneThread === 编号);
  assert.ok(回列表);
  assert.equal(回列表.querySelector('.phone-msg-unread'), null);
});

test('矩阵_邮件_打开附信归档后从收件箱消失并可从归档找回', () => {
  打开('mail');
  const 行 = 内容().querySelectorAll('.phone-mail-row');
  assert.ok(行.length >= 10);
  const 编号 = 行[0].dataset.phoneMail;
  assert.ok(编号);
  行[0].click();
  assert.ok(内容().querySelector('.phone-mail-detail'));
  const 归档 = 按钮('[data-mail-action="archive"]');
  assert.ok(归档);
  归档.click();
  按键('Escape');
  assert.ok(!内容().querySelectorAll('.phone-mail-row').some(项 => 项.dataset.phoneMail === 编号), '归档后不应留在收件箱');
  按钮('[data-mail-view="归档"]')?.click();
  const 归档行 = 内容().querySelectorAll('.phone-mail-row').find(项 => 项.dataset.phoneMail === 编号);
  assert.ok(归档行, '归档后应出现在归档列表');
  归档行.click();
  按钮('[data-mail-action="delete"]')?.click();
  assert.ok(!内容().querySelectorAll('.phone-mail-row').some(项 => 项.dataset.phoneMail === 编号), '删除后不应出现在列表');
});

test('矩阵_银行_存取后流水记录真实资产变化', () => {
  界面.世界客户端({ 任务列表: () => [], 发送动作: () => {}, 银行存款: () => true, 银行取款: () => true, 完成度: () => null });
  上线();
  界面.设置资产({ cash: 5000, bank: 2000 });
  界面.派发({ type: 'leonida:assets', detail: { cash: 5000, bank: 2000 } });
  打开('bank');
  assert.ok(内容().textContent.includes('$5,000'));
  const 存款 = 内容().querySelectorAll('button').find(项 => 项.dataset.bankAction === 'deposit' && 项.dataset.bankTier === '100');
  assert.ok(存款);
  存款.click();
  界面.派发({ type: 'leonida:assets', detail: { cash: 4900, bank: 2100 } });
  打开('bank');
  const 流水 = 内容().querySelectorAll('.phone-ledger-row');
  assert.ok(流水.length >= 1, '应有流水记录');
  assert.equal(流水[0].dataset.ledgerKind, '存入');
  assert.ok(流水[0].textContent.includes('100'));
  assert.ok(内容().querySelectorAll('.phone-transfer-row').every(项 => 项.disabled), '转账未开通时必须禁用');
});

test('矩阵_地图_放置与删除自定义标记', () => {
  打开('map');
  assert.ok(内容().querySelector('canvas'));
  const 放置 = 按钮('[data-phone-map-action="add"]');
  assert.ok(放置);
  放置.click();
  assert.equal(内容().querySelectorAll('.phone-map-custom-row').length, 1);
  按钮('[data-custom-marker-delete]')?.click();
  assert.equal(内容().querySelectorAll('.phone-map-custom-row').length, 0);
});

test('矩阵_出行_选择目的地显示估价并下单写入历史', () => {
  打开('travel');
  assert.equal(内容().dataset.phoneTravelCount, '4');
  const 目的地 = 内容().querySelectorAll('button').find(项 => 项.dataset.rideDest === 'haibin');
  assert.ok(目的地);
  目的地.click();
  const 摘要 = 内容().querySelector('.phone-ride-summary');
  assert.ok(摘要);
  assert.ok(摘要.textContent.includes('$'));
  const 下单 = 按钮('[data-ride-order]');
  assert.ok(下单);
  下单.click();
  assert.ok(内容().querySelector('.phone-ride-progress'));
  assert.equal(内容().querySelector('.phone-ride-progress')?.dataset.rideStatus, '派车');
});

test('矩阵_任务_分类筛选切换后列表随之变化', () => {
  界面.世界客户端({ 任务列表: () => [任务快照('m-active', 'active'), 任务快照('m-open', 'available'), 任务快照('m-done', 'completed')], 发送动作: () => {}, 银行存款: () => true, 银行取款: () => true, 完成度: () => null });
  上线();
  打开('missions');
  assert.equal(内容().querySelectorAll('.mission-entry').length, 3);
  按钮('[data-mission-filter="已完成"]')?.click();
  assert.equal(内容().querySelectorAll('.mission-entry').length, 1);
  按钮('[data-mission-filter="可接"]')?.click();
  assert.equal(内容().querySelectorAll('.mission-entry').length, 1);
  按钮('[data-mission-filter="进行中"]')?.click();
  assert.equal(内容().querySelectorAll('.mission-entry').length, 1);
  按钮('[data-mission-filter="全部"]')?.click();
  assert.equal(内容().querySelectorAll('.mission-entry').length, 3);
});

test('矩阵_音乐_五台电台可收藏并持久化', () => {
  打开('music');
  const 台 = 内容().querySelectorAll('.phone-radio-row');
  assert.equal(台.length, 5);
  const 收藏 = 按钮('[data-radio-fav="2"]');
  assert.ok(收藏);
  assert.equal(收藏.getAttribute('aria-pressed'), 'false');
  收藏.click();
  assert.equal(按钮('[data-radio-fav="2"]')?.getAttribute('aria-pressed'), 'true');
  按钮('[data-radio-station="1"]')?.click();
  打开('music');
  assert.equal(按钮('[data-radio-fav="2"]')?.getAttribute('aria-pressed'), 'true');
});

test('矩阵_镜头_滤镜网格与定时切换并持久化', () => {
  打开('camera');
  const 预览 = 内容().querySelector('.phone-lens-preview');
  assert.ok(预览);
  assert.equal(预览.dataset.lensFilter, '原色');
  按钮('[data-lens-filter="霓虹"]')?.click();
  assert.equal(内容().querySelector('.phone-lens-preview')?.dataset.lensFilter, '霓虹');
  assert.ok(String(内容().querySelector('.phone-lens-preview')?.style.filter).includes('hue-rotate'));
  按钮('[data-lens-grid]')?.click();
  assert.equal(内容().querySelector('.phone-lens-preview')?.classList.contains('phone-lens-grid'), true);
  按钮('[data-lens-timer="10"]')?.click();
  打开('photos');
  打开('camera');
  assert.equal(内容().querySelector('.phone-lens-preview')?.dataset.lensFilter, '霓虹');
  assert.equal(按钮('[data-lens-timer="10"]')?.getAttribute('aria-selected'), 'true');
});

test('矩阵_主屏_分页与重排顺序持久化', () => {
  回到首页();
  const 第一页 = 内容().querySelectorAll('button').filter(项 => 项.dataset.phoneApp);
  assert.equal(第一页.length, 8);
  按钮('[data-phone-pager="next"]')?.click();
  const 第二页 = 内容().querySelectorAll('button').filter(项 => 项.dataset.phoneApp);
  assert.equal(第二页.length, 8);
  按钮('[data-phone-pager="next"]')?.click();
  const 第三页 = 内容().querySelectorAll('button').filter(项 => 项.dataset.phoneApp);
  assert.equal(第三页.length, 1);
  按钮('[data-phone-pager="prev"]')?.click();
  按钮('[data-phone-pager="prev"]')?.click();
  按钮('[data-phone-reorder]')?.click();
  assert.equal(内容().querySelectorAll('.phone-reorder-row').length, 17);
  内容().querySelectorAll('button').find(项 => 项.dataset.phoneMoveApp === 'photos' && 项.dataset.phoneMove === '1')?.click();
  const 首位 = 内容().querySelectorAll('button').filter(项 => 项.dataset.phoneApp)[0];
  assert.equal(首位.dataset.phoneApp, 'messages');
  打开('bank');
  按键('Escape');
  const 回首页首位 = 内容().querySelectorAll('button').filter(项 => 项.dataset.phoneApp)[0];
  assert.equal(回首页首位.dataset.phoneApp, 'messages');
  按钮('[data-phone-reorder]')?.click();
  内容().querySelectorAll('button').find(项 => 项.dataset.phoneMoveApp === 'photos' && 项.dataset.phoneMove === '-1')?.click();
});

test('矩阵_短视频_点赞计数与分享提示', () => {
  界面.派发({ type: 'leonida:world-event', detail: { type: 'rob:started', actorId: 'other', payload: { x: 4, z: 470 } } });
  打开('shorts');
  内容().querySelectorAll('button').find(项 => 项.dataset.socialTab === '视频')?.click();
  const 点赞 = 按钮('.phone-shorts-like');
  assert.ok(点赞);
  assert.equal(点赞.getAttribute('aria-pressed'), 'false');
  const 前 = Number(String(内容().querySelector('.phone-shorts-like-count')?.textContent).replace(/\D/g, ''));
  点赞.click();
  assert.equal(按钮('.phone-shorts-like')?.getAttribute('aria-pressed'), 'true');
  const 后 = Number(String(内容().querySelector('.phone-shorts-like-count')?.textContent).replace(/\D/g, ''));
  assert.equal(后, 前 + 1);
  按钮('.phone-shorts-share')?.click();
  assert.ok(内容().querySelector('.phone-share-status'));
});

test('矩阵_好友_屏蔽后再取消屏蔽恢复操作', () => {
  const 列表 = 界面.元素('friend-list');
  列表.replaceChildren();
  const 行 = 界面.文档.createElement('div') as unknown as 假元素;
  行.className = 'friend-row';
  行.textContent = '好友 甲';
  列表.appendChild(行);
  上线();
  打开('friends');
  const 屏蔽 = 按钮('[data-friend-block]');
  assert.ok(屏蔽);
  屏蔽.click();
  assert.equal(按钮('[data-friend-block]')?.getAttribute('aria-pressed'), 'true');
  assert.equal(按钮('[data-friend-block]')?.textContent, 中文表['手机.好友.取消屏蔽']);
  按钮('[data-friend-block]')?.click();
  assert.equal(按钮('[data-friend-block]')?.getAttribute('aria-pressed'), 'false');
});

test('矩阵_相册_无渲染画布时拍照入口禁用且空态提示', () => {
  打开('photos');
  const 拍照 = 按钮('[data-phone-capture]');
  assert.ok(拍照);
  assert.equal(拍照.disabled, true);
  assert.ok(内容().textContent.includes(中文表['手机.暂无照片']));
});

after(() => { 手机.销毁(); 界面.恢复(); });

test('矩阵_天气_读服务端快照渲染当前与次日', () => {
  界面.世界客户端({
    快照: {
      room: {
        区域天气: {
          种子: 91357, 游戏分钟: 1500, 季节: '夏', 季节日程: '亚热带',
          区域表: [{ 区域id: '罪恶都市', 天气: '小雨', 已持续秒: 60, 保持秒: 200, 飓风: false }]
        }
      }
    }
  });
  打开('weather');
  const 区 = 内容().querySelector('.phone-weather');
  assert.equal(区?.dataset.weatherState, '就绪');
  assert.equal(区?.dataset.weatherCurrent, '小雨');
  assert.ok(区?.dataset.weatherNext);
  assert.ok(内容().textContent.includes(中文表['手机.天气.次日']));
  assert.ok(内容().textContent.includes('°'));
  界面.世界客户端({});
});

test('矩阵_社交_加为联系人与标注活动', () => {
  打开('shorts');
  内容().querySelectorAll('button').find(项 => 项.dataset.socialTab === '动态')?.click();
  const 加 = 内容().querySelectorAll('button').find(项 => 项.dataset.socialContact);
  assert.ok(加, '应有可加为联系人的动态');
  const 编号 = 加?.dataset.socialContact;
  加?.click();
  assert.ok(内容().querySelector('.phone-social-contacts'));
  assert.ok(内容().textContent.includes(中文表['手机.社交.已加联系人'].split('{名称}')[0]));
  assert.ok(内容().querySelectorAll('button').find(项 => 项.dataset.socialContact === 编号)?.disabled);
  const 标 = 内容().querySelectorAll('button').find(项 => 项.dataset.socialMark);
  assert.ok(标);
  标?.click();
  assert.ok(内容().textContent.includes(中文表['手机.社交.已标注'].split('{名称}')[0]));
});

test('矩阵_公告_筛选与详情标注', () => {
  打开('bulletin');
  const 全部数 = Number(内容().querySelector('.phone-bulletin-list')?.dataset.bulletinCount);
  assert.ok(全部数 >= 4);
  内容().querySelectorAll('button').find(项 => 项.dataset.bulletinCategory === '治安')?.click();
  assert.equal(Number(内容().querySelector('.phone-bulletin-list')?.dataset.bulletinCount), 2);
  内容().querySelectorAll('button').find(项 => 项.dataset.bulletin)?.click();
  assert.ok(内容().querySelector('.phone-bulletin-detail'));
  内容().querySelectorAll('button').find(项 => 项.dataset.bulletinMark)?.click();
  assert.ok(内容().textContent.includes(中文表['手机.社交.已标注'].split('{名称}')[0]));
});

test('矩阵_杂志_封面到目录到正文', () => {
  打开('magazine');
  assert.equal(内容().querySelector('.phone-magazine-covers')?.dataset.magazineCount, '2');
  内容().querySelectorAll('button').find(项 => 项.dataset.magazineCover === 'issue-city')?.click();
  assert.ok(内容().querySelector('.phone-magazine-toc'));
  内容().querySelectorAll('button').find(项 => 项.dataset.magazineToc === 'issue-city-dining')?.click();
  assert.ok(内容().querySelector('.phone-magazine-article'));
  assert.ok(内容().textContent.includes(中文表['手机.杂志.情报']));
});

test('矩阵_WAiNK_扫车结果与登记', () => {
  const 全局 = globalThis as unknown as { __game?: unknown };
  const 原 = 全局.__game;
  全局.__game = { trafficSystem: { cars: [], 取可接管车辆: () => [{ id: 'traffic:1', x: 0, z: 0, 有司机: false, 行驶中: false, 型号: 'taxi', 距离: 9 }] } };
  界面.世界客户端({
    车库快照: () => ({ 现金: 0, 上限: 0, 车位: [{ 载具id: 'v1', 车型名: '轿车', 车种: '轿车', 状态: '世界', 状态文本: '', 改装摘要: '', 已投保: false, 已装追踪器: false, 售价: 100, 登记费: 560 }] }),
    登记载具: () => true,
    发送动作: () => {}
  });
  打开('waink');
  assert.equal(内容().querySelector('.phone-waink')?.dataset.wainkScan, '1');
  assert.ok(内容().textContent.includes(中文表['手机.WAiNK.登记费']));
  const 登记 = 内容().querySelectorAll('button').find(项 => 项.dataset.wainkRegister);
  assert.ok(登记);
  登记?.click();
  assert.ok(内容().textContent.includes(中文表['手机.WAiNK.登记已提交']));
  全局.__game = 原;
  界面.世界客户端({});
});

test('矩阵_出行_服务切换与公交固定价', () => {
  打开('travel');
  内容().querySelectorAll('button').find(项 => 项.dataset.rideService === 'bus')?.click();
  assert.equal(内容().querySelectorAll('button').find(项 => 项.dataset.rideService === 'bus')?.getAttribute('aria-selected'), 'true');
  const 行 = 内容().querySelectorAll('button').find(项 => 项.dataset.rideDest === 'haibin');
  assert.ok(行?.textContent.includes('$15'));
  assert.ok(内容().textContent.includes(中文表['手机.出行.渠道']));
});

test('矩阵_出行_付费只认服务端确认', () => {
  const 发送: Array<{ 动作: string; 参数?: Record<string, unknown> }> = [];
  界面.世界客户端({
    任务列表: () => [],
    完成度: () => null,
    银行存款: () => true,
    银行取款: () => true,
    发送动作: (动作: string, 参数?: Record<string, unknown>) => { 发送.push({ 动作, 参数 }); }
  });
  上线();
  打开('travel');
  const 实例 = 手机 as unknown as {
    叫车: (目的地id: string) => void;
    叫车会话: { 状态: string } | null;
    结算行程: (跳过: boolean) => void;
    出行状态: string;
    出行历史: unknown[];
  };
  实例.叫车('haibin');
  assert.ok(实例.叫车会话);
  实例.叫车会话!.状态 = '到达';
  const 前 = 实例.出行历史.length;
  实例.结算行程(false);
  assert.equal(实例.出行状态, 中文表['手机.出行.等待服务端']);
  assert.equal(发送.filter(项 => 项.动作 === 'ride:pay').length, 0, '回执前不得发送');
  界面.跑定时器();
  const 车费请求 = [...发送].reverse().find(项 => 项.动作 === 'ride:pay');
  assert.ok(车费请求, '应把车费提交给服务端');
  assert.equal(typeof 车费请求?.参数?.金额, 'number');
  assert.equal(实例.出行历史.length, 前, '服务端未确认时不得写行程历史');
  assert.equal(实例.出行状态, 中文表['手机.出行.等待服务端']);
  界面.派发({ type: 'leonida:world-event', detail: { type: 'ride:paid', actorId: 'me', payload: { 金额: 55 } } });
  assert.equal(实例.出行历史.length, 前 + 1);
  assert.equal(实例.出行状态, 中文表['手机.出行.已支付']);
});

test('矩阵_出行_派车有车即在途无车即可见失败', () => {
  const 全局 = globalThis as unknown as { __game?: unknown };
  const 原 = 全局.__game;
  const 实例 = 手机 as unknown as {
    叫车: (目的地id: string) => void;
    推进叫车: () => void;
    叫车会话: { 状态: string; 车槽: number; 搜索次数: number } | null;
  };
  界面.世界客户端({ 任务列表: () => [], 完成度: () => null, 银行存款: () => true, 银行取款: () => true, 发送动作: () => {} });
  上线();
  全局.__game = { trafficSystem: { cars: [{ slot: 7, bodyType: 'taxi', edge: { sx: 0, sz: -100, dx: 0, dz: 1, rx: 1, rz: 0, len: 600 }, lane: 0, s: 50, x: 0, z: 50, speed: 8 }] } };
  打开('travel');
  内容().querySelectorAll('button').find(项 => 项.dataset.rideService === 'taxi')?.click();
  实例.叫车('haibin');
  实例.推进叫车();
  assert.equal(实例.叫车会话?.状态, '在途', `位置=${JSON.stringify((实例 as unknown as { 位置: unknown }).位置)} 会话=${JSON.stringify(实例.叫车会话)}`);
  assert.equal(实例.叫车会话?.车槽, 7);
  全局.__game = { trafficSystem: { cars: [] } };
  打开('travel');
  实例.叫车('haibin');
  实例.推进叫车();
  实例.推进叫车();
  实例.推进叫车();
  assert.equal(实例.叫车会话?.状态, '无车');
  assert.ok(内容().querySelector('[data-ride-retry]'));
  全局.__game = 原;
  界面.世界客户端({});
});

test('矩阵_出行_派车不限来向且250m内取最近', () => {
  const 全局 = globalThis as unknown as { __game?: unknown };
  const 原 = 全局.__game;
  const 实例 = 手机 as unknown as { 叫车: (目的地id: string) => void; 推进叫车: () => void; 叫车会话: { 状态: string; 车槽: number } | null };
  界面.世界客户端({ 任务列表: () => [], 完成度: () => null, 银行存款: () => true, 银行取款: () => true, 发送动作: () => {} });
  上线();
  全局.__game = { trafficSystem: { cars: [
    { slot: 11, bodyType: 'taxi', edge: { sx: 0, sz: 0, dx: 0, dz: 1, rx: 1, rz: 0, len: 400 }, lane: 0, s: 240, x: 0, z: 240, speed: 8 },
    { slot: 12, bodyType: 'taxi', edge: { sx: 0, sz: 0, dx: 0, dz: 1, rx: 1, rz: 0, len: 400 }, lane: 0, s: 300, x: 0, z: 300, speed: 8 }
  ] } };
  打开('travel');
  内容().querySelectorAll('button').find(项 => 项.dataset.rideService === 'taxi')?.click();
  (实例 as unknown as { 位置: { x: number; z: number } }).位置 = { x: 0, z: 0 };
  实例.叫车('haibin');
  实例.推进叫车();
  assert.equal(实例.叫车会话?.状态, '在途');
  assert.equal(实例.叫车会话?.车槽, 11, `应选 250m 内最近的一辆，不限制来向；位置=${JSON.stringify((实例 as unknown as { 位置: unknown }).位置)}`);
  const 选中车 = (全局.__game as { trafficSystem: { cars: Array<Record<string, unknown>> } }).trafficSystem.cars.find(车 => 车.slot === 11)!;
  assert.equal((选中车.预约 as { 阶段: string }).阶段, '前往', '选中后应写入预约');
  assert.deepEqual((选中车.预约 as { 目标: unknown }).目标, { x: 0, z: 0 });
  实例.叫车会话!.状态 = '到达';
  (实例 as unknown as { 结算行程: (跳过: boolean) => void }).结算行程(false);
  assert.equal(选中车.预约, null, '结算后必须清预约');
  全局.__game = 原;
  界面.世界客户端({});
});

test('矩阵_出行_到达态退出路径都清预约', () => {
  const 全局 = globalThis as unknown as { __game?: unknown };
  const 原 = 全局.__game;
  const 实例 = 手机 as unknown as {
    叫车: (目的地id: string) => void;
    推进叫车: () => void;
    推进到达监护: () => void;
    结算行程: (跳过: boolean) => void;
    叫车会话: { 状态: string; 车槽: number; 到达时刻: number } | null;
    位置: { x: number; z: number };
    出行历史: unknown[];
    出行状态: string;
  };
  const 发送: string[] = [];
  界面.世界客户端({ 任务列表: () => [], 完成度: () => null, 银行存款: () => true, 银行取款: () => true, 发送动作: (动作: string) => { 发送.push(动作); } });
  上线();
  const 造车 = () => ({ slot: 21, bodyType: 'taxi', edge: { sx: 0, sz: 0, dx: 0, dz: 1, rx: 1, rz: 0, len: 600 }, lane: 0, s: 30, x: 0, z: 30, speed: 8 });
  const 打开并到达 = () => {
    全局.__game = { trafficSystem: { cars: [造车()] } };
    打开('travel');
    内容().querySelectorAll('button').find(项 => 项.dataset.rideService === 'taxi')?.click();
    实例.位置 = { x: 0, z: 0 };
    实例.叫车('haibin');
    实例.推进叫车();
    实例.叫车会话!.状态 = '到达';
    (实例.叫车会话 as unknown as { 到达时刻: number }).到达时刻 = Date.now();
    return (全局.__game as { trafficSystem: { cars: Array<Record<string, unknown>> } }).trafficSystem.cars[0];
  };
  const 车甲 = 打开并到达();
  车甲.预约 = { 目标: { x: 0, z: 0 }, 阶段: '停车' };
  (实例.叫车会话 as unknown as { 到达时刻: number }).到达时刻 = Date.now() - 61000;
  实例.推进到达监护();
  assert.equal(车甲.预约, null, '超时应清预约');
  assert.equal(实例.叫车会话, null, '超时应会话置空');
  assert.equal(实例.出行状态, 中文表['手机.出行.已超时']);
  const 车乙 = 打开并到达();
  车乙.预约 = { 目标: { x: 0, z: 0 }, 阶段: '停车' };
  实例.位置 = { x: 120, z: 0 };
  实例.推进到达监护();
  assert.equal(车乙.预约, null, '离开应清预约');
  assert.equal(实例.出行状态, 中文表['手机.出行.已离开']);
  const 车丙 = 打开并到达();
  车丙.预约 = { 目标: { x: 0, z: 0 }, 阶段: '停车' };
  const 前 = 实例.出行历史.length;
  实例.结算行程(false);
  界面.跑定时器();
  assert.equal(车丙.预约, null, '支付前清预约');
  界面.派发({ type: 'leonida:world-event', detail: { type: 'ride:paid', actorId: 'me', payload: { 金额: 55 } } });
  界面.派发({ type: 'leonida:world-event', detail: { type: 'ride:paid', actorId: 'me', payload: { 金额: 55 } } });
  assert.equal(实例.出行历史.length, 前 + 1, '只记一次行程');
  全局.__game = 原;
  界面.世界客户端({});
});

function 壳(): 假元素 { return 界面.元素('phone-system'); }
function 壳查(选择器: string): 假元素 | null { return 壳().querySelector(选择器); }
function 壳全查(选择器: string): 假元素[] { return 壳().querySelectorAll(选择器); }
function 壳按钮(选择器: string): 假元素 {
  const 节点 = 壳查(选择器);
  assert.ok(节点, `壳层缺少 ${选择器}`);
  return 节点 as 假元素;
}
function 重开手机(): void {
  if (可见()) 界面.元素('phone-close').click();
  assert.equal(可见(), false, '手机应已关闭');
  界面.派发({ type: 'leonida:phone' });
  assert.equal(可见(), true, '手机应重新打开');
}
function 解锁(): void {
  回到首页();
  if (壳().dataset.phoneState === 'lock') 按键('Enter');
  assert.equal(壳().dataset.phoneState, 'home');
}
function 开控制中心(): void {
  解锁();
  壳按钮('[data-phone-shell="cc"]').click();
  assert.equal(壳().dataset.phoneOverlay, 'cc');
}
function 开设置(): void {
  开控制中心();
  壳按钮('[data-phone-cc-action="settings"]').click();
  assert.equal(壳().dataset.phoneOverlay, 'settings');
}

test('壳_打开先锁屏_回车点击与返回键都能解锁', () => {
  重开手机();
  assert.equal(壳().dataset.phoneState, 'lock');
  assert.ok(壳查('.phone-lock'));
  assert.ok(内容().querySelector('.phone-grid'), '锁屏下主屏网格仍需渲染');
  按键('Enter');
  assert.equal(壳().dataset.phoneState, 'home');
  重开手机();
  壳按钮('.phone-lock').click();
  assert.equal(壳().dataset.phoneState, 'home');
  重开手机();
  按键('Escape');
  assert.equal(可见(), true, '锁屏态 Escape 只解锁不关手机');
  assert.equal(壳().dataset.phoneState, 'home');
  重开手机();
  按键('Space');
  assert.equal(壳().dataset.phoneState, 'home');
});

test('壳_设置可关闭先锁屏并持久化', () => {
  开设置();
  壳按钮('[data-phone-settings="lock"]').click();
  assert.equal(壳().dataset.phoneLockEnabled, '0');
  壳按钮('[data-phone-settings-close]').click();
  assert.equal(壳().dataset.phoneOverlay, 'none');
  重开手机();
  assert.equal(壳().dataset.phoneState, 'home');
  const 存 = JSON.parse(localStorage.getItem('leonida.phone.shell') ?? '{}') as Record<string, unknown>;
  assert.equal(存.锁屏, false);
  开设置();
  壳按钮('[data-phone-settings="lock"]').click();
  壳按钮('[data-phone-settings-close]').click();
  重开手机();
  assert.equal(壳().dataset.phoneState, 'lock');
  按键('Enter');
});

test('壳_控制中心_亮度音量电台手电筒相机锁屏都是真功能', () => {
  开控制中心();
  const 亮度 = 壳按钮('[data-phone-slider="brightness"]');
  亮度.value = '40';
  亮度.派发({ type: 'input' });
  assert.equal(壳().dataset.phoneBrightness, '40');
  const 遮罩 = 壳按钮('.phone-dim');
  assert.ok(Number(遮罩.style.opacity) > 0);
  const 音量事件: unknown[] = [];
  const 窗口 = (globalThis as unknown as { window: { addEventListener: (类型: string, 函数: (事件: { detail?: unknown }) => void) => void } }).window;
  窗口.addEventListener('leonida:radio-volume', 事件 => 音量事件.push(事件.detail));
  const 音量 = 壳按钮('[data-phone-slider="volume"]');
  音量.value = '80';
  音量.派发({ type: 'input' });
  assert.deepEqual(音量事件, [0.8]);
  let 关电台 = 0;
  窗口.addEventListener('leonida:radio-off', () => { 关电台 += 1; });
  壳按钮('[data-phone-cc-action="radio-off"]').click();
  assert.equal(关电台, 1);
  壳按钮('[data-phone-cc-action="torch"]').click();
  assert.equal(壳().dataset.phoneTorch, '1');
  壳按钮('[data-phone-cc-action="torch"]').click();
  assert.equal(壳().dataset.phoneTorch, '0');
  壳按钮('[data-phone-cc-action="camera"]').click();
  assert.equal(壳().dataset.phoneOverlay, 'none');
  assert.equal(标题(), 中文表['手机.镜头']);
  开控制中心();
  壳按钮('[data-phone-cc-action="lock"]').click();
  assert.equal(壳().dataset.phoneState, 'lock');
  assert.equal(壳().dataset.phoneOverlay, 'none');
  按键('Enter');
  开控制中心();
  壳按钮('[data-phone-cc-action="settings"]').click();
  assert.equal(壳().dataset.phoneOverlay, 'settings');
  壳按钮('[data-phone-settings-close]').click();
  开控制中心();
  亮度.value = '100';
  亮度.派发({ type: 'input' });
  音量.value = '50';
  音量.派发({ type: 'input' });
  壳按钮('[data-phone-shell="cc"]').click();
});

test('壳_设置面板_壁纸主题少玻璃与持久化', () => {
  开设置();
  壳按钮('[data-phone-wallpaper-option="pearl"]').click();
  assert.equal(壳().dataset.phoneWallpaper, 'pearl');
  壳按钮('[data-phone-theme-option="light"]').click();
  assert.equal(壳().dataset.phoneTone, 'light');
  壳按钮('[data-phone-theme-option="dark"]').click();
  assert.equal(壳().dataset.phoneTone, 'dark');
  壳按钮('[data-phone-theme-option="auto"]').click();
  assert.equal(壳().dataset.phoneTone, 'dark');
  壳按钮('[data-phone-settings="less-glass"]').click();
  assert.equal(壳().dataset.phoneLessGlass, '1');
  壳按钮('[data-phone-settings="less-glass"]').click();
  assert.equal(壳().dataset.phoneLessGlass, '0');
  const 存 = JSON.parse(localStorage.getItem('leonida.phone.shell') ?? '{}') as Record<string, unknown>;
  assert.equal(存.壁纸, 'pearl');
  assert.equal(存.主题, '自动');
  壳按钮('[data-phone-settings-close]').click();
});

test('壳_切换器_最近应用卡片可关闭可切回', () => {
  打开('bank');
  打开('weather');
  assert.equal(标题(), 中文表['手机.天气']);
  壳按钮('[data-phone-shell="home-indicator"]').click();
  assert.equal(壳().dataset.phoneState, 'home');
  assert.equal(壳().dataset.phoneOverlay, 'none');
  壳按钮('[data-phone-shell="home-indicator"]').click();
  assert.equal(壳().dataset.phoneOverlay, 'switcher');
  const 卡 = 壳全查('.phone-sw-card');
  assert.ok(卡.length >= 2);
  assert.equal(卡[0].dataset.phoneSwitcherApp, 'weather');
  壳按钮('[data-phone-switcher-close="weather"]').click();
  assert.ok(!壳全查('.phone-sw-card').some(项 => 项.dataset.phoneSwitcherApp === 'weather'));
  壳按钮('[data-phone-switcher-app="bank"]').click();
  assert.equal(壳().dataset.phoneOverlay, 'none');
  assert.equal(标题(), 中文表['银行']);
  壳按钮('[data-phone-shell="home-indicator"]').click();
  壳按钮('[data-phone-shell="home-indicator"]').click();
  assert.equal(壳().dataset.phoneOverlay, 'switcher');
  按键('Escape');
  assert.equal(壳().dataset.phoneOverlay, 'none');
});

test('壳_Spotlight_搜索应用并打开', () => {
  解锁();
  壳按钮('[data-phone-spotlight-open]').click();
  assert.equal(壳().dataset.phoneOverlay, 'spotlight');
  const 输入 = 壳按钮('[data-phone-spotlight-input]');
  输入.value = '银行';
  输入.派发({ type: 'input' });
  assert.ok(壳全查('.phone-spotlight-item').length >= 1);
  壳按钮('[data-phone-spotlight-app="bank"]').click();
  assert.equal(壳().dataset.phoneOverlay, 'none');
  assert.equal(标题(), 中文表['银行']);
  解锁();
  壳按钮('[data-phone-spotlight-open]').click();
  按键('Escape');
  assert.equal(壳().dataset.phoneOverlay, 'none');
});

test('壳_灵动岛_电台与来电优先显示', () => {
  const 全局 = globalThis as unknown as { __game?: unknown };
  const 原 = 全局.__game;
  全局.__game = { audioSystem: { 电台信息: () => ({ 开启: true, 编号: 1, 台标: 'Vice FM', 曲目: 'Neon', 流派: 'Synth' }) } };
  打开('music');
  assert.equal(壳().dataset.phoneIsland, 'radio');
  assert.ok(壳按钮('.phone-island').textContent.includes('Vice FM'));
  assert.ok(壳按钮('.phone-island').textContent.includes('Neon'));
  全局.__game = 原;
  打开('ringtones');
  内容().querySelectorAll('button').find(项 => 项.dataset.phoneCall)?.click();
  assert.equal(壳().dataset.phoneIsland, 'call');
  assert.ok(壳按钮('.phone-island').textContent.includes(中文表['手机.来电提示']));
  内容().querySelectorAll('button').find(项 => 项.textContent === 中文表['手机.接听'])?.click();
  assert.equal(壳().dataset.phoneIsland, 'call');
  内容().querySelectorAll('button').find(项 => 项.dataset.phoneAction === 'back')?.click();
  assert.ok(['idle', 'notify'].includes(壳().dataset.phoneIsland), '返回后不再显示来电');
  打开('ringtones');
  内容().querySelectorAll('button').find(项 => 项.dataset.phoneCall)?.click();
  assert.equal(壳().dataset.phoneIsland, 'call');
  内容().querySelectorAll('button').find(项 => 项.textContent === 中文表['手机.挂断'])?.click();
  assert.ok(['idle', 'notify'].includes(壳().dataset.phoneIsland), '挂断后不再显示来电');
});

test('壳_手势_锁屏上滑解锁与底部上滑回主屏', () => {
  重开手机();
  assert.equal(壳().dataset.phoneState, 'lock');
  const 屏 = 壳按钮('.phone-screen');
  屏.派发({ type: 'pointerdown', clientX: 200, clientY: 700, pointerId: 1 } as never);
  屏.派发({ type: 'pointerup', clientX: 200, clientY: 560, pointerId: 1 } as never);
  assert.equal(壳().dataset.phoneState, 'home');
  打开('bank');
  屏.派发({ type: 'pointerdown', clientX: 200, clientY: 800, pointerId: 2 } as never);
  屏.派发({ type: 'pointerup', clientX: 200, clientY: 650, pointerId: 2 } as never);
  assert.equal(壳().dataset.phoneState, 'home');
  assert.ok(首页按钮('bank'));
});

test('壳_降级_低画质与少玻璃切到轻玻璃', () => {
  localStorage.setItem('leonida.quality.effective', 'low');
  界面.派发({ type: 'leonida:quality', detail: { 档位: 'low' } });
  重开手机();
  assert.equal(壳().dataset.phoneQuality, 'low');
  assert.equal(壳().dataset.phoneGlass, 'lite');
  localStorage.setItem('leonida.quality.effective', 'high');
  界面.派发({ type: 'leonida:quality', detail: { 档位: 'high' } });
  assert.equal(壳().dataset.phoneQuality, 'high');
  assert.equal(壳().dataset.phoneGlass, 'lite', '假 DOM 无 backdrop-filter 支持时降级');
  按键('Enter');
});

test('壳_关闭手机_状态归零并停止定时', () => {
  解锁();
  界面.元素('phone-close').click();
  assert.equal(可见(), false);
  assert.equal(壳().dataset.phoneState, 'closed');
  界面.派发({ type: 'leonida:phone' });
  assert.equal(可见(), true);
  assert.equal(壳().dataset.phoneState, 'lock');
  按键('Enter');
});

test('壳_壁纸明暗交叉_文字色跟随壁纸而非主题', () => {
  开设置();
  壳按钮('[data-phone-wallpaper-option="pearl"]').click();
  壳按钮('[data-phone-theme-option="dark"]').click();
  assert.equal(壳().dataset.phoneWallpaper, 'pearl');
  assert.equal(壳().dataset.phoneTone, 'dark');
  assert.equal(壳().dataset.phoneLightWall, '1');
  assert.equal(壳().classList.contains('phone-wall-light'), true);
  壳按钮('[data-phone-wallpaper-option="liquid"]').click();
  assert.equal(壳().dataset.phoneLightWall, '0');
  assert.equal(壳().classList.contains('phone-wall-light'), false);
  for (const 壁纸 of ['aurora', 'ocean', 'sunset', 'forest']) {
    壳按钮(`[data-phone-wallpaper-option="${壁纸}"]`).click();
    assert.equal(壳().dataset.phoneLightWall, '0', `深色+${壁纸}应是暗墙`);
    壳按钮('[data-phone-theme-option="light"]').click();
    assert.equal(壳().dataset.phoneTone, 'light');
    assert.equal(壳().dataset.phoneLightWall, '1', `浅色+${壁纸}应是亮墙`);
    assert.equal(壳().classList.contains('phone-wall-light'), true);
    壳按钮('[data-phone-theme-option="dark"]').click();
  }
  壳按钮('[data-phone-wallpaper-option="pearl"]').click();
  壳按钮('[data-phone-theme-option="light"]').click();
  assert.equal(壳().dataset.phoneLightWall, '1');
  壳按钮('[data-phone-wallpaper-option="liquid"]').click();
  壳按钮('[data-phone-theme-option="auto"]').click();
  壳按钮('[data-phone-settings-close]').click();
});

test('壳_手柄_锁屏确认键解锁不点穿且方向键不移动下层焦点', () => {
  重开手机();
  assert.equal(壳().dataset.phoneState, 'lock');
  const 焦点前 = 内容().querySelectorAll('button').filter(按钮 => Boolean(按钮.dataset.phoneApp)).find(按钮 => 按钮.getAttribute('aria-current') === 'true');
  assert.ok(焦点前);
  界面.手柄按键([13]);
  界面.帧();
  界面.手柄按键([]);
  界面.帧();
  assert.equal(壳().dataset.phoneState, 'lock', '锁屏态方向键不得解锁');
  const 焦点后 = 内容().querySelectorAll('button').filter(按钮 => Boolean(按钮.dataset.phoneApp)).find(按钮 => 按钮.getAttribute('aria-current') === 'true');
  assert.equal(焦点后, 焦点前, '锁屏态方向键不得移动下层焦点');
  界面.手柄按键([0]);
  界面.帧();
  界面.手柄按键([]);
  界面.帧();
  assert.equal(壳().dataset.phoneState, 'home', '锁屏态确认键应解锁到主屏');
  assert.equal(标题(), 中文表['手机.手机品牌'], '确认键不得点穿进应用');
  重开手机();
  界面.手柄按键([1]);
  界面.帧();
  界面.手柄按键([]);
  界面.帧();
  assert.equal(壳().dataset.phoneState, 'home', '锁屏态返回键应解锁且不点穿');
  assert.equal(标题(), 中文表['手机.手机品牌']);
  壳按钮('[data-phone-shell="cc"]').click();
  assert.equal(壳().dataset.phoneOverlay, 'cc');
  界面.手柄按键([1]);
  界面.帧();
  界面.手柄按键([]);
  界面.帧();
  assert.equal(壳().dataset.phoneOverlay, 'none', '浮层态返回键应关闭浮层');
});

test('壳_通知中心与切换器_状态刷新不重建卡片且玻璃条目有界', () => {
  界面.世界客户端({ 任务列表: () => [任务快照('mission-nc-1', 'available'), 任务快照('mission-nc-2', 'available')], 发送动作: () => {}, 银行存款: () => true, 银行取款: () => true, 完成度: () => null });
  上线();
  回到首页();
  壳按钮('[data-phone-shell="nc"]').click();
  assert.equal(壳().dataset.phoneOverlay, 'nc');
  const 列表 = 壳按钮('.phone-nc-list');
  const 卡们 = [...列表.children];
  assert.ok(卡们.length >= 2, '通知中心应有至少两条通知');
  const 首卡 = 卡们[0];
  const 未读卡 = 卡们.find(卡 => 卡.classList.contains('phone-nc-unread'));
  assert.ok(未读卡, '应有未读通知卡片');
  const 未读序 = 卡们.indexOf(未读卡);
  const 玻璃 = (手机 as unknown as { 外壳: { 玻璃: { 条目数: number } } }).外壳.玻璃;
  const 条目前 = 玻璃.条目数;
  const 更新 = (手机 as unknown as { 更新状态栏: () => void }).更新状态栏.bind(手机);
  for (let 次 = 0; 次 < 5; 次++) 更新();
  assert.equal(列表.children[0], 首卡, '状态刷新不得重建通知卡片');
  assert.equal(列表.children.length, 卡们.length);
  assert.ok(玻璃.条目数 <= 条目前, '无变化刷新不得新增玻璃条目');
  assert.ok(玻璃.条目数 < 200, '玻璃条目必须有界');
  未读卡.click();
  assert.notEqual(列表.children[未读序], 未读卡, '已读变化应重建通知卡片');
  assert.ok(玻璃.条目数 <= 条目前 + 2, '重建后旧卡片玻璃条目应注销');
  const 新卡 = 列表.children[未读序];
  assert.ok(String(新卡.style['backdrop-filter'] ?? '').includes('blur('), '重建后应立即刷新玻璃样式');
  壳按钮('.phone-nc-readall').click();
  assert.ok(玻璃.条目数 < 200);
  按键('Escape');
  assert.equal(壳().dataset.phoneOverlay, 'none');
  打开('bank');
  打开('weather');
  回到首页();
  壳按钮('[data-phone-shell="home-indicator"]').click();
  assert.equal(壳().dataset.phoneOverlay, 'switcher');
  const 切换列表 = 壳按钮('.phone-sw-row');
  const 切换卡 = [...切换列表.children];
  assert.ok(切换卡.length >= 2);
  const 首切换 = 切换卡[0];
  const 切换前 = 玻璃.条目数;
  for (let 次 = 0; 次 < 5; 次++) 更新();
  assert.equal(切换列表.children[0], 首切换, '状态刷新不得重建切换器卡片');
  assert.ok(玻璃.条目数 <= 切换前);
  壳按钮('[data-phone-switcher-close="weather"]').click();
  assert.ok(玻璃.条目数 < 200);
  按键('Escape');
  界面.世界客户端({});
});

test('壳_控制中心_未播放电台副标题隐藏且隐藏清理音量定时', () => {
  const 全局 = globalThis as unknown as { __game?: unknown };
  const 原 = 全局.__game;
  全局.__game = undefined;
  开控制中心();
  assert.equal(壳按钮('.phone-cc-music-title').textContent, 中文表['手机.壳.电台.未播放']);
  const 副 = 壳按钮('.phone-cc-music-sub');
  assert.equal(副.textContent, '');
  assert.equal((副 as unknown as { hidden?: boolean }).hidden, true);
  全局.__game = { audioSystem: { 电台信息: () => ({ 开启: true, 编号: 1, 台标: 'Vice FM', 曲目: 'Neon', 流派: 'Synth' }) } };
  (手机 as unknown as { 更新状态栏: () => void }).更新状态栏();
  assert.ok(壳按钮('.phone-cc-music-title').textContent.includes('Vice FM'));
  assert.equal(壳按钮('.phone-cc-music-sub').textContent, 中文表['手机.壳.灵动岛.电台']);
  assert.equal((壳按钮('.phone-cc-music-sub') as unknown as { hidden?: boolean }).hidden, false);
  全局.__game = 原;
  const 音量 = 壳按钮('[data-phone-slider="volume"]');
  音量.value = '70';
  音量.派发({ type: 'input' });
  const 外壳实例 = (手机 as unknown as { 外壳: { 音量定时: number } }).外壳;
  assert.ok(外壳实例.音量定时 > 0, '调音量应启动灵动岛定时');
  界面.元素('phone-close').click();
  assert.equal(可见(), false);
  assert.equal(外壳实例.音量定时, 0, '隐藏手机必须清理音量定时');
  界面.派发({ type: 'leonida:phone' });
  按键('Enter');
});

test('壳_主屏_短按打开应用_长按拖拽换位不误开', () => {
  回到首页();
  const 取按钮 = (编号: string) => 内容().querySelectorAll('button').find(按钮 => 按钮.dataset.phoneApp === 编号);
  const 首屏 = 内容().querySelectorAll('button').filter(按钮 => Boolean(按钮.dataset.phoneApp));
  assert.ok(首屏.length >= 2);
  const 甲编号 = 首屏[0].dataset.phoneApp;
  const 乙编号 = 首屏[1].dataset.phoneApp;
  首屏[0].派发({ type: 'pointerdown' });
  首屏[0].派发({ type: 'pointerup' });
  首屏[0].click();
  const 应用 = 应用清单.find(候选 => 候选.编号 === 甲编号);
  assert.ok(应用);
  assert.equal(标题(), 中文表[应用.标题键], '短按应打开应用');
  回到首页();
  const 甲 = 取按钮(甲编号);
  const 乙 = 取按钮(乙编号);
  assert.ok(甲 && 乙);
  甲.派发({ type: 'pointerdown' });
  界面.跑定时器();
  乙.派发({ type: 'pointerenter' });
  甲.派发({ type: 'pointerup' });
  甲.click();
  assert.equal(壳().dataset.phoneState, 'home', '长按拖拽后不得误开应用');
  assert.equal(标题(), 中文表['手机.手机品牌']);
  const 新首屏 = 内容().querySelectorAll('button').filter(按钮 => Boolean(按钮.dataset.phoneApp));
  assert.equal(新首屏[0].dataset.phoneApp, 乙编号, '长按拖拽应把甲移到乙的位置');
  assert.equal(新首屏[1].dataset.phoneApp, 甲编号);
});

test('壳_玻璃引擎_条目上限与注销', () => {
  const 引擎 = new 玻璃引擎();
  const 节点们 = Array.from({ length: 12 }, () => 界面.文档.createElement('div'));
  for (const 节点 of 节点们) 引擎.登记(节点 as unknown as HTMLElement, 'card');
  assert.equal(引擎.条目数, 12);
  引擎.注销(节点们[0] as unknown as HTMLElement);
  assert.equal(引擎.条目数, 11);
  for (let 序 = 0; 序 < 450; 序++) 引擎.登记(界面.文档.createElement('div') as unknown as HTMLElement, 'card');
  assert.ok(引擎.条目数 <= 400, `玻璃条目应有上限，实测 ${引擎.条目数}`);
});

test('壳_主屏_旧搜索隐藏保留钩子且状态栏现金可见', () => {
  回到首页();
  const 旧搜索 = 内容().querySelector('input[type="search"]');
  assert.ok(旧搜索, '旧搜索输入需保留为隐藏测试钩子');
  assert.equal(旧搜索.getAttribute('aria-hidden'), 'true');
  assert.equal(旧搜索.tabIndex, -1);
  assert.ok(壳查('[data-phone-spotlight-open]'), '主屏应有 Spotlight 入口');
  const 现金 = 壳查('#phone-money');
  assert.ok(现金, '状态栏应保留现金节点');
  const 右区 = 壳查('.phone-status-right');
  assert.ok(右区?.children.some(子 => 子.id === 'phone-money'), '现金节点应在状态栏右侧');
});

test('壳_世界事件_无关事件不重建新闻页且新闻事件会更新', () => {
  打开('news');
  const 原按钮 = 按钮('[data-news-id]');
  assert.ok(原按钮);
  界面.派发({ type: 'leonida:world-event', detail: { type: 'street:right-of-way', actorId: 'other', payload: { 等级: 1, x: 4, z: 470 } } });
  assert.equal(按钮('[data-news-id]'), 原按钮, '无关世界事件不应重建新闻页');
  界面.派发({ type: 'leonida:world-event', detail: { type: 'rob:started', actorId: 'other', payload: { x: 4, z: 470 } } });
  const 新按钮 = 按钮('[data-news-id]');
  assert.ok(新按钮);
  assert.notEqual(新按钮, 原按钮, '新闻事件应刷新新闻页');
  assert.equal(内容().querySelectorAll('[data-news-id]').includes(原按钮), false);
});

test('壳_世界事件_无关事件不重建短视频页', () => {
  打开('shorts');
  内容().querySelectorAll('button').find(项 => 项.dataset.socialTab === '视频')?.click();
  const 原点赞 = 按钮('.phone-shorts-like');
  assert.ok(原点赞);
  界面.派发({ type: 'leonida:world-event', detail: { type: 'street:right-of-way', actorId: 'other', payload: { 等级: 1, x: 4, z: 470 } } });
  assert.equal(按钮('.phone-shorts-like'), 原点赞, '无关世界事件不应重建短视频页');
});
