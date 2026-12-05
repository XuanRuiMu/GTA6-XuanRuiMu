import { 武器表, 是武器编号, 射击间隔 } from '../../shared/domain/武器定义.js';
import { 视角灵敏度 as 取视角灵敏度, type 手柄参数 } from './手柄参数.js';
import * as 意图 from '../input/意图.js';
import { 读取鼠标参数 } from '../input/输入参数.js';

export const 开火扳机阈值 = 0.35;
export const 瞄准续命毫秒 = 100;
export const 换弹最小间隔毫秒 = 300;
export const 默认连发间隔毫秒 = 120;
export const 近战长按阈值毫秒 = 220;

export type 战斗输入状态 = { 射击: boolean; 瞄准: boolean; 扳机量: number };
export type 战斗输入来源 = '键鼠' | '手柄';

export type 战斗派发事件 =
  | { 类型: '开火'; 来源: 战斗输入来源; held: boolean }
  | { 类型: '近战'; 来源: 战斗输入来源; 招式: '轻击' | '重击' }
  | { 类型: '瞄准'; 来源: 战斗输入来源 }
  | { 类型: '空弹匣'; 来源: 战斗输入来源 }
  | { 类型: '换弹'; 来源: 战斗输入来源 };

export type 战斗输入派发 = (事件: 战斗派发事件) => void;

export type 战斗输入总线 = {
  取状态(): 战斗输入状态;
  设置键鼠(部分: { 射击?: boolean; 瞄准?: boolean }): void;
  设置手柄(部分: { 扳机量?: number; 瞄准?: boolean }): void;
  换弹(来源?: 战斗输入来源): boolean;
  每帧(现在?: number): void;
  销毁(): void;
};

export function 空战斗输入(): 战斗输入状态 {
  return { 射击: false, 瞄准: false, 扳机量: 0 };
}

function 归一量(值: unknown): number {
  const 数 = Number(值);
  if (!Number.isFinite(数)) return 0;
  return Math.max(0, Math.min(1, 数));
}

export function 合并战斗输入(键鼠: 战斗输入状态, 手柄: 战斗输入状态): 战斗输入状态 {
  return {
    射击: 键鼠.射击 === true || 手柄.射击 === true,
    瞄准: 键鼠.瞄准 === true || 手柄.瞄准 === true,
    扳机量: Math.max(归一量(键鼠.扳机量), 归一量(手柄.扳机量))
  };
}

export function 扳机判定开火(扳机量: unknown, 阈值: unknown = 开火扳机阈值): boolean {
  const 门限 = Math.max(0.02, Math.min(0.95, Number.isFinite(Number(阈值)) ? Number(阈值) : 开火扳机阈值));
  return 归一量(扳机量) >= 门限;
}

export function 武器可连发(武器: unknown): boolean {
  return 是武器编号(武器) ? 武器表[武器].automatic === true : false;
}

export function 是枪械武器(武器: unknown): boolean {
  return 是武器编号(武器) && 武器 !== 'fists';
}

export function 开火事件名(武器: unknown): 'leonida:fire' | 'leonida:punch' | null {
  if (武器 === 'fists') return 'leonida:punch';
  return 是枪械武器(武器) ? 'leonida:fire' : null;
}

export function 武器连发间隔毫秒(武器: unknown): number {
  if (!是武器编号(武器)) return 默认连发间隔毫秒;
  return Math.max(40, Math.ceil(射击间隔(武器表[武器]) * 1000));
}

export function 战斗视角灵敏度(参数: 手柄参数, 状态: 战斗输入状态): number {
  return 取视角灵敏度(参数, 状态?.瞄准 === true);
}

