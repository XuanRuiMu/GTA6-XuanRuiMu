import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

export const 认证词表 = ['注册', '登录', '发送码', '验证码', '重置密码'];
export const 路由方法 = new Set(['get', 'post', 'put', 'patch', 'delete', 'all', 'use', 'head', 'options', 'route']);
export const 账号表名 = '用户';
export const 允许更新列 = new Set(['签名', '更新时间']);
export const 默认扫描目录 = ['server'];
export const 反代环境变量 = 'GTA6_AUTH_ORIGIN';
export const 反代路径 = '/认证/';

const 写语句模式 = [
  { 类别: 'INSERT', 正则: /INSERT\s+INTO\s+(?:"([^"]+)"|([\p{L}_][\p{L}\p{N}_]*))/iu },
  { 类别: 'DELETE', 正则: /DELETE\s+FROM\s+(?:"([^"]+)"|([\p{L}_][\p{L}\p{N}_]*))/iu },
  { 类别: 'UPDATE', 正则: /UPDATE\s+(?:"([^"]+)"|([\p{L}_][\p{L}\p{N}_]*))\s+SET\s+([\s\S]+)/iu },
  { 类别: 'TRUNCATE', 正则: /TRUNCATE(?:\s+TABLE)?\s+(?:"([^"]+)"|([\p{L}_][\p{L}\p{N}_]*))/iu },
  { 类别: 'DROP', 正则: /DROP\s+TABLE(?:\s+IF\s+EXISTS)?\s+(?:"([^"]+)"|([\p{L}_][\p{L}\p{N}_]*))/iu },
  { 类别: 'ALTER', 正则: /ALTER\s+TABLE(?:\s+IF\s+EXISTS)?\s+(?:"([^"]+)"|([\p{L}_][\p{L}\p{N}_]*))/iu }
];

export function 列出源文件(根, 目录, 出 = []) {
  const 全 = join(根, 目录);
  if (!existsSync(全)) return 出;
  for (const 项 of readdirSync(全, { withFileTypes: true })) {
    const 路径 = join(目录, 项.name);
    if (项.isDirectory()) {
      if (项.name === 'node_modules' || 项.name === 'dist') continue;
      列出源文件(根, 路径, 出);
      continue;
    }
    if (!/\.(ts|mts|cts)$/.test(项.name) || 项.name.endsWith('.d.ts')) continue;
    出.push(路径.split('\\').join('/'));
  }
  return 出;
}

function 推断表名(初始化) {
  const 候选 = [];
  const 走 = 节点 => {
    if (!节点) return;
    if (ts.isStringLiteral(节点) || ts.isNoSubstitutionTemplateLiteral(节点)) {
      候选.push(节点.text);
      return;
    }
    if (ts.isParenthesizedExpression(节点)) {
      走(节点.expression);
      return;
    }
    if (ts.isBinaryExpression(节点) && 节点.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken) {
      走(节点.left);
      走(节点.right);
    }
  };
  走(初始化);
  return 候选.includes(账号表名) ? 账号表名 : null;
}

function 收集推断表(源文件) {
  const 表 = new Map();
  const 走 = 节点 => {
    if (ts.isVariableDeclaration(节点) && ts.isIdentifier(节点.name) && 节点.initializer) {
      const 推断 = 推断表名(节点.initializer);
      if (推断) 表.set(节点.name.text, 推断);
    }
    ts.forEachChild(节点, 走);
  };
  走(源文件);
  return 表;
}

function 组装文本(节点, 推断表) {
  if (ts.isStringLiteral(节点) || ts.isNoSubstitutionTemplateLiteral(节点)) return 节点.text;
  if (!ts.isTemplateExpression(节点)) return null;
  let 结果 = 节点.head.text;
  for (const 片段 of 节点.templateSpans) {
    const 值 = ts.isIdentifier(片段.expression) && 推断表.has(片段.expression.text) ? 推断表.get(片段.expression.text) : '\u0000';
    结果 += 值 + 片段.literal.text;
  }
  return 结果;
}

function 提取更新列(片段) {
  const 列们 = [];
  const 集合段 = 片段.split(/\s+WHERE\s+|\s+RETURNING\s+/i)[0];
  let 匹配;
  const 引号列 = /"([^"]+)"\s*=/g;
  while ((匹配 = 引号列.exec(集合段)) !== null) 列们.push(匹配[1]);
  const 裸列 = /(?:^|,)\s*([\p{L}_][\p{L}\p{N}_]*)\s*=/gu;
  while ((匹配 = 裸列.exec(集合段)) !== null) 列们.push(匹配[1]);
  return 列们;
}

function 解析写语句(文本) {
  for (const 模式 of 写语句模式) {
    const 匹配 = 文本.match(模式.正则);
    if (!匹配) continue;
    const 表 = 匹配[1] ?? 匹配[2];
    if (表 !== 账号表名) continue;
    return { 类别: 模式.类别, 表, 列们: 模式.类别 === 'UPDATE' ? 提取更新列(匹配[3] ?? '') : [] };
  }
  return null;
}

