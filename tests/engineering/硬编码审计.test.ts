import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const 根 = fileURLToPath(new URL('../../', import.meta.url));
const 中文字符 = /[\u4e00-\u9fff]/;
const 占位符 = /^\{[^}]*\}$/;
const 样式片段 = /\{[^{}]*:[^{}]*\}|@keyframes\s/;

const 文案函数 = new Set(['取文本', '取文本或', '绑定文案', '文案', '广告文案', '翻译', '键文案']);
const 取值函数 = new Set(['取值', '读值', '字段值']);
const 渲染属性 = new Set(['textContent', 'innerText', 'innerHTML', 'outerHTML', 'placeholder', 'title', 'ariaLabel', 'value']);
const 属性目标 = new Set(['title', 'aria-label', 'placeholder', 'aria-valuetext', 'alt', 'label']);
const 画布函数 = new Set(['alert', 'confirm', 'prompt', 'fillText', 'strokeText']);
const 浏览器函数 = new Set(['alert', 'confirm', 'prompt']);
const 提示函数 = new Map<string, number>([
  ['派发提示', 0],
  ['世界飘字', 0],
  ['显示通知', 0],
  ['闪烁提示', 0],
  ['推送提示', 0]
]);

type 命中 = { 文件: string; 行: number; 字面量: string; 位置: string };
type 允许条目 = { 文件: string; 字面量: string; 原因: string };

function 列出源文件(目录: string, 出: string[] = []): string[] {
  for (const 项 of readdirSync(join(根, 目录), { withFileTypes: true })) {
    const 路径 = join(目录, 项.name);
    if (项.isDirectory()) {
      if (项.name === 'locales' || 项.name === 'node_modules' || 项.name === 'dist') continue;
      列出源文件(路径, 出);
      continue;
    }
    if (!/\.(ts|js)$/.test(项.name) || 项.name.endsWith('.d.ts')) continue;
    出.push(路径);
  }
  return 出;
}

function 规范路径(路径: string): string {
  return 路径.split(sep).join('/');
}

function 读允许名单(): 允许条目[] {
  const 源 = readFileSync(join(根, 'docs/硬编码允许名单.md'), 'utf8');
  const 条目: 允许条目[] = [];
  for (const 行 of 源.split(/\r?\n/)) {
    const 裁 = 行.trim();
    if (!裁.startsWith('|')) continue;
    const 格 = 裁.split('|').map(项 => 项.trim());
    if (格.length < 5) continue;
    if (格[1] === '文件' || /^-+$/.test(格[1].replace(/:/g, ''))) continue;
    条目.push({ 文件: 格[1], 字面量: 格[2], 原因: 格[3] });
  }
  return 条目;
}

function 字面量值(节点: ts.Node): string | null {
  if (ts.isStringLiteral(节点) || ts.isNoSubstitutionTemplateLiteral(节点)) return 节点.text;
  if (节点.kind === ts.SyntaxKind.TemplateHead || 节点.kind === ts.SyntaxKind.TemplateMiddle || 节点.kind === ts.SyntaxKind.TemplateTail) {
    return (节点 as ts.TemplateLiteralLikeNode).text;
  }
  return null;
}

function 被包含(外层: ts.Node, 内层: ts.Node): boolean {
  return 外层.getStart() <= 内层.getStart() && 外层.getEnd() >= 内层.getEnd();
}

function 扫描文件(路径: string): 命中[] {
  const 全路径 = join(根, 路径);
  const 源 = readFileSync(全路径, 'utf8');
  const 语法树 = ts.createSourceFile(全路径, 源, ts.ScriptTarget.Latest, true, 路径.endsWith('.ts') ? ts.ScriptKind.TS : ts.ScriptKind.JS);
  const 结果: 命中[] = [];
  const 相对 = 规范路径(relative(根, 全路径));

  const 访问 = (节点: ts.Node): void => {
    const 文本 = 字面量值(节点);
    if (文本 !== null && 中文字符.test(文本.trim()) && 文本.trim().length >= 1) {
      const 裁剪 = 文本.trim();
      if (!占位符.test(裁剪) && !样式片段.test(裁剪)) {
        const 位置 = 判定(节点);
        if (位置) {
          const { line } = 语法树.getLineAndCharacterOfPosition(节点.getStart(语法树));
          结果.push({ 文件: 相对, 行: line + 1, 字面量: 裁剪, 位置 });
        }
      }
    }
    ts.forEachChild(节点, 访问);
  };
  访问(语法树);
  return 结果;
}

