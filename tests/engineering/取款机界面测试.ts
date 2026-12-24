import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { 安装界面模拟, type 假元素 } from './测试用界面模拟.js';
import { 取款机点位, 取款校验, 取款窗口合计, 短视频播放器, 最近取款机 } from '../../client/gameplay/手机应用.js';
import { 文本 as 中文 } from '../../client/locales/zh-CN.js';
import { 商店表 } from '../../shared/domain/商店实体.js';
import { 是可行走陆地, 目的地注册表 } from '../../shared/domain/罪恶都市世界.js';
import { 收藏注册表 } from '../../shared/domain/收藏领域.js';
import { 存取参数, 口袋现金上限, 口袋取款上限 } from '../../shared/domain/经济领域.js';
import { 世界交互按键 } from '../../client/world/js/按键配置.js';
import { 买价文本 } from '../../client/ui/经济界面.js';

const 界面 = 安装界面模拟();
const { 手机系统 } = await import('../../client/gameplay/手机系统.js');
const 手机 = new 手机系统();
const 提示记录: Array<{ 来源?: string; 提示?: { 文本?: string; 按键?: string } | null }> = [];
(globalThis as unknown as { window: Window }).window.addEventListener('leonida:world-hint', (事件: Event) => { 提示记录.push((事件 as CustomEvent).detail); });
function 最近提示(): { 文本?: string; 按键?: string } | null {
  for (let i = 提示记录.length - 1; i >= 0; i--) if (提示记录[i].来源 === '取款机') return 提示记录[i].提示 ?? null;
  return null;
}
const 中文表: Record<string, string> = 中文;
const 取款记录: number[] = [];
界面.世界客户端({ 任务列表: () => [], 发送动作: () => {}, 银行存款: () => true, 银行取款: (金额: number) => { 取款记录.push(金额); return true; }, 完成度: () => null });

const 点位 = 取款机点位[0];

function 到达(x = 点位.x, z = 点位.z): void {
  界面.派发({ type: 'leonida:assets', detail: { cash: 900, bank: 300000 } });
  界面.派发({ type: 'leonida:location', detail: { x, z } });
}

function 提示(): 假元素 { return 界面.元素('atm-hint'); }
function 面板(): 假元素 { return 界面.元素('atm-panel'); }
function 面板可见(): boolean { return !面板().classList.contains('hidden'); }
function 状态文本(): string { return 面板().querySelector('[data-atm-status]')?.textContent ?? ''; }

function 取款(金额: number): void {
  const 输入框 = 面板().querySelector('[data-atm-amount]') as 假元素;
  输入框.value = String(金额);
  输入框.派发({ type: 'input' });
  (面板().querySelector('.atm-submit') as 假元素).click();
}

function 打开取款机(): void {
  到达();
  assert.equal(Boolean(最近提示()?.文本), true, '靠近取款机应发布交互提示');
  界面.派发({ type: 'leonida:world-action', detail: { 来源: '取款机' } });
  assert.equal(面板可见(), true, '交互动作应打开取款机面板');
}

test('取款机点位_派生数据且落在商店校验半径内又避开抢劫触发区', () => {
  assert.equal(取款机点位.length, 3);
  for (const 项 of 取款机点位) {
    const 商店 = 商店表[项.商店id];
    assert.ok(商店);
    const 距商店 = Math.hypot(项.x - 商店.x, 项.z - 商店.z);
    assert.ok(距商店 <= 商店.radius + 2.5 + 1e-6, `${项.编号} 超出商店旁偏移上限`);
    assert.ok(距商店 > 商店.radius * 0.8, `${项.编号} 与抢劫触发区重叠`);
    const 关联目的地 = { 'atm-haibin': 'haibin', 'atm-helipad': 'helipad', 'atm-jiaowai': 'jiaowai' }[项.编号];
    const 目的地 = 目的地注册表.find(候选 => 候选.id === 关联目的地);
    assert.ok(目的地, `${项.编号} 附近没有可直接抵达的地图点`);
    assert.ok(
      Math.hypot(目的地!.x - 项.x, 目的地!.z - 项.z) < Math.hypot(目的地!.x - 商店.x, 目的地!.z - 商店.z),
      `${项.编号} 未朝关联目的地偏移`
    );
    for (const 收藏 of 收藏注册表) assert.ok(Math.hypot(收藏.x - 项.x, 收藏.z - 项.z) > 5, `${项.编号} 与收藏点重叠会抢走交互键`);
    assert.equal(是可行走陆地({ x: 项.x, z: 项.z }), true, `${项.编号} 不在可行走陆地`);
    assert.notEqual(中文表[项.名称键], undefined);
  }
  assert.deepEqual(最近取款机({ x: 点位.x, z: 点位.z })?.点位.编号, 点位.编号);
  assert.equal(最近取款机({ x: 点位.x + 500, z: 点位.z }), null);
  assert.equal(最近取款机(null), null);
});

