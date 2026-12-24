import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readdirSync, readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createConnection } from 'node:net';
import { 判定状态, 解析指标, 汇总, 渲染总表, 截取摘要 } from './门禁归类.mjs';
import { 清理旧临时配置目录, 杀残留取证浏览器 } from './浏览器收尸.mjs';

const 输出目录 = resolve('临时文件/门禁');
const 组合文件 = resolve('docker-compose.db.yml');
const 容器名 = 'lianaiba-postgres';

const 参数 = process.argv.slice(2);
const 取参数 = 名 => {
  const 序号 = 参数.indexOf(名);
  return 序号 >= 0 ? 参数[序号 + 1] : null;
};
const 有开关 = 名 => 参数.includes(名);
const 历史模式 = 有开关('--历史');

const 跳过集合 = new Set(
  String(取参数('--跳过') ?? '')
    .split(/[,，\s]+/)
    .map(值 => Number(值))
    .filter(值 => Number.isInteger(值) && 值 >= 1 && 值 <= 9)
);

const 步骤表 = [
  { 编号: 1, 名称: '类型检查', 命令: ['node', 'node_modules/@typescript/native/bin/tsc', '--noEmit'], 超时秒: 900 },
  { 编号: 2, 名称: '单元测试', 命令: ['node', 'scripts/运行测试.mjs'], 超时秒: 1800 },
  { 编号: 3, 名称: '代码风格', 命令: ['node', 'node_modules/eslint/bin/eslint.js', 'shared', 'server', 'client', 'scripts', 'tests'], 超时秒: 900 },
  { 编号: 4, 名称: '浏览器验收', 命令: ['node', 'scripts/浏览器验收.mjs'], 超时秒: 1800, 清浏览器: true },
  { 编号: 5, 名称: '联机验收', 命令: ['node', 'scripts/浏览器联机验收.mjs'], 超时秒: 1800, 清浏览器: true },
  { 编号: 6, 名称: '数据库联调', 命令: ['node', '--env-file=.env', 'scripts/数据库实库联调.mjs'], 超时秒: 1200, 数据库: true },
  { 编号: 7, 名称: '前端构建', 命令: ['node', 'node_modules/vite/bin/vite.js', 'build'], 超时秒: 900 },
  { 编号: 8, 名称: 'Vue 类型检查', 命令: ['node', 'node_modules/vue-tsc/bin/vue-tsc.js', '--noEmit', '-p', 'tsconfig.app.json'], 超时秒: 900 },
  { 编号: 9, 名称: '穿模', 命令: ['node', 'scripts/穿模门禁.mjs'], 超时秒: 600 }
];

function 短码() {
  const 结果 = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' });
  return 结果.status === 0 ? 结果.stdout.trim() : '未知';
}

function 时间戳() {
  const 现在 = new Date();
  const 补 = 值 => String(值).padStart(2, '0');
  return `${现在.getFullYear()}${补(现在.getMonth() + 1)}${补(现在.getDate())}-${补(现在.getHours())}${补(现在.getMinutes())}${补(现在.getSeconds())}`;
}

function 读环境变量(名) {
  if (!existsSync('.env')) return null;
  const 行 = readFileSync('.env', 'utf8').split(/\r?\n/).find(项 => 项.startsWith(`${名}=`));
  return 行 ? 行.slice(名.length + 1).trim() : null;
}

const 默认数据库端口 = 5432;

function 解析数据库端口(连接串端口) {
  const 环境端口 = Number(process.env.GTA6_PG_PORT);
  if (Number.isInteger(环境端口) && 环境端口 > 0 && 环境端口 < 65536) return 环境端口;
  const 串端口 = Number(连接串端口);
  if (Number.isInteger(串端口) && 串端口 > 0 && 串端口 < 65536) return 串端口;
  return 默认数据库端口;
}

