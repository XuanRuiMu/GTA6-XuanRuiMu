import { 取文本 } from '../locales/index.js';
import { 规范附近警察, 预测追捕点位, 本地追捕状态, 本地搜索半径, type 警察点位, type 追捕点位 } from './附近警察.js';
import { 读取登录凭据 } from '../ui/账号数据.js';
import { 报告会话失效, 响应认证失效 } from '../ui/会话失效.js';
import { 坐标文本, 游戏HUD, 游戏状态模式 } from '../ui/游戏HUD.js';
import { 米转英尺, 弧度转罗盘朝向 } from '../../shared/domain/导航参数.js';
import { 夹视角俯仰 } from '../../shared/domain/视角参数.js';
import { 任务定义表, type 任务类型 } from '../../shared/domain/任务领域.js';
import { 安全平面位置 } from '../../shared/domain/位置护栏.js';
import { 存取参数, 经济领域 } from '../../shared/domain/经济领域.js';
import { 篮球系统 } from './篮球系统.js';
import { 读口袋现金, 写口袋现金, type 资产快照, type 资产窗口 } from './资产桥.js';
import { 发现注册表, 潜水参数, 水域目的地注册表 } from '../../shared/domain/潜水领域.js';
import { 目的地注册表, 区域目的地注册表 } from '../../shared/domain/罪恶都市世界.js';
import { 场所入口注册表 } from '../../shared/domain/场所入口.js';
import { 武器顺序, 是武器编号, type 携行配置 } from '../../shared/domain/武器定义.js';
import { 同步载具改装 } from '../world/js/载具.js';
import { 司机姿态 } from '../world/js/反馈执行器.js';
import { 物品名称键 } from '../../shared/domain/物品定义.js';
import { 物品栏参数 } from '../../shared/domain/物品栏.js';
import { 商店表 } from '../../shared/domain/商店实体.js';
import { 商店目录, 收购目录 } from '../../shared/domain/经济领域.js';
import { 玩法定义表 } from '../../shared/domain/玩法领域.js';
import type { 篮筐进度 } from '../../shared/domain/篮筐点位.js';
import { 收藏注册表 } from '../../shared/domain/收藏领域.js';
import type { 抢劫阶段 } from '../../shared/domain/抢劫领域.js';
import type { 商店营业状态 } from '../../shared/domain/商店实体.js';
import { 渲染任务界面, 任务导航点, type 任务界面项 } from '../ui/任务界面.js';
import { 协议版本, 编码视角, 读取敌人战术快照, 是连接级错误码, 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 规范室内输入 } from '../../shared/domain/室内场所.js';
import { 校验服务端消息 } from '../../shared/domain/快照校验.js';
import { 日志实例 } from '../../shared/domain/日志.js';
import { 双持HUD, 双持视图, 双持可用, 主动手反馈, 近战状态HUD, 近战状态视图, 副手确认超时毫秒, type 双持手 } from '../ui/双持HUD.js';
import { 轻冲击适用, type 反馈类别 } from '../../shared/domain/反馈编排.js';
import { 武器轮盘 } from '../ui/武器轮盘.js';
import { 安装近战键鼠输入, type 近战派发事件 } from '../ui/战斗输入.js';
import { 处决参数, 环境处决提示表, type 环境处决类型 } from '../../shared/domain/近战领域.js';
import { 页签槽位 } from '../../shared/domain/轮盘几何.js';
import { 安装载具储物 } from '../world/js/载具储物.js';
import { 取载具规格, 取车种 } from '../../shared/domain/车库领域.js';
import { 规范化座位, type 座位标识 } from '../../shared/domain/载具锚点.js';
import { 下个空座 } from '../../shared/domain/登车载具.js';
import { 提升抓地型号 } from '../../shared/domain/载具改装.js';
import { 车型抓地型号 } from '../../shared/domain/手感参数.js';
import { 接口地址, 世界套接字地址 } from '../network/接口地址.js';
import { 登车重试次数, 登车重试间隔毫秒, 选最近登车候选, 到候选距离, 是否可抢车, type 登车候选, type 登车交互结论 } from '../../shared/domain/登车载具.js';
import { 船只手感_待校准, 推进船只速度 } from '../../shared/domain/船只手感.js';
import { 室内场所表, type 室内场所定义 } from '../../shared/domain/室内场所.js';
import { 世界交互按键 } from '../world/js/按键配置.js';

const 换座双击间隔毫秒 = 380;
import { 在任务交互提示范围内 } from '../../shared/domain/任务交互提示.js';
import type { 成就奖励 } from '../../shared/domain/成就领域.js';
import { 推进并通知 } from '../ui/成就面板.js';
import { 成就实例, 登记探索 } from './存档.js';
import {
  是主角代号, 另一主角, 执行主角切换, 主角名称键, 切换拒绝提示键, 规范主角档案,
  type 主角代号, type 主角档案表
} from '../../shared/domain/主角切换领域.js';
import { 创建外观同步器, type 外观同步器 } from '../../shared/domain/外观同步器.js';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';
import { 步行速度阈值, 潜行速度 } from '../../shared/domain/角色动作.js';

const 传送地点 = new Set([...目的地注册表, ...区域目的地注册表, ...水域目的地注册表, ...场所入口注册表].map(目的地 => 目的地.id));
const 世界房间储物半径 = 4.5;
const 武器目录 = [...武器顺序];

type 射击反馈接口 = { 命中标记?(档位: string, 部位?: string): void; 命中模型?(伤害: number, 部位?: string, 击杀?: boolean, 档位?: string): unknown; 压制反馈?(压制值: number): unknown; 受击?(): void; 落点?(点: { x: number; y: number; z: number }, 命中: string, 部位?: string, 可断肢?: boolean): void };

type 玩家资料 = { id: string; name: string; signature?: string; character?: 'lucia' | 'jason'; online?: boolean };
export type 任务快照项 = 任务界面项;
export type 原生任务目录项 = { id: string; 英文原名?: string; 章节: number; 章内顺序: number; 前置: string[]; 步骤: string[]; 奖励现金: number };

const 原生状态名称 = ['未解锁', '可接', '进行中', '已完成', '失败', '已错过'];
const 原生状态键 = ['locked', 'available', 'active', 'completed', 'failed', 'missed'];

function 传送失败错误(目的地: string, 原因: unknown): Error {
  const 类型 = 原因 instanceof Error ? 原因.name : typeof 原因;
  const 消息 = 原因 instanceof Error ? 原因.message : typeof 原因 === 'string' ? 原因 : '';
  const 说明 = new Error(`传送请求失败：${目的地}（${类型}${消息 ? `：${消息}` : ''}）`);
  说明.name = '传送失败';
  Object.assign(说明, { code: 'TELEPORT_REQUEST_FAILED', 目的地, 原因类型: 类型 });
  return 说明;
}

export function 规范化任务目录(value: unknown): 原生任务目录项[] {
  if (!Array.isArray(value)) return [];
  const 结果: 原生任务目录项[] = [];
  for (const 原始 of value) {
    if (!原始 || typeof 原始 !== 'object' || Array.isArray(原始)) continue;
    const 项 = 原始 as Record<string, unknown>;
    const id = 文本(项.id);
    if (!id) continue;
    const 步骤 = Array.isArray(项.步骤) ? 项.步骤.map(String).filter(原型 => 原型.length > 0) : [];
    结果.push({
      id,
      英文原名: 文本(项.英文原名),
      章节: Math.max(0, Math.floor(数字(项.章节))),
      章内顺序: Math.max(0, Math.floor(数字(项.章内顺序))),
      前置: Array.isArray(项.前置) ? 项.前置.map(String).filter(编号 => 编号.length > 0) : [],
      步骤,
      奖励现金: Math.max(0, Math.floor(数字(项.奖励现金)))
    });
  }
  return 结果;
}

export type 抢劫快照项 = {
  商店id: string;
  阶段: 抢劫阶段;
  收银剩余毫秒: number;
  监控剩余数: number;
  监控剩余毫秒: number;
  监控台号: number;
  监控台数: number;
  监控窗口毫秒: number;
  监控窗口剩余毫秒: number;
  监控窗口开启毫秒: number;
  监控失误: number;
  监控失误上限: number;
  保险箱剩余毫秒: number;
  保险箱阶段: number;
  保险箱阶段数: number;
  保险箱目标提示: number;
  保险箱指针: number;
  保险箱相位: number;
  保险箱周期毫秒: number;
  保险箱失误: number;
  保险箱失误上限: number;
  控场剩余毫秒: number;
  控场人质数: number;
  控场冷却毫秒: number;
};
export type 玩法快照项 = {
  玩法id: string;
  场地id: string;
  类型?: string;
  回合: number;
  得分: number;
  目标: number;
  剩余毫秒: number;
};
export type 商店快照项 = { 状态: 商店营业状态; 恢复毫秒: number };
export type 完成度明细 = {
  主线: number;
  可选: number;
  收藏: number;
  发现: number;
  挑战: number;
  金牌: number;
  总: number;
};
export type 追捕快照 = {
  星级: number;
  状态: string | null;
  热区: { x: number; z: number } | null;
  附近: 警察点位[];
  预测: 追捕点位[];
  数据来源: '服务器' | '本地预测';
};

type 世界快照 = {
  tick: number;
  serverTime: number;
  self?: Record<string, unknown>;
  players: Array<Record<string, unknown>>;
  entities: Array<Record<string, unknown>>;
  room?: Record<string, unknown>;
  missions?: unknown[];
  legacyMissions?: unknown[];
  missionEntities?: Array<{ id: string; kind: string; 类型?: string; x?: number; y?: number; z?: number; 存活?: boolean; 战术状态?: string; 压制值?: number; 投降?: boolean }>;
  objectives?: Array<{ x?: number; z?: number; radius?: number; 半径?: number; 任务id?: string; 原型?: string; 参数?: Record<string, unknown>; 步骤描述?: string; 步骤key?: string; 选项?: string[] } | null>;
  casino?: unknown;
  events?: Array<{ type: string; actorId?: string; payload?: Record<string, unknown> }>;
};
type 网络实体 = 世界快照['entities'][number];
type 世界事件 = { type: string; actorId?: string; targetId?: string; payload?: Record<string, unknown> };

export type 成就发放接口 = {
  取现金(): number;
  写现金(值: number): boolean;
};

export type 成就发放结果 = { 发放: boolean; 现金: number };

export function 发放成就奖励(奖励: 成就奖励, 接口: 成就发放接口): 成就发放结果 {
  const 原现金 = Math.max(0, Math.floor(Number(接口.取现金()) || 0));
  const 新现金 = 奖励.现金 > 0 ? 经济领域.奖励(原现金, 奖励.现金) : 原现金;
  const 现金 = 新现金 ?? 原现金;
  const 发放 = 新现金 !== null && (奖励.现金 <= 0 || 接口.写现金(现金));
  return { 发放, 现金 };
}

export function 建成就发放接口(): 成就发放接口 {
  const 窗口 = globalThis as unknown as 资产窗口;
  return {
    取现金: 读口袋现金,
    写现金: (值: number) => {
      写口袋现金(值);
      const 银行 = Math.max(0, Math.floor(Number(窗口.__leonidaSelfAssets?.bank) || 0));
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('leonida:assets', { detail: { cash: 值, bank: 银行 } }));
      return true;
    }
  };
}
import { 相机相对方向 } from '../world/js/移动朝向.js';
import * as 意图 from '../input/意图.js';

type 游戏接口 = {
  cameraSystem?: { 取水平朝向?(实体朝向?: number): number };
  controllerManager?: { keys: Record<string, boolean>; activeMode?: 'person' | 'car' | 'cyclist' | 'helicopter' | 'boat' | 'swim' | 'diving'; getActiveEntity(): { heading: number; speed?: number; position?: { x: number; y: number; z: number } }; 设置受撞中?(值: boolean): void; setMode?(mode: string): void; teleportActiveTo?(x: number, z: number, heading?: number, y?: number): void; 设置服务器载具?(vehicleId: string | null, seat?: string, mode?: string, 型号?: string | null): void; 设置服务器游泳?(游泳: boolean): void; 设置服务器跳伞?(跳伞: boolean): void; 设置服务器潜水?(潜水: boolean): void; 同步服务器高度?(y: number): void; 同步服务器位置?(position: { x: number; y: number; z: number }, heading?: number): void; 服务器载具移动输入?(): { 横: number; 纵: number; 速度: number } | null; 设置联机回放?(回放: { 每固定步(dt: number): void } | null): void };
};
const 数字 = (value: unknown, fallback = 0) => typeof value === 'number' && Number.isFinite(value) ? value : fallback;

function 现在毫秒(): number {
  try {
    return typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();
  } catch {
    return Date.now();
  }
}

function 有限量(value: unknown, fallback = 0): number {
  const 数 = Number(value);
  return Number.isFinite(数) ? 数 : fallback;
}

function 夹量(value: unknown, 最小: number, 最大: number, fallback = 0): number {
  const 数 = 有限量(value, fallback);
  return Math.max(最小, Math.min(最大, 数));
}

const 载具模式白名单 = new Set(['person', 'car', 'cyclist', 'helicopter', 'boat', 'swim', 'diving', 'parachute']);

export type 输入帧草稿 = {
  sequence?: unknown;
  clientTime?: unknown;
  moveX?: unknown;
  moveY?: unknown;
  lookX?: unknown;
  lookY?: unknown;
  actions?: unknown;
  speed?: unknown;
  vehicleMode?: unknown;
  vertical?: unknown;
  character?: unknown;
  室内?: unknown;
};

export function 规范化输入帧(草稿: 输入帧草稿): Record<string, unknown> {
  const 序列 = 有限量(草稿.sequence, 0);
  const 帧: Record<string, unknown> = {
    sequence: Number.isSafeInteger(序列) && 序列 >= 1 ? 序列 : 1,
    clientTime: 有限量(草稿.clientTime, Date.now()),
    moveX: 夹量(草稿.moveX, -1, 1),
    moveY: 夹量(草稿.moveY, -1, 1),
    lookX: 夹量(草稿.lookX, -1, 1),
    lookY: 夹量(草稿.lookY, -1, 1),
    actions: 规范动作列表(草稿.actions),
    speed: 夹量(草稿.speed, 0, 52),
    vehicleMode: 载具模式白名单.has(String(草稿.vehicleMode)) ? String(草稿.vehicleMode) : 'person',
    character: 草稿.character === 'jason' ? 'jason' : 'lucia'
  };
  const 垂直 = 夹量(草稿.vertical, -1, 1);
  if (垂直 !== 0) 帧.vertical = 垂直;
  if (草稿.室内 === null) 帧.室内 = null;
  else if (草稿.室内 !== undefined) {
    const 室内 = 规范室内输入(草稿.室内);
    if (室内) 帧.室内 = 室内;
  }
  return 帧;
}

function 规范动作列表(原: unknown): string[] {
  if (!Array.isArray(原)) return [];
  const 结果: string[] = [];
  for (const 项 of 原) {
    if (typeof 项 !== 'string' || 项.length === 0 || 项.length > 32) continue;
    if (结果.includes(项)) continue;
    结果.push(项);
    if (结果.length >= 8) break;
  }
  return 结果;
}

export function 客户端帧文本(type: string, payload: Record<string, unknown> = {}): string | null {
  const 文本帧 = JSON.stringify({ type, ...payload });
  return 解析客户端消息(文本帧) ? 文本帧 : null;
}

export const 输入节拍默认 = Object.freeze({ 周期秒: 0.05, 最大追赶拍: 1 });

export type 输入节拍状态 = { 基准毫秒: number; 序号: number; 已发拍: number };

export function 建输入节拍(起始毫秒 = 0): 输入节拍状态 {
  const 起点 = Number.isFinite(起始毫秒) ? 起始毫秒 : 0;
  return { 基准毫秒: 起点, 序号: 0, 已发拍: 0 };
}

export function 推进输入节拍(节拍: 输入节拍状态, 现在毫秒: number, 周期秒 = 输入节拍默认.周期秒, 最大追赶拍 = 输入节拍默认.最大追赶拍): { 拍数: number; 下次毫秒: number } {
  const 周期毫秒 = Math.max(1, (Number.isFinite(周期秒) ? 周期秒 : 输入节拍默认.周期秒) * 1000);
  const 上限 = Math.max(1, Math.floor(最大追赶拍));
  const 现在 = Number.isFinite(现在毫秒) ? 现在毫秒 : 节拍.基准毫秒;
  if (现在 < 节拍.基准毫秒 + 周期毫秒) return { 拍数: 0, 下次毫秒: 节拍.基准毫秒 + 周期毫秒 };
  const 到期拍 = Math.floor((现在 - 节拍.基准毫秒) / 周期毫秒);
  节拍.基准毫秒 += 到期拍 * 周期毫秒;
  const 拍数 = Math.min(到期拍, 上限);
  节拍.已发拍 += 拍数;
  return { 拍数, 下次毫秒: 节拍.基准毫秒 + 周期毫秒 };
}

export function 取输入序号(节拍: 输入节拍状态): number {
  节拍.序号 += 1;
  return 节拍.序号;
}

export const 远端回放默认 = Object.freeze({ 延迟毫秒: 150, 最小延迟毫秒: 100, 最大延迟毫秒: 200, 标称间隔毫秒: 50, 外推上限毫秒: 200, 样本上限: 32 });

export type 回放样本 = { 时刻毫秒: number; 玩家: Array<Record<string, unknown>> };

export type 远端回放 = {
  压入(到达毫秒: number, 玩家: Array<Record<string, unknown>>): void;
  取回放(现在毫秒: number): Array<Record<string, unknown>>;
  取延迟毫秒(): number;
  取样本数(): number;
  重置(): void;
};

