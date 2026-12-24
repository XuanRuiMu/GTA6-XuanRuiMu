import express from 'express';
import type { Response } from 'express';
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { WebSocketServer, type WebSocket } from 'ws';
import { 解析客户端消息, 协议版本, 协议兼容, type 服务端消息 } from '../../shared/protocol/消息协议.js';
import { 反馈不存在原因, 反馈列表上限, 反馈已处理原因, 反馈频繁原因, 生成反馈列表, 统计未读 } from '../../shared/domain/反馈领域.js';
import { 世界房间, 乘车拒绝文案键, type 快照恢复, type 乘车拒绝码 } from '../world/世界房间.js';
import { 区域天气引擎, 解析天气覆盖 } from '../../shared/domain/区域天气.js';
import { 取预设起始分钟 } from '../../shared/domain/世界时钟.js';
import { 自动存档槽位 } from '../../shared/domain/存档.js';
import { 登车拒绝文本键 } from '../../shared/domain/登车载具.js';
import type { 座位标识 } from '../../shared/domain/载具锚点.js';
import { 转账拒绝文案键 } from '../../shared/domain/转账领域.js';
import { 队伍拒绝文案键 } from '../../shared/domain/队伍领域.js';
import { type 账号桥, type 会话用户 } from '../persistence/账号桥接.js';
import { 装配持久化 } from '../persistence/持久化装配.js';
import { 建规范快照, 还原玩家存档, type 存档库 } from '../persistence/存档库.js';
import type { 玩家存档 } from '../../shared/domain/玩家状态.js';
import { 入账 as 账户入账 } from '../../shared/domain/经济领域.js';
import { 创建账号应用, type 账号接口依赖 } from './账号接口.js';
import { 创建账号事件处理器 } from './账号事件.js';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';

const 语音合成超时毫秒 = 15000;
const 语音合成最大输出字节 = 1024 * 1024;
const 语音限流每分钟次数 = 10;
const 语音限流窗口毫秒 = 60000;
const 语音限流清理间隔毫秒 = 60000;
const 语音缓存条数上限 = 50;
const 语音缓存字节上限 = 20 * 1024 * 1024;
const 语音文本最大长度 = 200;
const 语音音色最大长度 = 64;
const 语音日志文本长度 = 50;
const 默认音色 = 'zh-CN-XiaoxiaoNeural';
const 近战动作表: ReadonlySet<string> = new Set(['combat:melee', 'combat:guard', 'combat:dodge', 'combat:grab', 'combat:release', 'combat:escape', 'combat:execute']);
const 重开拒绝文本键: Readonly<Record<string, string>> = Object.freeze({
  MISSION_RESTART_NOT_FOUND: '任务.重开.无此任务',
  MISSION_RESTART_NOT_COMPLETED: '任务.重开.仅限已完成',
  MISSION_RESTART_BUSY: '任务.重开.已有任务',
  MISSION_RESTART_UNSUPPORTED: '任务.重开.不支持'
});
function 座位参数(值: unknown): 座位标识 | undefined {
  if (值 === 'driver' || 值 === 'passenger' || 值 === 'left' || 值 === 'rear') return 值;
  return undefined;
}

const 队伍动作表: ReadonlySet<string> = new Set(['invite', 'accept', 'room:decline', 'room:leave', 'room:kick', 'room:transfer', 'player:interact']);
const 载具动作键: Readonly<Record<string, string>> = Object.freeze({
  STORAGE_TOO_FAR: '载具.拒绝.载具不在附近',
  STORAGE_OCCUPIED: '载具.拒绝.载具被占用',
  STORAGE_NOT_OPEN: '载具.拒绝.储物未打开',
  STORAGE_UNKNOWN_ITEM: '载具.拒绝.未知物品',
  STORAGE_INVALID_COUNT: '载具.拒绝.件数非法',
  STORAGE_NOT_OWNED: '载具.拒绝.未拥有',
  STORAGE_FULL_GRID: '载具.拒绝.超出格数',
  STORAGE_FULL_COUNT: '载具.拒绝.超出件数',
  STORAGE_OVER_WEIGHT: '载具.拒绝.超出载重',
  STORAGE_NOT_ENOUGH: '载具.拒绝.数量不足',
  STORAGE_CARRY_FULL: '载具.拒绝.携行已满',
  STORAGE_BACKPACK_FULL: '载具.拒绝.背包已满',
  VEHICLE_NOT_FOUND: '载具.拒绝.载具不在附近',
  TOO_FAR: '载具.拒绝.载具不在附近',
  NO_DRIVER: '载具.拒绝.车里没人',
  CARJACK_REJECTED: '载具.拒绝.无法抢车',
  CARJACK_COOLDOWN: '载具.拒绝.抢车冷却',
  DRIVER_BUSY: '载具.拒绝.司机晃不过神',
  GARAGE_NO_VEHICLE: '车库.拒绝.无此载具',
  GARAGE_NOT_OWNER: '车库.拒绝.非本人载具',
  GARAGE_FULL: '车库.拒绝.车位已满',
  GARAGE_ALREADY_STORED: '车库.拒绝.已在车库',
  GARAGE_NOT_STORED: '车库.拒绝.不在车库',
  GARAGE_STOLEN: '车库.拒绝.载具被盗',
  GARAGE_TOO_FAR: '车库.拒绝.不在车库范围',
  GARAGE_NOT_ENOUGH_CASH: '车库.拒绝.现金不足',
  GARAGE_COOLDOWN: '车库.拒绝.召唤冷却',
  GARAGE_NO_ROAD: '车库.拒绝.附近无道路',
  GARAGE_IN_USE: '车库.拒绝.载具使用中',
  MOD_UNKNOWN_PART: '改装.拒绝.未知部件',
  MOD_INCOMPATIBLE: '改装.拒绝.不兼容',
  MOD_MAX_LEVEL: '改装.拒绝.已满级',
  MOD_NOT_ENOUGH_CASH: '改装.拒绝.现金不足',
  MOD_NOTHING_TO_REMOVE: '改装.拒绝.无可拆',
  MOD_NOT_OWNER: '改装.拒绝.非本人载具'
});
function 判近战动作(动作: string): boolean {
  return 近战动作表.has(动作);
}

interface 连接状态 { id?: string; 已认证: boolean; 认证中: boolean; 会话令牌?: string }
const 玩法日志 = (级别: 'info' | 'warn' | 'error', 事件: string, 细节: Record<string, unknown> = {}) => console[级别](`[世界] ${事件} ${JSON.stringify(细节)}`);

