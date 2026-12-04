import { 取文本 } from '../../locales/index.js';
import { 商店表, 商店顺序, 店内距离 } from '../../../shared/domain/商店实体.js';
import { 收藏注册表 } from '../../../shared/domain/收藏领域.js';
import { 计算收藏进度, 取事件表现 } from '../../../shared/domain/收藏世界表现.js';
import { 收藏实体 } from './收藏实体.js';
import { 随机事件呈现 } from './随机事件呈现.js';
import { 世界飘字 } from './世界飘字.js';

const 事件字形 = { 救护车: '＋', 警车追逐: '★', 街头抢劫: '◆', 'UFO 目击': '◈', 动物救助: '●' };
function 标记字形(事件名) {
  return 事件字形[事件名] || '◈';
}
import { 世界交互按键 } from './按键配置.js';
import * as 意图 from '../../input/意图.js';
import { 读取字幕设置, 字幕可见 } from '../../ui/设置数据.js';

const 抢劫阶段文案键 = {
  收银: '抢劫.收银台',
  监控: '抢劫.监控',
  保险箱: '抢劫.保险箱',
  赃物: '抢劫.赃物',
  逃亡: '抢劫.逃亡'
};

const 抢劫阶段动作 = {
  收银: 'cashier',
  监控: 'hack',
  保险箱: 'box',
  赃物: 'loot'
};

const 商店状态集合 = new Set(['营业', '警报', '关门补货']);
const 抢劫阶段集合 = new Set(['收银', '监控', '保险箱', '赃物', '逃亡']);
const 收集半径 = 5;
const 场景阻塞名单 = ['phone-system', 'fullmap-modal', 'pause-panel', 'settings-panel', 'tutorial-panel', 'social-panel'];
const 控场请求 = 'control';
const 过场节点表 = Object.freeze({
  开始: Object.freeze({ 字幕键: '过场.开始', 机位: 'action', 时长毫秒: 3200 }),
  保险箱: Object.freeze({ 字幕键: '过场.保险箱', 机位: 'pov', 时长毫秒: 3000 }),
  逃亡: Object.freeze({ 字幕键: '过场.逃亡', 机位: 'action', 时长毫秒: 3200 }),
  完成: Object.freeze({ 字幕键: '过场.完成', 机位: 'drone', 时长毫秒: 4200 }),
  失败: Object.freeze({ 字幕键: '过场.失败', 机位: 'chase', 时长毫秒: 2800 })
});
function 输入中(event) {
  const 标签 = event.target?.tagName;
  return 标签 === 'INPUT' || 标签 === 'TEXTAREA' || 标签 === 'SELECT';
}

function 取有限数(值, 备用 = 0) {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : 备用;
}

function 截取比例(值) {
  return Math.min(1, Math.max(0, 取有限数(值, 0)));
}

export function 取文本或(键, 备用 = '') {
  const 值 = 取文本(键);
  return 值 === 键 ? 备用 : 值;
}

export function 规范化商店状态(状态表, 商店id) {
  const 记录 = 状态表 && typeof 状态表 === 'object' ? 状态表[商店id] : undefined;
  const 状态 = 记录 && 商店状态集合.has(记录.状态) ? 记录.状态 : '营业';
  const 恢复毫秒 = 记录 && Number.isFinite(Number(记录.恢复毫秒)) ? Math.max(0, Number(记录.恢复毫秒)) : 0;
  return { 状态, 恢复毫秒 };
}

export function 商店状态文案(状态表, 商店id, 现在 = Date.now()) {
  const 记录 = 规范化商店状态(状态表, 商店id);
  const 文案 = 取文本(`抢劫.${记录.状态}`);
  const 剩余毫秒 = 记录.恢复毫秒 > 1000000000000 ? Math.max(0, 记录.恢复毫秒 - 现在) : 记录.恢复毫秒;
  if (记录.状态 === '关门补货' && 剩余毫秒 > 0) return `${文案} · ${Math.max(0, Math.ceil(剩余毫秒 / 1000))}s`;
  return 文案;
}

export function 查找最近商店(位置, 状态表) {
  if (!位置) return null;
  let 最近 = null;
  for (const 编号 of 商店顺序) {
    const 商店 = 商店表[编号];
    const 距离 = 店内距离(商店, 位置);
    if (距离 > 商店.radius * 1.8) continue;
    if (!最近 || 距离 < 最近.距离) 最近 = { 商店, 距离, ...规范化商店状态(状态表, 编号) };
  }
  return 最近;
}

