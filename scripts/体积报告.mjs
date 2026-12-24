import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brotliCompressSync, constants as zlib常量, gzipSync } from 'node:zlib';

export const 体积报告常量 = Object.freeze({
  产物目录: 'dist/client',
  资源目录: 'public',
  首屏预算: Object.freeze({
    脚本gzip字节: 260 * 1024,
    样式gzip字节: 56 * 1024,
    延迟样式gzip字节: 12 * 1024,
    字体原始字节: 512 * 1024
  }),
  资源总预算字节: 64 * 1024 * 1024,
  单资源上限字节: 16 * 1024 * 1024,
  压缩采样上限字节: 8 * 1024 * 1024
});

export const 延迟块名表 = Object.freeze(['世界生成', '手机系统', '演出', '室内', '音频', '物理引擎', '水面', '云层', '多人', '界面']);

export const 块分类表 = Object.freeze({
  首屏: '首屏',
  延迟: '延迟'
});

export const 资源分类表 = Object.freeze({
  首屏必需: '首屏必需',
  可延迟: '可延迟',
  直通: '直通'
});

export const 首屏资源前缀表 = Object.freeze([
  'fonts/',
  '图标/',
  'images/login-',
  'manifest.webmanifest'
]);

export const 直通资源前缀表 = Object.freeze(['download/']);

const 哈希尾 = /-[A-Za-z0-9_-]{6,}\.(?:js|css|mjs)$/;

export function 取块基名(文件名) {
  return String(文件名).replace(哈希尾, '');
}

export function 分类块(文件名) {
  const 基名 = 取块基名(文件名);
  for (const 片段 of 延迟块名表) if (基名.includes(片段)) return 块分类表.延迟;
  return 块分类表.首屏;
}

export function 分类资源(相对路径) {
  const 统一 = String(相对路径).replaceAll('\\', '/').replace(/^\/+/, '');
  for (const 前缀 of 直通资源前缀表) if (统一.startsWith(前缀)) return 资源分类表.直通;
  for (const 前缀 of 首屏资源前缀表) if (统一.startsWith(前缀)) return 资源分类表.首屏必需;
  return 资源分类表.可延迟;
}

export function 静态导入清单(源码) {
  const 文本 = String(源码);
  const 结果 = new Set();
  for (const 匹 of 文本.matchAll(/from\s*["'](\.\/[^"']+\.js)["']/g)) 结果.add(匹[1]);
  for (const 匹 of 文本.matchAll(/(?:^|[;}\s])import\s*["'](\.\/[^"']+\.js)["']/g)) 结果.add(匹[1]);
  return [...结果];
}

export function 解析入口脚本(html) {
  const 匹 = String(html).match(/<script[^>]+type="module"[^>]+src="([^"]+\.js)"/);
  return 匹 ? 匹[1].replace(/^\/+/, '') : null;
}