export function 创建战斗输入总线(选项: { 派发?: 战斗输入派发; 现在?: () => number; 取武器?: () => unknown; 取弹药?: () => unknown; 换弹间隔毫秒?: number } = {}): 战斗输入总线 {
  const 派发: 战斗输入派发 = 选项.派发 ?? (() => {});
  const 取现在 = 选项.现在 ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  const 取武器 = 选项.取武器 ?? (() => null);
  const 取弹药 = 选项.取弹药 ?? (() => null);
  const 换弹间隔 = Number.isFinite(Number(选项.换弹间隔毫秒)) ? Math.max(0, Number(选项.换弹间隔毫秒)) : 换弹最小间隔毫秒;

  let 键鼠: 战斗输入状态 = 空战斗输入();
  let 手柄: 战斗输入状态 = 空战斗输入();
  let 上次射击 = false;
  let 近战按下时刻 = Number.NEGATIVE_INFINITY;
  let 已发重击 = false;
  let 上次开火时刻 = Number.NEGATIVE_INFINITY;
  let 上次瞄准时刻 = Number.NEGATIVE_INFINITY;
  let 上次换弹时刻 = Number.NEGATIVE_INFINITY;
  let 最近来源: 战斗输入来源 = '键鼠';
  let 已销毁 = false;

  const 应用 = (现在: number) => {
    if (已销毁) return;
    const 状态 = 合并战斗输入(键鼠, 手柄);
    const 武器 = 取武器();
    const 空手 = 武器 === 'fists';
    const 弹药 = 取弹药();
    const 有弹 = 弹药 === null || 弹药 === undefined || !Number.isFinite(Number(弹药)) || Number(弹药) > 0;
    if (状态.射击 !== 上次射击) {
      上次射击 = 状态.射击;
      if (状态.射击) {
        上次开火时刻 = 现在;
        if (空手) { 近战按下时刻 = 现在; 已发重击 = false; }
        else if (!有弹) 派发({ 类型: '空弹匣', 来源: 最近来源 });
        else 派发({ 类型: '开火', 来源: 最近来源, held: 武器可连发(武器) });
      } else if (近战按下时刻 >= 0) {
        if (!已发重击) 派发({ 类型: '近战', 来源: 最近来源, 招式: '轻击' });
        近战按下时刻 = Number.NEGATIVE_INFINITY;
        已发重击 = false;
      }
    }
    if (空手 && 状态.射击 && 近战按下时刻 >= 0 && !已发重击 && 现在 - 近战按下时刻 >= 近战长按阈值毫秒) {
      已发重击 = true;
      派发({ 类型: '近战', 来源: 最近来源, 招式: '重击' });
    }
    if (!空手 && 状态.射击 && 武器可连发(武器) && 现在 - 上次开火时刻 >= 武器连发间隔毫秒(武器)) {
      上次开火时刻 = 现在;
      if (有弹) 派发({ 类型: '开火', 来源: 最近来源, held: true });
    }
    if (状态.瞄准 && 现在 - 上次瞄准时刻 >= 瞄准续命毫秒) {
      上次瞄准时刻 = 现在;
      派发({ 类型: '瞄准', 来源: 最近来源 });
    }
  };

  return {
    取状态() {
      return 合并战斗输入(键鼠, 手柄);
    },
    设置键鼠(部分) {
      键鼠 = { ...键鼠, 射击: 部分.射击 === undefined ? 键鼠.射击 : 部分.射击 === true, 瞄准: 部分.瞄准 === undefined ? 键鼠.瞄准 : 部分.瞄准 === true };
      if (部分.射击 === true || 部分.瞄准 === true) 最近来源 = '键鼠';
      应用(取现在());
    },
    设置手柄(部分) {
      手柄 = { ...手柄, 扳机量: 部分.扳机量 === undefined ? 手柄.扳机量 : 归一量(部分.扳机量), 瞄准: 部分.瞄准 === undefined ? 手柄.瞄准 : 部分.瞄准 === true };
      手柄.射击 = 扳机判定开火(手柄.扳机量);
      if (手柄.射击 || 手柄.瞄准) 最近来源 = '手柄';
      应用(取现在());
    },
    换弹(来源 = '手柄') {
      const 现在 = 取现在();
      if (现在 - 上次换弹时刻 < 换弹间隔) return false;
      上次换弹时刻 = 现在;
      派发({ 类型: '换弹', 来源 });
      return true;
    },
    每帧(现在) {
      const 时刻 = Number.isFinite(Number(现在)) ? Number(现在) : 取现在();
      应用(时刻);
    },
    销毁() {
      已销毁 = true;
      键鼠 = 空战斗输入();
      手柄 = 空战斗输入();
      上次射击 = false;
      近战按下时刻 = Number.NEGATIVE_INFINITY;
      已发重击 = false;
    }
  };
}