export function 查找最近收藏(位置, 已收集) {
  if (!位置) return null;
  let 最近 = null;
  for (const 条目 of 收藏注册表) {
    if (已收集 && 已收集.has(条目.id)) continue;
    const 距离 = Math.hypot(位置.x - 条目.x, 位置.z - 条目.z);
    if (距离 > 收集半径) continue;
    if (!最近 || 距离 < 最近.距离) 最近 = { 条目, 距离 };
  }
  return 最近;
}

export function 抢劫倒计时(快照) {
  if (!快照 || !抢劫阶段集合.has(快照.阶段)) return '';
  const 秒 = 毫秒 => String(Math.max(0, Math.ceil(Math.max(0, Number(毫秒) || 0) / 1000)));
  if (快照.阶段 === '收银') return 取文本('抢劫.收银倒计时').replace('{秒}', 秒(快照.收银剩余毫秒)).replace('{sec}', 秒(快照.收银剩余毫秒));
  if (快照.阶段 === '监控') {
    const 次数 = String(Math.max(0, Math.floor(Number(快照.监控剩余数) || 0)));
    const 窗口剩余 = Math.max(0, 取有限数(快照.监控窗口剩余毫秒));
    const 开窗 = Math.max(0, 取有限数(快照.监控窗口开启毫秒));
    const 剩余毫秒 = 窗口剩余 > 0 ? 窗口剩余 : 开窗 > 0 ? 开窗 : 快照.监控剩余毫秒;
    return 取文本('抢劫.监控倒计时').replace('{次数}', 次数).replace('{count}', 次数).replace('{秒}', 秒(剩余毫秒)).replace('{sec}', 秒(剩余毫秒));
  }
  if (快照.阶段 === '保险箱') return 取文本('抢劫.保险箱倒计时').replace('{秒}', 秒(快照.保险箱剩余毫秒)).replace('{sec}', 秒(快照.保险箱剩余毫秒));
  if (快照.阶段 === '赃物') return 取文本('抢劫.取赃物');
  return 取文本('抢劫.脱离');
}

export function 抢劫动作可用(快照, 商店, 位置) {
  if (!快照 || !商店 || !位置) return false;
  if (快照.阶段 === '收银') return Number(快照.收银剩余毫秒) <= 0 && Math.hypot(位置.x - 商店.收银.x, 位置.z - 商店.收银.z) <= 3;
  if (快照.阶段 === '监控') return 店内距离(商店, 位置) <= 商店.radius + 4;
  if (快照.阶段 === '保险箱') return Boolean(商店.保险箱) && 取有限数(快照.保险箱剩余毫秒) > 0 && Math.hypot(位置.x - 商店.保险箱.x, 位置.z - 商店.保险箱.z) <= 3;
  if (快照.阶段 === '赃物') return 店内距离(商店, 位置) <= 商店.radius + 4;
  return false;
}

export function 保险箱指针(相位, 周期毫秒值, 流逝毫秒) {
  const 周期 = 取有限数(周期毫秒值);
  if (周期 <= 0) return 0;
  const 进度 = 取有限数(相位) + Math.max(0, 取有限数(流逝毫秒)) / 周期;
  const 归一 = 进度 - Math.floor(进度);
  return 归一 < 0.5 ? 归一 * 2 : 2 - 归一 * 2;
}

