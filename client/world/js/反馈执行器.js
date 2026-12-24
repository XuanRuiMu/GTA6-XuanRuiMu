import { 建动作编排, 编排当前阶段, 编排目录表 } from '../../../shared/domain/动作编排.js';
import { 状态表 } from '../../../shared/domain/动画过渡.js';
import { 命中档位色 } from './射击反馈.js';
import { 世界飘字 } from './世界飘字.js';
import { 记录静默异常 } from '../../../shared/domain/静默异常.js';
import { 规范化座位 } from '../../../shared/domain/载具锚点.js';

export const 动作姿态挂点 = '__leonida动作姿态';
export const 司机姿态动作 = '被拽出';
export const 司机姿态片段 = 'draggedOut';
export const 司机姿态默认毫秒 = 600;
export const 快照反推超时毫秒 = 5000;
export const 伤害飘字毫秒 = 900;

const 是数 = 值 => typeof 值 === 'number' && Number.isFinite(值);
const 取数 = (值, 兜底 = 0) => 是数(Number(值)) ? Number(值) : 兜底;
const 取文本 = (值, 兜底 = '') => typeof 值 === 'string' && 值 ? 值 : 兜底;
const 夹 = (值, 下限 = 0, 上限 = 1) => Math.max(下限, Math.min(上限, 值));

export function 片段名(动画状态) {
  const 定义 = 状态表[动画状态];
  return 定义 ? 定义.片段 : '';
}

export function 是编排动作(动作) {
  return typeof 动作 === 'string' && Object.hasOwn(编排目录表, 动作);
}

export function 建执行条目(载荷, 到达毫秒 = 0, 附加 = {}) {
  if (!载荷 || typeof 载荷 !== 'object') return null;
  if (!是编排动作(载荷.动作)) return null;
  const 建 = 建动作编排({
    编排id: 取文本(载荷.编排id),
    动作: 载荷.动作,
    发起者: 取文本(附加.actorId, 取文本(载荷.发起者, '自己')),
    目标: 取文本(附加.targetId, 取文本(载荷.targetId)),
    段: 载荷.段
  });
  if (!('编排' in 建)) return null;
  const 编排 = 建.编排;
  const 起手毫秒 = 取数(到达毫秒);
  return Object.freeze({
    编排id: 编排.编排id,
    动作: 编排.动作,
    段: 编排.段,
    编排,
    动画状态: 编排.动画状态,
    片段: 片段名(编排.动画状态),
    占用层: 编排.占用层,
    座位: 规范化座位(载荷.座位),
    发起者: 编排.发起者,
    目标: 编排.目标,
    起手毫秒,
    命中毫秒: 起手毫秒 + 编排.结算触发毫秒,
    结束毫秒: 起手毫秒 + 编排.总毫秒,
    结算: null,
    取消: false
  });
}

export function 推进编排(条目, 现在) {
  if (!条目 || !条目.编排) return null;
  const 总毫秒 = Math.max(1, 条目.编排.总毫秒);
  const 已过 = Math.max(0, Math.min(总毫秒, 取数(现在) - 条目.起手毫秒));
  const 当前 = 编排当前阶段(条目.编排, 已过);
  return Object.freeze({
    阶段: 当前.阶段,
    进度: 当前.进度,
    已过毫秒: 已过,
    相位: 夹(已过 / 总毫秒),
    动画状态: 条目.动画状态,
    片段: 条目.片段,
    占用层: 条目.占用层,
    命中: 已过 >= 条目.编排.结算触发毫秒,
    完成: 已过 >= 总毫秒 || 条目.取消
  });
}

export function 结算条目(条目, 载荷, 到达毫秒 = 0) {
  if (!条目) return null;
  const 结算 = Object.freeze({
    结果: 取文本(载荷?.结果, '命中'),
    伤害: Math.max(0, 取数(载荷?.伤害)),
    反馈: 取文本(载荷?.反馈) || null,
    原因: 取文本(载荷?.原因) || null,
    到达毫秒: 取数(到达毫秒)
  });
  return 结算;
}

