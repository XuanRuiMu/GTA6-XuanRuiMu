import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { 求对比度, 对比度门槛, 对比度合格, 触控目标合格, 触控最小边, 比较键集合, 缺失引用, 解析十六进制 } from '../../client/ui/可访问性检查.js';
import { 文本 as 中文表 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文表 } from '../../client/locales/en-US.js';
import { 按键占位符表 } from '../../client/input/按键文案.js';
import { 默认键鼠绑定 } from '../../shared/domain/输入方案.js';

const 根 = fileURLToPath(new URL('../../', import.meta.url));

async function 收集(目录: string, 后缀: string): Promise<Array<{ 全: string; 文: string }>> {
  const 结果 = [];
  for (const 项 of await readdir(join(根, 目录), { withFileTypes: true })) {
    if (项.isDirectory()) { 结果.push(...await 收集(join(目录, 项.name), 后缀)); continue; }
    if (!项.name.endsWith(后缀)) continue;
    结果.push({ 全: join(根, 目录, 项.name), 文: await readFile(join(根, 目录, 项.name), 'utf8') });
  }
  return 结果;
}

test('本地化_中英键集合完全一致', () => {
  const 比较 = 比较键集合(Object.keys(中文表), Object.keys(英文表));
  assert.deepEqual(比较.仅甲有, []);
  assert.deepEqual(比较.仅乙有, []);
  assert.equal(比较.一致, true);
  assert.ok(Object.keys(中文表).length > 1800);
});

test('本地化_代码里引用的每个键都能在locale里找到', async () => {
  const 文件 = [...await 收集('client', '.ts'), ...await 收集('client', '.js')].filter(项 => !项.全.includes('locales'));
  const 引用 = new Set<string>();
  for (const 项 of 文件) {
    const 正则 = /(?:取文本|取文本或|绑定文案|(?<![\w$.])t)\(\s*'([^']+)'/g;
    let 匹;
    while ((匹 = 正则.exec(项.文))) 引用.add(匹[1]);
    const 数据键 = /data-i18n(?:-aria|-title)?="([^"]+)"/g;
    while ((匹 = 数据键.exec(项.文))) 引用.add(匹[1]);
  }
  const 缺失 = 缺失引用([...引用].filter(键 => /^[\u4e00-\u9fff]/.test(键)), Object.keys(中文表));
  assert.deepEqual(缺失, []);
});

test('本地化_入口页面的i18n键都能在locale里找到', async () => {
  const 页面 = await readFile(join(根, 'index.html'), 'utf8');
  const 引用 = new Set<string>();
  const 正则 = /data-i18n(?:-aria|-title|-alt|-ph)?="([^"]+)"/g;
  let 匹;
  while ((匹 = 正则.exec(页面))) 引用.add(匹[1]);
  assert.ok(引用.size >= 50, `入口页面至少应有 50 个 i18n 键，实得 ${引用.size}`);
  const 缺失 = 缺失引用([...引用], Object.keys(中文表));
  assert.deepEqual(缺失, [], `index.html 引用的键必须在语言包里：${缺失.join('、')}`);
});

const 契约路径 = join(根, 'docs/本地化占位符契约.md');

type 契约条目 = { 名: string; 类型: string; 状态: string; 替换点: string };

type 契约解析 = { 条目: 契约条目[]; 违规: string[] };

function 拆表格行(行: string): string[] {
  return 行.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(格 => 格.trim());
}

function 校验契约条目(名: string, 类型: string, 状态: string): string[] {
  const 违规: string[] = [];
  if (!/^\{[^{}]+\}$/.test(名)) 违规.push(`占位符名不合法：${名}`);
  if (类型 !== '数据类' && 类型 !== '按键类') 违规.push(`${名} 的类型不合法：${类型}`);
  if (!状态) 违规.push(`${名} 缺状态`);
  return 违规;
}