const 取玩家位置 = (玩家: Record<string, unknown>): { x: number; y: number; z: number } | null => {
  const 位置 = 玩家.position as { x?: unknown; y?: unknown; z?: unknown } | undefined;
  if (!位置 || typeof 位置 !== 'object') return null;
  const x = Number(位置.x);
  const y = Number(位置.y);
  const z = Number(位置.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  return { x, y: Number.isFinite(y) ? y : 0, z };
};

const 取玩家朝向 = (玩家: Record<string, unknown>): number | null => {
  const 朝向 = Number(玩家.heading);
  return Number.isFinite(朝向) ? 朝向 : null;
};

const 角度插值 = (前: number, 后: number, 系数: number): number => {
  const 差 = ((后 - 前 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return 前 + 差 * 系数;
};

const 克隆玩家 = (玩家: Record<string, unknown>): Record<string, unknown> => {
  const 位置 = 玩家.position as Record<string, unknown> | undefined;
  return { ...玩家, ...(位置 ? { position: { ...位置 } } : {}) };
};

const 写入位置 = (玩家: Record<string, unknown>, x: number, y: number, z: number): Record<string, unknown> => {
  const 副本 = 克隆玩家(玩家);
  const 位置 = 副本.position as Record<string, unknown> | undefined;
  if (位置) {
    位置.x = x;
    位置.y = y;
    位置.z = z;
  } else {
    副本.position = { x, y, z };
  }
  return 副本;
};

export function 建远端回放(配置: { 延迟毫秒?: number; 最小延迟毫秒?: number; 最大延迟毫秒?: number; 标称间隔毫秒?: number; 外推上限毫秒?: number; 样本上限?: number } = {}): 远端回放 {
  const 基准延迟 = Number.isFinite(配置.延迟毫秒) ? Number(配置.延迟毫秒) : 远端回放默认.延迟毫秒;
  const 最小延迟 = Number.isFinite(配置.最小延迟毫秒) ? Number(配置.最小延迟毫秒) : 远端回放默认.最小延迟毫秒;
  const 最大延迟 = Number.isFinite(配置.最大延迟毫秒) ? Number(配置.最大延迟毫秒) : 远端回放默认.最大延迟毫秒;
  const 标称间隔 = Math.max(1, Number.isFinite(配置.标称间隔毫秒) ? Number(配置.标称间隔毫秒) : 远端回放默认.标称间隔毫秒);
  const 外推上限 = Math.max(0, Number.isFinite(配置.外推上限毫秒) ? Number(配置.外推上限毫秒) : 远端回放默认.外推上限毫秒);
  const 样本上限 = Math.max(2, Math.floor(Number.isFinite(配置.样本上限) ? Number(配置.样本上限) : 远端回放默认.样本上限));
  let 样本: 回放样本[] = [];
  let 延迟毫秒 = Math.max(最小延迟, Math.min(最大延迟, 基准延迟));
  let 最近间隔 = 标称间隔;

  const 压入 = (到达毫秒: number, 玩家: Array<Record<string, unknown>>): void => {
    const 时刻 = Number.isFinite(到达毫秒) ? 到达毫秒 : 0;
    const 末个 = 样本[样本.length - 1];
    if (末个) {
      const 间隔 = 时刻 - 末个.时刻毫秒;
      if (间隔 > 0) {
        最近间隔 = Math.max(标称间隔, Math.min(最大延迟, 最近间隔 * 0.75 + 间隔 * 0.25));
        延迟毫秒 = Math.max(最小延迟, Math.min(最大延迟, 基准延迟 + Math.max(0, 最近间隔 - 标称间隔 * 1.2)));
      }
    }
    样本.push({ 时刻毫秒: 时刻, 玩家: 玩家.map(克隆玩家) });
    if (样本.length > 样本上限) 样本 = 样本.slice(样本.length - 样本上限);
  };

  const 取回放 = (现在毫秒: number): Array<Record<string, unknown>> => {
    if (样本.length === 0) return [];
    const 渲染时刻 = (Number.isFinite(现在毫秒) ? 现在毫秒 : 0) - 延迟毫秒;
    if (渲染时刻 <= 样本[0].时刻毫秒) return 样本[0].玩家.map(克隆玩家);
    let 前 = 样本[0];
    let 后: 回放样本 | null = null;
    for (let i = 1; i < 样本.length; i += 1) {
      if (样本[i].时刻毫秒 <= 渲染时刻) 前 = 样本[i];
      else { 后 = 样本[i]; break; }
    }
    const 前前 = 样本[Math.max(0, 样本.indexOf(前) - 1)];
    const 系数 = 后 ? Math.max(0, Math.min(1, (渲染时刻 - 前.时刻毫秒) / Math.max(1, 后.时刻毫秒 - 前.时刻毫秒))) : 0;
    const 间隔秒 = Math.max(0.001, (前.时刻毫秒 - 前前.时刻毫秒) / 1000);
    const 外推 = 后 ? 0 : Math.min(外推上限, Math.max(0, 渲染时刻 - 前.时刻毫秒));
    const 表 = new Map(后 ? 后.玩家.map(项 => [String(项.id), 项]) : []);
    return 前.玩家.map(项 => {
      const 后项 = 表.get(String(项.id));
      const 源 = 后项 ?? 项;
      const 前位 = 取玩家位置(项);
      const 后位 = 取玩家位置(源) ?? 前位;
      if (!前位 || !后位) return 克隆玩家(项);
      let x = 前位.x + (后位.x - 前位.x) * 系数;
      let y = 前位.y + (后位.y - 前位.y) * 系数;
      let z = 前位.z + (后位.z - 前位.z) * 系数;
      if (外推 > 0) {
        const 前前位 = 取玩家位置(前前.玩家.find(其他 => String(其他.id) === String(项.id)) ?? {}) ?? 前位;
        x += (前位.x - 前前位.x) / 间隔秒 * (外推 / 1000);
        y += (前位.y - 前前位.y) / 间隔秒 * (外推 / 1000);
        z += (前位.z - 前前位.z) / 间隔秒 * (外推 / 1000);
      }
      const 前朝 = 取玩家朝向(项);
      const 后朝 = 取玩家朝向(源) ?? 前朝;
      const 结果 = 写入位置(项, x, y, z);
      if (前朝 !== null && 后朝 !== null) 结果.heading = 后 ? 角度插值(前朝, 后朝, 系数) : 后朝;
      else if (前朝 !== null) 结果.heading = 前朝;
      return 结果;
    });
  };

  return {
    压入,
    取回放,
    取延迟毫秒: () => 延迟毫秒,
    取样本数: () => 样本.length,
    重置: () => { 样本 = []; 延迟毫秒 = Math.max(最小延迟, Math.min(最大延迟, 基准延迟)); 最近间隔 = 标称间隔; }
  };
}

export function 输入控制器就绪(游戏: { controllerManager?: { getActiveEntity?: () => unknown } } | undefined): boolean {
  const 管理 = 游戏?.controllerManager;
  if (!管理 || typeof 管理.getActiveEntity !== 'function') return false;
  try {
    return Boolean(管理.getActiveEntity());
  } catch {
    return false;
  }
}
const 文本 = (value: unknown, fallback = '') => typeof value === 'string' ? value : fallback;
const 取文本或 = (键: string, 备用 = ''): string => {
  const 值 = 取文本(键);
  return 值 === 键 ? 备用 : 值;
};
const 抢劫阶段集合 = new Set<抢劫阶段>(['收银', '监控', '保险箱', '赃物', '逃亡']);
const 商店营业集合 = new Set<商店营业状态>(['营业', '警报', '关门补货']);

export function 规范化抢劫快照(value: unknown): 抢劫快照项 | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const 项 = value as Record<string, unknown>;
  const 商店id = 文本(项.商店id);
  const 阶段原文 = 文本(项.阶段) as 抢劫阶段;
  if (!商店id || !抢劫阶段集合.has(阶段原文)) return null;
  const 计数 = (值: unknown) => Math.max(0, Math.floor(数字(值)));
  const 毫秒 = (值: unknown) => Math.max(0, 数字(值));
  const 比例 = (值: unknown) => Math.max(0, Math.min(1, 数字(值)));
  return {
    商店id,
    阶段: 阶段原文,
    收银剩余毫秒: 毫秒(项.收银剩余毫秒),
    监控剩余数: 计数(项.监控剩余数),
    监控剩余毫秒: 毫秒(项.监控剩余毫秒),
    监控台号: 计数(项.监控台号),
    监控台数: 计数(项.监控台数),
    监控窗口毫秒: 计数(项.监控窗口毫秒),
    监控窗口剩余毫秒: 毫秒(项.监控窗口剩余毫秒),
    监控窗口开启毫秒: 毫秒(项.监控窗口开启毫秒),
    监控失误: 计数(项.监控失误),
    监控失误上限: 计数(项.监控失误上限),
    保险箱剩余毫秒: 毫秒(项.保险箱剩余毫秒),
    保险箱阶段: 计数(项.保险箱阶段),
    保险箱阶段数: 计数(项.保险箱阶段数),
    保险箱目标提示: 比例(项.保险箱目标提示),
    保险箱指针: 比例(项.保险箱指针),
    保险箱相位: 比例(项.保险箱相位),
    保险箱周期毫秒: 计数(项.保险箱周期毫秒),
    保险箱失误: 计数(项.保险箱失误),
    保险箱失误上限: 计数(项.保险箱失误上限),
    控场剩余毫秒: 毫秒(项.控场剩余毫秒),
    控场人质数: 计数(项.控场人质数),
    控场冷却毫秒: 毫秒(项.控场冷却毫秒)
  };
}

export function 规范化玩法快照(value: unknown): 玩法快照项 | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const 项 = value as Record<string, unknown>;
  const 玩法id = 文本(项.玩法id);
  const 场地id = 文本(项.场地id);
  if (!玩法id || !场地id || !Object.hasOwn(玩法定义表, 玩法id)) return null;
  const 目标值 = 数字(项.目标提示, 数字(项.目标, 0.5));
  const 类型 = 文本(项.类型);
  return {
    玩法id,
    场地id,
    ...(类型 ? { 类型 } : {}),
    回合: Math.max(0, Math.floor(数字(项.回合))),
    得分: Math.max(0, Math.floor(数字(项.得分))),
    目标: Math.max(0, Math.min(1, 目标值)),
    剩余毫秒: Math.max(0, 数字(项.剩余毫秒))
  };
}

export function 规范化商店快照(value: unknown): Record<string, 商店快照项> {
  const 结果: Record<string, 商店快照项> = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 结果;
  for (const [编号, 记录] of Object.entries(value as Record<string, unknown>)) {
    if (!Object.hasOwn(商店表, 编号) || !记录 || typeof 记录 !== 'object' || Array.isArray(记录)) continue;
    const 项 = 记录 as Record<string, unknown>;
    const 状态原文 = 文本(项.状态) as 商店营业状态;
    if (!商店营业集合.has(状态原文)) continue;
    结果[编号] = { 状态: 状态原文, 恢复毫秒: Math.max(0, 数字(项.恢复毫秒)) };
  }
  return 结果;
}

export function 规范化完成度(value: unknown): 完成度明细 | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const 项 = value as Record<string, unknown>;
  const 键 = ['主线', '可选', '收藏', '发现', '挑战', '金牌', '总'] as const;
  const 结果 = {} as 完成度明细;
  for (const 名称 of 键) {
    const 数值 = 项[名称];
    if (typeof 数值 !== 'number' || !Number.isFinite(数值)) return null;
    结果[名称] = Math.max(0, Math.min(1, 数值));
  }
  return 结果;
}

export function 规范化篮筐进度(value: unknown): 篮筐进度 | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const 项 = value as Record<string, unknown>;
  const 总数 = 数字(项.总数);
  const 已进数 = 数字(项.已进数);
  const 达标数 = 数字(项.达标数);
  if (!Number.isFinite(总数) || 总数 <= 0 || !Number.isFinite(已进数) || !Number.isFinite(达标数)) return null;
  const 列表 = (候选: unknown): string[] => Array.isArray(候选) ? 候选.filter((编号): 编号 is string => typeof 编号 === 'string' && 编号.length > 0 && 编号.length <= 64) : [];
  return {
    已进数: Math.max(0, Math.min(Math.floor(总数), Math.floor(已进数))),
    总数: Math.floor(总数),
    达标数: Math.max(0, Math.floor(达标数)),
    是否达标: 项.是否达标 === true || Math.floor(已进数) >= Math.floor(达标数),
    未进篮筐: 列表(项.未进篮筐),
    重复上报: 列表(项.重复上报),
    未知编号: 列表(项.未知编号)
  };
}

export function 取相机俯仰(): number {
  const 相机 = (globalThis as unknown as { __game?: { camera?: { matrixWorld?: { elements?: ArrayLike<number> } } } }).__game?.camera;
  const 元素 = 相机?.matrixWorld?.elements;
  if (!元素 || 元素.length < 16) return 0;
  const 前x = -元素[8];
  const 前y = -元素[9];
  const 前z = -元素[10];
  const 长度 = Math.hypot(前x, 前y, 前z);
  if (!(长度 > 0.0001)) return 0;
  return 夹视角俯仰(Math.asin(Math.max(-1, Math.min(1, 前y / 长度))));
}

export function 合并任务列表(原生列表: readonly 任务快照项[], 自拟原始: unknown): 任务快照项[] {
  const 自拟列表 = (Array.isArray(自拟原始) ? 自拟原始 : []).map((项: unknown) => 规范化任务快照(项)).filter((项): 项 is 任务快照项 => 项 !== null);
  return [...原生列表, ...自拟列表];
}

export function 任务进度签名(列表: readonly 任务快照项[]): string {
  return JSON.stringify(列表.map(任务 => [任务.id, 任务.状态, 任务.已完成步骤, 任务.剩余秒 === null ? null : Math.ceil(任务.剩余秒)]));
}

export function 构造原生任务快照项(目录: 原生任务目录项, 进度: [string, number, number, number | null] | null, 状态表: ReadonlyMap<string, number>): 任务快照项 {
  const 码 = 进度?.[1] ?? 0;
  const 状态 = 原生状态名称[码] ?? '未解锁';
  const 已完成步骤 = Math.max(0, Math.min(目录.步骤.length, 进度?.[2] ?? 0));
  const 进行中 = 状态 === '进行中';
  const 当前步骤 = 进行中 ? Math.min(目录.步骤.length, 已完成步骤 + 1) : 0;
  const titleKey = `任务.原生.${目录.id}`;
  return {
    id: 目录.id,
    titleKey,
    descriptionKey: `${titleKey}.描述`,
    名称: 取文本(titleKey),
    英文原名: 目录.英文原名 ?? '',
    章节: 目录.章节,
    章内顺序: 目录.章内顺序,
    状态,
    status: 原生状态键[码] ?? 'locked',
    已完成步骤,
    总步骤: 目录.步骤.length,
    当前步骤,
    原型: 进行中 ? 目录.步骤[当前步骤 - 1] ?? '' : '',
    步骤描述: 进行中 && 当前步骤 > 0 ? 取文本(`${titleKey}.步骤.${当前步骤}`) : '',
    剩余秒: 进度?.[3] ?? null,
    奖励现金: 目录.奖励现金,
    奖励其他: [],
    前置: [...目录.前置],
    前置满足: 目录.前置.every(编号 => 状态表.get(编号) === 3),
    可接: 状态 === '可接' || 状态 === '失败',
    原生: true,
    选项: [],
    steps: 目录.步骤.map((_, 序号) => `${titleKey}.步骤.${序号 + 1}`),
    step: 已完成步骤,
    类型: '主线',
    reward: 目录.奖励现金
  };
}

export function 规范化任务快照(value: unknown): 任务快照项 | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const 项 = value as Record<string, unknown>;
  const id = 文本(项.id);
  if (!id) return null;
  const 定义 = 任务定义表[id];
  const 原生 = 项.原生 === true;
  const 类型原文 = 文本(项.类型);
  const 类型: 任务类型 = 类型原文 === '主线' || 类型原文 === '陌生人' || 类型原文 === '抢劫' ? 类型原文 : 定义?.类型 ?? '主线';
  const 章节数 = 数字(项.章节, Number.NaN);
  const 章节 = Number.isSafeInteger(章节数) && 章节数 >= 0 ? 章节数 : 定义?.章节 ?? 0;
  const 前置 = Array.isArray(项.前置) ? 项.前置.map(String).filter(编号 => 编号.length > 0) : [...(定义?.前置 ?? [])];
  const 步骤 = Array.isArray(项.steps) ? 项.steps.map(String) : [...(定义?.steps ?? [])];
  const 步数 = 数字(项.step);
  const status = 文本(项.status, 'available');
  const 前置满足 = typeof 项.前置满足 === 'boolean' ? 项.前置满足 : 前置.length === 0;
  const 总步骤 = Math.max(1, Math.floor(数字(项.总步骤, 步骤.length)));
  const 完成数 = Math.floor(数字(项.已完成步骤, 原生 ? 步数 : status === 'completed' ? 总步骤 : status === 'active' ? 步数 : 0));
  const 已完成步骤 = Math.max(0, Math.min(总步骤, 完成数));
  const 当前步骤 = 原生
    ? Math.max(0, Math.min(总步骤, Math.floor(数字(项.当前步骤, status === 'active' ? 已完成步骤 + 1 : 0))))
    : status === 'active' ? Math.min(总步骤, 已完成步骤 + 1) : status === 'completed' ? 总步骤 : 0;
  const 状态原文 = 文本(项.状态);
  const 状态 = 状态原文 || (status === 'active' ? '进行中' : status === 'completed' ? '已完成' : status === 'failed' ? '失败' : status === 'missed' ? '已错过' : status === 'locked' ? '未解锁' : '可接');
  const 剩余 = 项.剩余秒;
  const 奖励现金 = Math.max(0, Math.floor(数字(项.奖励现金, 数字(项.reward, 定义?.reward ?? 0))));
  return {
    id,
    名称: 原生 ? 文本(项.名称, id) : 取文本(文本(项.titleKey, 定义?.titleKey ?? '任务.自由探索')),
    英文原名: 文本(项.英文原名),
    章节,
    章内顺序: Math.floor(数字(项.章内顺序)),
    状态,
    status,
    已完成步骤,
    总步骤,
    当前步骤,
    原型: 文本(项.原型),
    步骤描述: 文本(项.步骤描述),
    剩余秒: typeof 剩余 === 'number' && Number.isFinite(剩余) ? 剩余 : null,
    奖励现金,
    奖励其他: Array.isArray(项.奖励其他) ? 项.奖励其他.map(String) : [],
    前置,
    前置满足,
    可接: typeof 项.可接 === 'boolean' ? 项.可接 : 状态 !== '进行中' && 状态 !== '已完成' && 前置满足,
    选项: Array.isArray(项.选项) ? 项.选项.map(String) : [],
    原生,
    titleKey: 文本(项.titleKey, 定义?.titleKey ?? '任务.自由探索'),
    descriptionKey: 文本(项.descriptionKey, 定义?.descriptionKey ?? ''),
    reward: Math.max(0, Math.floor(数字(项.reward, 定义?.reward ?? 0))),
    类型,
    step: Number.isSafeInteger(步数) && 步数 >= 0 ? Math.min(步数, 步骤.length) : 0,
    steps: 步骤
  };
}

function 元素<T extends HTMLElement = HTMLElement>(id: string): T | null { return document.getElementById(id) as T | null; }
function 读取令牌(): string { return 读取登录凭据()?.token || ''; }
export function 重连退避毫秒(断线次数: number): number {
  const 次数 = Number.isFinite(断线次数) ? Math.max(0, Math.floor(断线次数)) : 0;
  return Math.min(30000, 1500 * 2 ** Math.min(次数, 5));
}
async function 请求(url: string, body?: unknown, method = body === undefined ? 'GET' : 'POST'): Promise<Record<string, unknown>> {
  const token = 读取令牌();
  if (!token) throw new Error('NOT_AUTHENTICATED');
  const response = await fetch(url, { method, headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), authorization: `Bearer ${token}` }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  const data = await response.json().catch((错误) => { 记录静默异常('请求', '响应解析失败', 错误, { 频控: 20 }); return {}; }) as Record<string, unknown>;
  if (响应认证失效(response.status)) { 报告会话失效(); throw new Error('AUTHENTICATION_REQUIRED'); }
  if (!response.ok) throw new Error(文本(data.messageKey || data.message, `HTTP_${response.status}`));
  return data;
}
function 列表数据(data: Record<string, unknown>): unknown[] {
  const 数据 = data.shu_ju && typeof data.shu_ju === 'object' ? data.shu_ju as Record<string, unknown> : data;
  for (const key of ['列表', 'lie_biao', 'items', 'friends', 'data']) if (Array.isArray(数据[key])) return 数据[key] as unknown[];
  return [];
}
function 规范化好友(item: unknown): 玩家资料 {
  const raw = item && typeof item === 'object' ? item as Record<string, unknown> : {};
  const 用户 = raw.yong_hu && typeof raw.yong_hu === 'object' ? raw.yong_hu as Record<string, unknown> : raw;
  const profile = raw.profile && typeof raw.profile === 'object' ? raw.profile as Record<string, unknown> : 用户;
  return { id: 文本(用户.id || 用户.yong_hu_id || raw.friendId), name: 文本(profile.yong_hu_ming || profile.name || 用户.yong_hu_ming || 用户.name), signature: 文本(profile.qian_ming || profile.signature), online: raw.online === true || 用户.online === true };
}

const 载具模式 = (模式: unknown): 'car' | 'boat' | 'helicopter' | 'cyclist' =>
  模式 === 'boat' ? 'boat' : 模式 === 'helicopter' ? 'helicopter' : 模式 === 'cyclist' ? 'cyclist' : 'car';

