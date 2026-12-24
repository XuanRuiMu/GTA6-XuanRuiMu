import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 文本 as 中文表 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文表 } from '../../client/locales/en-US.js';

class 假存储 {
  private readonly 数据 = new Map<string, string>();
  getItem(键: string): string | null { return this.数据.get(键) ?? null; }
  setItem(键: string, 值: string): void { this.数据.set(键, String(值)); }
  removeItem(键: string): void { this.数据.delete(键); }
  键集(): string[] { return [...this.数据.keys()]; }
}

const 本地存储 = new 假存储();
Object.defineProperty(globalThis, 'localStorage', { value: 本地存储, configurable: true, writable: true });
Object.defineProperty(globalThis, 'sessionStorage', { value: new 假存储(), configurable: true, writable: true });

const 卡片 = await import('../../client/ui/认证卡片.js');
const 账号 = await import('../../client/ui/账号数据.js');
const 视口 = await import('../../client/ui/视口高度.js');
const 日期组件 = await import('../../client/ui/出生日期选择器.js');

const 勾选外观夹具 = {
  reset(): void {},
  造() {
    const 类: string[] = ['rz-框-粉'];
    const 框 = {
      类,
      classList: {
        toggle(名: string, 开?: boolean): void {
          const 有 = 类.includes(名);
          const 应 = 开 ?? !有;
          if (应 && !有) 类.push(名);
          if (!应 && 有) 类.splice(类.indexOf(名), 1);
        }
      }
    };
    const 输入 = {
      checked: false,
      框,
      parentElement: { querySelectorAll: () => [框] }
    } as unknown as HTMLInputElement & { 框: { 类: string[] } };
    return 输入;
  }
};
const 滚动条 = await import('../../client/ui/认证滚动条.js');
const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');
const 哈希 = (路径: string): string => createHash('sha256').update(readFileSync(`${项目根}${路径}`)).digest('hex');
const 去空白 = (文本: string): string => 文本.replace(/\s+/g, '');

const 找样式 = (目录: string): string[] => readdirSync(`${项目根}${目录}`, { withFileTypes: true })
  .flatMap(项 => 项.isDirectory() ? 找样式(`${目录}/${项.name}`) : 项.name.endsWith('.css') ? [`${目录}/${项.name}`] : []);

type 样式规则 = { 来源: string; 选择器: string; 声明: string };