test('取款校验_单笔上限窗口限额与余额边界', () => {
  const 现在 = 1_000_000;
  assert.equal(取款校验(0, 1000, [], 现在).ok, false);
  assert.equal(取款校验(1.5, 1000, [], 现在).ok, false);
  assert.equal(取款校验(存取参数.单笔上限 + 1, 1_000_000, [], 现在).ok, false);
  assert.equal(取款校验(5000, 1000, [], 现在).ok, false);
  assert.equal(取款校验(存取参数.窗口金额上限 + 1, 1_000_000_000, [], 现在).ok, false);
  assert.equal(取款校验(100, 100, [], 现在).ok, true);
  const 记录 = [{ 时间: 现在 - 1000, 金额: 存取参数.单笔上限 }, { 时间: 现在 - 2000, 金额: 存取参数.单笔上限 }];
  assert.equal(取款窗口合计(记录, 现在), 200000);
  const 检查 = 取款校验(100000, 300000, 记录, 现在);
  assert.equal(检查.ok, false);
  if (!检查.ok) assert.equal(检查.问题, '窗口超限');
  assert.equal(取款校验(100000, 300000, 记录, 现在 + 存取参数.窗口毫秒).ok, true);
});

test('短视频播放器_自动推进循环暂停与跳帧', () => {
  const 播放器 = new 短视频播放器(3, 1000);
  assert.equal(播放器.帧序号(), 0);
  assert.equal(播放器.推进(500), false);
  assert.equal(播放器.进度(), 0.5);
  assert.equal(播放器.推进(600), true);
  assert.equal(播放器.帧序号(), 1);
  播放器.暂停();
  assert.equal(播放器.推进(5000), false);
  assert.equal(播放器.帧序号(), 1);
  播放器.继续();
  播放器.跳转(2);
  assert.equal(播放器.帧序号(), 2);
  assert.equal(播放器.推进(1000), true);
  assert.equal(播放器.帧序号(), 0);
  assert.equal(播放器.播放中(), true);
});

test('取款机界面_提示文案与面板金额来自服务端资产', () => {
  到达();
  assert.ok(最近提示()?.文本?.includes(中文表['取款机.便利店']));
  assert.equal(最近提示()?.按键, 世界交互按键.交互, '提示按键必须是当前绑定的交互键，不能写死字母键');
  界面.派发({ type: 'leonida:world-action', detail: { 来源: '取款机' } });
  assert.equal(面板可见(), true);
  assert.ok(面板().textContent.includes('$900'));
  assert.ok(面板().textContent.includes('$300,000'));
  assert.equal(状态文本(), 中文表['取款机.就绪']);
  assert.equal(面板().textContent.includes('游' + '戏数据'), false);
});

test('取款机界面_取款成功后按服务端资产变化确认并计入窗口', () => {
  打开取款机();
  取款记录.length = 0;
  取款(99);
  assert.deepEqual(取款记录, [99]);
  assert.equal(状态文本(), 中文表['取款机.提交中']);
  界面.派发({ type: 'leonida:assets', detail: { cash: 999, bank: 299901 } });
  assert.equal(状态文本(), 中文表['取款机.成功'].replace('{金额}', '$99'));
  assert.ok(面板().textContent.includes('$999'));
  assert.ok(面板().textContent.includes('$299,901'));
});

test('取款机界面_单笔超限余额不足与金额无效都不发送请求', () => {
  打开取款机();
  取款记录.length = 0;
  取款(存取参数.单笔上限 + 1);
  assert.ok(状态文本().includes('$100,000'));
  取款(0);
  assert.equal(状态文本(), 中文表['取款机.金额无效']);
  取款(1.5);
  assert.equal(状态文本(), 中文表['取款机.金额无效']);
  界面.派发({ type: 'leonida:assets', detail: { cash: 0, bank: 5000 } });
  取款(5001);
  assert.equal(状态文本(), 中文表['取款机.余额不足']);
  assert.deepEqual(取款记录, []);
});

test('取款机界面_随身现金上限拦截超取', () => {
  打开取款机();
  取款记录.length = 0;
  界面.派发({ type: 'leonida:assets', detail: { cash: 0, bank: 300000 } });
  const 可用 = 口袋取款上限({ 现金: 0, 银行: 300000 });
  assert.ok(可用 > 0 && 可用 < 存取参数.单笔上限, `口袋上限 ${可用} 必须比单笔上限更紧，否则这条用例失去意义`);
  取款(可用 + 1);
  assert.equal(状态文本(), 中文表['取款机.口袋不足'].replace('{金额}', 买价文本(可用)));
  取款(可用);
  assert.deepEqual(取款记录, [可用]);
  界面.派发({ type: 'leonida:assets', detail: { cash: 口袋现金上限, bank: 300000 - 可用 } });
  取款(1);
  assert.equal(状态文本(), 中文表['取款机.口袋已满'].replace('{金额}', 买价文本(口袋现金上限)));
  assert.deepEqual(取款记录, [可用]);
});