class 抢车QTE界面 {
  private 根: HTMLDivElement | null = null;
  private 标题: HTMLDivElement | null = null;
  private 键位: HTMLDivElement | null = null;
  private 进度条: HTMLElement | null = null;
  private 时间条: HTMLElement | null = null;
  private 耐力条: HTMLElement | null = null;
  private 阶段 = '';
  private 槽位 = -1;
  private 样式已装 = false;
  进行中(): boolean { return this.阶段 === '开始' || this.阶段 === '进行'; }
  槽(): number { return this.槽位; }
  更新(载荷: Record<string, unknown>): void {
    const 阶段 = 文本(载荷.阶段);
    if (阶段 === '成功' || 阶段 === '失败') { this.关闭(); return; }
    this.创建();
    if (!this.根) return;
    this.阶段 = 阶段;
    this.槽位 = Math.trunc(数字(载荷.槽, -1));
    this.根.hidden = false;
    if (this.标题) this.标题.textContent = 取文本('交互.抢车');
    if (this.键位) this.键位.textContent = 文本(载荷.期望键).slice(0, 1);
    const 进度 = Math.max(0, Math.min(100, 数字(载荷.进度)));
    const 条 = Math.max(0, Math.min(100, 数字(载荷.条)));
    const 耐力 = Math.max(0, Math.min(100, 数字(载荷.耐力)));
    if (this.进度条) this.进度条.style.width = `${进度}%`;
    if (this.时间条) this.时间条.style.width = `${条}%`;
    if (this.耐力条) this.耐力条.style.width = `${耐力}%`;
  }
  关闭(): void {
    this.阶段 = '';
    if (this.根) this.根.hidden = true;
  }
  private 创建(): void {
    if (this.根 || typeof document === 'undefined') return;
    if (!this.样式已装) {
      this.样式已装 = true;
      const 样式 = document.createElement('style');
      样式.textContent = '.leonida-抢车qte{position:fixed;left:50%;bottom:16%;transform:translateX(-50%);width:300px;padding:12px 14px 14px;background:rgba(12,12,16,.74);border:1px solid rgba(255,255,255,.18);border-radius:10px;color:#f3f3f3;z-index:60;pointer-events:none;text-align:center;font-family:inherit;box-shadow:0 10px 30px rgba(0,0,0,.45)}.leonida-抢车qte[hidden]{display:none}.leonida-抢车qte-标题{font-size:13px;letter-spacing:.08em;opacity:.82}.leonida-抢车qte-键{font-size:34px;font-weight:700;line-height:1.15;color:#ffd76a;letter-spacing:.06em}.leonida-抢车qte-条{height:6px;margin-top:6px;border-radius:3px;background:rgba(255,255,255,.16);overflow:hidden}.leonida-抢车qte-条 i{display:block;height:100%;width:0;border-radius:3px;background:#ffd76a}.leonida-抢车qte-时间条 i{background:#f4f4f4}.leonida-抢车qte-耐力条 i{background:#7cd992}';
      document.head.appendChild(样式);
    }
    const 根 = document.createElement('div');
    根.className = 'leonida-抢车qte';
    根.hidden = true;
    const 标题 = document.createElement('div');
    标题.className = 'leonida-抢车qte-标题';
    const 键位 = document.createElement('div');
    键位.className = 'leonida-抢车qte-键';
    const 时间条 = document.createElement('div');
    时间条.className = 'leonida-抢车qte-条 leonida-抢车qte-时间条';
    const 时间填充 = document.createElement('i');
    时间条.appendChild(时间填充);
    const 进度条 = document.createElement('div');
    进度条.className = 'leonida-抢车qte-条 leonida-抢车qte-进度条';
    const 进度填充 = document.createElement('i');
    进度条.appendChild(进度填充);
    const 耐力条 = document.createElement('div');
    耐力条.className = 'leonida-抢车qte-条 leonida-抢车qte-耐力条';
    const 耐力填充 = document.createElement('i');
    耐力条.appendChild(耐力填充);
    根.append(标题, 键位, 时间条, 进度条, 耐力条);
    document.body.appendChild(根);
    this.根 = 根;
    this.标题 = 标题;
    this.键位 = 键位;
    this.时间条 = 时间填充;
    this.进度条 = 进度填充;
    this.耐力条 = 耐力填充;
  }
}