const 拆规则 = (来源: string, 文本: string): 样式规则[] => {
  const 净 = 文本.replace(/\/\*[\s\S]*?\*\//g, '');
  const 结果: 样式规则[] = [];
  for (let 位 = 0; 位 < 净.length; 位 += 1) {
    if (净[位] !== '{') continue;
    let 起 = 位 - 1;
    while (起 >= 0 && !'}{;'.includes(净[起] as string)) 起 -= 1;
    const 选择器 = 净.slice(起 + 1, 位).trim();
    let 深 = 0;
    let 终 = 位;
    for (; 终 < 净.length; 终 += 1) {
      if (净[终] === '{') 深 += 1;
      else if (净[终] === '}') { 深 -= 1; if (深 === 0) break; }
    }
    if (!选择器.startsWith('@')) 结果.push({ 来源, 选择器, 声明: 净.slice(位 + 1, 终) });
  }
  return 结果;
};

const 分组 = (选择器: string): string[] => {
  const 组: string[] = [];
  let 深 = 0;
  let 起 = 0;
  for (let 位 = 0; 位 < 选择器.length; 位 += 1) {
    const 字 = 选择器[位];
    if (字 === '(' || 字 === '[') 深 += 1;
    else if (字 === ')' || 字 === ']') 深 -= 1;
    else if (字 === ',' && 深 === 0) { 组.push(选择器.slice(起, 位).trim()); 起 = 位 + 1; }
  }
  组.push(选择器.slice(起).trim());
  return 组.filter(Boolean);
};

const 主体段 = (单条: string): string => {
  let 深 = 0;
  let 起 = 0;
  for (let 位 = 0; 位 < 单条.length; 位 += 1) {
    const 字 = 单条[位];
    if (字 === '(' || 字 === '[') 深 += 1;
    else if (字 === ')' || 字 === ']') 深 -= 1;
    else if (深 === 0 && ' >+~'.includes(字)) 起 = 位 + 1;
  }
  return 单条.slice(起).trim();
};

const 声明属性 = (块: string): string[] => {
  const 项: string[] = [];
  let 深 = 0;
  let 起 = 0;
  for (let 位 = 0; 位 < 块.length; 位 += 1) {
    const 字 = 块[位];
    if (字 === '(') 深 += 1;
    else if (字 === ')') 深 -= 1;
    else if (字 === ';' && 深 === 0) { 项.push(块.slice(起, 位)); 起 = 位 + 1; }
  }
  项.push(块.slice(起));
  return 项.map(项 => 项.split(':')[0]?.trim().toLowerCase() ?? '').filter(Boolean);
};

const 加底属性 = (名: string): boolean => /^background(-[a-z-]+)?$/.test(名);
const 模糊属性 = (名: string): boolean => /backdrop-filter$/.test(名);

test('槽位切换_方向由内容槽位推导_双向成对', () => {
  assert.equal(卡片.面板槽位('登录'), 0);
  assert.equal(卡片.面板槽位('注册'), 1);
  assert.equal(卡片.面板槽位('非大陆'), 1);
  assert.equal(卡片.面板槽位('找回'), 1);
  assert.equal(卡片.切换方向('登录', '注册'), '右');
  assert.equal(卡片.切换方向('注册', '登录'), '左');
  assert.equal(卡片.切换方向('登录', '找回'), '右');
  assert.equal(卡片.切换方向('找回', '登录'), '左');
  assert.equal(卡片.切换方向('登录', '非大陆'), '右');
  assert.equal(卡片.切换方向('注册', '非大陆'), '同');
  assert.equal(卡片.切换方向('非大陆', '注册'), '同');
  assert.equal(卡片.切换方向('非大陆', '找回'), '同');
  assert.equal(卡片.切换方向('登录', '登录'), '同');
  assert.equal(卡片.内容移动('登录', '注册'), '左', '需求原文：登录→注册 是把登录内容向左扒拉');
  assert.equal(卡片.内容移动('注册', '登录'), '右', '需求原文：注册→登录 是把注册内容向右扒拉');
  assert.equal(卡片.内容移动('登录', '非大陆'), '左');
  assert.equal(卡片.内容移动('非大陆', '登录'), '右');
  assert.equal(卡片.内容移动('注册', '非大陆'), '无');
  assert.equal(卡片.面板位置(0, 0, true), '中');
  assert.equal(卡片.面板位置(1, 0, false), '右');
  assert.equal(卡片.面板位置(0, 1, false), '左');
  assert.equal(卡片.面板位置(1, 1, false), '同');
  assert.equal(卡片.位置类(0, 1, false), '位-左');
  assert.equal(卡片.位置类(1, 0, false), '位-右');
  assert.deepEqual(卡片.切换成对('登录', '注册'), { 旧去向: '左', 新来向: '右' });
  assert.deepEqual(卡片.切换成对('注册', '登录'), { 旧去向: '右', 新来向: '左' });
  assert.deepEqual(卡片.切换成对('登录', '找回'), { 旧去向: '左', 新来向: '右' });
  assert.deepEqual(卡片.切换成对('找回', '登录'), { 旧去向: '右', 新来向: '左' });
  assert.deepEqual(卡片.切换成对('注册', '非大陆'), { 旧去向: '同', 新来向: '同' });
  assert.deepEqual(卡片.切换成对('登录', '非大陆'), { 旧去向: '左', 新来向: '右' });
  const 模式们 = ['登录', '注册', '非大陆', '找回'] as const;
  for (const 从 of 模式们) {
    for (const 到 of 模式们) {
      const 对 = 卡片.切换成对(从, 到);
      if (从 === 到) {
        assert.equal(对.旧去向, '中');
        assert.equal(对.新来向, '中');
        continue;
      }
      assert.notEqual(对.旧去向, '中', `${从}→${到} 旧面板不许留在中位`);
      assert.notEqual(对.新来向, '中', `${从}→${到} 新面板不许从中间冒出来`);
      assert.equal(对.旧去向 !== '同', 对.新来向 !== '同', `${从}→${到} 横滑与淡化必须成对`);
      if (对.旧去向 !== '同') assert.notEqual(对.旧去向, 对.新来向, `${从}→${到} 必须一进一出方向相反`);
    }
  }
  const 源码 = 读('client/ui/认证卡片.ts');
  assert.ok(!源码.includes('模式次序'), '模式次序必须删掉，方向只能来自槽位');
  assert.ok(!/出-左|出-右|进-左|进-右|出-淡|进-淡/.test(源码), '不许再留一对写死的进出类名');
  assert.ok(源码.includes('面.classList.add(位置类(面板槽位(钥匙), 活动槽, 钥匙 === 模式));'), '每个面的位置只能由槽位算出');
  assert.ok(源码.includes('const 活动槽 = 面板槽位(模式);'), '活动槽是位置的唯一活动参照');
});

test('进出成对_两面同帧挂位置类_旧面收尾才隐藏_可中断', () => {
  const 源码 = 读('client/ui/认证卡片.ts');
  const 段 = 源码.slice(源码.indexOf('function 切面板'), 源码.indexOf('function 关闭浮层'));
  assert.ok(!段.includes('面.hidden = 面 !== 活动') && !段.includes('hidden = true'), '切面板不许同帧把旧面板隐藏');
  assert.ok(段.includes('旧面.hidden = false;'), '离场面板必须保持可见到收尾');
  assert.ok(段.includes('新面.hidden = false;'), '新面板必须同帧可见');
  assert.ok(段.indexOf('void 新面.offsetWidth;') < 段.indexOf('写位置(模式);'), '先让来向位置生效，再改状态触发过渡');
  assert.ok(段.includes('排收尾(新面);'), '进场结束才收尾');
  assert.ok(段.includes('撤销收尾();'), '切面板先撤销上一轮收尾，不许把半截状态叠上去');
  assert.ok(!段.includes('切卡动画'), '高度动画已删，不许留第二套时序');
  const 收尾段 = 源码.slice(源码.indexOf('function 收尾(): void'), 源码.indexOf('function 过渡毫秒'));
  assert.ok(收尾段.includes('面.hidden = 面 !== 活动;'), '收尾只隐藏非活动面');
  assert.ok(收尾段.includes('同步可交互();'), '收尾必须清掉离场面的 inert 与 aria-hidden');
  const 可交互段 = 源码.slice(源码.indexOf('function 同步可交互'), 源码.indexOf('function 撤销收尾'));
  assert.ok(可交互段.includes("面.toggleAttribute('inert', 离场中);"), '只有离场中的面才 inert');
  assert.ok(可交互段.includes("面.removeAttribute('aria-hidden');"), '活动面必须摘 aria-hidden');
  assert.ok(源码.includes('function 排收尾('), '必须有收尾');
  assert.ok(源码.includes("面.addEventListener('transitionend', 监听)"), '收尾由过渡结束驱动');
  assert.ok(源码.includes('收尾计时 = window.setTimeout(收尾,'), '收尾要有兜底计时');
  assert.ok(源码.includes('function 过渡毫秒('), '时长必须从 CSS 读');
  assert.ok(!源码.includes('切换毫秒'), '不许再留 JS 侧的 500ms 常量');
  const 样式 = 读('client/ui/认证卡片.css');
  for (const 类 of ['位-中', '位-左', '位-右', '位-同']) assert.ok(样式.includes(`.rz-面.${类}`), `缺 ${类} 位置类`);
  assert.ok(/\.rz-面 \{[\s\S]*?transition:[\s\S]*?transform var\(--认证-切换时长\) var\(--认证-曲线\)[\s\S]*?opacity var\(--认证-切换时长\) var\(--认证-曲线\)/.test(样式), '横滑与淡化走同一条过渡');
  assert.ok(!样式.includes('@keyframes rz-出'), '旧离场 keyframe 必须删');
  assert.ok(!样式.includes('@keyframes rz-入'), '旧进场 keyframe 必须删');
  assert.ok(!样式.includes('@keyframes rz-进淡'), '旧同槽进场 keyframe 必须删');
  const 面块 = 样式.slice(样式.indexOf('.rz-面 {'), 样式.indexOf('.rz-面[hidden]'));
  assert.ok(!面块.includes('position: absolute'), '面板必须留在槽位里，不许脱离文档流');
  assert.ok(面块.includes('grid-row: 2;'), '面板同占槽位第 2 行');
});

test('高度跟随活动面板_定高只量活动面_切换带高度动画', () => {
  const 源码 = 读('client/ui/认证卡片.ts');
  const 切段 = 源码.slice(源码.indexOf('function 切面板'), 源码.indexOf('function 关闭浮层'));
  assert.ok(切段.includes('const 起高 = 卡.getBoundingClientRect().height;'), '切换前先量当前卡高');
  assert.ok(切段.includes('const 终高 = 量卡高(模式);'), '终高只量目标面板');
  assert.ok(切段.includes('卡.style.height = `${起高}px`;'), '高度动画前先钉住当前高');
  assert.ok(切段.includes('卡.animate(['), '切面板必须有高度动画');
  assert.ok(切段.includes('duration: 切卡毫秒'), '高度动画时长走与横滑同周期的常量');
  const 定段 = 源码.slice(源码.indexOf('function 定槽高'), 源码.indexOf('function 排定槽高'));
  assert.ok(定段.includes('量卡高(状态.模式);'), '定槽高只量当前活动面板，卡高跟随活动面');
  assert.ok(!定段.includes('Math.max'), '不许再取四面板最大高');
  assert.ok(定段.includes('卡.style.height = `${目标}px`;'), '定槽高按活动面钉高');
  assert.ok(!源码.includes('Math.max(最高, 量卡高(钥匙))'), '四面板取最大的旧逻辑必须删干净');
  const 量段 = 源码.slice(源码.indexOf('function 量卡高'), 源码.indexOf('function 定槽高'));
  assert.ok(!量段.includes('同步脚('), '按钮已进表单，量高不再单独同步按钮栏');
  assert.ok(量段.includes('面.hidden = 钥匙 !== 模式;'), '量高时只留一个面，避免竖向叠高');
  const 收段 = 源码.slice(源码.indexOf('function 收尾(): void'), 源码.indexOf('function 过渡毫秒'));
  assert.ok(收段.includes('归高();'), '收尾必须把卡高归位到活动面板');
  const 归段 = 源码.slice(源码.indexOf('function 归高'), 源码.indexOf('function 切面板'));
  assert.ok(归段.includes('量卡高(状态.模式);'), '归高按活动面板量高');
  assert.ok(归段.includes('卡.animate(['), '归高的高度变化要走动画');
  assert.ok(归段.includes('Math.abs(现高 - 目标) <= 1'), '高度已到位时归高不得反复起动画');
  const 开起 = 源码.indexOf("打开(模式: 认证模式 = '登录'");
  const 开段 = 源码.slice(开起, 源码.indexOf('关闭(): void', 开起));
  assert.ok(开段.includes('定槽高();'), '打开时定槽高');
  assert.ok(源码.includes('排定槽高();'), 'resize 重定槽高');
  const 样式 = 读('client/ui/认证卡片.css');
  assert.ok(/\.rz-卷 \{[\s\S]*?display: grid;/.test(样式), '内容区必须槽位化');
  assert.ok(/\.rz-卷 \{[\s\S]*?grid-template-columns: minmax\(0, 1fr\);/.test(样式));
  assert.ok(/\.rz-错 \{[\s\S]*?grid-row: 1;/.test(样式), '错误条独占一行');
  assert.ok(/\.rz-面 \{[\s\S]*?grid-row: 2;/.test(样式), '四个面板同占一格');
  const 令牌 = 读('client/ui/认证令牌.css');
  assert.ok(令牌.includes('--认证-切换时长: 0.42s;'), '横滑 420ms 与参考项目设计令牌同值（0.5s 为历史偏差）');
  assert.ok(源码.includes('const 切卡毫秒 = 420;'), '高度动画时长与横滑同源 420ms');
  assert.ok(令牌.includes('--认证-切换位移: 110%;'), '横滑位移 110% 与参考同值');
  assert.ok(令牌.includes('--认证-曲线: cubic-bezier(0.4, 0, 0.2, 1);'), '曲线与参考同值');
});

test('透明认证层_认证层显式无底_入口背景不再被隐藏', () => {
  const 样式 = 读('client/ui/认证卡片.css');
  const 起 = 样式.indexOf('#auth-screen {');
  assert.ok(起 >= 0, '缺认证层');
  const 块 = 样式.slice(起, 样式.indexOf('}', 起));
  assert.ok(!块.includes('background'), '认证层不许任何底色/渐变/遮罩');
  assert.ok(!块.includes('backdrop-filter'), '认证层不许满屏模糊');
  assert.ok(块.includes('z-index: 75;'), '认证层层级不变');
  const 游戏 = 读('client/ui/gameplay.css');
  assert.ok(!游戏.includes('#auth-screen'), 'gameplay.css 不许再有任何 #auth-screen 规则（不透明满屏渐变已按根因删除）');
  const 账号 = 读('client/ui/账号界面.ts');
  const 冻结段 = 账号.slice(账号.indexOf('function 冻结入口'), 账号.indexOf('function 隐藏入口'));
  assert.ok(!冻结段.includes("'hidden'"), '打开认证不许把入口背景藏掉');
  assert.ok(冻结段.includes("classList.add('冻结')"), '只暂停封面动画');
  assert.ok(账号.includes('function 隐藏入口()'), '进游戏必须另走真隐藏');
  const 隐藏段 = 账号.slice(账号.indexOf('function 隐藏入口'), 账号.indexOf('function 解冻入口'));
  assert.ok(隐藏段.includes("classList.add('冻结', 'hidden')"), '进游戏要真隐藏入口');
  const 入口样式 = 读('client/ui/入口.css');
  assert.ok(入口样式.includes('body:has(#auth-screen:not(.hidden)) .entry-actions'), '认证层打开时入口按钮不许透出来抢焦点');
});

test('透明认证层_全站样式守卫_任何样式表都不许给认证层或伪元素挂底模糊', () => {
  const 文件们 = 找样式('client');
  assert.ok(文件们.length >= 15, `守卫必须扫遍 client 下全部样式表，只扫到 ${文件们.length} 个`);
  const 规则们 = 文件们.flatMap(文件 => 拆规则(文件, 读(文件)));
  const 编号 = (选择器: string): string[] => 分组(选择器).map(主体段).filter(段 => 段.includes('#auth-screen'));
  const 主体块们 = 规则们.filter(规则 => 编号(规则.选择器).length > 0);
  assert.ok(主体块们.some(规则 => 规则.来源 === 'client/ui/认证卡片.css' && 规则.选择器 === '#auth-screen'),
    '守卫必须真的解析到认证层基础规则，否则等于没生效');
  assert.ok(主体块们.length >= 3, `必须解析到全部认证层主体规则，只解析到 ${主体块们.length} 条`);
  for (const 规则 of 主体块们) {
    for (const 段 of 编号(规则.选择器)) {
      assert.ok(!段.includes('*'), `${规则.来源} 用 "${规则.选择器}" 兜住了认证层全体子节点，会把底铺回来`);
    }
    for (const 名 of 声明属性(规则.声明)) {
      assert.ok(!加底属性(名), `${规则.来源} 的 "${规则.选择器}" 给认证层或它的伪元素加了 ${名}`);
    }
  }
  const 引用块们 = 规则们.filter(规则 => 规则.选择器.includes('#auth-screen'));
  for (const 规则 of 引用块们) {
    for (const 名 of 声明属性(规则.声明)) {
      assert.ok(!模糊属性(名), `${规则.来源} 的 "${规则.选择器}" 在认证层相关选择器上挂了 ${名}`);
    }
  }
  assert.ok(引用块们.length >= 主体块们.length, '引用认证层的规则块不得少于主体规则块');
});

test('初始可见面_只有登录一面_页签与脚钮同面', () => {
  const 页面 = 读('index.html');
  const 标签们 = (式: RegExp, 关键字: string): string[] => [...页面.matchAll(式)].map(匹配 => 匹配[0]).filter(标签 => 标签.includes(关键字));
  const 编号 = (标签: string): string => /id="([^"]+)"/.exec(标签)?.[1] ?? '';
  const 藏了 = (标签: string): boolean => /\shidden(?=[\s=>/])/.test(标签);
  const 面们 = 标签们(/<form\b[^>]*>/g, 'rz-面');
  assert.equal(面们.length, 卡片.面板钥匙们.length, '每个面板钥匙必须恰好有一个面板');
  assert.deepEqual(面们.map(编号).sort(), ['rz-feidalu', 'rz-login', 'rz-register', 'rz-reset'], '面板集合与四把钥匙一一对应');
  assert.deepEqual(面们.filter(标签 => !藏了(标签)).map(编号), ['rz-login'], '初始可见面只能是登录面板');
  const 藏着的面 = 面们.filter(藏了).map(编号);
  for (const 面板编号 of ['rz-register', 'rz-reset', 'rz-feidalu']) {
    assert.ok(藏着的面.includes(面板编号), `${面板编号} 初始必须 hidden`);
  }
  const 签们 = 标签们(/<button\b[^>]*>/g, 'rz-签钮');
  assert.deepEqual(签们.map(编号), ['rz-tab-login', 'rz-tab-register'], '页签只有登录/注册两枚');
  assert.ok(/(^|\s)活(?=\s|")/.test(签们[0] as string), '登录签初始选中');
  assert.ok(/aria-selected="true"/.test(签们[0] as string), '登录签初始 aria-selected=true');
  assert.ok(!/(^|\s)活(?=\s|")/.test(签们[1] as string), '注册签初始未选中');
  assert.ok(/aria-selected="false"/.test(签们[1] as string), '注册签初始 aria-selected=false');
  assert.ok(!页面.includes('id="rz-reset-foot"'), '找回主按钮已移入面板，页脚不再留空壳');
  assert.ok(!页面.includes('class="rz-脚"'), '母本主按钮随表单滚动，固定页脚必须删掉');
  for (const [脚编号, 所属] of [['rz-login-submit', 'rz-login'], ['rz-reg-submit', 'rz-register'], ['rz-feidalu-submit', 'rz-feidalu'], ['rz-feidalu-back', 'rz-feidalu']] as const) {
    const 起 = 页面.indexOf(`id="${所属}"`);
    const 止 = 页面.indexOf('</form>', 起);
    const 位置 = 页面.indexOf(`id="${脚编号}"`);
    assert.ok(位置 > 起 && 位置 < 止, `${脚编号} 必须落在 ${所属} 表单里（母本随表单滚动）`);
  }
  assert.ok(读('client/ui/认证卡片.ts').includes("打开(模式: 认证模式 = '登录'"), '卡片打开默认落在登录面，与初始可见面一致');
});

test('减动效双轨_位移归零_方向仍由槽位算', () => {
  const 源码 = 读('client/ui/认证卡片.ts');
  const 段 = 源码.slice(源码.indexOf('function 切面板'), 源码.indexOf('function 关闭浮层'));
  assert.ok(段.includes('const 要动画 = 换面板 && !首开 && 动效开启();'), 'reduce 下不排动画');
  assert.ok(段.includes('if (要动画 && 旧面 && 新面 && 卡) {'), '两个轨道由同一个开关分流');
  const 瞬切段 = 段.slice(段.indexOf('} else {'), 段.indexOf("元素('rz-scroll')"));
  assert.ok(瞬切段.includes('写位置(模式);'), 'reduce 轨同样按槽位算位置，方向语义不写死');
  assert.ok(瞬切段.includes('收尾();'), 'reduce 轨直接落位');
  const 样式 = 读('client/ui/认证卡片.css');
  const 减起 = 样式.indexOf('@media (prefers-reduced-motion: reduce)');
  assert.ok(减起 >= 0, '必须有 reduce 媒体查询');
  const 减块 = 样式.slice(减起, 样式.indexOf('body.touch-portrait-gate'));
  assert.ok(/\{\s*transform: none !important;/.test(减块), 'reduce 下位移必须为 0');
  assert.ok(/animation: none !important;/.test(减块) && /transition: none !important;/.test(减块), 'reduce 下必须关掉动画与过渡');
});

test('浮动标签_空值收起_有值上浮_聚焦上浮', () => {
  assert.equal(卡片.浮动标签上浮('', false), false);
  assert.equal(卡片.浮动标签上浮('', true), true);
  assert.equal(卡片.浮动标签上浮('1', false), true);
  assert.equal(卡片.浮动标签上浮('13800138000', false), true);
  const 样式 = 读('client/ui/认证卡片.css');
  assert.ok(样式.includes('.rz-组.有值 .rz-浮'));
  assert.ok(样式.includes('.rz-组:has(.rz-域:focus) .rz-浮'));
  assert.ok(样式.includes('.rz-组.上浮 .rz-浮'));
  assert.ok(/\.rz-组\.有值 \.rz-浮,[\s\S]*?top: var\(--认证-浮标上浮\);[\s\S]*?font-size: var\(--认证-假字号\);[\s\S]*?line-height: var\(--认证-浮标行高\);/.test(样式));
  const 令牌 = 读('client/ui/认证令牌.css');
  assert.ok(令牌.includes('--认证-假字号: 12px;'));
  assert.ok(令牌.includes('--认证-浮标上浮: -5px;'));
  assert.ok(令牌.includes('--认证-浮标行高: 1.0833;'), '母本上浮行盒 13px ÷ 12px');
});

test('密码可见切换_类型在两种之间来回且不落盘', () => {
  assert.equal(卡片.密码类型('password'), 'text');
  assert.equal(卡片.密码类型('text'), 'password');
  let 类型 = 'password';
  类型 = 卡片.密码类型(类型);
  assert.equal(类型, 'text');
  类型 = 卡片.密码类型(类型);
  assert.equal(类型, 'password');
  本地存储.removeItem('leonida.token');
  assert.deepEqual(本地存储.键集().filter(键 => 键.includes('pwd') || 键.includes('password')), []);
  const 源码 = 读('client/ui/认证卡片.ts');
  assert.ok(源码.includes("setAttribute('aria-pressed'"));
  assert.ok(源码.includes('认证.显示密码'));
  assert.ok(源码.includes('认证.隐藏密码'));
});

test('记住勾选_三个选项的联动语义与落盘键', () => {
  const 全关 = 卡片.默认选项();
  assert.deepEqual(卡片.处理勾选(全关, '记住账号', true), { 记住账号: true, 记住密码: false, 自动登录: false });
  assert.deepEqual(卡片.处理勾选(全关, '记住密码', true), { 记住账号: true, 记住密码: true, 自动登录: false });
  assert.deepEqual(卡片.处理勾选(全关, '自动登录', true), { 记住账号: true, 记住密码: true, 自动登录: true });
  const 全开 = { 记住账号: true, 记住密码: true, 自动登录: true };
  assert.deepEqual(卡片.处理勾选(全开, '记住账号', false), { 记住账号: false, 记住密码: false, 自动登录: false });
  assert.deepEqual(卡片.处理勾选(全开, '记住密码', false), { 记住账号: true, 记住密码: false, 自动登录: true });
  本地存储.removeItem('leonida.rememberAccount');
  本地存储.removeItem('leonida.rememberPassword');
  本地存储.removeItem('leonida.autoLogin');
  账号.保存账号选项(全开, '1', '2125550123');
  assert.equal(本地存储.getItem('leonida.rememberAccount'), '1');
  assert.equal(本地存储.getItem('leonida.rememberPassword'), '1');
  assert.equal(本地存储.getItem('leonida.autoLogin'), '1');
  账号.保存账号选项(全关, '86', '');
  assert.equal(本地存储.getItem('leonida.rememberAccount'), '0');
  assert.equal(本地存储.getItem('leonida.rememberedAccount'), null);
});

test('验证码倒计时_起点六十秒_归零可重发_发送中禁点', () => {
  assert.equal(卡片.冷却总秒(), 60);
  assert.equal(卡片.可发码('13800138000', 0, false), true);
  assert.equal(卡片.可发码('13800138000', 60, false), false);
  assert.equal(卡片.可发码('13800138000', 1, false), false);
  assert.equal(卡片.可发码('13800138000', 0, true), false);
  assert.equal(卡片.可发码('', 0, false), false);
  assert.equal(卡片.倒计时文本(0, false), 中文表['认证.获取验证码']);
  assert.equal(卡片.倒计时文本(37, false), '37s');
  assert.equal(卡片.倒计时文本(60, false), '60s');
  assert.equal(卡片.倒计时文本(12, true), 中文表['认证.发送中']);
  const 源码 = 读('client/ui/认证卡片.ts');
  assert.ok(源码.includes('状态.剩余秒 = 冷却总秒()'));
  assert.ok(源码.includes('setInterval'));
});

test('注册门槛_未勾条款或未满十八岁一律不许提交', () => {
  const 今天 = new Date(2026, 11, 3);
  assert.equal(卡片.计算周龄('2000-01-01', 今天)! >= 18, true);
  assert.equal(卡片.计算周龄('2010-01-01', 今天)! >= 18, false);
  assert.equal(卡片.可提交大陆结构('13800138000', '123456', '露西亚', 'a12345678', '2000-01-01'), true);
  assert.equal(卡片.可提交大陆结构('13800138000', '123456', '', 'a12345678', '2000-01-01'), false);
  assert.equal(卡片.最小注册年龄, 18);
  const 页面 = 读('index.html');
  assert.ok(页面.includes('id="rz-reg-consent"'));
  assert.ok(页面.includes('id="rz-reg-terms"'));
  assert.ok(页面.includes('id="rz-reg-privacy"'));
  assert.ok(/id="rz-reg-submit"[^>]*disabled/.test(页面));
  const 源码 = 读('client/ui/认证卡片.ts');
  assert.ok(源码.includes("if (!状态.同意条款) { 显示错误(取文本('认证.需同意条款')); return; }"));
  assert.ok(源码.includes("if (周龄 < 最小注册年龄) { 显示错误(取文本('认证.未成年')); return; }"));
});

test('人机测试_答案格式门禁_未过不许发送验证码', () => {
  assert.equal(卡片.人机答案合法('AB23'), true);
  assert.equal(卡片.人机答案合法('ab23'), true);
  assert.equal(卡片.人机答案合法('AB2'), false);
  assert.equal(卡片.人机答案合法('AB23X'), false);
  assert.equal(卡片.人机答案合法('ABIO'), false);
  assert.equal(卡片.人机答案合法('AB10'), false);
  assert.equal(卡片.可发码('13800138000', 0, false), true);
  const 卡片源码 = 读('client/ui/认证卡片.ts');
  assert.ok(卡片源码.includes('人机答案合法(答案)'));
  assert.ok(卡片源码.includes('rz-captcha'));
  const 账号源码 = 读('client/ui/账号界面.ts');
  assert.ok(账号源码.includes('renJiPiaoJu'));
  assert.ok(账号源码.includes('renJiDaAn'));
  assert.ok(账号源码.includes("接口地址('认证/人机挑战')"));
  assert.ok(账号源码.includes('?yongTu='));
});

test('找回密码_两步向导按母本校验并回落到登录面板', () => {
  assert.equal(卡片.大陆号码合法('13800138000'), true);
  assert.equal(卡片.大陆号码合法('23800138000'), false);
  assert.equal(卡片.大陆号码合法('1380013800'), false);
  assert.equal(卡片.大陆号码合法('+8613800138000'), false);
  assert.equal(卡片.密码字符合法('a12345678'), true);
  assert.equal(卡片.密码字符合法('密码12345'), false, '非 ASCII 字符不算合法密码');
  assert.equal(卡片.密码字符合法('a'.repeat(73)), false, '超 72 字符不算合法密码');
  assert.equal(卡片.找回可提交('123456', 'a12345678', 'a12345678'), true);
  assert.equal(卡片.找回可提交('12345', 'a12345678', 'a12345678'), false, '验证码必须六位');
  assert.equal(卡片.找回可提交('123456', 'a12345678', 'a12345679'), false, '两次不一致不许提交');
  assert.equal(卡片.找回重发文本(0, false), 中文表['认证.找回重发']);
  assert.equal(卡片.找回重发文本(37, false), 中文表['认证.找回重发倒计时'].replace('{秒}', '37'));
  assert.equal(卡片.找回重发文本(0, true), 中文表['认证.发送中']);
  assert.equal(卡片.找回跳转文本(0), '');
  assert.equal(卡片.找回跳转文本(5), 中文表['认证.自动去登录'].replace('{秒}', '5'));
  assert.equal(卡片.密码字符上限, 72);
  assert.equal(卡片.找回跳转秒, 8);
  assert.equal(卡片.切换方向('找回', '登录'), '左');
  const 页面 = 读('index.html');
  assert.ok(页面.includes('id="rz-forgot"'));
  assert.ok(页面.includes('id="rz-reset-back"'));
  for (const 编号 of ['rz-reset-steps', 'rz-reset-step-1', 'rz-reset-step-2', 'rz-reset-box-1', 'rz-reset-box-2', 'rz-reset-tel-hint', 'rz-reset-code-hint', 'rz-reset-pwd-hint', 'rz-reset-done', 'rz-reset-count', 'rz-reset-tologin', 'rz-reset-prev', 'rz-reset-get', 'rz-reset-eye', 'rz-reset-eye2']) {
    assert.ok(页面.includes(`id="${编号}"`), `缺 ${编号}`);
  }
  assert.ok(/<button id="rz-reset-get" class="rz-主钮" type="submit" form="rz-reset"/.test(页面), '第一步主按钮按母本落在面板内提交');
  assert.ok(/<button id="rz-reset-submit" class="rz-主钮 rz-救交" type="submit" form="rz-reset"/.test(页面), '第二步主按钮与上一步并排');
  assert.ok(/<ol id="rz-reset-steps" class="rz-救步"[^>]*>/.test(页面), '两步序号条常驻');
  assert.ok(页面.includes('aria-current="step"'), '当前步必须标 aria-current');
  assert.ok(/<div id="rz-reset-done" class="rz-救成" role="status" hidden>/.test(页面), '成功页是独立一块，初始隐藏');
  const 源码 = 读('client/ui/认证卡片.ts');
  assert.ok(源码.includes('function 提交找回(): void'), '同一表单按步骤分发');
  assert.ok(源码.includes("if (状态.找回步骤 === 1) { 发码('chongZhiMiMa'); return; }"));
  assert.ok(源码.includes('开始跳转();') && 源码.includes('找回跳转秒'), '成功页按 8 秒倒计时');
  assert.ok(源码.includes('function 回登录(): void') && 源码.includes("切面板('登录');"), '回落到登录面板不再由调用方传方向');
  assert.ok(源码.includes('认证.两次不一致') && 源码.includes('认证.密码字符不合法'));
  const 中文 = 读('client/locales/zh-CN.ts');
  const 英文 = 读('client/locales/en-US.ts');
  for (const 键 of ['认证.找回副标题', '认证.找回步骤', '认证.找回第一步', '认证.找回第二步', '认证.找回提示', '认证.找回重发', '认证.找回重发倒计时', '认证.上一步', '认证.重置成功标题', '认证.重置成功说明', '认证.自动去登录', '认证.去登录', '认证.密码字符不合法']) {
    assert.ok(中文.includes(`'${键}':`), `中文缺 ${键}`);
    assert.ok(英文.includes(`'${键}':`), `英文缺 ${键}`);
  }
  const 样式 = 读('client/ui/认证卡片.css');
  for (const 类 of ['.rz-救图', '.rz-救题', '.rz-救步项', '.rz-救序号', '.rz-救说明', '.rz-救提示', '.rz-救上', '.rz-救成题', '.rz-救计时', '.rz-救返回']) {
    assert.ok(样式.includes(类 + ' {'), `样式缺 ${类}`);
  }
  assert.ok(样式.includes("#rz-card[data-认证模式='找回'] .rz-头,"), '找回态收起共用页头与页签');
  assert.ok(样式.includes('.rz-wai.窄卡 {'), '找回卡按母本收窄');
});

test('错误带_错误常驻可重试_提示四秒后消失', () => {
  assert.deepEqual(卡片.提示类('错误'), ['显']);
  assert.deepEqual(卡片.提示类('提示'), ['显', '成']);
  assert.deepEqual(卡片.提示类('无'), []);
  const 源码 = 读('client/ui/认证卡片.ts');
  assert.ok(源码.includes("带.classList.add(...提示类('错误'))"));
  assert.ok(源码.includes("带.classList.add(...提示类('提示'))"));
  assert.ok(源码.includes('状态.错误定时 = window.setTimeout(() => 带.classList.remove(\'显\', \'成\'), 4000)'));
  assert.ok(源码.includes("classList.remove('显', '成')"));
  const 样式 = 读('client/ui/认证卡片.css');
  assert.ok(样式.includes('.rz-错.显'));
  assert.ok(样式.includes('.rz-错.成'));
});

test('窄屏_卡片限高可滚动_可点元素不少于四十四像素', () => {
  const 令牌样式 = 读('client/ui/认证令牌.css');
  const 卡片样式 = 读('client/ui/认证卡片.css');
  assert.ok(/--认证-触控:\s*44px;/.test(令牌样式));
  assert.ok(/\.rz-卷 \{[\s\S]*?overflow-y: auto;/.test(卡片样式));
  assert.ok(/\.rz-ka \{[\s\S]*?max-height: 100%;/.test(卡片样式));
  assert.ok(卡片样式.includes('@media (max-height: 640px)'));
  assert.ok(卡片样式.includes('@media (max-width: 767px)'));
  assert.ok(!卡片样式.includes('@media (max-width: 420px)'), '母本没有 420 断点，内横在 767 以下不再收窄');
  assert.ok(/@media \(max-width: 380px\) \{\s*\.rz-wai \{\s*padding: 0 8px;\s*\}\s*\}/.test(卡片样式), '母本 380 断点外层留白收到 8px');
  assert.ok(/\.rz-wai \{[\s\S]*?padding: 0 var\(--认证-外横\);/.test(卡片样式), '桌面外距 32px');
  assert.ok(/@media \(max-width: 767px\) \{[\s\S]*?\.rz-wai \{\s*padding: 0 16px;\s*\}/.test(卡片样式), '767 档外层留白 16px');
  assert.ok(/@media \(max-width: 767px\) \{[\s\S]*?\.rz-带 \{\s*padding: 24px 0;\s*\}/.test(卡片样式), '母本移动端整页滚动带 24px');
  assert.ok(/@media \(max-width: 767px\) \{[\s\S]*?--认证-内横: 16px;/.test(卡片样式), '767 档内横 16px');
  assert.ok(/\.rz-标 \{[\s\S]*?font-size: min\(var\(--认证-卡标题字号\), 6vw\);/.test(卡片样式), '标题在极窄屏按视口缩，避免顶满裁切');
  assert.ok(/\.rz-带 \{[\s\S]*?overflow-y: auto;/.test(卡片样式), '页面级滚动带必须存在');
  assert.ok(/#auth-screen \{[\s\S]*?height: var\(--认证-视口高\);/.test(卡片样式), '视口高度必须只有一个变量源');
  const 认证整屏 = 卡片样式.slice(卡片样式.indexOf('#auth-screen {'), 卡片样式.indexOf('}', 卡片样式.indexOf('#auth-screen {')));
  assert.ok(!认证整屏.includes('grid-template-rows'), '夹高交给内层壳，不在整屏上');
  assert.ok(/\.rz-wai \{[\s\S]*?grid-template-rows: minmax\(0, 1fr\);/.test(卡片样式), '内层壳必须夹高');
  assert.ok(令牌样式.includes('--认证-视口高: 100dvh;'));
  assert.ok(/\.rz-主钮 \{[\s\S]*?min-height: var\(--认证-触控\);/.test(卡片样式));
  const 页面 = 读('index.html');
  const 卷起点 = 页面.indexOf('id="rz-scroll"');
  for (const 编号 of ['rz-login-submit', 'rz-reg-submit', 'rz-reset-submit']) {
    const 位置 = 页面.indexOf(`id="${编号}"`);
    assert.ok(位置 > 卷起点, `${编号} 不在滚动区内`);
  }
  assert.ok(!页面.includes('rz-deco'), '滚动条装饰必须已移除');
  assert.ok(!页面.includes('rz-thumb'));
  assert.ok(卡片样式.includes('.rz-卷外.可滚::after'));
  assert.ok(!卡片样式.includes('.rz-箭'));
  assert.ok(!/position: sticky;\s*bottom:/.test(卡片样式), '提交键不许用 sticky 吸底盖内容');
  assert.ok(!卡片样式.includes('.rz-脚'), '固定页脚样式必须删干净');
  assert.ok(/\.rz-卷外 \{[\s\S]*?flex: 1;\s*min-height: 0;/.test(卡片样式));
  assert.ok(!页面.includes('class="rz-脚"'), '母本没有固定页脚');
  for (const [编号, 所属] of [['rz-login-submit', 'rz-login'], ['rz-reg-submit', 'rz-register'], ['rz-feidalu-submit', 'rz-feidalu']] as const) {
    const 起 = 页面.indexOf(`id="${所属}"`);
    const 位置 = 页面.indexOf(`id="${编号}"`);
    assert.ok(位置 > 起 && 位置 < 页面.indexOf('</form>', 起), `${编号} 必须在该表单末尾`);
    assert.ok(页面.includes(`id="${编号}" class="rz-主钮" type="submit"`), `${编号} 要用主钮原语且原生提交`);
  }
  const 重设起点 = 页面.indexOf('id="rz-reset"');
  const 重设终点 = 页面.indexOf('</form>', 重设起点);
  for (const 编号 of ['rz-reset-get', 'rz-reset-submit']) {
    const 位置 = 页面.indexOf(`id="${编号}"`);
    assert.ok(位置 > 重设起点 && 位置 < 重设终点, `${编号} 按母本落在找回面板表单里`);
    assert.ok(页面.includes(`id="${编号}" class="rz-主钮`), `${编号} 要用主按钮原语`);
  }
});

test('竖屏闸门_跟随触屏线程的 body 类整块隐藏', () => {
  const 样式 = 读('client/ui/认证卡片.css');
  assert.ok(样式.includes('body.touch-portrait-gate #auth-screen'));
  assert.ok(/body\.touch-portrait-gate #auth-screen \{\s*display: none;\s*\}/.test(样式));
  assert.ok(!样式.includes('orientation: portrait'), '不许自己再判一次向');
  const 源码 = 读('client/ui/认证卡片.ts');
  assert.ok(!源码.includes('matchMedia'));
  assert.ok(!源码.includes('orientation'));
});

test('主角选择_保留浏览器门禁依赖的 character-select 钩子', () => {
  const 页面 = 读('index.html');
  const 起点 = 页面.indexOf('character-select');
  const 段 = 页面.slice(起点, 页面.indexOf('</div>', 起点));
  assert.ok(/class="rz-角色 character-select"/.test(页面), '稳定钩子必须留在角色容器上');
  assert.equal((段.match(/<button/g) ?? []).length, 2);
  const 门禁 = 读('scripts/浏览器验收.mjs');
  assert.ok(门禁.includes(".character-select button"));
});

test('勾选行_三列栅格按母本对齐且同排不上下叠放', () => {
  const 样式 = 读('client/ui/认证卡片.css');
  const 段 = 样式.slice(样式.indexOf('.rz-记行 {'), 样式.indexOf('.rz-记行 + .rz-记行'));
  assert.ok(段.includes('display: grid'));
  assert.ok(段.includes('grid-template-columns: repeat(3, minmax(0, 1fr))'));
  assert.ok(段.includes('grid-column: 1 / 3'), '首项要跨前两列居中');
  assert.ok(段.includes('grid-column: 2 / 4'), '末项要跨后两列居中');
  assert.equal((段.match(/grid-row: 1/g) ?? []).length, 2, '两项必须同排，不许上下叠放');
  const 令牌 = 读('client/ui/认证令牌.css');
  assert.ok(令牌.includes('--认证-签距: 8px;'), '勾选框与文案间距 8px，与母本 --jiange-xiao 同源');
  assert.ok(/\.rz-选 \{[^}]*gap: var\(--认证-签距\);/.test(样式), '勾选行用 gap 排版，不再靠 padding 补偿');
  assert.ok(令牌.includes('--认证-记上移: -20px;'));
  assert.ok(令牌.includes('--认证-记行距: -12px;'));
});

test('勾选框_母本原语_0.5s 过渡_蓝粉按勾选次数交替_勾为笔画描出', () => {
  const 样式 = 读('client/ui/认证卡片.css');
  const 令牌 = 读('client/ui/认证令牌.css');
  assert.ok(令牌.includes('--认证-勾选过渡: 500ms;'), '勾选过渡必须与母本同为 0.5s');
  assert.ok(令牌.includes('--认证-勾选曲线: cubic-bezier(0, 0, 0.58, 1);'), '勾选曲线必须与母本一致');
  assert.ok(令牌.includes('--认证-勾选圆角: 8px;'), '勾选圆角必须与母本同为 8px');
  assert.ok(令牌.includes('--认证-勾选边宽: 1.5px;'), '勾选边宽必须与母本同为 1.5px');
  assert.ok(令牌.includes('--认证-勾选尺寸: 18px;'), '勾选框 18px');
  const 框段 = 样式.slice(样式.indexOf('.rz-选框 {'), 样式.indexOf('.rz-选框::before'));
  assert.ok(框段.includes('border: var(--认证-勾选边宽) solid var(--认证-勾选边);'));
  assert.ok(框段.includes('border-radius: var(--认证-勾选圆角);'));
  assert.ok(/background-color var\(--认证-勾选过渡\) var\(--认证-勾选曲线\)/.test(框段), '底色过渡走 0.5s 令牌');
  assert.ok(/border-color var\(--认证-勾选过渡\) var\(--认证-勾选曲线\)/.test(框段), '边色过渡走 0.5s 令牌');
  assert.ok(样式.includes('.rz-选输入:checked + .rz-框-蓝 {'), '勾选态靠 :checked 生效，解勾即可逆');
  assert.ok(样式.includes('.rz-选输入:checked + .rz-框-粉 {'));
  assert.ok(样式.includes('border-color: var(--认证-勾选蓝-边);') && 样式.includes('background: var(--认证-勾选蓝-底);'), '蓝档底/边');
  assert.ok(样式.includes('border-color: var(--认证-勾选粉-边);') && 样式.includes('background: var(--认证-勾选粉-底);'), '粉档底/边');
  const 勾段 = 样式.slice(样式.indexOf('.rz-勾 {'), 样式.indexOf('.rz-选文 {'));
  assert.ok(勾段.includes('opacity: 0;'), '未勾时勾不可见');
  assert.ok(/transition: opacity var\(--认证-勾选过渡\) var\(--认证-勾选曲线\);/.test(勾段), '勾淡入淡出同为 0.5s');
  assert.ok(勾段.includes('stroke-dasharray: 1 1;') && 勾段.includes('stroke-dashoffset: 1;'), '勾是描出而非瞬时出现');
  assert.ok(勾段.includes('stroke-dashoffset: 0;'), '勾选后描到满');
  assert.ok(样式.includes('.rz-选输入:focus-visible + .rz-选框 {'), '键盘焦点环落在框上');
  assert.ok(读('index.html').includes('pathLength="1"'), '勾路径按 pathLength 归一，描出才准');
  const 页面 = 读('index.html');
  assert.equal((页面.match(/rz-选框 rz-框-粉/g) ?? []).length, 5, '五个勾选框（三个记住项＋两个同意框）统一原语');
});

test('浮层_进场走母本 flip 分支_退场反向收束后隐藏', () => {
  const 样式 = 读('client/ui/认证卡片.css');
  const 源码 = 读('client/ui/认证卡片.ts');
  const 入段 = 样式.slice(样式.indexOf('@keyframes rz-窗入'), 样式.indexOf('@keyframes rz-遮罩出'));
  assert.ok(入段.includes('filter: blur(4px);'), '进场起手带 blur(4px)（母本 blur.surface）');
  assert.ok(入段.includes('perspective(500px) rotateX(-20deg) scale(0.8);'), '进场起手为母本 flip 起手位');
  assert.ok(入段.includes('transform: perspective(500px) rotateX(0deg) scale(1);'), '进场收正为 flip 正直位');
  assert.ok(!入段.includes('translateY'), 'flip 分支不得再带位移');
  assert.ok(样式.includes('animation: rz-窗入 var(--认证-浮动效) var(--认证-浮曲线) both;'), '时长与曲线沿用浮层令牌');
  const 出段 = 样式.slice(样式.indexOf('@keyframes rz-窗出'), 样式.indexOf('.rz-窗 {', 样式.indexOf('@keyframes rz-窗出')));
  assert.ok(出段.includes('perspective(500px) rotateX(-20deg) scale(0.8);'), '退场回到同一母本位');
  assert.ok(样式.includes('.rz-模.收 .rz-窗 {'), '退场动画挂在收束态上');
  assert.ok(/\.rz-模\.收 \{[^}]*pointer-events: none;/.test(样式), '退场期间不吃点击');
  assert.ok(源码.includes('function 收起浮层('), '关闭必须先播退场再隐藏');
  assert.ok(源码.includes("收起浮层(元素('rz-terms'))") && 源码.includes("收起浮层(元素('rz-captcha'))"), '协议与人机都走退场');
  assert.ok(源码.includes('展开浮层(模);'), '重新打开要清掉收束态与计时器');
  assert.ok(!/关条款\(\): void \{\s*const 模 = 元素\('rz-terms'\);\s*模\?\.classList\.remove\('开'\);/.test(源码), '不许再瞬隐');
});

test('减动效_浮层与勾选原语全部关掉过渡与动画', () => {
  const 样式 = 读('client/ui/认证卡片.css');
  const 减段 = 样式.slice(样式.indexOf('@media (prefers-reduced-motion: reduce)'));
  for (const 选择器 of ['.rz-选框', '.rz-勾', '.rz-勾 path', '.rz-窗']) {
    assert.ok(减段.includes('  ' + 选择器 + ','), `减动效块缺 ${选择器}`);
  }
  assert.ok(!样式.includes('.rz-选文::before'), '死选择器必须随旧勾选框一起删掉');
  const 稿 = 读('client/ui/认证卡片.ts');
  assert.ok(稿.includes('if (!动效允许()) {'), '减动效下浮层直接隐藏，不排退场');
});

test('勾选外观_奇数勾选走蓝档_偶数走粉档_重复同步不会多加次数', () => {
  勾选外观夹具.reset();
  const 输入 = 勾选外观夹具.造();
  assert.deepEqual(输入.框.类, ['rz-框-粉'], '未勾时默认粉档');
  输入.checked = true;
  卡片.同步勾选外观(输入);
  assert.deepEqual(输入.框.类, ['rz-框-蓝'], '第一次勾选走蓝档');
  卡片.同步勾选外观(输入);
  assert.deepEqual(输入.框.类, ['rz-框-蓝'], '同一状态重复同步不得累加次数');
  输入.checked = false;
  卡片.同步勾选外观(输入);
  assert.deepEqual(输入.框.类, ['rz-框-蓝'], '取消不清零次数，与母本一致（未勾时勾不可见，档位留到下次）');
  输入.checked = true;
  卡片.同步勾选外观(输入);
  assert.deepEqual(输入.框.类, ['rz-框-粉'], '第二次勾选翻回粉档');
  输入.checked = false;
  卡片.同步勾选外观(输入);
  输入.checked = true;
  卡片.同步勾选外观(输入);
  assert.deepEqual(输入.框.类, ['rz-框-蓝'], '第三次勾选再回到蓝档');
});

test('悬浮卡片_遮罩半透明_打开时冻结登录页且按钮仍在', () => {
  const 样式 = 读('client/ui/认证卡片.css');
  const 令牌样式 = 读('client/ui/认证令牌.css');
  const 账号源码 = 读('client/ui/账号界面.ts');
  assert.ok(/#auth-screen \{[\s\S]*?z-index: 75;/.test(样式));
  assert.ok(!/#auth-screen \{[\s\S]*?background: var\(--认证-遮罩-底\);/.test(样式), '认证底不许挂遮罩令牌');
  assert.ok(!令牌样式.includes('--认证-遮罩-底'), '死令牌必须删除');
  assert.ok(!令牌样式.includes('--认证-曲线-弹出'), '死令牌必须删除');
  assert.ok(/--认证-遮罩: rgba\(\d+, \d+, \d+, 0\.\d+\);/.test(令牌样式));
  assert.ok(!/#auth-screen \{[\s\S]*?radial-gradient\(circle at 50% 35%/.test(样式), '不许回到加载层的满屏径向渐变');
  assert.ok(!/#auth-screen \{[^}]*backdrop-filter/.test(样式), '认证层自身不许满屏模糊');
  assert.ok(/\.rz-模 \{[\s\S]*?backdrop-filter: var\(--认证-模糊\);/.test(样式), '协议/人机浮层遮罩按母本走令牌模糊');
  assert.ok(/\.rz-模 \{[\s\S]*?background: var\(--认证-遮罩\);/.test(样式), '浮层遮罩走令牌');
  assert.ok(样式.includes('.rz-模.开 .rz-窗 {'), '浮层内容按母本 0.26s 进场');
  assert.ok(/animation: rz-窗入 var\(--认证-浮动效\) var\(--认证-浮曲线\) both;/.test(样式));
  assert.ok(令牌样式.includes('--认证-模糊: blur(12px);'), '浮层模糊令牌必须与母本一致');
  const 打开账号段 = 账号源码.slice(账号源码.indexOf('function 打开账号'), 账号源码.indexOf('function 设置认证可见'));
  assert.ok(打开账号段.includes('冻结入口()'), '打开卡片先冻结登录页');
  const 冻结段 = 账号源码.slice(账号源码.indexOf('function 冻结入口'), 账号源码.indexOf('function 隐藏入口'));
  assert.ok(!冻结段.includes("'hidden'"), '底层登录页不许被藏掉，背景要透出');
  assert.ok(冻结段.includes("classList.add('冻结')"), '底层登录页只暂停动画');
  assert.ok(!冻结段.includes('getAnimations'), '冻结不许枚举/暂停每个动画，那会在打开瞬间强制一次整页布局');
  const 解冻段 = 账号源码.slice(账号源码.indexOf('function 解冻入口'), 账号源码.indexOf('function 显示入口'));
  assert.ok(解冻段.includes("classList.remove('hidden', '冻结')"), '回到入口页必须恢复动画');
  const 入口样式 = 读('client/ui/入口.css');
  assert.ok(入口样式.includes('#entry-screen.冻结'));
  for (const 死 of ['.auth-visual', '.auth-card', '#login-submit', '.auth-form']) assert.ok(!入口样式.includes(死), `入口.css 死样式未删：${死}`);
  assert.ok(/animation-play-state: paused !important/.test(入口样式));
  const 页面 = 读('index.html');
  assert.ok(页面.includes('id="entry-wechat"') && 页面.includes('id="entry-qq"'));
});

test('卷轴杆_登录与找回都不挂杆_底边线交给边框', () => {
  const 样式 = 读('client/ui/认证卡片.css');
  assert.ok(!样式.includes('.rz-卷轴'), '母本找回页的卷轴杆 opacity 0，两端都不该再画杆');
  const 页面 = 读('index.html');
  assert.equal((页面.match(/rz-卷轴/g) ?? []).length, 0, '登录卡里不许有卷轴杆，底边线交给边框');
  const 组件 = 读('client/ui/认证卡片.ts');
  assert.ok(!组件.includes('rz-卷轴'), '脚本不许再动态挂杆');
  assert.ok(组件.includes('卡.dataset.认证模式 = 模式;'), '卡的找回态仍由 data 属性标记');
  assert.ok(组件.includes("classList.toggle('窄卡', 模式 === '找回')"), '找回卡按母本收到 420px');
  const 令牌 = 读('client/ui/认证令牌.css');
  assert.ok(!令牌.includes('认证-金-杆'), '杆令牌已是死令牌，必须清掉');
  assert.ok(/--认证-找外宽: 420px;/.test(令牌), '找回卡宽度令牌按母本 420px');
});

test('副标题_一行内联四词_颜色由浅到深单调', () => {
  const 页面 = 读('index.html');
  const 副段 = 页面.slice(页面.indexOf('class="rz-副"'), 页面.indexOf('</p>', 页面.indexOf('class="rz-副"')));
  assert.equal((副段.match(/rz-副行/g) ?? []).length, 2, '副标题必须只有两行');
  for (const 号 of ['1', '2', '3', '4']) assert.ok(副段.includes(`rz-词-${号}`));
  assert.ok(副段.includes('认证.副前'));
  const 样式 = 读('client/ui/认证卡片.css');
  assert.ok(/\.rz-副 \.rz-副行 \{\s*display: block;\s*\}/.test(样式));
  assert.ok(!/\.rz-副 span \{/.test(样式), '词不许被拆成块级');
  const 中文映射: Record<string, string> = 中文表;
  assert.equal(中文映射['认证.副前'], '谈一场');
  assert.ok(Number(中文映射['认证.词1'].length) > 0);
  const 亮度顺序 = ['1', '2', '3', '4'].map(号 => {
    const 色 = 样式.slice(样式.indexOf(`.rz-副 .rz-词-${号} {`), 样式.indexOf('}', 样式.indexOf(`.rz-副 .rz-词-${号} {`)));
    return 色.match(/--认证-红-(\d)/)?.[1];
  });
  assert.deepEqual(亮度顺序, ['1', '2', '3', '4']);
});

test('标签页_激活钮自带静态下划线_不再有滑动指示条', () => {
  const 页面 = 读('index.html');
  assert.ok(!页面.includes('rz-签线'), '母本没有滑动指示条，页面里不许留');
  assert.ok(页面.includes('id="rz-tabs"'));
  const 样式 = 读('client/ui/认证卡片.css');
  const 起 = 样式.indexOf('.rz-签钮.活::after {');
  assert.ok(起 >= 0, '激活下划线必须挂在页签按钮自身的 ::after 上');
  const 块 = 样式.slice(起, 样式.indexOf('}', 起) + 1);
  assert.match(块, /left: 50%;/);
  assert.match(块, /bottom: -1px;/);
  assert.match(块, /width: 100%;/);
  assert.match(块, /height: 2px;/);
  assert.match(块, /transform: translateX\(-50%\);/);
  assert.match(块, /border-radius: 1px;/);
  assert.match(块, /background: var\(--认证-卡-主色\);/);
  assert.doesNotMatch(块, /transition:/, '静态下划线不许再滑动');
  assert.ok(!样式.includes('.rz-签.注'), '滑动槽位类已废');
  const 源码 = 读('client/ui/认证卡片.ts');
  assert.ok(!源码.includes("classList.toggle('注'"), '脚本不再切滑动槽位');
  assert.ok(/--认证-切换时长: 0\.42s;/.test(读('client/ui/认证令牌.css')), '面板切换时长仍在');
});

test('登录成功_先进加载层而不是直接进游戏', () => {
  const 源码 = 读('client/ui/账号界面.ts');
  const 进入段 = 源码.slice(源码.indexOf('function 进入游戏'), 源码.indexOf('function 退出登录'));
  assert.ok(进入段.includes("卡片?.关闭()"));
  assert.ok(进入段.includes('设置认证可见(false)'));
  assert.ok(进入段.includes('隐藏入口()'), '进入加载层时隐藏入口背景');
  assert.ok(进入段.indexOf('leonida:authenticated') < 进入段.indexOf('启动加载()'), '先交给世界入口再显示加载');
  assert.ok(源码.includes("元素('loading-overlay')?.classList.remove('hidden')"));
  const 完成段 = 源码.slice(源码.indexOf('function 完成加载'), 源码.indexOf('function 进入游戏'));
  for (const 条件 of ['!已认证', '!场景已就绪', '!玩家已就绪']) assert.ok(完成段.includes(条件), `完成加载缺少 ${条件}`);
  assert.ok(完成段.includes('隐藏加载()'));
  assert.ok(源码.slice(源码.indexOf('function 隐藏加载'), 源码.indexOf('function 显示入口')).includes("classList.add('hidden')"));
  assert.ok(源码.includes("window.addEventListener('leonida:world-ready'"));
  assert.ok(源码.includes("window.addEventListener('leonida:player-ready'"));
  assert.ok(源码.includes("window.addEventListener('leonida:world-failed'"));
});

test('条款_分段解析后正文与源文件一字不差', () => {
  const 原文 = 读('client/ui/条款/用户协议.txt');
  const 块 = 卡片.解析条款(原文);
  assert.ok(块.length > 40);
  assert.equal(块[0].类型, '更新');
  assert.ok(块[0].文本.startsWith('最新更新日期'));
  const 首章 = 块.find(项 => 项.类型 === '章');
  assert.equal(首章?.文本, '一、总则');
  const 首行之后 = 原文.slice(原文.indexOf('\n') + 1);
  assert.equal(去空白(块.map(项 => 项.文本).join('')), 去空白(首行之后));
  const 隐私原文 = 读('client/ui/条款/隐私政策.txt');
  const 隐私块 = 卡片.解析条款(隐私原文);
  assert.ok(隐私块.length > 40);
  assert.equal(去空白(隐私块.map(项 => 项.文本).join('')), 去空白(隐私原文.slice(隐私原文.indexOf('\n') + 1)));
  const 英文块 = 卡片.解析条款(读('client/ui/条款/用户协议.en.txt'));
  assert.equal(英文块[0].类型, '更新');
  assert.ok(英文块[0].文本.startsWith('[Unofficial translation]'));
});

test('条款_副本与源文件逐字节一致', () => {
  assert.equal(哈希('client/ui/条款/用户协议.txt'), '623f8bceb0fc40515b0cdb5f2f32734a89d75fddf700115bc09ea04357462735');
  assert.equal(哈希('client/ui/条款/隐私政策.txt'), '374527662abedf467b11f73ed6c8acf4ed528bd7d3cd75552df57dfbaf5ec517');
  assert.equal(readFileSync(`${项目根}client/ui/条款/用户协议.txt`).length, 39652);
  assert.equal(readFileSync(`${项目根}client/ui/条款/隐私政策.txt`).length, 12892);
  const 英文协议 = 读('client/ui/条款/用户协议.en.txt');
  const 英文隐私 = 读('client/ui/条款/隐私政策.en.txt');
  assert.ok(英文协议.startsWith('[Unofficial translation]'));
  assert.ok(英文隐私.startsWith('[Unofficial translation]'));
  assert.ok(英文协议.includes('非官方英文译文'));
  assert.ok(英文隐私.includes('非官方英文译文'));
  assert.ok(!英文协议.includes('\r'));
  assert.ok(!英文隐私.includes('\r'));
});

test('出生日期_三段解析_范围夹取_周一起始六周月历', () => {
  const 今天 = new Date(2026, 11, 3);
  assert.equal(卡片.计算周龄('2008-12-03', 今天), 18);
  assert.equal(卡片.计算周龄('2008-12-04', 今天), 17);
  assert.equal(卡片.计算周龄('2009-01-01', 今天), 17);
  assert.equal(卡片.计算周龄('1900-01-01', 今天), 126);
  assert.equal(卡片.计算周龄('2027-01-01', 今天), null);
  assert.equal(卡片.计算周龄('2000-02-30', 今天), null);
  assert.equal(卡片.计算周龄('2000-2-3', 今天), null);
  assert.deepEqual(卡片.解析生日串('1998-01-02'), { 年: 1998, 月: 1, 日: 2 });
  assert.deepEqual(卡片.解析生日串('1998-01'), { 年: null, 月: null, 日: null });
  assert.equal(卡片.生日串({ 年: 1998, 月: 1, 日: 2 }), '1998-01-02');
  assert.equal(卡片.生日串({ 年: 1998, 月: null, 日: 2 }), '');
  assert.equal(卡片.内合生日(1899, 12, 31, 今天), false);
  assert.equal(卡片.内合生日(1900, 1, 1, 今天), true);
  assert.equal(卡片.内合生日(2027, 1, 1, 今天), false);
  assert.equal(卡片.内合生日(2000, 2, 30, 今天), false);
  assert.deepEqual(卡片.夹进生日范围({ 年: 1800, 月: 5, 日: 5 }, 今天), { 年: 1900, 月: 1, 日: 1 });
  assert.deepEqual(卡片.夹进生日范围({ 年: 2030, 月: 5, 日: 5 }, 今天), { 年: 2026, 月: 12, 日: 3 });
  assert.equal(卡片.月内天数(2024, 2), 29);
  assert.equal(卡片.月内天数(2023, 2), 28);
  assert.deepEqual(卡片.月推移(2026, 12, 1), { 年: 2027, 月: 1, 日: 1 });
  assert.deepEqual(卡片.月推移(2026, 1, -1), { 年: 2025, 月: 12, 日: 1 });
  assert.deepEqual(卡片.解析粘贴生日('1998/1/2'), { 年: 1998, 月: 1, 日: 2 });
  assert.deepEqual(卡片.解析粘贴生日('19980102'), { 年: 1998, 月: 1, 日: 2 });
  assert.equal(卡片.解析粘贴生日('1998'), null);
  const 格 = 卡片.六周月历(2026, 12);
  assert.equal(格.length, 42);
  assert.equal(格.filter(项 => 项.本月).length, 31);
  assert.deepEqual(格[0], { 年: 2026, 月: 11, 日: 30, 本月: false });
  assert.deepEqual(格[1], { 年: 2026, 月: 12, 日: 1, 本月: true });
  const 页面 = 读('index.html');
  for (const 编号 of ['rz-reg-birth-nian', 'rz-reg-birth-yue', 'rz-reg-birth-ri', 'rz-feidalu-birth-nian', 'rz-feidalu-birth-yue', 'rz-feidalu-birth-ri']) assert.ok(页面.includes(`id="${编号}"`), `缺少生日段 ${编号}`);
  assert.ok(页面.includes('class="rz-生日段 rz-生日年"'));
  assert.equal((页面.match(/class="rz-生日隔"/g) ?? []).length, 4);
  const 源码 = 读('client/ui/出生日期选择器.ts');
  assert.ok(源码.includes('遮.append(窗)'), '日历弹窗必须是遮罩的子节点');
  assert.ok(源码.includes('document.body.append(遮)'));
  assert.ok(!源码.includes('document.body.append(遮, 窗)'));
  assert.ok(源码.includes("事件.stopPropagation();"));
  assert.ok(!读('client/ui/认证卡片.ts').includes('遮.append(窗)'), '日历 DOM 不许回到单体双份');
  assert.equal(中文表['认证.年'], '年');
  assert.equal(中文表['认证.月'], '月');
  assert.equal(中文表['认证.日'], '日');
  assert.equal(英文表['认证.年'], 'Year');
  const 样式 = 读('client/ui/认证卡片.css');
  assert.ok(样式.includes('.rz-生日段'));
  assert.ok(!样式.includes('.rz-生日段:focus'), '生日行不许再挂下划线扫光');
  assert.ok(/\.rz-主位\.rz-生日位::after \{\s*content: none;\s*\}/.test(样式));
  assert.ok(样式.includes('.rz-生日段.错'));
  assert.ok(样式.includes('.rz-历遮'));
  assert.ok(样式.includes('.rz-历窗'));
  assert.ok(样式.includes('--认证-历-日宽'));
  assert.ok(!样式.includes('rz-历入'), '日历不许保留目标自加的入场动画');
});

test('同意行_勾选框与文案同一条水平中线_无魔法边距', () => {
  const 样式 = 读('client/ui/认证卡片.css');
  const 约段 = 样式.slice(样式.indexOf('.rz-约 {'), 样式.indexOf('.rz-约链 {'));
  assert.ok(/\.rz-约 \{[^}]*align-items: center;/.test(约段), '同意行必须居中对齐');
  assert.ok(!/align-items: flex-start/.test(约段), '不许顶部对齐');
  assert.ok(!/margin-right: calc\(var\(--认证-勾选尺寸\)/.test(约段), '不许魔法 margin 补偿');
  assert.ok(/\.rz-约框 \{[^}]*width: var\(--认证-勾选尺寸\);[^}]*height: var\(--认证-勾选尺寸\);/.test(约段), '勾选框容器就是勾选尺寸');
  const 链段 = 样式.slice(样式.indexOf('.rz-约链 {'), 样式.indexOf('.rz-约链::before'));
  assert.ok(链段.includes('display: inline;'));
  assert.ok(!链段.includes('min-height'), '链接不许撑高行盒');
  assert.ok(样式.includes('.rz-约链::before'), '链接保留 44px 命中区');
  const 框段 = 样式.slice(样式.indexOf('.rz-约框 {'), 样式.indexOf('.rz-约框 input {'));
  assert.ok(/\.rz-约框::before \{[^}]*width: var\(--认证-触控\);[^}]*height: var\(--认证-触控\);/.test(框段), '勾选框命中区应为 44px');
  assert.ok(框段.includes('position: relative'));
  assert.ok(/height: var\(--认证-触控\);/.test(样式.slice(样式.indexOf('.rz-约链::before'), 样式.indexOf('.rz-约链:hover'))));
});

test('注册按钮可用性_结构齐备即可点_校验在提交时给文案', () => {
  assert.equal(卡片.可提交境外结构('91234567', 'testuser', 'Abc123456', '2000-01-01'), true);
  assert.equal(卡片.可提交境外结构('', 'testuser', 'Abc123456', '2000-01-01'), false);
  assert.equal(卡片.可提交境外结构('91234567', '', 'Abc123456', '2000-01-01'), false);
  assert.equal(卡片.可提交境外结构('91234567', 'testuser', '', '2000-01-01'), false);
  assert.equal(卡片.可提交境外结构('91234567', 'testuser', 'Abc123456', ''), false);
  assert.equal(卡片.可提交登录结构('13800138000', 'pwd'), true);
  assert.equal(卡片.可提交登录结构('', 'pwd'), false);
  assert.equal(卡片.可提交登录结构('13800138000', ''), false);
  assert.equal(卡片.可提交大陆结构('13800138000', '123456', '露西亚', 'pwd', '2000-01-01'), true);
  assert.equal(卡片.可提交大陆结构('13800138000', '', '露西亚', 'pwd', '2000-01-01'), false);
  assert.equal(卡片.号码位数合理('9123'), true);
  assert.equal(卡片.号码位数合理('912'), false);
  assert.equal(卡片.生日已填('2000-01-01'), true);
  assert.equal(卡片.生日已填('2000-01'), false);
  const 源码 = 读('client/ui/认证卡片.ts');
  assert.ok(源码.includes('可提交境外结构(状态.非大陆电话'));
  assert.ok(源码.includes('可提交大陆结构(状态.注册电话'));
  assert.ok(!源码.includes('!可境外注册提交(国际号'));
});

test('文案_中英双语键齐平且无占位符漂移', () => {
  const 中文映射: Record<string, string> = 中文表;
  const 英文映射: Record<string, string> = 英文表;
  const 中文 = Object.keys(中文映射).filter(键 => 键.startsWith('认证.'));
  const 英文 = Object.keys(英文映射).filter(键 => 键.startsWith('认证.'));
  assert.ok(中文.length >= 40);
  assert.deepEqual([...中文].sort(), [...英文].sort());
  for (const 键 of 中文) {
    assert.notEqual(String(英文映射[键]).trim(), '', `英文缺文案 ${键}`);
  }
  assert.equal(中文表['认证.倒计时'], '{秒}s');
  assert.equal(英文表['认证.倒计时'], '{秒}s');
  assert.equal(中文表['认证.人机说明'], '输入图中的字符，确认是真人操作', '人机说明按母本，不含秒数占位符');
  assert.ok(!中文表['认证.人机说明'].includes('{秒}') && !英文表['认证.人机说明'].includes('{秒}'));
  assert.equal(中文表['认证.人机过期'], '验证已过期，请重新验证');
  assert.equal(中文表['认证.人机失败'], '验证码不对，请重试');
  assert.equal(中文表['认证.人机输入'], '验证码');
  const 页面 = 读('index.html');
  const 使用 = [...页面.matchAll(/data-i18n="([^"]+)"/g)].map(结果 => 结果[1]);
  for (const 键 of 使用) assert.notEqual(中文映射[键], undefined, `页面引用缺失键 ${键}`);
});

test('出生日期日历_方向键在窗口捕获阶段先于面板冻结接管且落在今天', () => {
  const 源码 = 读('client/ui/出生日期选择器.ts');
  assert.ok(源码.includes("window.addEventListener('keydown', 窗口键, true)"), '日历按键要在窗口捕获阶段接管');
  assert.ok(源码.includes('function 日历键(窗: HTMLElement, 事件: KeyboardEvent): void'));
  for (const 键 of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']) {
    assert.ok(源码.includes(`'${键}'`), `日历拦截键缺少 ${键}`);
  }
  assert.ok(源码.includes('if (!(事件.target instanceof Node) || !窗.contains(事件.target)) return;'), '键不要求在日格上，只要落在日历窗内');
  assert.ok(!源码.includes("窗.addEventListener('keydown'"), '日历窗不再自己挂键盘监听，避免与窗口捕获重复走两步');
  assert.ok(!读('client/ui/认证卡片.ts').includes("window.addEventListener('keydown', 日历拦截, true)"), '日历键盘不许在单体再挂一份');
  const 今 = 卡片.生日最晚(new Date(2026, 11, 8));
  assert.deepEqual(今, { 年: 2026, 月: 12, 日: 8 });
  assert.ok(/夹进范围\(整段填入\(\) \? \{ 年: 机\.确认\.年 as number, 月: 机\.确认\.月 as number, 日: 机\.确认\.日 as number \} : 取最晚\(\)/.test(源码), '空日期打开日历要落在今天那一格');
});

test('遮罩点关闭_先阻止默认聚焦再回焦输入框', () => {
  const 日历源码 = 读('client/ui/出生日期选择器.ts');
  const 日历段 = 日历源码.slice(日历源码.indexOf("遮.id = 'rz-calendar-veil'"), 日历源码.indexOf("遮.append(窗)"));
  assert.ok(/事件\.defaultPrevented|事件\.preventDefault\(\)/.test(日历段), '日历遮罩 pointerdown 必须先 preventDefault');
  assert.ok(/if \(事件\.target !== 遮\) return;\s*事件\.preventDefault\(\);\s*关闭浮层\(\);\s*钮\.focus\(\)/.test(日历段), '日历遮罩关掉后要回到出生日期钮');
  const 源码 = 读('client/ui/认证卡片.ts');
  const 原语 = 读('client/ui/自绘下拉.ts');
  const 遮罩段 = 原语.slice(原语.indexOf("document.addEventListener('pointerdown'"), 原语.indexOf("window.addEventListener('scroll'"));
  assert.ok(/事件\.preventDefault\(\)/.test(遮罩段), '浮层遮罩 pointerdown 同样要先 preventDefault');
  assert.ok(/关浮层\(点在遮罩\)/.test(遮罩段), '点遮罩要关掉浮层');
  assert.ok(/触发器\.focus\(\)/.test(原语), '遮罩关掉后焦点要回到触发器');
  assert.ok(源码.includes('外部触发器: 引用.区号'), '区号浮层的触发器就是区号钮，遮罩关闭后焦点回区号钮');
});

test('ESC_认证页只关浮层_不关认证卡', () => {
  const 源码 = 读('client/ui/认证卡片.ts');
  const 段 = 源码.slice(源码.indexOf("document.addEventListener('keydown', event => {"), 源码.indexOf('return {', 源码.indexOf("document.addEventListener('keydown', event => {")));
  assert.ok(段.includes("event.key !== 'Escape'"), 'ESC 处理必须仍在');
  assert.ok(段.includes('关条款()') && 段.includes('关人机()') && 段.includes('关闭浮层()'));
  assert.ok(!段.includes('选项.关闭()'), 'ESC 不许再把整张认证卡关掉');
});

test('认证层隐藏_一次性加 hidden 并取消层内所有动画', () => {
  const 已加 = new Set<string>();
  const 取消: string[] = [];
  const 屏 = {
    classList: { add: (名: string) => { 已加.add(名); } },
    getAnimations: () => [
      { cancel: () => 取消.push('进场') },
      { cancel: () => 取消.push('扫光') }
    ]
  } as unknown as HTMLElement;
  卡片.抹去认证层(屏);
  assert.ok(已加.has('hidden'), '认证层必须立刻 display:none');
  assert.deepEqual(取消, ['进场', '扫光'], '层内动画必须全部 cancel，不留跑帧');
  卡片.抹去认证层(null);
  const 账号源码 = 读('client/ui/账号界面.ts');
  assert.ok(账号源码.includes('抹去认证层(元素<HTMLElement>(\'auth-screen\'))'));
  const 进入游戏段 = 账号源码.slice(账号源码.indexOf('function 进入游戏'), 账号源码.indexOf('function 恢复会话'));
  assert.ok(进入游戏段.includes('设置认证可见(false)'), '登录成功必须走确定性隐藏');
  assert.ok(!进入游戏段.includes("元素('auth-screen')"), '登录成功不许再直接改认证层 classList');
});

test('视口高度_单一变量_键盘展开取可视高_坏输入不静默通过', () => {
  assert.equal(视口.计算视口高(900, 900), 900);
  assert.equal(视口.计算视口高(900, 850), 900);
  assert.equal(视口.计算视口高(900, 700), 700);
  assert.equal(视口.计算视口高(900, 0), 900);
  assert.equal(视口.计算视口高(900, Number.NaN), 900);
  assert.equal(视口.计算视口高(900, 1200), 900);
  assert.equal(视口.计算视口高(0, 500), 0);
  assert.equal(视口.计算视口高(-1, 500), 0);
  assert.equal(视口.计算视口高(Number.NaN, 500), 0);
  const 样式 = 读('client/ui/认证卡片.css');
  assert.ok(/#auth-screen \{[\s\S]*?height: var\(--认证-视口高\);/.test(样式));
  assert.ok(/\.rz-带 \{[\s\S]*?flex: 1;[\s\S]*?min-height: 0;[\s\S]*?overflow-y: auto;/.test(样式));
  assert.ok(读('client/ui/认证令牌.css').includes('--认证-视口高: 100dvh;'));
  const 账号源码 = 读('client/ui/账号界面.ts');
  assert.ok(账号源码.includes('安装视口高度()'));
  const 视口源码 = 读('client/ui/视口高度.ts');
  assert.ok(视口源码.includes("window.visualViewport?.addEventListener('resize'"));
});

test('压缩四层_夹高与三级滚动链齐备_三档只缩间距', () => {
  const 样式 = 读('client/ui/认证卡片.css');
  assert.ok(/\.rz-wai \{[\s\S]*?grid-template-rows: minmax\(0, 1fr\);/.test(样式));
  assert.ok(/\.rz-身 \{[\s\S]*?flex: 1;[\s\S]*?min-height: 0;/.test(样式));
  assert.ok(/\.rz-卷外 \{[\s\S]*?flex: 1;[\s\S]*?min-height: 0;/.test(样式));
  assert.ok(/\.rz-卷 \{[\s\S]*?flex: 1;[\s\S]*?min-height: 0;[\s\S]*?overflow-y: auto;/.test(样式));
  assert.ok(/\.rz-头 \{[\s\S]*?flex: none;/.test(样式));
  assert.ok(/\.rz-签 \{[\s\S]*?flex: none;/.test(样式));
  assert.ok(!样式.includes('.rz-脚'), '固定页脚样式必须删干净');
  assert.ok(样式.includes('@media (max-width: 767px)'));
  assert.ok(样式.includes('@media (max-width: 380px)'));
  assert.ok(!样式.includes('@media (max-width: 420px)'), '母本没有 420 档');
  assert.ok(!样式.includes('@media (max-width: 460px)'));
  const 五二零 = 样式.slice(样式.indexOf('@media (max-height: 520px)'), 样式.indexOf('@media (max-width: 767px)'));
  assert.ok(!五二零.includes('font-size'), '矮屏只缩间距，字号必须不变');
  assert.ok(!五二零.includes('.rz-副'), '矮屏不许靠隐藏副标题偷高度');
});

test('出生日期选择器_缺字段或类型错必须抛错', () => {
  assert.throws(() => 日期组件.挂载出生日期选择器(null as unknown as Parameters<typeof 日期组件.挂载出生日期选择器>[0]), /出生日期选择器/);
  assert.throws(() => 日期组件.挂载出生日期选择器({} as unknown as Parameters<typeof 日期组件.挂载出生日期选择器>[0]), /出生日期选择器/);
  const 假 = () => ({ addEventListener() {}, setAttribute() {}, classList: { toggle() {} } });
  assert.throws(() => 日期组件.挂载出生日期选择器({ 段: {}, 组: 假(), 日历钮: 假() } as unknown as Parameters<typeof 日期组件.挂载出生日期选择器>[0]), /出生日期选择器/);
  const 错值输入 = { addEventListener() {}, value: 0, classList: { toggle() {} } };
  assert.throws(() => 日期组件.挂载出生日期选择器({ 段: { 年: 错值输入, 月: 错值输入, 日: 错值输入 }, 组: 假(), 日历钮: 假(), 编号前缀: 'x' } as unknown as Parameters<typeof 日期组件.挂载出生日期选择器>[0]), /出生日期选择器/);
  const 输入 = () => ({ addEventListener() {}, value: '', classList: { toggle() {} }, setAttribute() {}, closest: () => ({ classList: { toggle() {} } }), focus() {}, select() {}, contains: () => false, querySelectorAll: () => [], selectionStart: 0, selectionEnd: 0 });
  assert.throws(() => 日期组件.挂载出生日期选择器({ 段: { 年: 输入(), 月: 输入(), 日: 输入() }, 组: { addEventListener() {}, closest: () => ({ classList: { toggle() {} } }) }, 日历钮: 假(), 编号前缀: 'x', 变更: 1 } as unknown as Parameters<typeof 日期组件.挂载出生日期选择器>[0]), /出生日期选择器/);
});

test('自绘滚动条_溢出才显示_缺元素必须报错', () => {
  assert.throws(() => 滚动条.挂载认证滚动条({} as unknown as Parameters<typeof 滚动条.挂载认证滚动条>[0]), /认证滚动条/);
  const 假 = { addEventListener() {} };
  assert.throws(() => 滚动条.挂载认证滚动条({ 滚动区: 假, 装饰: 假, 轨道: 假, 滑块: null, 上箭: 假, 下箭: 假 } as unknown as Parameters<typeof 滚动条.挂载认证滚动条>[0]), /认证滚动条/);
  const 源码 = 读('client/ui/认证滚动条.ts');
  for (const 词 of ['scrollHeight', 'clientHeight', 'ResizeObserver', 'pointerdown', 'setPointerCapture', 'requestAnimationFrame']) assert.ok(源码.includes(词), `滚动条缺少 ${词}`);
  const 页面 = 读('index.html');
  for (const 编号 of ['rz-scroll-deco', 'rz-scroll-track', 'rz-scroll-thumb', 'rz-scroll-up', 'rz-scroll-down']) assert.ok(页面.includes(`id="${编号}"`), `缺少滚动条节点 ${编号}`);
  const 样式 = 读('client/ui/认证卡片.css');
  assert.ok(/\.rz-滚 \{/.test(样式));
  assert.ok(/\.rz-滚轨 \{/.test(样式));
  assert.ok(/\.rz-滚块 \{/.test(样式));
  assert.ok(/\.rz-滚箭 \{/.test(样式));
});

test('登录飞卡_定格层去掉 id 且最终清理', () => {
  const 源码 = 读('client/ui/认证飞卡.ts');
  assert.ok(源码.includes('cloneNode(true)'));
  assert.ok(源码.includes("层.removeAttribute('id')"));
  assert.ok(源码.includes("子.removeAttribute('id')"));
  assert.ok(源码.includes("层.setAttribute('inert'"));
  assert.ok(源码.includes("querySelector('.rz-滚')?.remove()"));
  assert.ok(源码.includes('清理定格层'));
  const 样式 = 读('client/ui/认证卡片.css');
  assert.ok(/\.rz-定格 \{[\s\S]*?position: fixed;/.test(样式));
  assert.ok(/\.rz-定格 \{[\s\S]*?z-index: 110;/.test(样式));
  const 认证源码 = 读('client/ui/认证卡片.ts');
  assert.ok(认证源码.includes('async function 成功收场'));
  assert.ok(认证源码.includes('克隆定格层(卡)'));
  assert.ok(认证源码.includes('飞行定格层(层'));
  assert.ok(认证源码.includes('清理定格层(层)'));
  assert.equal((认证源码.match(/await 成功收场\(\)/g) ?? []).length, 3, '登录与两种注册成功都要走飞卡');
});

test('登录入口_封面按视口取轻量图且负向判据齐备', () => {
  const 页面 = 读('index.html');
  assert.ok(页面.includes('<picture class="entry-picture"'));
  assert.ok(页面.includes('type="image/webp"'));
  assert.ok(页面.includes('href="./images/login-cover-1376.webp" as="image" type="image/webp"'));
  assert.ok(页面.includes('imagesrcset="./images/login-cover-688.webp 688w, ./images/login-cover-1376.webp 1376w"'));
  assert.ok(页面.includes('src="./images/login-cover.jpg"'));
  assert.ok(页面.includes('decoding="async"'));
  assert.ok(读('client/ui/入口.css').includes('.entry-picture { display: contents; }'));
  for (const [文件名, 下限, 上限] of [['login-cover-1376.webp', 1, 300 * 1024], ['login-cover-688.webp', 1, 100 * 1024]] as const) {
    assert.ok(existsSync(`public/images/${文件名}`), `缺少 ${文件名}`);
    const 体积 = readFileSync(`public/images/${文件名}`).length;
    assert.ok(体积 >= 下限 && 体积 <= 上限, `${文件名} 体积 ${体积} 不在 ${下限}..${上限}`);
  }
  assert.ok(readFileSync('public/images/login-cover.jpg').length > 0, 'JPEG 兜底不许被删空');
});

test('登录入口_空闲预热认证层且不留下重复 id', () => {
  const 源码 = 读('client/ui/账号界面.ts');
  assert.ok(源码.includes('function 预热认证层'));
  assert.ok(源码.includes('if (已认证) return;'), '已进入游戏后不许再预热，避免加载中抢一帧');
  assert.ok(源码.includes("原.removeAttribute('id')"), '预热期间必须让出 id');
  assert.ok(源码.includes("克隆.id = 'auth-screen'"), '克隆要拿到 id 才会套上认证样式');
  assert.ok(源码.includes("克隆.style.visibility = 'hidden'"), '预热层不许可见');
  assert.ok(源码.includes('void 克隆.offsetHeight'));
  assert.ok(源码.includes('void 克隆.offsetWidth'));
  assert.ok(源码.includes('克隆.remove()'), '预热完必须移除克隆');
  assert.ok(源码.includes("原.id = 'auth-screen'"), '原节点 id 必须还原');
  assert.ok(源码.includes('安排预热认证层()'));
  assert.ok(源码.includes('requestIdleCallback'), '预热要放到空闲时段，不抢首屏');
  assert.ok(!源码.slice(源码.indexOf('function 预热认证层'), 源码.indexOf('function 安排预热认证层')).includes('getElementById'), '预热不许在 id 让出期间查 DOM');
});