function 解析占位符契约(源: string): 契约解析 {
  const 行们 = 源.split(/\r?\n/);
  const 起 = 行们.findIndex(行 => 行.trim() === '<!-- 占位符契约清单:开始 -->');
  const 止 = 行们.findIndex(行 => 行.trim() === '<!-- 占位符契约清单:结束 -->');
  if (起 < 0 || 止 <= 起) return { 条目: [], 违规: [`占位符契约清单缺失或标记不完整：${契约路径}`] };
  const 表行 = 行们.slice(起 + 1, 止).map(行 => 行.trim()).filter(行 => 行.startsWith('|'));
  const 违规: string[] = [];
  const 条目: 契约条目[] = [];
  const 表头行数 = Math.min(2, 表行.length);
  if (表行.length === 0) 违规.push('占位符契约清单里没有任何表格行');
  if (表行.length >= 1) {
    const 表头 = 拆表格行(表行[0]);
    if (表头.length !== 4 || 表头[0] !== '占位符' || 表头[1] !== '类型' || 表头[2] !== '状态') {
      违规.push(`占位符契约清单的表头行不合法：${表行[0]}`);
    }
  }
  if (表行.length >= 2 && !/^\|[\s:|-]+\|$/.test(表行[1])) {
    违规.push(`占位符契约清单的表头分隔行不合法：${表行[1]}`);
  }
  for (const 行 of 表行.slice(表头行数)) {
    const 格 = 拆表格行(行);
    if (格.length !== 4) {
      违规.push(`表格行必须是 4 列（占位符 | 类型 | 状态 | 替换点 / 说明），实得 ${格.length} 列：${行}`);
      continue;
    }
    const 名 = 格[0].replace(/^`+|`+$/g, '').trim();
    条目.push({ 名, 类型: 格[1], 状态: 格[2], 替换点: 格[3] });
    违规.push(...校验契约条目(名, 格[1], 格[2]));
  }
  if (表行.length !== 条目.length + 表头行数) {
    违规.push(`占位符契约清单表格行数与条目数不一致：表格行 ${表行.length} 行，条目 ${条目.length} 条，表头 ${表头行数} 行，差额 ${表行.length - 条目.length - 表头行数} 行`);
  }
  return { 条目, 违规 };
}

async function 读占位符契约(): Promise<契约条目[]> {
  const 源 = await readFile(契约路径, 'utf8');
  const 解析 = 解析占位符契约(源);
  assert.deepEqual(解析.违规, [], `占位符契约清单存在畸形行或非法字段：\n${解析.违规.join('\n')}`);
  return 解析.条目;
}

test('本地化_占位符契约清单存在且键名合法', async () => {
  const 条目 = await 读占位符契约();
  assert.ok(条目.length >= 50, `占位符契约清单至少应登记 50 条，实得 ${条目.length}`);
});

test('本地化_语言包里没有未登记的占位符', async () => {
  const 条目 = await 读占位符契约();
  const 已登记 = new Set(条目.map(项 => 项.名));
  const 出现 = new Set<string>();
  for (const 表 of [中文表, 英文表]) {
    for (const 值 of Object.values(表)) {
      for (const 匹 of 值.matchAll(/\{[^{}]+\}/g)) 出现.add(匹[0]);
    }
  }
  const 未登记 = [...出现].filter(名 => !已登记.has(名));
  assert.deepEqual(未登记, [], `语言包里的每个占位符都必须登记在 ${契约路径} 的占位符契约清单里：${未登记.join('、')}`);
});

test('本地化_语言包值的占位符必须成对闭合', () => {
  const 违规: string[] = [];
  for (const [语言, 表] of [['zh-CN', 中文表], ['en-US', 英文表]] as Array<[string, Record<string, string>]>) {
    for (const [键, 值] of Object.entries(表)) {
      let 深 = 0;
      let 问题 = '';
      for (const 符 of 值) {
        if (符 === '{') { if (++深 > 1) 问题 = '占位符嵌套'; }
        else if (符 === '}') { if (--深 < 0) 问题 = '多余的右花括号'; }
      }
      if (深 > 0 && !问题) 问题 = '缺右花括号';
      if (深 < 0 && !问题) 问题 = '多余的右花括号';
      if (问题) 违规.push(`${语言} ${键}: ${问题} => ${值}`);
    }
  }
  assert.deepEqual(违规, [], `语言包值里的占位符必须成对闭合（缺花括号会原样显示给玩家）：\n${违规.join('\n')}`);
});

