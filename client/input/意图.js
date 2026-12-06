import { 事件键码, 解析 } from './绑定.js';

export const 输入源 = Object.freeze({
  键盘: '键盘',
  触屏: '触屏',
  手柄: '手柄',
  双击: '双击',
  键位: '键位'
});

const 动作降低 = new Map();
const 数值表 = new Map();
const 写入时刻 = new Map();
const 视角 = { 偏航: 0, 俯仰: 0, 缩放: 0, 源: null };
const 键位视角 = { 偏航: 0, 俯仰: 0 };
let 交互候选 = false;
const 边沿表 = [];
const 动作监听 = new Map();
const 上下文提供者 = new Set();

let 活跃源 = 输入源.键盘;
let 锁定点击时刻 = Number.NEGATIVE_INFINITY;
let 锁定点击指针 = null;
let 栏位 = 1;

const 面板编号 = ['settings-panel', 'tutorial-panel', 'phone-system', 'fullmap-modal', 'social-panel', 'pause-panel', 'weapon-wheel', 'death-screen', 'atm-panel', 'economy-panel', 'inventory-panel'];

function 现在() {
  try {
    return typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();
  } catch {
    return Date.now();
  }
}

function 夹量(值) {
  const 数 = Number(值);
  if (!Number.isFinite(数)) return 0;
  return Math.max(0, Math.min(1, 数));
}

function 取源表(源) {
  let 表 = 数值表.get(源);
  if (!表) {
    表 = new Map();
    数值表.set(源, 表);
  }
  return 表;
}

export function 有打开面板() {
  try {
    if (typeof document === 'undefined') return false;
    return 面板编号.some((id) => {
      const 元素 = document.getElementById(id);
      return Boolean(元素) && !元素.hidden && !元素.classList.contains('hidden');
    });
  } catch {
    return false;
  }
}

export function 注册上下文(提供者) {
  if (typeof 提供者 !== 'function') return () => {};
  上下文提供者.add(提供者);
  return () => 上下文提供者.delete(提供者);
}

export function 取上下文() {
  const 集 = new Set(['世界']);
  for (const 提供者 of 上下文提供者) {
    try {
      const 值 = 提供者();
      if (Array.isArray(值)) for (const 项 of 值) 集.add(项);
      else if (typeof 值 === 'string') 集.add(值);
    } catch {}
  }
  try {
    const 游戏 = globalThis.__game;
    const 模式 = 游戏?.controllerManager?.activeMode;
    if (typeof 模式 === 'string' && 模式 !== 'person') 集.add('载具');
  } catch {}
  if (有打开面板()) 集.add('界面');
  return 集;
}

export function 设(源, 动作, 值) {
  if (typeof 动作 !== 'string' || 动作.length === 0) return;
  const 数 = 夹量(值);
  const 表 = 取源表(源 ?? 输入源.键盘);
  if (数 === 0) 表.delete(动作);
  else {
    表.set(动作, 数);
    活跃源 = 源 ?? 输入源.键盘;
  }
  写入时刻.set(源 ?? 输入源.键盘, 现在());
}

export function 清源(源) {
  if (!源) {
    数值表.clear();
    return;
  }
  数值表.delete(源);
}

export function 清动作(源, 动作) {
  const 表 = 数值表.get(源);
  if (表) 表.delete(动作);
}

export function 取(动作) {
  let 最大 = 0;
  for (const 表 of 数值表.values()) {
    const 值 = 表.get(动作);
    if (typeof 值 === 'number' && 值 > 最大) 最大 = 值;
  }
  return 最大;
}

export function 按下(动作) {
  return 取(动作) > 0;
}

export function 活跃输入源() {
  return 活跃源;
}

export function 设活跃源(源) {
  if (typeof 源 === 'string' && 源.length > 0) 活跃源 = 源;
}

export function 视角累加(源, 偏航, 俯仰, 缩放 = 0) {
  const 源名 = 源 ?? 输入源.键盘;
  const 横 = Number(偏航) || 0;
  const 纵 = Number(俯仰) || 0;
  const 远 = Number(缩放) || 0;
  if (横 === 0 && 纵 === 0 && 远 === 0) return;
  if (视角.源 !== null && 视角.源 !== 源名) {
    视角.偏航 = 0;
    视角.俯仰 = 0;
    视角.缩放 = 0;
  }
  视角.源 = 源名;
  视角.偏航 += 横;
  视角.俯仰 += 纵;
  视角.缩放 += 远;
  活跃源 = 源名;
  写入时刻.set(源名, 现在());
}