export function 构建抢劫小游戏(快照, 商店, 位置) {
  if (!快照 || !商店 || !位置) return null;
  const 秒 = 毫秒 => String(Math.max(0, Math.ceil(Math.max(0, 毫秒) / 1000)));
  const 在店内 = 店内距离(商店, 位置) <= 商店.radius + 4;
  const 控场剩余毫秒 = Math.max(0, 取有限数(快照.控场剩余毫秒));
  const 控场冷却毫秒 = Math.max(0, 取有限数(快照.控场冷却毫秒));
  const 人质数 = Math.max(0, Math.floor(取有限数(快照.控场人质数)));
  const 控场文案 = 控场剩余毫秒 > 0
    ? 取文本('抢劫.控场生效').replace('{人质}', String(人质数)).replace('{hostages}', String(人质数)).replace('{秒}', 秒(控场剩余毫秒)).replace('{sec}', 秒(控场剩余毫秒))
    : 控场冷却毫秒 > 0
      ? 取文本('抢劫.控场冷却').replace('{秒}', 秒(控场冷却毫秒)).replace('{sec}', 秒(控场冷却毫秒))
      : 取文本('抢劫.控场');
  const 控场 = {
    可用: 在店内 && 快照.阶段 !== '逃亡' && 控场剩余毫秒 <= 0 && 控场冷却毫秒 <= 0,
    生效: 控场剩余毫秒 > 0,
    人质数,
    剩余秒: Number(秒(控场剩余毫秒)),
    冷却秒: Number(秒(控场冷却毫秒)),
    文案: 控场文案
  };
  let 监控 = null;
  if (快照.阶段 === '监控') {
    const 台数 = Math.max(0, Math.floor(取有限数(快照.监控台数)));
    const 台号 = Math.min(台数, Math.max(0, Math.floor(取有限数(快照.监控台号))));
    const 窗口毫秒 = Math.max(1, 取有限数(快照.监控窗口毫秒, 1));
    const 窗口剩余毫秒 = Math.min(窗口毫秒, Math.max(0, 取有限数(快照.监控窗口剩余毫秒)));
    const 开窗毫秒 = Math.max(0, 取有限数(快照.监控窗口开启毫秒));
    const 失误 = Math.max(0, Math.floor(取有限数(快照.监控失误)));
    const 失误上限 = Math.max(1, Math.floor(取有限数(快照.监控失误上限, 3)));
    const 可切断 = 在店内 && 窗口剩余毫秒 > 0;
    const 文案 = 可切断
      ? 取文本('抢劫.监控窗口').replace('{台号}', String(台号 + 1)).replace('{台数}', String(台数)).replace('{index}', String(台号 + 1)).replace('{total}', String(台数)).replace('{秒}', 秒(窗口剩余毫秒)).replace('{sec}', 秒(窗口剩余毫秒))
      : 取文本('抢劫.监控等待').replace('{台号}', String(台号 + 1)).replace('{台数}', String(台数)).replace('{index}', String(台号 + 1)).replace('{total}', String(台数)).replace('{次数}', String(失误)).replace('{count}', String(失误)).replace('{秒}', 秒(开窗毫秒)).replace('{sec}', 秒(开窗毫秒));
    监控 = {
      台号: 台号 + 1,
      台数,
      剩余: Math.max(0, 台数 - 台号),
      窗口毫秒,
      窗口剩余毫秒,
      窗口比例: 窗口剩余毫秒 / 窗口毫秒,
      可切断,
      失误,
      失误上限,
      提示: 取文本('抢劫.监控提示'),
      文案
    };
  }
  let 保险箱 = null;
  if (快照.阶段 === '保险箱' && 商店.保险箱) {
    const 阶段数 = Math.max(1, Math.floor(取有限数(快照.保险箱阶段数, 1)));
    const 阶段 = Math.min(阶段数, Math.max(0, Math.floor(取有限数(快照.保险箱阶段))));
    const 失误 = Math.max(0, Math.floor(取有限数(快照.保险箱失误)));
    const 失误上限 = Math.max(1, Math.floor(取有限数(快照.保险箱失误上限, 3)));
    const 剩余毫秒 = Math.max(0, 取有限数(快照.保险箱剩余毫秒));
    const 在保险箱旁 = Math.hypot(位置.x - 商店.保险箱.x, 位置.z - 商店.保险箱.z) <= 3;
    const 文案 = !在保险箱旁
      ? 取文本('抢劫.保险箱站位')
      : 剩余毫秒 <= 0
        ? 取文本('抢劫.保险箱超时').replace('{秒}', '0').replace('{sec}', '0')
        : 取文本('抢劫.保险箱阶段').replace('{阶段}', String(阶段 + 1)).replace('{阶段数}', String(阶段数)).replace('{step}', String(阶段 + 1)).replace('{total}', String(阶段数));
    保险箱 = {
      阶段: 阶段 + 1,
      阶段数,
      进度: 阶段 / 阶段数,
      目标: 截取比例(快照.保险箱目标提示),
      指针: 截取比例(快照.保险箱指针),
      相位: 截取比例(快照.保险箱相位),
      周期毫秒: Math.max(1, 取有限数(快照.保险箱周期毫秒, 4000)),
      剩余毫秒,
      剩余秒: Number(秒(剩余毫秒)),
      失误,
      失误上限,
      可提交: 在保险箱旁 && 剩余毫秒 > 0,
      提示: 取文本('抢劫.保险箱提示'),
      文案
    };
  }
  return { 控场, 监控, 保险箱 };
}

export function 过场状态(事件, 现在 = 0) {
  if (!事件 || typeof 事件 !== 'object' || 事件.type !== 'rob:cutscene') return null;
  const 节点 = 事件.payload && typeof 事件.payload.节点 === 'string' ? 事件.payload.节点 : '';
  const 项 = 过场节点表[节点];
  if (!项) return null;
  const 起始 = 取有限数(现在);
  return { 节点, 字幕键: 项.字幕键, 机位: 项.机位, 时长毫秒: 项.时长毫秒, 结束毫秒: 起始 + 项.时长毫秒 };
}

