import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 文本 as 中文表 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文表 } from '../../client/locales/en-US.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');
const 视口 = await import('../../client/ui/视口高度.js');
const 日期组件 = await import('../../client/ui/出生日期选择器.js');

test('回边_软锁_认证卡有明确关闭入口且按来源分流', () => {
  const 页面 = 读('index.html');
  const 卡段 = 页面.slice(页面.indexOf('id="rz-card"'), 页面.indexOf('id="rz-身"') > 0 ? 页面.indexOf('<div class="rz-身"') : 页面.length);
  assert.ok(卡段.includes('id="rz-close"'), '认证卡必须有可点的关闭钮');
  assert.ok(/class="rz-卡关"/.test(卡段));
  const 样式 = 读('client/ui/认证卡片.css');
  assert.ok(/\.rz-卡关 \{[\s\S]*?position: absolute;/.test(样式));
  assert.ok(/\.rz-卡关::before \{[\s\S]*?width: var\(--认证-触控\);/.test(样式), '关闭钮命中区不小于 44px');
  assert.ok(/\.rz-卡关:focus-visible/.test(样式));
  const 源码 = 读('client/ui/认证卡片.ts');
  assert.ok(源码.includes("export type 认证来源 = '入口' | '游戏';"));
  assert.ok(源码.includes('关闭(来源: 认证来源): void'));
  assert.ok(源码.includes('function 请求关闭(): void'));
  assert.ok(源码.includes('选项.关闭(状态.来源)'), '关闭回调必须被真实调用，不许留死回调');
  assert.ok(源码.includes("元素('rz-close')?.addEventListener('click', 请求关闭);"));
  assert.ok(源码.includes("const 键 = 来源 === '游戏' ? '暂停.返回游戏' : '认证.关闭';"), '两种来源语义必须区分');
  const 键段 = 源码.slice(源码.indexOf("document.addEventListener('keydown', event => {"), 源码.indexOf('元素(\'rz-close\')'));
  assert.ok(/if \(有展开下拉\(\) \|\| 元素\('rz-calendar-pop'\)\) \{ 关闭浮层\(\); return; \}[\s\S]*?请求关闭\(\);/.test(键段), 'Esc 先关浮层再关整卡');
  const 原语 = 读('client/ui/自绘下拉.ts');
  assert.ok(/export function 有展开下拉\(\): boolean/.test(原语), '浮层是否展开由共用原语如实报告');
  assert.ok(原语.includes('展开集合.size > 0'), '原语要如实报告是否有浮层展开');
  const 账号 = 读('client/ui/账号界面.ts');
  assert.ok(账号.includes("卡片?.打开('登录', '入口')"));
  assert.ok(账号.includes("卡片?.打开(模式, '游戏')"));
  assert.ok(/关闭: \(来源\) => \{[\s\S]*?来源 === '游戏' && 已认证[\s\S]*?pause-panel/.test(账号), '游戏来源关闭后回到暂停面板');
  assert.ok(账号.includes("dispatchEvent(new CustomEvent('leonida:pause-shown', { detail: true }))"), '关闭后要唤回暂停面板自身的聚焦逻辑');
  assert.ok(账号.includes('#pause-panel [role="tab"][aria-selected="true"]'), '焦点要回到当前页签');
  assert.ok(/\} else \{?\s*显示入口\(\);/m.test(账号) || 账号.includes('显示入口();'), '入口来源关闭后回到入口页');
});

test('回边_清除失败必须有用户可见提示', () => {
  const 账号 = 读('client/ui/账号界面.ts');
  assert.ok(账号.includes("window.addEventListener('leonida:登录清除失败'"), '必须监听清除失败事件');
  assert.ok(账号.includes("取文本('认证.登录清除失败')"), '提示文案必须走取文本');
  assert.ok(账号.includes("提示.setAttribute('role', 'alert')"));
  assert.ok(账号.includes("提示.id = '登录提示'"));
  const 入口样式 = 读('client/ui/入口.css');
  assert.ok(/\.登录提示 \{[\s\S]*?position: fixed;/.test(入口样式));
  assert.ok(/\.登录提示 \{[\s\S]*?var\(--认证-错\)/.test(入口样式), '提示条用现有错误色令牌');
  assert.ok(/\.登录提示\[hidden\] \{[\s\S]*?display: none;/.test(入口样式));
  assert.ok(中文表['认证.登录清除失败'] && 英文表['认证.登录清除失败'], '新增文案缺 认证.登录清除失败');
  assert.notEqual(中文表['认证.登录清除失败'], undefined, '文案键必须已进中文表');
  assert.notEqual(英文表['认证.登录清除失败'], undefined, '文案键必须已进英文表');
  assert.ok(中文表['暂停.返回游戏'] && 中文表['认证.关闭'], '其余语义复用既有键，不新增');
});

test('回边_成功收场_不许空 catch 吞异常', () => {
  const 源码 = 读('client/ui/认证卡片.ts');
  const 段 = 源码.slice(源码.indexOf('function 进入游戏或报错'), 源码.indexOf('async function 提交登录'));
  assert.ok(!/catch\s*\{\s*\}/.test(段), '空 catch 一律不许留');
  assert.ok(段.includes("console.error('GTA6_AUTH_ENTER_GAME_FAILED'"), '进入游戏失败必须报错级日志');
  assert.ok(段.includes("记录静默异常('认证', '定格层克隆失败'"), '克隆失败必须错误级日志并计数');
  assert.ok(段.includes("记录静默异常('认证', '飞卡动画失败'"), '飞行动画失败必须错误级日志并计数');
  assert.ok(!/console\.warn\('[A-Z_]+'/.test(段), '装饰动画失败不许只打警告（警告会被当成 0 error 漏掉）');
  assert.ok(段.includes("显示错误(取文本('操作失败'))"), '失败必须给用户可见错误');
  assert.ok(段.indexOf('进入游戏或报错()') > 0 && 段.indexOf('飞行定格层') > 段.indexOf('进入游戏或报错()'), '先确保进入再跑装饰动画');
});

test('回边_生日范围算法只留一份', () => {
  const 源码 = 读('client/ui/出生日期选择器.ts');
  assert.ok(/function 内合当前\(值: 生日日\): boolean \{\s*return 内合生日\(/.test(源码), '内合当前必须委托内合生日');
  assert.ok(/function 夹进范围\(值: 生日日\): 生日日 \{\s*return 夹进生日范围\(/.test(源码), '夹进范围必须委托夹进生日范围');
  assert.equal((源码.match(/function 内合生日/g) ?? []).length, 1);
  assert.equal((源码.match(/function 夹进生日范围/g) ?? []).length, 1);
  const 今天 = new Date(2026, 11, 3);
  assert.equal(日期组件.内合生日(2024, 2, 30, 今天), false);
  assert.equal(日期组件.内合生日(1900, 1, 1, 今天, { 年: 1950, 月: 1, 日: 1 }), false, '自定义下限必须生效');
  assert.equal(日期组件.内合生日(1960, 1, 1, 今天, { 年: 1950, 月: 1, 日: 1 }), true);
  assert.deepEqual(日期组件.夹进生日范围({ 年: 1960, 月: 1, 日: 1 }, 今天, { 年: 2000, 月: 1, 日: 1 }), { 年: 2000, 月: 1, 日: 1 });
});

test('回边_死令牌与死选择器清干净', () => {
  const 令牌 = 读('client/ui/认证令牌.css');
  assert.ok(!令牌.includes('--认证-遮罩-底'));
  assert.ok(!令牌.includes('--认证-曲线-弹出'));
  const 主题 = 读('client/ui/主题令牌.css');
  assert.ok(!主题.includes('--认证-遮罩-底'), '亮色覆盖也不许留');
  for (const 文件 of ['client/ui/app.css', 'client/ui/gameplay.css']) {
    const 样式 = 读(文件);
    for (const 死 of ['.auth-card', '.auth-form', '.auth-brand', '#auth-tabs', '#auth-message']) {
      assert.ok(!样式.includes(死), `${文件} 仍留死选择器 ${死}`);
    }
  }
  const 卡片样式 = 读('client/ui/认证卡片.css');
  assert.ok(/\.rz-模 \{[\s\S]*?background: var\(--认证-遮罩\);/.test(卡片样式), '协议/人机浮层必须继续用非死令牌');
});

test('回边_断点外距按母本三档单调收窄', () => {
  const 样式 = 读('client/ui/认证卡片.css');
  assert.ok(/\.rz-wai \{[\s\S]*?padding: 0 var\(--认证-外横\);/.test(样式), '桌面外横走 32px 令牌');
  assert.ok(/@media \(max-width: 767px\) \{[\s\S]*?\.rz-wai \{\s*padding: 0 16px;\s*\}/.test(样式));
  assert.ok(/@media \(max-width: 380px\) \{[\s\S]*?\.rz-wai \{\s*padding: 0 8px;\s*\}/.test(样式));
  assert.ok(!样式.includes('@media (max-width: 420px)'), '母本没有 420 档，卡片内横不再二次收窄');
  assert.ok(/\.rz-标 \{[\s\S]*?font-size: min\(var\(--认证-卡标题字号\), 6vw\);/.test(样式));
  const 外横 = (视口宽: number): number => (视口宽 <= 380 ? 8 : 视口宽 <= 767 ? 16 : 32);
  const 宽 = (视口宽: number): number => Math.min(440, 视口宽 - 2 * 外横(视口宽));
  let 上 = Infinity;
  for (let 视口宽 = 1280; 视口宽 >= 300; 视口宽 -= 5) {
    const 本 = 外横(视口宽);
    assert.ok(本 <= 上, `${视口宽}px 外距 ${本} 比更宽的 ${上} 还大`);
    上 = 本;
  }
  for (let 视口宽 = 440; 视口宽 >= 300; 视口宽 -= 5) {
    const 卡宽 = 宽(视口宽);
    assert.ok(卡宽 <= 440, `${视口宽}px 卡片 ${卡宽} 超过母本 440 上限`);
    assert.ok(卡宽 <= 视口宽 - 16, `${视口宽}px 卡片 ${卡宽} 顶满视口，母本至少各留 8px`);
  }
  assert.equal(外横(1280), 32);
  assert.equal(外横(390), 16);
  assert.equal(外横(360), 8);
  assert.equal(宽(390), 358, '移动 390 时卡片实测宽 358，与母本一致');
  assert.equal(宽(360), 344, '移动 360 时卡片实测宽 344，与母本一致');
});

test('回边_区号浮层不出视口', async () => {
  const 原语 = 读('client/ui/自绘下拉.ts');
  assert.ok(原语.includes('浮层.style.maxHeight'), '浮层必须按可用空间限高');
  assert.ok(/Math\.max\(浮层边距, Math\.min\(顶, 视口\.高 - 高 - 浮层边距\)\)/.test(原语), '顶部必须夹在视口内');
  assert.ok(原语.includes('放上'), '下方放不下时要翻到上方');
  const 定位 = await import('../../client/ui/自绘下拉.js');
  const 翻上 = 定位.计算浮层位置({ 上: 500, 下: 540, 左: 20, 宽: 180 }, { 宽: 200, 高: 150 }, { 宽: 800, 高: 600 });
  assert.equal(翻上.方向, '上', '下方放不下时要翻到上方');
  assert.ok(翻上.顶 >= 8 && 翻上.顶 <= 600 - 150 - 8, '顶部必须夹在视口内');
  const 侧边 = 定位.计算浮层位置({ 上: 100, 下: 140, 左: 790, 宽: 180 }, { 宽: 200, 高: 150 }, { 宽: 800, 高: 600 });
  assert.ok(侧边.左 >= 8 && 侧边.左 + 200 <= 800, '浮层不得横向出视口');
});

test('回边_双指缩放不当键盘', () => {
  assert.equal(视口.计算视口高(720, 360, 1), 360);
  assert.equal(视口.计算视口高(720, 360, 2), 720, '缩放不等于 1 时必须用内高');
  assert.equal(视口.计算视口高(720, 700, 1.5), 720);
  assert.equal(视口.计算视口高(720, 360, 0), 720);
  assert.equal(视口.计算视口高(720, 360, Number.NaN), 720);
  const 源码 = 读('client/ui/视口高度.ts');
  assert.ok(源码.includes('可视?.scale ?? 1'));
});

test('回边_销毁要摘掉全部监听', () => {
  const 滚动条 = 读('client/ui/认证滚动条.ts');
  for (const 项 of ["removeEventListener('pointerdown', 滑块按下)", "removeEventListener('pointermove', 滑块移动)", "removeEventListener('pointerup', 滑块松开)", "removeEventListener('pointercancel', 滑块松开)", "removeEventListener('pointerdown', 轨道按下)", "removeEventListener('pointerdown', 上箭按下)", "removeEventListener('pointerdown', 下箭按下)"]) {
    assert.ok(滚动条.includes(项), `滚动条销毁缺少 ${项}`);
  }
  const 生日 = 读('client/ui/出生日期选择器.ts');
  assert.ok(生日.includes("removeEventListener('click', 日历钮点击)"), '日历钮监听必须摘除');
  assert.ok(生日.includes("removeEventListener('input', 监听.输入)"));
  assert.ok(!生日.includes('replaceWith(元素.cloneNode(true))'), '销毁不许用 clone 顶替输入框（会丢当前值）');
});

test('回边_日历钮声明弹窗语义', () => {
  const 页面 = 读('index.html');
  assert.equal((页面.match(/class="rz-历钮" type="button" aria-haspopup="dialog"/g) ?? []).length, 2);
});

test('回边_离线缓存只预缓存轻量封面', () => {
  const 源码 = 读('public/service-worker.js');
  assert.ok(源码.includes("const 版本 = 'v5';"), '改清单必须升版本');
  assert.ok(源码.includes("'./images/login-cover-1376.webp'"));
  assert.ok(源码.includes("'./images/login-cover-688.webp'"));
  assert.ok(!源码.includes("login-cover.jpg"), '738KB JPEG 不许再进预缓存');
});

test('回边_收尾不残留inert且面板不靠绝对定位', () => {
  const 源码 = 读('client/ui/认证卡片.ts');
  const 收尾 = 源码.slice(源码.indexOf('function 收尾(): void'), 源码.indexOf('function 过渡毫秒'));
  assert.ok(收尾.includes('面.hidden = 面 !== 活动;'), '收尾才隐藏旧面板');
  assert.ok(收尾.includes('同步可交互();'), '收尾必须摘 inert 与 aria-hidden');
  const 可交互 = 源码.slice(源码.indexOf('function 同步可交互'), 源码.indexOf('function 撤销收尾'));
  assert.ok(可交互.includes("面.toggleAttribute('inert', 离场中);"), '只有离场中的面才 inert');
  assert.ok(可交互.includes("面.removeAttribute('aria-hidden');"), '活动面必须摘 aria-hidden');
  assert.ok(源码.includes('撤销收尾();'), '每次切面板先撤销上一轮收尾，不许叠半截状态');
  assert.ok(源码.includes("面.addEventListener('transitionend', 监听)"), '收尾由过渡结束驱动');
  assert.ok(!源码.includes('切换毫秒'), 'JS 不再另存一份时长，时长只从 CSS 读');
  const 样式 = 读('client/ui/认证卡片.css');
  const 面块 = 样式.slice(样式.indexOf('.rz-面 {'), 样式.indexOf('.rz-面[hidden]'));
  assert.ok(!面块.includes('position: absolute'), '面板留在槽位里参与布局');
  for (const 位置 of ['位-中', '位-左', '位-右', '位-同']) {
    const 起 = 样式.indexOf(`.rz-面.${位置} {`);
    assert.ok(起 >= 0, `缺 ${位置} 规则`);
    assert.ok(!样式.slice(起, 样式.indexOf('}', 起)).includes('position: absolute'), `${位置} 不许绝对定位`);
  }
});
