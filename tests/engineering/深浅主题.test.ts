import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');

class 假存储 {
  private readonly 数据 = new Map<string, string>();
  getItem(键: string): string | null { return this.数据.get(键) ?? null; }
  setItem(键: string, 值: string): void { this.数据.set(键, String(值)); }
  removeItem(键: string): void { this.数据.delete(键); }
}

let 系统偏好深色 = false;
const 媒体监听 = new Set<() => void>();

Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: new 假存储() });
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: new 假存储() });
Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: {
    matchMedia: (查询: string) => ({
      matches: 查询.includes('dark') ? 系统偏好深色 : !系统偏好深色,
      addEventListener: (_: string, 回调: () => void) => { 媒体监听.add(回调); },
      addListener: (回调: () => void) => { 媒体监听.add(回调); }
    }),
    addEventListener: () => {},
    dispatchEvent: () => true
  }
});
Object.defineProperty(globalThis, 'document', {
  configurable: true,
  value: { documentElement: { setAttribute: (键: string, 值: string) => { 属性表.set(键, 值); }, style: {}, getAttribute: (键: string) => 属性表.get(键) ?? null } }
});
const 属性表 = new Map<string, string>();

const 主题 = await import('../../client/ui/主题.js');
const 设置模块 = await import('../../client/ui/设置与引导.js');

test('外观模式_三档规范化与持久化', () => {
  assert.equal(主题.规范外观模式('深色'), '深色');
  assert.equal(主题.规范外观模式('浅色'), '浅色');
  assert.equal(主题.规范外观模式('跟随系统'), '跟随系统');
  assert.equal(主题.规范外观模式('乱写'), '深色', '无法识别的值回落到深色，与现状一致');
  assert.equal(主题.规范外观模式(null), '深色');
  assert.deepEqual([...主题.外观模式列表], ['深色', '浅色', '跟随系统']);

  assert.equal(主题.读取外观模式(), '深色', '没有存储时默认深色');
  主题.保存外观模式('浅色');
  assert.equal(localStorage.getItem(主题.外观键), '浅色');
  assert.equal(主题.读取外观模式(), '浅色');
  assert.equal(属性表.get('data-theme'), 'light');
  主题.保存外观模式('深色');
  assert.equal(主题.读取外观模式(), '深色');
  assert.equal(属性表.get('data-theme'), 'dark');
});

test('外观模式_跟随系统时读系统偏好并可响应变化', () => {
  系统偏好深色 = true;
  assert.equal(主题.解析主题('跟随系统'), 'dark');
  assert.equal(主题.解析主题('浅色'), 'light', '显式选择优先于系统偏好');
  assert.equal(主题.解析主题('深色'), 'dark');
  系统偏好深色 = false;
  assert.equal(主题.解析主题('跟随系统'), 'light');

  主题.初始化外观();
  主题.保存外观模式('跟随系统');
  assert.equal(属性表.get('data-theme'), 'light');
  系统偏好深色 = true;
  for (const 回调 of [...媒体监听]) 回调();
  assert.equal(属性表.get('data-theme'), 'dark', '系统切到深色时跟随');
  系统偏好深色 = false;
  for (const 回调 of [...媒体监听]) 回调();
  assert.equal(属性表.get('data-theme'), 'light', '系统切回浅色时跟随');
});

test('外观模式_订阅者在切换时收到通知', () => {
  const 收到: string[] = [];
  const 取消 = 主题.订阅外观变更(模式 => 收到.push(模式));
  主题.保存外观模式('浅色');
  主题.保存外观模式('深色');
  取消();
  主题.保存外观模式('浅色');
  assert.deepEqual(收到, ['浅色', '深色'], `取消后不再收到：${JSON.stringify(收到)}`);
});