type 指针降级来源 = { __game?: { cameraSystem?: { 取指针降级?: () => boolean } }; __leonida鼠标输入?: { 已降级?: () => boolean } };

export function 指针锁已降级(来源: 指针降级来源 = globalThis as 指针降级来源): boolean {
  if (来源.__game?.cameraSystem?.取指针降级?.() === true) return true;
  return 来源.__leonida鼠标输入?.已降级?.() === true;
}

export function 安装键鼠战斗输入(选项: { 总线: 战斗输入总线; 文档?: Document; 窗口?: Window; 取指针降级?: () => boolean }): { 销毁(): void } {
  const 文档 = 选项.文档 ?? globalThis.document;
  const 窗口 = 选项.窗口 ?? globalThis.window;
  const 面板编号 = ['settings-panel', 'tutorial-panel', 'phone-system', 'fullmap-modal', 'social-panel', 'pause-panel', 'weapon-wheel', 'entry-screen', 'auth-screen', 'death-screen'];

  const 可操作 = (): boolean => {
    const body = 文档?.body;
    if (!body) return false;
    if (body.classList.contains('game-paused')) return false;
    for (const id of 面板编号) {
      const 元素 = 文档.getElementById?.(id);
      if (元素 && !元素.hidden && !元素.classList.contains('hidden')) return false;
    }
    return true;
  };

  const 在界面里 = (目标: unknown): boolean => {
    const 元素 = 目标 as { closest?: (选择器: string) => unknown } | null;
    if (!元素 || typeof 元素.closest !== 'function') return false;
    return Boolean(元素.closest('button, input, textarea, select, [data-phone-app], [data-touch-action]'));
  };

  const 将请求锁定 = (事件: PointerEvent): boolean => {
    const 目标 = 事件.target as (HTMLCanvasElement & { requestPointerLock?: () => unknown }) | null;
    if (!目标 || 目标.tagName !== 'CANVAS') return false;
    if (读取鼠标参数().指针锁 !== true) return false;
    if (文档?.pointerLockElement === 目标) return false;
    if (选项.取指针降级 ? 选项.取指针降级() : 指针锁已降级()) return false;
    return typeof 目标.requestPointerLock === 'function';
  };
  const 按下 = (事件: PointerEvent) => {
    if (!可操作()) return;
    if (意图.是锁定请求点击(事件)) return;
    if (将请求锁定(事件)) return;
    if (意图.是(事件, '攻击')) {
      if (在界面里(事件.target)) return;
      选项.总线.设置键鼠({ 射击: true });
    } else if (意图.是(事件, '瞄准')) {
      选项.总线.设置键鼠({ 瞄准: true });
    }
  };
  const 松开 = (事件: PointerEvent) => {
    if (事件.button === 0) 选项.总线.设置键鼠({ 射击: false });
    else if (事件.button === 2) 选项.总线.设置键鼠({ 瞄准: false });
  };
  const 阻止菜单 = (事件: Event) => {
    if (可操作()) 事件.preventDefault?.();
  };
  const 失焦 = () => 选项.总线.设置键鼠({ 射击: false, 瞄准: false });

  文档?.addEventListener?.('pointerdown', 按下 as EventListener, true);
  文档?.addEventListener?.('pointerup', 松开 as EventListener, true);
  文档?.addEventListener?.('pointercancel', 松开 as EventListener, true);
  文档?.addEventListener?.('contextmenu', 阻止菜单);
  窗口?.addEventListener?.('blur', 失焦);

  return {
    销毁() {
      文档?.removeEventListener?.('pointerdown', 按下 as EventListener, true);
      文档?.removeEventListener?.('pointerup', 松开 as EventListener, true);
      文档?.removeEventListener?.('pointercancel', 松开 as EventListener, true);
      文档?.removeEventListener?.('contextmenu', 阻止菜单);
      窗口?.removeEventListener?.('blur', 失焦);
    }
  };
}