export class 世界客户端 {
  static readonly 事件积压上限 = 64;
  private socket: WebSocket | null = null;
  private readonly 输入节拍状态 = 建输入节拍();
  private readonly 远端回放 = 建远端回放();
  private 联机回放已装 = false;
  private 快照: 世界快照 | null = null;
  private 重连次数 = 0;
  private 断线次数 = 0;
  private 任务目录: 原生任务目录项[] = [];
  private 任务快照列表: 任务快照项[] = [];
  private 任务签名 = '';
  private 好友: 玩家资料[] = [];
  private 重连计时: number | null = null;
  private 已暂停 = false;
  private 已就座 = false;
  private 受撞中 = false;
  private 已进室内 = false;
  private 已启动 = false;
  private 已注销 = false;
  private 已报生日补录 = false;
  private 会话令牌 = '';
  private 最近位置 = { x: 0, y: 0, z: 0 };
  private 坐标文本缓存 = '';
  private 金额文本缓存 = '';
  private 上次资产: 资产快照 = { cash: NaN, bank: NaN };
  private 上次玩家数 = -1;
  private 任务界面签名 = '';
  private 位置护栏已记 = false;
  private 本地模式 = 'person';
  private 船只速度 = 0;
  private readonly 瞬时动作 = new Map<string, number>();
  private 启动定时器 = 0;
  private readonly 处理传送 = (event: Event) => {
    const destination = (event as CustomEvent<string>).detail;
    if (!传送地点.has(destination)) return;
    try {
      if (this.socket?.readyState !== WebSocket.OPEN) throw new Error('尚未连上世界');
      this.发送('world:teleport', { destination });
    } catch (错误) {
      throw 传送失败错误(destination, 错误);
    }
  };
  private readonly 出生同步监听 = () => { if (!this.已同步出生) this.同步出生位置(); };
  private 同步出生位置(): void {
    if (this.已同步出生) return;
    const 自己 = this.快照?.self as { position?: { x?: number; y?: number; z?: number }; heading?: unknown; vehicleId?: unknown; vehicleSeat?: unknown; 本地模式?: unknown } | undefined;
    const position = 自己?.position;
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) return;
    const manager = window.__game?.controllerManager;
    if (!manager?.setMode || !manager.teleportActiveTo) return;
    const 朝向 = 数字(自己?.heading, 0);
    const 载具 = typeof 自己?.vehicleId === 'string' && 自己.vehicleId.length > 0 ? 自己.vehicleId : '';
    const 座位 = 规范化座位(自己?.vehicleSeat);
    const 载具实体 = 载具 ? (this.快照?.entities ?? []).find(项 => 项?.id === 载具) as { variant?: unknown; 型号?: unknown } | undefined : undefined;
    try {
      if (载具) manager.设置服务器载具?.(载具, 座位, 载具模式(载具实体?.variant ?? 自己?.本地模式), 文本(载具实体?.型号) || null);
      else if (自己?.本地模式 === 'diving') manager.设置服务器潜水?.(true);
      else if (自己?.本地模式 === 'parachute') manager.设置服务器跳伞?.(true);
      else manager.setMode('person');
      manager.teleportActiveTo(Number(position.x), Number(position.z), 朝向, 数字(position.y));
    } catch (error) {
      console.error('出生同步失败', error instanceof Error ? error.message : '未知错误');
      return;
    }
    this.已同步出生 = true;
    this.排出积压事件();
    window.dispatchEvent(new Event('leonida:player-ready'));
  }
  private 控制器(): 游戏接口['controllerManager'] | undefined {
    return window.__game?.controllerManager as unknown as 游戏接口['controllerManager'] | undefined;
  }
  private 播放远端回放(): void {
    const 玩家 = this.远端回放?.取回放(现在毫秒()) ?? [];
    if (玩家.length > 0) window.__leonidaLatestPlayers = 玩家;
  }
  private 安装联机回放(): void {
    if (this.联机回放已装) return;
    const 管理 = this.控制器();
    if (!管理?.设置联机回放) return;
    管理.设置联机回放({ 每固定步: () => this.播放远端回放() });
    this.联机回放已装 = true;
  }
  private 安排输入节拍(): void {
    if (this.已注销) return;
    const 现在 = 现在毫秒();
    const 推进 = 推进输入节拍(this.输入节拍状态, 现在);
    if (推进.拍数 > 0) this.发送输入();
    if (this.已注销) return;
    this.启动定时器 = window.setTimeout(() => this.安排输入节拍(), Math.max(0, 推进.下次毫秒 - 现在毫秒()));
  }
  private 已同步出生 = false;
  private readonly 待派发事件: 世界事件[] = [];
  private 丢弃事件数 = 0;
  private 协议不符 = false;
  private readonly 已警告帧 = new Set<string>();
  private readonly 抢车QTE = new 抢车QTE界面();
  private readonly HUD = new 游戏HUD();
  private readonly 双持 = new 双持HUD();
  private readonly 近战HUD = new 近战状态HUD();
  private readonly 轮盘 = new 武器轮盘({ 选择: (武器: string) => { if (是武器编号(武器)) this.发送('weapon:equip', { weaponId: 武器 }); }, 换装: 请求 => this.发送('weapon:swap', { 旧武器: 请求.旧武器, 新武器: 请求.新武器 }), 取消: () => this.分层提示('上下文提示', 取文本('战斗.轮盘.已取消')) });
  private 近战输入: { 销毁(): void } | null = null;
  private 双持开启 = false;
  private 副手请求At = 0;
  private 副手待确认 = false;
  private 主动手: 双持手 = '右';
  private 车斗: { 销毁(): void; 刷新(): void } | null = null;
  private 主角档案缓存: 主角档案表 = {};
  private 上次航点签名 = '';
  private 主角切换冷却至 = 0;
  private 当前主角: 主角代号 = 'lucia';
  private 外观管线: 外观同步器 | null = null;
  private 主角名节点: HTMLDivElement | null = null;
  private 外观同步(): 外观同步器 {
    if (!this.外观管线) this.外观管线 = 创建外观同步器({ 派发: (主角) => window.dispatchEvent(new CustomEvent('leonida:character-switched', { detail: { character: 主角 } })) });
    return this.外观管线;
  }
  private readonly 处理主角切换键 = (event: Event) => { this.处理主角切换(event); };
  处理主角切换(event: Event): void {
    if (event.type !== 'keydown' || (event as KeyboardEvent).repeat) return;
    if (this.已注销) return;
    if (意图.有打开面板()) return;
    if (!意图.是(event, '切换主角')) return;
    this.尝试切换主角();
  }
  private 尝试切换主角(): void {
    const 自己 = this.快照?.self as Record<string, unknown> | undefined;
    if (!自己) return;
    const 当前: 主角代号 = 是主角代号(自己.character) ? 自己.character : this.当前主角;
    const 目标 = 另一主角(当前);
    const 实时 = 规范主角档案({ 位置: 自己.position, 生命: 自己.health, 通缉: { 等级: 自己.wantedLevel, 热度: 自己.wantedHeat }, 携行: 自己.携行, 现金: 自己.cash });
    const 档案表: 主角档案表 = 实时 ? { ...this.主角档案缓存, [当前]: 实时 } : this.主角档案缓存;
    const 通缉等级 = 自己.通缉状态 !== undefined && 自己.通缉状态 !== 'none' ? Math.max(1, Number(自己.wantedLevel) || 0) : Number(自己.wantedLevel) || 0;
    const 结果 = 执行主角切换({
      当前,
      目标,
      现在: performance.now(),
      冷却截止: this.主角切换冷却至,
      通缉等级,
      任务中: this.任务快照列表.some(项 => 项.状态 === '进行中'),
      车内: Boolean(自己.vehicleId),
      存活: 自己.alive !== false,
      档案表: 实时 && !档案表[目标] ? { ...档案表, [目标]: 实时 } : 档案表,
      当前状态: 实时 ?? undefined
    });
    if (!结果.成功) {
      this.分层提示('上下文提示', 取文本(切换拒绝提示键(结果.拒绝码 ?? '目标不存在')));
      return;
    }
    const 目标主角 = 结果.当前主角 as 主角代号;
    this.主角档案缓存 = 结果.档案表;
    this.主角切换冷却至 = 结果.冷却截止;
    this.当前主角 = 目标主角;
    this.渲染主角名();
    this.外观同步().立即(目标主角, 现在毫秒());
    this.分层提示('任务', 取文本('双主角.切换成功').replace('{名称}', 取文本(主角名称键(目标主角))));
  }
  private 渲染主角名(): void {
    if (typeof document === 'undefined') return;
    let 节点 = this.主角名节点;
    if (!节点 || !节点.isConnected) {
      节点 = document.createElement('div');
      节点.id = 'hud-protagonist';
      节点.className = 'hud-protagonist';
      节点.setAttribute('aria-live', 'polite');
      节点.style.cssText = 'position:fixed;left:18px;bottom:96px;z-index:45;padding:3px 10px;border-radius:8px;background:rgba(12,12,16,.5);border:1px solid rgba(255,255,255,.16);color:#f3f3f3;font-size:12px;letter-spacing:.14em;pointer-events:none;font-family:inherit';
      document.body.append(节点);
      this.主角名节点 = 节点;
    }
    节点.textContent = 取文本(主角名称键(this.当前主角));
  }
  private 对齐外观主角(主角: 主角代号): void {
    this.外观同步().收到权威(主角, 现在毫秒());
  }
  private readonly 处理外观已应用 = (event: Event): void => {
    this.记录外观已应用((event as CustomEvent<{ character?: unknown; 成功?: unknown }>).detail);
  };
  private 记录外观已应用(详情: { character?: unknown; 成功?: unknown } | undefined): void {
    if (!是主角代号(详情?.character)) return;
    this.外观同步().收到已应用(详情.character, 详情.成功 !== false);
  }
  private readonly 处理角色就绪 = (event: Event): void => {
    this.记录外观已应用((event as CustomEvent<{ character?: unknown }>).detail);
    this.外观同步().重试(现在毫秒());
  };
  private readonly 处理双持键 = (event: Event) => {
    if (event.type !== 'keydown' || (event as KeyboardEvent).repeat) return;
    if (this.已暂停 || this.已注销) return;
    if (意图.是(event, '双持')) {
      const 武器 = this.玩家武器();
      if (!双持可用(武器)) {
        this.双持开启 = false;
        this.刷新双持();
        this.分层提示('上下文提示', 取文本('双持.不可用'));
        return;
      }
      this.双持开启 = !this.双持开启;
      if (this.双持开启) {
        this.发送('offhand:equip', { weaponId: 武器 });
        this.副手请求At = performance.now();
        this.副手待确认 = true;
      } else {
        this.发送('offhand:drop');
        this.副手待确认 = false;
      }
      this.刷新双持();
      this.分层提示('上下文提示', this.双持开启 ? 主动手反馈(this.主动手) : 取文本('双持.已收起'));
      return;
    }
    if (意图.是(event, '换手') && this.双持开启) {
      this.主动手 = this.主动手 === '右' ? '左' : '右';
      this.发送('offhand:swap');
      this.刷新双持();
      this.分层提示('上下文提示', 主动手反馈(this.主动手));
    }
  };
  private 刷新双持(): void {
    const self = this.快照?.self ?? {};
    const 视图 = 双持视图({
      weapon: self.weapon,
      weapons: self.weapons as Record<string, { magazine?: unknown; reserve?: unknown } | undefined> | undefined,
      副手: self.副手 as { 武器id: string; magazine: number; reserve: number } | null | undefined,
      主动手: this.主动手
    });
    if (this.副手待确认) {
      if (视图.服务端副手) this.副手待确认 = false;
      else if (performance.now() - this.副手请求At > 副手确认超时毫秒) {
        this.副手待确认 = false;
        this.双持开启 = false;
        this.分层提示('上下文提示', 取文本('双持.不可用'));
      }
    } else if (this.双持开启 && !视图.服务端副手) {
      this.双持开启 = false;
    }
    this.双持.更新(视图);
    this.HUD.设置双持(视图.服务端副手);
  }
  private readonly 就绪装车斗 = (): void => { this.确保车斗(); this.注入射击地面高度(); };
  private 地面高度已注入 = false;
  private 注入射击地面高度(): void {
    const 反馈 = (window as unknown as { __game?: { 射击反馈?: { 地面高度源?: (x: number, z: number) => number | null; 设置地面高度源?: (源: (x: number, z: number) => number | null) => void } } }).__game?.射击反馈;
    if (!反馈?.设置地面高度源 || this.地面高度已注入) return;
    const 原源 = typeof 反馈.地面高度源 === 'function' ? 反馈.地面高度源.bind(反馈) : null;
    反馈.设置地面高度源((x, z) => {
      const 室内系统 = (window as unknown as { __game?: { 室内?: { 当前?: { 室内?: { 地面Y?: unknown } } } } }).__game?.室内;
      const 地面Y = Number(室内系统?.当前?.室内?.地面Y);
      if (this.快照?.self?.室内) return Number.isFinite(地面Y) ? 地面Y : null;
      if (Number.isFinite(地面Y)) return 地面Y;
      return 原源 ? 原源(x, z) : null;
    });
    this.地面高度已注入 = true;
  }
  private 确保车斗(): void {
    if (this.车斗) return;
    const 场景 = window.__game?.scene;
    if (!场景) return;
    this.车斗 = 安装载具储物({
      场景,
      取玩家位置: () => {
        const 位 = 安全平面位置(this.最近位置);
        if (!位) {
          if (!this.位置护栏已记) { this.位置护栏已记 = true; console.warn('[载具储物] 位置未就绪：取玩家位置 暂按 (0,0) 兜底'); }
          return { x: 0, z: 0 };
        }
        return 位;
      },
      取最近载具: () => this.最近储物载具(),
      取背包: () => this.背包快照().槽.map(槽 => ({ 物品id: 槽.物品id, 数量: 槽.数量 })),
      放入: (_载具id: string, 物品id: string, 数量: number) => { this.发送请求('storage:put', { 物品id, 数量 }); },
      取出: (_载具id: string, 物品id: string, 数量: number) => { this.发送请求('storage:take', { 物品id, 数量 }); },
      开合变化: (开: boolean, 载具id: string | null) => {
        if (!载具id) return;
        if (开) {
          if (this.发送请求('storage:open', { vehicleId: 载具id })) window.dispatchEvent(new CustomEvent('leonida:vehicle-storage', { detail: { 载具id } }));
        } else {
          this.发送请求('storage:close', {});
          window.dispatchEvent(new CustomEvent('leonida:vehicle-storage', { detail: { 关闭: true } }));
        }
      }
    });
  }
  private readonly 篮球 = new 篮球系统((type, payload) => this.发送(type, payload), value => this.分层提示('篮球进度', value));
  private readonly 处理模式 = (event: Event) => {
    const detail = (event as CustomEvent<string>).detail;
    if (['person', 'car', 'cyclist', 'helicopter', 'diving', 'basketball'].includes(detail)) this.本地模式 = detail;
    if (detail === 'basketball') this.篮球.激活模式();
    else this.篮球.退出模式();
  };
  private readonly 处理位置 = (event: Event) => {
    const detail = (event as CustomEvent<Record<string, unknown>>).detail || {};
    this.最近位置 = { x: 数字(detail.x), y: 数字(detail.y), z: 数字(detail.z) };
    const 面向弧度 = Number(detail.heading);
    if (Number.isFinite(面向弧度)) this.朝向度 = 弧度转罗盘朝向(面向弧度);
    const coordinate = 元素('player-coordinates');
    if (coordinate) coordinate.textContent = 坐标文本(this.最近位置.x, this.最近位置.y, this.最近位置.z);
  };
  private readonly 处理反馈冲击 = (event: Event) => {
    const 投递 = (event as CustomEvent<{ 投递?: { 类别?: unknown; 镜头?: { 震动?: unknown; 缩放?: unknown } } }>).detail?.投递;
    const 镜头 = 投递?.镜头;
    if (!镜头 || !轻冲击适用(投递?.类别)) return;
    const 相机 = (window as unknown as { __game?: { cameraSystem?: { 轻冲击?(震动: number, 缩放: number): void } } }).__game?.cameraSystem;
    if (!相机 || typeof 相机.轻冲击 !== 'function') return;
    try { 相机.轻冲击(Number(镜头.震动) || 0, Number(镜头.缩放) || 0); } catch (错误) { 记录静默异常('界面桥', '轻镜头冲击失败', 错误, { 频控: 60 }); }
  };
  private readonly 处理事件 = (event: Event) => {
    const detail = (event as CustomEvent<Record<string, unknown>>).detail || {};
    const 玩法 = (this.快照?.self as Record<string, unknown> | undefined)?.玩法 as Record<string, unknown> | undefined;
    if (玩法 && 玩法.类型 === '射击靶') {
      this.发送('play:fire', { pitch: 取相机俯仰() });
      return;
    }
    this.发送('combat:shoot', { held: detail.held === true, 瞄准: (this.快照?.self as { 姿态?: { 瞄准?: unknown } } | undefined)?.姿态?.瞄准 === true });
  };
  private readonly 处理近战 = (event: Event) => {
    const 玩法 = (this.快照?.self as Record<string, unknown> | undefined)?.玩法 as Record<string, unknown> | undefined;
    if (玩法 && 玩法.类型 === '射击靶') return;
    const 招式 = (event as CustomEvent<{ 招式?: unknown }>).detail?.招式 === '重击' ? '重击' : '轻击';
    this.发送('combat:melee', { 招式 });
  };
  private readonly 处理近战意图 = (事件: 近战派发事件) => {
    if (this.已暂停 || this.已注销 || !this.快照?.self) return;
    if (事件.类型 === '格挡') this.发送('combat:guard', { 按住: 事件.按住 });
    else if (事件.类型 === '闪避') this.发送('combat:dodge', { 方向: 事件.方向 });
    else if (事件.类型 === '擒拿') this.发送('combat:grab', {});
    else if (事件.类型 === '处决') {
      const 目标 = this.附近可处决目标();
      if (!目标) return;
      const 环境 = this.场景处决提示();
      this.发送('combat:execute', 环境 ? { 目标: 目标.id, 环境 } : { 目标: 目标.id });
    } else if (事件.类型 === '挣脱') this.发送('combat:escape');
    else if (事件.类型 === '释放') this.发送('combat:release');
  };
  private 近战快照(): Record<string, unknown> {
    return (this.快照?.self?.近战 as Record<string, unknown> | undefined) ?? {};
  }
  private 被擒中(): boolean {
    return this.近战快照().被擒 === true;
  }
  附近可处决目标(): { id: string; 距离: number } | null {
    const 自己 = this.快照?.self as { id?: unknown; position?: { x?: unknown; z?: unknown } } | undefined;
    const 位置 = 自己?.position;
    if (!位置 || !Number.isFinite(Number(位置.x)) || !Number.isFinite(Number(位置.z))) return null;
    let 最佳: { id: string; 距离: number } | null = null;
    for (const 玩家 of this.快照?.players ?? []) {
      if (!玩家 || 玩家.id === 自己?.id) continue;
      const 状态 = ((玩家 as unknown as Record<string, unknown>).近战 ?? {}) as Record<string, unknown>;
      if (状态.倒地 !== true && 状态.被擒 !== true) continue;
      const 坐标 = 玩家.position as { x?: unknown; z?: unknown } | undefined;
      const 距离 = Math.hypot(Number(坐标?.x) - Number(位置.x), Number(坐标?.z) - Number(位置.z));
      if (!Number.isFinite(距离) || 距离 > 处决参数.距离米 + 0.45) continue;
      if (!最佳 || 距离 < 最佳.距离) 最佳 = { id: String(玩家.id), 距离 };
    }
    return 最佳;
  }
  private 可处决中(): boolean {
    return this.附近可处决目标() !== null;
  }
  private 场景处决提示(): 环境处决类型 | null {
    const 自己 = this.快照?.self as { position?: { x?: number; z?: number }; 室内?: unknown } | undefined;
    if (自己?.室内) return '撞墙';
    const 位置 = 自己?.position;
    if (!位置 || !Number.isFinite(Number(位置.x)) || !Number.isFinite(Number(位置.z))) return null;
    for (const 实体 of this.快照?.entities ?? []) {
      if (实体.kind !== 'vehicle') continue;
      const 坐标 = 实体.position as { x?: unknown; z?: unknown } | undefined;
      const 距离 = Math.hypot(Number(坐标?.x) - Number(位置.x), Number(坐标?.z) - Number(位置.z));
      if (距离 <= 处决参数.环境距离米 + 0.45 && 环境处决提示表.拖出车窗.类型 === '车窗') return '拖出车窗';
    }
    return null;
  }
  private readonly 处理轮盘 = () => this.切换轮盘();
  private readonly 处理轮盘关闭 = () => { if (this.轮盘.可见()) this.轮盘.关闭(); };
  private readonly 轮盘松开 = (事件: KeyboardEvent) => {
    if (事件.code !== 'Tab' || !this.轮盘.可见()) return;
    事件.preventDefault();
    this.轮盘.确认();
  };
  private readonly 轮盘按键 = (事件: KeyboardEvent) => {
    if (!this.轮盘.可见()) return;
    if (this.轮盘.按键(事件)) 事件.stopImmediatePropagation();
  };
  private readonly 处理装填 = () => this.发送('weapon:reload');
  private readonly 处理角色动作 = (event: Event) => {
    const 动作 = (event as CustomEvent<string>).detail;
    if (['jump', 'wave', 'crouch', 'aim', 'swim', 'climb', 'exitSwim'].includes(动作)) this.瞬时动作.set(动作, performance.now() + 180);
  };
  private 登车重试余量 = 0;
  private readonly 处理上车 = () => {
    if (this.快照?.self?.vehicleId) {
      this.登车重试余量 = 0;
      this.发送('vehicle:exit');
      return;
    }
    this.登车重试余量 = 登车重试次数;
    this.尝试登车();
  };
  private readonly 处理换座键 = (event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (this.已暂停 || this.已注销) return;
    if (意图.有打开面板()) return;
    const 目标 = event.target as HTMLElement | null;
    if (目标 && (目标.tagName === 'INPUT' || 目标.tagName === 'TEXTAREA' || 目标.tagName === 'SELECT')) return;
    if (!意图.是按下(event, '上车')) return;
    if (!this.快照?.self?.vehicleId) return;
    const 换座 = this.可换座目标();
    if (!换座) return;
    event.preventDefault();
    this.发送('vehicle:seat', { seat: 换座 });
  };
  private 可换座目标(): 座位标识 | null {
    const 自己 = this.快照?.self as { id?: unknown; vehicleId?: unknown; vehicleSeat?: unknown } | undefined;
    const 载具id = typeof 自己?.vehicleId === 'string' ? 自己.vehicleId : '';
    if (!载具id) return null;
    const 实体 = (this.快照?.entities ?? []).find(项 => 项.id === 载具id) as { seats?: unknown } | undefined;
    const 座位数 = Math.max(1, Math.floor(Number(实体?.seats ?? 2)));
    if (座位数 < 2) return null;
    const 自己id = typeof 自己?.id === 'string' ? 自己.id : '';
    const 当前 = 规范化座位(自己?.vehicleSeat);
    const 占用 = (this.快照?.players ?? []).filter(项 => 项 && 项.vehicleId === 载具id && 项.id !== 自己id).map(项 => 规范化座位(项.vehicleSeat));
    if (当前 !== 'driver' && !占用.includes('driver')) return 'driver';
    return 下个空座(当前, 占用, 座位数);
  }
  private 当前座位(): 座位标识 {
    return 规范化座位(this.快照?.self?.vehicleSeat);
  }
  private 换座文本键(座位: 座位标识, 前缀: '交互' | '提示'): string {
    if (座位 === 'driver') return 前缀 === '交互' ? '交互.换到驾驶座' : '提示.换到驾驶座';
    if (座位 === 'passenger') return 前缀 === '交互' ? (this.当前座位() === 'driver' ? '交互.换座让位' : '交互.换到副驾') : '提示.换到副驾';
    return 前缀 === '交互' ? (座位 === 'left' ? '交互.换到左座' : '交互.换到后排中座') : (座位 === 'left' ? '提示.换到左座' : '提示.换到后排中座');
  }
  private 刷新换座提示(): void {
    const 换座 = this.可换座目标();
    if (换座 === this.上次换座提示) return;
    const 首次 = this.上次换座提示 === null && 换座 !== null;
    this.上次换座提示 = 换座;
    if (首次) this.分层提示('上下文提示', 取文本('交互.换座入口提示'));
    const 文本内容 = 换座 ? 取文本(this.换座文本键(换座, '交互')) : '';
    window.dispatchEvent(new CustomEvent('leonida:world-hint', {
      detail: { 来源: '载具换座', 提示: 换座 && 文本内容 ? { 文本: 文本内容, 按键: 世界交互按键.换座, 优先级: 30 } : null }
    }));
  }
  private 上次换座提示: 座位标识 | null = null;
  private 上次交互At = Number.NEGATIVE_INFINITY;
  private readonly 处理世界动作 = (event: Event) => {
    const 来源 = (event as CustomEvent<{ 来源?: unknown }>).detail?.来源;
    if (来源 === '载具换座') {
      const 换座 = this.可换座目标();
      if (换座) this.发送('vehicle:seat', { seat: 换座 });
      return;
    }
    if (来源 !== '载具' || !this.快照?.self?.vehicleId) return;
    const 现在 = performance.now();
    const 双击 = 现在 - this.上次交互At <= 换座双击间隔毫秒;
    this.上次交互At = 双击 ? Number.NEGATIVE_INFINITY : 现在;
    if (!双击) return;
    const 换座 = this.可换座目标();
    if (换座) this.发送('vehicle:seat', { seat: 换座 });
  };
  private 服务端登车候选(): 登车候选[] {
    return (this.快照?.entities || []).flatMap((entity: 网络实体) => {
      if (entity.kind !== 'vehicle' || !entity.position || typeof entity.id !== 'string') return [];
      const 坐标 = entity.position as { x?: unknown; z?: unknown };
      return [{ id: entity.id, x: 数字(坐标.x), z: 数字(坐标.z), 来源: '服务端' as const }];
    });
  }
  private 街面登车候选(): 登车候选[] {
    const 位置 = this.快照?.self?.position as { x?: unknown; z?: unknown } | undefined;
    if (!位置) return [];
    const 系统 = (window as unknown as { __game?: { trafficSystem?: { 取可接管车辆?: (点: { x: number; z: number }) => unknown } } }).__game?.trafficSystem;
    const 列表 = 系统?.取可接管车辆?.({ x: 数字(位置.x), z: 数字(位置.z) });
    if (!Array.isArray(列表)) return [];
    const 候选: 登车候选[] = [];
    for (const 项 of 列表) {
      if (!项 || typeof 项 !== 'object') continue;
      const 记录 = 项 as Record<string, unknown>;
      if (typeof 记录.id !== 'string' || !记录.id.startsWith('traffic:')) continue;
      const x = 数字(记录.x, Number.NaN);
      const z = 数字(记录.z, Number.NaN);
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      候选.push({ id: 记录.id, x, z, 来源: '街面', 有司机: 记录.有司机 === true, 朝向: 数字(记录.朝向), 型号: typeof 记录.型号 === 'string' ? 记录.型号 : 'sedan', 槽: 数字(记录.槽, -1) });
    }
    return 候选;
  }
  private 载具交互候选(): 登车交互结论 | null {
    const 位置 = this.快照?.self?.position as { x?: unknown; z?: unknown } | undefined;
    if (!位置) return null;
    const 点 = { x: 数字(位置.x), z: 数字(位置.z) };
    const 候选 = 选最近登车候选(点, this.服务端登车候选()) ?? 选最近登车候选(点, this.街面登车候选());
    if (!候选) return null;
    const 距离米 = 到候选距离(点, 候选);
    if (候选.来源 === '街面') {
      const 有司机 = 候选.有司机 === true;
      return { id: 候选.id, 距离米, 有司机, 抢车: 是否可抢车(距离米, 有司机), 来源: '街面', x: 候选.x, z: 候选.z, 朝向: 候选.朝向, 型号: 候选.型号, 槽: 候选.槽 };
    }
    const 司机 = (this.快照?.players || []).find(player => player && player.vehicleId === 候选.id && player.vehicleSeat === 'driver');
    const 有司机 = Boolean(司机 && 司机.id !== this.快照?.self?.id);
    return { id: 候选.id, 距离米, 有司机, 抢车: 是否可抢车(距离米, 有司机), 来源: '服务端', x: 候选.x, z: 候选.z };
  }
  private 尝试登车(): void {
    if (this.已注销 || this.快照?.self?.vehicleId) { this.登车重试余量 = 0; return; }
    const 候选 = this.载具交互候选();
    if (!候选) {
      if (this.登车重试余量 <= 0) return;
      this.登车重试余量 -= 1;
      window.setTimeout(() => this.尝试登车(), 登车重试间隔毫秒);
      return;
    }
    this.登车重试余量 = 0;
    if (候选.来源 === '街面') {
      this.发送('traffic:takeover', { x: 候选.x, z: 候选.z, heading: 候选.朝向 ?? 0, 型号: 候选.型号 ?? 'sedan', 槽: 候选.槽 ?? -1, 拽: 候选.抢车 });
      return;
    }
    if (候选.抢车) { this.发送('vehicle:carjack', { vehicleId: 候选.id }); return; }
    this.发送('vehicle:enter', { vehicleId: 候选.id, ...(候选.有司机 ? {} : { seat: 'driver' as const }) });
  };
  private readonly 处理跳伞 = () => {
    if (this.快照?.self?.本地模式 === 'helicopter') this.发送('vehicle:parachute');
  };
  private readonly 处理就座 = (event: Event) => {
    const 就座 = (event as CustomEvent<{ 就座?: unknown }>).detail?.就座;
    this.已就座 = Boolean(就座);
  };
  private readonly 处理任务动作 = (event: Event) => {
    const 来源 = (event as CustomEvent<{ 来源?: unknown }>).detail?.来源;
    if (来源 === '任务') this.尝试任务交互();
  };
  private 可交互任务(): 任务界面项 | null {
    const 任务 = this.任务快照列表.find(项 => 项.状态 === '进行中' && 项.原生);
    if (!任务) return null;
    return ['交互', '对话', '过场', '抉择'].includes(String(任务.原型)) ? 任务 : null;
  }
  private 任务交互目标(任务: 任务快照项): { x?: unknown; z?: unknown } | null {
    const 目标列表 = Array.isArray(this.快照?.objectives) ? this.快照.objectives : [];
    return 目标列表.find(目标 => 目标?.任务id === 任务.id) ?? null;
  }
  private 刷新任务提示(): void {
    const 任务 = this.已暂停 || this.已注销 ? null : this.可交互任务();
    const 目标 = 任务 ? this.任务交互目标(任务) : null;
    const 位置 = this.快照?.self?.position as { x?: unknown; z?: unknown } | undefined;
    const 可达 = Boolean(任务 && 在任务交互提示范围内(位置, 目标));
    window.dispatchEvent(new CustomEvent('leonida:world-hint', { detail: { 来源: '任务', 提示: 可达 && 任务 ? { 文本: 取文本('交互.任务').replace('{名称}', 任务.名称 ?? ''), 按键: 世界交互按键.交互, 优先级: 45 } : null } }));
  }
  private 尝试任务交互(): void {
    if (this.已暂停 || this.已注销) return;
    const 任务 = this.任务快照列表.find(项 => 项.状态 === '进行中' && 项.原生);
    if (!任务) return;
    if (任务.原型 === '过场') this.任务继续();
    else if (任务.原型 === '抉择') this.分层提示('任务', 取文本('任务.抉择提示'));
    else this.任务互动();
  }
  private readonly 处理潜水键 = (event: Event) => {
    if (event.type !== 'keydown') return;
    if (this.已暂停 || this.已注销) return;
    if (!意图.是按下(event, '出入水')) return;
    const 模式 = this.快照?.self?.本地模式;
    if (模式 === 'swim' || 模式 === 'person') { this.本地模式 = 'diving'; this.发送('dive:enter'); return; }
    if (模式 === 'diving') { this.本地模式 = 'swim'; this.发送('dive:exit'); }
  };
  private 已上报发现 = new Set<string>();
  private readonly 上报发现 = () => {
    if (this.快照?.self?.本地模式 !== 'diving') return;
    const 位置 = this.快照?.self?.position as { x?: number; y?: number; z?: number } | undefined;
    if (!位置) return;
    const 已发现 = new Set(Array.isArray(this.快照.self.水下发现) ? this.快照.self.水下发现.map(String) : []);
    for (const 点 of 发现注册表) {
      if (已发现.has(点.id) || this.已上报发现.has(点.id)) continue;
      const 距离 = Math.hypot((位置.x ?? 0) - 点.x, (位置.y ?? 0) - 点.y, (位置.z ?? 0) - 点.z);
      if (距离 <= 潜水参数.发现半径) { this.已上报发现.add(点.id); this.发送('dive:discover', { pointId: 点.id }); }
    }
  };
  private readonly 处理接取 = () => this.发送('mission:accept');
  private readonly 处理失败动作 = (event: Event) => {
    const 详情 = (event as CustomEvent<{ 编号?: string; 任务id?: string }>).detail;
    if (详情?.编号 === '重试任务') {
      this.发送('mission:restart', 详情.任务id ? { missionId: 详情.任务id } : {});
      return;
    }
    if (详情?.编号 === '跳过检查点') {
      this.发送('mission:skip', 详情.任务id ? { missionId: 详情.任务id } : {});
      return;
    }
    if (详情?.编号 === '退出任务') this.发送('mission:abort');
  };
  private 最近玩家 = '';
  private 邀请者 = '';
  private 朝向度 = 0;
  组队状态: 'none' | 'invited' | 'formed' = 'none';
  队伍状态快照(): 'none' | 'invited' | 'formed' {
    const 房间 = this.快照?.room as { 队伍?: { 成员?: unknown[] }; 队伍邀请?: unknown[] } | undefined;
    if (Array.isArray(房间?.队伍?.成员) && 房间.队伍.成员.length > 1) return 'formed';
    if (Array.isArray(房间?.队伍邀请) && 房间.队伍邀请.length > 0) return 'invited';
    return this.组队状态;
  }
  private readonly 处理玩家动作 = (event: Event) => {
    const action = (event as CustomEvent<string>).detail;
    if (action === 'team:accept' && this.邀请者) this.发送('player:interact', { targetId: this.邀请者, action });
    else if (this.最近玩家) this.发送('player:interact', { targetId: this.最近玩家, action });
  };
  接受任务(missionId: string): void { this.发送('mission:accept', { missionId }); }
  任务互动(): void { this.发送('mission:interact'); }
  任务继续(): void { this.发送('mission:confirm'); }
  任务攻击(): void { this.发送('mission:attack'); }
  任务抉择(选项: string): void {
    const 任务 = this.任务快照列表.find(项 => 项.状态 === '进行中');
    if (任务) this.发送('mission:choose', { missionId: 任务.id, option: 选项 });
  }
  放弃任务(): void { this.发送('mission:abort'); }
  发送动作(动作: string, 参数?: Record<string, unknown>): void { this.发送(动作, 参数); }
  任务列表(): 任务快照项[] { return this.任务快照列表.map(任务 => ({ ...任务, steps: [...任务.steps], 前置: [...任务.前置], 奖励其他: [...任务.奖励其他] })); }
  抢劫状态(): 抢劫快照项 | null { return 规范化抢劫快照(this.快照?.self?.抢劫); }
  玩法状态(): 玩法快照项 | null { return 规范化玩法快照(this.快照?.self?.玩法); }
  商店状态(): Record<string, 商店快照项> { return 规范化商店快照(this.快照?.room?.商店); }
  正在瞄准(): boolean {
    const 姿态 = this.快照?.self?.姿态 as { 瞄准?: unknown } | undefined;
    return 姿态?.瞄准 === true;
  }

  附近警察(): 警察点位[] {
    const 服务器 = 规范附近警察(this.快照?.self?.附近警察);
    if (服务器.length) return 服务器;
    return this.追捕快照()?.预测 ?? [];
  }

  追捕快照(): 追捕快照 | null {
    const 自己 = this.快照?.self as Record<string, unknown> | undefined;
    if (!自己) return null;
    const 星级 = this.取通缉星级(自己);
    const 服务器附近 = 规范附近警察(自己.附近警察);
    const 原始状态 = typeof 自己.通缉状态 === 'string' ? 自己.通缉状态.trim() : '';
    const 服务器状态 = 原始状态 && 原始状态 !== 'none' ? 原始状态 : null;
    const 原始热区 = 自己.通缉热区 as { x?: unknown; z?: unknown } | null | undefined;
    const 热区x = Number(原始热区?.x);
    const 热区z = Number(原始热区?.z);
    const 热区 = Number.isFinite(热区x) && Number.isFinite(热区z) ? { x: 热区x, z: 热区z } : null;
    if (服务器附近.length || 服务器状态) {
      return { 星级, 状态: 服务器状态, 热区, 附近: 服务器附近, 预测: [], 数据来源: '服务器' };
    }
    if (星级 <= 0) return null;
    const 位置 = 自己.position as { x?: unknown; z?: unknown } | undefined;
    const x = Number(位置?.x);
    const z = Number(位置?.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    const 朝向 = Number(自己.heading) || 0;
    return {
      星级,
      状态: 本地追捕状态({ 视线: false, 距离米: Number.POSITIVE_INFINITY, 视距米: 0, 最后目击经过秒: 0, 星级 }),
      热区: 热区 ?? { x, z },
      附近: [],
      预测: 预测追捕点位(星级, { x, z }, 朝向, 本地搜索半径(星级, 0)),
      数据来源: '本地预测'
    };
  }

  private 取通缉星级(自己: Record<string, unknown>): number {
    const 通缉 = 自己.wantedLevel ?? 自己.通缉;
    const 值 = typeof 通缉 === 'object' && 通缉 !== null ? (通缉 as { 等级?: unknown; 星级?: unknown }).等级 ?? (通缉 as { 星级?: unknown }).星级 : 通缉;
    const 数 = Number(值 ?? 自己.通缉星级 ?? 0);
    return Number.isFinite(数) ? Math.max(0, 数) : 0;
  }
  收藏列表(): string[] { return Array.isArray(this.快照?.self?.收藏) ? this.快照.self.收藏.map(String).filter(编号 => 编号.length > 0 && 编号.length <= 64) : []; }
  完成度(): 完成度明细 | null { return 规范化完成度(this.快照?.room?.完成度); }
  篮筐进度(): 篮筐进度 | null { return 规范化篮筐进度(this.快照?.self?.篮筐进度); }
  挑战状态(): { 挑战完成: string[]; 金牌: string[] } {
    const 完成 = Array.isArray(this.快照?.self?.挑战完成) ? this.快照.self.挑战完成.map(String).filter(编号 => 编号.length > 0 && 编号.length <= 64) : [];
    const 金牌 = Array.isArray(this.快照?.self?.金牌) ? this.快照.self.金牌.map(String).filter(编号 => 编号.length > 0 && 编号.length <= 64) : [];
    return { 挑战完成: 完成, 金牌 };
  }
  玩家武器(): string { return 文本(this.快照?.self?.weapon, 'fists'); }
  载具编号(): string { return 文本(this.快照?.self?.vehicleId); }

  最近储物载具(): { id: string; variant: string; position: { x: number; y: number; z: number }; 储物?: Record<string, unknown>; 储物规格?: Record<string, unknown> } | null {
    const 自己 = this.快照?.self as (Record<string, unknown> & { position?: unknown }) | undefined;
    const 自身位置 = 自己 && typeof 自己.position === 'object' && 自己.position ? 自己.position as { x?: unknown; z?: unknown } : null;
    const 位 = 安全平面位置(this.最近位置) ?? (自身位置 ? { x: Number(自身位置.x), z: Number(自身位置.z) } : null);
    if (!位 || !Number.isFinite(位.x) || !Number.isFinite(位.z)) return null;
    let 最近: { id: string; variant: string; position: { x: number; y: number; z: number }; 储物?: Record<string, unknown>; 储物规格?: Record<string, unknown>; 距离: number } | null = null;
    for (const 原始 of (this.快照?.entities ?? []) as Array<Record<string, unknown>>) {
      if (!原始 || 原始.kind !== 'vehicle' || typeof 原始.id !== 'string') continue;
      if (!原始.储物规格) continue;
      const 位置 = 原始.position as { x?: unknown; y?: unknown; z?: unknown } | undefined;
      if (!位置 || !Number.isFinite(Number(位置.x)) || !Number.isFinite(Number(位置.z))) continue;
      const 距离 = Math.hypot(Number(位置.x) - 位.x, Number(位置.z) - 位.z);
      if (距离 > 世界房间储物半径) continue;
      if (!最近 || 距离 < 最近.距离) 最近 = { id: 原始.id, variant: 文本(原始.variant), position: { x: Number(位置.x), y: 数字(位置.y), z: Number(位置.z) }, 储物: 原始.储物 as Record<string, unknown> | undefined, 储物规格: 原始.储物规格 as Record<string, unknown> | undefined, 距离 };
    }
    if (!最近) return null;
    return { id: 最近.id, variant: 最近.variant, position: 最近.position, 储物: 最近.储物, 储物规格: 最近.储物规格 };
  }

  载具储物快照(): { 载具id: string; 标题: string; 容量文本: string; 槽: Array<{ 物品id: string; 数量: number }> } | null {
    const 载具 = this.最近储物载具();
    const 快照 = 载具?.储物;
    if (!载具 || !快照) return null;
    const 规格 = 取载具规格(载具.variant);
    const 槽: Array<{ 物品id: string; 数量: number }> = [];
    const 源 = Array.isArray(快照.槽) ? 快照.槽 : [];
    for (const 项 of 源) {
      if (!Array.isArray(项) || typeof 项[0] !== 'string') continue;
      const 数量 = Math.floor(数字(项[1]));
      if (!Number.isSafeInteger(数量) || 数量 <= 0) continue;
      槽.push({ 物品id: 项[0], 数量 });
    }
    const 标题 = 取文本(规格.名称键);
    const 容量文本 = 取文本('车斗.容量').replace('{已用}', String(数字(快照.总件数))).replace('{上限}', String(数字(快照.件数上限, 规格.件数上限))).replace('{格}', String(数字(快照.已用格))).replace('{格上限}', String(数字(快照.格子上限, 规格.格数上限)));
    return { 载具id: 载具.id, 标题, 容量文本, 槽 };
  }

  打开载具储物(载具id: string): boolean {
    return this.发送请求('storage:open', { vehicleId: 载具id });
  }

  关闭载具储物(): boolean {
    return this.发送请求('storage:close', {});
  }

  存入载具(_载具id: string, 物品id: string, 数量: number): boolean {
    if (typeof 物品id !== 'string' || 物品id.length === 0 || 物品id.length > 48) return false;
    if (!Number.isSafeInteger(数量) || 数量 <= 0) return false;
    return this.发送请求('storage:put', { 物品id, 数量 });
  }

  取出载具(_载具id: string, 物品id: string, 数量: number): boolean {
    if (typeof 物品id !== 'string' || 物品id.length === 0 || 物品id.length > 48) return false;
    if (!Number.isSafeInteger(数量) || 数量 <= 0) return false;
    return this.发送请求('storage:take', { 物品id, 数量 });
  }

  车库快照(): { 现金: number; 上限: number; 车位: Array<{ 载具id: string; 车型名: string; 车种: '轿车' | '跑车' | '卡车' | '巴士' | '摩托' | '快艇' | '直升机'; 状态: '世界' | '停放' | '被盗' | '已售'; 状态文本: string; 改装摘要: string; 已投保: boolean; 已装追踪器: boolean; 售价: number; 登记费: number }> } | null {
    const 源 = (this.快照?.room as { 车库?: unknown } | undefined)?.车库;
    if (!源 || typeof 源 !== 'object') return null;
    const 记录 = 源 as { 上限?: unknown; 车位?: unknown };
    const 车种表: Record<string, '轿车' | '跑车' | '卡车' | '巴士' | '摩托' | '快艇' | '直升机'> = { 轿车: '轿车', 跑车: '跑车', 卡车: '卡车', 巴士: '巴士', 摩托: '摩托', 快艇: '快艇', 直升机: '直升机' };
    const 状态键表: Record<string, string> = { 世界: '车库.状态.世界', 停放: '车库.状态.停放', 被盗: '车库.状态.被盗', 已售: '车库.状态.已售' };
    const 状态表: Record<string, '世界' | '停放' | '被盗' | '已售'> = { 世界: '世界', 停放: '停放', 被盗: '被盗', 已售: '已售' };
    const 车位: Array<{ 载具id: string; 车型名: string; 车种: '轿车' | '跑车' | '卡车' | '巴士' | '摩托' | '快艇' | '直升机'; 状态: '世界' | '停放' | '被盗' | '已售'; 状态文本: string; 改装摘要: string; 已投保: boolean; 已装追踪器: boolean; 售价: number; 登记费: number }> = [];
    for (const 项 of Array.isArray(记录.车位) ? 记录.车位 : []) {
      if (!项 || typeof 项 !== 'object') continue;
      const 条目 = 项 as Record<string, unknown>;
      const 载具id = 文本(条目.载具id);
      if (!载具id) continue;
      const 车型 = 文本(条目.车型);
      const 状态 = 状态表[文本(条目.状态)] ?? '世界';
      const 车种 = 车种表[文本(条目.车种)] ?? 取车种(车型);
      车位.push({ 载具id, 车型名: 取文本(取载具规格(车型).名称键), 车种, 状态, 状态文本: 取文本(状态键表[状态] ?? '车库.状态.世界'), 改装摘要: 文本(条目.改装摘要), 已投保: 条目.已投保 === true, 已装追踪器: 条目.已装追踪器 === true, 售价: Math.max(0, Math.floor(数字(条目.售价))), 登记费: Math.max(0, Math.floor(数字(条目.登记费))) });
    }
    return { 现金: this.现金(), 上限: Math.max(0, Math.floor(数字(记录.上限))), 车位 };
  }

  存车库(载具id: string): boolean { return this.发送请求('garage:store', { vehicleId: 载具id }); }
  取车库(载具id: string): boolean { return this.发送请求('garage:take', { vehicleId: 载具id }); }
  召唤载具(载具id: string): boolean { return this.发送请求('garage:summon', { vehicleId: 载具id }); }
  卖车(载具id: string): boolean { return this.发送请求('garage:sell', { vehicleId: 载具id }); }
  投保载具(载具id: string): boolean { return this.发送请求('garage:insure', { vehicleId: 载具id }); }
  登记载具(载具id: string): boolean { return this.发送请求('garage:register', { vehicleId: 载具id }); }
  找回车(载具id: string): boolean { return this.发送请求('garage:recover', { vehicleId: 载具id }); }

  改装状态(载具id: string): Record<string, number> {
    const 源 = (this.快照?.room as { 载具改装?: unknown } | undefined)?.载具改装;
    if (!源 || typeof 源 !== 'object') return {};
    const 项 = (源 as Record<string, unknown>)[载具id];
    if (!项 || typeof 项 !== 'object') return {};
    const 改装 = (项 as { 改装?: unknown }).改装;
    if (!改装 || typeof 改装 !== 'object') return {};
    const 结果: Record<string, number> = {};
    for (const [类别, 等级] of Object.entries(改装 as Record<string, unknown>)) {
      const 值 = Math.floor(Number(等级));
      if (Number.isFinite(值) && 值 > 0) 结果[类别] = 值;
    }
    return 结果;
  }

  安装改装(载具id: string, 类别: string): boolean {
    if (typeof 类别 !== 'string' || 类别.length === 0 || 类别.length > 16) return false;
    return this.发送请求('mod:install', { vehicleId: 载具id, 类别 });
  }

  拆除改装(载具id: string, 类别: string): boolean {
    if (typeof 类别 !== 'string' || 类别.length === 0 || 类别.length > 16) return false;
    return this.发送请求('mod:remove', { vehicleId: 载具id, 类别 });
  }

  private 应用改装手感(): void {
    const 载具id = 文本(this.快照?.self?.vehicleId);
    if (!载具id) return;
    const 实体 = (window as unknown as { __game?: { controllerManager?: { getActiveEntity?: () => { 车辆型号?: string; vehicleVariant?: string; 改装?: Record<string, number>; 改装等级?: Record<string, number> } | null } } }).__game?.controllerManager?.getActiveEntity?.();
    if (!实体) return;
    const 改装 = this.改装状态(载具id);
    同步载具改装(实体, 改装);
    if (Object.keys(改装).length === 0) return;
    const 基础 = 车型抓地型号(this.快照?.entities?.find(项 => 项.id === 载具id)?.variant);
    const 目标 = 提升抓地型号(基础, 改装);
    if (实体.车辆型号 !== 目标) 实体.车辆型号 = 目标;
  }
  提示(文本内容: string): void { this.分层提示('上下文提示', 文本内容); }
  开始抢劫(商店id: string): boolean {
    if (typeof 商店id !== 'string' || !Object.hasOwn(商店表, 商店id)) return false;
    return this.发送请求('rob:start', { shopId: 商店id });
  }
  提交抢劫阶段(阶段: 'cashier' | 'hack' | 'box' | 'loot'): boolean {
    if (阶段 !== 'cashier' && 阶段 !== 'hack' && 阶段 !== 'box' && 阶段 !== 'loot') return false;
    return this.发送请求('rob:phase', { phase: 阶段 });
  }
  开始玩法(玩法id: string, 场地id: string): boolean {
    if (typeof 玩法id !== 'string' || typeof 场地id !== 'string') return false;
    const 定义 = 玩法定义表[玩法id as keyof typeof 玩法定义表];
    if (!定义 || !定义.场地.some(场地 => 场地.id === 场地id)) return false;
    return this.发送请求('play:start', { gameId: 玩法id, venueId: 场地id });
  }
  提交玩法(value: number): boolean {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) return false;
    return this.发送请求('play:act', { value });
  }
  结算玩法(): boolean { return this.发送请求('play:finish', {}); }
  放弃玩法(): boolean { return this.发送请求('play:abort', {}); }
  收集条目(条目id: string): boolean {
    if (typeof 条目id !== 'string' || !收藏注册表.some(条目 => 条目.id === 条目id)) return false;
    return this.发送请求('collect:take', { item: 条目id });
  }
  private 发送请求(type: string, payload: Record<string, unknown>): boolean {
    if (this.socket?.readyState !== WebSocket.OPEN) return false;
    this.发送(type, payload);
    return true;
  }
  现金(): number { return Math.max(0, Math.floor(数字(this.快照?.self?.cash))); }
  筹码(): number { return Math.max(0, Math.floor(数字(this.快照?.self?.casinoChips))); }
  拥有武器(): string[] {
    const 武器 = this.快照?.self?.weapons as Record<string, unknown> | undefined;
    return 武器 ? Object.keys(武器).filter(编号 => 是武器编号(编号)) : [];
  }
  背包物品(): string[] {
    const 栏 = this.快照?.self?.物品栏 as { 槽?: unknown; 物品?: unknown } | undefined;
    if (Array.isArray(栏?.槽)) return [...new Set(栏.槽.map((项) => Array.isArray(项) ? 项[0] : null).filter((项): 项 is string => typeof 项 === 'string'))];
    return Array.isArray(栏?.物品) ? [...new Set(栏.物品.filter((项): 项 is string => typeof 项 === 'string'))] : [];
  }

  背包快照(): { 槽: Array<{ 物品id: string; 数量: number }>; 格子上限: number; 单格上限: number; 总件数: number } {
    const 栏 = this.快照?.self?.物品栏 as { 槽?: unknown; 格子上限?: unknown; 单格上限?: unknown; 总件数?: unknown } | undefined;
    const 槽: Array<{ 物品id: string; 数量: number }> = [];
    if (Array.isArray(栏?.槽)) {
      for (const 项 of 栏.槽) {
        if (!Array.isArray(项) || typeof 项[0] !== 'string' || 项[0].length === 0 || 项[0].length > 48) continue;
        const 数量 = Math.floor(数字(项[1]));
        if (!Number.isSafeInteger(数量) || 数量 <= 0) continue;
        槽.push({ 物品id: 项[0], 数量 });
        if (槽.length >= 物品栏参数.格子上限) break;
      }
    }
    return {
      槽,
      格子上限: Math.max(1, Math.min(物品栏参数.格子上限, Math.floor(数字(栏?.格子上限, 物品栏参数.格子上限)))),
      单格上限: Math.max(1, Math.min(物品栏参数.单格件数上限, Math.floor(数字(栏?.单格上限, 物品栏参数.单格件数上限)))),
      总件数: Math.max(0, Math.floor(数字(栏?.总件数, 槽.reduce((和, 墨) => 和 + 墨.数量, 0))))
    };
  }

  掉落物列表(): Array<{ id: string; 物品id: string; 数量: number; x: number; z: number; 到期: number }> {
    const 源 = this.快照?.room?.掉落物;
    if (!Array.isArray(源)) return [];
    const 列表: Array<{ id: string; 物品id: string; 数量: number; x: number; z: number; 到期: number }> = [];
    for (const 项 of 源) {
      if (!项 || typeof 项 !== 'object' || Array.isArray(项)) continue;
      const 记录 = 项 as Record<string, unknown>;
      const id = 文本(记录.id);
      const 物品id = 文本(记录.物品id);
      const x = 数字(记录.x, Number.NaN);
      const z = 数字(记录.z, Number.NaN);
      if (!id || id.length > 48 || !物品id || 物品id.length > 48 || !Number.isFinite(x) || !Number.isFinite(z)) continue;
      列表.push({ id, 物品id, 数量: Math.max(1, Math.floor(数字(记录.数量, 1))), x, z, 到期: Math.max(0, 数字(记录.到期)) });
      if (列表.length >= 物品栏参数.件数上限) break;
    }
    return 列表;
  }

  使用物品(物品id: string, 槽位: number): boolean {
    if (typeof 物品id !== 'string' || 物品id.length === 0 || 物品id.length > 48) return false;
    if (!Number.isSafeInteger(槽位) || 槽位 < 0) return false;
    return this.发送请求('item:use', { 物品id, 槽位 });
  }

  丢弃物品(物品id: string, 槽位: number, 数量: number): boolean {
    if (typeof 物品id !== 'string' || 物品id.length === 0 || 物品id.length > 48) return false;
    if (!Number.isSafeInteger(槽位) || 槽位 < 0) return false;
    if (!Number.isSafeInteger(数量) || 数量 <= 0) return false;
    return this.发送请求('item:drop', { 物品id, 槽位, 数量 });
  }

  拆分物品(物品id: string, 槽位: number, 数量: number): boolean {
    if (typeof 物品id !== 'string' || 物品id.length === 0 || 物品id.length > 48) return false;
    if (!Number.isSafeInteger(槽位) || 槽位 < 0 || !Number.isSafeInteger(数量) || 数量 <= 0) return false;
    return this.发送请求('item:split', { 物品id, 槽位, 数量 });
  }

  合并物品(物品id: string, 槽位: number): boolean {
    if (typeof 物品id !== 'string' || 物品id.length === 0 || 物品id.length > 48) return false;
    if (!Number.isSafeInteger(槽位) || 槽位 < 0) return false;
    return this.发送请求('item:merge', { 物品id, 槽位 });
  }

  拾取物品(掉落id: string): boolean {
    if (typeof 掉落id !== 'string' || 掉落id.length === 0 || 掉落id.length > 48) return false;
    return this.发送请求('item:pickup', { 掉落id });
  }
  购买物品(物品id: string): boolean {
    if (typeof 物品id !== 'string' || !Object.hasOwn(商店目录, 物品id)) return false;
    return this.发送请求('shop:buy', { itemId: 物品id });
  }
  卖出物品(物品id: string): boolean {
    if (typeof 物品id !== 'string' || !Object.hasOwn(收购目录, 物品id)) return false;
    return this.发送请求('shop:sell', { itemId: 物品id });
  }
  买入筹码(金额: number): boolean {
    if (!Number.isSafeInteger(金额) || 金额 <= 0) return false;
    return this.发送请求('casino:buy', { amount: 金额 });
  }
  兑换筹码(金额: number): boolean {
    if (!Number.isSafeInteger(金额) || 金额 <= 0) return false;
    return this.发送请求('casino:cashout', { amount: 金额 });
  }
  开始赌桌(游戏id: string, 下注: number): boolean {
    if (typeof 游戏id !== 'string' || !Number.isSafeInteger(下注) || 下注 <= 0) return false;
    return this.发送请求('casino:play', { gameId: 游戏id, bet: 下注, roundId: `${游戏id}-${Date.now()}-${Math.floor(Math.random() * 1e6)}` });
  }
  动物列表(): Array<{ id: string; x: number; z: number; 可抚摸: boolean; 名称键: string }> {
    const 原始 = this.快照?.room?.动物;
    if (!Array.isArray(原始)) return [];
    return 原始.flatMap((项: unknown) => {
      const 记录 = 项 as { id?: unknown; position?: { x?: unknown; z?: unknown }; 可抚摸?: unknown; 名称键?: unknown };
      const id = 文本(记录?.id);
      const x = 数字(记录?.position?.x, Number.NaN);
      const z = 数字(记录?.position?.z, Number.NaN);
      if (!id || !Number.isFinite(x) || !Number.isFinite(z)) return [];
      return [{ id, x, z, 可抚摸: 记录?.可抚摸 === true, 名称键: 文本(记录?.名称键, '经济.动物.猫') }];
    });
  }
  商店货架(商店id: string): Array<{ id: string; 剩余: number; 限购: number | null; 已购: number }> {
    const 库存 = (this.快照?.room as { 商店库存?: Record<string, unknown> } | undefined)?.商店库存;
    const 列表 = 库存 && typeof 库存 === 'object' ? 库存[商店id] : null;
    if (!Array.isArray(列表)) return [];
    return 列表.flatMap((项: unknown) => {
      const 记录 = 项 as { id?: unknown; 剩余?: unknown; 限购?: unknown; 已购?: unknown };
      const id = 文本(记录?.id);
      if (!id) return [];
      return [{ id, 剩余: Math.max(0, Math.floor(数字(记录?.剩余))), 限购: 记录?.限购 === null || 记录?.限购 === undefined ? null : Math.max(0, Math.floor(数字(记录?.限购))), 已购: Math.max(0, Math.floor(数字(记录?.已购))) }];
    });
  }
  动物互动(动物id: string, 互动: string): boolean {
    if (typeof 动物id !== 'string' || !动物id || !['pet', 'feed', 'praise'].includes(互动)) return false;
    return this.发送请求('animal:interact', { animalId: 动物id, interaction: 互动 });
  }
  银行存款(金额: number): boolean { return this.发送银行('bank:deposit', 金额); }
  银行取款(金额: number): boolean { return this.发送银行('bank:withdraw', 金额); }
  private 发送银行(动作: 'bank:deposit' | 'bank:withdraw', 金额: number): boolean {
    if (!Number.isSafeInteger(金额) || 金额 <= 0 || 金额 > 存取参数.单笔上限) return false;
    if (this.socket?.readyState !== WebSocket.OPEN) return false;
    this.发送(动作, { amount: 金额 });
    return true;
  }
  合成语音(文本: string, 音色: string, 位置: { x: number; y: number; z: number }): void {
    const 系统 = (window as unknown as { __game?: { audioSystem?: { context?: AudioContext; listener?: { x: number; y: number; z: number }; 音量?: { people: number }; ready?: boolean; enabled?: boolean } } }).__game?.audioSystem;
    const 上下文 = 系统?.context;
    if (!上下文 || !系统?.ready || !系统.enabled || !系统.listener) return;
    const 听点 = 系统.listener;
    const 令牌 = 读取令牌();
    const 地址 = `${接口地址('语音/合成')}?text=${encodeURIComponent(文本.slice(0, 200))}&voice=${encodeURIComponent(音色.slice(0, 64))}`;
    if (!令牌) return;
    fetch(地址, { headers: { authorization: `Bearer ${令牌}` }, signal: AbortSignal.timeout(15000) })
      .then(response => {
        if (响应认证失效(response.status)) 报告会话失效();
        return response.ok ? response.arrayBuffer() : Promise.reject();
      })
      .then(buffer => 上下文.decodeAudioData(buffer))
      .then(buffer => {
        const 源 = 上下文.createBufferSource();
        源.buffer = buffer;
        const 增益 = 上下文.createGain();
        const 距离 = Math.hypot(位置.x - 听点.x, 位置.y - 听点.y, 位置.z - 听点.z);
        const 衰减 = Math.max(0, 1 - 距离 / 30);
        增益.gain.value = (系统.音量?.people ?? 1) * 衰减 * 衰减;
        源.connect(增益).connect(上下文.destination);
        源.start();
        this.HUD.显示字幕('', 文本, Math.min(9000, 2600 + 文本.length * 70));
      })
      .catch((错误) => { 记录静默异常('字幕', '语音合成播放失败', 错误, { 频控: 60 }); });
  }
  启动(): void {
    if (this.已启动) return;
    this.已启动 = true;
    this.已注销 = false;
    window.addEventListener('leonida:fire', this.处理事件);
    window.addEventListener('leonida:feedback', this.处理反馈冲击);
    window.addEventListener('leonida:punch', this.处理近战);
    window.addEventListener('leonida:weapon-wheel', this.处理轮盘);
    window.addEventListener('leonida:weapon-wheel-closed', this.处理轮盘关闭);
    window.addEventListener('keyup', this.轮盘松开);
    window.addEventListener('keydown', this.轮盘按键, true);
    this.近战输入 = 安装近战键鼠输入({ 派发: this.处理近战意图, 取武器: () => this.玩家武器(), 取被擒: () => this.被擒中(), 取可处决: () => this.可处决中() });
    window.addEventListener('leonida:reload', this.处理装填);
    window.addEventListener('leonida:character-action', this.处理角色动作);
    window.addEventListener('leonida:vehicle', this.处理上车);
    window.addEventListener('leonida:parachute', this.处理跳伞);
    window.addEventListener('leonida:mission', this.处理接取);
    window.addEventListener('leonida:mission-failure-action', this.处理失败动作);
    window.addEventListener('leonida:location', this.处理位置);
    window.addEventListener('leonida:player-action', this.处理玩家动作);
    window.addEventListener('leonida:mode', this.处理模式);
    window.addEventListener('leonida:local-character-ready', this.出生同步监听);
    window.addEventListener('leonida:character-applied', this.处理外观已应用);
    window.addEventListener('leonida:local-character-ready', this.处理角色就绪);
    window.addEventListener('leonida:teleport-request', this.处理传送);
    window.addEventListener('keydown', this.处理潜水键);
    window.addEventListener('keydown', this.处理换座键);
    window.addEventListener('leonida:world-action', this.处理任务动作);
    window.addEventListener('leonida:world-action', this.处理世界动作);
    window.addEventListener('leonida:seat', this.处理就座);
    window.addEventListener('keydown', this.处理双持键);
    window.addEventListener('keydown', this.处理主角切换键);
    this.当前主角 = this.当前角色();
    this.渲染主角名();
    window.addEventListener('keydown', this.处理抢车QTE键, true);
    window.addEventListener('leonida:ready', this.就绪装车斗);
    document.addEventListener('visibilitychange', this.处理可见性);
    意图.注册上下文(() => {
      const 模式 = this.快照?.self?.本地模式;
      const 集: string[] = [];
      if (模式 === 'diving') 集.push('潜水');
      if (模式 === 'swim') 集.push('游泳');
      if (模式 === 'parachute') 集.push('跳伞');
      if (this.双持开启) 集.push('双持');
      if (this.玩家武器() !== 'fists') 集.push('战斗');
      return 集;
    });
    this.确保车斗();
    window.addEventListener('beforeunload', () => { this.已注销 = true; this.socket?.close(); });
    this.连接();
    this.输入节拍状态.基准毫秒 = 现在毫秒() + 输入节拍默认.周期秒 * 1000;
    this.安排输入节拍();
  }
  停止(): void {
    this.已注销 = true;
    if (this.重连计时 !== null) window.clearTimeout(this.重连计时);
    window.removeEventListener('leonida:fire', this.处理事件);
    window.removeEventListener('leonida:feedback', this.处理反馈冲击);
    window.removeEventListener('leonida:punch', this.处理近战);
    window.removeEventListener('leonida:weapon-wheel', this.处理轮盘);
    window.removeEventListener('leonida:weapon-wheel-closed', this.处理轮盘关闭);
    window.removeEventListener('keyup', this.轮盘松开);
    window.removeEventListener('keydown', this.轮盘按键, true);
    this.近战输入?.销毁();
    this.近战输入 = null;
    this.轮盘.销毁();
    this.近战HUD.销毁();
    window.removeEventListener('leonida:reload', this.处理装填);
    window.removeEventListener('leonida:character-action', this.处理角色动作);
    window.removeEventListener('leonida:vehicle', this.处理上车);
    window.removeEventListener('leonida:parachute', this.处理跳伞);
    window.removeEventListener('leonida:mission', this.处理接取);
    window.removeEventListener('leonida:mission-failure-action', this.处理失败动作);
    window.removeEventListener('leonida:location', this.处理位置);
    window.removeEventListener('leonida:player-action', this.处理玩家动作);
    window.removeEventListener('leonida:mode', this.处理模式);
    this.socket?.close();
    this.已启动 = false;
    if (this.启动定时器) { window.clearInterval(this.启动定时器); this.启动定时器 = 0; }
    this.控制器()?.设置联机回放?.(null);
    this.远端回放.重置();
    this.联机回放已装 = false;
    window.removeEventListener('leonida:local-character-ready', this.出生同步监听);
    window.removeEventListener('leonida:character-applied', this.处理外观已应用);
    window.removeEventListener('leonida:local-character-ready', this.处理角色就绪);
    window.removeEventListener('leonida:teleport-request', this.处理传送);
    window.removeEventListener('keydown', this.处理潜水键);
    window.removeEventListener('keydown', this.处理换座键);
    window.removeEventListener('leonida:world-action', this.处理任务动作);
    window.removeEventListener('leonida:world-action', this.处理世界动作);
    window.removeEventListener('leonida:seat', this.处理就座);
    window.removeEventListener('keydown', this.处理双持键);
    window.removeEventListener('keydown', this.处理主角切换键);
    window.removeEventListener('leonida:ready', this.就绪装车斗);
    this.双持.销毁();
    this.车斗?.销毁();
    this.车斗 = null;
    this.双持开启 = false;
    this.快照 = null;
    this.好友 = [];
    this.任务快照列表 = [];
    this.任务签名 = '';
    this.已同步出生 = false;
    this.待派发事件.length = 0;
    this.丢弃事件数 = 0;
  }
 发送(type: string, payload: Record<string, unknown> = {}): void {
    if (this.socket?.readyState !== WebSocket.OPEN) return;
    const 文本帧 = 客户端帧文本(type, payload);
    if (文本帧 === null) {
      if (!this.已警告帧.has(type)) {
        this.已警告帧.add(type);
        日志实例().警告('连接', '非法客户端帧已拦下', { 类型: type, 样本: JSON.stringify({ type, ...payload }).slice(0, 160) });
      }
      return;
    }
    this.socket.send(文本帧);
  }
  async 加载好友(): Promise<void> {
    try { this.好友 = 列表数据(await 请求(接口地址('好友/列表'))).map(规范化好友).map(友 => ({ ...友, name: 友.name || 取文本('好友.未知玩家') })); } catch (错误) { 记录静默异常('好友', '列表加载失败', 错误, { 频控: 1 }); }
    this.渲染好友();
  }
  private 连接(): void {
    if (this.已注销 || this.协议不符 || !读取令牌()) return;
    const socket = new WebSocket(世界套接字地址(location));
    this.socket = socket;
    socket.onopen = () => {
      this.设置状态(取文本('等待连接'));
      日志实例().信息('连接', '连接已建立', { 重连: this.重连次数 });
      this.重连次数 += 1;
      socket.send(JSON.stringify({ type: 'hello', token: 读取令牌(), 协议版本, ...(this.会话令牌 ? { resumeToken: this.会话令牌 } : {}) }));
    };
    socket.onmessage = event => {
      let message: Record<string, unknown>;
      try { message = JSON.parse(String(event.data)) as Record<string, unknown>; } catch { return; }
      if (message.type === 'error') {
        const 码 = 文本(message.code);
        if (码 === 'BIRTHDAY_REQUIRED') { this.生日补录提醒(); return; }
        if (码 === 'AGE_RESTRICTED' || 码 === 'BIRTHDAY_INVALID') {
          const 文案键 = 码 === 'AGE_RESTRICTED' ? '认证.拒绝.未成年' : '认证.拒绝.生日无效';
          this.停止();
          window.dispatchEvent(new CustomEvent('leonida:世界拒绝', { detail: 文案键 }));
          报告会话失效();
          return;
        }
        if (码 === 'AUTH_FAILED') { this.停止(); 报告会话失效(); return; }
        if (是连接级错误码(码)) {
          this.设置状态(取文本('离线'));
          this.分层提示('系统错误', 取文本(文本(message.messageKey, '网络错误')));
          return;
        }
        this.分层提示('系统错误', 取文本(文本(message.messageKey, '操作失败')));
        window.dispatchEvent(new CustomEvent('leonida:server-error', { detail: message }));
        return;
      }
      if (message.type === 'action:rejected') {
        const 动作 = 文本(message.action);
        if (动作 === 'achievement:claim') this.分层提示('系统错误', 取文本('成就.领取失败'));
        else if (动作 !== 'combat:shoot') this.分层提示('系统错误', 取文本(文本(message.messageKey, '操作失败')));
        window.dispatchEvent(new CustomEvent('leonida:action-rejected', { detail: message }));
        return;
      }
      const 校验 = 校验服务端消息(message);
      if (!校验.ok) {
        日志实例().警告('连接', '服务端消息被拒收', { 类型: 文本(message.type, '未知'), 原因: 校验.原因 ?? '', 明细: 校验.明细 ?? '' });
        return;
      }
      if (message.type === 'welcome') {
        if (数字(message.协议版本) !== 协议版本) {
          this.协议不符 = true;
          this.设置状态(取文本('提示.版本不符'));
          window.dispatchEvent(new CustomEvent('leonida:protocol-mismatch', { detail: { 客户端: 协议版本, 服务端: 数字(message.协议版本) } }));
          socket.close();
          return;
        }
        this.断线次数 = 0;
        this.已报生日补录 = false;
        window.dispatchEvent(new Event('leonida:online'));
        this.会话令牌 = 文本(message.sessionToken);
        this.任务目录 = 规范化任务目录(message.missionCatalog);
        this.设置状态(取文本('在线'));
        日志实例().信息('连接', '会话建立', { 玩家: 文本(message.playerId), 协议版本: 数字(message.协议版本) });
        if (message.snapshot && typeof message.snapshot === 'object') { this.应用快照(message.snapshot as 世界快照); this.同步出生位置(); }
        void this.加载好友();
        if (localStorage.getItem('leonida.resume') === '1') { localStorage.removeItem('leonida.resume'); this.发送('session:resume'); }
        return;
      }
      if (message.type === 'snapshot') {
        const 快照校验 = 校验服务端消息(message);
        if (!快照校验.ok) {
          日志实例().警告('连接', '快照被拒收', { 原因: 快照校验.原因 ?? '', 明细: 快照校验.明细 ?? '', tick: 数字(message.tick) });
          return;
        }
        this.应用快照(message as unknown as 世界快照);
        this.同步出生位置();
        return;
      }
      if (message.type === 'event') this.处理世界事件(message as unknown as 世界事件);
    };
    socket.onclose = () => {
      if (this.已注销 || !读取令牌()) return;
      this.断线次数 += 1;
      const 等待毫秒 = 重连退避毫秒(this.断线次数);
      日志实例().警告('连接', '连接断开准备重连', { 重连次数: this.重连次数, 断线次数: this.断线次数, 等待毫秒 });
      this.设置状态(取文本('离线'));
      window.dispatchEvent(new Event('leonida:offline'));
      if (this.重连计时 !== null) window.clearTimeout(this.重连计时);
      this.重连计时 = window.setTimeout(() => { this.重连计时 = null; this.连接(); }, 等待毫秒);
    };
    socket.onerror = () => {
      日志实例().警告('连接', '连接出错', {});
      this.设置状态(取文本('离线'));
    };
  }
  private 设置状态(value: string): void { const target = 元素('hud-status'); if (target) target.textContent = value; }
  private 生日补录提醒(): void {
    this.设置状态(取文本('认证.生日补录标题'));
    try { this.socket?.close(); } catch (错误) { 记录静默异常('连接', '关闭被拒套接字失败', 错误, { 频控: 20 }); }
    if (this.已报生日补录) return;
    this.已报生日补录 = true;
    window.dispatchEvent(new CustomEvent('leonida:生日补录'));
  }
  重连(): void {
    if (!this.已启动 || this.已注销) return;
    const 状态 = this.socket?.readyState;
    if (状态 === WebSocket.OPEN || 状态 === WebSocket.CONNECTING) return;
    if (this.重连计时 !== null) { window.clearTimeout(this.重连计时); this.重连计时 = null; }
    this.连接();
  }
  private 切换轮盘(): void {
    if (this.轮盘.可见()) {
      this.轮盘.确认();
      return;
    }
    if (this.已暂停) return;
    this.轮盘.打开(this.轮盘数据());
  }
  private 轮盘数据(): Parameters<typeof this.轮盘.打开>[0] {
    const 自己 = this.快照?.self as Record<string, unknown> | undefined;
    const 拥有 = 自己?.weapons as Record<string, unknown> | undefined;
    const 拥有表: Record<string, unknown> = {};
    for (const 编号 of 武器顺序) 拥有表[编号] = Boolean(拥有?.[编号]);
    拥有表.fists = true;
    const 当前 = this.玩家武器();
    const 默认页签 = '武器';
    const 选中槽 = 页签槽位(默认页签, 自己?.携行 as 携行配置 | undefined).find(项 => 项.武器 === 当前);
    return { 页签: 默认页签, 拥有表, 武器数据: 拥有 as Record<string, { magazine?: unknown; reserve?: unknown }>, 携行: 自己?.携行, 当前武器: 当前, 选中索引: 选中槽?.索引 ?? -1 };
  }
  private 编排锁输入(): boolean {
    const 姿态 = (globalThis as unknown as { __leonida动作姿态?: { 活动?: unknown; 动作?: unknown } }).__leonida动作姿态;
    if (!姿态 || 姿态.活动 !== true) return false;
    return 姿态.动作 === '上车' || 姿态.动作 === '下车' || 姿态.动作 === '抢车' || 姿态.动作 === '拽司机';
  }
  private 发送输入(): void {
    if (this.已暂停 || !this.快照?.self) return;
    const 室内 = this.已进室内;
    const game = window.__game as 游戏接口 | undefined;
    if (!输入控制器就绪(game)) return;
    const keys: Record<string, unknown> = (game?.controllerManager?.keys ?? {}) as unknown as Record<string, unknown>;
    const character: 'lucia' | 'jason' = this.当前主角;
    const 模式 = this.快照?.self?.vehicleId ? this.本地模式 : this.快照?.self?.本地模式 === 'diving' ? 'diving' : this.快照?.self?.本地模式 === 'parachute' ? 'parachute' : 'person';
    if (模式 !== 'boat') this.船只速度 = 0;
    let 移动X = 有限量(!!keys.right) - 有限量(!!keys.left);
    let 移动Y = 有限量(!!keys.forward) - 有限量(!!keys.backward);
    let 速度 = Math.abs(有限量(game?.controllerManager?.getActiveEntity()?.speed, 0));
    const 实体朝向 = 有限量(game?.controllerManager?.getActiveEntity()?.heading, 0);
    const 相机偏航 = 有限量(game?.cameraSystem?.取水平朝向?.(实体朝向), 实体朝向);
    const 视角 = 编码视角(相机偏航, 取相机俯仰());
    const 潜行 = 有限量(keys.crouch) > 0;
    const 载具输入 = game?.controllerManager?.服务器载具移动输入?.();
    if (载具输入) {
      移动X = 载具输入.横;
      移动Y = 载具输入.纵;
      速度 = 载具输入.速度;
    } else if (模式 === 'boat') {
      const 油门 = 有限量(keys.forward) - 有限量(keys.backward);
      const 船实体 = (game?.controllerManager as unknown as { entities?: { boat?: { heading?: unknown; speed?: unknown } } } | undefined)?.entities?.boat;
      const 本地航向 = 有限量(船实体?.heading, Number.NaN);
      const 航向 = Number.isFinite(本地航向) ? 本地航向 : 实体朝向;
      const 本地速度 = Math.abs(有限量(船实体?.speed, 0));
      this.船只速度 = 本地速度 > 0 ? Math.min(船只手感_待校准.最高速度, 本地速度) : 推进船只速度(this.船只速度, 油门 !== 0, 船只手感_待校准.输入步长秒);
      const 目标航向 = 油门 < 0 ? 航向 + Math.PI : 航向;
      移动X = Math.sin(目标航向);
      移动Y = Math.cos(目标航向);
      速度 = this.船只速度;
    } else if (!this.快照?.self?.vehicleId) {
      const 冲刺 = 有限量(keys.sprint) > 0 && 有限量(this.快照?.self?.体力) > 0;
      if (this.快照?.self?.本地模式 === 'swim') {
        const 在移动 = 移动X !== 0 || 移动Y !== 0;
        速度 = 在移动 ? 冲刺 ? 3.5 : 1.5 : 0;
      } else if (this.快照?.self?.本地模式 === 'diving') {
        速度 = 4;
      } else {
        const 前进 = 有限量(keys.forward) - 有限量(keys.backward);
        const 横移 = 有限量(keys.right) - 有限量(keys.left);
        const 长度 = Math.hypot(前进, 横移);
        const 单位 = 长度 > 1 ? 1 / 长度 : 1;
        const 方向 = 相机相对方向(相机偏航, 横移 * 单位, 前进 * 单位);
        const 幅度 = Math.min(1, 长度);
        移动X = 方向.x * 幅度;
        移动Y = 方向.z * 幅度;
        速度 = 长度 === 0 ? 0 : 潜行 ? 潜行速度 : 冲刺 ? 步行速度阈值.sprinting : 步行速度阈值.walking;
      }
    }
    if (this.已就座) { 移动X = 0; 移动Y = 0; 速度 = 0; }
    if (this.受撞中 && !this.快照?.self?.vehicleId) { 移动X = 0; 移动Y = 0; 速度 = 0; }
    if (this.编排锁输入()) { 移动X = 0; 移动Y = 0; 速度 = 0; }
    const 现在 = performance.now();
    for (const [动作, 到期] of this.瞬时动作) if (到期 <= 现在) this.瞬时动作.delete(动作);
    const 动作 = [...this.瞬时动作.keys()];
    if (keys.up && 模式 !== 'diving') 动作.push('jump');
    if (潜行 && 模式 !== 'diving' && !this.快照?.self?.vehicleId && !动作.includes('crouch')) 动作.push('crouch');
    const 游泳 = this.快照?.self?.本地模式 === 'swim';
    if (游泳) 动作.push('swim');
    const 跳伞 = this.快照?.self?.本地模式 === 'parachute';
    const 潜水 = 模式 === 'diving';
    const 玩法快照 = (this.快照?.self as Record<string, unknown> | undefined)?.玩法 as Record<string, unknown> | undefined;
    const 开无人机 = 玩法快照?.类型 === '无人机';
    const 垂直 = 开无人机 || this.快照?.self?.本地模式 === 'helicopter' ? 有限量(!!keys.up) - 有限量(!!keys.down) : 潜水 ? 有限量(!!keys.diveUp) - 有限量(!!keys.diveDown) : 0;
    if (潜水) { 动作.splice(0, 动作.length); this.上报发现(); }
    this.发送('input', 规范化输入帧({
      sequence: 取输入序号(this.输入节拍状态),
      clientTime: Date.now(),
      moveX: 移动X,
      moveY: 移动Y,
      lookX: 视角.lookX,
      lookY: 视角.lookY,
      actions: 动作,
      speed: 速度,
      vehicleMode: 室内 ? 'person' : 跳伞 ? 'parachute' : 游泳 ? 'swim' : 模式,
      ...(垂直 && !室内 ? { vertical: 垂直 } : {}),
      character
    }));
  }
 设置暂停(paused: boolean): void {
    if (paused) this.停船上报();
    this.已暂停 = paused;
    if (paused) this.篮球.退出模式();
  }
  private readonly 处理可见性 = (): void => {
    if (document.visibilityState === 'hidden') this.停船上报();
  };
  private 停船上报(): void {
    if (!this.快照?.self?.vehicleId || this.本地模式 !== 'boat') return;
    const 实体朝向 = Number((window.__game as 游戏接口 | undefined)?.controllerManager?.getActiveEntity()?.heading) || 0;
    const 视角 = 编码视角(实体朝向, 取相机俯仰());
    this.船只速度 = 0;
    this.发送('input', { sequence: 取输入序号(this.输入节拍状态), clientTime: Date.now(), moveX: Math.sin(实体朝向), moveY: Math.cos(实体朝向), lookX: 视角.lookX, lookY: 视角.lookY, actions: [], speed: 0, vehicleMode: 'boat', character: this.当前角色() });
  }
  private 当前角色(): 'lucia' | 'jason' {
    return this.当前主角;
  }
 设置室内(室内: 室内场所定义 | null): void {
    const 目标 = 室内 && typeof 室内 === 'object' ? 室内 : null;
    const 在室内 = 目标 !== null;
    if (在室内 === this.已进室内 && !在室内) return;
    this.已进室内 = 在室内;
    if (目标 && typeof 目标.id === 'string' && Object.hasOwn(室内场所表, 目标.id)) 登记探索('室内', 目标.id);
    window.dispatchEvent(new CustomEvent('leonida:indoor-changed', { detail: 在室内 }));
  }
  private 应用快照(snapshot: 世界快照): void {
    this.快照 = snapshot;
    const 主角 = snapshot.self?.character;
    if (是主角代号(主角)) {
      if (主角 !== this.当前主角) {
        this.当前主角 = 主角;
        this.渲染主角名();
      }
      this.对齐外观主角(主角);
    }
    (globalThis as unknown as { __leonidaSelfCharacter?: string }).__leonidaSelfCharacter = this.当前主角;
    if (!this.地面高度已注入) this.注入射击地面高度();
    this.应用改装手感();
    const 进度列表 = (Array.isArray(snapshot.missions) ? snapshot.missions : []) as Array<[string, number, number, number | null]>;
    const 进度表 = new Map<string, [string, number, number, number | null]>(进度列表.filter(项 => Array.isArray(项) && typeof 项[0] === 'string').map(项 => [项[0], 项]));
    const 状态表 = new Map(this.任务目录.map(项 => [项.id, 进度表.get(项.id)?.[1] ?? 0]));
    const 原生列表 = this.任务目录.map(项 => 构造原生任务快照项(项, 进度表.get(项.id) ?? null, 状态表));
    this.任务快照列表 = 合并任务列表(原生列表, snapshot.legacyMissions);
    const 任务签名 = 任务进度签名(this.任务快照列表);
    if (任务签名 !== this.任务签名) {
      this.任务签名 = 任务签名;
      window.dispatchEvent(new CustomEvent('leonida:missions', { detail: this.任务列表() }));
    }
    (window as { __leonidaWeaponCatalog?: string[] }).__leonidaWeaponCatalog = 武器目录;
    const 任务实体 = (snapshot.missionEntities ?? []).map(项 => ({ ...项, ...读取敌人战术快照(项) }));
    window.dispatchEvent(new CustomEvent('leonida:world-snapshot', { detail: { entities: snapshot.entities, missionEntities: 任务实体, self: snapshot.self, room: snapshot.room } }));
    this.远端回放?.压入(现在毫秒(), snapshot.players);
    window.__leonidaLatestPlayers = this.远端回放?.取回放(现在毫秒()) ?? snapshot.players;
    window.__leonidaSelfId = 文本(snapshot.self?.id);
    const self = snapshot.self || {};
    this.近战HUD.更新(近战状态视图(snapshot.self as Record<string, unknown> | undefined, this.附近可处决目标() !== null));
    if (this.轮盘.可见()) this.轮盘.刷新({ ...this.轮盘数据(), 页签: this.轮盘.当前页签(), 选中索引: this.轮盘.当前选中() });
    const 当前任务 = this.任务快照列表.find(任务 => 任务.status === 'active');
    const 目标列表 = Array.isArray(snapshot.objectives) ? snapshot.objectives : [];
    const 目标 = (当前任务?.原生 ? 目标列表[0] : 目标列表[Math.max(0, Math.floor(当前任务?.step ?? 0))]) ?? null;
    if (当前任务 && 目标?.选项) 当前任务.选项 = [...目标.选项];
    const 目标点 = 任务导航点(目标, this.任务目标名称(当前任务, 目标));
    const 地图 = window.__game?.mapSystem as unknown as { waypoint?: { x: number; z: number; name: string } | null; 应用服务端航点?(航点: { x: number; z: number; name: string } | null): void } | undefined;
    const 航点签名 = 目标点 ? String(目标点.x) + '|' + String(目标点.z) + '|' + String(目标点.名称) : '';
    if (地图 && 航点签名 !== this.上次航点签名) {
      this.上次航点签名 = 航点签名;
      const 航点 = 目标点 ? { x: 目标点.x, z: 目标点.z, name: 目标点.名称 } : null;
      if (typeof 地图.应用服务端航点 === 'function') 地图.应用服务端航点(航点);
      else 地图.waypoint = 航点;
    }
    this.安装联机回放();
    if (!this.已同步出生) {
      this.积压事件(snapshot.events);
      return;
    }
    const 管理 = window.__game?.controllerManager;
    const 当前自己 = this.快照.self || {};
    const 编排中 = this.编排锁输入();
    if (当前自己.vehicleId !== undefined) {
      const 载具实体 = (this.快照?.entities || []).find(entity => entity.id === 当前自己.vehicleId);
      const 载具类型 = 载具实体?.variant;
      const 模式 = 当前自己.vehicleId && 规范化座位(当前自己.vehicleSeat) === 'driver' ? 载具类型 === 'boat' ? 'boat' : 载具类型 === 'helicopter' || 载具类型 === 'plane' ? 'helicopter' : 载具类型 === 'bicycle' ? 'cyclist' : 'car' : 'person';
      if (this.本地模式 !== 模式) this.本地模式 = 模式;
      const 延迟切换 = 编排中 && Boolean(当前自己.vehicleId);
      const 有载具 = typeof 当前自己.vehicleId === 'string' && 当前自己.vehicleId.length > 0;
      const 座位 = 有载具 ? 规范化座位(当前自己.vehicleSeat) : undefined;
      const 活动模式 = 有载具 ? 载具模式(载具类型 ?? this.本地模式) : 'person';
      if (!延迟切换) 管理?.设置服务器载具?.(有载具 ? String(当前自己.vehicleId) : null, 座位, 活动模式, 有载具 ? 文本(载具实体?.型号) || null : null);
    }
    this.刷新换座提示();
    管理?.设置服务器游泳?.(当前自己.本地模式 === 'swim');
    管理?.设置服务器跳伞?.(当前自己.本地模式 === 'parachute');
    管理?.设置服务器潜水?.(当前自己.本地模式 === 'diving');
    if (当前自己.本地模式 === 'diving' || 当前自己.本地模式 === 'swim' || 当前自己.本地模式 === 'parachute') this.本地模式 = 当前自己.本地模式;
    if (当前自己.本地模式 === 'diving') 管理?.同步服务器高度?.(Number((当前自己.position as { y?: number } | undefined)?.y ?? -4.8));
    const position = self.position as { x?: number; y?: number; z?: number } | undefined;
    this.最近玩家 = 最近玩家(snapshot.players, 文本(self.id), position);
    const 活动模式 = 游戏状态模式(self, this.本地模式);
    const 受撞状态 = 文本((self as Record<string, unknown>).撞击 && ((self as Record<string, unknown>).撞击 as { 状态?: unknown }).状态);
    const 本帧受撞中 = 受撞状态 === '硬直' || 受撞状态 === '倒地' || 受撞状态 === '恢复';
    this.受撞中 = 本帧受撞中;
    if (!this.已进室内 && position && Number.isFinite(position.x) && Number.isFinite(position.z)) 管理?.同步服务器位置?.({ x: Number(position.x), y: 数字(position.y), z: Number(position.z) }, 数字(self.heading));
    const 实体位置 = 管理?.getActiveEntity?.()?.position;
    if (实体位置 && Number.isFinite(Number(实体位置.x)) && Number.isFinite(Number(实体位置.z))) {
      this.最近位置 = { x: Number(实体位置.x), y: Number.isFinite(Number(实体位置.y)) ? Number(实体位置.y) : this.最近位置.y, z: Number(实体位置.z) };
      this.写坐标();
    }
    const selfX = 数字(position?.x);
    const selfZ = 数字(position?.z);
    this.写金额(数字(self.cash));
    const 资产: 资产快照 = { cash: Math.round(数字(self.cash)), bank: Math.round(数字(self.bank)) };
    (window as unknown as 资产窗口).__leonidaSelfCash = 资产.cash;
    (window as unknown as 资产窗口).__leonidaSelfAssets = 资产;
    if (资产.cash !== this.上次资产.cash || 资产.bank !== this.上次资产.bank) {
      this.上次资产 = 资产;
      window.dispatchEvent(new CustomEvent('leonida:assets', { detail: 资产 }));
    }
    if (snapshot.players.length !== this.上次玩家数) {
      this.上次玩家数 = snapshot.players.length;
      const count = 元素('hud-players'); if (count) count.textContent = 取文本('游戏.玩家数').replace('{n}', String(this.上次玩家数));
    }
    this.排出积压事件();
    for (const event of snapshot.events || []) this.处理世界事件(event);
    const 载具候选 = this.载具交互候选();
    const 可登车 = !self.vehicleId && Boolean(载具候选);
    const 可抢车 = 可登车 && 载具候选?.有司机 === true;
    (管理 as unknown as { 设置受撞中?(值: boolean): void } | undefined)?.设置受撞中?.(本帧受撞中);
    const 载具实体 = 管理?.getActiveEntity?.();
    const 速度 = Number(载具实体?.speed);
    this.HUD.更新({ ...self, altitude: 米转英尺(this.最近位置.y), headingDeg: this.朝向度, positionX: selfX, positionZ: selfZ, 最近玩家: this.最近玩家 || '', 可登车, 可抢车, 速度: Number.isFinite(速度) ? Math.abs(速度) : null }, 活动模式);
    this.刷新任务提示();
    this.确保车斗();
    this.刷新双持();
    this.篮球.更新状态({ 篮球得分: 数字(self.篮球得分), 篮球剩余毫秒: 数字(self.篮球剩余毫秒), 篮球投篮数: 数字(self.篮球投篮数), 篮球目标: 数字(self.篮球目标), 篮球进行中: self.篮球进行中 === true, 篮球冷却到: 数字(self.篮球冷却到) });
    this.渲染任务(snapshot);
  }
  积压事件(事件列: readonly 世界事件[] | undefined): void {
    for (const event of 事件列 ?? []) {
      if (!event) continue;
      this.待派发事件.push(event);
      while (this.待派发事件.length > 世界客户端.事件积压上限) {
        this.待派发事件.shift();
        this.丢弃事件数 += 1;
        if (this.丢弃事件数 === 1) 日志实例().警告('连接', '出生未同步期间事件积压超限，丢弃最旧的', { 上限: 世界客户端.事件积压上限 });
      }
    }
  }

  排出积压事件(): number {
    if (!this.待派发事件.length) return 0;
    const 批次 = this.待派发事件.splice(0, this.待派发事件.length);
    for (const event of 批次) this.处理世界事件(event);
    return 批次.length;
  }

  待派发事件数(): number {
    return this.待派发事件.length;
  }

  private readonly 处理抢车QTE键 = (事件: KeyboardEvent) => {
    if (!this.抢车QTE.进行中() || 事件.repeat || this.已暂停 || this.已注销) return;
    const 键 = ({ KeyW: 'W', KeyA: 'A', KeyS: 'S', KeyD: 'D' } as Record<string, string>)[事件.code];
    if (!键) return;
    事件.preventDefault();
    事件.stopImmediatePropagation();
    const 槽 = this.抢车QTE.槽();
    if (槽 >= 0) this.发送('traffic:qte', { 槽, 键 });
  };
  private 处理抢车QTE事件(载荷: Record<string, unknown> | undefined): void {
    if (!载荷) return;
    const 阶段 = 文本(载荷.阶段);
    if (阶段 === '失败') {
      this.抢车QTE.关闭();
      this.分层提示('被拽下车', 取文本('提示.被拽入车内'));
      return;
    }
    if (阶段 === '成功') { this.抢车QTE.关闭(); return; }
    this.抢车QTE.更新(载荷);
  }
  private 写坐标(): void {
    const 文本 = 坐标文本(this.最近位置.x, this.最近位置.y, this.最近位置.z);
    if (文本 === this.坐标文本缓存) return;
    this.坐标文本缓存 = 文本;
    const 坐标节点 = 元素('player-coordinates');
    if (坐标节点) 坐标节点.textContent = 文本;
  }
  private 写金额(cash: number): void {
    const 文本 = `$${Math.round(cash).toLocaleString('en-US')}`;
    if (文本 === this.金额文本缓存) return;
    this.金额文本缓存 = 文本;
    const money = 元素('hud-money');
    if (money) money.textContent = 文本;
    const 手机金额 = 元素('phone-money');
    if (手机金额) 手机金额.textContent = 文本;
  }
  private 渲染任务(snapshot: 世界快照): void {
    const container = 元素('mission-list');
    const missions = this.任务列表();
    const progress = snapshot.self?.missionProgress;
    const 进度id = progress && typeof progress === 'object'
      ? Object.entries(progress as Record<string, unknown>).find(([, value]) => 数字(value) > 0 && 数字(value) < 2)?.[0] ?? ''
      : '';
    const 当前任务 = missions.find(任务 => 任务.status === 'active') ?? (进度id ? missions.find(任务 => 任务.id === 进度id) : undefined);
    this.HUD.设置任务目标(当前任务 ?? null);
    if (!container) return;
    const 签名 = `${this.任务签名}|${当前任务?.id ?? ''}|${当前任务?.step ?? -1}|${当前任务?.状态 ?? ''}`;
    if (签名 === this.任务界面签名) return;
    this.任务界面签名 = 签名;
    渲染任务界面(container, missions, {
      接取: (任务id) => this.发送('mission:accept', { missionId: 任务id }),
      放弃: () => this.发送('mission:abort'),
      互动: () => this.发送('mission:interact'),
      继续: () => this.发送('mission:confirm'),
      攻击: () => this.发送('mission:attack'),
      抉择: (选项) => this.任务抉择(选项)
    });
  }
  private 处理世界事件(event: 世界事件): void {
    window.dispatchEvent(new CustomEvent('leonida:world-event', { detail: event }));
    if (event.type === 'action:started' || event.type === 'action:resolved') {
      window.dispatchEvent(new CustomEvent(event.type === 'action:started' ? 'leonida:action-started' : 'leonida:action-resolved', {
        detail: { payload: event.payload, actorId: event.actorId, targetId: event.targetId, 到达毫秒: performance.now() }
      }));
      return;
    }
    try { 推进并通知(成就实例, event); } catch (错误) { 记录静默异常('成就', '推进失败', 错误, { 频控: 1 }); }
    if (event.type === 'vehicle:entered') {
      const 自己id = 文本((this.快照?.self as Record<string, unknown> | undefined)?.id);
      const 载具id = 文本(event.payload?.vehicleId);
      const 实体 = (this.快照?.entities ?? []).find(项 => 项.id === 载具id) as { variant?: unknown } | undefined;
      if (载具id && (!自己id || 文本(event.actorId) === 自己id)) 登记探索('载具', 取车种(文本(实体?.variant)));
    }
    if (event.type === 'vehicle:seat-swapped') {
      if (文本(event.actorId) === 文本(this.快照?.self?.id)) this.HUD.显示字幕('', 取文本(this.换座文本键(规范化座位(event.payload?.座位), '提示')), 1200);
      return;
    }
    if (event.type.startsWith('storage:')) this.车斗?.刷新();
    if (event.type === 'traffic:qte') { this.处理抢车QTE事件(event.payload); return; }
    if (event.type === 'traffic:takeover') {
      const 自己id = 文本((this.快照?.self as Record<string, unknown> | undefined)?.id);
      if (event.payload?.空车 === true && event.actorId === 自己id) {
        const 载具id = 文本(event.payload?.vehicleId);
        if (载具id) this.发送('vehicle:enter', { vehicleId: 载具id, seat: 'driver' });
      }
      return;
    }
    if (event.type === 'room:error') { this.设置状态(取文本('认证失败')); return; }
    if (event.type === 'player:died') {
      this.抢车QTE.关闭();
      this.显示死亡(event.payload?.reason === 'police' ? 取文本('战斗.被捕') : 取文本('战斗.玩家'));
      return;
    }
    if (event.type === 'player:respawned') { this.隐藏死亡(); return; }
    if (event.type === 'mission:completed') {
      const 任务id = 文本(event.payload?.missionId);
      const 名称 = this.任务快照列表.find(任务 => 任务.id === 任务id)?.名称 ?? '';
      this.HUD.显示任务完成(名称, 数字(event.payload?.reward ?? event.payload?.现金));
    }
    if (event.type === 'vehicle:carjacked') {
      const 自己id = 文本((this.快照?.self as Record<string, unknown> | undefined)?.id);
      if (文本(event.targetId) === 自己id) {
        const 反馈 = (window as unknown as { __game?: { 射击反馈?: { 红闪?(): void } } }).__game?.射击反馈;
        try { 反馈?.红闪?.(); } catch (错误) { 记录静默异常('界面桥', '被拽红闪失败', 错误, { 频控: 60 }); }
        this.分层提示('被拽下车', 取文本('提示.被拽下车'));
      }
      else if (文本(event.actorId) === 自己id) this.分层提示('抢车成功', 取文本('提示.抢车成功'));
      else {
        const 姿态 = 司机姿态(event);
        if (姿态) window.dispatchEvent(new CustomEvent('leonida:npc-action', { detail: { ...姿态, 起手毫秒: performance.now() } }));
      }
      return;
    }
    if (event.type === 'vehicle:hit') {
      const 速 = 数字(event.payload?.速度);
      const 相机 = (window as unknown as { __game?: { cameraSystem?: { 震动分级?(种类: string, 强度?: number): void } } }).__game?.cameraSystem;
      if (相机 && typeof 相机.震动分级 === 'function') { try { 相机.震动分级(速 >= 14 ? '碰撞' : '擦碰', Math.min(1, Math.max(0.12, 速 / 28))); } catch (错误) { 记录静默异常('界面桥', '震动分级失败', 错误, { 频控: 120 }); } }
      const 音频 = (window as unknown as { __game?: { audioSystem?: { crash?(impact: Record<string, unknown>): boolean } } }).__game?.audioSystem;
      if (音频 && typeof 音频.crash === 'function') {
        const 载具 = event.payload?.vehicleId;
        try { 音频.crash({ a: { id: 文本(载具, 'vehicle'), type: 'vehicle' }, b: { id: 文本(event.actorId, 'person'), type: 'pedestrian' }, x: 数字(event.payload?.x), y: 数字(event.payload?.y, 0.9), z: 数字(event.payload?.z), speed: 速 }); } catch (错误) { 记录静默异常('界面桥', '撞击音效失败', 错误, { 频控: 120 }); }
      }
      日志实例().追踪('战斗', '被载具撞击', { 玩家: 文本(event.actorId), 载具: 文本(event.payload?.vehicleId), 车手: 文本(event.payload?.车手), 速度: 速, 伤害: 数字(event.payload?.伤害), 血量: 数字(event.payload?.health) });
      this.分层提示('受击', 取文本('提示.被车撞'), { 世界点: { x: 数字(event.payload?.x, this.最近位置.x), y: 数字(event.payload?.y, this.最近位置.y) + 1.9, z: 数字(event.payload?.z, this.最近位置.z) }, 配色: '黄' });
      return;
    }
    if (event.type === 'vehicle:impact') {
      const 速 = 数字(event.payload?.速度);
      const 相机 = (window as unknown as { __game?: { cameraSystem?: { 震动分级?(种类: string, 强度?: number): void } } }).__game?.cameraSystem;
      if (相机 && typeof 相机.震动分级 === 'function') { try { 相机.震动分级(速 >= 14 ? '碰撞' : '擦碰', Math.min(1, Math.max(0.12, 速 / 28))); } catch (错误) { 记录静默异常('界面桥', '震动分级失败', 错误, { 频控: 120 }); } }
      const 音频 = (window as unknown as { __game?: { audioSystem?: { crash?(impact: Record<string, unknown>): boolean } } }).__game?.audioSystem;
      if (音频 && typeof 音频.crash === 'function') { try { 音频.crash({ a: { id: 文本(event.payload?.vehicleId, 'vehicle'), type: 'vehicle' }, b: { id: 文本(event.payload?.被撞, 'person'), type: 'pedestrian' }, x: 数字(event.payload?.x), y: 数字(event.payload?.y, 0.9), z: 数字(event.payload?.z), speed: 速 }); } catch (错误) { 记录静默异常('界面桥', '撞击音效失败', 错误, { 频控: 120 }); } }
      return;
    }
    if (event.type === 'combat:melee') {
      const 点 = { x: 数字(event.payload?.x), y: 数字(event.payload?.y), z: 数字(event.payload?.z) };
      const 结果 = 文本(event.payload?.结果, '命中');
      const 招式 = 文本(event.payload?.招式, '轻击');
      const 段 = 数字(event.payload?.段, 1);
      const 自己id = 文本((this.快照?.self as Record<string, unknown> | undefined)?.id);
      const 我方 = 文本(event.actorId) === 自己id;
      window.dispatchEvent(new CustomEvent('leonida:melee-anim', { detail: { 招式, 段, 结果, 我方 } }));
      if (event.payload?.反击 === true) window.dispatchEvent(new CustomEvent('leonida:melee-counter', { detail: { ...点, 招式 } }));
      if (结果 === '格挡' || 结果 === '完美格挡') window.dispatchEvent(new CustomEvent('leonida:melee-blocked', { detail: { ...点, 招式, 完美: 结果 === '完美格挡' } }));
      else if (结果 === '命中' || 结果 === '击倒') {
        window.dispatchEvent(new CustomEvent('leonida:melee-hit', { detail: { ...点, 招式, 段, 击倒: 结果 === '击倒', 我方, 伤害: 数字(event.payload?.伤害) } }));
      }
      else if (结果 === '闪避') window.dispatchEvent(new CustomEvent('leonida:melee-dodge', { detail: { ...点, 招式, 我方 } }));
      return;
    }
    if (event.type === 'combat:perfectBlock') {
      window.dispatchEvent(new CustomEvent('leonida:melee-perfect', { detail: { x: 数字(event.payload?.x), y: 数字(event.payload?.y), z: 数字(event.payload?.z), 反击窗口毫秒: 数字(event.payload?.反击窗口毫秒) } }));
      return;
    }
    if (event.type === 'combat:blocked') {
      window.dispatchEvent(new CustomEvent('leonida:melee-blocked', { detail: { x: 数字(event.payload?.x), y: 数字(event.payload?.y), z: 数字(event.payload?.z) } }));
      return;
    }
    if (event.type === 'combat:dodge') {
      window.dispatchEvent(new CustomEvent('leonida:melee-dodge', { detail: { x: 数字(event.payload?.x), y: 数字(event.payload?.y), z: 数字(event.payload?.z), 方向: 文本(event.payload?.方向, '后'), 无敌毫秒: 数字(event.payload?.无敌毫秒) } }));
      return;
    }
    if (event.type === 'combat:guard') {
      window.dispatchEvent(new CustomEvent('leonida:melee-guard', { detail: { 格挡: event.payload?.格挡 === true, 完美窗口毫秒: 数字(event.payload?.完美窗口毫秒) } }));
      return;
    }
    if (event.type === 'combat:grab') {
      const 自己id = 文本((this.快照?.self as Record<string, unknown> | undefined)?.id);
      if (文本(event.targetId) === 自己id) this.分层提示('被擒', 取文本('战斗.近战.被擒'), { 世界点: this.自身世界点(), 配色: '中性', 强调: true });
      window.dispatchEvent(new CustomEvent('leonida:melee-grab', { detail: { 锁喉: event.payload?.锁喉 === true, 噪音半径米: 数字(event.payload?.噪音半径米) } }));
      return;
    }
    if (event.type === 'combat:release' || event.type === 'combat:escape') {
      const 自己id = 文本((this.快照?.self as Record<string, unknown> | undefined)?.id);
      const 自己 = event.type === 'combat:escape' ? 文本(event.actorId) === 自己id : 文本(event.targetId) === 自己id;
      if (自己) this.分层提示('挣脱', 取文本('战斗.近战.挣脱提示').replace('{挣脱键}', '').trim(), { 世界点: this.自身世界点(), 配色: '中性', 强调: true });
      window.dispatchEvent(new CustomEvent(event.type === 'combat:escape' ? 'leonida:melee-escape' : 'leonida:melee-release', { detail: { 锁喉: event.payload?.锁喉 === true } }));
      return;
    }
    if (event.type === 'combat:downed') {
      window.dispatchEvent(new CustomEvent('leonida:melee-downed', { detail: { x: 数字(event.payload?.x), y: 数字(event.payload?.y), z: 数字(event.payload?.z) } }));
      return;
    }
    if (event.type === 'combat:execute') {
      window.dispatchEvent(new CustomEvent('leonida:melee-execute', { detail: { 环境: 文本(event.payload?.环境), x: 数字(event.payload?.x), y: 数字(event.payload?.y), z: 数字(event.payload?.z) } }));
      this.分层提示('处决', 取文本('战斗.处决完成'), { 世界点: { x: 数字(event.payload?.x), y: 数字(event.payload?.y) + 1.9, z: 数字(event.payload?.z) }, 配色: '红', 强调: true });
      return;
    }
    if (event.type === 'combat:hit') {
      const 自己id = 文本((this.快照?.self as Record<string, unknown> | undefined)?.id);
      const 目标id = 文本(event.targetId);
      const 类型 = 文本(event.payload?.目标类型, '玩家');
      const 点 = { x: 数字(event.payload?.x), y: 数字(event.payload?.y), z: 数字(event.payload?.z) };
      const 部位 = 文本(event.payload?.部位, '躯干');
      const 档位 = 文本(event.payload?.档位, '白');
      const 反馈 = (window as unknown as { __game?: { 射击反馈?: 射击反馈接口 } }).__game?.射击反馈;
      const 伤害 = 数字(event.payload?.伤害);
      if (文本(event.actorId) === 自己id) {
        if (typeof 反馈?.命中模型 === 'function') 反馈.命中模型(伤害, 部位, event.payload?.击杀 === true || 档位 === '黄', 档位);
        else 反馈?.命中标记?.(档位, 部位);
      }
      if (文本(event.actorId) === 自己id || 目标id === 自己id) {
        window.dispatchEvent(new CustomEvent('leonida:damage-number', {
          detail: { 世界点: { x: 点.x, y: 点.y, z: 点.z }, 伤害, 档位, 部位, 击杀: event.payload?.击杀 === true }
        }));
      }
      if (目标id === 自己id) this.播放受击音(点);
      if (类型 === '玩家' || 类型 === '警察' || 类型 === '敌人') 反馈?.落点?.(点, 类型, 部位, event.payload?.可断肢 === true);
      日志实例().追踪('战斗', '命中回执', { 攻击者: 文本(event.actorId), 目标: 目标id, 类型, 部位, 档位, 伤害: 数字(event.payload?.伤害), 血量: 数字(event.payload?.health) });
      return;
    }
    if (event.type === 'combat:suppress') {
      const 自己id = 文本((this.快照?.self as Record<string, unknown> | undefined)?.id);
      const 压制值 = 数字(event.payload?.压制值);
      const 反馈 = (window as unknown as { __game?: { 射击反馈?: 射击反馈接口 } }).__game?.射击反馈;
      if (文本(event.actorId) === 自己id && typeof 反馈?.压制反馈 === 'function') 反馈.压制反馈(压制值);
      if (文本(event.payload?.targetId) === 自己id) window.dispatchEvent(new CustomEvent('leonida:suppressed', { detail: { 压制值, 档位: 数字(event.payload?.档位) } }));
      return;
    }
    if (event.type === 'combat:grenade') {
      window.dispatchEvent(new CustomEvent('leonida:enemy-grenade', { detail: { x: 数字(event.payload?.x), y: 数字(event.payload?.y), z: 数字(event.payload?.z), 飞行秒: 数字(event.payload?.飞行秒), 引信秒: 数字(event.payload?.引信秒) } }));
      return;
    }
    if (event.type === 'combat:surrender') {
      window.dispatchEvent(new CustomEvent('leonida:enemy-surrender', { detail: { 敌人: 文本(event.actorId), x: 数字(event.payload?.x), y: 数字(event.payload?.y), z: 数字(event.payload?.z) } }));
      return;
    }
    if (event.type === 'combat:shot') {
      const 命中 = 文本(event.payload?.命中);
      if (命中 !== '玩家' && 命中 !== '警察' && 命中 !== '敌人') {
        const 反馈 = (window as unknown as { __game?: { 射击反馈?: 射击反馈接口 } }).__game?.射击反馈;
        反馈?.落点?.({ x: 数字(event.payload?.x), y: 数字(event.payload?.y), z: 数字(event.payload?.z) }, 命中);
      }
      return;
    }
    if (event.type === 'player:damaged') {
      日志实例().追踪('战斗', '伤害结算', { 玩家: 文本(event.actorId), 来源: 文本(event.payload?.来源, '未知'), 伤害: 数字(event.payload?.伤害), 血量: 数字(event.payload?.health), 护甲: 数字(event.payload?.armor) });
      this.分层提示('受击', 取文本('提示.受伤'), { 世界点: { x: this.最近位置.x, y: this.最近位置.y + 1.9, z: this.最近位置.z }, 配色: '黄' });
    }
    else if (event.type === 'item:used') this.分层提示('拾取', 取文本('物品.已使用').replace('{名称}', 取文本(物品名称键(文本(event.payload?.物品id)))));
    else if (event.type === 'item:dropped') this.分层提示('拾取', 取文本('物品.已丢弃').replace('{名称}', 取文本(物品名称键(文本(event.payload?.物品id)))).replace('{数量}', String(Math.max(1, Math.floor(数字(event.payload?.数量, 1))))));
    else if (event.type === 'item:picked') this.分层提示('拾取', 取文本('物品.已拾取').replace('{名称}', 取文本(物品名称键(文本(event.payload?.物品id)))).replace('{数量}', String(Math.max(1, Math.floor(数字(event.payload?.数量, 1))))));
    else if (event.type === 'item:split') this.分层提示('拾取', 取文本('物品.已拆分').replace('{名称}', 取文本(物品名称键(文本(event.payload?.物品id)))).replace('{数量}', String(Math.max(1, Math.floor(数字(event.payload?.数量, 1))))));
    else if (event.type === 'item:merged') this.分层提示('拾取', 取文本('物品.已合并').replace('{名称}', 取文本(物品名称键(文本(event.payload?.物品id)))));
    else if (event.type === 'player:wave') { window.dispatchEvent(new CustomEvent('leonida:remote-wave', { detail: event.actorId })); }
    else if (event.type === 'team:invited') { this.组队状态 = 'invited'; this.邀请者 = 文本(event.actorId, this.邀请者); this.最近玩家 = 文本(event.actorId, this.最近玩家); }
    else if (event.type === 'team:formed') { this.组队状态 = 'formed'; }
    else if (event.type === 'basketball:hoop') {
      const payload = event.payload || {};
      this.分层提示('篮球进度', [取文本('篮球.篮筐进度').replace('{进度}', String(Math.max(0, Math.floor(数字(payload.篮筐进度))))).replace('{总数}', String(Math.max(1, Math.floor(数字(payload.篮筐总数, 100))))), payload.增益生效 === true ? 取文本('篮球.专注增益') : ''].filter(Boolean).join(' · '));
    }
    else if (event.type === 'rob:progress') {
      const payload = event.payload || {};
      const 事件名 = 文本(payload.事件);
      const 收入 = Math.max(0, Math.floor(数字(payload.收入)));
      const 选项 = { 世界点: this.抢劫世界点(), 配色: '金', 图标: '◆' };
      if (事件名 === '收银完成') this.分层提示('抢劫进度', 取文本('抢劫.收银完成').replace('{金额}', String(收入)).replace('{amount}', String(收入)), 选项);
      else if (事件名 === '保险箱完成') this.分层提示('抢劫进度', 取文本('抢劫.保险箱完成').replace('{金额}', String(收入)).replace('{amount}', String(收入)), 选项);
      else if (事件名 === '监控完成') this.分层提示('抢劫进度', 取文本('抢劫.监控完成'), 选项);
      else if (事件名 === '赃物到手') this.分层提示('抢劫进度', 取文本('抢劫.赃物'), 选项);
      else if (事件名 === '脱身') this.分层提示('抢劫进度', 取文本('抢劫.已脱身'), 选项);
    }
    else if (event.type === 'rob:escaped') this.分层提示('抢劫进度', 取文本('抢劫.已脱身'), { 世界点: this.抢劫世界点(), 配色: '金', 图标: '◆' });
    else if (event.type === 'collection:found') {
      const 条目id = 文本(event.payload?.条目id);
      const 条目 = 收藏注册表.find(候选 => 候选.id === 条目id);
      const 名称 = 条目 ? 取文本或(条目.titleKey, 条目.id) : 条目id;
      const 世界点 = 条目 ? { x: 条目.x, y: 1.2, z: 条目.z } : this.自身世界点();
      const 已 = Math.max(0, Math.floor(数字(event.payload?.count, 1)));
      const 总 = 收藏注册表.length;
      const 进度 = 取文本('收藏.进度').replace('{已}', String(已)).replace('{总}', String(总)).replace('{count}', String(已)).replace('{total}', String(总));
      this.分层提示('收藏发现', `${取文本或('收藏.已收集', '已收集')} · ${名称}`, { 世界点, 配色: '金', 图标: '◆', 说明: 进度 });
    }
    else if (event.type === 'play:finished') this.分层提示('玩法结算', `${取文本或('玩法.结算', '结算')} ${Math.max(0, Math.floor(数字(event.payload?.得分)))}`);
    else if (event.type === 'play:aborted') this.分层提示('玩法结算', 取文本或('玩法.放弃', '放弃'));
  }
  private 播放受击音(点: { x: number; y: number; z: number }): void {
    const 音频 = (window as unknown as { __game?: { audioSystem?: { emit?(kind: string, source: Record<string, unknown>, options?: Record<string, unknown>): boolean } } }).__game?.audioSystem;
    if (!音频 || typeof 音频.emit !== 'function') return;
    try { 音频.emit('crash', { id: '受击', x: 点.x, y: 点.y, z: 点.z, seed: Math.floor(Math.random() * 10000) }, { severity: 0.12, intensity: 0.4 }); } catch (错误) { 记录静默异常('界面桥', '受击音效失败', 错误, { 频控: 120 }); }
  }
  private 自身世界点(): { x: number; y: number; z: number } {
    return { x: this.最近位置.x, y: this.最近位置.y + 1.9, z: this.最近位置.z };
  }
  private 抢劫世界点(): { x: number; y: number; z: number } {
    const 状态 = this.抢劫状态();
    const 店 = 状态 ? 商店表[状态.商店id] : undefined;
    if (店) return { x: 店.x, y: 1.9, z: 店.z };
    return this.自身世界点();
  }
  private 分层提示(类别: 反馈类别, value: string, 选项: { 世界点?: { x: number; y: number; z: number }; 配色?: string; 强调?: boolean; 图标?: string; 说明?: string } = {}): void {
    if (!value) return;
    if (this.HUD?.显示分层) {
      const 归一选项 = 类别 === '上下文提示' && !选项.说明 ? { ...选项, 说明: 取文本('设置.通知.帮助文本.说明') } : 选项;
      this.HUD.显示分层(类别, value, 归一选项);
      return;
    }
    const toast = 元素('game-toast');
    if (!toast) return;
    toast.textContent = value;
    toast.classList.remove('hidden');
    window.setTimeout(() => toast.classList.add('hidden'), 2400);
  }
  private 显示死亡(原因: string): void {
    const 原因节点 = document.getElementById('death-reason');
    if (原因节点) 原因节点.textContent = 原因;
    document.getElementById('death-screen')?.classList.remove('hidden');
  }
  private 隐藏死亡(): void { document.getElementById('death-screen')?.classList.add('hidden'); }
  private 任务目标名称(任务: 任务快照项 | undefined, 目标: NonNullable<世界快照['objectives']>[number]): string {
    if (任务?.原生) return 目标?.步骤key ? 取文本(目标.步骤key) : 任务.步骤描述 || 任务.名称;
    const 序号 = 任务 && 任务.status === 'active' ? Math.max(0, 任务.step) : 0;
    const 步骤 = 任务?.steps[序号];
    return typeof 步骤 === 'string' ? 取文本(`任务.步骤.${步骤}`) : '';
  }
  private 渲染好友(): void {
    const container = 元素('friend-list');
    if (!container) return;
    container.replaceChildren(...this.好友.map(friend => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'friend-row';
      row.dataset.playerId = friend.id;
      const name = document.createElement('span'); name.textContent = friend.name;
      const status = document.createElement('span'); status.textContent = friend.online ? 取文本('在线') : 取文本('离线');
      row.append(name, status);
      row.addEventListener('click', () => this.发送('room:invite', { targetId: friend.id }));
      return row;
    }));
    if (!this.好友.length) { const empty = document.createElement('p'); empty.textContent = 取文本('好友.暂无'); container.appendChild(empty); }
  }
}
function 最近玩家(players: Array<Record<string, unknown>>, selfId: string, position?: { x?: number; z?: number }): string {
  if (!position) return '';
  let nearest = '';
  let distance = 4;
  for (const player of players) {
    if (player.id === selfId || typeof player.id !== 'string' || player.vehicleId) continue;
    const point = player.position as { x?: number; z?: number } | undefined;
    if (!point) continue;
    const d = Math.hypot((point.x ?? 0) - (position.x ?? 0), (point.z ?? 0) - (position.z ?? 0));
    if (d <= distance) { distance = d; nearest = player.id; }
  }
  return nearest;
}