export function 由快照反推(近战快照, 编排时刻 = 0) {
  if (!近战快照 || typeof 近战快照 !== 'object') return null;
  if (近战快照.阶段 !== '挥招') return null;
  const 连段 = Math.max(0, Math.floor(取数(近战快照.连段)));
  const 动作 = 连段 >= 1 ? '轻击' : '重击';
  const 段 = 连段 >= 1 ? Math.min(连段, 编排目录表.轻击.分段?.length ?? 3) : 1;
  const 出招毫秒 = 编排目录表[动作].出招预算毫秒;
  const 剩余 = Math.max(0, Math.min(出招毫秒, 取数(近战快照.剩余毫秒)));
  const 已过 = Math.max(0, 出招毫秒 - 剩余);
  const 建 = 建动作编排({ 编排id: `快照:${动作}:${段}`, 动作, 发起者: '自己', 段 });
  if (!('编排' in 建)) return null;
  const 编排 = 建.编排;
  const 当前 = 编排当前阶段(编排, 已过);
  return Object.freeze({
    编排id: '',
    动作,
    段,
    动画状态: 编排.动画状态,
    片段: 片段名(编排.动画状态),
    占用层: 编排.占用层,
    阶段: 当前.阶段,
    进度: 当前.进度,
    已过毫秒: 已过,
    相位: 夹(已过 / Math.max(1, 编排.总毫秒)),
    命中: 已过 >= 编排.结算触发毫秒,
    完成: false,
    降级: '快照反推',
    采样时刻: 取数(编排时刻)
  });
}

export function 司机姿态(世界事件) {
  if (!世界事件 || typeof 世界事件 !== 'object') return null;
  if (世界事件.type !== 'vehicle:carjacked') return null;
  const 目标id = 取文本(世界事件.targetId);
  if (!目标id) return null;
  const 载荷 = 世界事件.payload && typeof 世界事件.payload === 'object' ? 世界事件.payload : {};
  const 有车辆点 = 是数(载荷.车辆x) && 是数(载荷.车辆z);
  const 有座位点 = 是数(载荷.座位点?.x) && 是数(载荷.座位点?.z);
  return Object.freeze({
    目标id,
    动作状态: 司机姿态动作,
    片段: 司机姿态片段,
    世界点: Object.freeze({ x: 取数(载荷.x), y: 1.05, z: 取数(载荷.z) }),
    时长毫秒: 司机姿态默认毫秒,
    车辆id: 取文本(载荷.vehicleId) || null,
    ...(有车辆点 ? { 车辆点: Object.freeze({ x: 取数(载荷.车辆x), z: 取数(载荷.车辆z), 朝向: 取数(载荷.车辆朝向) }) } : {}),
    ...(有座位点 ? { 座位点: Object.freeze({ x: 取数(载荷.座位点.x), z: 取数(载荷.座位点.z) }) } : {})
  });
}

export function 伤害飘字文本(伤害) {
  const 值 = Math.round(取数(伤害));
  if (值 <= 0) return '';
  return String(值);
}

export function 伤害飘字配色(档位) {
  return 命中档位色[档位] ?? 命中档位色.白;
}

const 司机姿态通道表 = [];
export function 注册司机姿态通道(通道) {
  if (typeof 通道 !== 'function') return () => {};
  司机姿态通道表.push(通道);
  let 已注销 = false;
  return () => {
    if (已注销) return;
    已注销 = true;
    const 位置 = 司机姿态通道表.indexOf(通道);
    if (位置 >= 0) 司机姿态通道表.splice(位置, 1);
  };
}

function 派发司机姿态(姿态, 时刻) {
  const 详情 = Object.freeze({ ...姿态, 起手毫秒: 时刻 });
  for (const 通道 of [...司机姿态通道表]) {
    try { 通道(详情); } catch (错误) { 记录静默异常('反馈', '姿态通道失败', 错误, { 频控: 120 }); }
  }
  const 目标 = globalThis;
  if (typeof 目标.dispatchEvent === 'function' && typeof 目标.CustomEvent === 'function') {
    目标.dispatchEvent(new 目标.CustomEvent('leonida:npc-action', { detail: 详情 }));
  }
  return 详情;
}

function 建姿态挂点() {
  const 挂点 = {
    活动: false,
    编排id: '',
    动作: '',
    状态: '',
    片段: '',
    占用层: '',
    阶段: '',
    进度: 0,
    相位: 0,
    已过毫秒: 0,
    总毫秒: 0,
    结束毫秒: 0,
    降级: ''
  };
  globalThis[动作姿态挂点] = 挂点;
  return 挂点;
}