test('主题令牌_两套都定义且浅色块在前深色块在后', () => {
  const 文本 = 读('client/ui/主题令牌.css');
  const 浅位 = 文本.indexOf(':root[data-theme="light"]');
  const 深位 = 文本.indexOf('\n:root {', 浅位);
  assert.ok(浅位 >= 0, '缺浅色块');
  assert.ok(深位 > 浅位, '深色块必须在浅色块之后，校验器按「后者生效」解析深色值');
  const 浅块 = 文本.slice(浅位, 深位);
  const 深块 = 文本.slice(深位);
  const 取 = (块: string, 名: string): string => {
    const 匹配 = 块.match(new RegExp(`${名}:\\s*([^;]+);`));
    return 匹配 ? 匹配[1].trim() : '';
  };
  const 解析 = (名: string, 块: string): string => {
    const 值 = 取(块, 名);
    const 指向 = 值.match(/^var\((\S+)\)$/);
    return 指向 ? 取(块, 指向[1]) : 值;
  };

  const 期望: Array<[string, string, string]> = [
    ['--外观-字-标', '#191919', '#FFFFFF'],
    ['--外观-字-正', '#191919', '#F5F5F7'],
    ['--外观-字-弱', '#666666', '#B0B0B0'],
    ['--外观-字-反', '#EDEDED', '#000000'],
    ['--外观-面-浮', 'rgba(255, 255, 255, 0.95)', 'rgba(20, 24, 40, 0.92)'],
    ['--外观-线', 'rgba(0, 0, 0, 0.08)', 'rgba(255, 255, 255, 0.12)'],
    ['--外观-填充-主', '#191919', '#FFFFFF'],
    ['--外观-遮罩', 'rgba(0, 0, 0, 0.4)', 'rgba(0, 0, 0, 0.6)'],
    ['--外观-浮影', '0 24px 64px rgba(0, 0, 0, 0.1)', '0 24px 64px rgba(0, 0, 0, 0.4)']
  ];
  for (const [名, 浅, 深] of 期望) {
    assert.equal(解析(名, 浅块).toLowerCase(), 浅.toLowerCase(), `${名} 浅色解析值不对`);
    assert.equal(解析(名, 深块).toLowerCase(), 深.toLowerCase(), `${名} 深色解析值不对`);
  }
});

test('主题令牌_浅色六档与恋爱吧浅色一致', () => {
  const 文本 = 读('client/ui/主题令牌.css');
  const 浅位 = 文本.indexOf(':root[data-theme="light"]');
  const 深位 = 文本.indexOf('\n:root {');
  const 浅块 = 文本.slice(浅位, 深位);
  const 深块 = 文本.slice(深位);
  const 恋爱吧 = 读('../和我恋爱吧/QianDuan/src/styles/设计令牌.css');
  assert.ok(恋爱吧.includes('--tanchuang-beijing: rgba(255, 255, 255, 0.96);'), '恋爱吧浅色窗体底色变了，需重新对齐');
  assert.ok(恋爱吧.includes('--tanchuang-biaoti: #2B2438;'), '恋爱吧浅色标题色变了');
  assert.ok(恋爱吧.includes('--wen-zi-ci-se: #666666;'), '恋爱吧浅色弱文字色变了');
  assert.ok(恋爱吧.includes('--beijing-zhuse: var(--mian-1);'), '恋爱吧浅色页面底色变了');
  assert.ok(浅块.includes('--外观-面-54: #EDEDED;'), '浅色页面底色应为 #EDEDED');
  assert.ok(浅块.includes('--外观-面-主: #EDEDED;'), '浅色页面底色语义令牌应为 #EDEDED');
  assert.ok(深块.includes('--外观-面-主: #0b1117;'), '深色页面底色语义令牌应为 #0b1117');
});

