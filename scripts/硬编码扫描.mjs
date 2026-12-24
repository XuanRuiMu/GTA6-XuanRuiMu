import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

export const 允许名单路径 = 'docs/硬编码允许名单.md';
export const 默认扫描目录 = ['client', 'shared'];
export const 最少原因字数 = 4;
const 占位原因 = /^(?:同上|见上|同前|略)/;

const 中文字符 = /[\u4e00-\u9fff]/;
const 占位符 = /^\{[^}]*\}$/;
const 样式片段 = /\{[^{}]*:[^{}]*\}|@keyframes\s/;
const 文案函数 = new Set(['取文本', '取文本或', '绑定文案', '文案', '广告文案', '翻译', '键文案']);
const 取值函数 = new Set(['取值', '读值', '字段值']);
const 渲染属性 = new Set(['textContent', 'innerText', 'innerHTML', 'outerHTML', 'placeholder', 'title', 'ariaLabel', 'value']);
const 属性目标 = new Set(['title', 'aria-label', 'placeholder', 'aria-valuetext', 'alt', 'label']);
const 画布函数 = new Set(['alert', 'confirm', 'prompt', 'fillText', 'strokeText']);
const 浏览器函数 = new Set(['alert', 'confirm', 'prompt']);
const 提示函数 = new Map([
  ['派发提示', 0],
  ['世界飘字', 0],
  ['显示通知', 0],
  ['闪烁提示', 0],
  ['推送提示', 0]
]);

function 拆单元格(行) {
  const 格 = 行.split('|');
  if (行.trim().endsWith('|')) 格.pop();
  if (格.length && 格[0].trim() === '') 格.shift();
  return 格.map(项 => 项.trim());
}

function 去代码标记(值) {
  const 匹配 = 值.match(/^`([\s\S]*)`$/);
  return 匹配 ? 匹配[1].trim() : 值;
}

function 是分隔行(格) {
  return 格.length > 0 && 格.every(项 => /^:?-{2,}:?$/.test(项));
}