function 行号(源文件, 节点) {
  return 源文件.getLineAndCharacterOfPosition(节点.getStart()).line + 1;
}

function 含认证词(路径) {
  return 认证词表.some(词 => 路径.includes(词));
}

function 是路径字面量(节点) {
  return 节点 && (ts.isStringLiteral(节点) || ts.isNoSubstitutionTemplateLiteral(节点) || ts.isTemplateExpression(节点));
}

function 扫描源码(文件, 源码) {
  const 推断表 = new Map();
  const 选项 = { fileName: 文件, scriptKind: 文件.endsWith('.ts') ? ts.ScriptKind.TS : ts.ScriptKind.JS, allowJs: true };
  const 源文件 = ts.createSourceFile(文件, 源码, ts.ScriptTarget.Latest, true, 选项.scriptKind);
  for (const [名, 值] of 收集推断表(源文件)) 推断表.set(名, 值);
  const 请求路由 = [];
  const 账号写入 = [];
  const 放行写入 = [];
  let 反代行 = 0;
  let 有反代路径 = false;
  if (源码.includes(反代环境变量)) {
    const 位置 = 源码.split(/\r?\n/).findIndex(行 => 行.includes(反代环境变量));
    反代行 = 位置 >= 0 ? 位置 + 1 : 0;
  }
  const 走 = 节点 => {
    if (ts.isStringLiteral(节点) && 节点.text === 反代路径) 有反代路径 = true;
    if (ts.isCallExpression(节点) && ts.isPropertyAccessExpression(节点.expression) && 路由方法.has(节点.expression.name.text) && 节点.arguments.length > 0 && 是路径字面量(节点.arguments[0])) {
      const 路径 = 组装文本(节点.arguments[0], 推断表);
      if (路径 && 路径.startsWith('/') && 含认证词(路径)) 请求路由.push({ 文件, 行: 行号(源文件, 节点), 路径 });
    }
    const 文本 = 组装文本(节点, 推断表);
    if (文本) {
      const 写 = 解析写语句(文本);
      if (写) {
        const 全部放行 = 写.类别 === 'UPDATE' && 写.列们.length > 0 && 写.列们.every(列 => 允许更新列.has(列));
        (全部放行 ? 放行写入 : 账号写入).push({ 文件, 行: 行号(源文件, 节点), ...写 });
      }
    }
    ts.forEachChild(节点, 走);
  };
  走(源文件);
  const 反代 = 反代行 > 0 && 有反代路径 ? { 文件, 行: 反代行 } : null;
  return { 请求路由, 账号写入, 放行写入, 反代 };
}

export function 审计源码(条目们) {
  const 结果 = { 扫描文件数: 条目们.length, 请求路由: [], 账号写入: [], 放行写入: [], 反代们: [] };
  for (const 条目 of 条目们) {
    const 扫描 = 扫描源码(条目.文件, 条目.源码);
    结果.请求路由.push(...扫描.请求路由);
    结果.账号写入.push(...扫描.账号写入);
    结果.放行写入.push(...扫描.放行写入);
    if (扫描.反代) 结果.反代们.push(扫描.反代);
  }
  return 结果;
}

export function 审计统一账号(根, 目录们 = 默认扫描目录) {
  const 文件们 = [];
  for (const 目录 of 目录们) 列出源文件(根, 目录, 文件们);
  const 条目们 = 文件们
    .filter(文件 => existsSync(join(根, 文件)))
    .map(文件 => ({ 文件, 源码: readFileSync(join(根, 文件), 'utf8') }));
  return 审计源码(条目们);
}

export function 问题清单(结果) {
  const 行们 = [];
  for (const 项 of 结果.请求路由) 行们.push(`认证路由 ${项.文件}:${项.行} ${JSON.stringify(项.路径)} 属于自有认证实现，认证只来自账号服务（/api/认证 反代）`);
  for (const 项 of 结果.账号写入) {
    const 说明 = 项.类别 === 'UPDATE'
      ? `对账号库「${账号表名}」表执行 UPDATE（列：${项.列们.length ? 项.列们.join('、') : '未识别'}），只许读写展示列 ${[...允许更新列].join('、')}`
      : `对账号库「${账号表名}」表执行 ${项.类别}，账号的增删只许由恋爱吧后端负责`;
    行们.push(`账号写入 ${项.文件}:${项.行} ${说明}`);
  }
  if (!结果.反代们.length) 行们.push(`认证反代缺失 全仓找不到 ${反代环境变量} 与 ${反代路径} 同时出现的反代段，认证入口被摘掉了`);
  return 行们;
}

const 是被直接运行 = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (是被直接运行) {
  const 结果 = 审计统一账号(process.cwd());
  const 清单 = 问题清单(结果);
  console.log(`扫描 server 源文件 ${结果.扫描文件数} 个，认证路由 ${结果.请求路由.length} 处，账号表写入 ${结果.账号写入.length} 处，放行的展示列更新 ${结果.放行写入.length} 处，认证反代 ${结果.反代们.length} 处`);
  for (const 行 of 清单) console.log(行);
  process.exit(清单.length ? 1 : 0);
}