export function 创建应用(options: { 桥?: 账号桥; 房间?: 世界房间; 存档库?: 存档库; 账号接口?: Partial<账号接口依赖>; 语音合成?: (文本: string, 音色: string) => Promise<Buffer>; 语音限流上限?: number; 反馈操作间隔毫秒?: number } = {}) {
  const app = express();
  const 账号模式 = process.env.GTA6_ACCOUNT_MODE ?? (process.env.GTA6_DATABASE_URL || process.env.DATABASE_URL ? 'shared' : 'local');
  if (!['shared', 'local'].includes(账号模式)) throw new Error('GTA6_ACCOUNT_MODE_INVALID');
  const { 桥, 存档库 } = 装配持久化({ 桥: options.桥, 存档库: options.存档库, 账号模式: 账号模式 as 'shared' | 'local', 日志: 玩法日志 });
  void Promise.resolve(桥.重置在线?.()).catch(() => 玩法日志('warn', '在线状态清理失败'));
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));
  app.get('/readyz', (_req, res) => res.status(200).json({ status: 'ok', version: 协议版本, 存档: { 失败次数: 存档失败统计.总数, 按错误码: { ...存档失败统计.按错误码 }, 最后错误: 存档失败统计.最后 } }));
  app.get('/health', (_req, res) => res.status(200).json({ status: 'ok' }));
  app.use('/nei-bu/zhang-hao', 创建账号事件处理器({
    内部令牌: (process.env.INTERNAL_TOKEN || '').trim(),
    记录: (事件, 详情) => 玩法日志('info', 事件, 详情)
  }));
  const 语音目录 = join(process.cwd(), '临时文件', '语音');
  mkdirSync(语音目录, { recursive: true });
  const 音色白名单 = new Set(['zh-CN-XiaoxiaoNeural', 'zh-CN-YunxiNeural', 'zh-CN-YunjianNeural', 'zh-CN-XiaoyiNeural', 'en-US-AriaNeural', 'en-US-GuyNeural', 'ja-JP-NanamiNeural', 'ko-SunHiNeural']);
  const 记录语音日志 = (级别: 'info' | 'warn' | 'error', 事件: string, 细节: Record<string, unknown>): void => {
    console[级别](`[语音] ${事件} ${JSON.stringify(细节)}`);
  };
  const 截短日志文本 = (原文: string): string => 原文.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').slice(0, 语音日志文本长度);
  const 语音错误响应 = (res: Response, 状态码: number, code: string, messageKey: string): void => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(状态码).json({ cheng_gong: false, shu_ju: null, code, message: messageKey, messageKey });
  };
  const 语音限流上限 = options.语音限流上限 !== undefined && Number.isInteger(options.语音限流上限) && options.语音限流上限 > 0 ? options.语音限流上限 : 语音限流每分钟次数;
  const 语音限流窗口 = new Map<string, { 开始: number; 次数: number }>();
  const 占用语音配额 = (限流键: string): boolean => {
    const 当前时间 = Date.now();
    const 已有记录 = 语音限流窗口.get(限流键);
    if (!已有记录 || 当前时间 - 已有记录.开始 >= 语音限流窗口毫秒) {
      语音限流窗口.set(限流键, { 开始: 当前时间, 次数: 1 });
      return false;
    }
    if (已有记录.次数 >= 语音限流上限) return true;
    已有记录.次数 += 1;
    return false;
  };
  const 限流清理定时器 = setInterval(() => {
    const 当前时间 = Date.now();
    for (const [限流键, 已有记录] of 语音限流窗口) if (当前时间 - 已有记录.开始 >= 语音限流窗口毫秒) 语音限流窗口.delete(限流键);
  }, 语音限流清理间隔毫秒);
  限流清理定时器.unref();
  const 语音缓存 = new Map<string, Buffer>();
  let 语音缓存字节 = 0;
  const 语音缓存键 = (音色: string, 文本: string): string => `${音色}\u0000${文本}`;
  const 读取语音缓存 = (键: string): Buffer | undefined => {
    const 已有音频 = 语音缓存.get(键);
    if (已有音频 === undefined) return undefined;
    语音缓存.delete(键);
    语音缓存.set(键, 已有音频);
    return 已有音频;
  };
  const 写入语音缓存 = (键: string, 音频: Buffer): void => {
    if (音频.byteLength > 语音缓存字节上限) return;
    const 已有音频 = 语音缓存.get(键);
    if (已有音频) {
      语音缓存.delete(键);
      语音缓存字节 -= 已有音频.byteLength;
    }
    while (语音缓存.size >= 语音缓存条数上限 || 语音缓存字节 + 音频.byteLength > 语音缓存字节上限) {
      const 最旧键 = 语音缓存.keys().next().value;
      if (最旧键 === undefined) break;
      const 最旧音频 = 语音缓存.get(最旧键);
      if (最旧音频 === undefined) break;
      语音缓存.delete(最旧键);
      语音缓存字节 -= 最旧音频.byteLength;
    }
    语音缓存.set(键, 音频);
    语音缓存字节 += 音频.byteLength;
  };
  const 清理临时文件 = (文件: string): void => {
    try { unlinkSync(文件); } catch (错误) { 记录静默异常('语音', '临时文件清理失败', 错误, { 频控: 20 }); }
  };
  const 默认合成语音 = (文本: string, 音色: string): Promise<Buffer> => new Promise<Buffer>((resolve, reject) => {
    const 文件 = join(语音目录, `${randomUUID().replaceAll('-', '')}.mp3`);
    const 脚本 = `import asyncio,edge_tts;async def m():c=edge_tts.Communicate(${JSON.stringify(文本)},${JSON.stringify(音色)});await c.save(${JSON.stringify(文件)});asyncio.run(m())`;
    execFile('python', ['-c', 脚本], { timeout: 语音合成超时毫秒, maxBuffer: 语音合成最大输出字节 }, 错误 => {
      if (错误) { 清理临时文件(文件); reject(new Error('TTS_FAILED')); return; }
      readFile(文件).then(音频 => { 清理临时文件(文件); resolve(音频); }, () => { 清理临时文件(文件); reject(new Error('TTS_FAILED')); });
    });
  });
  const 合成语音 = options.语音合成 ?? 默认合成语音;
  app.use('/api', async (req, res, next) => {
    let 路径: string;
    try { 路径 = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { return next(); }
    if (req.method !== 'GET' || 路径 !== '/语音/合成') return next();
    const 文本 = String(req.query.text || '').slice(0, 语音文本最大长度);
    const 请求音色 = String(req.query.voice || 默认音色).slice(0, 语音音色最大长度);
    const 授权头 = req.headers.authorization;
    const 令牌值 = typeof 授权头 === 'string' && 授权头.startsWith('Bearer ') ? 授权头.slice(7) : '';
    let 用户: 会话用户 | null = null;
    try {
      const 验证结果 = 令牌值 ? await 桥.验证(令牌值) : null;
      用户 = 验证结果 && 验证结果.ok ? 验证结果.用户 : null;
    } catch {
      记录语音日志('error', '语音鉴权异常', { 音色: 请求音色 });
      语音错误响应(res, 503, 'DEPENDENCY_UNAVAILABLE', '网络错误');
      return;
    }
    const 限流键 = 用户 ? 用户.id : `ip:${req.ip ?? 'unknown'}`;
    if (占用语音配额(限流键)) {
      记录语音日志('warn', '语音合成限流', { 限流键, 音色: 请求音色 });
      语音错误响应(res, 429, 'RATE_LIMITED', '操作频繁');
      return;
    }
    if (!用户) {
      记录语音日志('warn', '语音合成鉴权失败', { 有令牌: 令牌值.length > 0, 来源: req.ip ?? 'unknown' });
      语音错误响应(res, 401, 'AUTHENTICATION_REQUIRED', '认证失败');
      return;
    }
    if (!文本) { res.status(400).json({ cheng_gong: false, code: 'EMPTY_TEXT' }); return; }
    const 音色 = 音色白名单.has(请求音色) ? 请求音色 : 默认音色;
    const 缓存键 = 语音缓存键(音色, 文本);
    const 已缓存音频 = 读取语音缓存(缓存键);
    if (已缓存音频) {
      记录语音日志('info', '语音缓存命中', { 音色, 文本: 截短日志文本(文本), 字节: 已缓存音频.byteLength });
      res.setHeader('Cache-Control', 'no-store');
      res.type('audio/mpeg').send(已缓存音频);
      return;
    }
    let 音频: Buffer;
    try { 音频 = await 合成语音(文本, 音色); } catch {
      记录语音日志('error', '语音合成失败', { 音色, 文本: 截短日志文本(文本), 用户: 用户.id });
      语音错误响应(res, 502, 'TTS_FAILED', '网络错误');
      return;
    }
    if (!Buffer.isBuffer(音频)) {
      记录语音日志('error', '语音合成输出非法', { 音色, 文本: 截短日志文本(文本), 用户: 用户.id });
      语音错误响应(res, 502, 'TTS_FAILED', '网络错误');
      return;
    }
    写入语音缓存(缓存键, 音频);
    记录语音日志('info', '语音合成成功', { 音色, 文本: 截短日志文本(文本), 字节: 音频.byteLength, 用户: 用户.id });
    res.setHeader('Cache-Control', 'no-store');
    res.type('audio/mpeg').send(音频);
  });
  const 共享认证地址 = process.env.GTA6_AUTH_ORIGIN || 'http://127.0.0.1:3200';
  app.use('/api', async (req, res, next) => {
    let 认证路径: string;
    try { 认证路径 = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/api/, ''); } catch { return next(); }
    if (!认证路径.startsWith('/认证/')) return next();
    try {
      const 代理链 = typeof req.headers['x-forwarded-for'] === 'string' ? req.headers['x-forwarded-for'] : req.ip ?? '';
      const 对端可信 = /^(127\.|::1$|::ffff:127\.)/.test(req.socket.remoteAddress ?? '');
      const 真实地址 = 对端可信 && typeof req.headers['x-real-ip'] === 'string' ? req.headers['x-real-ip'] : req.ip ?? '';
      const 上游地址 = 共享认证地址.replace(/\/+$/, '') + req.originalUrl.replace(/^\/api/, '');
      const upstream = await fetch(上游地址, { method: req.method, headers: { ...(req.headers['content-type'] ? { 'content-type': req.headers['content-type'] } : {}), ...(req.headers.authorization ? { authorization: req.headers.authorization } : {}), ...(代理链 ? { 'x-forwarded-for': 代理链 } : {}), ...(真实地址 ? { 'x-real-ip': 真实地址 } : {}) }, ...(req.method === 'GET' || req.method === 'HEAD' ? {} : { body: JSON.stringify(req.body) }) });
      res.status(upstream.status);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
      res.send(Buffer.from(await upstream.arrayBuffer()));
    } catch { res.status(503).json({ cheng_gong: false, shu_ju: null, code: 'AUTH_UPSTREAM_UNAVAILABLE', messageKey: '网络错误' }); }
  });
  const 设置写入时刻 = new Map<string, number>();
  const 取请求用户 = async (req: { headers: Record<string, string | string[] | undefined> }): Promise<会话用户 | null> => {
    const 授权头 = req.headers.authorization;
    const 令牌值 = typeof 授权头 === 'string' && 授权头.startsWith('Bearer ') ? 授权头.slice(7) : '';
    if (!令牌值) return null;
    try { const 验证结果 = await 桥.验证(令牌值); return 验证结果.ok ? 验证结果.用户 : null; } catch { return null; }
  };
  app.get('/api/settings', async (req, res) => {
    const 用户 = await 取请求用户(req);
    res.setHeader('Cache-Control', 'no-store');
    if (!用户) return res.status(401).json({ cheng_gong: false, shu_ju: null, code: 'AUTHENTICATION_REQUIRED', messageKey: '认证失败' });
    const 在线玩家 = room.玩家.get(用户.id);
    if (在线玩家) return res.status(200).json({ cheng_gong: true, shu_ju: 在线玩家.设置 });
    try {
      const 文档 = await 存档库.读取(用户.id);
      const 设置 = 世界房间.规范化设置(文档?.设置) ?? null;
      return res.status(200).json({ cheng_gong: true, shu_ju: 设置 });
    } catch (错误) {
      玩法日志('warn', '设置读取失败', { 用户: 用户.id, 错误码: 存档错误码(错误) });
      return res.status(503).json({ cheng_gong: false, shu_ju: null, code: 'SETTINGS_UNAVAILABLE', messageKey: '网络错误' });
    }
  });
  app.put('/api/settings', async (req, res) => {
    const 用户 = await 取请求用户(req);
    res.setHeader('Cache-Control', 'no-store');
    if (!用户) return res.status(401).json({ cheng_gong: false, shu_ju: null, code: 'AUTHENTICATION_REQUIRED', messageKey: '认证失败' });
    const 设置 = 世界房间.规范化设置((req.body as { 设置?: unknown } | null)?.设置);
    if (!设置) return res.status(400).json({ cheng_gong: false, shu_ju: null, code: 'SETTINGS_INVALID', messageKey: '操作失败' });
    const 玩家 = room.玩家.get(用户.id);
    if (!玩家) return res.status(409).json({ cheng_gong: false, shu_ju: null, code: 'SETTINGS_OFFLINE', messageKey: '离线' });
    const 现在 = Date.now();
    const 上次 = 设置写入时刻.get(用户.id);
    if (上次 !== undefined && 现在 - 上次 < 设置写入间隔毫秒) return res.status(429).json({ cheng_gong: false, shu_ju: null, code: 'RATE_LIMITED', messageKey: '操作频繁' });
    设置写入时刻.set(用户.id, 现在);
    if (设置写入时刻.size > 1024) {
      for (const [键, 时刻] of 设置写入时刻) if (现在 - 时刻 > 60000) 设置写入时刻.delete(键);
    }
    玩家.设置 = 设置;
    标脏(用户.id);
    return res.status(200).json({ cheng_gong: true, shu_ju: 设置 });
  });
  const sockets = new Map<WebSocket, 连接状态>();
  const 在线账号 = (): string[] => [...new Set([...sockets.values()].map(状态 => 状态.id).filter((id): id is string => typeof id === 'string'))];
  const 已在线 = (id: string): boolean => [...sockets.values()].some(状态 => 状态.id === id);
  const 在线写入链 = new Map<string, Promise<void>>();
  const 写入在线状态 = (id: string, online: boolean): Promise<void> => {
    if (!桥.设置在线) return Promise.resolve();
    const 上一步 = 在线写入链.get(id) ?? Promise.resolve();
    const 本步 = 上一步.then(async () => {
      try {
        await 桥.设置在线?.(id, online);
      } catch (错误) {
        玩法日志('warn', '在线状态写入失败', { 原因: 错误 instanceof Error ? 错误.message : '未知错误', 在线: online });
      }
    });
    在线写入链.set(id, 本步);
    void 本步.finally(() => { if (在线写入链.get(id) === 本步) 在线写入链.delete(id); });
    return 本步;
  };
  const 连接人数 = new Map<string, number>();
  const 标记在线 = (id: string): void => {
    const 人数 = (连接人数.get(id) ?? 0) + 1;
    连接人数.set(id, 人数);
    if (人数 === 1) void 写入在线状态(id, true);
  };
  const 标记离线 = (id: string): Promise<void> => {
    const 人数 = Math.max(0, (连接人数.get(id) ?? 1) - 1);
    if (人数 > 0) { 连接人数.set(id, 人数); return Promise.resolve(); }
    连接人数.delete(id);
    if (已在线(id)) return Promise.resolve();
    return 写入在线状态(id, false);
  };
  const 账号接口 = 创建账号应用({ 验证令牌: async (token: string) => { const 验证结果 = await 桥.验证(token); return 验证结果.ok ? 验证结果.用户 : null; }, 查资料: 桥.查资料, 查好友: 桥.查好友, 保存签名: 桥.保存签名, 读存档: id => 存档库.读取(id), 在线查询: 已在线, ...options.账号接口 });
  app.use(账号接口.app);
  const 存档错误码 = (错误: unknown): string => {
    const 码 = (错误 as { code?: unknown } | null)?.code;
    if (typeof 码 === 'string' && /^[A-Z0-9_]{2,32}$/.test(码)) return 码;
    const 消息 = 错误 instanceof Error ? 错误.message : '';
    for (const 网络码 of ['ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'ETIMEDOUT', 'EHOSTUNREACH', 'EPIPE']) if (消息.includes(网络码)) return 网络码;
    return 错误 instanceof Error && 错误.name === 'AbortError' ? 'TIMEOUT' : 'UNKNOWN';
  };
  const 存档失败统计 = { 总数: 0, 按错误码: {} as Record<string, number>, 最后: null as { 错误码: string; 时间: number } | null };
  const 设置写入间隔毫秒 = 300;
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/world', maxPayload: 64 * 1024 });
  const room = options.房间 ?? new 世界房间();
  const 区域天气 = new 区域天气引擎({ 种子: 91357, 季节日程: process.env.GTA6_季节日程, 游戏分钟: 取预设起始分钟('golden') });
  区域天气.设置覆盖(解析天气覆盖(process.env.GTA6_天气覆盖));
  let 区域天气上次 = Date.now();
  const 挂区域天气 = (快照: ReturnType<typeof room.快照>): ReturnType<typeof room.快照> => {
    const 现在 = Date.now();
    区域天气.推进(Math.max(0, (现在 - 区域天气上次) / 1000));
    区域天气上次 = 现在;
    快照.room = { ...(快照.room ?? {}), 区域天气: 区域天气.快照() };
    return 快照;
  };
  const 写世界文档 = async (): Promise<void> => {
    await 存档库.写入世界(room.id, room.世界载具快照());
  };
  const 写世界若脏 = async (): Promise<void> => {
    if (!room.世界载具需保存()) return;
    room.取并清除世界载具脏();
    await 写世界文档();
  };
  const 世界就绪 = (async () => {
    try {
      await 存档库.准备();
      const 文档 = await 存档库.读取世界(room.id);
      if (文档) room.应用世界载具(文档.载具);
    } catch (错误) {
      玩法日志('warn', '世界载具快照加载失败', { 房间: room.id, 原因: 错误 instanceof Error ? 错误.message : '未知错误' });
    }
  })();
  if (process.env.GTA6_MOVE_PROBE) app.get('/debug/move-probe', (_req, res) => res.status(200).json({ status: 'ok', 记录: room.取移动探针() }));
  if (process.env.GTA6_天气调度) app.post('/debug/weather', (req, res) => {
    const 体 = (req.body ?? {}) as Record<string, unknown>;
    const 区域 = typeof 体.区域 === 'string' ? 体.区域 : '';
    const 天气 = typeof 体.天气 === 'string' ? 体.天气 : '';
    if (区域 && 天气) {
      if (!区域天气.设定区域天气(区域 as Parameters<typeof 区域天气.设定区域天气>[0], 天气 as Parameters<typeof 区域天气.设定区域天气>[1])) return res.status(400).json({ status: 'error', 原因: '未知区域或天气' });
    }
    if (体.飓风 === null) 区域天气.结束飓风();
    else if (typeof 体.飓风 === 'string' && 体.飓风) 区域天气.启用飓风(体.飓风 as Parameters<typeof 区域天气.启用飓风>[0], Number.isFinite(体.强度) ? Number(体.强度) : 1);
    return res.status(200).json({ status: 'ok', 快照: 区域天气.快照() });
  });
  room.离线存档保存 = (id, save) => { 入队(async () => { await 落库离线(id, save); }, '存档失败', { 用户: id, 来源: '离线' }); };
  room.资金变动提交 = ids => { for (const id of ids) 标脏(id); };
  const 保存反馈 = 桥.保存反馈 ? 桥.保存反馈.bind(桥) : null;
  const 读取反馈 = 桥.读取反馈 ? 桥.读取反馈.bind(桥) : null;
  const 撤回反馈 = 桥.撤回反馈 ? 桥.撤回反馈.bind(桥) : null;
  const 标记反馈已读 = 桥.标记反馈已读 ? 桥.标记反馈已读.bind(桥) : null;
  const 反馈操作间隔毫秒 = options.反馈操作间隔毫秒 !== undefined && Number.isFinite(options.反馈操作间隔毫秒) && options.反馈操作间隔毫秒 >= 0 ? options.反馈操作间隔毫秒 : 800;
  const 反馈操作时刻 = new Map<string, number>();
  const 允许反馈操作 = (id: string): boolean => {
    const 现在 = Date.now();
    const 上次 = 反馈操作时刻.get(id);
    if (上次 !== undefined && 现在 - 上次 < 反馈操作间隔毫秒) return false;
    反馈操作时刻.set(id, 现在);
    if (反馈操作时刻.size > 1024) {
      for (const [键, 时刻] of 反馈操作时刻) if (现在 - 时刻 > 60_000) 反馈操作时刻.delete(键);
    }
    return true;
  };
  const 反馈拒绝 = (socket: WebSocket, action: string, code: string, 原因?: string, 编号?: string): void => {
    send(socket, { type: 'action:rejected', code, messageKey: '操作失败', action, ...(原因 === undefined ? {} : { 原因 }), ...(编号 === undefined ? {} : { 编号 }) });
  };
  const 反馈异常 = (事件: string, 用户: string, 错误: unknown): void => {
    玩法日志('error', 事件, { 用户, 原因: 错误 instanceof Error ? 错误.message : '未知错误' });
  };
  const 反馈落库任务 = new Set<Promise<boolean>>();
  room.反馈落库 = 记录 => {
    const 任务 = (async () => {
      if (!保存反馈) { 玩法日志('warn', '反馈落库不可用', { 编号: 记录.编号 }); return false; }
      try {
        await 保存反馈(记录);
        return true;
      } catch (错误) {
        玩法日志('error', '反馈落库失败', { 编号: 记录.编号, 原因: 错误 instanceof Error ? 错误.message : '未知错误' });
        return false;
      }
    })();
    反馈落库任务.add(任务);
    void 任务.finally(() => 反馈落库任务.delete(任务));
    return 任务;
  };
  let 已关闭 = false;
  let 关闭Promise: Promise<void> | null = null;
  const 清理任务 = new Set<Promise<void>>();
  const send = (socket: WebSocket, message: 服务端消息) => !已关闭 && socket.readyState === socket.OPEN && socket.send(JSON.stringify(message));
  const flush = () => {
    if (已关闭) return;
    for (const [socket, state] of sockets) {
      if (state.id) {
        const events = room.取出事件(state.id);
        send(socket, { type: 'snapshot', ...挂区域天气(room.快照(state.id)), events });
      }
    }
  };
  let 持久化队列: Promise<void> = Promise.resolve();
  const 记录存档失败 = (错误: unknown, 事件: string, 细节: Record<string, unknown>) => {
    const 错误码 = 存档错误码(错误);
    存档失败统计.总数 += 1;
    存档失败统计.按错误码[错误码] = (存档失败统计.按错误码[错误码] ?? 0) + 1;
    存档失败统计.最后 = { 错误码, 时间: Date.now() };
    玩法日志('error', 事件, { 错误码, 原因: 错误 instanceof Error ? 错误.message : '未知错误', ...细节 });
  };
  const 入队 = (任务: () => Promise<void>, 事件 = '存档失败', 细节: Record<string, unknown> = {}, 计入失败 = 事件 === '存档失败') => {
    持久化队列 = 持久化队列.then(任务).catch(错误 => { if (计入失败) 记录存档失败(错误, 事件, 细节); else 玩法日志('error', 事件, { 错误码: 存档错误码(错误), 原因: 错误 instanceof Error ? 错误.message : '未知错误', ...细节 }); });
  };
  const 脏账号 = new Set<string>();
  const 标脏 = (id: string): void => { if (id) 脏账号.add(id); };
  const 写账号 = async (id: string, 冻结槽位?: string): Promise<void> => {
    const 存档 = room.存档(id);
    if (!存档) return;
    const 文档 = await 存档库.读取(id);
    const 元数据 = room.取存档元数据(id);
    const 修订 = 文档?.修订号 ?? 0;
    const 载荷: Record<string, unknown> = {
      ...存档,
      slots: 文档?.slots ?? {},
      saveVersion: 修订,
      游玩秒数: 元数据?.游玩秒数 ?? 0,
      地名: 元数据?.地名 ?? '',
      存档槽位: room.取存档槽位(id)
    };
    if (冻结槽位) {
      const 冻结 = 建规范快照(id, 载荷, 修订, Date.now());
      载荷.slots = {
        ...(文档?.slots ?? {}),
        [冻结槽位]: { 槽位: 冻结槽位, 名称: '', 保存时间: Date.now(), 修订号: 修订, 快照: { ...冻结, slots: {} } }
      };
    }
    await 桥.保存存档(id, 载荷 as unknown as 玩家存档);
  };
  const 落库离线 = async (id: string, save: 玩家存档): Promise<void> => {
    const 文档 = await 存档库.读取(id);
    if (!文档) throw new Error(`离线奖励落库失败：账号没有规范快照，拒绝静默丢弃离线奖励（账号=${id}）`);
    const 新完成任务 = Object.entries(save.missionProgress ?? {}).filter(([任务id, 进度]) => 进度 === 2 && 文档.任务进度[任务id] !== 2);
    if (新完成任务.length === 0) return;
    const 奖励 = Math.max(0, Number(save.cash ?? 0)) + Math.max(0, Number(save.bank ?? 0));
    const 账户 = 账户入账({ 现金: 文档.现金, 银行: 文档.银行 }, 奖励);
    const 合并: typeof 文档 = {
      ...structuredClone(文档),
      现金: 账户.现金,
      银行: 账户.银行,
      任务进度: { ...文档.任务进度, ...(save.missionProgress ?? {}) },
      任务步骤: { ...文档.任务步骤, ...(save.任务步骤 ?? {}) }
    };
    await 存档库.写入(id, 合并);
  };
  const 写并记账 = async (id: string, 冻结槽位?: string): Promise<void> => {
    try { await 写账号(id, 冻结槽位); } catch (错误) { 记录存档失败(错误, '存档失败', { 用户: id }); }
  };
  const 落库 = (id: string, 冻结槽位?: string): void => {
    入队(async () => { await 写账号(id, 冻结槽位); }, '存档失败', { 用户: id, 槽位: 冻结槽位 ?? '' });
  };
  const 读取恢复存档 = async (id: string): Promise<{ 存档: 玩家存档 | null; 补充: 快照恢复 | null }> => {
    try {
      const 文档 = await 存档库.读取(id);
      if (!文档) return { 存档: null, 补充: null };
      const 补充: 快照恢复 = {
        位置: { ...文档.位置 },
        朝向: 文档.朝向,
        室内: 文档.室内,
        本地模式: 文档.本地模式,
        载具: 文档.载具,
        载具座位: 文档.载具座位,
        存档槽位: 文档.存档槽位,
        游玩秒数: 文档.游玩秒数,
        地名: 文档.地名
      };
      return { 存档: 还原玩家存档(文档), 补充 };
    } catch (错误) {
      玩法日志('warn', '规范快照读取失败', { 用户: id, 原因: 错误 instanceof Error ? 错误.message : '未知错误' });
      return { 存档: null, 补充: null };
    }
  };
  const interval = setInterval(() => { room.推进(); flush(); }, 50);
  const 存档定时器 = setInterval(() => {
    if (room.世界载具需保存()) {
      room.取并清除世界载具脏();
      入队(async () => { await 写世界文档(); }, '世界存档失败', { 房间: room.id }, false);
    }
    if (脏账号.size === 0) return;
    const 账号们 = [...脏账号];
    脏账号.clear();
    入队(async () => { for (const id of 账号们) await 写并记账(id); }, '存档失败', { 批量: 账号们.length });
  }, 1000);
  存档定时器.unref();
  interval.unref();
  wss.on('connection', socket => {
    const state: 连接状态 = { 已认证: false, 认证中: false };
    sockets.set(socket, state);
    socket.on('message', async raw => {
      if (已关闭) return;
      try {
        const message = 解析客户端消息(raw.toString());
        if (!message) return send(socket, { type: 'error', code: 'BAD_MESSAGE', messageKey: '认证失败' });
        if (message.type === 'ping') return send(socket, { type: 'pong', clientTime: message.clientTime, serverTime: Date.now() });
        if (message.type === 'hello') {
          if (state.已认证 || state.认证中) return;
          if (!协议兼容(message.协议版本)) {
            send(socket, { type: 'error', code: 'PROTOCOL_MISMATCH', messageKey: '提示.版本不符' });
            socket.close();
            return;
          }
          state.认证中 = true;
          try {
            const 验证结果 = await 桥.验证(message.token);
            if (!验证结果.ok) {
              state.认证中 = false;
              // D3 口径：信息不全（无生日）的账号拦在进入游戏这一步，由客户端引导补录；账号服务登录不受影响。
              const 拒绝码 = 验证结果.原因 === '需补录生日' ? 'BIRTHDAY_REQUIRED' : 验证结果.原因 === '未成年' ? 'AGE_RESTRICTED' : 验证结果.原因 === '生日无效' ? 'BIRTHDAY_INVALID' : 'AUTH_FAILED';
              return send(socket, { type: 'error', code: 拒绝码, messageKey: '认证失败' });
            }
            const user = 验证结果.用户;
            const 已有连接 = [...sockets.entries()].some(([other, otherState]) => other !== socket && other.readyState === other.OPEN && otherState.id === user.id);
            const resumed = message.resumeToken ? room.有会话(message.resumeToken, user.id) : false;
            const sessionToken = randomUUID().replaceAll('-', '') + randomUUID().replaceAll('-', '');
            const expiresAt = Date.now() + 10 * 60 * 1000;
            await 世界就绪;
            const 恢复 = resumed || 已有连接 ? null : await 读取恢复存档(user.id);
            if (已关闭 || socket.readyState !== socket.OPEN) return;
            room.加入(user.id, user.name, 恢复?.存档 ?? null, sessionToken, 恢复?.补充 ?? undefined);
            标脏(user.id);
            state.id = user.id;
            state.会话令牌 = sessionToken;
            state.已认证 = true;
            state.认证中 = false;
            标记在线(user.id);
            for (const [旧连接, 旧状态] of [...sockets.entries()]) {
              if (旧连接 === socket || 旧状态.id !== user.id) continue;
              旧状态.id = undefined;
              旧状态.会话令牌 = undefined;
              void 标记离线(user.id);
              send(旧连接, { type: 'error', code: 'SESSION_REPLACED', messageKey: '认证失败' });
              旧连接.close(1000, 'SESSION_REPLACED');
            }
            return send(socket, { type: 'welcome', playerId: user.id, sessionToken, expiresAt, tickRate: 20, 协议版本, missionCatalog: room.任务目录快照(), snapshot: 挂区域天气(room.快照(user.id)) });
          } catch {
            state.认证中 = false;
            throw new Error('AUTH_JOIN_FAILED');
          }
        }
        if (!state.已认证 || !state.id) return send(socket, { type: 'error', code: 'NOT_AUTHENTICATED', messageKey: '认证失败' });
        标脏(state.id);
        if (message.type === 'join' || message.type === 'session:resume') return;
        if (message.type === 'input') {
          if (!room.提交输入(state.id, message)) {
            玩法日志('warn', '输入拒绝', { 用户: state.id, 序号: message.sequence });
            send(socket, { type: 'action:rejected', code: 'INPUT_REJECTED', messageKey: '操作失败', action: 'input' });
          }
          return;
        }
        const 执行动作 = (动作: string, ...参数: Array<string | number | boolean | undefined>): boolean => {
          const 成功 = room.动作(state.id!, 动作, ...参数);
          if (!成功) {
            const 射击原因 = 动作 === 'combat:shoot' ? room.射击拒绝(state.id!) : null;
            if (动作 === 'combat:shoot' && 射击原因 === null) return false;
            const 近战动作 = 判近战动作(动作);
            const 近战原因 = 近战动作 ? room.近战拒绝(state.id!) : null;
            if (近战动作 && 近战原因 === null) return false;
            const 物品原因 = 动作.startsWith('item:') ? room.物品拒绝(state.id!) : null;
            const 登车 = 动作 === 'enter' ? room.登车拒绝(state.id!, String(参数[0] ?? ''), 座位参数(参数[1])) : null;
            const 抢车码 = 动作 === 'carjack' ? room.抢车拒绝(state.id!, String(参数[0] ?? '')) : null;
            const 载具拒绝 = room.动作拒绝信息(state.id!);
            const 载具码 = 载具拒绝 && 载具拒绝.动作 === 动作 ? 载具拒绝.码 : null;
            const 转账码 = 动作 === 'bank:transfer' ? room.转账拒绝(state.id!) : null;
            const 乘车码 = 动作 === 'ride:pay' ? room.乘车拒绝(state.id!) : null;
            const 重开码 = 动作 === 'mission:restart' ? room.重开拒绝(state.id!) : null;
            const 队伍码 = 队伍动作表.has(动作) ? room.队伍拒绝(state.id!) : null;
            const 码 = 转账码 ?? 乘车码 ?? 重开码 ?? 队伍码 ?? 登车?.码 ?? 抢车码 ?? 载具码 ?? (近战原因 !== null ? 'MELEE_REJECTED' : 射击原因 === null ? 'ACTION_REJECTED' : 'SHOT_REJECTED');
            const 原因 = 近战原因 ?? 射击原因 ?? 物品原因 ?? 载具码;
            玩法日志('warn', '动作拒绝', { 用户: state.id, 动作, 码, ...(射击原因 === null ? {} : { 射击原因 }), ...(近战原因 === null ? {} : { 近战原因 }), ...(物品原因 === null ? {} : { 物品原因 }), ...(typeof 登车?.距离米 === 'number' ? { 平面距离: Number(登车.距离米.toFixed(2)) } : {}) });
            const 键 = 转账码 ? 转账拒绝文案键[转账码] : 乘车码 ? 乘车拒绝文案键[乘车码 as 乘车拒绝码] : 重开码 ? 重开拒绝文本键[重开码] ?? '操作失败' : 队伍码 ? 队伍拒绝文案键[队伍码] : 登车 ? 登车拒绝文本键(登车.码) : 抢车码 !== null ? 载具动作键[抢车码] ?? '操作失败' : 载具码 !== null ? 载具动作键[载具码] ?? '操作失败' : 近战原因 !== null ? `战斗.近战.${近战原因}` : 物品原因 !== null ? `物品.原因.${物品原因}` : 射击原因 === null ? '操作失败' : `战斗.${射击原因}`;
            send(socket, { type: 'action:rejected', code: 码, messageKey: 键, action: 动作, ...(原因 === null || 原因 === undefined ? {} : { 原因 }) });
          }
          return 成功;
        };
        if (message.type === 'weapon:equip') return void 执行动作('equip', message.weaponId);
        if (message.type === 'weapon:reload') return void 执行动作('reload');
        if (message.type === 'weapon:fire') return void 执行动作('fire', message.held);
        if (message.type === 'weapon:cycle') return void 执行动作('weapon:cycle', message.direction);
        if (message.type === 'weapon:swap') return void 执行动作('weapon:swap', message.旧武器, message.新武器);
        if (message.type === 'offhand:equip') return void 执行动作('offhand:equip', message.weaponId);
        if (message.type === 'offhand:swap') return void 执行动作('offhand:swap');
        if (message.type === 'offhand:drop') return void 执行动作('offhand:drop');
        if (message.type === 'combat:shoot') return void 执行动作('combat:shoot', message.held === true, message.瞄准 === true);
        if (message.type === 'combat:melee') return void 执行动作('combat:melee', message.招式, message.目标);
        if (message.type === 'combat:guard') return void 执行动作('combat:guard', message.按住);
        if (message.type === 'combat:dodge') return void 执行动作('combat:dodge', message.方向);
        if (message.type === 'combat:grab') return void 执行动作('combat:grab', message.目标);
        if (message.type === 'combat:release') return void 执行动作('combat:release');
        if (message.type === 'combat:escape') return void 执行动作('combat:escape');
        if (message.type === 'combat:execute') return void 执行动作('combat:execute', message.目标);
        if (message.type === 'traffic:explosion') return void 执行动作('traffic:explosion', message.x, message.z);
        if (message.type === 'traffic:struck') {
          room.街面撞击(state.id!, message.x, message.z, message.speed);
          return;
        }
        if (message.type === 'street:observe') {
          room.街面观察上报(state.id!, message);
          return;
        }
        if (message.type === 'street:provoke') {
          room.街面挑衅(state.id!, message);
          return;
        }
        if (message.type === 'traffic:street-kill') {
          room.街面击杀(state.id!, message.x, message.z);
          return;
        }
        if (message.type === 'traffic:takeover') {
          const 结果 = room.街面接管(state.id!, message);
          if (!结果.ok) send(socket, { type: 'action:rejected', code: 结果.码, messageKey: 结果.键, action: 'traffic:takeover', ...(结果.距离米 === undefined ? {} : { 距离米: 结果.距离米 }) });
          return;
        }
        if (message.type === 'traffic:qte') {
          const 结果 = room.抢车QTE输入(state.id!, message.槽, message.键);
          if (!结果.ok) send(socket, { type: 'action:rejected', code: 结果.码, messageKey: 结果.键, action: 'traffic:qte' });
          return;
        }
        if (message.type === 'player:respawn') return void 执行动作('respawn');
        if (message.type === 'vehicle:enter') return void 执行动作('enter', message.vehicleId, message.seat);
        if (message.type === 'vehicle:seat') return void 执行动作('seat', message.seat);
        if (message.type === 'vehicle:lights') return void 执行动作('lights', message.转向 ?? '关', message.双闪 === true ? 1 : 0);
        if (message.type === 'vehicle:carjack') return void 执行动作('carjack', message.vehicleId);
        if (message.type === 'vehicle:exit') return void 执行动作('exit');
        if (message.type === 'vehicle:parachute') return void 执行动作('vehicle:parachute');
        if (message.type === 'dive:enter') return void 执行动作('dive:enter');
        if (message.type === 'dive:exit') return void 执行动作('dive:exit');
        if (message.type === 'dive:discover') return void 执行动作('dive:discover', message.pointId);
        if (message.type === 'world:teleport') return void 执行动作('world:teleport', message.destination);
        if (message.type === 'mission:accept') return void 执行动作('mission:accept', message.missionId ?? 'welcome-vice-city');
        if (message.type === 'mission:complete') return void 执行动作('mission:complete');
        if (message.type === 'mission:abort') return void 执行动作('mission:abort');
        if (message.type === 'mission:restart') return void 执行动作('mission:restart', message.missionId);
        if (message.type === 'mission:skip') return void 执行动作('mission:skip', message.missionId);
        if (message.type === 'mission:interact') return void 执行动作('mission:interact');
        if (message.type === 'mission:confirm') return void 执行动作('mission:confirm');
        if (message.type === 'mission:attack') return void 执行动作('mission:attack');
        if (message.type === 'mission:choose') return void 执行动作('mission:choose', message.missionId, message.option);
        if (message.type === 'rob:start') return void 执行动作('rob:start', message.shopId);
        if (message.type === 'rob:phase') return void 执行动作('rob:phase', message.phase);
        if (message.type === 'shop:sell') return void 执行动作('shop:sell', message.itemId);
        if (message.type === 'store:buy') return void 执行动作('store:buy', message.itemId);
        if (message.type === 'store:sell') return void 执行动作('store:sell', message.itemId);
        if (message.type === 'item:use') return void 执行动作('item:use', message.物品id, message.槽位);
        if (message.type === 'item:drop') return void 执行动作('item:drop', message.物品id, message.槽位, undefined, message.数量);
        if (message.type === 'item:split') return void 执行动作('item:split', message.物品id, message.槽位, undefined, message.数量);
        if (message.type === 'item:merge') return void 执行动作('item:merge', message.物品id, message.槽位);
        if (message.type === 'item:pickup') return void 执行动作('item:pickup', message.掉落id);
        if (message.type === 'storage:open') return void 执行动作('storage:open', message.vehicleId);
        if (message.type === 'storage:close') return void 执行动作('storage:close');
        if (message.type === 'storage:put') return void 执行动作('storage:put', message.物品id, message.数量);
        if (message.type === 'storage:take') return void 执行动作('storage:take', message.物品id, message.数量);
        if (message.type === 'garage:store') return void 执行动作('garage:store', message.vehicleId);
        if (message.type === 'garage:take') return void 执行动作('garage:take', message.vehicleId);
        if (message.type === 'garage:summon') return void 执行动作('garage:summon', message.vehicleId);
        if (message.type === 'garage:sell') return void 执行动作('garage:sell', message.vehicleId);
        if (message.type === 'garage:insure') return void 执行动作('garage:insure', message.vehicleId);
        if (message.type === 'garage:recover') return void 执行动作('garage:recover', message.vehicleId);
        if (message.type === 'garage:register') return void 执行动作('garage:register', message.vehicleId);
        if (message.type === 'mod:install') return void 执行动作('mod:install', message.vehicleId, message.类别);
        if (message.type === 'mod:remove') return void 执行动作('mod:remove', message.vehicleId, message.类别);
        if (message.type === 'bank:deposit') return void 执行动作('bank:deposit', message.amount);
        if (message.type === 'bank:withdraw') return void 执行动作('bank:withdraw', message.amount);
        if (message.type === 'ride:pay') return void 执行动作('ride:pay', message.服务, message.金额, message.目的地id, message.跳过 === true ? 1 : 0);
        if (message.type === 'bank:transfer') return void 执行动作('bank:transfer', message.targetId, message.amount, message.requestId);
        if (message.type === 'play:start') return void 执行动作('play:start', `${message.gameId}|${message.venueId}`);
        if (message.type === 'play:act') return void 执行动作('play:act', message.value);
        if (message.type === 'play:place') return void 执行动作('play:place', message.x, message.z);
        if (message.type === 'play:shot') return void 执行动作('play:shot', message.angle, message.power, message.club);
        if (message.type === 'play:fire') return void 执行动作('play:fire', message.pitch);
        if (message.type === 'play:arcade') return void 执行动作('play:arcade', message.x, message.fire ? 1 : 0);
        if (message.type === 'play:finish') return void 执行动作('play:finish');
        if (message.type === 'play:abort') return void 执行动作('play:abort');
        if (message.type === 'collect:take') return void 执行动作('collect:take', message.item);
        if (message.type === 'event:intervene') return void 执行动作('event:intervene', message.事件id, message.介入);
        {
          const 动作消息 = message as { type: string; id?: string };
          if (动作消息.type === 'achievement:claim') return void 执行动作('achievement:claim', 动作消息.id);
        }
        if (message.type === 'casino:buy') return void 执行动作('casino:buy', message.amount);
        if (message.type === 'casino:cashout') return void 执行动作('casino:cashout', message.amount);
        if (message.type === 'casino:play') return void 执行动作('casino:play', message.gameId, message.bet ?? 100, message.roundId);
        if (message.type === 'shop:buy') return void 执行动作('shop:buy', message.itemId);
        if (message.type === 'animal:interact') return void 执行动作('animal:interact', message.animalId, message.interaction === 'praise' ? 1 : message.interaction === 'feed' ? 2 : 0);
        if (message.type === 'save:load') {
          const id = state.id;
          void (async () => {
            let 槽位快照: 玩家存档 | null = null;
            try {
              const 文档 = await 存档库.读取(id);
              const 槽位文档 = 文档 ? (message.槽位 === 自动存档槽位 ? 文档 : 文档.slots[message.槽位]?.快照 ?? null) : null;
              槽位快照 = 槽位文档 ? 还原玩家存档(槽位文档) : null;
            } catch (错误) {
              玩法日志('warn', '存档槽位读取失败', { 用户: id, 槽位: message.槽位, 原因: 错误 instanceof Error ? 错误.message : '未知错误' });
            }
            if (已关闭 || socket.readyState !== socket.OPEN) return;
            const 结果 = room.查看存档槽位(id, message.槽位, 槽位快照);
            if (!结果.ok) {
              玩法日志('warn', '存档槽位只读拒绝', { 用户: id, 原因: 结果.原因 });
              return send(socket, { type: 'action:rejected', code: 'SAVE_REJECTED', messageKey: '操作失败', action: 'save:load', 原因: 结果.原因, 说明: 结果.说明 });
            }
          })();
          return;
        }
        if (message.type === 'save:save') {
          const id = state.id;
          const 结果 = room.保存玩家进度(id, message);
          if (!结果.ok) {
            玩法日志('warn', '存档保存拒绝', { 用户: id, 原因: 结果.原因 });
            return send(socket, { type: 'action:rejected', code: 'SAVE_REJECTED', messageKey: '操作失败', action: 'save:save', 原因: 结果.原因, 说明: 结果.说明 });
          }
          落库(id, message.槽位 === 自动存档槽位 ? undefined : message.槽位);
          return;
        }
        if (message.type === '反馈:提交') {
          const 结果 = await room.提交反馈(state.id, message);
          if (结果.ok) return send(socket, { type: '反馈:已收', 编号: 结果.回执.编号, 状态: 结果.回执.状态, 时间: 结果.回执.时间 });
          send(socket, { type: 'action:rejected', code: 结果.原因, messageKey: '操作失败', action: '反馈:提交', 原因: 结果.原因, ...(结果.剩余毫秒 === undefined ? {} : { 剩余毫秒: 结果.剩余毫秒 }) });
          return;
        }
        if (message.type === '反馈:列表') {
          const id = state.id;
          if (!允许反馈操作(id)) { 反馈拒绝(socket, '反馈:列表', 反馈频繁原因); return; }
          void (async () => {
            try {
              if (!读取反馈) { send(socket, { type: 'error', code: 'FEEDBACK_UNAVAILABLE', messageKey: '网络错误' }); return; }
              const 视图 = 生成反馈列表(await 读取反馈(id, 反馈列表上限));
              if (已关闭 || socket.readyState !== socket.OPEN) return;
              const 未读 = 统计未读(视图);
              send(socket, { type: '反馈:列表结果', 记录: 视图, 未读, 时间: Date.now() });
              玩法日志('info', '反馈列表', { 玩家: id, 条数: 视图.length, 未读 });
            } catch (错误) {
              反馈异常('反馈列表失败', id, 错误);
              if (!已关闭 && socket.readyState === socket.OPEN) send(socket, { type: 'error', code: 'FEEDBACK_UNAVAILABLE', messageKey: '网络错误' });
            }
          })();
          return;
        }
        if (message.type === '反馈:撤回') {
          const id = state.id;
          if (!允许反馈操作(id)) { 反馈拒绝(socket, '反馈:撤回', 反馈频繁原因); return; }
          void (async () => {
            try {
              if (!撤回反馈) { send(socket, { type: 'error', code: 'FEEDBACK_UNAVAILABLE', messageKey: '网络错误' }); return; }
              const 结果 = await 撤回反馈(id, message.编号, Date.now());
              if (已关闭 || socket.readyState !== socket.OPEN) return;
              if (结果.ok) {
                send(socket, { type: '反馈:撤回结果', 编号: message.编号, 状态: '已撤回', 时间: Date.now() });
                玩法日志('info', '反馈撤回', { 玩家: id, 编号: message.编号, 结果: '已撤回' });
                return;
              }
              const code = 结果.原因 === '已处理' ? 反馈已处理原因 : 反馈不存在原因;
              玩法日志('warn', '反馈撤回被拒', { 玩家: id, 编号: message.编号, 结果: 结果.原因 });
              反馈拒绝(socket, '反馈:撤回', code, 结果.原因, message.编号);
            } catch (错误) {
              反馈异常('反馈撤回失败', id, 错误);
              if (!已关闭 && socket.readyState === socket.OPEN) send(socket, { type: 'error', code: 'FEEDBACK_UNAVAILABLE', messageKey: '网络错误' });
            }
          })();
          return;
        }
        if (message.type === '反馈:已读') {
          const id = state.id;
          void (async () => {
            try {
              if (!标记反馈已读) { send(socket, { type: 'error', code: 'FEEDBACK_UNAVAILABLE', messageKey: '网络错误' }); return; }
              const 已读 = await 标记反馈已读(id, message.编号们, Date.now());
              if (已关闭 || socket.readyState !== socket.OPEN) return;
              send(socket, { type: '反馈:已读结果', 已读 });
              玩法日志('info', '反馈已读', { 玩家: id, 条数: 已读 });
            } catch (错误) {
              反馈异常('反馈已读失败', id, 错误);
              if (!已关闭 && socket.readyState === socket.OPEN) send(socket, { type: 'error', code: 'FEEDBACK_UNAVAILABLE', messageKey: '网络错误' });
            }
          })();
          return;
        }
        if (message.type === 'basketball:start') return void 执行动作('basketball:start');
        if (message.type === 'basketball:shoot') return void 执行动作('basketball:shoot', message.release);
        if (message.type === 'player:interact') return void 执行动作('player:interact', message.targetId, message.action);
        if (message.type === 'room:invite') {
          const id = state.id;
          void (async () => {
            try {
              const 是好友 = await 桥.是好友(id, message.targetId);
              if (已关闭 || socket.readyState !== socket.OPEN) return;
              if (!是好友) {
                send(socket, { type: 'action:rejected', code: 'INVITE_REJECTED', messageKey: '操作失败', action: 'room:invite' });
                return;
              }
              执行动作('invite', message.targetId);
            } catch (错误) {
              玩法日志('error', '邀请处理失败', { 原因: 错误 instanceof Error ? 错误.message : '未知错误' });
              if (!已关闭 && socket.readyState === socket.OPEN) send(socket, { type: 'action:rejected', code: 'INVITE_REJECTED', messageKey: '操作失败', action: 'room:invite' });
            }
          })();
          return;
        }
        if (message.type === 'room:accept') return void 执行动作('accept', message.inviteId);
        if (message.type === 'room:decline') return void 执行动作('room:decline', message.inviteId);
        if (message.type === 'room:leave') return void 执行动作('room:leave');
        if (message.type === 'room:kick') return void 执行动作('room:kick', message.targetId);
        if (message.type === 'room:transfer') return void 执行动作('room:transfer', message.targetId);
      } catch (错误) {
        玩法日志('error', '消息处理失败', { 原因: 错误 instanceof Error ? 错误.message : '未知错误', 用户: state.id ?? null });
        send(socket, { type: 'error', code: 'SERVER_ERROR', messageKey: '网络错误' });
      }
    });
    const 清理 = () => {
      sockets.delete(socket);
      const id = state.id;
      state.id = undefined;
      if (!id) return;
      const 仍在线 = (): boolean => [...sockets.values()].some(其他 => 其他.id === id);
      const 完成 = 持久化队列.then(async () => {
        await 写并记账(id);
        await 写世界若脏();
        if (仍在线()) return;
        room.离开(id);
        await 标记离线(id);
      });
      清理任务.add(完成);
      void 完成.finally(() => 清理任务.delete(完成));
    };
    socket.on('close', 清理);
    const 错误清理 = () => { if (sockets.has(socket)) 清理(); };
    socket.on('error', 错误清理);
  });
  const 关闭 = () => {
    if (关闭Promise) return 关闭Promise;
    已关闭 = true;
    关闭Promise = (async () => {
      clearInterval(interval);
      clearInterval(存档定时器);
      const 在线快照 = 在线账号();
      if (在线快照.length > 0) {
        入队(async () => { for (const id of 在线快照) await 写并记账(id); }, '存档失败', { 批量: 在线快照.length });
        await 持久化队列;
      }
      room.取并清除世界载具脏();
      入队(async () => { await 写世界文档(); }, '世界存档失败', { 房间: room.id }, false);
      await 持久化队列;
      for (const socket of sockets.keys()) socket.terminate();
      await Promise.all([new Promise<void>(resolve => wss.close(() => resolve())), new Promise<void>(resolve => server.close(() => resolve()))]);
        await 持久化队列;
        await Promise.allSettled([...清理任务]);
        await Promise.allSettled([...反馈落库任务]);
        连接人数.clear();
        await Promise.all(在线账号().map(id => 写入在线状态(id, false)));
      await 存档库.关闭();
      await 桥.关闭();
    })();
    return 关闭Promise;
  };
  return { app, server, wss, room, 桥, 关闭 };
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('server/网络/世界服务.ts')) {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const { server } = 创建应用();
  const port = Number(process.env.PORT || 8787);
  server.listen(port, '0.0.0.0', () => console.log(`leonida world on :${port}`));
}