function 解析数据库地址() {
  const 原始 = 读环境变量('GTA6_DATABASE_URL') ?? process.env.GTA6_DATABASE_URL ?? '';
  if (!原始) return null;
  try {
    const 地址 = new URL(原始);
    return {
      主机: 地址.hostname || '127.0.0.1',
      端口: 解析数据库端口(地址.port),
      库: 地址.pathname.replace(/^\//, '') || 'lianaiba',
      用户: decodeURIComponent(地址.username || 'lianaiba'),
      口令: decodeURIComponent(地址.password || 'lianaiba')
    };
  } catch {
    return null;
  }
}

function 能连数据库(主机, 端口, 超时毫秒 = 1200) {
  return new Promise(完成 => {
    const 套接 = createConnection({ host: 主机, port: 端口 });
    const 收尾 = 结果 => { 套接.destroy(); 完成(结果); };
    套接.setTimeout(超时毫秒);
    套接.once('connect', () => 收尾(true));
    套接.once('timeout', () => 收尾(false));
    套接.once('error', () => 收尾(false));
  });
}

function docker守護进程可用() {
  const 结果 = spawnSync('docker', ['info', '--format', '{{.ServerVersion}}'], { encoding: 'utf8', timeout: 20000 });
  return 结果.status === 0;
}

function 启动数据库(数据库) {
  if (!existsSync(组合文件)) return { ok: false, 原因: `缺少 ${组合文件}` };
  const 环境 = {
    ...process.env,
    GTA6_PG_USER: 数据库.用户,
    GTA6_PG_PASSWORD: 数据库.口令,
    GTA6_PG_DB: 数据库.库,
    GTA6_PG_PORT: String(数据库.端口)
  };
  const 拉起 = spawnSync('docker', ['compose', '-f', 组合文件, 'up', '-d'], { encoding: 'utf8', timeout: 180000, env: 环境 });
  if (拉起.status !== 0) return { ok: false, 原因: 截取摘要(`${拉起.stdout ?? ''}\n${拉起.stderr ?? ''}`, 10) };
  return { ok: true, 环境 };
}

function 等待健康(数据库, 上限毫秒 = 90000) {
  const 截止 = Date.now() + 上限毫秒;
  const 检查 = spawnSync('docker', ['inspect', '--format', '{{.State.Health.Status}}', 容器名], { encoding: 'utf8', timeout: 20000 });
  const 已健康 = 检查.status === 0 && 检查.stdout.trim() === 'healthy';
  if (!已健康) {
    for (let 次 = 0; 次 < 30; 次++) {
      const 结果 = spawnSync('docker', ['inspect', '--format', '{{.State.Health.Status}}', 容器名], { encoding: 'utf8', timeout: 20000 });
      if (结果.status === 0 && 结果.stdout.trim() === 'healthy') break;
      spawnSync('node', ['-e', 'setTimeout(() => {}, 2000)'], { timeout: 4000 });
    }
  }
  return Date.now() < 截止;
}

function 停止数据库(环境) {
  if (!existsSync(组合文件)) return false;
  const 结果 = spawnSync('docker', ['compose', '-f', 组合文件, 'down'], { encoding: 'utf8', timeout: 120000, env: 环境 ?? process.env });
  return 结果.status === 0;
}

async function 准备数据库() {
  const 数据库 = 解析数据库地址();
  if (!数据库) return { 可用: false, 环境缺失: true, 说明: '缺少 GTA6_DATABASE_URL，请在 .env 里配好数据库连接串' };
  if (await 能连数据库(数据库.主机, 数据库.端口)) return { 可用: true, 数据库, 自己启动: false };
  const docker有 = spawnSync('docker', ['--version'], { encoding: 'utf8', timeout: 20000 }).status === 0;
  if (!docker有) return { 可用: false, 环境缺失: true, 说明: `本机没有 Docker，数据库 ${数据库.主机}:${数据库.端口} 也连不上。装好 Docker Desktop 或直接起一个 PostgreSQL 实例。` };
  if (!docker守護进程可用()) return { 可用: false, 环境缺失: true, 说明: 'Docker Desktop 未启动：请先打开 Docker Desktop，等托盘图标变绿后再跑门禁。' };
  const 拉起 = 启动数据库(数据库);
  if (!拉起.ok) return { 可用: false, 环境缺失: true, 说明: `容器 ${容器名} 起不来：${拉起.原因}` };
  等待健康(数据库);
  if (await 能连数据库(数据库.主机, 数据库.端口, 3000)) return { 可用: true, 数据库, 自己启动: true, 环境: 拉起.环境 };
  return { 可用: false, 环境缺失: true, 说明: `容器 ${容器名} 起来了但 ${数据库.主机}:${数据库.端口} 还连不上，等健康检查通过后手动复跑。` };
}

function 跑一道(步骤) {
  const 开始 = Date.now();
  const 结果 = spawnSync(步骤.命令[0], 步骤.命令.slice(1), {
    encoding: 'utf8',
    timeout: 步骤.超时秒 * 1000,
    maxBuffer: 64 * 1024 * 1024,
    shell: false
  });
  const 耗时秒 = (Date.now() - 开始) / 1000;
  const 输出 = `${结果.stdout ?? ''}\n${结果.stderr ?? ''}`;
  const 退出码 = 结果.status === null ? 124 : 结果.status;
  return { 耗时秒, 退出码, 输出, 指标: 解析指标(步骤.编号, 输出) };
}

async function 跑全部门禁() {
  mkdirSync(输出目录, { recursive: true });
  const 全部结果 = [];
  let 数据库环境 = null;
  let 数据库自启 = false;
  console.log(`门禁开始 ${new Date().toLocaleString()} HEAD ${短码()}`);
  for (const 步骤 of 步骤表) {
    if (跳过集合.has(步骤.编号)) {
      全部结果.push({ 编号: 步骤.编号, 名称: 步骤.名称, 状态: '跳过', 耗时秒: 0, 指标: {}, 摘要: '' });
      console.log(`[跳过] ${步骤.编号} ${步骤.名称}`);
      continue;
    }
    if (步骤.清浏览器) 清理旧临时配置目录();
    let 环境缺失 = false;
    let 说明 = '';
    if (步骤.数据库) {
      const 准备 = await 准备数据库();
      if (!准备.可用) {
        环境缺失 = true;
        说明 = 准备.说明;
        console.log(`[环境缺失] ${步骤.编号} ${步骤.名称}：${说明}`);
        全部结果.push({ 编号: 步骤.编号, 名称: 步骤.名称, 状态: 判定状态({ 环境缺失 }), 耗时秒: 0, 指标: {}, 摘要: 说明 });
        continue;
      }
      数据库环境 = 准备.环境 ?? null;
      数据库自启 = 准备.自己启动 = 准备.自己启动 === true;
    }
    console.log(`[开始] ${步骤.编号} ${步骤.名称}`);
    const 结果 = 跑一道(步骤);
    const 状态 = 判定状态({ 退出码: 结果.退出码, 环境缺失 });
    const 汇总行 = {
      编号: 步骤.编号,
      名称: 步骤.名称,
      状态,
      耗时秒: 结果.耗时秒,
      退出码: 结果.退出码,
      指标: 结果.指标,
      摘要: 状态 === '通过' ? '' : 截取摘要(结果.输出)
    };
    全部结果.push(汇总行);
    console.log(`[${状态}] ${步骤.编号} ${步骤.名称} ${结果.耗时秒.toFixed(1)}s`);
    if (状态 !== '通过') console.log(截取摘要(结果.输出));
    if (步骤.清浏览器) 杀残留取证浏览器();
  }
  if (数据库自启 && !有开关('--保留数据库')) 停止数据库(数据库环境);
  const 汇总结果 = 汇总(全部结果);
  const 报告 = {
    时间: new Date().toISOString(),
    HEAD: 短码(),
    跳过: [...跳过集合],
    步骤: 全部结果,
    汇总: 汇总结果
  };
  const 时间 = 时间戳();
  writeFileSync(resolve(输出目录, `${时间}.json`), JSON.stringify(报告, null, 2), 'utf8');
  const 表 = 渲染总表(全部结果);
  const 错误段 = 全部结果
    .filter(项 => 项.状态 === '失败' || 项.状态 === '环境缺失')
    .map(项 => `### ${项.编号} ${项.名称}（${项.状态}）\n\n\`\`\`\n${项.摘要}\n\`\`\``)
    .join('\n\n');
  writeFileSync(resolve(输出目录, `${时间}.md`), `# 门禁报告 ${报告.时间}\n\nHEAD：${报告.HEAD}\n\n${表}\n\n${错误段}\n`, 'utf8');
  console.log(`\n${表}`);
  console.log(`\n报告：临时文件/门禁/${时间}.json 与 .md`);
  if (汇总结果.总结论 === '失败') process.exitCode = 1;
}

function 列历史() {
  if (!existsSync(输出目录)) {
    console.log('还没有门禁记录，先跑一次 node scripts/门禁.mjs');
    return;
  }
  const 文件们 = readdirSync(输出目录).filter(名 => 名.endsWith('.json')).sort().reverse().slice(0, 12);
  if (!文件们.length) {
    console.log('还没有门禁记录，先跑一次 node scripts/门禁.mjs');
    return;
  }
  const 头 = '| 时间 | HEAD | 1 类型 | 2 测试 | 3 风格 | 4 浏览器 | 5 联机 | 6 数据库 | 7 构建 | 8 Vue | 9 穿模 | 测试条数 | 构建体积 |';
  const 分隔 = '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |';
  const 行 = 文件们.map(名 => {
    let 报告;
    try { 报告 = JSON.parse(readFileSync(resolve(输出目录, 名), 'utf8')); } catch { return null; }
    const 取 = 编号 => 报告.步骤?.find(项 => 项.编号 === 编号)?.状态 ?? '—';
    const 测试 = 报告.步骤?.find(项 => 项.编号 === 2)?.指标?.测试条数 ?? '—';
    const 体积 = 报告.步骤?.find(项 => 项.编号 === 7)?.指标?.构建体积 ?? '—';
    const 时间 = String(报告.时间 ?? 名).replace('T', ' ').slice(0, 19);
    return `| ${时间} | ${报告.HEAD ?? '—'} | ${取(1)} | ${取(2)} | ${取(3)} | ${取(4)} | ${取(5)} | ${取(6)} | ${取(7)} | ${取(8)} | ${取(9)} | ${测试} | ${体积} |`;
  }).filter(Boolean);
  console.log([头, 分隔, ...行].join('\n'));
}

if (历史模式) 列历史();
else await 跑全部门禁();