test('主题令牌_九个样式文件不再留裸色值', () => {
  const 文件们 = [
    'client/ui/app.css', 'client/ui/gameplay.css', 'client/ui/入口.css', 'client/ui/实机HUD.css',
    'client/ui/潜水HUD.css', 'client/ui/认证卡片.css', 'client/ui/设置与引导.css', 'client/ui/玩法样式.ts',
    'client/ui/控件/控件.css'
  ];
  const 裸色 = /(?<![\w-])#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z_-])|rgba?\([^)]*\)|(?<![\w-])(?:white|black)(?![\w-])/g;
  for (const 文件 of 文件们) {
    const 原文 = 读(文件);
    const 命中 = [...原文.matchAll(裸色)].map(匹配 => 匹配[0]);
    assert.deepEqual(命中, [], `${文件} 里还有裸色值，应改用主题令牌：${命中.slice(0, 5).join(' ')}`);
    assert.ok(原文.includes('var(--外观-'), `${文件} 没有使用主题令牌`);
  }
});

test('外观设置_走两套 locales 且设置面板含三档', () => {
  const 中文 = 读('client/locales/zh-CN.ts');
  const 英文 = 读('client/locales/en-US.ts');
  for (const 键 of ['设置.外观', '设置.外观.深色', '设置.外观.浅色', '设置.外观.跟随系统']) {
    assert.ok(中文.includes(`'${键}':`), `中文缺 ${键}`);
    assert.ok(英文.includes(`'${键}':`), `英文缺 ${键}`);
  }
  const 设置 = 读('client/ui/设置与引导.ts');
  const 显示页 = 读('client/ui/界面/设置/设置页-显示.vue');
  assert.ok(显示页.includes('外观下拉') && 显示页.includes('display-theme'), '设置面板没有外观行');
  assert.ok(设置.includes('创建外观下拉('), '外观行没走共用的自绘下拉原语');
  assert.ok(设置.includes('外观模式列表'), '外观下拉没有走外观三档表');
  assert.ok(设置.includes('同步外观控件'), '外观下拉没有订阅外部变更');
  const 原 = 主题.读取外观模式();
  const 目标 = 原 === '浅色' ? '深色' : '浅色';
  try {
    设置模块.写回外观模式({ 值: 目标, 文案: 目标 });
    assert.equal(主题.读取外观模式(), 目标, '外观下拉必须真实写回外观模式');
    assert.equal(localStorage.getItem(主题.外观键), 目标, '写回后的外观模式必须落到存储里');
  } finally {
    设置模块.写回外观模式({ 值: 原, 文案: 原 });
  }
  assert.equal(主题.读取外观模式(), 原, '写回入口必须可复原外观模式');
  const 页面 = 读('index.html');
  assert.ok(页面.includes('./client/ui/主题令牌.css'), '样式表没有引入主题令牌');
  assert.ok(页面.includes("localStorage.getItem('leonida.theme')"), '缺少首帧前的主题引导，会闪一下深色');
});

test('设置页右栏说明与导航体验_建在主题令牌之上', () => {
  const 设置样式 = 读('client/ui/设置与引导.css');
  const 裸色 = /(?<![\w-])#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z_-])|rgba?\([^)]*\)|(?<![\w-])(?:white|black)(?![\w-])/g;
  const 命中 = [...设置样式.matchAll(裸色)].map(匹配 => 匹配[0]);
  assert.deepEqual(命中, [], `设置与引导.css 里还有裸色值：${命中.slice(0, 5).join(' ')}`);
  assert.ok(设置样式.includes('.settings-detail'), '设置页右栏说明必须存在');
  assert.ok(设置样式.includes('var(--外观-面-184)'), '右栏分隔线跟随外观令牌');
  assert.ok(设置样式.includes('body[data-导航体验'), '导航体验必须作用到指南针');
  assert.ok(设置样式.includes('html[data-亮度]'), '亮度必须作用到根元素');
  const 页面 = 读('index.html');
  assert.ok(!页面.includes('启动向导.css'), '向导已撤，页面不得再引用');
});