export function 解析首屏样式(html) {
  const 结果 = new Set();
  for (const 匹 of String(html).matchAll(/<link\b[^>]*>/g)) {
    const 标签 = 匹[0];
    if (!/rel=["']stylesheet["']/.test(标签)) continue;
    const 址匹 = /href=["']([^"']+\.css)["']/.exec(标签);
    if (!址匹) continue;
    let 路径 = 址匹[1].replace(/^\/+/, '');
    const 位 = 路径.indexOf('assets/');
    if (位 >= 0) 路径 = 路径.slice(位);
    结果.add(路径);
  }
  return 结果;
}

export function 计算首屏闭包(入口, 读源码, 分块目录 = 'assets') {
  const 已访问 = new Set();
  if (!入口) return 已访问;
  const 键 = (路径) => 路径.split('\\').join('/');
  const 栈 = [键(入口)];
  while (栈.length > 0) {
    const 当前 = 栈.pop();
    if (已访问.has(当前)) continue;
    已访问.add(当前);
    const 源码 = 读源码(当前);
    if (!源码) continue;
    for (const 引用 of 静态导入清单(源码)) {
      const 目标 = 键(`${分块目录}/${引用.replace(/^\.\//, '')}`);
      if (!已访问.has(目标)) 栈.push(目标);
    }
  }
  return 已访问;
}

function 遍历文件(目录) {
  const 结果 = [];
  if (!existsSync(目录)) return 结果;
  const 栈 = [目录];
  while (栈.length > 0) {
    const 当前 = 栈.pop();
    for (const 项 of readdirSync(当前, { withFileTypes: true })) {
      const 全 = join(当前, 项.name);
      if (项.isDirectory()) 栈.push(全);
      else if (项.isFile()) 结果.push(全);
    }
  }
  return 结果.sort();
}

function 压缩体积(内容) {
  return {
    gzip: gzipSync(内容, { level: 9 }).length,
    brotli: brotliCompressSync(内容, { params: { [zlib常量.BROTLI_PARAM_QUALITY]: 9 } }).length
  };
}

export function 量文件(路径, 根) {
  const 缓冲 = readFileSync(路径);
  const 可压 = /\.(?:js|css|html|json|webmanifest)$/.test(路径);
  const 压缩 = 可压 && 缓冲.length <= 体积报告常量.压缩采样上限字节 ? 压缩体积(缓冲) : { gzip: null, brotli: null };
  return {
    路径: relative(根, 路径).replaceAll(sep, '/'),
    原始: 缓冲.length,
    gzip: 压缩.gzip,
    brotli: 压缩.brotli
  };
}

export function 量产物(产物目录 = 体积报告常量.产物目录) {
  const 根 = join(process.cwd(), 产物目录);
  const 全部 = 遍历文件(根).map((路径) => 量文件(路径, 根));
  const 脚本 = 全部.filter((项) => 项.路径.startsWith('assets/') && 项.路径.endsWith('.js'));
  const 样式 = 全部.filter((项) => 项.路径.startsWith('assets/') && 项.路径.endsWith('.css'));
  const 源码表 = new Map();
  for (const 项 of 脚本) {
    const 绝对 = join(根, 项.路径);
    if (statSync(绝对).size <= 体积报告常量.压缩采样上限字节) 源码表.set(项.路径, readFileSync(绝对, 'utf8'));
  }
  const html路径 = join(根, 'index.html');
  const 页面 = existsSync(html路径) ? readFileSync(html路径, 'utf8') : null;
  const 入口 = 页面 === null ? null : 解析入口脚本(页面);
  const 首屏样式路径 = 页面 === null ? new Set() : 解析首屏样式(页面);
  const 闭包 = 计算首屏闭包(入口, (路径) => 源码表.get(路径) ?? null);
  const 分块 = 脚本.map((项) => ({ ...项, 分类: 闭包.has(项.路径) ? 块分类表.首屏 : 块分类表.延迟 }));
  const 首屏脚本 = 分块.filter((块) => 块.分类 === 块分类表.首屏);
  const 延迟脚本 = 分块.filter((块) => 块.分类 === 块分类表.延迟);
  const 首屏样式 = 样式.filter((项) => 首屏样式路径.has(项.路径));
  const 延迟样式 = 样式.filter((项) => !首屏样式路径.has(项.路径));
  const 合计 = (列) => 列.reduce((和, 项) => 和 + (项.原始 || 0), 0);
  const 合计压 = (列, 键) => 列.reduce((和, 项) => 和 + (项[键] || 0), 0);
  return {
    入口,
    分块,
    样式,
    首屏样式,
    延迟样式,
    首屏脚本,
    延迟脚本,
    总计: {
      文件数: 全部.length,
      原始: 合计(全部),
      脚本原始: 合计(脚本),
      脚本gzip: 合计压(脚本, 'gzip'),
      首屏脚本原始: 合计(首屏脚本),
      首屏脚本gzip: 合计压(首屏脚本, 'gzip'),
      样式原始: 合计(样式),
      样式gzip: 合计压(样式, 'gzip'),
      首屏样式gzip: 合计压(首屏样式, 'gzip'),
      延迟样式gzip: 合计压(延迟样式, 'gzip')
    }
  };
}

export function 量资源(资源目录 = 体积报告常量.资源目录) {
  const 根 = join(process.cwd(), 资源目录);
  const 全部 = 遍历文件(根)
    .filter((路径) => !路径.endsWith(`${sep}service-worker.js`))
    .map((路径) => ({ ...量文件(路径, 根), 分类: 分类资源(relative(根, 路径).replaceAll(sep, '/')) }));
  const 分组 = { [资源分类表.首屏必需]: [], [资源分类表.可延迟]: [], [资源分类表.直通]: [] };
  for (const 项 of 全部) 分组[项.分类].push(项);
  return {
    清单: 全部,
    分组,
    总计: 全部.reduce((和, 项) => 和 + 项.原始, 0)
  };
}

export function 检查预算(产物, 资源) {
  const 越界 = [];
  const { 首屏预算, 资源总预算字节, 单资源上限字节 } = 体积报告常量;
  if ((产物.总计.首屏脚本gzip ?? 0) > 首屏预算.脚本gzip字节) 越界.push({ 项: '首屏脚本gzip', 实际: 产物.总计.首屏脚本gzip, 上限: 首屏预算.脚本gzip字节 });
  if ((产物.总计.首屏样式gzip ?? 0) > 首屏预算.样式gzip字节) 越界.push({ 项: '首屏样式gzip', 实际: 产物.总计.首屏样式gzip, 上限: 首屏预算.样式gzip字节 });
  if ((产物.总计.延迟样式gzip ?? 0) > 首屏预算.延迟样式gzip字节) 越界.push({ 项: '延迟样式gzip', 实际: 产物.总计.延迟样式gzip, 上限: 首屏预算.延迟样式gzip字节 });
  const 字体 = 资源.分组[资源分类表.首屏必需].filter((项) => 项.路径.startsWith('fonts/'));
  const 字体字节 = 字体.reduce((和, 项) => 和 + 项.原始, 0);
  if (字体字节 > 首屏预算.字体原始字节) 越界.push({ 项: '自托管字体', 实际: 字体字节, 上限: 首屏预算.字体原始字节 });
  if (资源.总计 > 资源总预算字节) 越界.push({ 项: '资源总量', 实际: 资源.总计, 上限: 资源总预算字节 });
  for (const 块 of 产物.首屏脚本) {
    if (分类块(块.路径) === 块分类表.延迟) 越界.push({ 项: `延迟模块进入首屏 ${块.路径}`, 实际: 块.gzip ?? 块.原始, 上限: 0 });
  }
  for (const 项 of 资源.清单) if (项.原始 > 单资源上限字节) 越界.push({ 项: `单资源 ${项.路径}`, 实际: 项.原始, 上限: 单资源上限字节 });
  return 越界;
}

export function 生成报告() {
  const 产物 = 量产物();
  const 资源 = 量资源();
  return { 时间: new Date().toISOString(), 产物, 资源, 越界: 检查预算(产物, 资源) };
}

const 千字节 = (值) => (值 == null ? '—' : `${(值 / 1024).toFixed(1)} KB`);

export function 渲染Markdown(报告, 基线 = null) {
  const 行 = [];
  行.push(`# 加载体积报告 ${报告.时间}`);
  行.push('');
  行.push('## 产物分块');
  行.push('');
  行.push('| 分块 | 分类 | 原始 | gzip | brotli |');
  行.push('| --- | --- | ---: | ---: | ---: |');
  for (const 块 of [...报告.产物.分块].sort((甲, 乙) => 乙.原始 - 甲.原始)) {
    行.push(`| ${块.路径} | ${块.分类} | ${千字节(块.原始)} | ${千字节(块.gzip)} | ${千字节(块.brotli)} |`);
  }
  行.push('');
  行.push(`首屏脚本 gzip 合计：${千字节(报告.产物.总计.首屏脚本gzip)}；全部脚本 gzip 合计：${千字节(报告.产物.总计.脚本gzip)}；首屏样式 gzip 合计：${千字节(报告.产物.总计.首屏样式gzip)}；延迟样式 gzip 合计：${千字节(报告.产物.总计.延迟样式gzip)}；样式 gzip 合计：${千字节(报告.产物.总计.样式gzip)}。`);
  行.push('');
  行.push('## 样式分块');
  行.push('');
  行.push('| 样式 | 分类 | 原始 | gzip | brotli |');
  行.push('| --- | --- | ---: | ---: | ---: |');
  const 样式表 = [...(报告.产物.首屏样式 ?? []).map((项) => ({ ...项, 分类: '首屏样式' })), ...(报告.产物.延迟样式 ?? []).map((项) => ({ ...项, 分类: '延迟样式' }))].sort((甲, 乙) => 乙.原始 - 甲.原始);
  for (const 块 of 样式表) 行.push(`| ${块.路径} | ${块.分类} | ${千字节(块.原始)} | ${千字节(块.gzip)} | ${千字节(块.brotli)} |`);
  if (基线) {
    const 对比 = (名称, 现在, 之前) => 行.push(`| ${名称} | ${千字节(之前)} | ${千字节(现在)} | ${之前 ? `${(((现在 - 之前) / 之前) * 100).toFixed(1)}%` : '—'} |`);
    行.push('');
    行.push('## 前后对比');
    行.push('');
    行.push('| 指标 | 优化前 | 优化后 | 变化 |');
    行.push('| --- | ---: | ---: | ---: |');
    对比('首屏脚本 gzip', 报告.产物.总计.首屏脚本gzip, 基线.产物.总计.首屏脚本gzip);
    对比('全部脚本 gzip', 报告.产物.总计.脚本gzip, 基线.产物.总计.脚本gzip);
    对比('资源总量', 报告.资源.总计, 基线.资源.总计);
  }
  行.push('');
  行.push('## 资源清单');
  行.push('');
  行.push('| 资源 | 分类 | 原始 | gzip |');
  行.push('| --- | --- | ---: | ---: |');
  for (const 项 of 报告.资源.清单) 行.push(`| ${项.路径} | ${项.分类} | ${千字节(项.原始)} | ${千字节(项.gzip)} |`);
  行.push('');
  行.push(`资源总量：${千字节(报告.资源.总计)}；首屏必需 ${千字节(报告.资源.分组[资源分类表.首屏必需].reduce((和, 项) => 和 + 项.原始, 0))}；可延迟 ${千字节(报告.资源.分组[资源分类表.可延迟].reduce((和, 项) => 和 + 项.原始, 0))}。`);
  行.push('');
  行.push('## 预算与余量');
  行.push('');
  行.push('| 项 | 实际 | 预算 | 余量 |');
  行.push('| --- | ---: | ---: | ---: |');
  const 预算行 = (名称, 实际, 上限) => 行.push(`| ${名称} | ${千字节(实际)} | ${千字节(上限)} | ${千字节(上限 - 实际)} |`);
  预算行('首屏脚本 gzip', 报告.产物.总计.首屏脚本gzip, 体积报告常量.首屏预算.脚本gzip字节);
  预算行('首屏样式 gzip', 报告.产物.总计.首屏样式gzip, 体积报告常量.首屏预算.样式gzip字节);
  预算行('延迟样式 gzip', 报告.产物.总计.延迟样式gzip, 体积报告常量.首屏预算.延迟样式gzip字节);
  const 字体项们 = 报告.资源.分组[资源分类表.首屏必需].filter((项) => 项.路径.startsWith('fonts/'));
  const 字体总 = 字体项们.reduce((和, 项) => 和 + 项.原始, 0);
  预算行('自托管字体', 字体总, 体积报告常量.首屏预算.字体原始字节);
  预算行('资源总量', 报告.资源.总计, 体积报告常量.资源总预算字节);
  行.push('');
  行.push('## 预算检查');
  行.push('');
  if (报告.越界.length === 0) 行.push('全部在预算内。');
  else for (const 项 of 报告.越界) 行.push(`- 越界：${项.项} 实际 ${千字节(项.实际)} / 上限 ${千字节(项.上限)}`);
  return `${行.join('\n')}\n`;
}

function 主函数() {
  const 参数 = process.argv.slice(2);
  const 取参数 = (名) => {
    const 位 = 参数.indexOf(名);
    return 位 >= 0 ? 参数[位 + 1] ?? null : null;
  };
  const 基线路径 = 取参数('--对比');
  const 基线 = 基线路径 && existsSync(基线路径) ? JSON.parse(readFileSync(基线路径, 'utf8')) : null;
  const 报告 = 生成报告();
  const 输出 = 取参数('--输出');
  if (输出) writeFileSync(输出, 渲染Markdown(报告, 基线), 'utf8');
  const 快照 = 取参数('--快照');
  if (快照) writeFileSync(快照, JSON.stringify(报告, null, 2), 'utf8');
  console.log(渲染Markdown(报告, 基线));
  if (报告.越界.length > 0) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) 主函数();