export class 反馈执行器 {
  constructor(选项 = {}) {
    this.取时钟 = typeof 选项.时钟 === 'function' ? 选项.时钟 : () => (typeof performance === 'undefined' ? Date.now() : performance.now());
    this.取自己id = typeof 选项.取自己id === 'function' ? 选项.取自己id : () => 取文本(globalThis.__leonidaSelfId);
    this.取快照 = typeof 选项.取快照 === 'function' ? 选项.取快照 : () => globalThis.__leonidaWorld?.快照 ?? null;
    this.飘字 = typeof 选项.飘字 === 'function' ? 选项.飘字 : 世界飘字;
    this.派发司机姿态 = typeof 选项.派发司机姿态 === 'function' ? 选项.派发司机姿态 : 派发司机姿态;
    this.姿态挂点 = 选项.姿态挂点 ?? (globalThis[动作姿态挂点] ?? 建姿态挂点());
    this.条目 = new Map();
    this.最近反推 = null;
    this.已安装 = false;
    this.注销表 = [];
    this.监听 = {
      启动: 事件 => this.处理启动(事件?.detail),
      结算: 事件 => this.处理结算(事件?.detail),
      伤害: 事件 => this.处理伤害(事件?.detail),
      世界事件: 事件 => this.处理世界事件(事件?.detail),
      锚定文本: 事件 => this.处理锚定文本(事件?.detail)
    };
  }

  安装(目标 = globalThis) {
    if (this.已安装 || typeof 目标?.addEventListener !== 'function') return false;
    目标.addEventListener('leonida:action-started', this.监听.启动);
    目标.addEventListener('leonida:action-resolved', this.监听.结算);
    目标.addEventListener('leonida:damage-number', this.监听.伤害);
    目标.addEventListener('leonida:world-event', this.监听.世界事件);
    目标.addEventListener('leonida:anchor-text', this.监听.锚定文本);
    this.已安装 = true;
    return true;
  }

  销毁() {
    if (this.已安装) {
      const 目标 = globalThis;
      目标.removeEventListener('leonida:action-started', this.监听.启动);
      目标.removeEventListener('leonida:action-resolved', this.监听.结算);
      目标.removeEventListener('leonida:damage-number', this.监听.伤害);
      目标.removeEventListener('leonida:world-event', this.监听.世界事件);
      目标.removeEventListener('leonida:anchor-text', this.监听.锚定文本);
    }
    for (const 注销 of this.注销表) 注销();
    this.注销表.length = 0;
    this.条目.clear();
    this.已安装 = false;
    this.发布(null);
  }

  处理启动(详情) {
    const 载荷 = 详情?.payload;
    const 到达毫秒 = 是数(详情?.到达毫秒) ? 详情.到达毫秒 : this.取时钟();
    const 条目 = 建执行条目(载荷, 到达毫秒, { actorId: 详情?.actorId, targetId: 详情?.targetId });
    if (!条目) return null;
    const 已有 = this.条目.get(条目.编排id);
    if (已有) return 已有;
    this.条目.set(条目.编排id, 条目);
    const 自自己 = 条目.发起者 === this.取自己id();
    if (自自己) this.发布({ ...条目, 视图: 推进编排(条目, 到达毫秒) });
    return 条目;
  }

  处理结算(详情) {
    const 载荷 = 详情?.payload;
    const 编排id = 取文本(载荷?.编排id);
    if (!编排id) return null;
    const 到达毫秒 = 是数(详情?.到达毫秒) ? 详情.到达毫秒 : this.取时钟();
    let 条目 = this.条目.get(编排id);
    if (!条目) {
      const 迟到 = 建执行条目(载荷, 到达毫秒, { actorId: 详情?.actorId, targetId: 详情?.targetId });
      if (!迟到) return null;
      条目 = 迟到;
    }
    const 结算 = 结算条目(条目, 载荷, 到达毫秒);
    条目 = Object.freeze({ ...条目, 结算, 取消: 结算.结果 === '取消' });
    this.条目.set(编排id, 条目);
    const 视图 = 推进编排(条目, 到达毫秒);
    const 自己 = 条目.发起者 === this.取自己id();
    if (自己) this.发布({ ...条目, 视图 });
    if (结算.结果 === '取消' || 视图?.完成 !== false) {
      this.条目.delete(编排id);
      if (自己) this.发布(null);
    }
    return 条目;
  }

  处理伤害(详情) {
    if (!详情 || typeof 详情 !== 'object') return null;
    const 文本 = 伤害飘字文本(详情.伤害);
    if (!文本) return null;
    const 点 = 详情.世界点;
    if (!点 || !是数(点.x) || !是数(点.y) || !是数(点.z)) return null;
    return this.飘字(文本, {
      世界点: { x: 点.x, y: 点.y, z: 点.z },
      配色: 详情.档位,
      颜色: 伤害飘字配色(详情.档位),
      强调: 详情.档位 === '红' || 详情.击杀 === true,
      时长毫秒: 详情.击杀 === true ? 伤害飘字毫秒 * 1.6 : 伤害飘字毫秒
    });
  }