export function 构建抢劫面板(快照, 位置) {
  const 商店 = 快照 ? 商店表[快照.商店id] : null;
  if (!快照 || !商店) return null;
  const 可执行 = 抢劫动作可用(快照, 商店, 位置);
  return {
    商店: 取文本或(商店.titleKey, 商店.id),
    阶段: 取文本(抢劫阶段文案键[快照.阶段] || '抢劫.逃亡'),
    倒计时: 抢劫倒计时(快照),
    动作: 快照.阶段 === '逃亡' ? '' : 取文本(抢劫阶段文案键[快照.阶段] || '抢劫.逃亡'),
    可执行,
    提示: 快照.阶段 === '逃亡' ? 取文本('抢劫.脱离') : '',
    小游戏: 构建抢劫小游戏(快照, 商店, 位置)
  };
}

export class 抢劫交互 {
  constructor(控制器) {
    this.控制器 = 控制器;
    this.位置 = { x: 0, y: 0, z: 0 };
    this.武器 = 'fists';
    this.抢劫 = null;
    this.商店状态 = {};
    this.收藏 = new Set();
    this.载具 = '';
    this.玩法 = null;
    this.最近商店 = null;
    this.最近收藏 = null;
    this.提示来源 = '';
    this.提示动作 = null;
    this.原始 = null;
    this.原始时刻 = 0;
    this.过场 = null;
    this.过场计时 = 0;
    this.还原机位 = '';
    this.动画帧 = 0;
    this.节点 = {
      面板: document.getElementById('heist-panel'),
      控场按钮: document.getElementById('heist-control'),
      控场文字: document.getElementById('heist-control-text'),
      控场状态: document.getElementById('heist-control-state'),
      监控区: document.getElementById('heist-hack'),
      监控台位: document.getElementById('heist-cams'),
      监控条: document.getElementById('heist-rhythm'),
      监控填充: document.getElementById('heist-rhythm-fill'),
      监控文字: document.getElementById('heist-hack-text'),
      监控失误: document.getElementById('heist-hack-miss'),
      保险箱区: document.getElementById('heist-box'),
      保险箱盘: document.getElementById('heist-dial'),
      保险箱目标: document.getElementById('heist-dial-target'),
      保险箱指针: document.getElementById('heist-dial-needle'),
      保险箱文字: document.getElementById('heist-box-text'),
      保险箱失误: document.getElementById('heist-box-miss'),
      保险箱阶段: document.getElementById('heist-box-stages'),
      过场层: document.getElementById('heist-cinematic'),
      过场字幕: document.getElementById('heist-subtitle'),
      过场标题: document.getElementById('heist-cinematic-title')
    };
    this.按键处理 = event => this.处理按键(event);
    意图.注册上下文(() => (this.抢劫 ? ['抢劫'] : []));
    this.触屏处理 = event => this.处理触屏(event);
    this.刷新处理 = () => this.刷新();
    this.快照处理 = event => { this.原始 = event.detail && typeof event.detail === 'object' ? event.detail : null; this.原始时刻 = performance.now(); this.刷新(); };
    this.世界事件处理 = event => this.处理世界事件(event.detail);
    window.addEventListener('keydown', this.按键处理, true);
    window.addEventListener('leonida:location', this.刷新处理);
    window.addEventListener('leonida:world-snapshot', this.快照处理);
    window.addEventListener('leonida:world-action', this.触屏处理);
    window.addEventListener('leonida:world-event', this.世界事件处理);
    this.定时器 = window.setInterval(this.刷新处理, 200);
    this.收藏签名 = '';
    this.已收集 = new Set();
    this.收藏实体 = null;
    this.事件呈现 = null;
    this.表现帧 = 0;
    this.表现上次 = 0;
    this.初始化世界表现();
    this.刷新();
  }

