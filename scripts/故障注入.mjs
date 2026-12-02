import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';

const 场景 = process.argv.includes('--全部') ? '全部' : (process.argv[process.argv.indexOf('--场景') + 1] || '全部');
const 服务端口 = Number(process.env.GTA6_FAULT_PORT || 8799);
process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const require = createRequire(import.meta.url);
const tsx = require.resolve('tsx/esm/api');
const { tsImport } = await import(pathToFileURL(tsx).href);
const 结果 = [];
const 记 = (场景名, 通过, 说明, 明细 = {}) => {
  结果.push({ 场景: 场景名, 通过, 说明, 明细 });
  console.log(`${通过 ? '通过' : '失败'} · ${场景名} · ${说明}`, JSON.stringify(明细));
};

async function 跑协议场景() {
  const { WebSocket } = await import('ws');
  const 目录 = resolve('临时文件/故障注入');
  mkdirSync(目录, { recursive: true });
  const 服务 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], {
    stdio: 'ignore',
    env: { ...process.env, PORT: String(服务端口), GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve(目录, '协议.sqlite'), LEONIDA_LOG: '' }
  });
  const 关闭 = () => { try { execSync(`taskkill /PID ${服务.pid} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {} };
  try {
    let 就绪 = false;
    for (let 次 = 0; 次 < 80 && !就绪; 次++) {
      await new Promise(r => setTimeout(r, 250));
      try { const 响应 = await fetch(`http://127.0.0.1:${服务端口}/api/health`, { signal: AbortSignal.timeout(600) }); 就绪 = 响应.status > 0; } catch {}
    }
    if (!就绪) throw new Error('服务未就绪');
    const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
    const token = 本地账号桥().sign('11111111-1111-4111-8111-111111111111', 'FAULT_TEST');

    const 连接 = () => new Promise((resolve连接, reject连接) => {
      const ws = new WebSocket(`ws://127.0.0.1:${服务端口}/world`);
      const 消息 = [];
      ws.on('message', 原始 => { try { 消息.push(JSON.parse(原始.toString())); } catch { 消息.push({ type: '非JSON' }); } });
      ws.on('open', () => resolve连接({ ws, 消息 }));
      ws.on('error', reject连接);
    });
    const 等 = 毫秒 => new Promise(r => setTimeout(r, 毫秒));

    const 甲 = await 连接();
    甲.ws.send('x'.repeat(9000));
    await 等(300);
    甲.ws.send(JSON.stringify({ type: 'input' }));
    await 等(300);
    甲.ws.send(JSON.stringify({ type: '根本不存在' }));
    await 等(300);
    const 拒收数 = 甲.消息.filter(项 => 项.code === 'BAD_MESSAGE').length;
    记('坏协议-超长/缺字段/未知类型', 拒收数 === 3 && 甲.ws.readyState === 甲.ws.OPEN, '三条坏消息都被拒收且连接保持可用', { 拒收数, 连接状态: 甲.ws.readyState });
    甲.ws.send(JSON.stringify({ type: 'ping', clientTime: Date.now() }));
    await 等(400);
    const 有Pong = 甲.消息.some(项 => 项.type === 'pong');
    记('坏协议-连接仍可用', 有Pong, '坏消息之后 ping 仍能收到 pong', { 收到pong: 有Pong });
    甲.ws.close();

    const 乙 = await 连接();
    乙.ws.send(JSON.stringify({ type: 'hello', token, 协议版本: 1 }));
    await 等(600);
    const 版本错误 = 乙.消息.some(项 => 项.code === 'PROTOCOL_MISMATCH');
    记('坏协议-版本不匹配', 版本错误, '版本不符回 PROTOCOL_MISMATCH 并断开该连接', { 消息: 乙.消息.map(项 => 项.type) });
    乙.ws.close();

    const 丙 = await 连接();
    丙.ws.send(JSON.stringify({ type: 'hello', token, 协议版本: 9 }));
    await 等(1500);
    const 欢迎 = 丙.消息.find(项 => 项.type === 'welcome');
    记('坏协议-之后正常会话', Boolean(欢迎), '同端口重新建立连接并拿到 welcome 快照', { 玩家: 欢迎?.playerId ?? null, 快照字段: 欢迎?.snapshot ? Object.keys(欢迎.snapshot).slice(0, 6) : [] });
    丙.ws.close();
  } finally {
    关闭();
  }
}

async function 跑快照场景() {
  const { 校验世界快照 } = await tsImport(pathToFileURL(resolve('shared/domain/快照校验.ts')).href, import.meta.url);
  const 正常快照 = { tick: 1, serverTime: Date.now(), self: { position: { x: 0, y: 0, z: 0 }, cash: 500, health: 100, 收藏: [] }, players: [{ id: 'a', position: { x: 0, y: 0, z: 0 } }], entities: [], missions: [] };
  const 用例 = [
    ['正常快照', 正常快照, true],
    ['不是对象', '字符串', false],
    ['缺 tick', { players: [], entities: [] }, false],
    ['玩家列表不是数组', { tick: 1, players: {}, entities: [] }, false],
    ['坐标非有限数', { ...正常快照, self: { position: { x: Number.NaN, z: 0 } } }, false],
    ['坐标越界', { ...正常快照, self: { position: { x: 1e9, z: 0 } } }, false],
    ['现金不是数字', { ...正常快照, self: { cash: '很多', position: { x: 0, z: 0 } } }, false],
    ['文本超长', { ...正常快照, self: { displayName: 'x'.repeat(400), position: { x: 0, z: 0 } } }, false],
    ['实体超量', { ...正常快照, entities: new Array(5000).fill({}) }, false]
  ];
  for (const [名称, 快照, 期望] of 用例) {
    const 结果项 = 校验世界快照(快照);
    记(`坏快照-${名称}`, 结果项.ok === 期望, 期望 ? '应通过' : `应拒收（${结果项.原因 ?? ''}）`, { 拒收原因: 结果项.原因 ?? null, 明细: 结果项.明细 ?? null });
  }
}