  处理世界事件(世界事件) {
    const 姿态 = 司机姿态(世界事件);
    if (!姿态) return null;
    if (取文本(世界事件.actorId) !== this.取自己id()) return null;
    const 时刻 = this.取时钟();
    if (!姿态.世界点.x && !姿态.世界点.z) return null;
    this.派发司机姿态(姿态, 时刻);
    return 姿态;
  }

  处理锚定文本(详情) {
    if (!详情 || typeof 详情 !== 'object') return null;
    const 文案 = 取文本(详情.文案);
    if (!文案) return null;
    const 点 = 详情.世界点;
    if (!点 || !是数(点.x) || !是数(点.y) || !是数(点.z)) return null;
    return this.飘字(文案, {
      世界点: { x: 点.x, y: 点.y, z: 点.z },
      配色: 取文本(详情.配色) || undefined,
      颜色: 取文本(详情.颜色) || undefined,
      强调: 详情.强调 === true,
      时长毫秒: 取数(详情.时长毫秒, 1400)
    });
  }

  每帧(现在 = this.取时钟()) {
    for (const [编排id, 条目] of [...this.条目]) {
      const 视图 = 推进编排(条目, 现在);
      if (!视图) { this.条目.delete(编排id); continue; }
      if (视图.完成) {
        this.条目.delete(编排id);
        if (条目.发起者 === this.取自己id()) this.发布(null);
        continue;
      }
      if (条目.发起者 === this.取自己id()) this.发布({ ...条目, 视图 });
    }
    this.同步反推(现在);
    return this.姿态挂点;
  }

  发布(条目) {
    const 挂点 = this.姿态挂点;
    if (!挂点) return null;
    if (!条目) {
      挂点.活动 = false;
      挂点.编排id = '';
      挂点.动作 = '';
      挂点.状态 = '';
      挂点.片段 = '';
      挂点.占用层 = '';
      挂点.阶段 = '';
      挂点.进度 = 0;
      挂点.相位 = 0;
      挂点.已过毫秒 = 0;
      挂点.总毫秒 = 0;
      挂点.结束毫秒 = 0;
      挂点.降级 = '';
      return 挂点;
    }
    挂点.活动 = true;
    挂点.编排id = 条目.编排id;
    挂点.动作 = 条目.动作;
    挂点.状态 = 条目.动画状态;
    挂点.片段 = 条目.片段;
    挂点.占用层 = 条目.占用层;
    挂点.阶段 = 条目.视图?.阶段 ?? '';
    挂点.进度 = 条目.视图?.进度 ?? 0;
    挂点.相位 = 条目.视图?.相位 ?? 0;
    挂点.已过毫秒 = 条目.视图?.已过毫秒 ?? 0;
    挂点.总毫秒 = 条目.编排?.总毫秒 ?? 0;
    挂点.结束毫秒 = 条目.结束毫秒;
    挂点.降级 = '';
    return 挂点;
  }

  同步反推(现在) {
    const 挂点 = this.姿态挂点;
    if (!挂点 || 挂点.活动) return null;
    const 快照 = this.取快照();
    const 近战 = 快照?.self?.近战 ?? null;
    const 反推 = 由快照反推(近战, 现在);
    if (!反推) {
      if (挂点.降级) this.发布(null);
      return null;
    }
    this.最近反推 = 反推;
    挂点.活动 = true;
    挂点.编排id = '';
    挂点.动作 = 反推.动作;
    挂点.状态 = 反推.动画状态;
    挂点.片段 = 反推.片段;
    挂点.占用层 = 反推.占用层;
    挂点.阶段 = 反推.阶段;
    挂点.进度 = 反推.进度;
    挂点.相位 = 反推.相位;
    挂点.已过毫秒 = 反推.已过毫秒;
    挂点.总毫秒 = 编排目录表[反推.动作]?.总预算毫秒 ?? 0;
    挂点.结束毫秒 = 现在;
    挂点.降级 = 反推.降级;
    return 反推;
  }

  当前姿态(现在 = this.取时钟()) {
    for (const 条目 of this.条目.values()) {
      const 视图 = 推进编排(条目, 现在);
      if (视图 && !视图.完成 && 条目.发起者 === this.取自己id()) return { 条目, 视图 };
    }
    const 反推 = 由快照反推(this.取快照()?.self?.近战 ?? null, 现在);
    return 反推 ? { 条目: null, 视图: 反推 } : null;
  }
}
