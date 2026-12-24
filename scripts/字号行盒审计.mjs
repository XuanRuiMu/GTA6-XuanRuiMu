import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const 跳过目录 = new Set(['node_modules', 'dist', '.git', 'docs', 'data', 'scripts', 'server', 'tests', '临时文件', '临时文件室内勘察', '临时文件室内巡查', 'Leonida']);
const 样式文件后缀 = /\.(css|html|ts|js|vue)$/;

export const 定高白名单 = [
  { 选择器: '.visually-hidden', 理由: '无障碍藏字块，1px 定高配 overflow:hidden 是设计本身' }
];

const 在白名单 = 选择器 => 定高白名单.some(项 => 项.选择器 === 选择器);

export function 收集样式文件(根) {
  const 结果 = [];
  const 走 = 目录 => {
    let 项 = [];
    try { 项 = readdirSync(目录); } catch { return; }
    for (const 名 of 项) {
      if (跳过目录.has(名)) continue;
      const 全 = join(目录, 名);
      let 态;
      try { 态 = statSync(全); } catch { continue; }
      if (态.isDirectory()) 走(全);
      else if (样式文件后缀.test(名)) 结果.push(全);
    }
  };
  走(join(根, 'client'));
  try { if (statSync(join(根, 'index.html')).isFile()) 结果.push(join(根, 'index.html')); } catch { void 0; }
  return 结果.sort();
}

function 行号器(文本, 基行) {
  const 起点 = [0];
  for (let i = 0; i < 文本.length; i += 1) if (文本[i] === '\n') 起点.push(i + 1);
  return 偏移 => {
    let 低 = 0;
    let 高 = 起点.length - 1;
    while (低 < 高) {
      const 中 = Math.ceil((低 + 高) / 2);
      if (起点[中] <= 偏移) 低 = 中;
      else 高 = 中 - 1;
    }
    return 基行 + 低;
  };
}

function 去注释(文本) {
  let 结果 = '';
  let i = 0;
  while (i < 文本.length) {
    if (文本[i] === '/' && 文本[i + 1] === '*') {
      const 到 = 文本.indexOf('*/', i + 2);
      const 止 = 到 < 0 ? 文本.length : 到 + 2;
      结果 += 文本.slice(i, 止).replace(/[^\n]/g, ' ');
      i = 止;
      continue;
    }
    结果 += 文本[i];
    i += 1;
  }
  return 结果;
}

function 取样式片段(文件, 原文) {
  if (!文件.endsWith('.html') && !文件.endsWith('.vue')) return [{ 文本: 原文, 基行: 1 }];
  const 片段 = [];
  const 正则 = /<style[^>]*>([\s\S]*?)<\/style>/g;
  let 匹;
  while ((匹 = 正则.exec(原文))) {
    const 开 = 原文.indexOf('>', 匹.index) + 1;
    片段.push({ 文本: 匹[1], 基行: 行号器(原文, 1)(开) });
  }
  return 片段;
}

function 切声明(体) {
  const 声明 = [];
  let 起 = 0;
  let 圆 = 0;
  let 引号 = '';
  for (let i = 0; i < 体.length; i += 1) {
    const 字 = 体[i];
    if (引号) {
      if (字 === 引号) 引号 = '';
      continue;
    }
    if (字 === '"' || 字 === "'") { 引号 = 字; continue; }
    if (字 === '(') 圆 += 1;
    else if (字 === ')') 圆 = Math.max(0, 圆 - 1);
    else if (字 === ';' && 圆 === 0) {
      声明.push(体.slice(起, i));
      起 = i + 1;
    }
  }
  声明.push(体.slice(起));
  const 结果 = [];
  for (const 段 of 声明) {
    const 冒号 = 段.indexOf(':');
    if (冒号 < 0) continue;
    const 名 = 段.slice(0, 冒号).trim();
    const 值 = 段.slice(冒号 + 1).trim();
    if (名 && 值) 结果.push({ 名, 值 });
  }
  return 结果;
}