test('主题令牌_卡面配色逐值对齐恋爱吧认证卡语义层', () => {
  const 取块 = (源: string, 标记: string): string => {
    const 起 = 源.indexOf(标记);
    assert.ok(起 >= 0, `缺 ${标记}`);
    let i = 源.indexOf('{', 起) + 1;
    let 深 = 1;
    for (; i < 源.length && 深 > 0; i += 1) {
      if (源[i] === '{') 深 += 1;
      else if (源[i] === '}') 深 -= 1;
    }
    return 源.slice(起, i);
  };
  const 取值 = (块: string, 名: string): string => {
    const 匹配 = 块.match(new RegExp(String.raw`\s${名}:\s*([^;]+);`));
    assert.ok(匹配, `缺 ${名}`);
    return 匹配![1].trim().toLowerCase().replace(/\s+/g, ' ');
  };
  const 恋爱吧卡 = 读('../和我恋爱吧/QianDuan/src/styles/认证卡片.css').replace(/\r\n/g, '\n');
  const 恋爱吧令牌 = 读('../和我恋爱吧/QianDuan/src/styles/设计令牌.css').replace(/\r\n/g, '\n');
  const 母本深 = 取块(恋爱吧卡, '.renzheng-ka-pei-se {');
  const 母本浅 = 取块(恋爱吧卡, ":root[data-theme='light'] .renzheng-ka-pei-se {");
  const 母本设计浅 = 取块(恋爱吧令牌, ':root[data-theme="light"]');
  const 母本设计深 = 取块(恋爱吧令牌, ':root,\n:root[data-theme="dark"]');

  const 令牌 = 读('client/ui/认证令牌.css').replace(/\r\n/g, '\n');
  const 浅位 = 令牌.indexOf(':root[data-theme="light"]');
  const 深块 = 令牌.slice(0, 浅位);
  const 浅块 = 令牌.slice(浅位);

  const 对照: Array<[string, string]> = [
    ['--认证-卡-字-主', '--ka-zhu-wen'],
    ['--认证-卡-字-次', '--ka-ci-wen'],
    ['--认证-卡-字-三', '--ka-san-wen'],
    ['--认证-卡-主色', '--ka-jin'],
    ['--认证-卡-主色-深', '--ka-jin-shen'],
    ['--认证-卡-主色-亮', '--ka-jin-liang'],
    ['--认证-卡-线', '--ka-jin-xian'],
    ['--认证-卡-淡', '--ka-jin-mian'],
    ['--认证-卡-光', '--ka-guang-wen'],
    ['--认证-卡-错', '--ka-cuo'],
    ['--认证-卡-错边', '--ka-cuo-bian']
  ];
  for (const [认证名, 母本名] of 对照) {
    assert.equal(取值(深块, 认证名), 取值(母本深, 母本名), `深色 ${认证名} 与恋爱吧 ${母本名} 不齐`);
    assert.equal(取值(浅块, 认证名), 取值(母本浅, 母本名), `浅色 ${认证名} 与恋爱吧 ${母本名} 不齐`);
  }
  assert.equal(取值(深块, '--认证-卡-面'), 取值(母本设计深, '--renzheng-mian-se'), '深色卡面');
  assert.equal(取值(浅块, '--认证-卡-面'), 取值(母本设计浅, '--renzheng-mian-se'), '浅色卡面');
  assert.equal(取值(深块, '--认证-卡-输入线'), 取值(母本设计深, '--renzheng-shuru-xian-se'), '深色输入线');
  assert.equal(取值(浅块, '--认证-卡-输入线'), 取值(母本设计浅, '--renzheng-shuru-xian-se'), '浅色输入线');
  assert.equal(取值(深块, '--认证-卡-聚焦'), 取值(母本设计深, '--jujiao-huan-yanse'), '深色焦点环');
  assert.equal(取值(浅块, '--认证-卡-聚焦'), 取值(母本设计浅, '--jujiao-huan-yanse'), '浅色焦点环');
  assert.equal(取值(深块, '--认证-卡-滚动'), 取值(母本设计深, '--renzheng-gundong-huakuai-se'), '深色滚动块');
  assert.equal(取值(浅块, '--认证-卡-滚动'), 取值(母本设计浅, '--renzheng-gundong-huakuai-se'), '浅色滚动块');
  assert.equal(取值(浅块, '--认证-卡-墨'), 取值(母本深, '--ka-mo'), '浅色不覆写墨色，与母本一样沿用深档');
  const 母本登录 = 读('../和我恋爱吧/QianDuan/src/views/登录内容.vue');
  const 母本登录浅 = 取块(母本登录, ":root[data-theme='light'] .biaodan-rongqi {");
  for (const [认证名, 母本名] of [['--认证-红-1', '--ka-hong-1'], ['--认证-红-2', '--ka-hong-2'], ['--认证-红-3', '--ka-hong-3'], ['--认证-红-4', '--ka-hong-4']] as const) {
    assert.equal(取值(浅块, 认证名), 取值(母本登录浅, 母本名), `浅色副标题词 ${认证名} 与母本 ${母本名} 不齐`);
  }
  assert.equal(取值(深块, '--认证-卡-今点').toLowerCase(), 取值(母本设计深, '--lan-600').toLowerCase(), '深色今天点 = 母本 --zhuse(--lan-600)');
  assert.equal(取值(浅块, '--认证-卡-今点').toLowerCase(), 取值(母本设计浅, '--fen-700').toLowerCase(), '浅色今天点 = 母本 --zhuse(--fen-700)');
  assert.equal(取值(深块, '--认证-卡-淡'), 'rgba(201, 169, 106, 0.1)', '卡淡色仍为母本金 10%');
  assert.equal(取值(深块, '--认证-人机-悬底'), 'rgba(201, 169, 106, 0.12)', '人机关闭钮悬停底色为母本 12%');
  assert.equal(取值(深块, '--认证-卡影-找回'), '0 24px 48px rgba(2, 4, 14, 0.42), 0 6px 14px rgba(2, 4, 14, 0.34)', '找回卡阴影按母本');
  assert.equal(取值(深块, '--认证-卡影-登录'), 取值(深块, '--认证-卡影-找回'), '母本登录与找回共用同一套阴影');
  assert.equal(取值(浅块, '--认证-卡影-登录'), 取值(深块, '--认证-卡影-登录'), '母本阴影两主题同值');
  assert.equal(取值(深块, '--认证-卡-影-主钮'), '0 4px 10px rgba(2, 4, 14, 0.32), 0 1px 2px rgba(2, 4, 14, 0.24)', '主按钮基础阴影按母本');
  assert.equal(取值(深块, '--认证-卡-影-主钮-悬'), '0 6px 14px rgba(2, 4, 14, 0.34), 0 1px 2px rgba(2, 4, 14, 0.24)', '主按钮悬停阴影按母本');
  assert.equal(取值(深块, '--认证-卡-影-主钮-按'), '0 2px 6px rgba(2, 4, 14, 0.3)', '主按钮按下阴影按母本');

  const 卡片样式 = 读('client/ui/认证卡片.css').replace(/\r\n/g, '\n');
  for (const 旧 of ['--认证-金-线', '--认证-金-平', '--认证-金-亮', '--认证-金-深', '--认证-金-光', '--认证-金-杆', '--认证-墨', '--认证-错-面', '--认证-错-边', '--认证-错-副', '--认证-输入线', '--认证-聚焦', '--认证-滚动色', '--认证-字-次', '--认证-字-主', '--认证-字-三', '--认证-面']) {
    assert.ok(!卡片样式.includes('var(' + 旧 + ')'), `卡面仍在用旧金色令牌 ${旧}`);
  }
  assert.ok(卡片样式.includes('var(--认证-卡-影-主钮)'), '主按钮阴影走卡影令牌');
  assert.ok(!卡片样式.includes('--外观-影-1'), '主按钮不再借用全站阴影令牌');
});