function 只有键(调用: ts.CallExpression, 节点: ts.Node): boolean {
  const 被调 = 调用.expression;
  const 名 = ts.isIdentifier(被调) ? 被调.text : ts.isPropertyAccessExpression(被调) ? 被调.name.text : '';
  if (!文案函数.has(名) && !取值函数.has(名)) return false;
  return 调用.arguments.some(参数 => 被包含(参数, 节点));
}

function 判定(节点: ts.Node): string | null {
  let 当前: ts.Node | undefined = 节点.parent;
  let 层 = 0;
  let 结果: string | null = null;
  while (当前 && 层 < 10) {
    if (ts.isCallExpression(当前)) {
      if (只有键(当前, 节点)) return null;
      const 被调 = 当前.expression;
      const 名 = ts.isIdentifier(被调) ? 被调.text : ts.isPropertyAccessExpression(被调) ? 被调.name.text : '';
      if (画布函数.has(名) && 名 !== 'alert' && 名 !== 'confirm' && 名 !== 'prompt') 结果 = 结果 ?? `调用:${名}`;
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
      } else if (类型 === ts.SyntaxKind.EqualsEqualsEqualsToken || 类型 === ts.SyntaxKind.ExclamationEqualsEqualsToken || 类型 === ts.SyntaxKind.EqualsEqualsToken || 类型 === ts.SyntaxKind.ExclamationEqualsToken) {
        return null;
      }
    }
    if (ts.isCaseClause(当前) || ts.isLiteralTypeNode(当前) || ts.isUnionTypeNode(当前)) return null;
    当前 = 当前.parent;
    层++;
  }
  return 结果;
}

test('硬编码_渲染位置不含中文字面量', () => {
  const 允许 = 读允许名单();
  assert.ok(允许.length > 0, 'docs/硬编码允许名单.md 必须至少有一条带原因的允许项');
  for (const 项 of 允许) {
    assert.ok(项.文件 && 项.字面量 && 项.原因, `允许名单格式不完整：${JSON.stringify(项)}`);
    assert.ok(项.字面量.length >= 1, `允许名单字面量为空：${项.文件}`);
  }
  const 允许键 = new Set(允许.map(项 => `${项.文件}|${项.字面量}`));
  const 文件们 = [...列出源文件('client'), ...列出源文件('shared')];
  assert.ok(文件们.length > 100, '源文件数量异常，扫描根目录可能不对');
  const 命中们: 命中[] = [];
  for (const 路径 of 文件们) {
    for (const 项 of 扫描文件(路径)) {
      if (允许键.has(`${项.文件}|${项.字面量}`)) continue;
      命中们.push(项);
    }
  }
  const 描述 = 命中们.map(项 => `${项.文件}:${项.行} [${项.位置}] ${JSON.stringify(项.字面量)}`).join('\n');
  assert.equal(命中们.length, 0, `玩家可见位置出现中文字面量，应走 locale 或登记进 docs/硬编码允许名单.md：\n${描述}`);
});

test('硬编码_允许名单里的条目仍然命中且原因非空', () => {
  const 允许 = 读允许名单();
  const 文件们 = [...列出源文件('client'), ...列出源文件('shared')];
  const 全部 = new Map<string, 命中[]>();
  for (const 路径 of 文件们) {
    for (const 项 of 扫描文件(路径)) {
      const 键 = `${项.文件}|${项.字面量}`;
      const 组 = 全部.get(键) ?? [];
      组.push(项);
      全部.set(键, 组);
    }
  }
  const 失效 = 允许.filter(项 => !全部.has(`${项.文件}|${项.字面量}`)).map(项 => `${项.文件} ${JSON.stringify(项.字面量)}`);
  assert.deepEqual(失效, [], `允许名单存在已修复或已移动的条目，应删除：\n${失效.join('\n')}`);
  const 缺因 = 允许.filter(项 => 项.原因.trim().length < 4).map(项 => `${项.文件} ${项.字面量}`);
  assert.deepEqual(缺因, [], `允许名单条目必须写明原因：\n${缺因.join('\n')}`);
});
