import { 动作表, 动作顺序, 取动作定义 } from './动作.js';
import { 键鼠方案存储键, 输入方案版本, 保障核心绑定 as 共享保障核心绑定 } from '../../shared/domain/输入方案.js';

export const 绑定存储键 = 键鼠方案存储键;
export const 旧绑定存储键 = 'leonida.input.binding';
export const 绑定版本 = 输入方案版本;

const 鼠标键名 = {
  Mouse0: '左键',
  Mouse1: '中键',
  Mouse2: '右键',
  Mouse3: '侧键1',
  Mouse4: '侧键2'
};

const 特殊键名 = {
  Space: 'Space',
  ShiftLeft: 'Shift',
  ShiftRight: 'Shift',
  ControlLeft: 'Ctrl',
  ControlRight: 'Ctrl',
  AltLeft: 'Alt',
  AltRight: 'Alt',
  MetaLeft: 'Meta',
  MetaRight: 'Meta',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Enter: 'Enter',
  NumpadEnter: 'Enter',
  Escape: 'Esc',
  Tab: 'Tab',
  Backspace: 'Backspace',
  Delete: 'Del',
  CapsLock: 'Caps',
  PageUp: 'PgUp',
  PageDown: 'PgDn',
  Insert: 'Ins',
  WheelUp: '滚轮↑',
  WheelDown: '滚轮↓'
};

export const 默认绑定 = Object.freeze(Object.fromEntries(动作表.map((项) => [项.动作, 项.默认键])));

export function 是可用键码(码) {
  if (typeof 码 !== 'string' || 码.length === 0 || 码.length > 24) return false;
  if (码.startsWith('Mouse')) return /^Mouse\d$/.test(码);
  return /^[A-Za-z][A-Za-z0-9]*$/.test(码);
}

export function 按键显示名(码) {
  if (typeof 码 !== 'string' || 码.length === 0) return '';
  if (鼠标键名[码]) return 鼠标键名[码];
  if (特殊键名[码]) return 特殊键名[码];
  if (码.startsWith('Key')) return 码.slice(3);
  if (码.startsWith('Digit')) return 码.slice(5);
  if (码.startsWith('Numpad')) return 码.slice(6);
  return 码;
}

export function 动作显示键(动作, 绑定 = 当前绑定) {
  const 键 = 绑定[动作];
  if (!Array.isArray(键)) return [];
  return 键.map(按键显示名);
}

export function 事件键码(事件) {
  if (!事件 || typeof 事件 !== 'object') return null;
  if (typeof 事件.code === 'string' && 事件.code.length > 0) return 事件.code;
  const 类型 = String(事件.type ?? '');
  if ((类型.startsWith('pointer') || 类型.startsWith('mouse')) && Number.isInteger(事件.button) && 事件.button >= 0) return `Mouse${事件.button}`;
  return null;
}

export function 滚轮键码(事件) {
  if (!事件 || typeof 事件 !== 'object') return null;
  const 纵 = Number(事件.deltaY);
  if (!Number.isFinite(纵) || 纵 === 0) return null;
  return 纵 < 0 ? 'WheelUp' : 'WheelDown';
}

function 取键列表(值) {
  if (Array.isArray(值)) return 值.filter((项) => typeof 项 === 'string');
  if (typeof 值 === 'string' && 值.length > 0) return [值];
  return [];
}

function 上下文相交(甲, 乙) {
  return (甲 ?? []).some((项) => (乙 ?? []).includes(项));
}

function 是软键(定义) {
  return 定义?.软键 === true;
}

export function 是否冲突(甲动作, 甲键, 乙动作, 乙键) {
  if (甲动作 === 乙动作) return false;
  if (甲键 !== 乙键) return false;
  const 甲 = 取动作定义(甲动作);
  const 乙 = 取动作定义(乙动作);
  if (!甲 || !乙) return false;
  if (!上下文相交(甲.上下文, 乙.上下文)) return false;
  if (是软键(甲) !== 是软键(乙)) {
    const 软 = 是软键(甲) ? 甲 : 乙;
    const 硬 = 是软键(甲) ? 乙 : 甲;
    return !(硬.类别 === '边沿' || 硬.优先级 > 软.优先级);
  }
  if (甲.优先级 === 乙.优先级) return true;
  const 高 = 甲.优先级 > 乙.优先级 ? 甲 : 乙;
  return 高.上下文.includes('世界');
}

export function 归一化绑定(原始) {
  const 来源 = 原始 && typeof 原始 === 'object' && !Array.isArray(原始) ? 原始 : {};
  const 容器 = 来源.方案 && typeof 来源.方案 === 'object' && !Array.isArray(来源.方案) ? 来源.方案 : 来源.绑定;
  const 表 = 容器 && typeof 容器 === 'object' && !Array.isArray(容器) ? 容器 : 来源;
  const 结果 = {};
  const 占用 = new Map();
  for (const 动作 of 动作顺序) {
    const 定义 = 取动作定义(动作);
    const 候选 = 取键列表(表[动作]);
    const 允许 = (码) => !占用.has(码) || !是否冲突(动作, 码, 占用.get(码), 码);
    const 采用 = [];
    for (const 码 of 候选) {
      if (!是可用键码(码) || 采用.includes(码)) continue;
      if (!允许(码)) continue;
      采用.push(码);
    }
    if (采用.length === 0) {
      for (const 码 of 定义.默认键) {
        if (!是可用键码(码) || 采用.includes(码)) continue;
        if (!允许(码)) continue;
        采用.push(码);
      }
    }
    for (const 码 of 采用) 占用.set(码, 动作);
    结果[动作] = 采用;
  }
  return 共享保障核心绑定(结果);
}