  初始化世界表现() {
    const 场景 = window.__game?.scene;
    if (!场景 || typeof 场景.add !== 'function') return;
    const 控制器 = this.控制器;
    const 取地面高度 = (x, z) => {
      const 高度 = 控制器?.getGroundHeight?.(x, z, 'person');
      return Number.isFinite(高度) ? Number(高度) : 0;
    };
    this.收藏实体 = new 收藏实体({ 场景, 取地面高度 });
    this.收藏实体.刷新(this.已收集);
    this.事件呈现 = new 随机事件呈现({
      场景,
      取地面高度,
      观察回调: 事件 => this.显示事件观察(事件)
    });
    const 每帧 = now => {
      this.表现帧 = window.requestAnimationFrame(每帧);
      const 上次 = this.表现上次 || now;
      this.表现上次 = now;
      const dt = Math.min(0.2, Math.max(0.001, (now - 上次) * 0.001));
      const 位置 = this.控制器?.getActiveEntity?.()?.position || null;
      this.收藏实体?.每帧(dt, 位置);
      this.事件呈现?.每帧(dt, 位置);
    };
    this.表现帧 = window.requestAnimationFrame(每帧);
  }

  销毁() {
    window.removeEventListener('keydown', this.按键处理, true);
    window.removeEventListener('leonida:location', this.刷新处理);
    window.removeEventListener('leonida:world-snapshot', this.快照处理);
    window.removeEventListener('leonida:world-action', this.触屏处理);
    window.removeEventListener('leonida:world-event', this.世界事件处理);
    window.clearInterval(this.定时器);
    window.clearTimeout(this.过场计时);
    window.cancelAnimationFrame(this.动画帧);
    window.cancelAnimationFrame(this.表现帧);
    this.收藏实体?.销毁();
    this.事件呈现?.销毁();
    this.收藏实体 = null;
    this.事件呈现 = null;
    this.恢复机位();
    this.节点.过场层?.classList.add('hidden');
    this.设置提示('抢劫', null);
    this.设置提示('收藏', null);
    this.发布界面(null);
    this.发布商店状态(null);
  }

  取客户端() {
    return window.__leonidaWorld;
  }

  同步状态() {
    const 客户端 = this.取客户端();
    this.武器 = 客户端?.玩家武器?.() || 'fists';
    const 原始抢劫 = this.原始?.self?.抢劫;
    this.抢劫 = 原始抢劫 && typeof 原始抢劫 === 'object' && 抢劫阶段集合.has(原始抢劫.阶段) && 商店表[原始抢劫.商店id]
      ? 原始抢劫
      : 客户端?.抢劫状态?.() || null;
    this.商店状态 = 客户端?.商店状态?.() || {};
    this.收藏 = new Set(Array.isArray(客户端?.收藏列表?.()) ? 客户端.收藏列表() : []);
    this.同步收藏();
    this.载具 = 客户端?.载具编号?.() || '';
    this.玩法 = 客户端?.玩法状态?.() || null;
  }

  读取位置() {
    const 实体 = this.控制器?.getActiveEntity?.();
    const 位置 = 实体?.position;
    if (位置 && Number.isFinite(位置.x) && Number.isFinite(位置.z)) this.位置 = { x: Number(位置.x), y: Number(位置.y) || 0, z: Number(位置.z) };
  }

  界面可交互() {
    if (!document.body || document.body.classList.contains('game-paused')) return false;
    for (const 编号 of ['entry-screen', 'auth-screen']) {
      const 节点 = document.getElementById(编号);
      if (节点 && !节点.classList.contains('hidden')) return false;
    }
    for (const 编号 of 场景阻塞名单) {
      const 节点 = document.getElementById(编号);
      if (节点 && !节点.classList.contains('hidden')) return false;
    }
    return true;
  }