async function 跑模型场景() {
  const { 容错加载, 占位人物, 占位车辆 } = await tsImport(pathToFileURL(resolve('client/world/js/资产容错.js')).href, import.meta.url);
  const 人物 = await 容错加载({ 名称: '/models/Lucia.glb', 加载: async () => { throw new Error('404 Not Found'); }, 造占位: () => ({ scene: 占位人物('lucia'), animations: [] }) });
  记('坏模型-人物', 人物.占位 === true && 人物.值.scene.name === '占位人物:lucia', '加载失败改用占位人物并记警告', { 原因: 人物.原因, 占位名: 人物.值.scene.name, 动画数: 人物.值.animations.length });
  const 车辆 = await 容错加载({ 名称: '/models/CarConcept.glb', 加载: async () => { throw new Error('模型损坏'); }, 造占位: () => 占位车辆() });
  记('坏模型-车辆', 车辆.占位 === true && 车辆.值.轮组.length === 4, '加载失败改用占位车辆并保留四个轮位', { 原因: 车辆.原因, 轮数: 车辆.值.轮组.length, 容器名: 车辆.值.容器.name });
}

async function 跑音频场景() {
  const { 容错执行 } = await tsImport(pathToFileURL(resolve('client/world/js/资产容错.js')).href, import.meta.url);
  let 成功次数 = 0;
  const 坏 = 容错执行({ 名称: 'gunshot', 执行: () => { throw new Error('解码失败'); } });
  const 好 = 容错执行({ 名称: 'footstep', 执行: () => { 成功次数 += 1; return 'ok'; } });
  记('坏音频-单项失败', 坏 === null && 好 === 'ok' && 成功次数 === 1, '一条音源失败只跳过它，其它音源照常播放', { 坏结果: 坏, 好结果: 好 });
}

async function 跑日志样例() {
  const { 分级日志, 解析日志开关 } = await tsImport(pathToFileURL(resolve('shared/domain/日志.ts')).href, import.meta.url);
  const 行们 = [];
  const 日志 = new 分级日志({ 开关: 解析日志开关('玩法:追踪'), 输出: 文本 => 行们.push(文本), 时钟: () => 1_700_000_000_000 });
  日志.错误('经济', '购买被拒', { 物品: 'weapon_pistol', 原因: 'INSUFFICIENT_FUNDS' });
  日志.警告('资产', '资产加载失败改用占位', { 资产: '/models/Lucia.glb', 原因: '404' });
  日志.信息('任务', '任务完成', { 玩家: '11111111-1111-4111-8111-111111111111', 任务: 'd03-01' });
  日志.追踪('玩法', '台球击球', { 力度: 0.62, 角度: 1.2 });
  日志.追踪('经济', '奖励发放', { 奖励: 50 });
  const 脱敏样例 = new 分级日志({ 开关: 解析日志开关('连接:追踪'), 输出: () => {}, 时钟: () => 1 });
  脱敏样例.追踪('连接', '握手', { token: 'eyJhbGciOi...', 会话: 'abc', password: 'x'.repeat(20), 玩家: 'u1' });
  const 脱敏条目 = 脱敏样例.条目()[0];
  记('日志四级', 行们.length === 4 && 行们.some(行 => 行.includes('[追踪]')), '错误/警告/信息=默认可见，追踪只对开着的模块可见', { 可见行数: 行们.length, 行们 });
  记('日志脱敏', 脱敏条目?.字段.token === '[已脱敏]' && 脱敏条目?.字段.会话 === '[已脱敏]' && 脱敏条目?.字段.password === '[已脱敏]' && 脱敏条目?.字段.玩家 === 'u1', '令牌/会话/密码被替换为占位，普通字段保留', { 字段: 脱敏条目?.字段 });
}

const 场景表 = { 协议: 跑协议场景, 快照: 跑快照场景, 模型: 跑模型场景, 音频: 跑音频场景, 日志: 跑日志样例 };
try {
  const 执行表 = 场景 === '全部' ? Object.values(场景表) : 场景.split(',').map(名 => 场景表[名]).filter(Boolean);
  if (!执行表.length) throw new Error(`未知场景 ${场景}`);
  for (const 执行 of 执行表) await 执行();
} catch (错误) {
  记('异常', false, String(错误?.message || 错误));
}
const 失败 = 结果.filter(项 => !项.通过).length;
console.log(`\n合计 ${结果.length} 项，通过 ${结果.length - 失败}，失败 ${失败}`);
process.exitCode = 失败 > 0 ? 1 : 0;