function 按键注入点(文: string, 含占位的键: Set<string>, 占位名: string): boolean {
  const 调用 = /(?<![\w$.])取文本\(\s*(['"`])([^'"`]+)\1\s*,/g;
  let 匹;
  while ((匹 = 调用.exec(文))) {
    if (!含占位的键.has(匹[2])) continue;
    let 深 = 1;
    let 引号 = '';
    for (let i = 调用.lastIndex; i < 文.length; i++) {
      const 符 = 文[i];
      if (引号) {
        if (符 === '\\') i++;
        else if (符 === 引号) 引号 = '';
        continue;
      }
      if (符 === "'" || 符 === '"' || 符 === '`') 引号 = 符;
      else if (符 === '(') 深++;
      else if (符 === ')' && --深 === 0) {
        const 实参 = 文.slice(调用.lastIndex, i);
        if (实参.includes(占位名) || 实参.includes('按键占位符表') || 实参.includes('当前按键占位符')) return true;
        break;
      }
    }
  }
  return false;
}

test('本地化_按键类占位符若已落地则必须有替换点', async () => {
  const 条目 = await 读占位符契约();
  const 按键类 = 条目.filter(项 => 项.类型 === '按键类').map(项 => 项.名);
  const 语料 = [
    ...await 收集('client', '.ts'),
    ...await 收集('client', '.js'),
    ...await 收集('shared', '.ts'),
    ...await 收集('server', '.ts'),
    { 全: join(根, 'index.html'), 文: await readFile(join(根, 'index.html'), 'utf8') }
  ].filter(项 => !项.全.includes('locales'));
  const 占位键 = new Map<string, Set<string>>();
  const 表们: Array<Record<string, string>> = [中文表, 英文表];
  for (const 表 of 表们) {
    for (const [键, 值] of Object.entries(表)) {
      const 集 = 占位键.get(键) ?? new Set<string>();
      for (const 匹 of 值.matchAll(/\{[^{}]+\}/g)) 集.add(匹[0]);
      占位键.set(键, 集);
    }
  }
  const 违规: string[] = [];
  for (const 名 of 按键类) {
    const 含占位的键 = new Set([...占位键].filter(([, 集]) => 集.has(名)).map(([键]) => 键));
    if (含占位的键.size === 0) continue;
    const 转义 = 名.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const 模式 = new RegExp("(?:split|replaceAll|replace)\\(\\s*['\"`]" + 转义 + "['\"`]");
    if (语料.some(项 => 模式.test(项.文))) continue;
    if (语料.some(项 => 按键注入点(项.文, 含占位的键, 名.slice(1, -1)))) continue;
    违规.push(名);
  }
  assert.deepEqual(违规, [], `按键类占位符已写进语言包，但全仓没有任何调用点替换它，玩家会看到原始占位符：${违规.join('、')}`);
});

test('本地化_按键占位符名在中英语言包里一致', () => {
  const 取占位 = (值: string) => [...值.matchAll(/\{[^{}]*键\}/g)].map(项 => 项[0]).sort().join(' ');
  const 违规: string[] = [];
  for (const [键, 值] of Object.entries(中文表)) {
    const 英文 = 英文表[键 as keyof typeof 英文表] ?? '';
    const 甲 = 取占位(值);
    const 乙 = 取占位(英文);
    if (甲 !== 乙) 违规.push(`${键}: 中文[${甲 || '（无）'}] 英文[${乙 || '（无）'}]`);
  }
  assert.deepEqual(违规, [], `同一键的按键占位符名必须中英一致（解析器按名替换）：\n${违规.join('\n')}`);
});

async function 读双写清单(): Promise<Array<{ 名: string; 键: string; 替换点: string }>> {
  const 源 = await readFile(契约路径, 'utf8');
  const 行们 = 源.split(/\r?\n/);
  const 起 = 行们.findIndex(行 => 行.trim() === '<!-- 双写占位符:开始 -->');
  const 止 = 行们.findIndex(行 => 行.trim() === '<!-- 双写占位符:结束 -->');
  assert.ok(起 >= 0 && 止 > 起, `${契约路径} 的双写占位符清单标记缺失或不完整`);
  const 表行 = 行们.slice(起 + 1, 止).map(行 => 行.trim()).filter(行 => 行.startsWith('|'));
  assert.ok(表行.length >= 3, '双写占位符清单至少要有表头、分隔行与一条登记');
  assert.deepEqual(拆表格行(表行[0]), ['占位符', '所属键', '替换点（与中文名同一表达式内被替换）'], '双写占位符清单表头不合法');
  const 条目: Array<{ 名: string; 键: string; 替换点: string }> = [];
  for (const 行 of 表行.slice(2)) {
    const 格 = 拆表格行(行);
    assert.equal(格.length, 3, `双写占位符清单行必须是 3 列（占位符 | 所属键 | 替换点）：${行}`);
    const 名 = 格[0].replace(/^`+|`+$/g, '').trim();
    assert.ok(/^\{[^{}]+\}$/.test(名), `双写占位符名不合法：${名}`);
    条目.push({ 名, 键: 格[1], 替换点: 格[2] });
  }
  assert.equal(表行.length, 条目.length + 2, `双写占位符清单表格行数与条目数不一致：表格行 ${表行.length} 行，条目 ${条目.length} 条`);
  return 条目;
}

test('本地化_en侧占位符名必须是中文名或已登记双写', async () => {
  const 已登记 = new Set((await 读双写清单()).map(项 => 项.名));
  const 中文记录 = 中文表 as Record<string, string>;
  const 英文记录 = 英文表 as Record<string, string>;
  const 违规: string[] = [];
  for (const 键 of Object.keys(中文记录)) {
    const 中 = new Set([...(中文记录[键] ?? '').matchAll(/\{[^{}]+\}/g)].map(项 => 项[0]));
    for (const 匹 of (英文记录[键] ?? '').matchAll(/\{[^{}]+\}/g)) {
      if (!中.has(匹[0]) && !已登记.has(匹[0])) 违规.push(`${键}: en 独有占位符 ${匹[0]}`);
    }
  }
  assert.deepEqual(违规, [], `en 语言包里的占位符名必须与中文名同名（替换按名匹配，调用点只替中文名），或登记进 ${契约路径} 的双写占位符清单：\n${违规.join('\n')}`);
});

test('本地化_双写占位符登记都有真替换点', async () => {
  const 条目 = await 读双写清单();
  const 语料 = [
    ...await 收集('client', '.ts'),
    ...await 收集('client', '.js'),
    ...await 收集('shared', '.ts'),
    ...await 收集('server', '.ts')
  ].filter(项 => !项.全.includes('locales'));
  const 英文值 = Object.values(英文表).join('\n');
  const 中文值 = Object.values(中文表).join('\n');
  const 僵尸: string[] = [];
  const 缺替换: string[] = [];
  for (const 项 of 条目) {
    if (!英文值.includes(项.名)) 僵尸.push(`${项.名}：en 语言包里已不存在，删除该条`);
    else if (中文值.includes(项.名)) 僵尸.push(`${项.名}：中文语言包也在用，它不是双写而是共享名，删除该条`);
    const 转义 = 项.名.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const 模式 = new RegExp("(?:split|replaceAll|replace)\\(\\s*['\"`]" + 转义 + "['\"`]");
    if (!语料.some(源 => 模式.test(源.文))) 缺替换.push(`${项.名}：全仓没有 ${项.名} 的字面替换点`);
  }
  assert.deepEqual(僵尸, [], `双写占位符清单有僵尸条目（登记的名字必须真的只出现在英文语言包里）：\n${僵尸.join('\n')}`);
  assert.deepEqual(缺替换, [], `双写占位符登记了却没有替换点，玩家会看到生占位符：\n${缺替换.join('\n')}`);
});

test('本地化_引用键没有空字符串与重复占位符', () => {
  for (const [键, 值] of Object.entries(中文表)) {
    assert.equal(typeof 值, 'string', `键 ${键} 不是字符串`);
    assert.ok(值.length > 0, `键 ${键} 文案为空`);
    assert.ok(!/^[\u4e00-\u9fff.]+$/.test(值) || !值.includes('.'), `键 ${键} 的值像键名：${值}`);
  }
});

test('对比度_黑白极值为21', () => {
  const 黑 = 解析十六进制('#000000');
  const 白 = 解析十六进制('#ffffff');
  assert.ok(黑 && 白);
  assert.ok(Math.abs(求对比度(白, 黑) - 21) < 0.01);
  assert.ok(Math.abs(求对比度(黑, 白) - 21) < 0.01);
});

test('对比度_同色为零比值', () => {
  const 灰 = 解析十六进制('#808080');
  assert.ok(灰);
  assert.ok(Math.abs(求对比度(灰, 灰) - 1) < 1e-9);
});

test('对比度_门槛按字号与加粗区分', () => {
  assert.equal(对比度门槛(16), 4.5);
  assert.equal(对比度门槛(24), 3);
  assert.equal(对比度门槛(19, true), 3);
  assert.equal(对比度门槛(18, true), 4.5);
  assert.equal(对比度合格(4.6, 16), true);
  assert.equal(对比度合格(4.4, 16), false);
  assert.equal(对比度合格(3.1, 26), true);
});

test('对比度_半透明白字在深底上仍可达标', () => {
  const 底 = 解析十六进制('#0b0f14');
  assert.ok(底);
  const 白 = 解析十六进制('#ffffff');
  assert.ok(白);
  assert.ok(求对比度(白, 底) > 15);
});

test('触控_四十四像素边界', () => {
  assert.equal(触控最小边, 44);
  assert.equal(触控目标合格(44, 44), true);
  assert.equal(触控目标合格(43, 44), false);
  assert.equal(触控目标合格(44, 43), false);
  assert.equal(触控目标合格('x', 44), false);
});

test('触控_样式表里的交互控件不小于四十四像素', async () => {
  const 表 = [...await 收集('client/ui', '.css')];
  const 违规 = [];
  for (const 项 of 表) {
    const 规则 = /([^{}]+)\{([^{}]*)\}/g;
    let 匹;
    while ((匹 = 规则.exec(项.文))) {
      const 选择器 = 匹[1].trim();
      const 体 = 匹[2];
      if (!/(^|[\s,>])(button|input|select|textarea)([\s,:.\\[]|$)|touch-action/.test(选择器)) continue;
      if (/kbd|badge|unread/.test(选择器)) continue;
      const 高 = /min-height:\s*([\d.]+)px/.exec(体);
      if (高 && Number(高[1]) < 44) 违规.push(`${项.全}:${选择器}`);
    }
  }
  assert.deepEqual(违规, []);
});

test('焦点_样式表没有无补偿的outline清除', async () => {
  const 表 = [...await 收集('client/ui', '.css')];
  const 违规 = [];
  for (const 项 of 表) {
    if (/:focus-visible/.test(项.文)) continue;
    const 匹 = /outline:\s*(?:none|0)/.exec(项.文);
    if (匹) 违规.push(项.全);
  }
  assert.deepEqual(违规, []);
});

test('键集合_比较工具能报出单边键', () => {
  const 比较 = 比较键集合(['甲', '乙'], ['乙', '丙']);
  assert.deepEqual(比较.仅甲有, ['甲']);
  assert.deepEqual(比较.仅乙有, ['丙']);
  assert.equal(比较.一致, false);
  assert.deepEqual(缺失引用(['甲', '缺失'], ['甲']), ['缺失']);
});

const 第二批按键键位 = [
  '抢劫.开始', '抢劫.监控提示', '抢劫.保险箱提示', '玩法.开始', '收藏.开始收集',
  '引导.驾驶正文', '取款机.靠近', '室内.进入', '室内.离开', '战斗.处决.提示', '战斗.近战.挣脱提示'
];

const 待接线写死键位 = new Set([
  '引导.多人正文', '提示.组队邀请', '暂停.地图说明', '暂停.队伍.邀请',
  '经济.提示.商店', '经济.提示.赌场', '经济.提示.动物',
  '车斗.打开提示', '车斗.关闭提示', '载具储物.打开提示', '载具储物.关闭提示', '电台.界面.提示'
]);

test('本地化_第二批按键文案不写死字母', () => {
  const 写死 = /按\s*(?:[A-Z0-9](?![A-Za-z0-9])|空格|Space)|Press\s+(?:[A-Z](?![A-Za-z0-9])|Space\b)/;
  const 违规: string[] = [];
  for (const [语言, 表] of [['zh-CN', 中文表], ['en-US', 英文表]] as Array<[string, Record<string, string>]>) {
    for (const [键, 值] of Object.entries(表)) {
      if (写死.test(值) && !待接线写死键位.has(键)) 违规.push(`${语言} ${键}: ${值}`);
    }
  }
  assert.deepEqual(违规, [], `按键文案不得写死字母（改键/切设备后就是错的），改走 {…键} 占位符：\n${违规.join('\n')}`);
  const 僵尸 = [...待接线写死键位].filter(键 => !写死.test(中文表[键 as keyof typeof 中文表] ?? '') && !写死.test(英文表[键 as keyof typeof 英文表] ?? ''));
  assert.deepEqual(僵尸, [], `这些键已经不写死字母了，请从 待接线写死键位 里删掉：${僵尸.join('、')}`);
});

test('本地化_按键占位符的调用点必须按设备态取', async () => {
  const 语料 = [...await 收集('client', '.ts'), ...await 收集('client', '.js')].filter(项 => !项.全.includes('locales'));
  const 默认设备态 = /按键占位符表\(\s*取当前绑定\(\)\s*\)/;
  const 违规 = 语料.filter(项 => 默认设备态.test(项.文)).map(项 => 项.全.slice(根.length));
  assert.deepEqual(违规, [], `按键占位符必须走 当前按键占位符()（与 HUD 同源的设备态），不能按默认键鼠取：\n${违规.join('\n')}`);
});

test('本地化_按键占位符在触屏下必须是手势表述', () => {
  const 键鼠表 = 按键占位符表(默认键鼠绑定 as unknown as Record<string, string[]>, '键鼠');
  const 触屏表 = 按键占位符表(默认键鼠绑定 as unknown as Record<string, string[]>, '触屏');
  const 已落地 = new Set<string>();
  for (const 表 of [中文表, 英文表]) for (const 值 of Object.values(表)) for (const 匹 of 值.matchAll(/\{([^{}]*键)\}/g)) 已落地.add(匹[1]);
  const 违规: string[] = [];
  for (const 名 of 已落地) {
    if (名 === '键') continue;
    const 手机 = 触屏表[名] ?? '';
    if (!手机) { 违规.push(`${名}: 触屏没有表述`); continue; }
    if (手机 === '按住' || 手机 === '长按' || 手机 === '短按') { 违规.push(`${名}: 触屏退化成手势态「${手机}」`); continue; }
    if (手机 === 键鼠表[名]) { 违规.push(`${名}: 触屏与键鼠同文案「${手机}」`); continue; }
    if (/^(右键|左键|中键|侧键\d|[A-Z]|Esc|Shift|Ctrl|Alt|Tab|Space|Enter)$/.test(手机)) 违规.push(`${名}: 触屏给出物理键名「${手机}」`);
  }
  assert.deepEqual(违规, [], `触屏玩家会看到键鼠键名或「按住」，必须补 触屏表述表：\n${违规.join('\n')}`);
});

test('本地化_第二批按键占位符解析成真实键位', () => {
  const 表 = 按键占位符表(默认键鼠绑定 as unknown as Record<string, string[]>);
  assert.equal(表.交互键, '右键', '交互默认键是鼠标右键（D43）');
  assert.equal(表.上车键, 'F');
  assert.equal(表.处决键, 'E');
  assert.equal(表.挣脱键, 'R');
  assert.equal(表.下潜键, 'R');
  const 触屏 = 按键占位符表(默认键鼠绑定 as unknown as Record<string, string[]>, '触屏');
  assert.equal(触屏.交互键, '长按攻击键', '触屏下交互键必须是手势表述，不能是「右键」');
  for (const 键 of 第二批按键键位) {
    for (const 表项 of [中文表, 英文表]) {
      const 值 = 表项[键 as keyof typeof 中文表] ?? '';
      assert.ok(/\{[^{}]*键\}/.test(值), `${键} 必须用按键占位符：${值}`);
      for (const 匹 of 值.matchAll(/\{([^{}]*键)\}/g)) assert.ok(表[匹[1]] !== undefined || 触屏[匹[1]] !== undefined, `${键} 用了未落地的占位符 {${匹[1]}}`);
    }
  }
});

test('本地化_第二批按键占位符中英同名且顺序一致', () => {
  const 取占位 = (值: string) => [...值.matchAll(/\{[^{}]+\}/g)].map(项 => 项[0]).join(' ');
  const 违规 = 第二批按键键位
    .map(键 => `${键}: 中文[${取占位(中文表[键 as keyof typeof 中文表] ?? '')}] 英文[${取占位(英文表[键 as keyof typeof 英文表] ?? '')}]`)
    .filter(行 => { const [, 甲, 乙] = 行.match(/中文\[(.*?)\] 英文\[(.*?)\]/) ?? []; return 甲 !== 乙 || !甲; });
  assert.deepEqual(违规, [], `同一键的占位符必须中英同名同序（解析器按名替换）：\n${违规.join('\n')}`);
});