  刷新() {
    this.读取位置();
    this.同步状态();
    const 可交互 = this.界面可交互() && this.控制器?.activeMode === 'person' && !this.载具;
    const 抢劫面板 = this.抢劫 ? 构建抢劫面板(this.抢劫, this.位置) : null;
    if (抢劫面板) {
      this.发布界面(可交互 ? 抢劫面板 : null);
      this.发布商店状态(null);
      this.设置提示('收藏', null);
      if (可交互 && 抢劫面板.可执行 && 抢劫面板.动作) this.设置提示('抢劫', { 文本: 抢劫面板.动作, 按键: 世界交互按键.交互, 优先级: 100 });
      else if (可交互 && this.抢劫.阶段 === '逃亡') this.设置提示('抢劫', { 文本: 取文本('抢劫.脱离'), 按键: '', 优先级: 100 });
      else this.设置提示('抢劫', null);
      this.提示来源 = 可交互 ? '抢劫' : '';
      this.提示动作 = 可交互 ? () => this.提交抢劫动作(抢劫面板) : null;
      this.渲染小游戏(可交互 ? 抢劫面板 : null);
      return;
    }
    this.发布界面(null);
    const 最近商店 = 查找最近商店(this.位置, this.商店状态);
    const 最近收藏 = this.玩法 ? null : 查找最近收藏(this.位置, this.收藏);
    this.最近商店 = 最近商店;
    this.最近收藏 = 最近收藏;
    this.发布商店状态(可交互 && 最近商店 ? { 文本: `${取文本或(最近商店.商店.titleKey, 最近商店.商店.id)} · ${商店状态文案(this.商店状态, 最近商店.商店.id)}` } : null);
    this.设置提示('抢劫', null);
    this.设置提示('收藏', null);
    this.提示来源 = '';
    this.提示动作 = null;
    this.渲染小游戏(null);
    if (!可交互 || this.玩法) return;
    if (最近收藏) {
      const 名称 = 取文本或(最近收藏.条目.titleKey, 最近收藏.条目.id);
      const 待补充 = 最近收藏.条目.来源分级 === '待补充' ? ` · ${取文本('收藏.待补充')}` : '';
      const 提示文本 = `${取文本('收藏.开始收集')} ${名称}${待补充}`;
      this.设置提示('收藏', { 文本: 提示文本, 按键: 世界交互按键.交互, 优先级: 40 });
      this.提示来源 = '收藏';
      this.提示动作 = () => this.收集(最近收藏.条目.id);
      return;
    }
    if (最近商店 && 最近商店.距离 <= 最近商店.商店.radius * 0.8) {
      if (最近商店.状态 === '关门补货') {
        this.设置提示('抢劫', { 文本: 取文本('抢劫.店已关门'), 按键: '', 优先级: 30 });
        return;
      }
      if (最近商店.状态 !== '营业') return;
      if (this.武器 === 'fists') {
        this.设置提示('抢劫', { 文本: 取文本('抢劫.需要持械'), 按键: '', 优先级: 30 });
        return;
      }
      const 商店名 = 取文本或(最近商店.商店.titleKey, 最近商店.商店.id);
      const 提示文本 = 取文本('抢劫.开始').replace('{商店}', 商店名).replace('{shop}', 商店名);
      this.设置提示('抢劫', { 文本: 提示文本, 按键: 世界交互按键.交互, 优先级: 30 });
      this.提示来源 = '抢劫';
      this.提示动作 = () => this.开始抢劫(最近商店.商店.id);
    }
  }