export function 恢复默认绑定() {
  return 归一化绑定(默认绑定);
}

let 当前绑定 = 读取绑定();

function 读取存储文本(存储, 键) {
  try {
    if (存储 && typeof 存储.读取 === 'function') return 存储.读取(键) ?? null;
    return globalThis.localStorage?.getItem(键) ?? null;
  } catch {
    return null;
  }
}

function 写入存储文本(存储, 键, 值) {
  try {
    if (存储 && typeof 存储.保存 === 'function') 存储.保存(键, 值);
    else globalThis.localStorage?.setItem(键, 值);
  } catch {}
}

function 解析存储(文本) {
  if (!文本) return null;
  try {
    return JSON.parse(文本);
  } catch {
    return null;
  }
}

export function 迁移旧绑定(旧值) {
  return { 版本: 输入方案版本, 方案: 归一化绑定(旧值) };
}

export function 读取绑定(存储) {
  try {
    const 新文本 = 读取存储文本(存储, 绑定存储键);
    if (新文本) return 归一化绑定(解析存储(新文本));
    const 旧文本 = 读取存储文本(存储, 旧绑定存储键);
    if (!旧文本) return 恢复默认绑定();
    const 迁移 = 迁移旧绑定(解析存储(旧文本));
    写入存储文本(存储, 绑定存储键, JSON.stringify(迁移));
    return 迁移.方案;
  } catch {
    return 恢复默认绑定();
  }
}

export function 序列化绑定(绑定) {
  return JSON.stringify(迁移旧绑定(绑定));
}

export function 保存绑定(绑定, 存储) {
  const 归一 = 归一化绑定(绑定);
  写入存储文本(存储, 绑定存储键, JSON.stringify(迁移旧绑定(归一)));
  当前绑定 = 归一;
  return 归一;
}

export function 重新读取绑定() {
  当前绑定 = 读取绑定();
  return 当前绑定;
}

export function 取当前绑定() {
  return 当前绑定;
}

export function 设置当前绑定(绑定) {
  当前绑定 = 归一化绑定(绑定);
  return 当前绑定;
}

export function 检测冲突(绑定) {
  const 列表 = [];
  const 键表 = new Map();
  for (const 动作 of 动作顺序) {
    for (const 码 of 绑定[动作] ?? []) {
      const 已有 = 键表.get(码) ?? [];
      已有.push(动作);
      键表.set(码, 已有);
    }
  }
  for (const [码, 动作们] of 键表) {
    if (动作们.length < 2) continue;
    for (let 甲 = 0; 甲 < 动作们.length; 甲 += 1) {
      for (let 乙 = 甲 + 1; 乙 < 动作们.length; 乙 += 1) {
        if (是否冲突(动作们[甲], 码, 动作们[乙], 码)) 列表.push({ 键: 码, 动作: 动作们[甲], 冲突动作: 动作们[乙] });
      }
    }
  }
  return 列表;
}

export function 尝试绑定(绑定, 动作, 键组) {
  if (!取动作定义(动作)) return { 成功: false, 绑定: { ...绑定 }, 冲突动作: null, 原因: '未知动作' };
  const 候选 = 取键列表(键组).filter(是可用键码);
  if (候选.length === 0) return { 成功: false, 绑定: { ...绑定 }, 冲突动作: null, 原因: '无效按键' };
  for (const 码 of 候选) {
    for (const 其他 of 动作顺序) {
      if (其他 === 动作) continue;
      if (!(绑定[其他] ?? []).includes(码)) continue;
      if (是否冲突(动作, 码, 其他, 码)) return { 成功: false, 绑定: { ...绑定 }, 冲突动作: 其他, 原因: '冲突' };
    }
  }
  const 归一 = 归一化绑定({ ...绑定, [动作]: 候选 });
  if (归一[动作].length !== 候选.length || 归一[动作].some((码, 索引) => 码 !== 候选[索引])) {
    const 占用者 = 动作顺序.find((其他) => 其他 !== 动作 && (归一[其他] ?? []).some((码) => 候选.includes(码)));
    return { 成功: false, 绑定: { ...绑定 }, 冲突动作: 占用者 ?? null, 原因: '冲突' };
  }
  return { 成功: true, 绑定: 归一, 冲突动作: null, 原因: null };
}

export function 解析(码, 上下文) {
  if (typeof 码 !== 'string' || 码.length === 0) return null;
  const 集 = 上下文 instanceof Set ? 上下文 : new Set(Array.isArray(上下文) ? 上下文 : [上下文 ?? '世界']);
  let 最佳 = null;
  for (const 项 of 动作表) {
    if (!项.接入) continue;
    const 已绑 = 当前绑定[项.动作];
    const 键 = Array.isArray(已绑) && 已绑.length > 0 ? 已绑 : 项.默认键;
    if (!键.includes(码)) continue;
    if (!项.上下文.some((名) => 集.has(名))) continue;
    if (!最佳 || 项.优先级 > 最佳.优先级) 最佳 = 项;
  }
  return 最佳 ? 最佳.动作 : null;
}

export function 动作键(动作) {
  return 当前绑定[动作] ?? [];
}

export function 首个键(动作, 回退 = '') {
  const 键 = 动作键(动作);
  return 键.length > 0 ? 键[0] : 回退;
}

export function 键显示(动作, 回退 = '') {
  return 按键显示名(首个键(动作, 回退)) || 回退;
}
