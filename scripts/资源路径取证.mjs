import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';

process.env.GTA6_BASE_URL = process.env.GTA6_BASE_URL || '/GTA6/';
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5194);
const 基址 = process.env.GTA6_BASE_URL;
const 地址 = `http://127.0.0.1:${端口页面}${基址}`;
const 输出目录 = resolve('临时文件/资源路径取证');
const 来源 = ['client/world/js/character-assets.js', 'client/world/js/vehicle-assets.js', 'client/world/js/tsl-materials.js'];
const 资源 = [
  'models/Jason.glb',
  'models/Lucia.glb',
  'models/CasualMan.glb',
  'models/CasualWoman.glb',
  'models/CarConcept.glb',
  'textures/asphalt-diffuse.jpg',
  'textures/pavement-diffuse.jpg',
  'textures/bark-diffuse.jpg',
  'textures/plaster-diffuse.jpg'
];

const 引入 = createRequire(import.meta.url);
const 转码入口 = 引入.resolve('tsx/esm/api');
const { tsImport } = await import(pathToFileURL(转码入口).href);
const { 资源地址 } = await tsImport(pathToFileURL(resolve('shared/domain/资源地址.ts')).href, import.meta.url);

function 记(内容, 细节 = {}) { console.log(`[资源路径取证] ${内容} ${JSON.stringify(细节)}`); }
function 端口占用(端口) {
  try {
    const 输出 = execSync('netstat -ano', { encoding: 'utf8', shell: 'cmd.exe', timeout: 20000, windowsHide: true });
    const 结果 = [];
    for (const 行 of 输出.split(String.fromCharCode(10))) {
      const 格 = 行.trim().split(/\s+/);
      if (格.length < 5 || 格[3] !== 'LISTENING') continue;
      if (!格[1].endsWith(`:${端口}`)) continue;
      if (/^\d+$/.test(格[4])) 结果.push(格[4]);
    }
    return [...new Set(结果)];
  } catch { return []; }
}
function 清理端口(端口) {
  for (const 进程号 of 端口占用(端口)) {
    try { execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {}
  }
}
async function 启动页面服务() {
  清理端口(端口页面);
  await new Promise(完成 => setTimeout(完成, 600));
  const 子 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(端口页面), '--strictPort'], { stdio: 'ignore', env: process.env });
  for (let 次 = 0; 次 < 90; 次++) {
    await new Promise(完成 => setTimeout(完成, 400));
    try { const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (响应.ok) { 记('页面服务就绪', { 地址, pid: 子.pid }); return 子; } } catch {}
  }
  throw new Error('页面服务启动失败');
}
function 扫字面量() {
  const 命中 = [];
  for (const 文件 of 来源) {
    const 行们 = readFileSync(resolve(文件), 'utf8').split(/\r?\n/);
    for (let 序 = 0; 序 < 行们.length; 序++) {
      const 匹配 = /(['"`])(\/models\/[^'"`]+|\/textures\/[^'"`]+)\1/.exec(行们[序]);
      if (匹配) 命中.push({ 文件, 行: 序 + 1, 字面量: 匹配[2] });
    }
  }
  return 命中;
}
async function 取一(相对) {
  const 响应 = await fetch(`http://127.0.0.1:${端口页面}${相对}`, { signal: AbortSignal.timeout(5000) });
  const 体 = await 响应.arrayBuffer();
  return { 相对, 状态: 响应.status, 长度: 体.byteLength, contentLength: Number(响应.headers.get('content-length') ?? 0) };
}
async function 扫全部(地址们) {
  const 表 = [];
  for (const 相对 of 地址们) 表.push(await 取一(相对));
  return 表;
}

let 子 = null;
const 结果 = [];
try {
  await mkdir(输出目录, { recursive: true });
  子 = await 启动页面服务();
  const 字面量 = 扫字面量();
  const 根字面量 = [...new Set(字面量.map(项 => 项.字面量))];
  const 根状态 = await 扫全部(根字面量.length ? 根字面量 : 资源.map(项 => `/${项}`));
  const 基状态 = await 扫全部(资源.map(项 => 资源地址(项)));
  const 根通过 = 根状态.length > 0 && 根状态.every(项 => 项.状态 === 404);
  const 基通过 = 基状态.every(项 => 项.状态 === 200 && 项.长度 > 0 && 项.contentLength > 0);
  const 字面量通过 = 字面量.length === 0;
  推入('根路径_改前必须全 404', 根通过, { 条数: 根状态.length, 状态码: 根状态.map(项 => 项.状态), 明细: 根状态 }, 根通过 ? '' : '根路径没有全部 404，404 证据不成立');
  推入('基址路径_改后必须全 200 且非空', 基通过, { 条数: 基状态.length, 状态码: 基状态.map(项 => 项.状态), 明细: 基状态 }, 基通过 ? '' : `基址路径未全 200 或长度 0：${JSON.stringify(基状态.filter(项 => 项.状态 !== 200 || 项.长度 <= 0 || 项.contentLength <= 0))}`);
  推入('客户端不许写根绝对资源字面量', 字面量通过, { 命中数: 字面量.length, 命中: 字面量.slice(0, 20) }, 字面量通过 ? '' : `仍有 ${字面量.length} 条根绝对字面量`);
} catch (错误) {
  推入('脚本执行', false, {}, 错误 instanceof Error ? 错误.message : String(错误));
  记('脚本异常', { 消息: 错误 instanceof Error ? 错误.message : String(错误) });
} finally {
  try { 子?.kill?.(); } catch {}
  清理端口(端口页面);
  const 残留 = 端口占用(端口页面).length;
  console.log(`[资源路径取证] 残留进程：${残留}`);
}

function 推入(名称, 通过, 数值, 失败原因) {
  const 项 = { 名称, 通过: Boolean(通过), 失败原因: 通过 ? '' : 失败原因, 数值 };
  结果.push(项);
  记(名称, { 通过: 项.通过, 失败原因: 项.失败原因, 数值: 项.数值 });
  return 项;
}

const 汇总 = { 目标: '客户端资源地址必须带 Vite 基址：根绝对字面量 404、资源地址() 200', 基址, 结果, 通过: 结果.filter(项 => 项.通过).length, 失败: 结果.filter(项 => !项.通过).length };
await writeFile(resolve(输出目录, '结果.json'), JSON.stringify(汇总, null, 2));
console.log(JSON.stringify(汇总, null, 2));
process.exitCode = 汇总.失败 > 0 ? 1 : 0;