export function 设交互候选(存在) {
  交互候选 = Boolean(存在);
}

export function 有交互候选() {
  return 交互候选;
}

export function 键位视角累加(偏航, 俯仰, 受交互门控 = false) {
  const 横 = Number(偏航) || 0;
  const 纵 = Number(俯仰) || 0;
  if (横 === 0 && 纵 === 0) return false;
  if (受交互门控 && 交互候选) return false;
  键位视角.偏航 += 横;
  键位视角.俯仰 += 纵;
  活跃源 = 输入源.键位;
  写入时刻.set(输入源.键位, 现在());
  return true;
}

export function 取视角增量() {
  const 键位 = 键位视角.偏航 !== 0 || 键位视角.俯仰 !== 0;
  const 结果 = {
    偏航: 视角.偏航 + 键位视角.偏航,
    俯仰: 视角.俯仰 + 键位视角.俯仰,
    缩放: 视角.缩放,
    源: 视角.源 ?? (键位 ? 输入源.键位 : null)
  };
  视角.偏航 = 0;
  视角.俯仰 = 0;
  视角.缩放 = 0;
  视角.源 = null;
  键位视角.偏航 = 0;
  键位视角.俯仰 = 0;
  return 结果;
}

export function 是输入法事件(事件) {
  if (!事件 || typeof 事件 !== 'object') return false;
  return 事件.isComposing === true || 事件.keyCode === 229;
}

export function 是(事件, 动作) {
  if (是输入法事件(事件)) return false;
  const 码 = 事件键码(事件);
  if (!码) return false;
  return 解析(码, 取上下文()) === 动作;
}

export function 是按下(事件, 动作) {
  if (事件 && 事件.repeat === true) return false;
  return 是(事件, 动作);
}

export function 命中动作(事件) {
  if (是输入法事件(事件)) return null;
  const 码 = 事件键码(事件);
  if (!码) return null;
  return 解析(码, 取上下文());
}

export function 标记锁定请求(事件) {
  锁定点击时刻 = Number.isFinite(Number(事件?.timeStamp)) ? Number(事件.timeStamp) : 现在();
  锁定点击指针 = Number.isInteger(事件?.pointerId) ? 事件.pointerId : null;
}

export function 是锁定请求点击(事件) {
  if (锁定点击指针 === null) return false;
  if (Number.isInteger(事件?.pointerId) && 事件.pointerId !== 锁定点击指针) return false;
  const 时刻 = Number(事件?.timeStamp);
  if (!Number.isFinite(时刻)) return Number.isInteger(事件?.pointerId);
  return 时段接近(时刻, 锁定点击时刻);
}

function 时段接近(甲, 乙) {
  return Math.abs(甲 - 乙) <= 0.5;
}

export function 推入边沿(动作) {
  if (typeof 动作 !== 'string' || 动作.length === 0) return;
  边沿表.push(动作);
  const 监听列表 = 动作监听.get(动作);
  if (监听列表) for (const 函数 of [...监听列表]) {
    try {
      函数();
    } catch {}
  }
}

export function 取边沿() {
  return 边沿表.splice(0, 边沿表.length);
}

export function 清空边沿() {
  边沿表.length = 0;
}

export function 订阅动作(动作, 函数) {
  if (typeof 动作 !== 'string' || typeof 函数 !== 'function') return () => {};
  let 列表 = 动作监听.get(动作);
  if (!列表) {
    列表 = new Set();
    动作监听.set(动作, 列表);
  }
  列表.add(函数);
  return () => 列表.delete(函数);
}

export function 设栏位(序号) {
  const 数 = Math.round(Number(序号));
  if (!Number.isFinite(数)) return 栏位;
  栏位 = Math.max(1, Math.min(9, 数));
  return 栏位;
}

export function 取栏位() {
  return 栏位;
}

export function 重置() {
  数值表.clear();
  视角.偏航 = 0;
  视角.俯仰 = 0;
  视角.缩放 = 0;
  视角.源 = null;
  键位视角.偏航 = 0;
  键位视角.俯仰 = 0;
  交互候选 = false;
  边沿表.length = 0;
  动作降低.clear();
}

export function 降低动作(动作, 毫秒) {
  const 时长 = Math.max(0, Number(毫秒) || 0);
  动作降低.set(动作, 现在() + 时长);
}

export function 被降低(动作) {
  const 到期 = 动作降低.get(动作);
  if (到期 === undefined) return false;
  if (现在() >= 到期) {
    动作降低.delete(动作);
    return false;
  }
  return true;
}