test('取款机界面_离开范围自动关闭并提示已离开', () => {
  打开取款机();
  界面.派发({ type: 'leonida:location', detail: { x: 点位.x + 80, z: 点位.z + 80 } });
  assert.equal(面板可见(), false);
  assert.equal(提示().textContent, 中文表['取款机.离开']);
  界面.派发({ type: 'leonida:world-action', detail: { 来源: '取款机' } });
  assert.equal(面板可见(), false);
});

test('取款机界面_四米内有可登载具时提示让位给上车', () => {
  到达();
  assert.equal(Boolean(最近提示()?.文本), true);
  const 载具事件 = (x: number, z: number) => ({ type: 'leonida:world-snapshot', detail: { self: { position: { x: 点位.x, z: 点位.z } }, entities: [{ id: 'heli-1', kind: 'vehicle', position: { x, z } }] } });
  界面.派发(载具事件(点位.x + 3.9, 点位.z));
  assert.equal(最近提示(), null, '载具在 3.9 m 内应撤回取款机提示');
  界面.派发(载具事件(点位.x + 4.01, 点位.z));
  assert.equal(Boolean(最近提示()?.文本), true, '载具超出 4 m 应恢复取款机提示');
  界面.派发({ type: 'leonida:world-snapshot', detail: { self: { position: { x: 点位.x, z: 点位.z } }, entities: [{ id: 'ped-1', kind: 'ped', position: { x: 点位.x, z: 点位.z } }] } });
  assert.equal(Boolean(最近提示()?.文本), true, '行人不是可登载具，不应让位');
  界面.派发({ type: 'leonida:world-snapshot', detail: { self: { position: { x: 点位.x, z: 点位.z } }, entities: [] } });
  assert.equal(Boolean(最近提示()?.文本), true);
});

test('取款机界面_离线关闭面板并提示离线', () => {
  打开取款机();
  界面.派发({ type: 'leonida:assets-offline' });
  assert.equal(面板可见(), false);
  assert.equal(提示().textContent, 中文表['取款机.离线']);
});

test('取款机界面_服务端拒绝显示原因而不是伪造成功', () => {
  打开取款机();
  取款记录.length = 0;
  取款(99);
  assert.deepEqual(取款记录, [99]);
  界面.派发({ type: 'leonida:action-rejected', detail: { action: 'bank:withdraw', code: 'ACTION_REJECTED' } });
  assert.equal(状态文本(), 中文表['取款机.服务端拒绝']);
  assert.ok(!面板().textContent.includes(中文表['取款机.成功'].replace('{金额}', '$99')));
});

test('短视频_无世界事件时给空态_有事件后按事件流推进与暂停', () => {
  界面.派发({ type: 'leonida:phone' });
  const 网格 = 界面.元素('phone-content').querySelector('.phone-grid') as 假元素;
  assert.ok(Number(网格.dataset.phonePages) > 1, '主屏应用超过一页，需翻页才能看到短视频');
  const 应用按钮 = () => 界面.元素('phone-content').querySelectorAll('button').find(按钮 => 按钮.dataset.phoneApp === 'shorts');
  let 首页 = 应用按钮();
  for (let 页 = 1; 页 < Number(网格.dataset.phonePages) && !首页; 页++) {
    (界面.元素('phone-content').querySelector('[data-phone-pager="next"]') as 假元素).click();
    首页 = 应用按钮();
  }
  assert.ok(首页, '主屏所有页里都没有短视频应用');
  首页.click();
  const 内容 = 界面.元素('phone-content');
  assert.ok(内容.querySelector('.phone-shorts'));
  assert.ok(内容.textContent.includes(中文表['手机.短视频.空']));
  assert.equal(内容.querySelector('.phone-shorts-title'), null);
  界面.派发({ type: 'leonida:world-event', detail: { type: 'rob:started', actorId: 'other', payload: { x: 4, z: 470 } } });
  assert.ok(内容.querySelector('.phone-shorts-title')?.textContent);
  const 轨道 = 内容.querySelector('.phone-shorts-track');
  assert.ok(轨道);
  assert.ok(Number(轨道.getAttribute('aria-valuenow')) >= 0);
  const 切换 = 内容.querySelector('.phone-shorts-toggle') as 假元素;
  切换.click();
  assert.equal(切换.textContent, 中文表['手机.短视频.继续']);
  const 下一帧 = 内容.querySelectorAll('button').find(按钮 => 按钮.textContent === 中文表['手机.短视频.下一帧']);
  assert.ok(下一帧);
  下一帧.click();
  assert.ok(内容.querySelector('.phone-shorts-title')?.textContent);
});

after(() => { 手机.销毁(); 界面.恢复(); });