function 解析块(文本, 行号, 文件) {
  const 块 = [];
  const 栈 = [];
  let 段起 = 0;
  let 引号 = '';
  for (let i = 0; i < 文本.length; i += 1) {
    const 字 = 文本[i];
    if (引号) {
      if (字 === 引号) 引号 = '';
      continue;
    }
    if (字 === '"' || 字 === "'") { 引号 = 字; continue; }
    if (字 === '{') {
      const 前导起 = 段起;
      const 原前导 = 文本.slice(前导起, i);
      const 缩进 = 原前导.length - 原前导.trimStart().length;
      栈.push({ 前导: 原前导.replace(/\s+/g, ' ').trim(), 起: i + 1, 行: 行号(前导起 + 缩进) });
      段起 = i + 1;
      continue;
    }
    if (字 === '}') {
      const 层 = 栈.pop();
      段起 = i + 1;
      if (!层) continue;
      const 选择器 = 层.前导;
      if (!选择器 || 选择器.startsWith('@') || /^(\d+%|from|to)$/i.test(选择器)) continue;
      const 声明 = 切声明(文本.slice(层.起, i));
      if (!声明.length) continue;
      块.push({ 文件, 选择器, 声明, 行: 层.行 });
    }
  }
  return 块;
}

function 取值(声明, 名) {
  const 命中 = 声明.filter(项 => 项.名 === 名);
  return 命中.length ? 命中[命中.length - 1].值 : null;
}

const 字体前置关键字 = /^(?:(?:normal|italic|oblique|small-caps|bold|bolder|lighter|[1-9]00)\s+)+/;

function 取下个记号(文本) {
  if (文本.startsWith('var(')) {
    let 深 = 0;
    for (let i = 0; i < 文本.length; i += 1) {
      if (文本[i] === '(') 深 += 1;
      else if (文本[i] === ')') {
        深 -= 1;
        if (深 === 0) return { 记号: 文本.slice(0, i + 1), 余下: 文本.slice(i + 1) };
      }
    }
    return null;
  }
  const 匹 = /^[^\s/,]+/.exec(文本);
  if (!匹) return null;
  return { 记号: 匹[0], 余下: 文本.slice(匹[0].length) };
}

export function 解字体简写(值) {
  const 净 = 值.trim().replace(字体前置关键字, '');
  const 首 = 取下个记号(净);
  if (!首 || !/^(var\(|[\d.]+(?:px|rem|em|%))/i.test(首.记号)) return null;
  const 斜杠 = /^\s*\/\s*([^\s,]+)/.exec(首.余下);
  return { 字号: 首.记号, 行高: 斜杠 ? 斜杠[1] : null };
}

function 展开变量(值, 令牌, 深 = 0) {
  if (深 > 8 || !值.includes('var(')) return 值;
  let 结果 = 值;
  for (let 次 = 0; 次 < 20 && 结果.includes('var('); 次 += 1) {
    const 匹 = /var\(\s*(--[^,\s)]+)\s*(?:,\s*([^()]*))?\)/.exec(结果);
    if (!匹) break;
    const 替 = 令牌.has(匹[1]) ? 令牌.get(匹[1]) : 匹[2];
    if (替 === undefined) break;
    结果 = 结果.replace(匹[0], 展开变量(替.trim(), 令牌, 深 + 1));
  }
  return 结果;
}

const 取值毫 = 值 => {
  const 匹 = /^(-?\d*\.?\d+)px$/.exec(值.trim());
  return 匹 ? Number(匹[1]) : null;
};
const 取比值 = 值 => {
  const 匹 = /^(-?\d*\.?\d+)$/.exec(值.trim());
  return 匹 ? Number(匹[1]) : null;
};
const 是关键字 = 值 => /^(normal|inherit|initial|unset|revert|revert-layer|none)$/i.test(值.trim());

