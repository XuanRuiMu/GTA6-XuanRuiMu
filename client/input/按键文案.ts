import { 触屏表述表 } from '../../shared/domain/输入方案.js';
import { 当前语言 } from '../locales/index.js';

export type 设备态 = '键鼠' | '手柄' | '触屏';
export type 手势态 = '短按' | '长按' | '按住';

export const 鼠标键名: Readonly<Record<string, string>> = Object.freeze({
  Mouse0: '左键',
  Mouse1: '中键',
  Mouse2: '右键',
  Mouse3: '侧键1',
  Mouse4: '侧键2',
  Mouse5: '侧键3'
});

export const 特殊键名: Readonly<Record<string, string>> = Object.freeze({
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
});

export const 手势表述表: Readonly<Record<手势态, string>> = Object.freeze({
  短按: '短按',
  长按: '长按',
  按住: '按住'
});

export const 占位符动作别名: Readonly<Record<string, string>> = Object.freeze({
  挥手键: '双持',
  跳过键: '暂停'
});

export const 英文键名: Readonly<Record<string, string>> = Object.freeze({
  Mouse0: 'Left-click',
  Mouse1: 'Middle-click',
  Mouse2: 'Right-click',
  Mouse3: 'Middle-click',
  Mouse4: 'Mouse 4',
  Mouse5: 'Mouse 5',
  WheelUp: 'Wheel up',
  WheelDown: 'Wheel down'
});

function 英文界面(): boolean {
  try { return 当前语言() === 'en-US'; } catch { return false; }
}

export function 按键显示名(码: unknown): string {
  if (typeof 码 !== 'string' || 码.length === 0) return '';
  if (鼠标键名[码]) return 英文界面() ? 英文键名[码] ?? 鼠标键名[码] : 鼠标键名[码];
  if (特殊键名[码]) return 英文界面() ? 英文键名[码] ?? 特殊键名[码] : 特殊键名[码];
  if (码.startsWith('Key')) return 码.slice(3);
  if (码.startsWith('Digit')) return 码.slice(5);
  if (码.startsWith('Numpad')) return 码.slice(6);
  return 码;
}

export function 当前设备态(): 设备态 {
  try { return globalThis.document?.body?.classList.contains('touch-enabled') === true ? '触屏' : '键鼠'; } catch { return '键鼠'; }
}

export const 手势表述英文: Readonly<Record<手势态, string>> = Object.freeze({
  短按: 'Tap',
  长按: 'Long-press',
  按住: 'Hold'
});

export function 设备态表述(态: 设备态, 手势: 手势态 = '按住', 键名 = ''): string {
  if (态 === '触屏') return (英文界面() ? 手势表述英文 : 手势表述表)[手势];
  return 键名;
}

export const 触屏表述英文: Readonly<Record<string, string>> = Object.freeze({
  移动: 'Left stick',
  视角: 'Right-half drag',
  跳跃: 'Jump button',
  潜行: 'Crouch button',
  交互: 'Long-press attack',
  攻击: 'Tap attack',
  瞄准: 'Aim button',
  冲刺: 'Sprint button',
  武器轮盘: 'Weapon button',
  暂停: 'Pause button',
  快捷栏: 'Quick slots',
  格挡: 'Block button',
  闪避: 'Dodge button',
  擒拿: 'Grab button',
  后备箱: 'Storage button',
  成就面板: 'Achievements button',
  上车: 'Long-press attack',
  处决: 'Long-press attack',
  挣脱: 'Tap attack repeatedly',
  地图: 'Map button'
});

export function 触屏表述(动作: string): string {
  const 表: Readonly<Record<string, string>> = 英文界面() ? 触屏表述英文 : 触屏表述表;
  return 表[动作] ?? '';
}

export function 插值占位符(文本: string, 参数?: Record<string, unknown>): string {
  if (typeof 文本 !== 'string' || 文本.length === 0) return '';
  if (!参数 || typeof 参数 !== 'object') return 文本;
  return 文本.replace(/\{([^{}]*)\}/g, (整段, 名: string) => {
    const 值 = 参数[名];
    if (值 === undefined || 值 === null) return 整段;
    return String(值);
  });
}

export type 键位表 = Record<string, string[]>;

export function 动作键显示(动作: string, 绑定: 键位表, 态: 设备态 = '键鼠', 手势: 手势态 = '按住'): string {
  if (态 === '触屏') {
    const 表述 = 触屏表述(动作);
    if (表述) return 表述;
  }
  const 码 = (绑定?.[动作] ?? [])[0];
  return 设备态表述(态, 手势, 按键显示名(码));
}

export function 按键占位符表(绑定: 键位表, 态: 设备态 = '键鼠'): Record<string, string> {
  const 结果: Record<string, string> = {};
  for (const 动作 of Object.keys(绑定 ?? {})) {
    const 显示 = 动作键显示(动作, 绑定, 态);
    if (!显示) continue;
    结果[`${动作}键`] = 显示;
  }
  for (const [占位, 动作] of Object.entries(占位符动作别名)) {
    const 显示 = 动作键显示(动作, 绑定, 态);
    if (显示) 结果[占位] = 显示;
  }
  return 结果;
}