export function 读允许名单(根) {
  const 条目 = [];
  const 格式问题 = [];
  const 全路径 = join(根, 允许名单路径);
  if (!existsSync(全路径)) {
    格式问题.push(`允许名单不存在：${允许名单路径}`);
    return { 条目, 格式问题 };
  }
  let 在区内 = false;
  let 区内层级 = 0;
  for (const 行 of readFileSync(全路径, 'utf8').split(/\r?\n/)) {
    const 裁 = 行.trim();
    const 标题 = 裁.match(/^(#{1,6})\s+(.+)$/);
    if (标题) {
      const 层级 = 标题[1].length;
      if (在区内 && 层级 <= 区内层级) 在区内 = false;
      if (!在区内 && 标题[2].trim() === '放行条目') {
        在区内 = true;
        区内层级 = 层级;
      }
      continue;
    }
    if (!在区内 || !裁.startsWith('|')) continue;
    const 格 = 拆单元格(裁);
    if (!格.length || 格[0] === '文件' || 是分隔行(格)) continue;
    const 文件 = 去代码标记(格[0] ?? '');
    const 字面量 = 去代码标记(格[1] ?? '');
    const 原因 = 格.slice(2).join(' | ').trim();
    if (!文件 || !字面量) {
      格式问题.push(`放行条目列数不足：${裁}`);
      continue;
    }
    条目.push({ 文件, 字面量, 原因 });
  }
  return { 条目, 格式问题 };
}

export function 列出源文件(根, 目录, 出 = []) {
  const 全 = join(根, 目录);
  if (!existsSync(全)) return 出;
  for (const 项 of readdirSync(全, { withFileTypes: true })) {
    const 路径 = join(目录, 项.name);
    if (项.isDirectory()) {
      if (项.name === 'locales' || 项.name === 'node_modules' || 项.name === 'dist') continue;
      列出源文件(根, 路径, 出);
      continue;
    }
    if (!/\.(ts|js|vue)$/.test(项.name) || 项.name.endsWith('.d.ts')) continue;
    出.push(路径);
  }
  return 出;
}

function 规范路径(路径) {
  return 路径.split(sep).join('/');
}

function 字面量值(节点) {
  if (ts.isStringLiteral(节点) || ts.isNoSubstitutionTemplateLiteral(节点)) return 节点.text;
  if (节点.kind === ts.SyntaxKind.TemplateHead || 节点.kind === ts.SyntaxKind.TemplateMiddle || 节点.kind === ts.SyntaxKind.TemplateTail) {
    return 节点.text;
  }
  return null;
}

function 被包含(外层, 内层) {
  return 外层.getStart() <= 内层.getStart() && 外层.getEnd() >= 内层.getEnd();
}

function 只有键(调用, 节点) {
  const 被调 = 调用.expression;
  const 名 = ts.isIdentifier(被调) ? 被调.text : ts.isPropertyAccessExpression(被调) ? 被调.name.text : '';
  if (!文案函数.has(名) && !取值函数.has(名)) return false;
  return 调用.arguments.some(参数 => 被包含(参数, 节点));
}

function 判定(节点) {
  let 当前 = 节点.parent;
  let 层 = 0;
  let 结果 = null;
  while (当前 && 层 < 10) {
    if (ts.isCallExpression(当前)) {
      if (只有键(当前, 节点)) return null;
      const 被调 = 当前.expression;
      const 名 = ts.isIdentifier(被调) ? 被调.text : ts.isPropertyAccessExpression(被调) ? 被调.name.text : '';
      if (画布函数.has(名) && !浏览器函数.has(名)) 结果 = 结果 ?? `调用:${名}`;
      if (浏览器函数.has(名)) 结果 = 结果 ?? `调用:${名}`;
      const 提示位 = 提示函数.get(名);
      if (提示位 !== undefined) {
        const 参数 = 当前.arguments[提示位];
        if (参数 && 被包含(参数, 节点)) 结果 = 结果 ?? `调用:${名}`;
      }
      if (名 === 'setAttribute') {
        const 首 = 当前.arguments[0];
        const 二 = 当前.arguments[1];
        if (首 && 二 && ts.isStringLiteral(首) && 属性目标.has(首.text) && 被包含(二, 节点)) 结果 = 结果 ?? `属性:${首.text}`;
      }
    }
    if (ts.isBinaryExpression(当前)) {
      const 类型 = 当前.operatorToken.kind;
      if (类型 === ts.SyntaxKind.EqualsToken || 类型 === ts.SyntaxKind.PlusEqualsToken) {
        const 左 = 当前.left;
        if (ts.isPropertyAccessExpression(左) && 渲染属性.has(左.name.text)) 结果 = 结果 ?? `赋值:${左.name.text}`;
      } else if (
        类型 === ts.SyntaxKind.EqualsEqualsEqualsToken ||
        类型 === ts.SyntaxKind.ExclamationEqualsEqualsToken ||
        类型 === ts.SyntaxKind.EqualsEqualsToken ||
        类型 === ts.SyntaxKind.ExclamationEqualsToken
      ) {
        return null;
      }
    }
    if (ts.isCaseClause(当前) || ts.isLiteralTypeNode(当前) || ts.isUnionTypeNode(当前)) return null;
    当前 = 当前.parent;
    层++;
  }
  return 结果;
}

function 行号(文本, 偏移) {
  let 数 = 1;
  for (let i = 0; i < 偏移; i += 1) if (文本[i] === '\n') 数 += 1;
  return 数;
}

function 遮蔽片段(文本, 正则) {
  return 文本.replace(正则, 片段 => 片段.replace(/[^\n]/g, ' '));
}

function 扫描脚本块(全路径, 源, 相对, 基行, 种类) {
  const 语法树 = ts.createSourceFile(全路径, 源, ts.ScriptTarget.Latest, true, 种类);
  const 结果 = [];
  const 访问 = 节点 => {
    const 文本 = 字面量值(节点);
    if (文本 !== null && 中文字符.test(文本.trim()) && 文本.trim().length >= 1) {
      const 裁剪 = 文本.trim();
      if (!占位符.test(裁剪) && !样式片段.test(裁剪)) {
        const 位置 = 判定(节点);
        if (位置) {
          const { line } = 语法树.getLineAndCharacterOfPosition(节点.getStart(语法树));
          结果.push({ 文件: 相对, 行: 基行 + line, 字面量: 裁剪, 位置 });
        }
      }
    }
    ts.forEachChild(节点, 访问);
  };
  访问(语法树);
  return 结果;
}

const 静态属性跳过 = new Set(['class', 'id', 'style', 'key', 'ref']);

function 扫描模板块(模板, 相对, 基行) {
  const 遮蔽 = 遮蔽片段(遮蔽片段(模板, /<!--[\s\S]*?-->/g), /\{\{[\s\S]*?\}\}/g);
  const 结果 = [];
  const 加文本命中 = (段, 起点) => {
    if (!中文字符.test(段)) return;
    const 裁剪 = 段.trim();
    if (!裁剪) return;
    const 前导 = 段.length - 段.trimStart().length;
    结果.push({ 文件: 相对, 行: 基行 + 行号(遮蔽, 起点 + 前导) - 1, 字面量: 裁剪, 位置: '模板文本' });
  };
  const 扫描标签属性 = (标签, 标签偏移) => {
    const 名匹 = /^<\s*[A-Za-z][\w:.-]*/.exec(标签);
    if (!名匹) return;
    const 余 = 标签.slice(名匹[0].length, 标签.endsWith('/>') ? -2 : -1);
    const 属性正则 = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let 属匹;
    while ((属匹 = 属性正则.exec(余))) {
      const 名 = 属匹[1];
      const 值 = 属匹[2] ?? 属匹[3] ?? 属匹[4];
      if (值 === undefined) continue;
      if (名.startsWith(':') || 名.startsWith('@') || 名.startsWith('#') || 名.startsWith('v-') || 名.startsWith('.')) continue;
      if (名.startsWith('data-') || 静态属性跳过.has(名)) continue;
      if (!中文字符.test(值)) continue;
      const 偏移 = 标签偏移 + 名匹[0].length + 属匹.index;
      结果.push({ 文件: 相对, 行: 基行 + 行号(遮蔽, 偏移) - 1, 字面量: 值.trim(), 位置: `模板属性:${名}` });
    }
  };
  const 标签正则 = /<[^>]*>/g;
  let 游标 = 0;
  let 匹;
  while ((匹 = 标签正则.exec(遮蔽))) {
    加文本命中(遮蔽.slice(游标, 匹.index), 游标);
    if (!匹[0].startsWith('</') && !匹[0].startsWith('<!') && !匹[0].startsWith('<?')) 扫描标签属性(匹[0], 匹.index);
    游标 = 匹.index + 匹[0].length;
  }
  加文本命中(遮蔽.slice(游标), 游标);
  return 结果;
}

function 扫描Vue(全路径, 源, 相对) {
  const 结果 = [];
  const 脚本正则 = /<script\b[^>]*>([\s\S]*?)<\/script>/g;
  let 匹;
  while ((匹 = 脚本正则.exec(源))) {
    const 开 = 源.indexOf('>', 匹.index) + 1;
    结果.push(...扫描脚本块(全路径, 匹[1], 相对, 行号(源, 开), ts.ScriptKind.TS));
  }
  const 模板匹 = /<template\b[^>]*>([\s\S]*)<\/template>/.exec(源);
  if (模板匹) {
    const 开 = 源.indexOf('>', 模板匹.index) + 1;
    结果.push(...扫描模板块(模板匹[1], 相对, 行号(源, 开)));
  }
  return 结果.sort((甲, 乙) => 甲.行 - 乙.行);
}

export function 扫描文件(根, 路径) {
  const 全路径 = join(根, 路径);
  const 源 = readFileSync(全路径, 'utf8');
  const 相对 = 规范路径(relative(根, 全路径));
  if (路径.endsWith('.vue')) return 扫描Vue(全路径, 源, 相对);
  return 扫描脚本块(全路径, 源, 相对, 1, 路径.endsWith('.ts') ? ts.ScriptKind.TS : ts.ScriptKind.JS);
}

export function 审计硬编码(根, 目录列表 = 默认扫描目录) {
  const 解析 = 读允许名单(根);
  const 允许键 = new Set(解析.条目.map(项 => `${项.文件}|${项.字面量}`));
  const 文件们 = 目录列表.flatMap(目录 => 列出源文件(根, 目录));
  const 命中们 = [];
  const 命中索引 = new Map();
  for (const 路径 of 文件们) {
    for (const 项 of 扫描文件(根, 路径)) {
      命中们.push(项);
      const 键 = `${项.文件}|${项.字面量}`;
      if (!命中索引.has(键)) 命中索引.set(键, []);
      命中索引.get(键).push(项);
    }
  }
  const 未登记 = 命中们.filter(项 => !允许键.has(`${项.文件}|${项.字面量}`));
  const 过期 = [];
  for (const 项 of 解析.条目) {
    if (命中索引.has(`${项.文件}|${项.字面量}`)) continue;
    const 全路径 = join(根, 项.文件);
    if (!existsSync(全路径)) {
      过期.push({ 文件: 项.文件, 字面量: 项.字面量, 原因: 项.原因, 类别: '文件不存在', 说明: `允许名单引用的文件已不存在：${项.文件}` });
      continue;
    }
    const 还在源码里 = readFileSync(全路径, 'utf8').includes(项.字面量);
    过期.push({
      文件: 项.文件,
      字面量: 项.字面量,
      原因: 项.原因,
      类别: 还在源码里 ? '字面量已离开渲染位置' : '字面量已不在代码里',
      说明: 还在源码里 ? `字面量仍在文件中但已不落在渲染位置：${项.文件}` : `字面量已从文件中删除：${项.文件}`
    });
  }
  const 缺原因 = 解析.条目
    .filter(项 => 项.原因.length < 最少原因字数 || 占位原因.test(项.原因.trim()))
    .map(项 => ({ 文件: 项.文件, 字面量: 项.字面量, 原因: 项.原因, 说明: `放行条目必须写明原因（至少 ${最少原因字数} 字，且不得用「同上」这类占位）：${项.文件} ${JSON.stringify(项.字面量)}` }));
  return {
    允许: 解析.条目,
    源文件数: 文件们.length,
    命中们,
    未登记,
    过期,
    缺原因,
    格式问题: 解析.格式问题
  };
}

export function 问题清单(结果) {
  const 行们 = [];
  for (const 项 of 结果.格式问题) 行们.push(`格式 ${项}`);
  for (const 项 of 结果.未登记) 行们.push(`未登记 ${项.文件}:${项.行} [${项.位置}] ${JSON.stringify(项.字面量)}`);
  for (const 项 of 结果.过期) 行们.push(`过期条目 [${项.类别}] ${项.文件} ${JSON.stringify(项.字面量)} — ${项.说明}`);
  for (const 项 of 结果.缺原因) 行们.push(`缺原因 ${项.文件} ${JSON.stringify(项.字面量)}`);
  return 行们;
}

const 是被直接运行 = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (是被直接运行) {
  const 结果 = 审计硬编码(process.cwd());
  const 清单 = 问题清单(结果);
  console.log(`源文件 ${结果.源文件数} 个，渲染位置中文字面量命中 ${结果.命中们.length} 处，放行条目 ${结果.允许.length} 条`);
  console.log(`未登记 ${结果.未登记.length} 处，过期条目 ${结果.过期.length} 条，缺原因 ${结果.缺原因.length} 条，格式问题 ${结果.格式问题.length} 条`);
  for (const 行 of 清单) console.log(行);
  process.exit(清单.length ? 1 : 0);
}