  处理按键(event) {
    if (意图.是按下(event, '控场') && !输入中(event) && this.界面可交互() && this.抢劫 && !this.载具) {
      const 小游戏 = 构建抢劫小游戏(this.抢劫, 商店表[this.抢劫.商店id], this.位置);
      if (小游戏?.控场.可用) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.提交控场();
      }
      return;
    }
    if (!意图.是按下(event, '交互') || 输入中(event)) return;
    if (!this.界面可交互()) return;
    if (this.抢劫) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const 面板 = 构建抢劫面板(this.抢劫, this.位置);
      if (面板?.可执行) this.提交抢劫动作(面板);
      return;
    }
    if (this.玩法) return;
    if (this.最近收藏) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.收集(this.最近收藏.条目.id);
      return;
    }
    if (this.最近商店 && this.最近商店.距离 <= this.最近商店.商店.radius * 0.8 && this.最近商店.状态 === '营业' && this.武器 !== 'fists' && !this.载具) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.开始抢劫(this.最近商店.商店.id);
    }
  }

  处理触屏(event) {
    const 来源 = event.detail?.来源;
    if (来源 !== this.提示来源 || !this.提示动作) return;
    this.提示动作();
  }

  提交抢劫动作(面板) {
    if (!面板 || !面板.可执行 || !this.抢劫) return;
    if (this.抢劫.阶段 === '保险箱') {
      const 数值 = Math.round(this.当前指针() * 1000);
      this.取客户端()?.发送动作?.('rob:phase', { phase: `box:${Math.min(1000, Math.max(0, 数值))}` });
      return;
    }
    const 动作 = 抢劫阶段动作[this.抢劫.阶段];
    if (动作) this.取客户端()?.提交抢劫阶段?.(动作);
  }

  提交控场() {
    this.取客户端()?.发送动作?.('rob:phase', { phase: 控场请求 });
  }

  当前指针() {
    const 快照 = this.抢劫;
    if (!快照 || 快照.阶段 !== '保险箱') return 0;
    const 周期 = Math.max(1, 取有限数(快照.保险箱周期毫秒, 4000));
    return 保险箱指针(快照.保险箱相位, 周期, performance.now() - this.原始时刻);
  }

  开始抢劫(商店id) {
    this.取客户端()?.开始抢劫?.(商店id);
  }

  收集(条目id) {
    this.取客户端()?.收集条目?.(条目id);
  }

  渲染小游戏(面板) {
    const 节点 = this.节点;
    const 显示 = Boolean(面板 && this.抢劫 && this.抢劫.阶段 !== '逃亡' && 面板.小游戏);
    if (节点.面板) 节点.面板.classList.toggle('hidden', !显示);
    if (!显示) { this.停止指针(); return; }
    const { 控场, 监控, 保险箱 } = 面板.小游戏;
    if (节点.控场按钮) 节点.控场按钮.disabled = !控场.可用;
    if (节点.控场文字) 节点.控场文字.textContent = 取文本('抢劫.控场');
    if (节点.控场状态) 节点.控场状态.textContent = 控场.文案;
    if (节点.监控区) 节点.监控区.classList.toggle('hidden', !监控);
    if (监控 && 节点.监控台位) {
      while (节点.监控台位.children.length > 监控.台数) 节点.监控台位.lastElementChild?.remove();
      while (节点.监控台位.children.length < 监控.台数) 节点.监控台位.appendChild(document.createElement('span'));
      [...节点.监控台位.children].forEach((项, 序) => {
        const 当前 = 序 === 监控.台号 - 1;
        项.className = 序 < 监控.台号 - 1 || 当前 && 监控.窗口剩余毫秒 <= 0 ? 'heist-cam heist-cam-off' : 当前 ? 'heist-cam heist-cam-hot' : 'heist-cam';
      });
    }
    if (节点.监控填充) 节点.监控填充.style.width = `${Math.round(监控?.窗口比例 ?? 0) * 100}%`;
    if (节点.监控文字) 节点.监控文字.textContent = 监控?.文案 ?? '';
    if (节点.监控失误) 节点.监控失误.textContent = 监控 ? 取文本('抢劫.失误计数').replace('{次数}', String(监控.失误)).replace('{count}', String(监控.失误)).replace('{上限}', String(监控.失误上限)).replace('{limit}', String(监控.失误上限)) : '';
    if (节点.保险箱区) 节点.保险箱区.classList.toggle('hidden', !保险箱);
    if (保险箱) {
      if (节点.保险箱目标) 节点.保险箱目标.style.left = `${(保险箱.目标 * 100).toFixed(2)}%`;
      if (节点.保险箱文字) 节点.保险箱文字.textContent = 保险箱.文案;
      if (节点.保险箱失误) 节点.保险箱失误.textContent = 取文本('抢劫.失误计数').replace('{次数}', String(保险箱.失误)).replace('{count}', String(保险箱.失误)).replace('{上限}', String(保险箱.失误上限)).replace('{limit}', String(保险箱.失误上限));
      if (节点.保险箱阶段) 节点.保险箱阶段.textContent = 取文本('抢劫.保险箱进度').replace('{阶段}', String(保险箱.阶段)).replace('{stage}', String(保险箱.阶段)).replace('{阶段数}', String(保险箱.阶段数)).replace('{total}', String(保险箱.阶段数));
      this.启动指针();
    } else {
      this.停止指针();
    }
  }

  启动指针() {
    if (this.动画帧) return;
    const 每帧 = () => {
      this.动画帧 = 0;
      if (!this.抢劫 || this.抢劫.阶段 !== '保险箱') return;
      if (this.节点.保险箱指针) this.节点.保险箱指针.style.left = `${(this.当前指针() * 100).toFixed(2)}%`;
      this.动画帧 = window.requestAnimationFrame(每帧);
    };
    this.动画帧 = window.requestAnimationFrame(每帧);
  }

  停止指针() {
    if (!this.动画帧) return;
    window.cancelAnimationFrame(this.动画帧);
    this.动画帧 = 0;
  }

  处理世界事件(事件) {
    if (!事件 || typeof 事件 !== 'object') return;
    const 自己 = window.__leonidaSelfId;
    if (typeof 事件.actorId === 'string' && typeof 自己 === 'string' && 自己.length > 0 && 事件.actorId !== 自己) return;
    const 过场 = 过场状态(事件, performance.now());
    if (过场) this.显示过场(过场);
    if (事件.type === 'collection:found') this.处理收集反馈(事件.payload);
    else if (事件.type === 'random:event') this.触发事件表现(事件.payload);
  }

  同步收藏() {
    const 列表 = this.取客户端()?.收藏列表?.();
    const 编号 = Array.isArray(列表) ? 列表 : [];
    const 签名 = 编号.slice().sort().join('|');
    if (签名 === this.收藏签名) return;
    this.收藏签名 = 签名;
    this.已收集 = new Set(编号);
    this.收藏实体?.刷新(this.已收集);
  }

  处理收集反馈(载荷) {
    const 条目id = typeof 载荷?.条目id === 'string' ? 载荷.条目id : '';
    const 条目 = 收藏注册表.find(候选 => 候选.id === 条目id);
    if (!条目) return;
    this.已收集.add(条目id);
    this.收藏签名 = [...this.已收集].sort().join('|');
    this.收藏实体?.刷新(this.已收集);
    const 进度 = 计算收藏进度([...this.已收集]);
    const 计数 = 取文本('收藏.进度')
      .replace('{已}', String(进度.已收集)).replace('{总}', String(进度.总数))
      .replace('{count}', String(进度.已收集)).replace('{total}', String(进度.总数));
    世界飘字(`${计数} · ${取文本或(条目.titleKey, 条目.id)}`);
    if (进度.完成) this.播放收藏完成();
  }

  播放收藏完成() {
    const 进度 = 计算收藏进度([...this.已收集]);
    const 完整 = 取文本('收藏.全部完成')
      .replace('{已}', String(进度.已收集)).replace('{总}', String(进度.总数))
      .replace('{count}', String(进度.已收集)).replace('{total}', String(进度.总数));
    世界飘字(完整, { 强调: true, 时长毫秒: 4200 });
    window.__game?.audioSystem?.任务完成?.();
    this.设置提示('收藏', { 文本: 完整, 按键: '', 优先级: 95 });
  }

  触发事件表现(载荷) {
    const 表现 = 取事件表现(载荷?.事件);
    if (!表现) return;
    const 实体 = this.控制器?.getActiveEntity?.();
    const 位置 = 实体?.position || { x: 0, z: 0 };
    const 朝向 = Number.isFinite(实体?.heading) ? Number(实体.heading) : 0;
    this.事件呈现?.播放(载荷.事件, 位置, 朝向);
    世界飘字(取文本(表现.名称键), { 位置: '上方', 强调: true, 时长毫秒: 3200, 图标: 标记字形(载荷.事件), 距离: 表现.落点距离米 });
  }

  显示事件观察(事件) {
    if (!事件?.表现) return;
    世界飘字(取文本(事件.表现.观察键), { 位置: '上方', 时长毫秒: 4000, 图标: 标记字形(事件.事件), 副标题: 取文本(事件.表现.名称键) });
  }

  显示过场(过场) {
    this.过场 = 过场;
    this.节点.过场层?.classList.remove('hidden');
    if (this.节点.过场标题) this.节点.过场标题.textContent = 取文本('过场.标题');
    if (this.节点.过场字幕) this.节点.过场字幕.textContent = this.过场字幕文本(取文本(过场.字幕键));
    this.应用机位(过场.机位);
    window.clearTimeout(this.过场计时);
    this.过场计时 = window.setTimeout(() => this.结束过场(), 过场.时长毫秒);
  }

  角色名() {
    try { return localStorage.getItem('leonida.character') === 'jason' ? 'JASON' : 'LUCIA'; } catch { return ''; }
  }

  过场字幕文本(正文) {
    const 设置 = 读取字幕设置();
    if (!字幕可见(设置, '任务')) return '';
    const 人名 = 设置.说话人名 ? this.角色名() : '';
    return 人名 ? `${人名}：${正文}` : 正文;
  }

  结束过场() {
    this.过场 = null;
    this.节点.过场层?.classList.add('hidden');
    this.恢复机位();
  }

  应用机位(机位) {
    const 相机 = window.__game?.cameraSystem;
    if (!相机?.setCameraPreset) return;
    if (!this.还原机位) this.还原机位 = typeof 相机.activePresetId === 'string' ? 相机.activePresetId : 'chase';
    相机.setCameraPreset(机位, false);
  }

  恢复机位() {
    const 相机 = window.__game?.cameraSystem;
    const 还原 = this.还原机位;
    this.还原机位 = '';
    if (!相机?.setCameraPreset || !还原) return;
    if (['action', 'pov', 'drone'].includes(相机.activePresetId)) 相机.setCameraPreset(还原, false);
  }

  设置提示(来源, 提示) {
    window.dispatchEvent(new CustomEvent('leonida:world-hint', { detail: { 来源, 提示 } }));
  }

  发布界面(数据) {
    window.dispatchEvent(new CustomEvent('leonida:抢劫界面', { detail: 数据 }));
  }

  发布商店状态(数据) {
    window.dispatchEvent(new CustomEvent('leonida:商店状态', { detail: 数据 }));
  }
}