const 是样式块 = (块, 严格) => {
  if (!严格) return true;
  if (!块.选择器 || /['"=(){}<>]|=>|\breturn\b|\bconst\b|\blet\b/.test(块.选择器)) return false;
  const 名集 = 块.声明.map(声 => 声.名);
  if (!名集.every(名 => /^(--)?[a-z][a-z0-9-]*$/.test(名))) return false;
  return 名集.some(名 => 名.includes('-'));
};

function 分析块(块, 令牌) {
  const 违例 = [];
  let 定高记录 = null;
  let 有行高 = false;
  const 字号原 = 取值(块.声明, 'font-size');
  const 简写 = 取值(块.声明, 'font');
  const 简写解 = 简写 ? 解字体简写(简写) : null;
  const 显式行高 = 取值(块.声明, 'line-height');
  const 行高原 = 显式行高 ?? (简写解 ? 简写解.行高 : null);
  const 字号最终原 = 字号原 ?? (简写解 ? 简写解.字号 : null);
  const 高 = 取值(块.声明, 'height');
  const 最大高 = 取值(块.声明, 'max-height');
  const 溢出 = 取值(块.声明, 'overflow') ?? 取值(块.声明, 'overflow-y') ?? '';

  if (行高原) {
    有行高 = true;
    const 行高 = 展开变量(行高原, 令牌).trim();
    const 字号 = 字号最终原 === null ? null : 展开变量(字号最终原, 令牌).trim();
    const 行高毫 = 取值毫(行高);
    const 行高比 = 取比值(行高);
    const 字号毫 = 字号 === null ? null : 取值毫(字号);
    const 记录 = { 文件: 块.文件, 行: 块.行, 选择器: 块.选择器, 行高原值: 行高原, 行高, 行高来源: 显式行高 ? '声明' : '简写', 字号原值: 字号最终原, 字号, 字号毫, 行高毫 };
    if (行高毫 !== null) {
      if (字号毫 === null) {
        违例.push({ ...记录, 类: '甲', 说明: `行高 ${行高} 是绝对值，字号${字号最终原 === null ? '靠继承' : `来自 ${字号最终原}（解析为 ${字号}）`}` });
      } else if (行高毫 < 字号毫) {
        违例.push({ ...记录, 类: '丙', 说明: `行盒 ${行高毫}px 小于字号 ${字号毫}px，换行必裁` });
      } else {
        违例.push({ ...记录, 类: '乙', 说明: `行盒 ${行高毫}px 与字号 ${字号毫}px 同为绝对值，字号一改行盒不跟随` });
      }
    } else if (行高比 !== null && 行高比 < 1) {
      违例.push({ ...记录, 类: '丙', 说明: `行高比值 ${行高比} 小于 1` });
    } else if (行高比 === null && !是关键字(行高)) {
      违例.push({ ...记录, 类: '甲', 说明: `行高 ${行高} 不是无单位比例` });
    }
  }

  const 定高 = 取值毫(高 ?? '');
  const 定最大 = 取值毫(最大高 ?? '');
  const 是文字盒 = Boolean(字号最终原 || 行高原 || 取值(块.声明, 'white-space'));
  if ((定高 !== null || 定最大 !== null) && /hidden|clip/.test(溢出) && 是文字盒 && !在白名单(块.选择器)) {
    定高记录 = { 文件: 块.文件, 行: 块.行, 选择器: 块.选择器, 高: 定高 ?? 定最大, 高属性: 定高 !== null ? 'height' : 'max-height', 字号: 字号最终原 === null ? null : 展开变量(字号最终原, 令牌).trim(), 溢出: 溢出.trim() };
    违例.push({ ...定高记录, 类: '丁', 说明: `定高 ${定高记录.高属性} ${定高记录.高}px 配 ${定高记录.溢出}，盒内文字换行即被裁` });
  }

  return { 违例, 定高记录, 有行高, 行高来源: 行高原 ? (显式行高 ? '声明' : '简写') : null };
}

export function 扫描样式文本(文本, 文件 = '（内存样式）', 基行 = 1) {
  const 令牌 = new Map();
  const 净文本 = 去注释(文本);
  const 块集 = 解析块(净文本, 行号器(净文本, 基行), 文件);
  for (const 块 of 块集) for (const 声 of 块.声明) if (声.名.startsWith('--')) 令牌.set(声.名, 声.值);
  const 违例 = [];
  const 定高块 = [];
  for (const 块 of 块集) {
    const 分析 = 分析块(块, 令牌);
    违例.push(...分析.违例);
    if (分析.定高记录) 定高块.push(分析.定高记录);
  }
  return { 规则数: 块集.length, 违例, 定高块 };
}

export function 扫描字号行盒({ 根 = process.cwd(), 文件集 = null } = {}) {
  const 文件列表 = 文件集 ?? 收集样式文件(根);
  const 令牌 = new Map();
  const 块集 = [];
  const 统计 = { css文件: 0, html样式块: 0, vue样式块: 0, 脚本文件: 0 };
  for (const 文件 of 文件列表) {
    const 原文 = readFileSync(文件, 'utf8');
    const 严格 = /\.[tj]s$/.test(文件);
    if (文件.endsWith('.css')) 统计.css文件 += 1;
    if (严格) 统计.脚本文件 += 1;
    for (const 片段 of 取样式片段(文件, 原文)) {
      const 文本 = 去注释(片段.文本);
      const 行号 = 行号器(文本, 片段.基行);
      const 相对 = relative(根, 文件).split('\\').join('/');
      if (文件.endsWith('.html')) 统计.html样式块 += 1;
      if (文件.endsWith('.vue')) 统计.vue样式块 += 1;
      for (const 一个 of 解析块(文本, 行号, 相对)) {
        if (!是样式块(一个, 严格)) continue;
        块集.push(一个);
      }
    }
  }

  for (const 块 of 块集) for (const 声 of 块.声明) if (声.名.startsWith('--')) 令牌.set(声.名, 声.值);

  const 违例 = [];
  const 定高块 = [];
  let 含行高 = 0;
  const 来源表 = { 声明: 0, 简写: 0 };
  for (const 块 of 块集) {
    const 分析 = 分析块(块, 令牌);
    if (分析.有行高) 含行高 += 1;
    if (分析.行高来源) 来源表[分析.行高来源] += 1;
    违例.push(...分析.违例);
    if (分析.定高记录) 定高块.push(分析.定高记录);
  }

  return { 统计: { ...统计, 规则数: 块集.length, 含行高, 行高来源: 来源表, 定高容器: 定高块.length, 令牌: 令牌.size }, 违例, 定高块 };
}

export function 违例清单(结果) {
  const 类名 = { 甲: '绝对值行盒·字号不同源', 乙: '绝对值行盒·字号同为绝对值', 丙: '行盒小于字号', 丁: '定高容器裁换行文字' };
  return 结果.违例.map(项 => `${项.文件}:${项.行}\t[${项.类} ${类名[项.类]}] ${项.选择器} — ${项.说明}`);
}

const 是被直接运行 = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (是被直接运行) {
  const 结果 = 扫描字号行盒({ 根: process.cwd() });
  const 清单 = 违例清单(结果);
  console.log(`CSS 文件 ${结果.统计.css文件} 个，index.html 样式块 ${结果.统计.html样式块} 段，Vue 样式块 ${结果.统计.vue样式块} 段，脚本文件 ${结果.统计.脚本文件} 个`);
  console.log(`规则 ${结果.统计.规则数} 条，带行高 ${结果.统计.含行高} 条（显式 ${结果.统计.行高来源.声明} / 简写 ${结果.统计.行高来源.简写}），令牌 ${结果.统计.令牌} 个，违例 ${结果.违例.length} 条，定高文字容器 ${结果.统计.定高容器} 条`);
  for (const 行 of 清单) console.log(行);
  process.exit(清单.length ? 1 : 0);
}
